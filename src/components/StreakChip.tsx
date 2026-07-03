import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme/theme';

/** Flame-free streak chip: bar icon · condensed number · small-caps label. */
export function StreakChip({
  streak,
  onPress,
}: {
  streak: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
      hitSlop={8}>
      <View style={styles.barIcon} />
      <Text style={styles.num}>{streak}</Text>
      <Text style={styles.label}>DAY STREAK</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: theme.colors.card,
  },
  barIcon: {
    width: 4,
    height: 14,
    borderRadius: 1,
    backgroundColor: theme.colors.accent,
  },
  num: {
    color: theme.colors.textPrimary,
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  label: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
  },
});
