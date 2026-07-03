import { MealType, TrainingInsights, HealthWeightSample } from '../../types';

export interface NutritionEntry {
  timestamp: number;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealType: MealType;
}

export interface HealthService {
  isAvailable(): Promise<boolean>;
  requestPermissions(): Promise<boolean>;
  todayBurn(): Promise<number>;
  typicalDailyBurn(): Promise<number>;
  requestNutritionWritePermission(): Promise<boolean>;
  writeNutrition(entry: NutritionEntry): Promise<boolean>;
  /** Recent body-weight samples from the health app (may be empty). */
  getWeightSamples(days?: number): Promise<HealthWeightSample[]>;
  /** Active burn + workout frequency for training-load insights. */
  getTrainingInsights(): Promise<TrainingInsights>;
}

export class UnavailableHealthService implements HealthService {
  async isAvailable() {
    return false;
  }
  async requestPermissions() {
    return false;
  }
  async todayBurn() {
    return 0;
  }
  async typicalDailyBurn() {
    return 0;
  }
  async requestNutritionWritePermission() {
    return false;
  }
  async writeNutrition() {
    return false;
  }
  async getWeightSamples() {
    return [];
  }
  async getTrainingInsights(): Promise<TrainingInsights> {
    return {
      available: false,
      source: 'app',
      avgActiveBurn7d: 0,
      avgTotalBurn7d: 0,
      workoutSessions7d: 0,
      todayActiveBurn: 0,
      burnVsTypicalPct: 0,
      loadLevel: 'normal',
      message: 'Connect Apple Health or Health Connect in Settings for training load data.',
    };
  }
}

/** Build insights from app burn data when health API is partial/unavailable. */
export function trainingInsightsFromAppBurn(
  todayBurn: number,
  typicalBurn: number,
): TrainingInsights {
  const avg7 = typicalBurn; // best estimate we have
  const pct =
    typicalBurn > 0 ? Math.round(((todayBurn / Math.max(1, typicalBurn * 0.45)) - 1) * 100) : 0;
  let loadLevel: TrainingInsights['loadLevel'] = 'normal';
  let message = 'Using your typical burn profile. Connect health for workout counts.';
  if (pct > 15) {
    loadLevel = 'high';
    message = `Burn trending high today — about ${Math.abs(pct)}% above your usual pace. Worth the extra fuel.`;
  } else if (pct < -15) {
    loadLevel = 'low';
    message = `Lighter output day so far — running below your typical burn.`;
  }
  return {
    available: typicalBurn > 0,
    source: 'app',
    avgActiveBurn7d: avg7 * 0.35,
    avgTotalBurn7d: avg7,
    workoutSessions7d: 0,
    todayActiveBurn: todayBurn * 0.35,
    burnVsTypicalPct: pct,
    loadLevel,
    message,
  };
}
