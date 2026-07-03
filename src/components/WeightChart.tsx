import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Card, Label } from './ui';
import { theme } from '../theme/theme';
import { weightInUnit } from '../utils/format';

interface Props {
  values: number[]; // kg, oldest → newest
  labels: string[];
  unit: 'kg' | 'lbs';
  height?: number;
}

export function WeightChart({ values, labels, unit, height = 120 }: Props) {
  const width = Dimensions.get('window').width - 32 - 24;
  if (values.length < 2) return null;

  const display = values.map((v) => weightInUnit(v, unit));
  const min = Math.min(...display) - 1;
  const max = Math.max(...display) + 1;
  const range = max - min || 1;

  const points = display
    .map((v, i) => {
      const x = (i / (display.length - 1)) * width;
      const y = height - ((v - min) / range) * (height - 16) - 8;
      return `${x},${y}`;
    })
    .join(' ');

  const last = display[display.length - 1];
  const lastX = width;
  const lastY = height - ((last - min) / range) * (height - 16) - 8;

  return (
    <Card>
      <Label>90-day trend</Label>
      <Svg width={width} height={height + 8} style={{ marginTop: 8 }}>
        <Line x1={0} y1={height} x2={width} y2={height} stroke={theme.colors.cardStroke} strokeWidth={1} />
        <Polyline
          points={points}
          fill="none"
          stroke={theme.colors.accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle cx={lastX} cy={lastY} r={4} fill={theme.colors.accent} />
        {labels.length > 0 ? (
          <>
            <SvgText x={0} y={height + 14} fill={theme.colors.textSecondary} fontSize={9}>
              {labels[0]}
            </SvgText>
            <SvgText
              x={width}
              y={height + 14}
              fill={theme.colors.textSecondary}
              fontSize={9}
              textAnchor="end">
              {labels[labels.length - 1]}
            </SvgText>
          </>
        ) : null}
      </Svg>
      <View style={styles.range}>
        <Text style={styles.rangeText}>Low {Math.round(min)}</Text>
        <Text style={styles.rangeText}>High {Math.round(max)}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  range: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  rangeText: { color: theme.colors.textSecondary, fontSize: 10, fontWeight: '600' },
});
