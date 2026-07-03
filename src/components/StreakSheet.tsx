import React, { useMemo } from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { theme } from '../theme/theme';
import { Label, Metric } from './ui';
import { StreakInfo } from '../types';
import { startOfDay } from '../utils/date';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKS = 8;

export function StreakSheet({
  visible,
  onClose,
  streak,
}: {
  visible: boolean;
  onClose: () => void;
  streak: StreakInfo;
}) {
  const insets = useSafeAreaInsets();
  const loggedSet = useMemo(() => new Set(streak.loggedDays), [streak.loggedDays]);

  // Build 8 week columns (oldest → newest), each Mon–Sun.
  const columns = useMemo(() => {
    const today = startOfDay();
    const dow = (new Date(today).getDay() + 6) % 7; // days since Monday
    const thisMonday = today - dow * DAY_MS;
    const cols: number[][] = [];
    for (let w = WEEKS - 1; w >= 0; w--) {
      const monday = thisMonday - w * 7 * DAY_MS;
      cols.push(Array.from({ length: 7 }, (_, d) => monday + d * DAY_MS));
    }
    return cols;
  }, []);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Label>Streak</Label>
          <Pressable onPress={onClose} hitSlop={10}>
            <Icon name="close" size={22} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.stats}>
          <View style={styles.statCol}>
            <Metric size={40} color={theme.colors.accent}>{streak.current}</Metric>
            <Label>Current</Label>
          </View>
          <View style={styles.statCol}>
            <Metric size={40}>{streak.longest}</Metric>
            <Label>Longest</Label>
          </View>
        </View>

        <Label style={{ marginTop: 8, marginBottom: 10 }}>Last 8 weeks</Label>
        <View style={styles.grid}>
          {columns.map((week, wi) => (
            <View key={wi} style={styles.weekCol}>
              {week.map((dayTs) => {
                const future = dayTs > startOfDay();
                const on = loggedSet.has(dayTs);
                return (
                  <View
                    key={dayTs}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: on ? theme.colors.accent : theme.colors.card,
                        borderColor: on ? theme.colors.accent : theme.colors.cardStroke,
                        opacity: future ? 0.25 : 1,
                      },
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
        <Text style={styles.hint}>A day counts when you log 2 or more meals.</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  stats: { flexDirection: 'row', gap: 32 },
  statCol: { alignItems: 'flex-start' },
  grid: { flexDirection: 'row', justifyContent: 'space-between' },
  weekCol: { gap: 4 },
  cell: {
    width: 16,
    height: 16,
    borderRadius: 3,
    borderWidth: 1,
  },
  hint: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    marginTop: 14,
  },
});
