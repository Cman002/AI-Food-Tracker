import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const meals = sqliteTable('meals', {
  id: text('id').primaryKey(), // uuid
  timestamp: integer('timestamp').notNull(), // unix ms
  name: text('name').notNull(),
  items: text('items').notNull(), // JSON: FoodItem[]
  totalCalories: integer('total_calories').notNull(),
  protein: real('protein').notNull(),
  carbs: real('carbs').notNull(),
  fat: real('fat').notNull(),
  confidence: real('confidence').notNull(), // 0–1
  photoUri: text('photo_uri'), // top-down shot (thumbnail), compressed <=500KB
  photoUriSide: text('photo_uri_side'), // optional side-angle shot
  mealType: text('meal_type').notNull(), // breakfast|lunch|dinner|snack
  isManualEntry: integer('is_manual', { mode: 'boolean' }).notNull(),
  dishId: text('dish_id'),
  cookingMethod: text('cooking_method'), // grilled|baked|pan-fried|fried
  mealContext: text('meal_context'), // home|restaurant|takeout
});

export const dishes = sqliteTable('dishes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(), // "Big white dinner plate"
  type: text('type').notNull(), // plate|bowl|container|glass|mug
  diameterCm: real('diameter_cm'), // plates
  capacityMl: real('capacity_ml'), // bowls/containers/glasses
  isDefault: integer('is_default', { mode: 'boolean' }).notNull(),
});

export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey(), // single row (always 1)
  dailyCalorieTarget: integer('daily_target'), // manual override, nullable
  useHealthBurn: integer('use_health_burn', { mode: 'boolean' }).notNull(),
  onboardingComplete: integer('onboarding_complete', {
    mode: 'boolean',
  }).notNull(),
  bodyweightKg: real('bodyweight_kg'), // nullable
  proteinTargetGperKg: real('protein_target_g_per_kg').notNull().default(1.8),
  dishTooltipSeen: integer('dish_tooltip_seen', { mode: 'boolean' })
    .notNull()
    .default(false),
  goal: text('goal').notNull().default('maintain'),
  weeklyCalorieTarget: integer('weekly_target'), // nullable
  writeToHealth: integer('write_to_health', { mode: 'boolean' })
    .notNull()
    .default(false),
  weightUnit: text('weight_unit').notNull().default('kg'), // kg|lbs (display only)
});

/** Every user calorie correction — feeds per-food personal calibration. */
export const corrections = sqliteTable('corrections', {
  id: text('id').primaryKey(),
  timestamp: integer('timestamp').notNull(),
  foodNameNormalized: text('food_name_normalized').notNull(),
  aiEstimate: integer('ai_estimate').notNull(),
  userValue: integer('user_value').notNull(),
  delta: integer('delta').notNull(), // userValue - aiEstimate
});

/** Meal-prep recipes (schema in place now; UI arrives in a later phase). */
export const savedRecipes = sqliteTable('saved_recipes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  ingredients: text('ingredients').notNull(), // JSON: FoodItem[]
  totalCalories: integer('total_calories').notNull(),
  protein: real('protein').notNull(),
  carbs: real('carbs').notNull(),
  fat: real('fat').notNull(),
  photoUri: text('photo_uri'),
  timesLogged: integer('times_logged').default(0),
  lastLoggedAt: integer('last_logged_at'),
});

/** Bodyweight measurements — scale photos, manual, or health import. */
export const weightLogs = sqliteTable('weight_logs', {
  id: text('id').primaryKey(),
  timestamp: integer('timestamp').notNull(),
  weightKg: real('weight_kg').notNull(),
  source: text('source').notNull(), // scale_photo | manual | health
  photoUri: text('photo_uri'),
  confidence: real('confidence'), // AI scale reads only
  notes: text('notes'),
});

export type MealRow = typeof meals.$inferSelect;
export type NewMealRow = typeof meals.$inferInsert;
export type DishRow = typeof dishes.$inferSelect;
export type NewDishRow = typeof dishes.$inferInsert;
export type SettingsRow = typeof settings.$inferSelect;
export type CorrectionRow = typeof corrections.$inferSelect;
export type SavedRecipeRow = typeof savedRecipes.$inferSelect;
export type WeightLogRow = typeof weightLogs.$inferSelect;
