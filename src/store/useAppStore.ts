import { create } from 'zustand';
import { AppSettings, Dish, Meal, Correction, WeightLog, TrainingInsights } from '../types';
import {
  getSettings,
  saveSettings,
  getDishes,
  getMealsForDay,
  getMealsSince,
  insertMeal,
  updateMeal,
  deleteMeal,
  insertCorrection,
  getAllWeightLogs,
  insertWeightLog,
  deleteWeightLog,
} from '../db/queries';
import { seedDishesIfEmpty } from '../db/presets';
import { deletePhoto } from '../services/image';
import { getHealthService } from '../services/health';
import { trainingInsightsFromAppBurn } from '../services/health/HealthService';
import { newId } from '../utils/id';
import { guessMealType } from '../utils/mealType';
import { queueSync, deleteRemoteMeal } from '../services/sync';

interface AppState {
  ready: boolean;
  settings: AppSettings;
  dishes: Dish[];
  selectedDishId: string | null; // session capture selection
  todayMeals: Meal[];
  recentMeals: Meal[]; // last ~63 days, for streak / dots / weekly review
  todayBurn: number;
  typicalBurn: number;
  healthAvailable: boolean;
  healthAuthorized: boolean;
  weightLogs: WeightLog[];
  trainingInsights: TrainingInsights | null;

  init: () => Promise<void>;
  refreshToday: () => Promise<void>;
  refreshRecent: () => Promise<void>;
  refreshWeightLogs: () => Promise<void>;
  refreshTrainingInsights: () => Promise<void>;
  addWeightLog: (log: WeightLog) => Promise<void>;
  removeWeightLog: (id: string) => Promise<void>;
  reloadDishes: () => Promise<void>;
  refreshHealth: () => Promise<void>;
  requestHealthPermissions: () => Promise<boolean>;
  requestHealthWritePermission: () => Promise<boolean>;
  addMeal: (meal: Meal) => Promise<void>;
  editMeal: (meal: Meal) => Promise<void>;
  removeMeal: (id: string) => Promise<void>;
  logMealCopy: (template: Meal) => Promise<void>;
  recordCorrection: (correction: Correction) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  setSelectedDish: (id: string | null) => void;
}

/** Fire-and-forget write of a saved meal to the health app (opt-in). */
function pushMealToHealth(meal: Meal, enabled: boolean): void {
  if (!enabled) return;
  getHealthService()
    .writeNutrition({
      timestamp: meal.timestamp,
      name: meal.name,
      calories: meal.totalCalories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      mealType: meal.mealType,
    })
    .catch(() => {});
}

const DEFAULT_SETTINGS: AppSettings = {
  dailyCalorieTarget: 2500,
  useHealthBurn: true,
  onboardingComplete: false,
  bodyweightKg: null,
  proteinTargetGperKg: 1.8,
  dishTooltipSeen: false,
  goal: 'maintain',
  weeklyCalorieTarget: null,
  writeToHealth: false,
  weightUnit: 'kg',
};

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  settings: DEFAULT_SETTINGS,
  dishes: [],
  selectedDishId: null,
  todayMeals: [],
  recentMeals: [],
  todayBurn: 0,
  typicalBurn: 0,
  healthAvailable: false,
  healthAuthorized: false,
  weightLogs: [],
  trainingInsights: null,

  init: async () => {
    const settings = await getSettings();
    await seedDishesIfEmpty();
    const dishes = await getDishes();
    const todayMeals = await getMealsForDay(Date.now());
    const recentMeals = await getMealsSince(Date.now() - 63 * 24 * 60 * 60 * 1000);
    const weightLogs = await getAllWeightLogs();
    const defaultDish = dishes.find((d) => d.isDefault) ?? null;
    set({
      settings,
      dishes,
      todayMeals,
      recentMeals,
      weightLogs,
      selectedDishId: defaultDish?.id ?? null,
      ready: true,
    });
    get().refreshHealth().catch(() => {});
    get().refreshTrainingInsights().catch(() => {});
  },

  refreshToday: async () => {
    const todayMeals = await getMealsForDay(Date.now());
    set({ todayMeals });
    get().refreshRecent().catch(() => {});
  },

  refreshRecent: async () => {
    const recentMeals = await getMealsSince(
      Date.now() - 63 * 24 * 60 * 60 * 1000,
    );
    set({ recentMeals });
  },

  reloadDishes: async () => {
    const dishes = await getDishes();
    set({ dishes });
    queueSync();
  },

  refreshHealth: async () => {
    const health = getHealthService();
    const available = await health.isAvailable();
    if (!available) {
      set({ healthAvailable: false, healthAuthorized: false });
      return;
    }
    const [burn, typical] = await Promise.all([
      health.todayBurn(),
      health.typicalDailyBurn(),
    ]);
    const wasAuthorized = get().healthAuthorized;
    set({
      healthAvailable: true,
      healthAuthorized: wasAuthorized || burn > 0 || typical > 0,
      todayBurn: burn,
      typicalBurn: typical,
    });
    get().refreshTrainingInsights().catch(() => {});
  },

  refreshWeightLogs: async () => {
    const weightLogs = await getAllWeightLogs();
    set({ weightLogs });
  },

  refreshTrainingInsights: async () => {
    const health = getHealthService();
    const { todayBurn, typicalBurn, healthAuthorized } = get();
    try {
      let insights = await health.getTrainingInsights();
      if (!insights.available && healthAuthorized) {
        insights = trainingInsightsFromAppBurn(todayBurn, typicalBurn);
      } else if (!insights.available) {
        insights = trainingInsightsFromAppBurn(todayBurn, typicalBurn);
      }
      set({ trainingInsights: insights });
    } catch {
      set({
        trainingInsights: trainingInsightsFromAppBurn(todayBurn, typicalBurn),
      });
    }
  },

  addWeightLog: async (log) => {
    await insertWeightLog(log);
    await get().refreshWeightLogs();
    await get().updateSettings({ bodyweightKg: log.weightKg });
    queueSync();
  },

  removeWeightLog: async (id) => {
    const log = get().weightLogs.find((w) => w.id === id);
    await deleteWeightLog(id);
    if (log?.photoUri) await deletePhoto(log.photoUri);
    await get().refreshWeightLogs();
    queueSync();
  },

  requestHealthPermissions: async () => {
    const health = getHealthService();
    const available = await health.isAvailable();
    if (!available) {
      set({ healthAvailable: false });
      return false;
    }
    const granted = await health.requestPermissions();
    set({ healthAvailable: true, healthAuthorized: granted });
    if (granted) await get().refreshHealth();
    return granted;
  },

  requestHealthWritePermission: async () => {
    try {
      return await getHealthService().requestNutritionWritePermission();
    } catch {
      return false;
    }
  },

  addMeal: async (meal) => {
    await insertMeal(meal);
    await get().refreshToday();
    queueSync();
    pushMealToHealth(meal, get().settings.writeToHealth);
  },

  editMeal: async (meal) => {
    await updateMeal(meal);
    await get().refreshToday();
    queueSync();
  },

  removeMeal: async (id) => {
    const meal = get().todayMeals.find((m) => m.id === id);
    await deleteMeal(id);
    if (meal?.photoUri) await deletePhoto(meal.photoUri);
    await get().refreshToday();
    deleteRemoteMeal(id).catch(() => {});
  },

  logMealCopy: async (template) => {
    const now = Date.now();
    const copy: Meal = {
      ...template,
      id: newId(),
      timestamp: now,
      mealType: guessMealType(now),
      photoUri: null, // don't reuse the original photo files
      photoUriSide: null,
    };
    await insertMeal(copy);
    await get().refreshToday();
    queueSync();
    pushMealToHealth(copy, get().settings.writeToHealth);
  },

  recordCorrection: async (correction) => {
    await insertCorrection(correction);
    queueSync();
  },

  updateSettings: async (patch) => {
    await saveSettings(patch);
    set({ settings: { ...get().settings, ...patch } });
    queueSync();
  },

  setSelectedDish: (id) => set({ selectedDishId: id }),
}));
