import { eq, gte, lt, and, desc } from 'drizzle-orm';
import { db } from './client';
import { meals, dishes, settings, corrections, weightLogs } from './schema';
import type {
  MealRow,
  DishRow,
  SettingsRow,
  CorrectionRow,
  WeightLogRow,
} from './schema';
import {
  Meal,
  Dish,
  DishType,
  MealType,
  CookingMethod,
  MealContext,
  AppSettings,
  FoodItem,
  Correction,
  WeightLog,
  WeightSource,
} from '../types';
import { startOfDay, endOfDay } from '../utils/date';

// ---------- Row <-> domain mappers ----------

function toMeal(row: MealRow): Meal {
  let items: FoodItem[] = [];
  try {
    items = JSON.parse(row.items) as FoodItem[];
  } catch {
    items = [];
  }
  return {
    id: row.id,
    timestamp: row.timestamp,
    name: row.name,
    items,
    totalCalories: row.totalCalories,
    protein: row.protein,
    carbs: row.carbs,
    fat: row.fat,
    confidence: row.confidence,
    photoUri: row.photoUri,
    photoUriSide: row.photoUriSide ?? null,
    mealType: row.mealType as MealType,
    isManualEntry: row.isManualEntry,
    dishId: row.dishId,
    cookingMethod: (row.cookingMethod as CookingMethod | null) ?? null,
    mealContext: (row.mealContext as MealContext | null) ?? null,
  };
}

function toDish(row: DishRow): Dish {
  return {
    id: row.id,
    name: row.name,
    type: row.type as DishType,
    diameterCm: row.diameterCm,
    capacityMl: row.capacityMl,
    isDefault: row.isDefault,
  };
}

// ---------- Meals ----------

export async function insertMeal(meal: Meal): Promise<void> {
  await db.insert(meals).values({
    id: meal.id,
    timestamp: meal.timestamp,
    name: meal.name,
    items: JSON.stringify(meal.items),
    totalCalories: meal.totalCalories,
    protein: meal.protein,
    carbs: meal.carbs,
    fat: meal.fat,
    confidence: meal.confidence,
    photoUri: meal.photoUri,
    photoUriSide: meal.photoUriSide,
    mealType: meal.mealType,
    isManualEntry: meal.isManualEntry,
    dishId: meal.dishId,
    cookingMethod: meal.cookingMethod,
    mealContext: meal.mealContext,
  });
}

export async function updateMeal(meal: Meal): Promise<void> {
  await db
    .update(meals)
    .set({
      timestamp: meal.timestamp,
      name: meal.name,
      items: JSON.stringify(meal.items),
      totalCalories: meal.totalCalories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      confidence: meal.confidence,
      photoUri: meal.photoUri,
      photoUriSide: meal.photoUriSide,
      mealType: meal.mealType,
      isManualEntry: meal.isManualEntry,
      dishId: meal.dishId,
      cookingMethod: meal.cookingMethod,
      mealContext: meal.mealContext,
    })
    .where(eq(meals.id, meal.id));
}

export async function deleteMeal(id: string): Promise<void> {
  await db.delete(meals).where(eq(meals.id, id));
}

export async function getMealsForDay(dayTs: number): Promise<Meal[]> {
  const from = startOfDay(dayTs);
  const to = endOfDay(dayTs);
  const rows = await db
    .select()
    .from(meals)
    .where(and(gte(meals.timestamp, from), lt(meals.timestamp, to)))
    .orderBy(desc(meals.timestamp));
  return rows.map(toMeal);
}

export async function getMealsBetween(
  from: number,
  to: number,
): Promise<Meal[]> {
  const rows = await db
    .select()
    .from(meals)
    .where(and(gte(meals.timestamp, from), lt(meals.timestamp, to)))
    .orderBy(desc(meals.timestamp));
  return rows.map(toMeal);
}

export async function getMealById(id: string): Promise<Meal | null> {
  const rows = await db.select().from(meals).where(eq(meals.id, id));
  return rows[0] ? toMeal(rows[0]) : null;
}

export async function getMealsSince(from: number): Promise<Meal[]> {
  const rows = await db
    .select()
    .from(meals)
    .where(gte(meals.timestamp, from))
    .orderBy(desc(meals.timestamp));
  return rows.map(toMeal);
}

// ---------- Dishes ----------

export async function getDishes(): Promise<Dish[]> {
  const rows = await db.select().from(dishes);
  return rows.map(toDish);
}

export async function insertDish(dish: Dish): Promise<void> {
  await db.insert(dishes).values({
    id: dish.id,
    name: dish.name,
    type: dish.type,
    diameterCm: dish.diameterCm,
    capacityMl: dish.capacityMl,
    isDefault: dish.isDefault,
  });
}

export async function updateDish(dish: Dish): Promise<void> {
  await db
    .update(dishes)
    .set({
      name: dish.name,
      type: dish.type,
      diameterCm: dish.diameterCm,
      capacityMl: dish.capacityMl,
      isDefault: dish.isDefault,
    })
    .where(eq(dishes.id, dish.id));
}

export async function deleteDish(id: string): Promise<void> {
  await db.delete(dishes).where(eq(dishes.id, id));
}

/** Clears the default flag on all dishes, then sets it on one. */
export async function setDefaultDish(id: string): Promise<void> {
  await db.update(dishes).set({ isDefault: false });
  await db.update(dishes).set({ isDefault: true }).where(eq(dishes.id, id));
}

// ---------- Settings (single row, id = 1) ----------

const SETTINGS_ID = 1;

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

export async function getSettings(): Promise<AppSettings> {
  const rows: SettingsRow[] = await db
    .select()
    .from(settings)
    .where(eq(settings.id, SETTINGS_ID));
  if (!rows[0]) {
    await db.insert(settings).values({
      id: SETTINGS_ID,
      dailyCalorieTarget: DEFAULT_SETTINGS.dailyCalorieTarget,
      useHealthBurn: DEFAULT_SETTINGS.useHealthBurn,
      onboardingComplete: DEFAULT_SETTINGS.onboardingComplete,
      bodyweightKg: DEFAULT_SETTINGS.bodyweightKg,
      proteinTargetGperKg: DEFAULT_SETTINGS.proteinTargetGperKg,
      dishTooltipSeen: DEFAULT_SETTINGS.dishTooltipSeen,
      goal: DEFAULT_SETTINGS.goal,
      weeklyCalorieTarget: DEFAULT_SETTINGS.weeklyCalorieTarget,
      writeToHealth: DEFAULT_SETTINGS.writeToHealth,
      weightUnit: DEFAULT_SETTINGS.weightUnit,
    });
    return DEFAULT_SETTINGS;
  }
  return {
    dailyCalorieTarget: rows[0].dailyCalorieTarget,
    useHealthBurn: rows[0].useHealthBurn,
    onboardingComplete: rows[0].onboardingComplete,
    bodyweightKg: rows[0].bodyweightKg ?? null,
    proteinTargetGperKg: rows[0].proteinTargetGperKg ?? 1.8,
    dishTooltipSeen: rows[0].dishTooltipSeen ?? false,
    goal: (rows[0].goal as AppSettings['goal']) ?? 'maintain',
    weeklyCalorieTarget: rows[0].weeklyCalorieTarget ?? null,
    writeToHealth: rows[0].writeToHealth ?? false,
    weightUnit: (rows[0].weightUnit as AppSettings['weightUnit']) ?? 'kg',
  };
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
  await getSettings(); // ensure row exists
  await db.update(settings).set(patch).where(eq(settings.id, SETTINGS_ID));
}

// ---------- Corrections (personal calibration) ----------

function toCorrection(row: CorrectionRow): Correction {
  return {
    id: row.id,
    timestamp: row.timestamp,
    foodNameNormalized: row.foodNameNormalized,
    aiEstimate: row.aiEstimate,
    userValue: row.userValue,
    delta: row.delta,
  };
}

export async function insertCorrection(c: Correction): Promise<void> {
  await db.insert(corrections).values({
    id: c.id,
    timestamp: c.timestamp,
    foodNameNormalized: c.foodNameNormalized,
    aiEstimate: c.aiEstimate,
    userValue: c.userValue,
    delta: c.delta,
  });
}

export async function getCorrectionsForName(
  normalized: string,
): Promise<Correction[]> {
  const rows = await db
    .select()
    .from(corrections)
    .where(eq(corrections.foodNameNormalized, normalized))
    .orderBy(desc(corrections.timestamp));
  return rows.map(toCorrection);
}

export async function getAllCorrections(): Promise<Correction[]> {
  const rows = await db
    .select()
    .from(corrections)
    .orderBy(desc(corrections.timestamp));
  return rows.map(toCorrection);
}

// ---------- Weight logs ----------

function toWeightLog(row: WeightLogRow): WeightLog {
  return {
    id: row.id,
    timestamp: row.timestamp,
    weightKg: row.weightKg,
    source: row.source as WeightSource,
    photoUri: row.photoUri ?? null,
    confidence: row.confidence ?? null,
    notes: row.notes ?? null,
  };
}

export async function insertWeightLog(log: WeightLog): Promise<void> {
  await db.insert(weightLogs).values({
    id: log.id,
    timestamp: log.timestamp,
    weightKg: log.weightKg,
    source: log.source,
    photoUri: log.photoUri,
    confidence: log.confidence,
    notes: log.notes,
  });
}

export async function deleteWeightLog(id: string): Promise<void> {
  await db.delete(weightLogs).where(eq(weightLogs.id, id));
}

export async function getWeightLogsSince(from: number): Promise<WeightLog[]> {
  const rows = await db
    .select()
    .from(weightLogs)
    .where(gte(weightLogs.timestamp, from))
    .orderBy(desc(weightLogs.timestamp));
  return rows.map(toWeightLog);
}

export async function getAllWeightLogs(): Promise<WeightLog[]> {
  const rows = await db.select().from(weightLogs).orderBy(desc(weightLogs.timestamp));
  return rows.map(toWeightLog);
}

// ---------- Danger zone ----------

export async function deleteAllData(): Promise<void> {
  await db.delete(meals);
  await db.delete(dishes);
  await db.delete(settings);
  await db.delete(corrections);
  await db.delete(weightLogs);
}
