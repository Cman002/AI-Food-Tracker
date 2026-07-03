import { Dish } from '../types';
import { newId } from '../utils/id';
import { getDishes, insertDish } from './queries';

/** Common reference dishes offered on first launch / first add. */
export const DISH_PRESETS: Omit<Dish, 'id' | 'isDefault'>[] = [
  { name: 'Standard dinner plate', type: 'plate', diameterCm: 26, capacityMl: null },
  { name: 'Side plate', type: 'plate', diameterCm: 20, capacityMl: null },
  { name: 'Cereal bowl', type: 'bowl', diameterCm: null, capacityMl: 500 },
  { name: 'Meal-prep container', type: 'container', diameterCm: null, capacityMl: 750 },
  { name: 'Pint glass', type: 'glass', diameterCm: null, capacityMl: 473 },
  { name: 'Mug', type: 'mug', diameterCm: null, capacityMl: 350 },
];

/** Seed presets only if the user has no dishes yet. Makes the first one default. */
export async function seedDishesIfEmpty(): Promise<void> {
  const existing = await getDishes();
  if (existing.length > 0) return;
  for (let i = 0; i < DISH_PRESETS.length; i++) {
    const p = DISH_PRESETS[i];
    await insertDish({ id: newId(), isDefault: i === 0, ...p });
  }
}

export function presetToDish(
  preset: Omit<Dish, 'id' | 'isDefault'>,
  isDefault = false,
): Dish {
  return { id: newId(), isDefault, ...preset };
}
