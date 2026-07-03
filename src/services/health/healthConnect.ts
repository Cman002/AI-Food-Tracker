import { HealthService, NutritionEntry, trainingInsightsFromAppBurn } from './HealthService';
import { HealthWeightSample, TrainingInsights } from '../../types';
import { MealType } from '../../types';
import { startOfDay } from '../../utils/date';

// Health Connect MealType enum.
const HC_MEAL_TYPE: Record<MealType, number> = {
  breakfast: 1,
  lunch: 2,
  dinner: 3,
  snack: 4,
};

/**
 * Android Health Connect implementation via react-native-health-connect.
 * Native module → dev build only. Loaded lazily, typed as `any`, and fully
 * guarded so the app degrades gracefully where it's missing.
 */
export class HealthConnectService implements HealthService {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private hc: any = null;
  private initialized = false;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mod(): any {
    if (this.hc) return this.hc;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    this.hc = require('react-native-health-connect');
    return this.hc;
  }

  private async ensureInit(): Promise<boolean> {
    if (this.initialized) return true;
    try {
      const ok = await this.mod().initialize();
      this.initialized = !!ok;
      return this.initialized;
    } catch {
      return false;
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const status = await this.mod().getSdkStatus();
      // 3 === SDK_AVAILABLE in Health Connect.
      const AVAILABLE = this.mod().SdkAvailabilityStatus?.SDK_AVAILABLE ?? 3;
      return status === AVAILABLE;
    } catch {
      return false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    try {
      if (!(await this.ensureInit())) return false;
      const granted = await this.mod().requestPermission([
        { accessType: 'read', recordType: 'TotalCaloriesBurned' },
        { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
        { accessType: 'read', recordType: 'Weight' },
        { accessType: 'read', recordType: 'ExerciseSession' },
      ]);
      return Array.isArray(granted) ? granted.length > 0 : !!granted;
    } catch {
      return false;
    }
  }

  private async sumRecords(
    recordType: string,
    startTime: Date,
    endTime: Date,
  ): Promise<number> {
    try {
      const res = await this.mod().readRecords(recordType, {
        timeRangeFilter: {
          operator: 'between',
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
        },
      });
      const records = res?.records ?? res ?? [];
      return records.reduce(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (acc: number, r: any) => acc + (r?.energy?.inKilocalories ?? 0),
        0,
      );
    } catch {
      return 0;
    }
  }

  private async burnBetween(start: Date, end: Date): Promise<number> {
    if (!(await this.ensureInit())) return 0;
    const total = await this.sumRecords('TotalCaloriesBurned', start, end);
    if (total > 0) return total;
    // Fallback: active only (BMR unknown) — better than a zero.
    return this.sumRecords('ActiveCaloriesBurned', start, end);
  }

  async todayBurn(): Promise<number> {
    return this.burnBetween(new Date(startOfDay()), new Date());
  }

  async typicalDailyBurn(): Promise<number> {
    const DAY_MS = 24 * 60 * 60 * 1000;
    const end = new Date(startOfDay());
    const start = new Date(end.getTime() - 30 * DAY_MS);
    const total = await this.burnBetween(start, end);
    return total / 30;
  }

  async requestNutritionWritePermission(): Promise<boolean> {
    try {
      if (!(await this.ensureInit())) return false;
      const granted = await this.mod().requestPermission([
        { accessType: 'write', recordType: 'Nutrition' },
      ]);
      return Array.isArray(granted) ? granted.length > 0 : !!granted;
    } catch {
      return false;
    }
  }

  async writeNutrition(entry: NutritionEntry): Promise<boolean> {
    try {
      if (!(await this.ensureInit())) return false;
      const when = new Date(entry.timestamp).toISOString();
      const grams = (v: number) => ({ value: Math.max(0, v), unit: 'grams' });
      await this.mod().insertRecords([
        {
          recordType: 'Nutrition',
          startTime: when,
          endTime: when,
          name: entry.name,
          mealType: HC_MEAL_TYPE[entry.mealType] ?? 0,
          energy: { value: Math.max(0, entry.calories), unit: 'kilocalories' },
          protein: grams(entry.protein),
          totalCarbohydrate: grams(entry.carbs),
          totalFat: grams(entry.fat),
        },
      ]);
      return true;
    } catch {
      return false;
    }
  }

  async getWeightSamples(days = 90): Promise<HealthWeightSample[]> {
    try {
      if (!(await this.ensureInit())) return [];
      const DAY_MS = 24 * 60 * 60 * 1000;
      const end = new Date();
      const start = new Date(end.getTime() - days * DAY_MS);
      const res = await this.mod().readRecords('Weight', {
        timeRangeFilter: {
          operator: 'between',
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
      });
      const records = res?.records ?? res ?? [];
      return records
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((r: any) => ({
          timestamp: new Date(r.time ?? r.startTime).getTime(),
          weightKg:
            r.weight?.inKilograms ??
            (r.weight?.inGrams != null ? r.weight.inGrams / 1000 : 0),
        }))
        .filter((s: HealthWeightSample) => s.weightKg > 0);
    } catch {
      return [];
    }
  }

  async getTrainingInsights(): Promise<TrainingInsights> {
    try {
      if (!(await this.ensureInit())) return trainingInsightsFromAppBurn(0, 0);
      const DAY_MS = 24 * 60 * 60 * 1000;
      const now = new Date();
      const weekStart = new Date(startOfDay(now.getTime() - 6 * DAY_MS));

      const totalWeek = await this.burnBetween(weekStart, now);
      const activeWeek = await this.sumRecords('ActiveCaloriesBurned', weekStart, now);
      const todayActive = await this.sumRecords(
        'ActiveCaloriesBurned',
        new Date(startOfDay()),
        now,
      );

      let workoutSessions7d = 0;
      try {
        const ex = await this.mod().readRecords('ExerciseSession', {
          timeRangeFilter: {
            operator: 'between',
            startTime: weekStart.toISOString(),
            endTime: now.toISOString(),
          },
        });
        workoutSessions7d = (ex?.records ?? ex ?? []).length;
      } catch {
        /* optional */
      }

      const typical = await this.typicalDailyBurn();
      const avgTotal7 = totalWeek / 7;
      const pct = typical > 0 ? Math.round(((avgTotal7 / typical) - 1) * 100) : 0;

      let loadLevel: TrainingInsights['loadLevel'] = 'normal';
      let message = `Averaging ${Math.round(avgTotal7).toLocaleString()} kcal/day this week.`;
      if (workoutSessions7d >= 4) {
        loadLevel = 'high';
        message = `${workoutSessions7d} workouts this week — training load is elevated. Fuel the work.`;
      } else if (pct > 8) {
        loadLevel = 'high';
        message = `High output week — burn up ${pct}% vs your 30-day average.`;
      } else if (pct < -8 || workoutSessions7d <= 1) {
        loadLevel = 'low';
        message =
          workoutSessions7d <= 1
            ? `Quiet week — ${workoutSessions7d} workout logged. Recovery or ramp-up?`
            : `Lighter week — ${Math.abs(pct)}% below your usual burn.`;
      }

      return {
        available: true,
        source: 'health',
        avgActiveBurn7d: activeWeek / 7,
        avgTotalBurn7d: avgTotal7,
        workoutSessions7d,
        todayActiveBurn: todayActive,
        burnVsTypicalPct: pct,
        loadLevel,
        message,
      };
    } catch {
      return trainingInsightsFromAppBurn(0, 0);
    }
  }
}
