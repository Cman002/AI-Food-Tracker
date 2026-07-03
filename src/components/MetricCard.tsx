import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card, Label, Metric } from './ui';
import { theme } from '../theme/theme';

interface Props {
  label: string;
  value: string;
  unit?: string;
  valueColor?: string;
  /** Bottom layer: a plain context line. */
  context?: string;
  contextColor?: string;
  /** Bottom layer: a micro-visualization (overrides `context` if provided). */
  footer?: React.ReactNode;
}

/** 3-layer Garmin cell: small-caps label · big number · context / micro-viz. */
export function MetricCard({
  label,
  value,
  unit,
  valueColor,
  context,
  contextColor,
  footer,
}: Props) {
  return (
    <Card style={styles.card}>
      <Label>{label}</Label>
      <View style={styles.valueRow}>
        <Metric size={28} color={valueColor} style={styles.value}>
          {value}
        </Metric>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
      <View style={styles.footer}>
        {footer ? (
          footer
        ) : context ? (
          <Text
            style={[styles.context, { color: contextColor ?? theme.colors.textSecondary }]}
            numberOfLines={1}>
            {context}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 92,
    justifyContent: 'space-between',
  },
  valueRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 2 },
  value: {},
  unit: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginLeft: 3,
    marginBottom: 4,
  },
  footer: { minHeight: 18, justifyContent: 'flex-end' },
  context: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
