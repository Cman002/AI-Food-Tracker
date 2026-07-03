import { MealType } from '../types';

/** Auto-guess meal type from local time: 4–11 breakfast, 11–16 lunch, 16–22 dinner, else snack. */
export function guessMealType(timestamp: number = Date.now()): MealType {
  const hour = new Date(timestamp).getHours();
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 22) return 'dinner';
  return 'snack';
}

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function mealTypeLabel(type: MealType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}
