import React, { useMemo } from 'react';
import { Modal, View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { theme } from '../theme/theme';
import { Label } from './ui';
import { Meal } from '../types';
import { formatNumber } from '../utils/format';

interface Props {
  visible: boolean;
  onClose: () => void;
  recentMeals: Meal[];
  onRelog: (template: Meal) => void;
}

/** Recent distinct meals for one-tap re-log — athletes eat the same 10 meals. */
export function QuickLogSheet({ visible, onClose, recentMeals, onRelog }: Props) {
  const insets = useSafeAreaInsets();

  const distinct = useMemo(() => {
    const seen = new Set<string>();
    const out: Meal[] = [];
    for (const m of recentMeals) {
      const key = m.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(m);
      if (out.length >= 12) break;
    }
    return out;
  }, [recentMeals]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Label>Log it again</Label>
          <Pressable onPress={onClose} hitSlop={10}>
            <Icon name="close" size={22} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
        {distinct.length === 0 ? (
          <Text style={styles.empty}>Nothing to repeat yet — log a meal first.</Text>
        ) : (
          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
            {distinct.map((m) => (
              <Pressable
                key={m.id}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
                onPress={() => {
                  onRelog(m);
                  onClose();
                }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.macros}>
                    P{Math.round(m.protein)} · C{Math.round(m.carbs)} · F{Math.round(m.fat)}
                  </Text>
                </View>
                <Text style={styles.kcal}>{formatNumber(m.totalCalories)}</Text>
                <Icon name="plus-circle" size={24} color={theme.colors.accent} />
              </Pressable>
            ))}
          </ScrollView>
        )}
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
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.cardStroke,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  empty: { color: theme.colors.textSecondary, fontSize: 13, paddingVertical: 20, textAlign: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.cardStroke,
  },
  name: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  macros: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 },
  kcal: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
