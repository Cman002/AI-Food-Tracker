import React from 'react';
import { View, StyleSheet } from 'react-native';
import { theme } from '../theme/theme';

/** Tiny bar sparkline (e.g. intake by hour). */
export function MiniBars({
  values,
  color = theme.colors.accent,
  height = 18,
}: {
  values: number[];
  color?: string;
  height?: number;
}) {
  const max = Math.max(1, ...values);
  return (
    <View style={[styles.barsRow, { height }]}>
      {values.map((v, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            marginHorizontal: 0.75,
            height: Math.max(2, (v / max) * height),
            backgroundColor: v > 0 ? color : theme.colors.cardStroke,
            borderRadius: 1,
          }}
        />
      ))}
    </View>
  );
}

/** Thin progress bar toward a target. */
export function MiniProgressBar({
  progress,
  color = theme.colors.accent,
}: {
  progress: number;
  color?: string;
}) {
  return (
    <View style={styles.track}>
      <View
        style={{
          width: `${Math.min(100, Math.max(0, progress * 100))}%`,
          height: '100%',
          backgroundColor: color,
          borderRadius: 2,
        }}
      />
    </View>
  );
}

/** Row of small day dots; filled = on target. */
export function DayDots({
  states,
  color = theme.colors.good,
}: {
  states: boolean[];
  color?: string;
}) {
  return (
    <View style={styles.dotsRow}>
      {states.map((on, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            { backgroundColor: on ? color : 'transparent', borderColor: on ? color : theme.colors.cardStroke },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.background,
    overflow: 'hidden',
  },
  dotsRow: { flexDirection: 'row', gap: 4 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
});
