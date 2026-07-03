import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';

import { theme } from '../theme/theme';
import { Icon } from '../components/Icon';
import { Label, Card, SegmentedControl } from '../components/ui';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSyncStore, SyncState } from '../store/useSyncStore';
import { purgeRemoteData } from '../services/sync';
import { deleteAllData } from '../db/queries';
import { formatNumber, weightInUnit, unitToKg } from '../utils/format';
import { Goal, WeightUnit } from '../types';
import {
  GOAL_OPTIONS,
  WEEKLY_MIN,
  WEEKLY_MAX,
  WEEKLY_STEP,
  dailyFromWeekly,
  defaultWeekly,
} from '../constants/goals';

const PROTEIN_TARGETS = [
  1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0,
];

function syncStatusText(state: SyncState, lastSyncedAt: number | null): string {
  const rel = lastSyncedAt ? relativeTime(lastSyncedAt) : null;
  switch (state) {
    case 'synced':
      return `Up to date${rel ? ` · ${rel}` : ''}`;
    case 'syncing':
      return 'Syncing…';
    case 'offline':
      return `Offline${rel ? ` · last synced ${rel}` : ''}`;
    case 'error':
      return 'Sync error';
    default:
      return rel ? `Last synced ${rel}` : 'Not synced yet';
  }
}

function relativeTime(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return `${h}h ago`;
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    settings,
    updateSettings,
    healthAuthorized,
    healthAvailable,
    requestHealthPermissions,
    requestHealthWritePermission,
    init,
  } = useAppStore();

  const [bodyweight, setBodyweight] = useState(settings.bodyweightKg ?? 70);

  const configured = useAuthStore((s) => s.configured);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const syncState = useSyncStore((s) => s.state);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const weekly = defaultWeekly(settings);
  const daily = dailyFromWeekly(weekly);

  const chooseGoal = (g: Goal) => {
    const preset = GOAL_OPTIONS.find((o) => o.value === g);
    if (preset) {
      updateSettings({
        goal: g,
        weeklyCalorieTarget: preset.weekly,
        dailyCalorieTarget: dailyFromWeekly(preset.weekly),
      });
    } else {
      updateSettings({ goal: g });
    }
  };

  const adjustWeekly = (delta: number) => {
    const next = Math.max(WEEKLY_MIN, Math.min(WEEKLY_MAX, weekly + delta));
    updateSettings({
      weeklyCalorieTarget: next,
      dailyCalorieTarget: dailyFromWeekly(next),
    });
  };

  const weightUnit = settings.weightUnit;
  const displayWeight = weightInUnit(bodyweight, weightUnit);

  const adjustBodyweight = (delta: number) => {
    const min = weightUnit === 'lbs' ? 66 : 30;
    const max = weightUnit === 'lbs' ? 550 : 250;
    const nextDisplay = Math.max(min, Math.min(max, displayWeight + delta));
    const nextKg = unitToKg(nextDisplay, weightUnit);
    setBodyweight(nextKg);
    updateSettings({ bodyweightKg: nextKg });
  };

  const setWeightUnit = (u: WeightUnit) => updateSettings({ weightUnit: u });

  const proteinTargetG = Math.round(bodyweight * settings.proteinTargetGperKg);
  const healthName = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login' as never);
  };

  const runAuth = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setAuthMsg(null);
    const res = await fn();
    if (res.message) setAuthMsg(res.message);
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete all data?',
      'This permanently removes every logged meal and your dishes. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await purgeRemoteData();
            await deleteAllData();
            await init();
            router.replace('/');
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Icon name="close" size={26} color={theme.colors.textSecondary} />
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40, gap: 20 }}>
        {/* Account */}
        <Section title="Account">
          {user ? (
            <Card style={{ gap: 12 }}>
              <View style={styles.rowCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(user.email ?? '?').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {user.email ?? 'Signed in'}
                  </Text>
                  <Text style={styles.rowSub}>
                    {syncStatusText(syncState, lastSyncedAt)}
                  </Text>
                </View>
                <Pressable onPress={handleSignOut} style={styles.smallBtn}>
                  <Text style={styles.smallBtnText}>Sign out</Text>
                </Pressable>
              </View>
            </Card>
          ) : (
            <Card style={{ gap: 12 }}>
              <View style={{ gap: 2 }}>
                <Text style={styles.rowLabel}>Back up your data</Text>
                <Text style={styles.rowSub}>
                  {configured
                    ? 'Sign in to keep your meals and dishes on all your devices.'
                    : 'No cloud backup in this build — everything still works offline.'}
                </Text>
              </View>
              {configured ? (
                <View style={{ gap: 8 }}>
                  {Platform.OS === 'ios' ? (
                    <Pressable
                      style={[styles.authBtn, { backgroundColor: '#fff' }]}
                      onPress={() => runAuth(signInWithApple)}>
                      <Ionicons name="logo-apple" size={18} color="#000" />
                      <Text style={[styles.authBtnText, { color: '#000' }]}>
                        Continue with Apple
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    style={[styles.authBtn, styles.authOutline]}
                    onPress={() => runAuth(signInWithGoogle)}>
                    <Ionicons name="logo-google" size={16} color={theme.colors.textPrimary} />
                    <Text style={styles.authBtnText}>Continue with Google</Text>
                  </Pressable>
                </View>
              ) : null}
              {authMsg ? <Text style={styles.authMsg}>{authMsg}</Text> : null}
            </Card>
          )}
        </Section>

        {/* Your goals — same fields as onboarding, editable anytime */}
        <Section title="Your goals">
          <Card style={{ gap: 10 }}>
            <Text style={styles.rowLabel}>What are you after?</Text>
            {GOAL_OPTIONS.map((o) => {
              const active = settings.goal === o.value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => chooseGoal(o.value)}
                  style={[styles.goalCard, active && styles.goalCardActive]}>
                  <View style={[styles.goalIcon, active && { backgroundColor: theme.colors.accent }]}>
                    <Icon name={o.icon} size={18} color={active ? '#00121F' : theme.colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.goalTitle}>{o.title}</Text>
                    <Text style={styles.goalSub}>{o.sub}</Text>
                  </View>
                  {active ? <Icon name="check-circle" size={20} color={theme.colors.accent} /> : null}
                </Pressable>
              );
            })}
          </Card>

          <Card style={{ gap: 12 }}>
            <View style={styles.rowCardBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Weekly intake</Text>
                <Text style={styles.rowSub}>Your calorie budget for the week.</Text>
              </View>
            </View>
            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>{formatNumber(weekly)}</Text>
              <Text style={styles.weeklyUnit}>KCAL / WEEK</Text>
            </View>
            <View style={[styles.stepper, { alignSelf: 'center' }]}>
              <Pressable
                onPress={() => adjustWeekly(-WEEKLY_STEP)}
                style={styles.stepBtn}
                hitSlop={8}>
                <Icon name="minus" size={20} color="#fff" />
              </Pressable>
              <Pressable
                onPress={() => adjustWeekly(WEEKLY_STEP)}
                style={styles.stepBtn}
                hitSlop={8}>
                <Icon name="plus" size={20} color="#fff" />
              </Pressable>
            </View>
            <Text style={[styles.rowSub, { textAlign: 'center' }]}>
              ≈ {formatNumber(daily)} kcal per day
            </Text>
          </Card>

          <Card style={{ gap: 14 }}>
            <View style={styles.rowCardBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Units</Text>
                <Text style={styles.rowSub}>How weight shows up everywhere.</Text>
              </View>
              <SegmentedControl<WeightUnit>
                options={[
                  { value: 'kg', label: 'KG' },
                  { value: 'lbs', label: 'LB' },
                ]}
                value={weightUnit}
                onChange={setWeightUnit}
                style={{ width: 120 }}
              />
            </View>
            <View style={styles.rowCardBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Bodyweight</Text>
                <Text style={styles.rowSub}>Drives your protein target.</Text>
              </View>
              <View style={styles.stepper}>
                <Pressable onPress={() => adjustBodyweight(-1)} style={styles.stepBtn} hitSlop={8}>
                  <Icon name="minus" size={20} color="#fff" />
                </Pressable>
                <Text style={styles.stepValue}>
                  {displayWeight} {weightUnit === 'lbs' ? 'lb' : 'kg'}
                </Text>
                <Pressable onPress={() => adjustBodyweight(1)} style={styles.stepBtn} hitSlop={8}>
                  <Icon name="plus" size={20} color="#fff" />
                </Pressable>
              </View>
            </View>
          </Card>

          <Card style={{ gap: 10 }}>
            <View style={styles.rowCardBetween}>
              <Text style={styles.rowLabel}>Protein target</Text>
              <Text style={styles.rowSub}>{proteinTargetG} g / day</Text>
            </View>
            <View style={styles.chipRow}>
              {PROTEIN_TARGETS.map((v) => {
                const active = Math.abs(settings.proteinTargetGperKg - v) < 0.05;
                return (
                  <Pressable
                    key={v}
                    onPress={() => updateSettings({ proteinTargetGperKg: v })}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {v.toFixed(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.rowSub}>
              g/kg bodyweight · 1.2 sedentary · 1.6–2.2 athletes · 2.4+ hard cut
            </Text>
          </Card>

          <Card style={styles.rowCardBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Use health burn as daily target</Text>
              <Text style={styles.rowSub}>
                {settings.useHealthBurn
                  ? 'Today’s ring follows what you burn. Weekly budget stays above.'
                  : 'Today’s ring follows your weekly budget ÷ 7.'}
              </Text>
            </View>
            <Switch
              value={settings.useHealthBurn}
              onValueChange={(v) => updateSettings({ useHealthBurn: v })}
              trackColor={{ true: theme.colors.accent, false: theme.colors.cardStroke }}
              thumbColor="#fff"
            />
          </Card>
        </Section>

        {/* Dishes */}
        <Section title="Reference dishes">
          <Pressable onPress={() => router.push('/dishes')}>
            <Card style={styles.rowCard}>
              <Icon name="plate" size={20} color={theme.colors.accent} />
              <Text style={styles.rowLabel}>My Dishes</Text>
              <Icon name="chevron-right" size={18} color={theme.colors.textSecondary} />
            </Card>
          </Pressable>
        </Section>

        {/* Health */}
        <Section title="Health">
          <Card style={styles.rowCardBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{healthName}</Text>
              <Text style={styles.rowSub}>
                {healthAuthorized
                  ? 'Connected'
                  : healthAvailable
                    ? 'Available — not connected'
                    : 'Not available on this device / build'}
              </Text>
            </View>
            <Pressable
              onPress={() => requestHealthPermissions()}
              style={styles.smallBtn}>
              <Text style={styles.smallBtnText}>
                {healthAuthorized ? 'Refresh' : 'Connect'}
              </Text>
            </Pressable>
          </Card>

          <Card style={styles.rowCardBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Write meals to {healthName}</Text>
              <Text style={styles.rowSub}>
                Every meal you log shows up in {healthName} — calories, macros, and name.
              </Text>
            </View>
            <Switch
              value={settings.writeToHealth}
              onValueChange={async (v) => {
                if (v) {
                  const ok = await requestHealthWritePermission();
                  updateSettings({ writeToHealth: ok });
                } else {
                  updateSettings({ writeToHealth: false });
                }
              }}
              trackColor={{ true: theme.colors.accent, false: theme.colors.cardStroke }}
              thumbColor="#fff"
            />
          </Card>
        </Section>

        {/* About / legal */}
        <Section title="About">
          <Pressable onPress={() => Linking.openURL('https://example.com/privacy')}>
            <Card style={styles.rowCard}>
              <Icon name="shield" size={20} color={theme.colors.textSecondary} />
              <Text style={styles.rowLabel}>Privacy policy</Text>
              <Icon name="external" size={18} color={theme.colors.textSecondary} />
            </Card>
          </Pressable>
          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>
              Calorie estimates are approximate and not medical advice.
            </Text>
          </View>
        </Section>

        {/* Danger */}
        <Section title="Data">
          <Pressable onPress={confirmDelete}>
            <Card style={[styles.rowCard, { borderColor: theme.colors.bad }]}>
              <Icon name="trash" size={20} color={theme.colors.bad} />
              <Text style={[styles.rowLabel, { color: theme.colors.bad }]}>
                Delete all data
              </Text>
            </Card>
          </Pressable>
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>{title}</Label>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  title: { color: theme.colors.textPrimary, fontSize: 17, fontWeight: '700' },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowCardBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600', flex: 1 },
  rowSub: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    minWidth: 56,
    textAlign: 'center',
  },
  smallBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.accent,
  },
  smallBtnText: { color: theme.colors.accent, fontSize: 13, fontWeight: '700' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#00121F', fontSize: 18, fontWeight: '800' },
  authBtn: {
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  authOutline: { borderWidth: 1, borderColor: theme.colors.cardStroke, backgroundColor: theme.colors.background },
  authBtnText: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  authMsg: { color: theme.colors.accent, fontSize: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
  },
  chipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accent },
  chipText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chipTextActive: { color: '#00121F' },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: theme.colors.background,
  },
  goalCardActive: { borderColor: theme.colors.accent },
  goalIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitle: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' },
  goalSub: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 1 },
  weeklyStat: { alignItems: 'center', paddingVertical: 4 },
  weeklyValue: {
    color: theme.colors.textPrimary,
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 44,
    fontVariant: ['tabular-nums'],
  },
  weeklyUnit: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '600',
    marginTop: -2,
  },
  disclaimer: { paddingHorizontal: 4, paddingTop: 4 },
  disclaimerText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontStyle: 'italic',
  },
});
