import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TrackStatus } from '../types';
import { trackStatusColor } from '../utils/track';

export function StatusPill({ status }: { status: TrackStatus }) {
  const color = trackStatusColor(status);
  return (
    <View style={[styles.pill, { borderColor: color, backgroundColor: `${color}22` }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    gap: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
});
