import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';

import { theme } from '../theme/theme';
import { Label, PrimaryButton, GhostButton, SegmentedControl } from '../components/ui';
import { useAppStore } from '../store/useAppStore';
import { MealType, Meal } from '../types';
import { newId } from '../utils/id';
import { guessMealType, MEAL_TYPES, mealTypeLabel } from '../utils/mealType';
import { getMealById } from '../db/queries';

export default function ManualEntryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const addMeal = useAppStore((s) => s.addMeal);
  const editMeal = useAppStore((s) => s.editMeal);

  const [loaded, setLoaded] = useState(!isEdit);
  const [existing, setExisting] = useState<Meal | null>(null);
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [mealType, setMealType] = useState<MealType>(guessMealType());

  useEffect(() => {
    if (!isEdit || !id) return;
    getMealById(id).then((meal) => {
      if (meal) {
        setExisting(meal);
        setName(meal.name);
        setCalories(String(meal.totalCalories));
        setProtein(meal.protein ? String(meal.protein) : '');
        setCarbs(meal.carbs ? String(meal.carbs) : '');
        setFat(meal.fat ? String(meal.fat) : '');
        setMealType(meal.mealType);
      }
      setLoaded(true);
    });
  }, [isEdit, id]);

  const num = (s: string) => {
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : 0;
  };

  const canSave = name.trim().length > 0 && num(calories) > 0;

  const onSave = async () => {
    if (!canSave) return;
    if (isEdit && existing) {
      await editMeal({
        ...existing,
        name: name.trim(),
        totalCalories: Math.round(num(calories)),
        protein: num(protein),
        carbs: num(carbs),
        fat: num(fat),
        mealType,
      });
    } else {
      const meal: Meal = {
        id: newId(),
        timestamp: Date.now(),
        name: name.trim(),
        items: [],
        totalCalories: Math.round(num(calories)),
        protein: num(protein),
        carbs: num(carbs),
        fat: num(fat),
        confidence: 1,
        photoUri: null,
        photoUriSide: null,
        mealType,
        isManualEntry: true,
        dishId: null,
        cookingMethod: null,
        mealContext: null,
      };
      await addMeal(meal);
    }
    router.back();
  };

  if (!loaded) return <View style={styles.container} />;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Icon name="close" size={26} color={theme.colors.textSecondary} />
        </Pressable>
        <Text style={styles.title}>{isEdit ? 'Edit Meal' : 'Manual Entry'}</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 16 }}
        keyboardShouldPersistTaps="handled">
        <Field label="Meal name">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Chicken burrito bowl"
            placeholderTextColor={theme.colors.textSecondary}
            style={styles.input}
          />
        </Field>

        <Field label="Calories (kcal)">
          <TextInput
            value={calories}
            onChangeText={setCalories}
            placeholder="0"
            keyboardType="number-pad"
            placeholderTextColor={theme.colors.textSecondary}
            style={styles.input}
          />
        </Field>

        <View>
          <Label style={{ marginBottom: 8 }}>Macros (optional, grams)</Label>
          <View style={styles.macroRow}>
            <MacroInput label="Protein" value={protein} onChange={setProtein} />
            <MacroInput label="Carbs" value={carbs} onChange={setCarbs} />
            <MacroInput label="Fat" value={fat} onChange={setFat} />
          </View>
        </View>

        <View>
          <Label style={{ marginBottom: 8 }}>Meal type</Label>
          <SegmentedControl
            options={MEAL_TYPES.map((t) => ({ value: t, label: mealTypeLabel(t) }))}
            value={mealType}
            onChange={setMealType}
          />
        </View>

        <PrimaryButton
          title={isEdit ? 'SAVE CHANGES' : 'SAVE MEAL'}
          onPress={onSave}
          disabled={!canSave}
          style={{ marginTop: 8 }}
        />
        <GhostButton title="Cancel" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View>
      <Label style={{ marginBottom: 8 }}>{label}</Label>
      {children}
    </View>
  );
}

function MacroInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.macroCol}>
      <Text style={styles.macroLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="0"
        keyboardType="number-pad"
        placeholderTextColor={theme.colors.textSecondary}
        style={[styles.input, styles.macroInput]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  title: { color: theme.colors.textPrimary, fontSize: 17, fontWeight: '700' },
  input: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.colors.textPrimary,
    fontSize: 16,
  },
  macroRow: { flexDirection: 'row', gap: 8 },
  macroCol: { flex: 1 },
  macroLabel: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  macroInput: { textAlign: 'center' },
});
