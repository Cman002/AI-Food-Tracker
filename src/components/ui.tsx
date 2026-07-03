import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
  ActivityIndicator,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme/theme';

/** Small-caps grey label — the core Garmin ingredient. */
export function Label({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

/** Big, tabular-nums numeral. */
export function Metric({
  children,
  size = 56,
  color = theme.colors.textPrimary,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text
      style={[
        styles.metric,
        { fontSize: size, lineHeight: size * 1.02, color },
        style,
      ]}>
      {children}
    </Text>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  title,
  onPress,
  onLongPress,
  disabled,
  loading,
  color = theme.colors.accent,
  style,
}: {
  title: string;
  onPress: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={() => {
        if (disabled || loading) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onPress();
      }}
      onLongPress={() => {
        if (disabled || loading || !onLongPress) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onLongPress();
      }}
      style={({ pressed }) => [
        styles.primaryBtn,
        { backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color="#00121F" />
      ) : (
        <Text style={styles.primaryBtnText}>{title}</Text>
      )}
    </Pressable>
  );
}

export function GhostButton({
  title,
  onPress,
  color = theme.colors.textSecondary,
  style,
}: {
  title: string;
  onPress: () => void;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.ghostBtn,
        { opacity: pressed ? 0.6 : 1 },
        style,
      ]}>
      <Text style={[styles.ghostBtnText, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.segment, style]}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(opt.value);
            }}
            style={[styles.segmentItem, active && styles.segmentItemActive]}>
            <Text
              style={[
                styles.segmentText,
                active && styles.segmentTextActive,
              ]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  label: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: theme.colors.textSecondary,
  },
  metric: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontVariant: ['tabular-nums'],
    color: theme.colors.textPrimary,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.card.borderRadius,
    borderWidth: theme.card.borderWidth,
    borderColor: theme.colors.cardStroke,
    padding: theme.card.padding,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#00121F',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  ghostBtn: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentItemActive: {
    backgroundColor: theme.colors.accent,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  segmentTextActive: {
    color: '#00121F',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.cardStroke,
  },
});
