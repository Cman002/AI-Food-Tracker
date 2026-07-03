import { Meal } from '../types';
import { startOfDay, lastNDays } from './date';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface DayAgg {
  dayTs: number;
  eaten: number;
  protein: number;
  mealCount: number;
}

/** Aggregate meals into per-day totals for a list of day-start timestamps. */
export function aggregateByDay(meals: Meal[], dayList: number[]): DayAgg[] {
  const map = new Map<number, DayAgg>();
  for (const d of dayList) {
    map.set(d, { dayTs: d, eaten: 0, protein: 0, mealCount: 0 });
  }
  for (const m of meals) {
    const key = startOfDay(m.timestamp);
    const agg = map.get(key);
    if (agg) {
      agg.eaten += m.totalCalories;
      agg.protein += m.protein;
      agg.mealCount += 1;
    }
  }
  return dayList.map((d) => map.get(d)!);
}

/** Last 7 days: filled = eaten within/under target (on target). */
export function daysOnTargetLast7(
  meals: Meal[],
  target: number,
  now: number = Date.now(),
): boolean[] {
  const days = lastNDays(7, now);
  const aggs = aggregateByDay(meals, days);
  return aggs.map((a) => a.mealCount > 0 && a.eaten <= target);
}

export interface WeeklyReview {
  daysLogged: number; // days with >=1 meal
  avgNet: number; // avg (eaten - burnBaseline) over logged days
  avgIntake: number;
  totalIntake: number; // sum of eaten this week (Mon–Sun)
  proteinAdherencePct: number | null; // null if no protein target
  biggest: { surplus: DayAgg | null; deficit: DayAgg | null };
}

/**
 * Mon–Sun rollup. `burnBaseline` is typical burn (or manual target) used to
 * derive net per day. `proteinTargetG` may be null when bodyweight is unset.
 */
export function computeWeeklyReview(
  meals: Meal[],
  burnBaseline: number,
  proteinTargetG: number | null,
  now: number = Date.now(),
): WeeklyReview {
  const week = currentWeekDays(now);
  const aggs = aggregateByDay(meals, week);
  const logged = aggs.filter((a) => a.mealCount > 0);
  const n = logged.length || 1;

  const totalIntake = logged.reduce((s, a) => s + a.eaten, 0);
  const avgIntake = totalIntake / n;
  const avgNet = avgIntake - burnBaseline;

  let proteinAdherencePct: number | null = null;
  if (proteinTargetG && proteinTargetG > 0 && logged.length > 0) {
    const adher =
      logged.reduce((s, a) => s + Math.min(1, a.protein / proteinTargetG), 0) /
      logged.length;
    proteinAdherencePct = Math.round(adher * 100);
  }

  let surplus: DayAgg | null = null;
  let deficit: DayAgg | null = null;
  for (const a of logged) {
    const net = a.eaten - burnBaseline;
    if (!surplus || net > surplus.eaten - burnBaseline) surplus = a;
    if (!deficit || net < deficit.eaten - burnBaseline) deficit = a;
  }

  return {
    daysLogged: logged.length,
    avgNet,
    avgIntake,
    totalIntake,
    proteinAdherencePct,
    biggest: { surplus, deficit },
  };
}

/** Day-start timestamps for the current Mon–Sun week. */
export function currentWeekDays(now: number = Date.now()): number[] {
  const today = startOfDay(now);
  const dow = new Date(today).getDay(); // 0 = Sun
  const mondayOffset = (dow + 6) % 7; // days since Monday
  const monday = today - mondayOffset * DAY_MS;
  return Array.from({ length: 7 }, (_, i) => monday + i * DAY_MS);
}
