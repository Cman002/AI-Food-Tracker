import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { Icon } from './Icon';

import { theme, confidenceBucket } from '../theme/theme';
import { Label, Metric, PrimaryButton, GhostButton, SegmentedControl } from './ui';
import { DishChipRow } from './DishChipRow';
import {
  FoodAnalysisResult,
  MealType,
  Dish,
  FoodItem,
  MealContext,
  SauceLevel,
} from '../types';
import { MEAL_TYPES, mealTypeLabel, guessMealType } from '../utils/mealType';
import { formatNumber, formatGrams } from '../utils/format';
import { Calibration } from '../utils/calibration';

interface Props {
  photoUri: string | null;
  result: FoodAnalysisResult;
  dishes: Dish[];
  selectedDishId: string | null;
  onChangeDish: (id: string | null) => void;
  mealContext: MealContext;
  onChangeMealContext: (c: MealContext) => void;
  calibration: Calibration | null;
  sauceLevel: SauceLevel | null;
  onApplySauce: (level: SauceLevel) => void;
  saving: boolean;
  onSave: (edited: FoodAnalysisResult, mealType: MealType) => void;
  onRetake: () => void;
  onCancel: () => void;
}

const MEAL_CONTEXTS: MealContext[] = ['home', 'restaurant', 'takeout'];
const SAUCE_LEVELS: SauceLevel[] = ['light', 'moderate', 'heavy'];
const SAUCE_KEYWORDS = /salad|bowl|pasta|stir fry|curry|wrap/i;

export function ReviewCard({
  photoUri,
  result,
  dishes,
  selectedDishId,
  onChangeDish,
  mealContext,
  onChangeMealContext,
  calibration,
  sauceLevel,
  onApplySauce,
  saving,
  onSave,
  onRetake,
  onCancel,
}: Props) {
  const [name, setName] = useState(result.mealName);
  const [items, setItems] = useState<FoodItem[]>(result.items);
  const [mealType, setMealType] = useState<MealType>(guessMealType());
  const [totalOverride, setTotalOverride] = useState(String(result.totalCalories));
  const [adjustApplied, setAdjustApplied] = useState(true);
  const [sauceOpen, setSauceOpen] = useState(false);

  // Re-sync editable fields whenever a fresh analysis arrives (re-analyze).
  useEffect(() => {
    setName(result.mealName);
    setItems(result.items);
    setTotalOverride(String(result.totalCalories));
    setAdjustApplied(true);
  }, [result]);

  const hasItems = items.length > 0;
  const baseTotal = useMemo(() => {
    if (hasItems) return items.reduce((a, i) => a + (i.calories || 0), 0);
    const n = parseInt(totalOverride, 10);
    return Number.isFinite(n) ? n : 0;
  }, [items, hasItems, totalOverride]);

  const adjustment = calibration && adjustApplied ? calibration.avgDelta : 0;
  const total = baseTotal + adjustment;

  const conf = confidenceBucket(result.confidence);
  const autoShowSauce =
    result.confidence < 0.65 || SAUCE_KEYWORDS.test(result.mealName);
  const showSauce = autoShowSauce || sauceLevel !== null;
  const sauceExpanded = sauceOpen || sauceLevel !== null;

  const updateItemCalories = (index: number, text: string) => {
    const n = parseInt(text, 10);
    setItems((prev) =>
      prev.map((it, i) =>
        i === index ? { ...it, calories: Number.isFinite(n) ? n : 0 } : it,
      ),
    );
  };

  const handleSave = () => {
    onSave(
      { ...result, mealName: name.trim() || 'Meal', items, totalCalories: total },
      mealType,
    );
  };

  const adjustStr =
    calibration && calibration.avgDelta >= 0
      ? `+${calibration.avgDelta}`
      : `${calibration?.avgDelta ?? 0}`;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
      keyboardShouldPersistTaps="handled">
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
      ) : null}

      {/* Name */}
      <View>
        <Label style={{ marginBottom: 6 }}>Meal name</Label>
        <TextInput value={name} onChangeText={setName} style={styles.nameInput} />
      </View>

      {/* Total + confidence */}
      <View style={styles.totalRow}>
        <View>
          <Label>Total</Label>
          {hasItems ? (
            <View style={styles.totalInline}>
              <Metric size={48}>{formatNumber(total)}</Metric>
              <Text style={styles.kcalUnit}>kcal</Text>
            </View>
          ) : (
            <View style={styles.totalInline}>
              <TextInput
                value={totalOverride}
                onChangeText={setTotalOverride}
                keyboardType="number-pad"
                style={styles.totalInput}
              />
              <Text style={styles.kcalUnit}>kcal</Text>
            </View>
          )}
        </View>
        <View style={[styles.confChip, { borderColor: conf.color }]}>
          <Text style={[styles.confText, { color: conf.color }]}>{conf.label}</Text>
          <Text style={styles.confSub}>confidence</Text>
        </View>
      </View>

      {/* Personal calibration chip */}
      {calibration && adjustApplied ? (
        <View style={styles.calibChip}>
          <Icon name="trending-up" size={14} color={theme.colors.accent} />
          <Text style={styles.calibText}>
            TUNED TO HOW YOU USUALLY LOG THIS{'  '}
            <Text style={styles.calibDelta}>{adjustStr} kcal</Text>
          </Text>
          <Pressable onPress={() => setAdjustApplied(false)} hitSlop={8}>
            <Icon name="close" size={16} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      {/* Items */}
      {hasItems ? (
        <View style={styles.itemsBox}>
          <Label style={{ marginBottom: 4 }}>Items</Label>
          {items.map((item, i) => (
            <View key={`${item.name}-${i}`} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemPortion}>{item.portionEstimate}</Text>
              </View>
              <TextInput
                value={String(item.calories)}
                onChangeText={(t) => updateItemCalories(i, t)}
                keyboardType="number-pad"
                style={styles.itemInput}
              />
              <Text style={styles.itemKcal}>kcal</Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Macros */}
      <View style={styles.macros}>
        <MacroPill label="P" value={formatGrams(result.protein)} />
        <MacroPill label="C" value={formatGrams(result.carbs)} />
        <MacroPill label="F" value={formatGrams(result.fat)} />
      </View>

      {/* Notes */}
      {result.notes ? (
        <View style={styles.notes}>
          <Icon name="info" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.notesText}>{result.notes}</Text>
        </View>
      ) : null}

      {/* Sauce / dressing flag (auto-shown for likely-saucy or low-confidence) */}
      {showSauce ? (
        <View style={styles.sauceBox}>
          <Pressable
            style={styles.sauceHeader}
            onPress={() => setSauceOpen((v) => !v)}>
            <Icon name="droplet" size={18} color={theme.colors.accent} />
            <Text style={styles.sauceTitle}>Any sauce or dressing?</Text>
            <Icon
              name={sauceExpanded ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={theme.colors.textSecondary}
            />
          </Pressable>
          {sauceExpanded ? (
            <View style={styles.sauceLevels}>
              {SAUCE_LEVELS.map((lvl) => {
                const active = sauceLevel === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => onApplySauce(lvl)}
                    style={[styles.sauceChip, active && styles.sauceChipActive]}>
                    <Text style={[styles.sauceChipText, active && styles.sauceChipTextActive]}>
                      {lvl.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Meal type */}
      <View>
        <Label style={{ marginBottom: 8 }}>Meal type</Label>
        <SegmentedControl
          options={MEAL_TYPES.map((t) => ({ value: t, label: mealTypeLabel(t) }))}
          value={mealType}
          onChange={setMealType}
        />
      </View>

      {/* Meal context — HOME / RESTAURANT / TAKEOUT (re-analyzes) */}
      <View>
        <Label style={{ marginBottom: 8 }}>Where from · tap to re-estimate</Label>
        <SegmentedControl
          options={MEAL_CONTEXTS.map((c) => ({
            value: c,
            label: c.charAt(0).toUpperCase() + c.slice(1),
          }))}
          value={mealContext}
          onChange={onChangeMealContext}
        />
      </View>

      {/* Dish (tap to change → re-analyze) */}
      <View>
        <Label style={{ marginBottom: 8 }}>Reference dish · tap to re-analyze</Label>
        <DishChipRow dishes={dishes} selectedDishId={selectedDishId} onSelect={onChangeDish} />
      </View>

      <PrimaryButton title="SAVE" onPress={handleSave} loading={saving} />
      <View style={styles.secondaryRow}>
        <GhostButton title="Retake" onPress={onRetake} />
        <GhostButton title="Cancel" onPress={onCancel} color={theme.colors.bad} />
      </View>
    </ScrollView>
  );
}

function MacroPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.macroPill}>
      <Text style={styles.macroPillLabel}>{label}</Text>
      <Text style={styles.macroPillValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  photo: { width: '100%', height: 200, borderRadius: 12, backgroundColor: theme.colors.card },
  nameInput: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.colors.textPrimary,
    fontSize: 17,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  totalInline: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  totalInput: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 48,
    color: theme.colors.textPrimary,
    minWidth: 100,
    padding: 0,
  },
  kcalUnit: { color: theme.colors.textSecondary, fontSize: 14, marginBottom: 8 },
  confChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  confText: { fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  confSub: {
    color: theme.colors.textSecondary,
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  calibChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  calibText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  calibDelta: { color: theme.colors.accent },
  itemsBox: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemName: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '500' },
  itemPortion: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 1 },
  itemInput: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    minWidth: 62,
    textAlign: 'right',
  },
  itemKcal: { color: theme.colors.textSecondary, fontSize: 10 },
  macros: { flexDirection: 'row', gap: 8 },
  macroPill: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 10,
    paddingVertical: 10,
  },
  macroPillLabel: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '700' },
  macroPillValue: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '700' },
  notes: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 10,
    padding: 10,
  },
  notesText: { color: theme.colors.textSecondary, fontSize: 12, flex: 1, lineHeight: 17 },
  sauceBox: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  sauceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sauceTitle: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  sauceLevels: { flexDirection: 'row', gap: 8 },
  sauceChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    alignItems: 'center',
  },
  sauceChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accent },
  sauceChipText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  sauceChipTextActive: { color: '#00121F' },
  secondaryRow: { flexDirection: 'row', justifyContent: 'space-around' },
});
