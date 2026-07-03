import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card, Label } from './ui';
import { theme } from '../theme/theme';
import { WeeklyReview } from '../utils/insights';
import { formatSigned, formatNumber } from '../utils/format';
import { formatShortDate } from '../utils/date';

/** Mon–Sun rollup. Plain numbers, no grades, no scores out of 100. */
export function WeeklyReviewCard({
  review,
  weeklyTarget,
}: {
  review: WeeklyReview;
  weeklyTarget?: number | null;
}) {
  const budgetPct = weeklyTarget
    ? Math.min(1, review.totalIntake / weeklyTarget)
    : null;
  const remaining = weeklyTarget ? weeklyTarget - review.totalIntake : 0;

  return (
    <Card>
      <View style={styles.header}>
        <Label>This Week</Label>
        <Text style={styles.days}>{review.daysLogged}/7 days logged</Text>
      </View>

      {weeklyTarget && budgetPct !== null ? (
        <View style={styles.budget}>
          <View style={styles.budgetTop}>
            <Text style={styles.budgetVal}>
              {formatNumber(review.totalIntake)}
              <Text style={styles.budgetTarget}> / {formatNumber(weeklyTarget)} kcal</Text>
            </Text>
            <Text style={[styles.budgetLeft, remaining < 0 && { color: theme.colors.warn }]}>
              {remaining >= 0 ? `${formatNumber(remaining)} left` : `${formatNumber(-remaining)} over`}
            </Text>
          </View>
          <View style={styles.budgetTrack}>
            <View
              style={{
                width: `${budgetPct * 100}%`,
                height: '100%',
                borderRadius: 3,
                backgroundColor: remaining < 0 ? theme.colors.warn : theme.colors.accent,
              }}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.row}>
        <Cell label="Avg Net" value={formatSigned(review.avgNet)} />
        <Cell label="Avg Intake" value={formatNumber(review.avgIntake)} />
        <Cell
          label="Protein"
          value={review.proteinAdherencePct !== null ? `${review.proteinAdherencePct}%` : '—'}
        />
      </View>

      {review.biggest.surplus || review.biggest.deficit ? (
        <View style={styles.extremes}>
          {review.biggest.surplus ? (
            <Text style={styles.extreme}>
              Biggest day: {formatShortDate(review.biggest.surplus.dayTs)} ·{' '}
              {formatNumber(review.biggest.surplus.eaten)} kcal
            </Text>
          ) : null}
          {review.biggest.deficit ? (
            <Text style={styles.extreme}>
              Lightest day: {formatShortDate(review.biggest.deficit.dayTs)} ·{' '}
              {formatNumber(review.biggest.deficit.eaten)} kcal
            </Text>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.value}>{value}</Text>
      <Label>{label}</Label>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  days: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  budget: { marginBottom: 14 },
  budgetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
  budgetVal: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  budgetTarget: { color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' },
  budgetLeft: { color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  budgetTrack: { height: 6, borderRadius: 3, backgroundColor: theme.colors.background, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { alignItems: 'flex-start', gap: 3, flex: 1 },
  value: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  extremes: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.cardStroke,
    gap: 4,
  },
  extreme: { color: theme.colors.textSecondary, fontSize: 12 },
});
