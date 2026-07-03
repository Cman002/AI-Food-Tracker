import React from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { theme } from '../theme/theme';
import { formatShortDate } from '../utils/date';

export interface DayDatum {
  dayTs: number;
  eaten: number;
}

interface Props {
  data: DayDatum[];
  targetLine: number; // typical burn / target rule
  selectedTs: number | null;
  onSelect: (ts: number) => void;
}

const CHART_HEIGHT = 180;
const PADDING = 16;

export function DailyBarChart({ data, targetLine, selectedTs, onSelect }: Props) {
  const width = Dimensions.get('window').width - 32 - PADDING * 2;
  const maxVal = Math.max(targetLine, ...data.map((d) => d.eaten), 1) * 1.1;

  const barGap = 4;
  const barWidth =
    data.length > 0 ? Math.max(4, (width - barGap * (data.length - 1)) / data.length) : 0;

  const yFor = (v: number) => CHART_HEIGHT - (v / maxVal) * CHART_HEIGHT;
  const targetY = yFor(targetLine);

  // Label only a handful of x ticks to avoid clutter.
  const labelEvery = data.length > 10 ? Math.ceil(data.length / 6) : 1;

  return (
    <View style={styles.card}>
      <Svg width={width} height={CHART_HEIGHT + 24}>
        {targetLine > 0 ? (
          <Line
            x1={0}
            y1={targetY}
            x2={width}
            y2={targetY}
            stroke={theme.colors.textSecondary}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        ) : null}
        {data.map((d, i) => {
          const x = i * (barWidth + barGap);
          const h = Math.max(2, (d.eaten / maxVal) * CHART_HEIGHT);
          const over = targetLine > 0 && d.eaten > targetLine;
          const selected = d.dayTs === selectedTs;
          const color = selected
            ? theme.colors.accent
            : over
              ? theme.colors.bad
              : theme.colors.good;
          return (
            <Rect
              key={d.dayTs}
              x={x}
              y={CHART_HEIGHT - h}
              width={barWidth}
              height={h}
              rx={2}
              fill={color}
              opacity={d.eaten === 0 ? 0.25 : 1}
              onPress={() => onSelect(d.dayTs)}
            />
          );
        })}
      </Svg>
      {/* Tap targets (SVG onPress can be finicky) */}
      <View style={[styles.touchRow, { width }]}>
        {data.map((d, i) => (
          <Pressable
            key={d.dayTs}
            onPress={() => onSelect(d.dayTs)}
            style={{ width: barWidth + (i < data.length - 1 ? barGap : 0), height: CHART_HEIGHT }}
          />
        ))}
      </View>
      <View style={[styles.labels, { width }]}>
        {data.map((d, i) => (
          <Text key={d.dayTs} style={[styles.xLabel, { width: barWidth + barGap }]}>
            {i % labelEvery === 0 ? formatShortDate(d.dayTs) : ''}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 12,
    padding: PADDING,
  },
  touchRow: {
    position: 'absolute',
    top: PADDING,
    left: PADDING,
    flexDirection: 'row',
  },
  labels: { flexDirection: 'row', marginTop: 2 },
  xLabel: {
    color: theme.colors.textSecondary,
    fontSize: 8,
    textAlign: 'left',
  },
});
