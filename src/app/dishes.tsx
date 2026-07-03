import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';

import { theme } from '../theme/theme';
import { Label, PrimaryButton, GhostButton } from '../components/ui';
import { DishIcon } from '../components/DishIcon';
import { useAppStore } from '../store/useAppStore';
import { Dish, DishType } from '../types';
import { newId } from '../utils/id';
import { insertDish, updateDish, deleteDish, setDefaultDish } from '../db/queries';

const DISH_TYPES: DishType[] = ['plate', 'bowl', 'container', 'glass', 'mug'];

const SIZE_PRESETS: Record<DishType, number[]> = {
  plate: [20, 23, 26, 28],
  bowl: [350, 500, 700],
  container: [500, 750, 1000],
  glass: [250, 350, 500],
  mug: [250, 350, 450],
};

const unitFor = (t: DishType): 'cm' | 'ml' => (t === 'plate' ? 'cm' : 'ml');
const dishSizeLabel = (d: Dish): string =>
  d.diameterCm ? `${d.diameterCm} cm` : d.capacityMl ? `${d.capacityMl} ml` : '';
const defaultName = (t: DishType, size: number): string => `${size} ${unitFor(t)} ${t}`;

type Step = 'type' | 'size' | 'name';
interface Flow {
  id: string | null;
  step: Step;
  type: DishType;
  size: string;
  name: string;
  nameEdited: boolean;
  isDefault: boolean;
}

export default function DishesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dishes = useAppStore((s) => s.dishes);
  const reloadDishes = useAppStore((s) => s.reloadDishes);

  const [flow, setFlow] = useState<Flow | null>(null);

  const openNew = () =>
    setFlow({ id: null, step: 'type', type: 'plate', size: '', name: '', nameEdited: false, isDefault: dishes.length === 0 });

  const openEdit = (d: Dish) =>
    setFlow({
      id: d.id,
      step: 'size',
      type: d.type,
      size: String(d.diameterCm ?? d.capacityMl ?? ''),
      name: d.name,
      nameEdited: true,
      isDefault: d.isDefault,
    });

  const save = async () => {
    if (!flow) return;
    const size = parseFloat(flow.size);
    const isCm = unitFor(flow.type) === 'cm';
    const name = flow.name.trim() || (Number.isFinite(size) ? defaultName(flow.type, size) : flow.type);
    const dish: Dish = {
      id: flow.id ?? newId(),
      name,
      type: flow.type,
      diameterCm: isCm && Number.isFinite(size) ? size : null,
      capacityMl: !isCm && Number.isFinite(size) ? size : null,
      isDefault: flow.isDefault,
    };
    if (flow.id) await updateDish(dish);
    else await insertDish(dish);
    if (flow.isDefault) await setDefaultDish(dish.id);
    await reloadDishes();
    setFlow(null);
  };

  const remove = (d: Dish) => {
    Alert.alert('Delete dish?', `Remove "${d.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDish(d.id);
          await reloadDishes();
          setFlow(null);
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Icon name="close" size={26} color={theme.colors.textSecondary} />
        </Pressable>
        <Text style={styles.title}>My Dishes</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <Text style={styles.hint}>
          Tag a known dish in the camera and portion estimates get much more
          accurate. Measure one with a ruler once.
        </Text>

        <View style={styles.grid}>
          {dishes.map((d) => (
            <Pressable key={d.id} style={styles.cardWrap} onPress={() => openEdit(d)}>
              <View style={styles.dishCard}>
                {d.isDefault ? <Text style={styles.defaultTag}>DEFAULT</Text> : null}
                <DishIcon type={d.type} size={44} />
                <Text style={styles.dishName} numberOfLines={1}>{d.name}</Text>
                <Text style={styles.dishSize}>{dishSizeLabel(d)}</Text>
              </View>
            </Pressable>
          ))}

          {/* Add card */}
          <Pressable style={styles.cardWrap} onPress={openNew}>
            <View style={[styles.dishCard, styles.addCard]}>
              <Icon name="plus" size={34} color={theme.colors.accent} />
              <Text style={styles.addLabel}>ADD DISH</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <AddDishFlow
        flow={flow}
        setFlow={setFlow}
        onSave={save}
        onDelete={flow?.id ? () => remove(dishes.find((d) => d.id === flow.id)!) : undefined}
      />
    </View>
  );
}

function AddDishFlow({
  flow,
  setFlow,
  onSave,
  onDelete,
}: {
  flow: Flow | null;
  setFlow: (f: Flow | null) => void;
  onSave: () => void;
  onDelete?: () => void;
}) {
  const insets = useSafeAreaInsets();
  if (!flow) return <Modal visible={false} transparent><View /></Modal>;

  const unit = unitFor(flow.type);

  const setType = (type: DishType) =>
    setFlow({ ...flow, type, size: '', step: 'size' });

  const setSize = (size: string) => {
    const n = parseFloat(size);
    setFlow({
      ...flow,
      size,
      name: flow.nameEdited ? flow.name : Number.isFinite(n) ? defaultName(flow.type, n) : flow.name,
    });
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => setFlow(null)}>
      <Pressable style={styles.backdrop} onPress={() => setFlow(null)} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.handle} />

        {/* Step: type */}
        <Label style={{ marginBottom: 12 }}>
          {flow.id ? 'Edit dish' : 'Pick a dish type'}
        </Label>
        <View style={styles.typeRow}>
          {DISH_TYPES.map((t) => {
            const active = t === flow.type;
            return (
              <Pressable
                key={t}
                onPress={() => setType(t)}
                style={[styles.typeBtn, active && styles.typeBtnActive]}>
                <DishIcon
                  type={t}
                  size={30}
                  color={active ? theme.colors.accent : theme.colors.textSecondary}
                />
                <Text style={[styles.typeLabel, active && { color: theme.colors.accent }]}>
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {flow.step !== 'type' ? (
          <>
            {/* Step: size */}
            <Label style={{ marginTop: 20, marginBottom: 10 }}>Pick a size ({unit})</Label>
            <View style={styles.chipRow}>
              {SIZE_PRESETS[flow.type].map((s) => {
                const active = flow.size === String(s);
                return (
                  <Pressable
                    key={s}
                    onPress={() => setSize(String(s))}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {s} {unit}
                    </Text>
                  </Pressable>
                );
              })}
              <View style={[styles.chip, styles.customChip]}>
                <TextInput
                  value={flow.size}
                  onChangeText={setSize}
                  placeholder="custom"
                  keyboardType="decimal-pad"
                  placeholderTextColor={theme.colors.textSecondary}
                  style={styles.customInput}
                />
                <Text style={styles.chipText}>{unit}</Text>
              </View>
            </View>
            <Text style={styles.rulerHint}>
              Not sure? A ruler across the middle — takes 20 seconds.
            </Text>

            {/* Step: name + default */}
            <Label style={{ marginTop: 20, marginBottom: 10 }}>Name (optional)</Label>
            <TextInput
              value={flow.name}
              onChangeText={(t) => setFlow({ ...flow, name: t, nameEdited: true })}
              placeholder={
                Number.isFinite(parseFloat(flow.size))
                  ? defaultName(flow.type, parseFloat(flow.size))
                  : `my ${flow.type}`
              }
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.nameInput}
            />
            <Pressable
              style={styles.defaultToggle}
              onPress={() => setFlow({ ...flow, isDefault: !flow.isDefault })}>
              <Icon
                name={flow.isDefault ? 'checkbox' : 'square'}
                size={22}
                color={flow.isDefault ? theme.colors.accent : theme.colors.textSecondary}
              />
              <Text style={styles.defaultToggleText}>Set as default dish</Text>
            </Pressable>

            <PrimaryButton
              title="SAVE DISH"
              onPress={onSave}
              disabled={!Number.isFinite(parseFloat(flow.size))}
              style={{ marginTop: 16 }}
            />
            {onDelete ? (
              <GhostButton title="Delete dish" color={theme.colors.bad} onPress={onDelete} />
            ) : (
              <GhostButton title="Cancel" onPress={() => setFlow(null)} />
            )}
          </>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  title: { color: theme.colors.textPrimary, fontSize: 17, fontWeight: '700' },
  hint: { color: theme.colors.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  cardWrap: { width: '50%', padding: 6 },
  dishCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.card.borderRadius,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    paddingVertical: 20,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
    minHeight: 128,
    justifyContent: 'center',
  },
  defaultTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    color: theme.colors.accent,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  dishName: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  dishSize: { color: theme.colors.textSecondary, fontSize: 12, fontVariant: ['tabular-nums'] },
  addCard: { borderStyle: 'dashed' },
  addLabel: { color: theme.colors.accent, fontSize: 11, fontWeight: '700', letterSpacing: 1 },

  backdrop: { flex: 1, backgroundColor: theme.colors.overlay },
  sheet: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: theme.colors.cardStroke,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.cardStroke,
    alignSelf: 'center',
    marginBottom: 14,
  },
  typeRow: { flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: theme.colors.card,
  },
  typeBtnActive: { borderColor: theme.colors.accent },
  typeLabel: {
    color: theme.colors.textSecondary,
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: theme.colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accent },
  chipText: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chipTextActive: { color: '#00121F' },
  customChip: { minWidth: 96 },
  customInput: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    padding: 0,
    minWidth: 52,
  },
  rulerHint: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 10 },
  nameInput: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.colors.textPrimary,
    fontSize: 15,
  },
  defaultToggle: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  defaultToggleText: { color: theme.colors.textPrimary, fontSize: 14 },
});
