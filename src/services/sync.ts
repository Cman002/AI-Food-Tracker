import { supabase } from './supabase';
import { useAuthStore } from '../store/useAuthStore';
import { useSyncStore } from '../store/useSyncStore';
import { useAppStore } from '../store/useAppStore';
import {
  getMealsSince,
  getMealById,
  insertMeal,
  getDishes,
  insertDish,
  updateDish,
  getSettings,
  saveSettings,
  getAllCorrections,
  insertCorrection,
  getAllWeightLogs,
  insertWeightLog,
} from '../db/queries';
import { Meal, Dish, Correction, WeightLog } from '../types';

/**
 * Offline-first sync (v1, last-write-wins per row, no fancy conflict handling):
 *  - pull remote rows for the signed-in user and adopt any not present locally
 *  - push all local rows (upsert) tagged with user_id
 * The "push everything" strategy is naturally idempotent, so it doubles as the
 * offline queue: any failed push simply retries on the next sync.
 */

function userId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
}

function canSync(): boolean {
  return !!supabase && !!userId();
}

const mealToRow = (m: Meal, uid: string) => ({
  id: m.id,
  user_id: uid,
  timestamp: m.timestamp,
  name: m.name,
  items: m.items,
  total_calories: m.totalCalories,
  protein: m.protein,
  carbs: m.carbs,
  fat: m.fat,
  confidence: m.confidence,
  meal_type: m.mealType,
  is_manual_entry: m.isManualEntry,
  dish_id: m.dishId,
  cooking_method: m.cookingMethod,
  meal_context: m.mealContext,
  updated_at: new Date().toISOString(),
});

const rowToMeal = (r: any): Meal => ({
  id: r.id,
  timestamp: r.timestamp,
  name: r.name,
  items: r.items ?? [],
  totalCalories: r.total_calories,
  protein: r.protein,
  carbs: r.carbs,
  fat: r.fat,
  confidence: r.confidence ?? 0,
  photoUri: null, // photos are device-local; not synced in v1
  photoUriSide: null,
  mealType: r.meal_type,
  isManualEntry: !!r.is_manual_entry,
  dishId: r.dish_id ?? null,
  cookingMethod: r.cooking_method ?? null,
  mealContext: r.meal_context ?? null,
});

const correctionToRow = (c: Correction, uid: string) => ({
  id: c.id,
  user_id: uid,
  timestamp: c.timestamp,
  food_name_normalized: c.foodNameNormalized,
  ai_estimate: c.aiEstimate,
  user_value: c.userValue,
  delta: c.delta,
});

const rowToCorrection = (r: any): Correction => ({
  id: r.id,
  timestamp: r.timestamp,
  foodNameNormalized: r.food_name_normalized,
  aiEstimate: r.ai_estimate,
  userValue: r.user_value,
  delta: r.delta,
});

const dishToRow = (d: Dish, uid: string) => ({
  id: d.id,
  user_id: uid,
  name: d.name,
  type: d.type,
  diameter_cm: d.diameterCm,
  capacity_ml: d.capacityMl,
  is_default: d.isDefault,
  updated_at: new Date().toISOString(),
});

const rowToDish = (r: any): Dish => ({
  id: r.id,
  name: r.name,
  type: r.type,
  diameterCm: r.diameter_cm ?? null,
  capacityMl: r.capacity_ml ?? null,
  isDefault: !!r.is_default,
});

const weightLogToRow = (w: WeightLog, uid: string) => ({
  id: w.id,
  user_id: uid,
  timestamp: w.timestamp,
  weight_kg: w.weightKg,
  source: w.source,
  confidence: w.confidence,
  notes: w.notes,
  updated_at: new Date().toISOString(),
});

const rowToWeightLog = (r: any): WeightLog => ({
  id: r.id,
  timestamp: r.timestamp,
  weightKg: r.weight_kg,
  source: r.source ?? 'manual',
  photoUri: null, // photos are device-local; not synced in v1
  confidence: r.confidence ?? null,
  notes: r.notes ?? null,
});

let syncing = false;
let queued = false;

export async function startSync(): Promise<void> {
  if (!canSync() || !supabase) return;
  if (syncing) {
    queued = true;
    return;
  }
  syncing = true;
  const uid = userId()!;
  const sync = useSyncStore.getState();
  sync.set({ state: 'syncing' });

  try {
    // --- PULL ---
    const [remoteMeals, remoteDishes, remoteSettings, remoteCorrections, remoteWeightLogs] =
      await Promise.all([
        supabase.from('meals').select('*').eq('user_id', uid),
        supabase.from('dishes').select('*').eq('user_id', uid),
        supabase.from('settings').select('*').eq('user_id', uid).maybeSingle(),
        supabase.from('corrections').select('*').eq('user_id', uid),
        supabase.from('weight_logs').select('*').eq('user_id', uid),
      ]);

    if (remoteMeals.data) {
      for (const row of remoteMeals.data) {
        const exists = await getMealById(row.id);
        if (!exists) await insertMeal(rowToMeal(row));
      }
    }
    if (remoteCorrections.data) {
      const localIds = new Set((await getAllCorrections()).map((c) => c.id));
      for (const row of remoteCorrections.data) {
        if (!localIds.has(row.id)) await insertCorrection(rowToCorrection(row));
      }
    }
    if (remoteDishes.data) {
      const localDishes = await getDishes();
      const localIds = new Set(localDishes.map((d) => d.id));
      for (const row of remoteDishes.data) {
        const d = rowToDish(row);
        if (localIds.has(d.id)) await updateDish(d);
        else await insertDish(d);
      }
    }
    if (remoteSettings.data) {
      const r = remoteSettings.data;
      await saveSettings({
        dailyCalorieTarget: r.daily_target ?? null,
        useHealthBurn: !!r.use_health_burn,
        bodyweightKg: r.bodyweight_kg ?? null,
        proteinTargetGperKg: r.protein_target_g_per_kg ?? 1.8,
        goal: r.goal ?? 'maintain',
        weeklyCalorieTarget: r.weekly_target ?? null,
        writeToHealth: !!r.write_to_health,
        weightUnit: r.weight_unit ?? 'kg',
      });
    }
    if (remoteWeightLogs.data) {
      const localIds = new Set((await getAllWeightLogs()).map((w) => w.id));
      for (const row of remoteWeightLogs.data) {
        if (!localIds.has(row.id)) await insertWeightLog(rowToWeightLog(row));
      }
    }

    // --- PUSH ---
    const localMeals = await getMealsSince(0);
    const localDishes = await getDishes();
    const localSettings = await getSettings();
    const localCorrections = await getAllCorrections();
    const localWeightLogs = await getAllWeightLogs();

    if (localMeals.length) {
      await supabase.from('meals').upsert(localMeals.map((m) => mealToRow(m, uid)));
    }
    if (localDishes.length) {
      await supabase.from('dishes').upsert(localDishes.map((d) => dishToRow(d, uid)));
    }
    if (localCorrections.length) {
      await supabase
        .from('corrections')
        .upsert(localCorrections.map((c) => correctionToRow(c, uid)));
    }
    if (localWeightLogs.length) {
      await supabase
        .from('weight_logs')
        .upsert(localWeightLogs.map((w) => weightLogToRow(w, uid)));
    }
    await supabase.from('settings').upsert({
      user_id: uid,
      daily_target: localSettings.dailyCalorieTarget,
      use_health_burn: localSettings.useHealthBurn,
      onboarding_complete: localSettings.onboardingComplete,
      bodyweight_kg: localSettings.bodyweightKg,
      protein_target_g_per_kg: localSettings.proteinTargetGperKg,
      dish_tooltip_seen: localSettings.dishTooltipSeen,
      goal: localSettings.goal,
      weekly_target: localSettings.weeklyCalorieTarget,
      write_to_health: localSettings.writeToHealth,
      weight_unit: localSettings.weightUnit,
      updated_at: new Date().toISOString(),
    });

    // Refresh local UI from adopted data.
    await useAppStore.getState().refreshToday();
    await useAppStore.getState().reloadDishes();
    await useAppStore.getState().refreshWeightLogs();

    sync.set({ state: 'synced', lastSyncedAt: Date.now() });
  } catch {
    sync.set({ state: 'offline' });
  } finally {
    syncing = false;
    if (queued) {
      queued = false;
      startSync().catch(() => {});
    }
  }
}

/** Debounced push after a local change. */
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
export function queueSync(): void {
  if (!canSync()) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => startSync().catch(() => {}), 1500);
}

export async function deleteRemoteMeal(id: string): Promise<void> {
  if (!canSync() || !supabase) return;
  try {
    await supabase.from('meals').delete().eq('id', id).eq('user_id', userId()!);
  } catch {
    /* ignore; will reconcile on next full sync */
  }
}

/** Purge all server-side rows for the current user (for "Delete all data"). */
export async function purgeRemoteData(): Promise<void> {
  if (!canSync() || !supabase) return;
  const uid = userId()!;
  try {
    await Promise.all([
      supabase.from('meals').delete().eq('user_id', uid),
      supabase.from('dishes').delete().eq('user_id', uid),
      supabase.from('settings').delete().eq('user_id', uid),
      supabase.from('corrections').delete().eq('user_id', uid),
      supabase.from('weight_logs').delete().eq('user_id', uid),
    ]);
  } catch {
    /* ignore */
  }
}
