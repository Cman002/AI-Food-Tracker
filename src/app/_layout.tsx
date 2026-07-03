import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
} from '@expo-google-fonts/barlow-condensed';
import { Caveat_700Bold } from '@expo-google-fonts/caveat';

import { useDbReady } from '../db/migrate';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { startSync } from '../services/sync';
import { theme } from '../theme/theme';

// Lets Google OAuth finish when the app reopens from the browser redirect.
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('expo-web-browser').maybeCompleteAuthSession();
} catch {
  /* web preview / tests */
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    Caveat_700Bold,
  });
  const { ready: migrated, error: migrationError } = useDbReady();

  const init = useAppStore((s) => s.init);
  const ready = useAppStore((s) => s.ready);
  const onboardingComplete = useAppStore(
    (s) => s.settings.onboardingComplete,
  );

  const authInit = useAuthStore((s) => s.init);
  const authReady = useAuthStore((s) => s.ready);
  const gatePassed = useAuthStore((s) => s.gatePassed);
  const userId = useAuthStore((s) => s.user?.id ?? null);

  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (migrated) init();
  }, [migrated, init]);

  useEffect(() => {
    authInit();
  }, [authInit]);

  // Kick off a sync pull/push whenever the signed-in user changes.
  useEffect(() => {
    if (userId) startSync().catch(() => {});
  }, [userId]);

  useEffect(() => {
    if (fontsLoaded && ((ready && authReady) || migrationError)) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, ready, authReady, migrationError]);

  // Route gates: login (first launch) -> onboarding -> app.
  useEffect(() => {
    if (!ready || !authReady) return;
    const top = segments[0] as string;
    if (!gatePassed) {
      if (top !== 'login') router.replace('/login' as never);
      return;
    }
    if (top === 'login') {
      router.replace(onboardingComplete ? '/' : '/onboarding');
      return;
    }
    const inOnboarding = top === 'onboarding';
    if (!onboardingComplete && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboardingComplete && inOnboarding) {
      router.replace('/');
    }
  }, [ready, authReady, gatePassed, onboardingComplete, segments, router]);

  if (migrationError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Database error</Text>
        <Text style={styles.errorBody}>{migrationError.message}</Text>
      </View>
    );
  }

  if (!fontsLoaded || !migrated || !authReady) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
            animation: 'slide_from_right',
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ gestureEnabled: false }} />
          <Stack.Screen name="summary" />
          <Stack.Screen
            name="track"
            options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="weight-log"
            options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="weight-manual"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="manual-entry"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="settings"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="dishes"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="onboarding"
            options={{ gestureEnabled: false }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
    padding: 24,
  },
  errorTitle: {
    color: theme.colors.bad,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorBody: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
