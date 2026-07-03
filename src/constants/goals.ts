import { Goal } from '../types';
import { IconName } from '../components/Icon';

export const GOAL_OPTIONS: {
  value: Goal;
  icon: IconName;
  title: string;
  sub: string;
  weekly: number;
}[] = [
  {
    value: 'lose',
    icon: 'trending-down',
    title: 'Lose fat',
    sub: 'Eat a little under, keep protein high',
    weekly: 14000,
  },
  {
    value: 'maintain',
    icon: 'minus',
    title: 'Maintain',
    sub: 'Hold your weight, fuel your training',
    weekly: 17500,
  },
  {
    value: 'gain',
    icon: 'trending-up',
    title: 'Build muscle',
    sub: 'A steady surplus to grow on',
    weekly: 19600,
  },
];

export const WEEKLY_MIN = 7000;
export const WEEKLY_MAX = 42000;
export const WEEKLY_STEP = 500;

export function dailyFromWeekly(weekly: number): number {
  return Math.round(weekly / 7);
}

export function defaultWeekly(settings: {
  weeklyCalorieTarget: number | null;
  dailyCalorieTarget: number | null;
}): number {
  return (
    settings.weeklyCalorieTarget ??
    (settings.dailyCalorieTarget ? settings.dailyCalorieTarget * 7 : 17500)
  );
}
