import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, AccessibilityInfo } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { theme } from '../../theme/theme';

interface Props {
  children: string;
  stepKey?: number | string;
  style?: object;
}

/** Body copy that slides up word-by-word — quick, human, not robotic. */
export function RevealText({ children, stepKey = 0, style }: Props) {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  const words = children.split(' ');

  if (reduceMotion) {
    return <Text style={[styles.body, style]}>{children}</Text>;
  }

  return (
    <Text style={[styles.body, style]} key={String(stepKey)}>
      {words.map((word, i) => (
        <Animated.Text
          key={`${stepKey}-${i}`}
          entering={FadeInDown.delay(360 + i * 45).duration(380).springify().damping(16)}>
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </Animated.Text>
      ))}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: {
    color: theme.colors.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 6,
  },
});
