import { Meal, TrackStatus } from '../types';
import { computeTrackStatus, computeWeeklyTrackStatus } from '../utils/track';
import { fractionOfDayElapsed, fractionOfWeekElapsed } from '../utils/date';
import { aggregateByDay, currentWeekDays } from '../utils/insights';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface DailyMetrics {
  eaten: number;
  burned: number;
  net: number; // eaten - burned
  typicalBurn: number;
  baseTarget: number; // before training-day adjustment
  dailyTarget: number; // effective target (may be adjusted up on high-output days)
  remaining: number; // target - eaten (can be negative)
  progress: number; // eaten / target, clamped 0–1 for the inner ring
  burnProgress: number; // burned / typical, clamped 0–1 for the outer ring
  status: TrackStatus;
  statusLine: string; // plain-language readout
  aheadOfPace: number; // pace - eaten (positive = ahead / room to eat)
  protein: number;
  carbs: number;
  fat: number;
  proteinTargetG: number | null;
  usingHealth: boolean;
  highOutputDay: boolean;
  trainingAdjustment: number; // kcal added on a high-output day
}

export interface MetricsInputs {
  meals: Meal[];
  todayBurn: number;
  typicalBurn: number;
  useHealthBurn: boolean;
  manualTarget: number | null;
  healthAuthorized: boolean;
  bodyweightKg: number | null;
  proteinTargetGperKg: number;
  now?: number;
}

const HIGH_OUTPUT_FACTOR = 1.2; // >20% above typical pace
const MIN_FRAC_FOR_TRAINING = 0.4; // only surface after ~mid-afternoon

export function computeDailyMetrics({
  meals,
  todayBurn,
  typicalBurn,
  useHealthBurn,
  manualTarget,
  healthAuthorized,
  bodyweightKg,
  proteinTargetGperKg,
  now = Date.now(),
}: MetricsInputs): DailyMetrics {
  const eaten = meals.reduce((a, m) => a + m.totalCalories, 0);
  const protein = meals.reduce((a, m) => a + m.protein, 0);
  const carbs = meals.reduce((a, m) => a + m.carbs, 0);
  const fat = meals.reduce((a, m) => a + m.fat, 0);

  const usingHealth = useHealthBurn && healthAuthorized && typicalBurn > 0;
  const baseTarget = usingHealth ? typicalBurn : manualTarget ?? 2500;
  const burned = healthAuthorized ? todayBurn : 0;

  const frac = fractionOfDayElapsed(now);

  // Training-day awareness: if projected full-day burn is trending well above
  // typical, nudge the target UP — the anti-dopamine feature that says "eat more".
  const projectedBurn = frac > 0 ? burned / frac : burned;
  const highOutputDay =
    usingHealth &&
    frac >= MIN_FRAC_FOR_TRAINING &&
    projectedBurn > typicalBurn * HIGH_OUTPUT_FACTOR;
  const trainingAdjustment = highOutputDay
    ? Math.round(projectedBurn - typicalBurn)
    : 0;

  const dailyTarget = baseTarget + trainingAdjustment;

  const remaining = dailyTarget - eaten;
  const progress = dailyTarget > 0 ? Math.min(1, eaten / dailyTarget) : 0;
  const burnProgress = typicalBurn > 0 ? Math.min(1, burned / typicalBurn) : 0;
  const status = computeTrackStatus({ eaten, dailyTarget, now });

  const pace = dailyTarget * Math.max(0.15, frac);
  const aheadOfPace = Math.round(pace - eaten);

  const proteinTargetG =
    bodyweightKg && bodyweightKg > 0
      ? Math.round(bodyweightKg * proteinTargetGperKg)
      : null;

  const statusLine = buildStatusLine({
    highOutputDay,
    trainingAdjustment,
    aheadOfPace,
  });

  return {
    eaten,
    burned,
    net: eaten - burned,
    typicalBurn,
    baseTarget,
    dailyTarget,
    remaining,
    progress,
    burnProgress,
    status,
    statusLine,
    aheadOfPace,
    protein,
    carbs,
    fat,
    proteinTargetG,
    usingHealth,
    highOutputDay,
    trainingAdjustment,
  };
}

function buildStatusLine({
  highOutputDay,
  trainingAdjustment,
  aheadOfPace,
}: {
  highOutputDay: boolean;
  trainingAdjustment: number;
  aheadOfPace: number;
}): string {
  if (highOutputDay && trainingAdjustment > 0) {
    return `HIGH OUTPUT DAY · target adjusted +${trainingAdjustment.toLocaleString('en-US')} kcal`;
  }
  if (aheadOfPace >= 0) {
    return `${aheadOfPace.toLocaleString('en-US')} kcal ahead of pace`;
  }
  return `${Math.abs(aheadOfPace).toLocaleString('en-US')} kcal over pace`;
}

// ---------- Weekly view ----------

export interface WeeklyMetrics {
  eaten: number;
  weeklyTarget: number;
  remaining: number;
  progress: number;
  weekProgress: number; // fraction of week elapsed — outer ring
  status: TrackStatus;
  statusLine: string;
  aheadOfPace: number;
  daysLogged: number;
  dailyAvg: number;
  protein: number;
  carbs: number;
  fat: number;
  proteinTargetG: number | null;
  weekProteinTarget: number | null;
  dayIntakes: number[];
  dayLogged: boolean[];
  weekMeals: Meal[];
}

export interface WeeklyMetricsInputs {
  meals: Meal[];
  weeklyTarget: number;
  bodyweightKg: number | null;
  proteinTargetGperKg: number;
  now?: number;
}

export function computeWeeklyMetrics({
  meals,
  weeklyTarget,
  bodyweightKg,
  proteinTargetGperKg,
  now = Date.now(),
}: WeeklyMetricsInputs): WeeklyMetrics {
  const weekDays = currentWeekDays(now);
  const aggs = aggregateByDay(meals, weekDays);
  const weekStart = weekDays[0];
  const weekEnd = weekDays[6] + DAY_MS;

  const weekMeals = meals.filter(
    (m) => m.timestamp >= weekStart && m.timestamp < weekEnd,
  );

  const eaten = aggs.reduce((s, a) => s + a.eaten, 0);
  const protein = aggs.reduce((s, a) => s + a.protein, 0);
  const carbs = weekMeals.reduce((s, m) => s + m.carbs, 0);
  const fat = weekMeals.reduce((s, m) => s + m.fat, 0);

  const daysLogged = aggs.filter((a) => a.mealCount > 0).length;
  const dailyAvg = daysLogged > 0 ? eaten / daysLogged : 0;
  const remaining = weeklyTarget - eaten;
  const progress = weeklyTarget > 0 ? Math.min(1, eaten / weeklyTarget) : 0;
  const weekProgress = fractionOfWeekElapsed(now);

  const status = computeWeeklyTrackStatus({ eaten, weeklyTarget, now });

  const paceFrac = Math.max(1 / 7 * 0.15, weekProgress);
  const pace = weeklyTarget * paceFrac;
  const aheadOfPace = Math.round(pace - eaten);

  const proteinTargetG =
    bodyweightKg && bodyweightKg > 0
      ? Math.round(bodyweightKg * proteinTargetGperKg)
      : null;
  const weekProteinTarget = proteinTargetG ? proteinTargetG * 7 : null;

  return {
    eaten,
    weeklyTarget,
    remaining,
    progress,
    weekProgress,
    status,
    statusLine: buildWeeklyStatusLine(aheadOfPace),
    aheadOfPace,
    daysLogged,
    dailyAvg,
    protein,
    carbs,
    fat,
    proteinTargetG,
    weekProteinTarget,
    dayIntakes: aggs.map((a) => a.eaten),
    dayLogged: aggs.map((a) => a.mealCount > 0),
    weekMeals: weekMeals.sort((a, b) => b.timestamp - a.timestamp),
  };
}

function buildWeeklyStatusLine(aheadOfPace: number): string {
  if (aheadOfPace >= 0) {
    return `${aheadOfPace.toLocaleString('en-US')} kcal ahead of weekly pace`;
  }
  return `${Math.abs(aheadOfPace).toLocaleString('en-US')} kcal over weekly pace`;
}
