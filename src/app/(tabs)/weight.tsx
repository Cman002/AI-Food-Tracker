import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { theme } from '../../theme/theme';
import { Label, Metric, PrimaryButton, GhostButton, Card } from '../../components/ui';
import { WeightChart } from '../../components/WeightChart';
import { useAppStore } from '../../store/useAppStore';
import { getHealthService } from '../../services/health';
import {
  computeWeightProgress,
  displayWeight,
  formatWeightChange,
  mergeWeightLogs,
} from '../../utils/weightInsights';
import { formatNumber } from '../../utils/format';
import { formatShortDate, formatTime } from '../../utils/date';

export default function WeightScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const settings = useAppStore((s) => s.settings);
  const weightLogs = useAppStore((s) => s.weightLogs);
  const trainingInsights = useAppStore((s) => s.trainingInsights);
  const refreshWeightLogs = useAppStore((s) => s.refreshWeightLogs);
  const refreshTrainingInsights = useAppStore((s) => s.refreshTrainingInsights);
  const removeWeightLog = useAppStore((s) => s.removeWeightLog);
  const healthName = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';

  const [healthSamples, setHealthSamples] = React.useState<{ timestamp: number; weightKg: number }[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshWeightLogs();
      refreshTrainingInsights();
      getHealthService()
        .getWeightSamples(90)
        .then(setHealthSamples)
        .catch(() => setHealthSamples([]));
    }, [refreshWeightLogs, refreshTrainingInsights]),
  );

  const unit = settings.weightUnit;
  const merged = useMemo(
    () => mergeWeightLogs(weightLogs, healthSamples),
    [weightLogs, healthSamples],
  );
  const progress = useMemo(() => computeWeightProgress(merged), [merged]);
  const changeStr = formatWeightChange(progress.changeKg, unit);
  const insights = trainingInsights;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 180,
          paddingHorizontal: 16,
        }}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Label>Bodyweight</Label>
            <Text style={styles.headerTitle}>Progress</Text>
          </View>
          <Pressable onPress={() => router.push('/settings')} hitSlop={10}>
            <Icon name="gear" size={22} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        {/* Current weight hero */}
        <Card style={styles.hero}>
          <Text style={styles.heroLabel}>Latest</Text>
          <Metric size={48}>
            {progress.latest
              ? displayWeight(progress.latest.weightKg, unit)
              : settings.bodyweightKg
                ? displayWeight(settings.bodyweightKg, unit)
                : '—'}
          </Metric>
          {changeStr && progress.changeDays ? (
            <Text
              style={[
                styles.change,
                progress.changeKg! > 0 && { color: theme.colors.warn },
                progress.changeKg! < 0 && { color: theme.colors.good },
              ]}>
              {changeStr} over {progress.changeDays} days
            </Text>
          ) : (
            <Text style={styles.changeMuted}>Log a weigh-in to start tracking</Text>
          )}
        </Card>

        {/* Chart */}
        {progress.chartValues.length >= 2 ? (
          <View style={{ marginTop: 12 }}>
            <WeightChart values={progress.chartValues} labels={progress.chartLabels} unit={unit} />
          </View>
        ) : null}

        {/* Training load from health */}
        {insights ? (
          <Card style={[styles.insightCard, { marginTop: 12 }]}>
            <View style={styles.insightHeader}>
              <Icon name="heart" size={18} color={theme.colors.accent} />
              <Label>Training load · {insights.source === 'health' ? healthName : 'estimate'}</Label>
            </View>
            <Text style={styles.insightMessage}>{insights.message}</Text>
            <View style={styles.insightRow}>
              <InsightCell
                label="Avg burn / day"
                value={`${formatNumber(Math.round(insights.avgTotalBurn7d))}`}
                unit="kcal"
              />
              <InsightCell
                label="Active today"
                value={`${formatNumber(Math.round(insights.todayActiveBurn))}`}
                unit="kcal"
              />
              {insights.workoutSessions7d > 0 ? (
                <InsightCell
                  label="Workouts 7d"
                  value={`${insights.workoutSessions7d}`}
                  unit=""
                />
              ) : (
                <InsightCell
                  label="vs typical"
                  value={`${insights.burnVsTypicalPct >= 0 ? '+' : ''}${insights.burnVsTypicalPct}`}
                  unit="%"
                />
              )}
            </View>
            <View
              style={[
                styles.loadPill,
                insights.loadLevel === 'high' && { borderColor: theme.colors.warn },
                insights.loadLevel === 'low' && { borderColor: theme.colors.good },
              ]}>
              <Text style={styles.loadPillText}>
                {insights.loadLevel === 'high'
                  ? 'HIGH OUTPUT'
                  : insights.loadLevel === 'low'
                    ? 'LIGHT WEEK'
                    : 'ON PACE'}
              </Text>
            </View>
          </Card>
        ) : null}

        {/* Log history */}
        <View style={styles.sectionHeader}>
          <Label>Weigh-ins</Label>
          <Text style={styles.count}>{merged.length}</Text>
        </View>

        {merged.length === 0 ? (
          <Card style={styles.empty}>
            <Icon name="barbell" size={28} color={theme.colors.textSecondary} />
            <Text style={styles.emptyText}>Log your first weigh-in</Text>
            <Text style={styles.emptySub}>Snap your scale or enter the number manually</Text>
          </Card>
        ) : (
          <View style={{ gap: 8 }}>
            {merged.slice(0, 20).map((log) => (
              <Card key={log.id} style={styles.logRow}>
                {log.photoUri ? (
                  <Image source={{ uri: log.photoUri }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbPlaceholder]}>
                    <Icon
                      name={
                        log.source === 'health'
                          ? 'heart'
                          : log.source === 'manual'
                            ? 'pencil'
                            : 'camera'
                      }
                      size={18}
                      color={theme.colors.textSecondary}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.logWeight}>{displayWeight(log.weightKg, unit)}</Text>
                  <Text style={styles.logMeta}>
                    {formatShortDate(log.timestamp)} · {formatTime(log.timestamp)}
                    {log.source === 'scale_photo' ? ' · scale photo' : log.source === 'health' ? ` · ${healthName}` : ' · manual'}
                  </Text>
                </View>
                {!log.id.startsWith('health-') ? (
                  <Pressable onPress={() => removeWeightLog(log.id)} hitSlop={8}>
                    <Icon name="trash" size={18} color={theme.colors.textSecondary} />
                  </Pressable>
                ) : null}
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.fabWrap, { paddingBottom: insets.bottom + 70 }]}>
        <PrimaryButton title="LOG WEIGH-IN" onPress={() => router.push('/weight-log' as never)} />
        <GhostButton title="Enter manually" onPress={() => router.push('/weight-manual' as never)} />
      </View>
    </View>
  );
}

function InsightCell({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <View style={styles.insightCell}>
      <Text style={styles.insightValue}>
        {value}
        {unit ? <Text style={styles.insightUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.insightLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: {
    color: theme.colors.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 2,
  },
  hero: { alignItems: 'center', gap: 4, paddingVertical: 20 },
  heroLabel: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  change: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600', marginTop: 4 },
  changeMuted: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 4 },
  insightCard: { gap: 12 },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  insightMessage: { color: theme.colors.textPrimary, fontSize: 14, lineHeight: 21 },
  insightRow: { flexDirection: 'row', justifyContent: 'space-between' },
  insightCell: { flex: 1, gap: 2 },
  insightValue: {
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  insightUnit: { fontSize: 12, fontWeight: '600', color: theme.colors.textSecondary },
  insightLabel: { color: theme.colors.textSecondary, fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  loadPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.accent,
  },
  loadPillText: {
    color: theme.colors.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  count: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 28 },
  emptyText: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600' },
  emptySub: { color: theme.colors.textSecondary, fontSize: 12 },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: theme.colors.background },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  logWeight: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '700' },
  logMeta: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 },
  fabWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    paddingTop: 8,
    gap: 4,
    backgroundColor: theme.colors.background,
    borderTopWidth: 0,
  },
});
