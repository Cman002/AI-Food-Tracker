import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Line } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

import { theme } from '../theme/theme';
import { useAuthStore } from '../store/useAuthStore';
import { Logo } from '../components/Logo';
import { Icon } from '../components/Icon';
import { DynamicTitle } from '../components/onboarding/DynamicTitle';
import { RevealText } from '../components/onboarding/RevealText';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const skip = useAuthStore((s) => s.skip);
  const configured = useAuthStore((s) => s.configured);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);

  const [reduceMotion, setReduceMotion] = useState(false);
  const [emailMode, setEmailMode] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  const done = () => router.replace('/');

  const run = async (key: string, fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setBusy(key);
    setMessage(null);
    const res = await fn();
    setBusy(null);
    if (res.ok && key !== 'email') done();
    else if (res.message) setMessage(res.message);
  };

  const onSkip = async () => {
    await skip();
    done();
  };

  return (
    <View style={styles.container}>
      <GridTexture width={width} height={height} />

      <View style={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.hero}>
          <View style={styles.ringWrap}>
            <HeroRings reduceMotion={reduceMotion} />
            <View style={styles.logoOverlay} pointerEvents="none">
              <Logo size={64} />
            </View>
          </View>

          <View style={styles.brand}>
            <DynamicTitle plain="Snap" script="Cal" size="hero" stepKey="login" />
            <RevealText stepKey="login-tag">
              Point your camera at lunch. We handle the numbers.
            </RevealText>
          </View>
        </View>

        <View style={styles.actions}>
          {!configured ? (
            <Text style={styles.setupHint}>
              Sign-in needs Supabase keys in .env, then an iPhone dev build. You can skip and use the app offline.
            </Text>
          ) : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}

          {emailMode ? (
            <View style={styles.emailRow}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@email.com"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoFocus
                style={styles.emailInput}
              />
              <Pressable
                style={styles.emailSend}
                onPress={() => run('email', () => signInWithEmail(email))}>
                {busy === 'email' ? (
                  <ActivityIndicator color="#00121F" />
                ) : (
                  <Icon name="arrow-right" size={22} color="#00121F" />
                )}
              </Pressable>
            </View>
          ) : (
            <>
              {Platform.OS === 'ios' ? (
                <Pressable
                  style={[styles.btn, styles.appleBtn]}
                  onPress={() => run('apple', signInWithApple)}>
                  <Ionicons name="logo-apple" size={20} color="#000" />
                  <Text style={styles.appleText}>Continue with Apple</Text>
                </Pressable>
              ) : null}

              <Pressable
                style={[styles.btn, styles.outlineBtn]}
                onPress={() => run('google', signInWithGoogle)}>
                <Ionicons name="logo-google" size={18} color={theme.colors.textPrimary} />
                <Text style={styles.outlineText}>Continue with Google</Text>
              </Pressable>

              <Pressable style={styles.textBtn} onPress={() => setEmailMode(true)}>
                <Text style={styles.textBtnLabel}>Email</Text>
              </Pressable>
            </>
          )}

          <Pressable style={styles.skip} onPress={onSkip}>
            <Text style={styles.skipText}>Skip — use without account</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** Static faint grid texture (~4% opacity), covering the full screen. */
function GridTexture({ width, height }: { width: number; height: number }) {
  const step = 34;
  const cols = Math.ceil(width / step) + 1;
  const rows = Math.ceil(height / step) + 1;
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} pointerEvents="none">
      {Array.from({ length: cols }, (_, i) => (
        <Line key={`v${i}`} x1={i * step} y1={0} x2={i * step} y2={height} stroke="#FFFFFF" strokeWidth={0.5} strokeOpacity={0.04} />
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <Line key={`h${i}`} x1={0} y1={i * step} x2={width} y2={i * step} stroke="#FFFFFF" strokeWidth={0.5} strokeOpacity={0.04} />
      ))}
    </Svg>
  );
}

function HeroRings({ reduceMotion }: { reduceMotion: boolean }) {
  const size = 150;
  const outerR = 68;
  const innerR = 52;
  const outerC = 2 * Math.PI * outerR;
  const innerC = 2 * Math.PI * innerR;
  const innerTarget = 0.62;
  const outerTarget = 0.78;

  const inner = useSharedValue(reduceMotion ? innerTarget : 0);
  const outer = useSharedValue(reduceMotion ? outerTarget : 0);

  useEffect(() => {
    if (reduceMotion) {
      inner.value = innerTarget;
      outer.value = outerTarget;
      return;
    }
    const cfg = { duration: 2500, easing: Easing.out(Easing.cubic) };
    inner.value = withTiming(innerTarget, cfg);
    outer.value = withDelay(150, withTiming(outerTarget, cfg));
  }, [reduceMotion, inner, outer]);

  const innerProps = useAnimatedProps(() => ({
    strokeDashoffset: innerC * (1 - inner.value),
  }));
  const outerProps = useAnimatedProps(() => ({
    strokeDashoffset: outerC * (1 - outer.value),
  }));

  const c = size / 2;
  const rot = `rotate(-90 ${c} ${c})`;

  return (
    <Svg width={size} height={size}>
      <Circle cx={c} cy={c} r={outerR} stroke={theme.colors.cardStroke} strokeWidth={4} fill="none" />
      <AnimatedCircle cx={c} cy={c} r={outerR} stroke={theme.colors.accent} strokeWidth={4} strokeLinecap="round" fill="none" strokeDasharray={outerC} animatedProps={outerProps} transform={rot} />
      <Circle cx={c} cy={c} r={innerR} stroke={theme.colors.cardStroke} strokeWidth={12} fill="none" />
      <AnimatedCircle cx={c} cy={c} r={innerR} stroke={theme.colors.good} strokeWidth={12} strokeLinecap="round" fill="none" strokeDasharray={innerC} animatedProps={innerProps} transform={rot} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0F12' },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    paddingHorizontal: 28,
    justifyContent: 'space-between',
  },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 34 },
  ringWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  logoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  actions: { gap: 12 },
  setupHint: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 4,
  },
  message: { color: theme.colors.accent, fontSize: 12, textAlign: 'center', marginBottom: 4 },
  btn: {
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  appleBtn: { backgroundColor: '#FFFFFF' },
  appleText: { color: '#000', fontSize: 16, fontWeight: '600' },
  outlineBtn: { borderWidth: 1, borderColor: theme.colors.cardStroke, backgroundColor: theme.colors.card },
  outlineText: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  textBtn: { height: 44, alignItems: 'center', justifyContent: 'center' },
  textBtnLabel: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  emailRow: { flexDirection: 'row', gap: 10 },
  emailInput: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: theme.colors.card,
    paddingHorizontal: 16,
    color: theme.colors.textPrimary,
    fontSize: 15,
  },
  emailSend: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: { height: 40, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  skipText: { color: theme.colors.textSecondary, fontSize: 13 },
});
