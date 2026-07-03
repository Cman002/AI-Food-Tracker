import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Line } from 'react-native-svg';
import { theme } from '../theme/theme';

interface Props {
  values: number[]; // net calories per day
  height?: number;
}

export function Sparkline({ values, height = 44 }: Props) {
  const width = Dimensions.get('window').width - 32 - 24;
  if (values.length < 2) return <View style={{ height }} />;

  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;

  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  const zeroY = height - ((0 - min) / range) * height;

  return (
    <View style={styles.card}>
      <Svg width={width} height={height}>
        <Line x1={0} y1={zeroY} x2={width} y2={zeroY} stroke={theme.colors.cardStroke} strokeWidth={1} />
        <Polyline
          points={points}
          fill="none"
          stroke={theme.colors.accent}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    borderRadius: 12,
    padding: 12,
  },
});
