import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Card, Label } from './ui';
import { theme } from '../theme/theme';
import { formatGrams } from '../utils/format';

interface Props {
  protein: number;
  carbs: number;
  fat: number;
  targetCalories: number;
  proteinTargetG: number | null;
}

const P_COLOR = '#00B0FF';
const C_COLOR = '#F5B70A';
const F_COLOR = '#E74C3C';

/** Derive macro gram targets from the calorie target + explicit protein target. */
function macroTargets(targetCalories: number, proteinTargetG: number | null) {
  const pTarget = proteinTargetG ?? Math.round((0.25 * targetCalories) / 4);
  const fTarget = Math.round((0.27 * targetCalories) / 9);
  const cCal = Math.max(0, targetCalories - pTarget * 4 - fTarget * 9);
  const cTarget = Math.round(cCal / 4);
  return { pTarget, cTarget, fTarget };
}

export function MacroBar({ protein, carbs, fat, targetCalories, proteinTargetG }: Props) {
  const { pTarget, cTarget, fTarget } = macroTargets(targetCalories, proteinTargetG);

  // Goal split by calorie contribution — this is what the donut chart plots.
  const pGoalCal = pTarget * 4;
  const cGoalCal = cTarget * 4;
  const fGoalCal = fTarget * 9;
  const goalTotal = pGoalCal + cGoalCal + fGoalCal || 1;

  const segments = [
    { color: P_COLOR, share: pGoalCal / goalTotal },
    { color: C_COLOR, share: cGoalCal / goalTotal },
    { color: F_COLOR, share: fGoalCal / goalTotal },
  ];

  return (
    <Card>
      <View style={styles.header}>
        <Label>Macro goals</Label>
        <Text style={styles.headerKcal}>{Math.round(goalTotal)} kcal</Text>
      </View>

      <View style={styles.top}>
        <MacroDonut segments={segments} centerValue={Math.round(goalTotal)} />
        <View style={styles.legend}>
          <LegendRow
            color={P_COLOR}
            name="Protein"
            target={pTarget}
            pct={Math.round((pGoalCal / goalTotal) * 100)}
          />
          <LegendRow
            color={C_COLOR}
            name="Carbs"
            target={cTarget}
            pct={Math.round((cGoalCal / goalTotal) * 100)}
          />
          <LegendRow
            color={F_COLOR}
            name="Fat"
            target={fTarget}
            pct={Math.round((fGoalCal / goalTotal) * 100)}
          />
        </View>
      </View>

      <View style={styles.progress}>
        <ProgressRow color={P_COLOR} name="Protein" actual={protein} target={pTarget} />
        <ProgressRow color={C_COLOR} name="Carbs" actual={carbs} target={cTarget} />
        <ProgressRow color={F_COLOR} name="Fat" actual={fat} target={fTarget} />
      </View>
    </Card>
  );
}

const DONUT_SIZE = 108;
const DONUT_STROKE = 16;
const GAP = 0.012; // small gap between arcs, as a fraction of the circle

function MacroDonut({
  segments,
  centerValue,
}: {
  segments: { color: string; share: number }[];
  centerValue: number;
}) {
  const r = (DONUT_SIZE - DONUT_STROKE) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <View style={styles.donutWrap}>
      <Svg width={DONUT_SIZE} height={DONUT_SIZE}>
        <Circle
          cx={DONUT_SIZE / 2}
          cy={DONUT_SIZE / 2}
          r={r}
          stroke={theme.colors.background}
          strokeWidth={DONUT_STROKE}
          fill="none"
        />
        {segments.map((s, i) => {
          const frac = Math.max(0, s.share - GAP);
          const len = frac * c;
          const dash = `${len} ${c - len}`;
          const dashoffset = -offset * c;
          offset += s.share;
          return (
            <Circle
              key={i}
              cx={DONUT_SIZE / 2}
              cy={DONUT_SIZE / 2}
              r={r}
              stroke={s.color}
              strokeWidth={DONUT_STROKE}
              strokeDasharray={dash}
              strokeDashoffset={dashoffset}
              strokeLinecap="butt"
              fill="none"
              transform={`rotate(-90 ${DONUT_SIZE / 2} ${DONUT_SIZE / 2})`}
            />
          );
        })}
      </Svg>
      <View style={styles.donutCenter} pointerEvents="none">
        <Text style={styles.donutValue}>{centerValue}</Text>
        <Text style={styles.donutLabel}>KCAL GOAL</Text>
      </View>
    </View>
  );
}

function LegendRow({
  color,
  name,
  target,
  pct,
}: {
  color: string;
  name: string;
  target: number;
  pct: number;
}) {
  return (
    <View style={styles.legendRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendName}>{name}</Text>
      <Text style={styles.legendTarget}>{target}g</Text>
      <Text style={styles.legendPct}>{pct}%</Text>
    </View>
  );
}

function ProgressRow({
  color,
  name,
  actual,
  target,
}: {
  color: string;
  name: string;
  actual: number;
  target: number;
}) {
  const pct = target > 0 ? Math.min(1, actual / target) : 0;
  const over = target > 0 && actual > target;
  return (
    <View style={styles.progressRow}>
      <Text style={styles.progressName}>{name}</Text>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${pct * 100}%`, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={[styles.progressVal, over && { color: theme.colors.good }]}>
        {formatGrams(actual)}
        <Text style={styles.progressTargetVal}> / {target}g</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerKcal: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  donutWrap: {
    width: DONUT_SIZE,
    height: DONUT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  donutValue: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  donutLabel: {
    color: theme.colors.textSecondary,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginTop: 1,
  },
  legend: { flex: 1, gap: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendName: { color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600', flex: 1 },
  legendTarget: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  legendPct: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    minWidth: 34,
    textAlign: 'right',
  },
  progress: {
    marginTop: 14,
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: theme.colors.cardStroke,
    paddingTop: 12,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressName: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    width: 52,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.background,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  progressVal: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    minWidth: 74,
    textAlign: 'right',
  },
  progressTargetVal: { color: theme.colors.textSecondary, fontWeight: '400' },
});
