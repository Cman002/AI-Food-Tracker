import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, AppState } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';

import { useAppStore } from '../../store/useAppStore';
import { computeDailyMetrics, computeWeeklyMetrics } from '../../store/selectors';
import { theme } from '../../theme/theme';
import { Label, Metric, PrimaryButton, SegmentedControl } from '../../components/ui';
import { defaultWeekly } from '../../constants/goals';
import { TwoRingGauge } from '../../components/TwoRingGauge';
import { StatusPill } from '../../components/StatusPill';
import { MetricCard } from '../../components/MetricCard';
import { MacroBar } from '../../components/MacroBar';
import { MealRow } from '../../components/MealRow';
import { StreakChip } from '../../components/StreakChip';
import { StreakSheet } from '../../components/StreakSheet';
import { FuelTimeline } from '../../components/FuelTimeline';
import { MealActionsSheet } from '../../components/MealActionsSheet';
import { QuickLogSheet } from '../../components/QuickLogSheet';
import { MiniBars, MiniProgressBar, DayDots } from '../../components/MicroViz';
import { trackStatusColor } from '../../utils/track';
import { formatNumber, formatSigned } from '../../utils/format';
import { formatHeaderDate, formatWeekRange, fractionOfDayElapsed, lastNDays } from '../../utils/date';
import { computeStreak, hourlyIntake } from '../../utils/streak';
import { aggregateByDay, daysOnTargetLast7 } from '../../utils/insights';
import { Meal } from '../../types';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    todayMeals,
    recentMeals,
    settings,
    todayBurn,
    typicalBurn,
    healthAuthorized,
    refreshToday,
    refreshHealth,
    removeMeal,
    logMealCopy,
  } = useAppStore();

  const [streakOpen, setStreakOpen] = useState(false);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [actionMeal, setActionMeal] = useState<Meal | null>(null);
  const [view, setView] = useState<'day' | 'week'>('day');

  const weeklyTarget = defaultWeekly(settings);

  useFocusEffect(
    useCallback(() => {
      refreshToday();
      refreshHealth().catch(() => {});
    }, [refreshToday, refreshHealth]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshToday();
        refreshHealth().catch(() => {});
      }
    });
    return () => sub.remove();
  }, [refreshToday, refreshHealth]);

  const metrics = computeDailyMetrics({
    meals: todayMeals,
    todayBurn,
    typicalBurn,
    useHealthBurn: settings.useHealthBurn,
    manualTarget: settings.dailyCalorieTarget,
    healthAuthorized,
    bodyweightKg: settings.bodyweightKg,
    proteinTargetGperKg: settings.proteinTargetGperKg,
  });

  const weeklyMetrics = useMemo(
    () =>
      computeWeeklyMetrics({
        meals: recentMeals,
        weeklyTarget,
        bodyweightKg: settings.bodyweightKg,
        proteinTargetGperKg: settings.proteinTargetGperKg,
      }),
    [recentMeals, weeklyTarget, settings.bodyweightKg, settings.proteinTargetGperKg],
  );

  const isWeek = view === 'week';
  const activeMetrics = isWeek ? weeklyMetrics : metrics;
  const ringColor = trackStatusColor(activeMetrics.status);
  const streak = useMemo(() => computeStreak(recentMeals), [recentMeals]);

  // Micro-viz data.
  const intakeBars = useMemo(() => hourlyIntake(todayMeals), [todayMeals]);
  const onTargetDots = useMemo(
    () => daysOnTargetLast7(recentMeals, metrics.baseTarget),
    [recentMeals, metrics.baseTarget],
  );
  const onTargetCount = onTargetDots.filter(Boolean).length;

  // Week-avg fallback numbers (used when health is unavailable).
  const week = useMemo(() => {
    const days = lastNDays(7);
    const aggs = aggregateByDay(recentMeals, days);
    const logged = aggs.filter((a) => a.mealCount > 0);
    const n = logged.length || 1;
    const avgIntake = logged.reduce((s, a) => s + a.eaten, 0) / n;
    return { avgIntake, avgNet: avgIntake - metrics.baseTarget };
  }, [recentMeals, metrics.baseTarget]);

  // BURNED pace delta.
  const frac = fractionOfDayElapsed();
  const expectedBurn = metrics.typicalBurn * frac;
  const burnDeltaPct =
    expectedBurn > 0 ? Math.round((metrics.burned / expectedBurn - 1) * 100) : 0;

  const editMeal = (meal: Meal) =>
    router.push({ pathname: '/manual-entry', params: { id: meal.id } });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 160,
          paddingHorizontal: 16,
        }}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <StreakChip streak={streak.current} onPress={() => setStreakOpen(true)} />
          <Text style={styles.date}>
            {isWeek ? formatWeekRange() : formatHeaderDate()}
          </Text>
          <View style={styles.headerBtns}>
            <Pressable onPress={() => router.push('/summary')} hitSlop={10}>
              <Icon name="bars" size={20} color={theme.colors.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} hitSlop={10}>
              <Icon name="gear" size={20} color={theme.colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <SegmentedControl<'day' | 'week'>
          options={[
            { value: 'day', label: 'DAY' },
            { value: 'week', label: 'WEEK' },
          ]}
          value={view}
          onChange={setView}
          style={styles.viewToggle}
        />

        {/* Hero two-ring */}
        <View style={styles.ringWrap}>
          <TwoRingGauge
            size={190}
            progress={isWeek ? weeklyMetrics.progress : metrics.progress}
            burnProgress={isWeek ? weeklyMetrics.weekProgress : metrics.burnProgress}
            color={ringColor}>
            <Metric size={52} color={ringColor}>
              {formatNumber(Math.abs(isWeek ? weeklyMetrics.remaining : metrics.remaining))}
            </Metric>
            <Label style={{ marginTop: 1 }}>
              {isWeek
                ? weeklyMetrics.remaining >= 0
                  ? 'KCAL LEFT THIS WEEK'
                  : 'KCAL OVER THIS WEEK'
                : metrics.remaining >= 0
                  ? 'KCAL REMAINING'
                  : 'KCAL OVER'}
            </Label>
            <Text style={styles.ratio}>
              {formatNumber(isWeek ? weeklyMetrics.eaten : metrics.eaten)}
              {' / '}
              {formatNumber(isWeek ? weeklyMetrics.weeklyTarget : metrics.dailyTarget)}
            </Text>
          </TwoRingGauge>
        </View>

        {/* Status */}
        <View style={styles.statusRow}>
          <StatusPill status={activeMetrics.status} />
        </View>

        {/* Metric grid */}
        <View style={styles.grid}>
          {isWeek ? (
            <>
              <View style={styles.gridRow}>
                <MetricCard
                  label="Eaten"
                  value={formatNumber(weeklyMetrics.eaten)}
                  footer={<MiniBars values={weeklyMetrics.dayIntakes} />}
                />
                <MetricCard
                  label="Daily Avg"
                  value={formatNumber(weeklyMetrics.dailyAvg)}
                  context={`${weeklyMetrics.daysLogged} days logged`}
                />
              </View>
              <View style={styles.gridRow}>
                <MetricCard
                  label="Remaining"
                  value={formatNumber(Math.abs(weeklyMetrics.remaining))}
                  context={weeklyMetrics.remaining >= 0 ? 'left this week' : 'over budget'}
                  valueColor={weeklyMetrics.remaining >= 0 ? theme.colors.textPrimary : theme.colors.warn}
                />
                <MetricCard
                  label="Protein"
                  value={formatNumber(weeklyMetrics.protein)}
                  unit="g"
                  footer={
                    weeklyMetrics.weekProteinTarget ? (
                      <View style={{ gap: 3 }}>
                        <MiniProgressBar
                          progress={weeklyMetrics.protein / weeklyMetrics.weekProteinTarget}
                        />
                        <Text style={styles.microCtx}>
                          {formatNumber(weeklyMetrics.weekProteinTarget)}g week target
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.microCtx}>set weight in settings</Text>
                    )
                  }
                />
              </View>
              <View style={styles.gridRow}>
                <MetricCard
                  label="Days Logged"
                  value={`${weeklyMetrics.daysLogged}/7`}
                  footer={<DayDots states={weeklyMetrics.dayLogged} />}
                />
                <MetricCard
                  label="Weekly Pace"
                  value={formatSigned(weeklyMetrics.aheadOfPace)}
                  context="vs where you should be"
                  valueColor={
                    weeklyMetrics.aheadOfPace >= 0 ? theme.colors.good : theme.colors.warn
                  }
                />
              </View>
            </>
          ) : (
            <>
              <View style={styles.gridRow}>
                <MetricCard
                  label="Eaten"
                  value={formatNumber(metrics.eaten)}
                  footer={<MiniBars values={intakeBars} />}
                />
                {metrics.usingHealth ? (
                  <MetricCard
                    label="Burned"
                    value={formatNumber(metrics.burned)}
                    valueColor={theme.colors.accent}
                    context={`${burnDeltaPct >= 0 ? '▲' : '▼'} ${Math.abs(burnDeltaPct)}% vs pace`}
                    contextColor={burnDeltaPct >= 0 ? theme.colors.good : theme.colors.warn}
                  />
                ) : (
                  <MetricCard
                    label="Week Avg"
                    value={formatNumber(week.avgIntake)}
                    context="7-day intake"
                  />
                )}
              </View>

              <View style={styles.gridRow}>
                <MetricCard
                  label="Net"
                  value={metrics.usingHealth ? formatSigned(metrics.net) : formatSigned(metrics.eaten - metrics.baseTarget)}
                  context="target −400 to 0"
                />
                <MetricCard
                  label="Protein"
                  value={formatNumber(metrics.protein)}
                  unit="g"
                  footer={
                    metrics.proteinTargetG ? (
                      <View style={{ gap: 3 }}>
                        <MiniProgressBar progress={metrics.protein / metrics.proteinTargetG} />
                        <Text style={styles.microCtx}>
                          {metrics.proteinTargetG}g · {settings.proteinTargetGperKg} g/kg
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.microCtx}>set weight · {settings.proteinTargetGperKg} g/kg</Text>
                    )
                  }
                />
              </View>

              <View style={styles.gridRow}>
                <MetricCard
                  label="Streak 7d"
                  value={`${onTargetCount}/7`}
                  footer={<DayDots states={onTargetDots} />}
                />
                {metrics.usingHealth ? (
                  <MetricCard
                    label="Typical Burn"
                    value={formatNumber(metrics.typicalBurn)}
                    context="30-day avg"
                  />
                ) : (
                  <MetricCard
                    label="Last 7 Days"
                    value={formatSigned(week.avgNet)}
                    context="avg net vs target"
                  />
                )}
              </View>
            </>
          )}
        </View>

        {/* Macros */}
        <View style={{ marginTop: 12 }}>
          <MacroBar
            protein={isWeek ? weeklyMetrics.protein : metrics.protein}
            carbs={isWeek ? weeklyMetrics.carbs : metrics.carbs}
            fat={isWeek ? weeklyMetrics.fat : metrics.fat}
            targetCalories={isWeek ? weeklyMetrics.weeklyTarget : metrics.dailyTarget}
            proteinTargetG={
              isWeek ? weeklyMetrics.weekProteinTarget : metrics.proteinTargetG
            }
          />
        </View>

        {/* Fuel timeline — daily only */}
        {!isWeek && todayMeals.length > 0 ? (
          <View style={{ marginTop: 12 }}>
            <FuelTimeline meals={todayMeals} />
          </View>
        ) : null}

        {/* Meals */}
        <View style={styles.mealsHeader}>
          <Label>{isWeek ? 'This Week' : "Today's Meals"}</Label>
          <Text style={styles.mealsCount}>
            {isWeek ? weeklyMetrics.weekMeals.length : todayMeals.length}
          </Text>
        </View>

        {(isWeek ? weeklyMetrics.weekMeals : todayMeals).length === 0 ? (
          <View style={styles.empty}>
            <Icon name="camera" size={30} color={theme.colors.textSecondary} />
            <Text style={styles.emptyText}>
              {isWeek ? 'Nothing logged this week yet.' : 'Nothing logged yet today.'}
            </Text>
            <Text style={styles.emptySub}>Snap your first meal to get going.</Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {(isWeek ? weeklyMetrics.weekMeals : todayMeals).map((meal) => (
              <MealRow
                key={meal.id}
                meal={meal}
                onPress={editMeal}
                onDelete={(m) => removeMeal(m.id)}
                onLongPress={setActionMeal}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Track meal footer */}
      <View style={[styles.fabWrap, { paddingBottom: insets.bottom + 70 }]}>
        <PrimaryButton
          title="+ TRACK MEAL"
          onPress={() => router.push('/track')}
          onLongPress={() => setQuickLogOpen(true)}
        />
      </View>

      {/* Modals */}
      <StreakSheet visible={streakOpen} onClose={() => setStreakOpen(false)} streak={streak} />
      <QuickLogSheet
        visible={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        recentMeals={recentMeals}
        onRelog={(m) => logMealCopy(m)}
      />
      <MealActionsSheet
        meal={actionMeal}
        onClose={() => setActionMeal(null)}
        onEdit={editMeal}
        onDuplicate={(m) => logMealCopy(m)}
        onDelete={(m) => removeMeal(m.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  headerBtns: { flexDirection: 'row', gap: 16 },
  viewToggle: { marginTop: 14, alignSelf: 'center', width: 160 },
  ringWrap: { alignItems: 'center', marginTop: 12 },
  ratio: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginTop: 3,
  },
  statusRow: { alignItems: 'center', marginTop: 12 },
  grid: { marginTop: 16, gap: 8 },
  gridRow: { flexDirection: 'row', gap: 8 },
  microCtx: {
    color: theme.colors.textSecondary,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  mealsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  mealsCount: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  empty: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  emptyText: { color: theme.colors.textPrimary, fontSize: 14, marginTop: 4 },
  emptySub: { color: theme.colors.textSecondary, fontSize: 12 },
  fabWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    paddingTop: 8,
    backgroundColor: theme.colors.background,
  },
});
