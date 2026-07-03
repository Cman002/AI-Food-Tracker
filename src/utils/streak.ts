import { Meal, StreakInfo } from '../types';
import { startOfDay } from './date';

const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_MEALS_PER_DAY = 2; // a day "counts" if >=2 meals logged

/**
 * Streak = consistency of logging (>=2 meals/day), NOT staying under target.
 * Punishing surplus days on hard training days would create bad incentives.
 */
export function computeStreak(meals: Meal[], now: number = Date.now()): StreakInfo {
  const counts = new Map<number, number>();
  for (const m of meals) {
    const d = startOfDay(m.timestamp);
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }

  const loggedDays = [...counts.entries()]
    .filter(([, c]) => c >= MIN_MEALS_PER_DAY)
    .map(([d]) => d)
    .sort((a, b) => a - b);
  const loggedSet = new Set(loggedDays);

  // Current streak: consecutive logged days ending today (or yesterday if today
  // isn't logged yet — the streak is still alive until the day ends).
  const today = startOfDay(now);
  let cursor = loggedSet.has(today) ? today : today - DAY_MS;
  let current = 0;
  while (loggedSet.has(cursor)) {
    current++;
    cursor -= DAY_MS;
  }

  // Longest run.
  let longest = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of loggedDays) {
    run = prev !== null && d === prev + DAY_MS ? run + 1 : 1;
    if (run > longest) longest = run;
    prev = d;
  }

  return { current, longest, loggedDays };
}

/** Buckets meal calories into `bucketCount` even slots across the day (for a sparkline). */
export function hourlyIntake(
  meals: Meal[],
  bucketCount = 12,
  now: number = Date.now(),
): number[] {
  const start = startOfDay(now);
  const slot = DAY_MS / bucketCount;
  const buckets = new Array<number>(bucketCount).fill(0);
  for (const m of meals) {
    const idx = Math.min(
      bucketCount - 1,
      Math.max(0, Math.floor((m.timestamp - start) / slot)),
    );
    buckets[idx] += m.totalCalories;
  }
  return buckets;
}
