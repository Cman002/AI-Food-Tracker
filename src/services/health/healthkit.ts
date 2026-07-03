import { HealthService, NutritionEntry, trainingInsightsFromAppBurn } from './HealthService';
import { HealthWeightSample, TrainingInsights } from '../../types';
import { startOfDay } from '../../utils/date';

const ACTIVE = 'HKQuantityTypeIdentifierActiveEnergyBurned';
const BASAL = 'HKQuantityTypeIdentifierBasalEnergyBurned';
const BODY_MASS = 'HKQuantityTypeIdentifierBodyMass';

const DIET_ENERGY = 'HKQuantityTypeIdentifierDietaryEnergyConsumed';
const DIET_PROTEIN = 'HKQuantityTypeIdentifierDietaryProtein';
const DIET_CARBS = 'HKQuantityTypeIdentifierDietaryCarbohydrates';
const DIET_FAT = 'HKQuantityTypeIdentifierDietaryFatTotal';
// Raw value of HKMetadataKeyFoodType — travels with the sample as the food name.
const FOOD_TYPE_KEY = 'HKFoodType';

/**
 * iOS HealthKit implementation via @kingstinct/react-native-healthkit.
 *
 * The module is a native (Nitro) module, so it only loads inside a proper dev
 * build — never in Expo Go. We require it lazily and type it as `any` so the
 * rest of the app compiles and runs even where the module is absent.
 */
export class HealthKitService implements HealthService {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private hk: any = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mod(): any {
    if (this.hk) return this.hk;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    this.hk = require('@kingstinct/react-native-healthkit');
    return this.hk;
  }

  async isAvailable(): Promise<boolean> {
    try {
      return await this.mod().isHealthDataAvailableAsync();
    } catch {
      return false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    try {
      return await this.mod().requestAuthorization({
        toRead: [ACTIVE, BASAL, BODY_MASS],
      });
    } catch {
      return false;
    }
  }

  private async sumBetween(
    identifier: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    try {
      const res = await this.mod().queryStatisticsForQuantity(
        identifier,
        ['cumulativeSum'],
        { filter: { startDate, endDate }, unit: 'kcal' },
      );
      return res?.sumQuantity?.quantity ?? 0;
    } catch {
      return 0;
    }
  }

  async todayBurn(): Promise<number> {
    const start = new Date(startOfDay());
    const now = new Date();
    const active = await this.sumBetween(ACTIVE, start, now);
    const basal = await this.sumBetween(BASAL, start, now);
    return active + basal;
  }

  async typicalDailyBurn(): Promise<number> {
    try {
      const DAY_MS = 24 * 60 * 60 * 1000;
      const end = new Date(startOfDay()); // exclude today (incomplete)
      const start = new Date(end.getTime() - 30 * DAY_MS);
      const collect = async (identifier: string): Promise<number> => {
        const results = await this.mod().queryStatisticsCollectionForQuantity(
          identifier,
          ['cumulativeSum'],
          start,
          { day: 1 },
          { filter: { startDate: start, endDate: end }, unit: 'kcal' },
        );
        const total = (results ?? []).reduce(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (acc: number, r: any) => acc + (r?.sumQuantity?.quantity ?? 0),
          0,
        );
        return total;
      };
      const active = await collect(ACTIVE);
      const basal = await collect(BASAL);
      return (active + basal) / 30;
    } catch {
      return 0;
    }
  }

  async requestNutritionWritePermission(): Promise<boolean> {
    try {
      return await this.mod().requestAuthorization({
        toRead: [],
        toWrite: [DIET_ENERGY, DIET_PROTEIN, DIET_CARBS, DIET_FAT],
      });
    } catch {
      return false;
    }
  }

  async writeNutrition(entry: NutritionEntry): Promise<boolean> {
    try {
      const when = new Date(entry.timestamp);
      const metadata = { [FOOD_TYPE_KEY]: entry.name };
      const save = async (id: string, unit: string, value: number) => {
        if (!(value > 0)) return;
        await this.mod().saveQuantitySample(id, unit, value, {
          start: when,
          end: when,
          metadata,
        });
      };
      await save(DIET_ENERGY, 'kcal', entry.calories);
      await save(DIET_PROTEIN, 'g', entry.protein);
      await save(DIET_CARBS, 'g', entry.carbs);
      await save(DIET_FAT, 'g', entry.fat);
      return true;
    } catch {
      return false;
    }
  }

  async getWeightSamples(days = 90): Promise<HealthWeightSample[]> {
    try {
      const DAY_MS = 24 * 60 * 60 * 1000;
      const end = new Date();
      const start = new Date(end.getTime() - days * DAY_MS);
      const results = await this.mod().queryQuantitySamples(BODY_MASS, {
        filter: { startDate: start, endDate: end },
        unit: 'kg',
        limit: 200,
      });
      return (results ?? []).map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (r: any) => ({
          timestamp: new Date(r.startDate ?? r.endDate).getTime(),
          weightKg: r.quantity ?? r.value ?? 0,
        }),
      ).filter((s: HealthWeightSample) => s.weightKg > 0);
    } catch {
      return [];
    }
  }

  async getTrainingInsights(): Promise<TrainingInsights> {
    try {
      const DAY_MS = 24 * 60 * 60 * 1000;
      const now = new Date();
      const weekStart = new Date(startOfDay(now.getTime() - 6 * DAY_MS));

      const activeWeek = await this.sumBetween(ACTIVE, weekStart, now);
      const totalWeek = await this.sumBetween(ACTIVE, weekStart, now) +
        await this.sumBetween(BASAL, weekStart, now);
      const todayActive = await this.sumBetween(ACTIVE, new Date(startOfDay()), now);
      const typical = await this.typicalDailyBurn();
      const avgTotal7 = totalWeek / 7;
      const pct = typical > 0 ? Math.round(((avgTotal7 / typical) - 1) * 100) : 0;

      let loadLevel: TrainingInsights['loadLevel'] = 'normal';
      let message = `Averaging ${Math.round(avgTotal7).toLocaleString()} kcal/day this week.`;
      if (pct > 8) {
        loadLevel = 'high';
        message = `High output week — burn up ${pct}% vs your 30-day average. Eat accordingly.`;
      } else if (pct < -8) {
        loadLevel = 'low';
        message = `Lighter week — running ${Math.abs(pct)}% below your usual burn.`;
      }

      return {
        available: true,
        source: 'health',
        avgActiveBurn7d: activeWeek / 7,
        avgTotalBurn7d: avgTotal7,
        workoutSessions7d: 0,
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
