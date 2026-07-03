import {
  Dish,
  FoodAnalysisResult,
  CookingMethod,
  MealContext,
  SauceLevel,
} from '../../types';

/** Everything the analyzer can use beyond the primary photo. */
export interface AnalyzeInput {
  topBase64: string; // top-down photo (required)
  sideBase64?: string | null; // optional side-angle photo for depth/volume
  dish?: Dish | null;
  cookingMethod?: CookingMethod | null;
  mealContext?: MealContext | null;
  userContext?: string | null; // free-text ground truth from the user
  sauceLevel?: SauceLevel | null;
  followUpAnswer?: string | null; // appended answer from the low-confidence sheet
}

export interface FoodAnalysisService {
  analyze(input: AnalyzeInput): Promise<FoodAnalysisResult>;
}

export class FoodAnalysisError extends Error {
  constructor(
    message: string,
    readonly kind: 'network' | 'parse' | 'noKey' | 'noFood' | 'unknown',
  ) {
    super(message);
    this.name = 'FoodAnalysisError';
  }
}
