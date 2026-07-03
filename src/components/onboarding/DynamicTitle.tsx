import React, { useEffect } from 'react';
import { View, Text, StyleSheet, AccessibilityInfo } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { theme } from '../../theme/theme';
import { ScriptWord } from './ScriptWord';

interface Props {
  plain: string;
  script?: string;
  /** Re-mount animation when step changes. */
  stepKey?: number | string;
  size?: 'hero' | 'step';
}

export function DynamicTitle({ plain, script, stepKey = 0, size = 'step' }: Props) {
  const plainOpacity = useSharedValue(0);
  const plainY = useSharedValue(14);
  const [reduceMotion, setReduceMotion] = React.useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      plainOpacity.value = 1;
      plainY.value = 0;
      return;
    }
    plainOpacity.value = 0;
    plainY.value = 14;
    plainOpacity.value = withDelay(80, withTiming(1, { duration: 420 }));
    plainY.value = withDelay(80, withSpring(0, { damping: 18, stiffness: 140 }));
  }, [stepKey, reduceMotion, plainOpacity, plainY]);

  const plainAnim = useAnimatedStyle(() => ({
    opacity: plainOpacity.value,
    transform: [{ translateY: plainY.value }],
  }));

  const isHero = size === 'hero';

  return (
    <View style={styles.row} key={String(stepKey)}>
      <Animated.Text
        style={[
          isHero ? styles.heroPlain : styles.stepPlain,
          plainAnim,
        ]}>
        {plain}
        {script ? ' ' : ''}
      </Animated.Text>
      {script ? (
        <Animated.View entering={reduceMotion ? undefined : FadeIn.delay(280).duration(500)}>
          <ScriptWord size={isHero ? 56 : 40}>{script}</ScriptWord>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  heroPlain: {
    color: theme.colors.textPrimary,
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 48,
    letterSpacing: 2,
  },
  stepPlain: {
    color: theme.colors.textPrimary,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
});
