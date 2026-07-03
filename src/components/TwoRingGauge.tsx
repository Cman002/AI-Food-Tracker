import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { theme } from '../theme/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  size?: number;
  /** 0–1 intake progress (inner ring). */
  progress: number;
  /** 0–1 burn-vs-typical progress (outer ring). */
  burnProgress: number;
  color: string; // inner ring color (track status)
  children?: React.ReactNode;
}

/** Garmin two-ring gauge: inner = intake, thin outer = output (burn). */
export function TwoRingGauge({
  size = 200,
  progress,
  burnProgress,
  color,
  children,
}: Props) {
  const innerStroke = theme.ring.stroke;
  const outerStroke = 4;
  const gap = 6;

  const innerR = (size - innerStroke) / 2 - outerStroke - gap;
  const outerR = (size - outerStroke) / 2;
  const innerC = 2 * Math.PI * innerR;
  const outerC = 2 * Math.PI * outerR;

  const innerAnim = useSharedValue(0);
  const outerAnim = useSharedValue(0);

  useEffect(() => {
    innerAnim.value = withTiming(clamp(progress), {
      duration: 480,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, innerAnim]);
  useEffect(() => {
    outerAnim.value = withTiming(clamp(burnProgress), {
      duration: 480,
      easing: Easing.out(Easing.cubic),
    });
  }, [burnProgress, outerAnim]);

  const innerProps = useAnimatedProps(() => ({
    strokeDashoffset: innerC * (1 - innerAnim.value),
  }));
  const outerProps = useAnimatedProps(() => ({
    strokeDashoffset: outerC * (1 - outerAnim.value),
  }));

  const center = size / 2;
  const rot = `rotate(-90 ${center} ${center})`;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {/* Outer track + burn arc */}
        <Circle cx={center} cy={center} r={outerR} stroke={theme.colors.cardStroke} strokeWidth={outerStroke} fill="none" />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={outerR}
          stroke={theme.colors.accent}
          strokeWidth={outerStroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={outerC}
          animatedProps={outerProps}
          transform={rot}
        />
        {/* Inner track + intake arc */}
        <Circle cx={center} cy={center} r={innerR} stroke={theme.colors.cardStroke} strokeWidth={innerStroke} fill="none" />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={innerR}
          stroke={color}
          strokeWidth={innerStroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={innerC}
          animatedProps={innerProps}
          transform={rot}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

function clamp(v: number): number {
  return Math.min(1, Math.max(0, v));
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
