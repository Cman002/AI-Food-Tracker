import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';

import { theme } from '../theme/theme';
import { Label, SegmentedControl, Card } from '../components/ui';
import { DailyBarChart, DayDatum } from '../components/DailyBarChart';
import { Sparkline } from '../components/Sparkline';
import { MealRow } from '../components/MealRow';
import { WeeklyReviewCard } from '../components/WeeklyReviewCard';
import { useAppStore } from '../store/useAppStore';
import { Meal } from '../types';
import { getMealsBetween } from '../db/queries';
import { computeWeeklyReview } from '../utils/insights';
import { startOfDay, lastNDays, formatShortDate } from '../utils/date';
import { formatNumber, formatSigned } from '../utils/format';

type Period = 'week' | 'month';

export default function SummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { settings, typicalBurn, healthAuthorized, removeMeal } = useAppStore();
  const [period, setPeriod] = useState<Period>('week');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [selectedTs, setSelectedTs] = useState<number | null>(null);

  const days = period === 'week' ? 7 : 30;

  const load = useCallback(async () => {
    const dayList = lastNDays(days);
    const from = dayList[0];
    const to = startOfDay() + 24 * 60 * 60 * 1000;
    const rows = await getMealsBetween(from, to);
    setMeals(rows);
  }, [days]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const target =
    settings.useHealthBurn && healthAuthorized && typicalBurn > 0
      ? typicalBurn
      : settings.dailyCalorieTarget ?? 2500;

  const proteinTargetG =
    settings.bodyweightKg && settings.bodyweightKg > 0
      ? Math.round(settings.bodyweightKg * settings.proteinTargetGperKg)
      : null;

  const weeklyReview = useMemo(
    () => computeWeeklyReview(meals, target, proteinTargetG),
    [meals, target, proteinTargetG],
  );

  // Group meals by day-start.
  const byDay = useMemo(() => {
    const map = new Map<number, Meal[]>();
    for (const m of meals) {
      const key = startOfDay(m.timestamp);
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    }
    return map;
  }, [meals]);

  const dayList = useMemo(() => lastNDays(days), [days]);

  const chartData: DayDatum[] = useMemo(
    () =>
      dayList.map((dayTs) => ({
        dayTs,
        eaten: (byDay.get(dayTs) ?? []).reduce((a, m) => a + m.totalCalories, 0),
      })),
    [dayList, byDay],
  );

  const netValues = useMemo(
    () => chartData.map((d) => d.eaten - target),
    [chartData, target],
  );

  const stats = useMemo(() => {
    const daysWithData = chartData.filter((d) => d.eaten > 0);
    const n = daysWithData.length || 1;
    const totalEaten = daysWithData.reduce((a, d) => a + d.eaten, 0);
    const avgIntake = totalEaten / n;
    const totalProtein = meals.reduce((a, m) => a + m.protein, 0);
    const avgProtein = totalProtein / n;
    const onTrackDays = daysWithData.filter((d) => d.eaten <= target).length;
    return {
      avgIntake,
      avgBurn: typicalBurn,
      avgNet: avgIntake - typicalBurn,
      onTrack: `${onTrackDays}/${daysWithData.length}`,
      avgProtein,
    };
  }, [chartData, meals, target, typicalBurn]);

  const selectedMeals = selectedTs
    ? (byDay.get(selectedTs) ?? []).sort((a, b) => b.timestamp - a.timestamp)
    : [];

  // History list: all days with data, descending.
  const historyDays = useMemo(
    () => [...dayList].reverse().filter((d) => (byDay.get(d) ?? []).length > 0),
    [dayList, byDay],
  );

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Icon name="chevron-left" size={26} color={theme.colors.textSecondary} />
        </Pressable>
        <Text style={styles.title}>Summary</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40, gap: 16 }}
        showsVerticalScrollIndicator={false}>
        <WeeklyReviewCard review={weeklyReview} weeklyTarget={settings.weeklyCalorieTarget} />

        <SegmentedControl
          options={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setSelectedTs(null);
          }}
        />

        <View>
          <Label style={{ marginBottom: 8 }}>Daily intake vs typical burn</Label>
          <DailyBarChart
            data={chartData}
            targetLine={target}
            selectedTs={selectedTs}
            onSelect={(ts) => setSelectedTs((cur) => (cur === ts ? null : ts))}
          />
        </View>

        {/* Stat strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}>
          <StatCard label="Avg Intake" value={formatNumber(stats.avgIntake)} />
          <StatCard
            label="Avg Burn"
            value={stats.avgBurn > 0 ? formatNumber(stats.avgBurn) : '—'}
          />
          <StatCard
            label="Avg Net"
            value={stats.avgBurn > 0 ? formatSigned(stats.avgNet) : formatNumber(stats.avgIntake)}
          />
          <StatCard label="On Track" value={stats.onTrack} />
          <StatCard label="Avg Protein" value={`${formatNumber(stats.avgProtein)}g`} />
        </ScrollView>

        <View>
          <Label style={{ marginBottom: 8 }}>Net calories trend</Label>
          <Sparkline values={netValues} />
        </View>

        {/* Selected day detail */}
        {selectedTs && selectedMeals.length > 0 ? (
          <View>
            <Label style={{ marginBottom: 8 }}>{formatShortDate(selectedTs)}</Label>
            <View style={{ gap: 8 }}>
              {selectedMeals.map((m) => (
                <MealRow
                  key={m.id}
                  meal={m}
                  onPress={(meal) => router.push({ pathname: '/manual-entry', params: { id: meal.id } })}
                  onDelete={(meal) => {
                    removeMeal(meal.id);
                    load();
                  }}
                />
              ))}
            </View>
          </View>
        ) : (
          <View>
            <Label style={{ marginBottom: 8 }}>History</Label>
            {historyDays.length === 0 ? (
              <Card>
                <Text style={styles.emptyText}>No meals logged in this period.</Text>
              </Card>
            ) : (
              <View style={{ gap: 16 }}>
                {historyDays.map((dayTs) => {
                  const dayMeals = (byDay.get(dayTs) ?? []).sort(
                    (a, b) => b.timestamp - a.timestamp,
                  );
                  const total = dayMeals.reduce((a, m) => a + m.totalCalories, 0);
                  return (
                    <View key={dayTs}>
                      <View style={styles.dayHeader}>
                        <Text style={styles.dayHeaderDate}>{formatShortDate(dayTs)}</Text>
                        <Text style={styles.dayHeaderTotal}>{formatNumber(total)} kcal</Text>
                      </View>
                      <View style={{ gap: 8 }}>
                        {dayMeals.map((m) => (
                          <MealRow
                            key={m.id}
                            meal={m}
                            onPress={(meal) => router.push({ pathname: '/manual-entry', params: { id: meal.id } })}
                            onDelete={(meal) => {
                              removeMeal(meal.id);
                              load();
                            }}
                          />
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Label>{label}</Label>
    </Card>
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
  statCard: { minWidth: 110, gap: 4 },
  statValue: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  emptyText: { color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center' },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dayHeaderDate: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  dayHeaderTotal: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
