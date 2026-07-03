import { Meal, Dish, AppSettings, Correction, WeightLog } from '../types';
import { startOfDay, endOfDay } from '../utils/date';

/**
 * Web-only data layer. expo-sqlite's WebAssembly build only reliably supports
 * async operations, which doesn't fit our synchronous Drizzle usage, so on web
 * we back the same query API with in-memory arrays persisted to localStorage.
 * The native build uses real SQLite (see `queries.ts`).
 */

const KEYS = {
  meals: 'snapcal.meals',
  dishes: 'snapcal.dishes',
  settings: 'snapcal.settings',
  corrections: 'snapcal.corrections',
  weightLogs: 'snapcal.weightLogs',
};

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

function load<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // ignore (e.g. storage unavailable)
  }
}

let meals: Meal[] = load<Meal[]>(KEYS.meals, []);
let dishes: Dish[] = load<Dish[]>(KEYS.dishes, []);
let settings: AppSettings | null = load<AppSettings | null>(KEYS.settings, null);
let corrections: Correction[] = load<Correction[]>(KEYS.corrections, []);
let weightLogsStore: WeightLog[] = load<WeightLog[]>(KEYS.weightLogs, []);

const persistMeals = () => save(KEYS.meals, meals);
const persistDishes = () => save(KEYS.dishes, dishes);
const persistSettings = () => save(KEYS.settings, settings);
const persistCorrections = () => save(KEYS.corrections, corrections);
const persistWeightLogs = () => save(KEYS.weightLogs, weightLogsStore);

// ---------- Meals ----------

export async function insertMeal(meal: Meal): Promise<void> {
  meals.push(meal);
  persistMeals();
}

export async function updateMeal(meal: Meal): Promise<void> {
  meals = meals.map((m) => (m.id === meal.id ? meal : m));
  persistMeals();
}

export async function deleteMeal(id: string): Promise<void> {
  meals = meals.filter((m) => m.id !== id);
  persistMeals();
}

export async function getMealsForDay(dayTs: number): Promise<Meal[]> {
  const from = startOfDay(dayTs);
  const to = endOfDay(dayTs);
  return meals
    .filter((m) => m.timestamp >= from && m.timestamp < to)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getMealsBetween(from: number, to: number): Promise<Meal[]> {
  return meals
    .filter((m) => m.timestamp >= from && m.timestamp < to)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getMealById(id: string): Promise<Meal | null> {
  return meals.find((m) => m.id === id) ?? null;
}

export async function getMealsSince(from: number): Promise<Meal[]> {
  return meals
    .filter((m) => m.timestamp >= from)
    .sort((a, b) => b.timestamp - a.timestamp);
}

// ---------- Dishes ----------

export async function getDishes(): Promise<Dish[]> {
  return [...dishes];
}

export async function insertDish(dish: Dish): Promise<void> {
  dishes.push(dish);
  persistDishes();
}

export async function updateDish(dish: Dish): Promise<void> {
  dishes = dishes.map((d) => (d.id === dish.id ? dish : d));
  persistDishes();
}

export async function deleteDish(id: string): Promise<void> {
  dishes = dishes.filter((d) => d.id !== id);
  persistDishes();
}

export async function setDefaultDish(id: string): Promise<void> {
  dishes = dishes.map((d) => ({ ...d, isDefault: d.id === id }));
  persistDishes();
}

// ---------- Settings ----------

export async function getSettings(): Promise<AppSettings> {
  // Merge with defaults so older stored settings gain any new fields.
  settings = { ...DEFAULT_SETTINGS, ...(settings ?? {}) };
  persistSettings();
  return settings;
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
  settings = { ...(settings ?? DEFAULT_SETTINGS), ...patch };
  persistSettings();
}

// ---------- Corrections (personal calibration) ----------

export async function insertCorrection(c: Correction): Promise<void> {
  corrections.push(c);
  persistCorrections();
}

export async function getCorrectionsForName(
  normalized: string,
): Promise<Correction[]> {
  return corrections
    .filter((c) => c.foodNameNormalized === normalized)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getAllCorrections(): Promise<Correction[]> {
  return [...corrections].sort((a, b) => b.timestamp - a.timestamp);
}

// ---------- Weight logs ----------

export async function insertWeightLog(log: WeightLog): Promise<void> {
  weightLogsStore.push(log);
  persistWeightLogs();
}

export async function deleteWeightLog(id: string): Promise<void> {
  weightLogsStore = weightLogsStore.filter((w) => w.id !== id);
  persistWeightLogs();
}

export async function getWeightLogsSince(from: number): Promise<WeightLog[]> {
  return weightLogsStore
    .filter((w) => w.timestamp >= from)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getAllWeightLogs(): Promise<WeightLog[]> {
  return [...weightLogsStore].sort((a, b) => b.timestamp - a.timestamp);
}

// ---------- Danger zone ----------

export async function deleteAllData(): Promise<void> {
  meals = [];
  dishes = [];
  settings = null;
  corrections = [];
  weightLogsStore = [];
  persistMeals();
  persistDishes();
  persistCorrections();
  persistWeightLogs();
  try {
    globalThis.localStorage?.removeItem(KEYS.settings);
  } catch {
    // ignore
  }
}
