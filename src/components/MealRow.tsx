import React, { useRef } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Icon } from './Icon';
import ReanimatedSwipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import * as Haptics from 'expo-haptics';
import { Meal } from '../types';
import { theme } from '../theme/theme';
import { formatNumber } from '../utils/format';
import { formatTime } from '../utils/date';
import { mealTypeLabel } from '../utils/mealType';

interface Props {
  meal: Meal;
  onPress: (meal: Meal) => void;
  onDelete: (meal: Meal) => void;
  onLongPress?: (meal: Meal) => void;
}

const P_COLOR = '#00B0FF';
const C_COLOR = '#F5B70A';
const F_COLOR = '#E74C3C';

export function MealRow({ meal, onPress, onDelete, onLongPress }: Props) {
  const ref = useRef<SwipeableMethods>(null);

  const pCal = meal.protein * 4;
  const cCal = meal.carbs * 4;
  const fCal = meal.fat * 9;
  const macroTotal = pCal + cCal + fCal;

  const renderRightActions = () => (
    <Pressable
      style={styles.deleteAction}
      onPress={() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        ref.current?.close();
        onDelete(meal);
      }}>
      <Icon name="trash" size={22} color="#fff" />
    </Pressable>
  );

  return (
    <ReanimatedSwipeable
      ref={ref}
      renderRightActions={renderRightActions}
      rightThreshold={40}
      overshootRight={false}>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={() => onPress(meal)}
        onLongPress={() => {
          if (onLongPress) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onLongPress(meal);
          }
        }}>
        <View style={styles.thumb}>
          {meal.photoUri ? (
            <Image source={{ uri: meal.photoUri }} style={styles.thumbImg} contentFit="cover" />
          ) : (
            <Icon
              name={meal.isManualEntry ? 'pencil' : 'plate'}
              size={20}
              color={theme.colors.textSecondary}
            />
          )}
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {meal.name}
            </Text>
            {meal.mealContext === 'restaurant' || meal.mealContext === 'takeout' ? (
              <View style={styles.ctxTag}>
                <Text style={styles.ctxTagText}>
                  {meal.mealContext === 'restaurant' ? 'R' : 'T'}
                </Text>
              </View>
            ) : null}
          </View>
          {macroTotal > 0 ? (
            <View style={styles.macroBar}>
              <View style={{ flex: pCal / macroTotal, backgroundColor: P_COLOR }} />
              <View style={{ flex: cCal / macroTotal, backgroundColor: C_COLOR }} />
              <View style={{ flex: fCal / macroTotal, backgroundColor: F_COLOR }} />
            </View>
          ) : null}
          <Text style={styles.meta}>
            {mealTypeLabel(meal.mealType)} · {formatTime(meal.timestamp)}
          </Text>
        </View>
        <View style={styles.kcalCol}>
          <Text style={styles.kcal}>{formatNumber(meal.totalCalories)}</Text>
          <Text style={styles.kcalUnit}>kcal</Text>
        </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.card.borderRadius,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    padding: 10,
    gap: 10,
  },
  rowPressed: { opacity: 0.7 },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: { width: '100%', height: '100%' },
  info: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  ctxTag: {
    width: 16,
    height: 16,
    borderRadius: 4,
    backgroundColor: theme.colors.warn,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctxTagText: { color: '#00121F', fontSize: 10, fontWeight: '800' },
  macroBar: {
    flexDirection: 'row',
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
    backgroundColor: theme.colors.background,
    maxWidth: 120,
  },
  meta: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  kcalCol: { alignItems: 'flex-end' },
  kcal: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  kcalUnit: {
    color: theme.colors.textSecondary,
    fontSize: 10,
  },
  deleteAction: {
    backgroundColor: theme.colors.bad,
    justifyContent: 'center',
    alignItems: 'center',
    width: 72,
    marginLeft: 8,
    borderRadius: theme.card.borderRadius,
  },
});
