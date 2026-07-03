import React from 'react';
import { View, ScrollView, Pressable, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Dish, DishType } from '../types';
import { theme } from '../theme/theme';
import { DishIcon } from './DishIcon';
import { Icon } from './Icon';

interface Props {
  dishes: Dish[];
  selectedDishId: string | null;
  onSelect: (id: string | null) => void;
  style?: StyleProp<ViewStyle>;
  showTooltip?: boolean;
  onDismissTooltip?: () => void;
}

function dishSize(dish: Dish): string {
  if (dish.diameterCm) return `${dish.diameterCm}cm`;
  if (dish.capacityMl) return `${dish.capacityMl}ml`;
  return dish.name;
}

export function DishChipRow({
  dishes,
  selectedDishId,
  onSelect,
  style,
  showTooltip,
  onDismissTooltip,
}: Props) {
  return (
    <View style={style}>
      {showTooltip ? (
        <Pressable style={styles.tooltip} onPress={onDismissTooltip}>
          <Icon name="info" size={16} color={theme.colors.accent} />
          <Text style={styles.tooltipText}>
            Pick the plate you&apos;re eating off and the portion math gets a lot sharper.
          </Text>
          <Icon name="close" size={14} color={theme.colors.textSecondary} />
        </Pressable>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onSelect(null);
          }}
          style={[styles.chip, selectedDishId === null && styles.chipActive]}>
          <Text style={[styles.chipText, selectedDishId === null && styles.chipTextActive]}>
            No dish
          </Text>
        </Pressable>
        {dishes.map((d) => {
          const active = d.id === selectedDishId;
          return (
            <Pressable
              key={d.id}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onSelect(d.id);
              }}
              style={[styles.chip, styles.chipWithIcon, active && styles.chipActive]}>
              <DishIcon
                type={d.type as DishType}
                size={16}
                color={active ? '#00121F' : theme.colors.textSecondary}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {dishSize(d)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, paddingHorizontal: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: 'rgba(26,29,34,0.8)',
  },
  chipWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accent },
  chipText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#00121F' },
  tooltip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(26,29,34,0.95)',
    borderWidth: 1,
    borderColor: theme.colors.accent,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginHorizontal: 4,
    marginBottom: 8,
  },
  tooltipText: { flex: 1, color: theme.colors.textPrimary, fontSize: 12, lineHeight: 16 },
});
