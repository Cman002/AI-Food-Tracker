import { Correction } from '../types';

/** Corrections required on a food name before we auto-apply calibration. */
export const MIN_CORRECTIONS = 3;

/** Number of most-recent corrections averaged into the calibration factor. */
const ROLLING_WINDOW = 5;

export interface Calibration {
  avgDelta: number; // rounded kcal adjustment (userValue - aiEstimate)
  count: number; // total corrections observed for this food
}

/**
 * Compute a personal calibration factor from a food's correction history.
 * `corrections` must be sorted most-recent first. Returns null until we have
 * enough signal (>= MIN_CORRECTIONS) to trust the pattern.
 */
export function computeCalibration(corrections: Correction[]): Calibration | null {
  if (corrections.length < MIN_CORRECTIONS) return null;
  const recent = corrections.slice(0, ROLLING_WINDOW);
  const avg = recent.reduce((a, c) => a + c.delta, 0) / recent.length;
  const rounded = Math.round(avg);
  if (rounded === 0) return null;
  return { avgDelta: rounded, count: corrections.length };
}
