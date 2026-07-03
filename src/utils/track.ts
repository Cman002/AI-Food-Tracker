import { TrackStatus } from '../types';
import { theme } from '../theme/theme';
import { fractionOfDayElapsed, fractionOfWeekElapsed } from './date';

export interface TrackInputs {
  eaten: number; // kcal consumed today
  dailyTarget: number; // typical burn or manual target
  now?: number;
}

export interface WeeklyTrackInputs {
  eaten: number; // kcal consumed this Mon–Sun week
  weeklyTarget: number;
  now?: number;
}

/**
 * On/off-track vs time-of-day pace.
 * pace = dailyTarget * fractionOfDayElapsed (min pace floor so early-morning
 * eating isn't instantly "OVER").
 */
export function computeTrackStatus({
  eaten,
  dailyTarget,
  now = Date.now(),
}: TrackInputs): TrackStatus {
  if (dailyTarget <= 0) return 'ON TRACK';
  const frac = Math.max(0.15, fractionOfDayElapsed(now));
  const pace = dailyTarget * frac;
  if (eaten <= pace * 1.05) return 'ON TRACK';
  if (eaten <= pace * 1.15) return 'WATCH';
  return 'OVER';
}

/** On/off-track vs Mon–Sun weekly pace. */
export function computeWeeklyTrackStatus({
  eaten,
  weeklyTarget,
  now = Date.now(),
}: WeeklyTrackInputs): TrackStatus {
  if (weeklyTarget <= 0) return 'ON TRACK';
  const frac = Math.max(1 / 7 * 0.15, fractionOfWeekElapsed(now));
  const pace = weeklyTarget * frac;
  if (eaten <= pace * 1.05) return 'ON TRACK';
  if (eaten <= pace * 1.15) return 'WATCH';
  return 'OVER';
}

export function trackStatusColor(status: TrackStatus): string {
  switch (status) {
    case 'ON TRACK':
      return theme.colors.good;
    case 'WATCH':
      return theme.colors.warn;
    case 'OVER':
      return theme.colors.bad;
  }
}
