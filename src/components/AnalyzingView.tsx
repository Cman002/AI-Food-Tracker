import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Label } from './ui';
import { theme } from '../theme/theme';

const { height } = Dimensions.get('window');

export function AnalyzingView({ photoUri }: { photoUri: string }) {
  const y = useSharedValue(0);

  useEffect(() => {
    y.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [y]);

  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value * (height * 0.5) }],
  }));

  return (
    <View style={styles.container}>
      <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
      <View style={styles.dim} />
      <Animated.View style={[styles.scanLine, lineStyle]} />
      <View style={styles.labelWrap}>
        <Label style={styles.label}>Sizing it up…</Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  photo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  dim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  scanLine: {
    position: 'absolute',
    top: height * 0.25,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: theme.colors.accent,
    shadowColor: theme.colors.accent,
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  labelWrap: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  label: { fontSize: 14, letterSpacing: 2, color: theme.colors.accent },
});
