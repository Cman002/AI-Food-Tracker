import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card, Label } from './ui';
import { theme } from '../theme/theme';
import { Meal } from '../types';
import { startOfDay } from '../utils/date';

const DAY_MS = 24 * 60 * 60 * 1000;
// Typical training window (local hours) — shaded band.
const TRAIN_START = 16;
const TRAIN_END = 19;

/** Slim 24h strip: tick marks where meals landed + shaded training window. */
export function FuelTimeline({ meals, now = Date.now() }: { meals: Meal[]; now?: number }) {
  const start = startOfDay(now);
  const nowFrac = Math.min(1, Math.max(0, (now - start) / DAY_MS));

  const ticks = meals.map((m) => ({
    id: m.id,
    frac: Math.min(1, Math.max(0, (m.timestamp - start) / DAY_MS)),
  }));

  return (
    <Card style={styles.card}>
      <Label style={{ marginBottom: 10 }}>Fuel Timeline</Label>
      <View style={styles.track}>
        {/* training window band */}
        <View
          style={[
            styles.band,
            {
              left: `${(TRAIN_START / 24) * 100}%`,
              width: `${((TRAIN_END - TRAIN_START) / 24) * 100}%`,
            },
          ]}
        />
        {/* baseline */}
        <View style={styles.baseline} />
        {/* now marker */}
        <View style={[styles.now, { left: `${nowFrac * 100}%` }]} />
        {/* meal ticks */}
        {ticks.map((t) => (
          <View key={t.id} style={[styles.tick, { left: `${t.frac * 100}%` }]} />
        ))}
      </View>
      <View style={styles.axis}>
        {['12a', '6a', '12p', '6p', '12a'].map((l, i) => (
          <Text key={i} style={styles.axisLabel}>{l}</Text>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 12 },
  track: { height: 28, justifyContent: 'center' },
  band: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,176,255,0.10)',
    borderRadius: 4,
  },
  baseline: {
    height: 2,
    backgroundColor: theme.colors.cardStroke,
    borderRadius: 1,
  },
  now: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    width: 1,
    backgroundColor: theme.colors.textSecondary,
  },
  tick: {
    position: 'absolute',
    top: 3,
    width: 3,
    height: 22,
    marginLeft: -1.5,
    borderRadius: 1.5,
    backgroundColor: theme.colors.accent,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  axisLabel: { color: theme.colors.textSecondary, fontSize: 9 },
});
