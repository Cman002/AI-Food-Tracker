import React, { useEffect } from 'react';
import { View, StyleSheet, AccessibilityInfo } from 'react-native';
import Svg, {
  Circle,
  Path,
  Rect,
  Defs,
  LinearGradient,
  Stop,
  G,
  Ellipse,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  ZoomIn,
} from 'react-native-reanimated';
import { theme } from '../../theme/theme';

export type ArtScene = 'welcome' | 'goal' | 'weekly' | 'body' | 'health' | 'done';

interface Props {
  scene: ArtScene;
  stepKey?: number | string;
}

/** Step illustrations — line-art + soft gradients, gentle float. */
export function OnboardingArt({ scene, stepKey = 0 }: Props) {
  const floatY = useSharedValue(0);
  const [reduceMotion, setReduceMotion] = React.useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    floatY.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [reduceMotion, floatY, stepKey]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduceMotion ? 0 : (floatY.value - 0.5) * 10 }],
  }));

  return (
    <Animated.View
      key={String(stepKey)}
      entering={reduceMotion ? undefined : ZoomIn.delay(100).duration(500).springify()}
      style={[styles.wrap, floatStyle]}>
      <Svg width={220} height={200} viewBox="0 0 220 200">
        <Defs>
          <LinearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#5CE1FF" stopOpacity="0.35" />
            <Stop offset="100%" stopColor="#3D5AFE" stopOpacity="0.08" />
          </LinearGradient>
          <LinearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#5CE1FF" />
            <Stop offset="100%" stopColor="#00B0FF" />
          </LinearGradient>
        </Defs>

        {/* soft backdrop blob */}
        <Ellipse cx="110" cy="100" rx="88" ry="78" fill="url(#glow)" />

        {scene === 'welcome' && <WelcomeArt />}
        {scene === 'goal' && <GoalArt />}
        {scene === 'weekly' && <WeeklyArt />}
        {scene === 'body' && <BodyArt />}
        {scene === 'health' && <HealthArt />}
        {scene === 'done' && <DoneArt />}
      </Svg>
    </Animated.View>
  );
}

function WelcomeArt() {
  const s = { stroke: theme.colors.textPrimary, strokeWidth: 2, fill: 'none' };
  return (
    <G>
      {/* plate */}
      <Circle cx="110" cy="118" r="42" {...s} />
      <Circle cx="110" cy="118" r="28" {...s} stroke={theme.colors.cardStroke} />
      {/* food mound */}
      <Path
        d="M88 112 Q110 88 132 112 Q118 125 102 125 Z"
        fill={theme.colors.accent}
        fillOpacity={0.35}
        stroke={theme.colors.accent}
        strokeWidth={1.5}
      />
      {/* camera frame */}
      <Rect x="72" y="38" width="76" height="58" rx="10" {...s} />
      <Circle cx="110" cy="67" r="14" stroke={theme.colors.accent} strokeWidth={2.5} fill="none" />
      <Circle cx="110" cy="67" r="6" fill={theme.colors.accent} fillOpacity={0.5} />
      {/* sparkle lines */}
      <Path d="M158 48 L168 38 M168 48 L158 38" stroke="#5CE1FF" strokeWidth={2} strokeLinecap="round" />
      <Path d="M52 72 L44 64 M44 72 L52 64" stroke="#5CE1FF" strokeWidth={2} strokeLinecap="round" />
      <Circle cx="168" cy="130" r="3" fill="#5CE1FF" />
      <Circle cx="48" cy="130" r="2.5" fill="#3D5AFE" />
    </G>
  );
}

function GoalArt() {
  const s = { stroke: theme.colors.textPrimary, strokeWidth: 2, fill: 'none' };
  return (
    <G>
      {/* flag pole */}
      <Path d="M78 155 L78 55" {...s} strokeLinecap="round" />
      <Path d="M78 58 L128 78 L78 98 Z" fill="url(#accent)" fillOpacity={0.45} stroke={theme.colors.accent} strokeWidth={1.5} />
      {/* three paths */}
      <Path d="M130 145 Q155 110 170 70" stroke={theme.colors.good} strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <Path d="M110 145 L110 75" stroke={theme.colors.accent} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="4 6" />
      <Path d="M90 145 Q65 115 52 85" stroke={theme.colors.warn} strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <Circle cx="170" cy="70" r="8" fill={theme.colors.good} fillOpacity={0.3} stroke={theme.colors.good} strokeWidth={2} />
      <Circle cx="110" cy="75" r="8" fill={theme.colors.accent} fillOpacity={0.3} stroke={theme.colors.accent} strokeWidth={2} />
      <Circle cx="52" cy="85" r="8" fill={theme.colors.warn} fillOpacity={0.3} stroke={theme.colors.warn} strokeWidth={2} />
    </G>
  );
}

function WeeklyArt() {
  const bars = [48, 72, 55, 90, 62, 38, 70];
  return (
    <G>
      {bars.map((h, i) => (
        <Rect
          key={i}
          x={52 + i * 22}
          y={145 - h}
          width={14}
          height={h}
          rx={4}
          fill={i === 3 ? theme.colors.accent : theme.colors.cardStroke}
          fillOpacity={i === 3 ? 0.85 : 0.55}
        />
      ))}
      <Path d="M48 155 H172" stroke={theme.colors.textPrimary} strokeWidth={2} strokeLinecap="round" />
      {/* curved week arc */}
      <Path
        d="M55 52 Q110 20 165 52"
        stroke="url(#accent)"
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx="110" cy="32" r="14" fill={theme.colors.accent} fillOpacity={0.2} stroke={theme.colors.accent} strokeWidth={2} />
      <Path d="M104 32 L109 37 L118 26" stroke={theme.colors.accent} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

function BodyArt() {
  const s = { stroke: theme.colors.textPrimary, strokeWidth: 2, fill: 'none' };
  return (
    <G>
      <Path d="M88 55 V145 M132 55 V145" {...s} strokeLinecap="round" />
      <Rect x="78" y="68" width="20" height="8" rx="3" fill={theme.colors.accent} />
      <Rect x="122" y="68" width="20" height="8" rx="3" fill={theme.colors.accent} />
      <Path d="M98 72 H122" stroke={theme.colors.accent} strokeWidth={3} strokeLinecap="round" />
      {/* protein droplet */}
      <Path
        d="M110 95 C98 112 98 128 110 138 C122 128 122 112 110 95 Z"
        fill={theme.colors.accent}
        fillOpacity={0.35}
        stroke={theme.colors.accent}
        strokeWidth={2}
      />
    </G>
  );
}

function HealthArt() {
  const s = { stroke: theme.colors.textPrimary, strokeWidth: 2, fill: 'none' };
  return (
    <G>
      <Path
        d="M110 148 C78 118 78 88 98 78 C108 72 110 82 110 82 C110 82 112 72 122 78 C142 88 142 118 110 148 Z"
        {...s}
      />
      <Path
        d="M95 105 L108 118 L128 92"
        stroke={theme.colors.good}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx="110" cy="48" r="18" stroke={theme.colors.accent} strokeWidth={2} fill="none" />
      <Path d="M110 38 V48 M110 48 V58" stroke={theme.colors.accent} strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

function DoneArt() {
  return (
    <G>
      <Circle cx="110" cy="100" r="52" stroke={theme.colors.good} strokeWidth={2.5} fill={theme.colors.good} fillOpacity={0.12} />
      <Path
        d="M82 100 L102 120 L142 78"
        stroke={theme.colors.good}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx="168" cy="52" r="4" fill="#5CE1FF" />
      <Circle cx="52" cy="58" r="3" fill="#3D5AFE" />
    </G>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
});
