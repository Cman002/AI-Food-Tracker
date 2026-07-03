export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type DishType = 'plate' | 'bowl' | 'container' | 'glass' | 'mug';

export type Goal = 'lose' | 'maintain' | 'gain';

/** How the food was cooked — oils/fats are invisible in photos. */
export type CookingMethod = 'grilled' | 'baked' | 'pan-fried' | 'fried';

/** Where the meal came from — restaurant portions run higher than home. */
export type MealContext = 'home' | 'restaurant' | 'takeout';

/** Hidden sauce/dressing amount the camera can't see. */
export type SauceLevel = 'light' | 'moderate' | 'heavy';

export interface FoodItem {
  name: string;
  portionEstimate: string; // "1 cup", "~200g"
  calories: number;
}

export interface Dish {
  id: string;
  name: string;
  type: DishType;
  diameterCm: number | null;
  capacityMl: number | null;
  isDefault: boolean;
}

export interface Meal {
  id: string;
  timestamp: number; // unix ms
  name: string;
  items: FoodItem[];
  totalCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number; // 0–1
  photoUri: string | null; // top-down shot — used as the thumbnail everywhere
  photoUriSide: string | null; // optional side-angle shot for depth/volume
  mealType: MealType;
  isManualEntry: boolean;
  dishId: string | null;
  cookingMethod: CookingMethod | null;
  mealContext: MealContext | null; // default 'home'
}

/** A saved user correction to an AI calorie estimate (personal calibration). */
export interface Correction {
  id: string;
  timestamp: number;
  foodNameNormalized: string; // lowercase, punctuation-stripped, singularized
  aiEstimate: number;
  userValue: number;
  delta: number; // userValue - aiEstimate
}

/** A promoted meal-prep recipe (schema now; UI in a later phase). */
export interface SavedRecipe {
  id: string;
  name: string;
  ingredients: FoodItem[];
  totalCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  photoUri: string | null;
  timesLogged: number;
  lastLoggedAt: number | null;
}

export interface AppSettings {
  dailyCalorieTarget: number | null;
  useHealthBurn: boolean;
  onboardingComplete: boolean;
  bodyweightKg: number | null;
  proteinTargetGperKg: number; // athletes think in g/kg; default 1.8
  dishTooltipSeen: boolean; // first-use capture tooltip
  goal: Goal;
  weeklyCalorieTarget: number | null; // athletes budget by the week
  writeToHealth: boolean; // push logged meals back to Apple Health / Health Connect
  weightUnit: WeightUnit; // display unit for bodyweight (stored canonically in kg)
}

export type WeightUnit = 'kg' | 'lbs';

export interface StreakInfo {
  current: number;
  longest: number;
  /** Day-start timestamps (local) that count as logged (>=2 meals). */
  loggedDays: number[];
}

/** Result returned by any FoodAnalysisService implementation. */
export interface FoodAnalysisResult {
  mealName: string;
  items: FoodItem[];
  totalCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number; // 0–1
  notes: string | null;
}

export type TrackStatus = 'ON TRACK' | 'WATCH' | 'OVER';

export type WeightSource = 'scale_photo' | 'manual' | 'health';

export interface WeightLog {
  id: string;
  timestamp: number;
  weightKg: number;
  source: WeightSource;
  photoUri: string | null;
  confidence: number | null;
  notes: string | null;
}

/** AI reads a bathroom/kitchen scale display from a photo. */
export interface ScaleReadingResult {
  weightKg: number;
  confidence: number;
  displayUnit: WeightUnit | 'unknown';
  rawDisplay: string | null;
  notes: string | null;
}

export interface HealthWeightSample {
  timestamp: number;
  weightKg: number;
}

export interface TrainingInsights {
  available: boolean;
  source: 'health' | 'app';
  avgActiveBurn7d: number;
  avgTotalBurn7d: number;
  workoutSessions7d: number;
  todayActiveBurn: number;
  burnVsTypicalPct: number; // positive = above typical
  loadLevel: 'high' | 'normal' | 'low';
  message: string;
}
