import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform } from 'react-native';

import { theme } from '../theme/theme';
import { Icon } from '../components/Icon';
import { Label, PrimaryButton, GhostButton, SegmentedControl } from '../components/ui';
import { DynamicTitle } from '../components/onboarding/DynamicTitle';
import { RevealText } from '../components/onboarding/RevealText';
import { OnboardingArt, ArtScene } from '../components/onboarding/OnboardingArt';
import { useAppStore } from '../store/useAppStore';
import { Goal, WeightUnit } from '../types';
import { formatNumber, weightInUnit, unitToKg } from '../utils/format';
import {
  GOAL_OPTIONS,
  WEEKLY_MIN,
  WEEKLY_MAX,
  WEEKLY_STEP,
  dailyFromWeekly,
} from '../constants/goals';

const STEPS = 6;
const PROTEIN_TARGETS = [1.6, 1.8, 2.0, 2.2];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const updateSettings = useAppStore((s) => s.updateSettings);
  const requestHealthPermissions = useAppStore((s) => s.requestHealthPermissions);

  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal>('maintain');
  const [weekly, setWeekly] = useState(17500);
  const [bodyweight, setBodyweight] = useState(70);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [proteinPerKg, setProteinPerKg] = useState(1.8);
  const [healthGranted, setHealthGranted] = useState<boolean | null>(null);

  const healthName = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';
  const daily = dailyFromWeekly(weekly);
  const proteinG = Math.round(bodyweight * proteinPerKg);
  const displayWeight = weightInUnit(bodyweight, weightUnit);

  const chooseGoal = (g: Goal) => {
    setGoal(g);
    const preset = GOAL_OPTIONS.find((o) => o.value === g);
    if (preset) setWeekly(preset.weekly);
  };

  const adjustWeekly = (delta: number) =>
    setWeekly((w) => Math.max(WEEKLY_MIN, Math.min(WEEKLY_MAX, w + delta)));
  const adjustBodyweight = (delta: number) => {
    const min = weightUnit === 'lbs' ? 66 : 30;
    const max = weightUnit === 'lbs' ? 550 : 250;
    const nextDisplay = Math.max(min, Math.min(max, weightInUnit(bodyweight, weightUnit) + delta));
    setBodyweight(unitToKg(nextDisplay, weightUnit));
  };

  const next = () => setStep((s) => Math.min(STEPS - 1, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  const finish = async () => {
    await updateSettings({
      onboardingComplete: true,
      goal,
      weeklyCalorieTarget: weekly,
      dailyCalorieTarget: daily,
      bodyweightKg: bodyweight,
      proteinTargetGperKg: proteinPerKg,
      weightUnit,
      useHealthBurn: healthGranted === true,
    });
    router.replace('/');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.dots}>
        {Array.from({ length: STEPS }, (_, i) => (
          <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <Step
            stepKey={0}
            plain="Point."
            script="Shoot."
            body="Your plate tells us everything. We figure out the rest — takes about 30 seconds."
            art="welcome"
          />
        )}

        {step === 1 && (
          <Step
            stepKey={1}
            plain="Pick your"
            script="path"
            body="No wrong answers here. You can change this whenever you want."
            art="goal">
            <View style={styles.goalList}>
              {GOAL_OPTIONS.map((o) => {
                const active = o.value === goal;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => chooseGoal(o.value)}
                    style={[styles.goalCard, active && styles.goalCardActive]}>
                    <View style={[styles.goalIcon, active && { backgroundColor: theme.colors.accent }]}>
                      <Icon name={o.icon} size={22} color={active ? '#00121F' : theme.colors.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.goalTitle}>{o.title}</Text>
                      <Text style={styles.goalSub}>{o.sub}</Text>
                    </View>
                    {active ? <Icon name="check-circle" size={22} color={theme.colors.accent} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </Step>
        )}

        {step === 2 && (
          <Step
            stepKey={2}
            plain="Budget the"
            script="week"
            body="Hard days eat more. Easy days eat less. The week still adds up."
            art="weekly">
            <View style={styles.bigStat}>
              <Text style={styles.bigStatValue}>{formatNumber(weekly)}</Text>
              <Text style={styles.bigStatUnit}>KCAL / WEEK</Text>
            </View>
            <View style={styles.stepper}>
              <Pressable onPress={() => adjustWeekly(-500)} style={styles.stepBtn}>
                <Icon name="minus" size={24} color="#fff" />
              </Pressable>
              <Pressable onPress={() => adjustWeekly(500)} style={styles.stepBtn}>
                <Icon name="plus" size={24} color="#fff" />
              </Pressable>
            </View>
            <Text style={styles.dailyHint}>≈ {formatNumber(daily)} kcal per day</Text>
          </Step>
        )}

        {step === 3 && (
          <Step
            stepKey={3}
            plain="You &"
            script="protein"
            body="Weight sets your protein target. Everything else follows from there."
            art="body">
            <SegmentedControl<WeightUnit>
              options={[
                { value: 'kg', label: 'KILOGRAMS' },
                { value: 'lbs', label: 'POUNDS' },
              ]}
              value={weightUnit}
              onChange={setWeightUnit}
              style={{ alignSelf: 'stretch', marginTop: 24 }}
            />
            <View style={styles.rowBetween}>
              <Text style={styles.fieldLabel}>Bodyweight</Text>
              <View style={styles.stepperInline}>
                <Pressable onPress={() => adjustBodyweight(-1)} style={styles.stepBtnSm}>
                  <Icon name="minus" size={18} color="#fff" />
                </Pressable>
                <Text style={styles.stepValue}>
                  {displayWeight} {weightUnit === 'lbs' ? 'lb' : 'kg'}
                </Text>
                <Pressable onPress={() => adjustBodyweight(1)} style={styles.stepBtnSm}>
                  <Icon name="plus" size={18} color="#fff" />
                </Pressable>
              </View>
            </View>

            <Label style={{ marginTop: 20, marginBottom: 10 }}>Protein target</Label>
            <View style={styles.chipRow}>
              {PROTEIN_TARGETS.map((v) => {
                const active = Math.abs(proteinPerKg - v) < 0.05;
                return (
                  <Pressable key={v} onPress={() => setProteinPerKg(v)} style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{v.toFixed(1)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.dailyHint}>{proteinG} g protein per day</Text>
          </Step>
        )}

        {step === 4 && (
          <Step
            stepKey={4}
            plain="Optional:"
            script="health"
            body={`Hook up ${healthName} and we'll adjust your target on big training days. Skip if you'd rather not.`}
            art="health">
            <PrimaryButton
              title={healthGranted ? 'CONNECTED' : `ALLOW ${healthName.toUpperCase()}`}
              color={healthGranted ? theme.colors.good : theme.colors.accent}
              onPress={async () => setHealthGranted(await requestHealthPermissions())}
              style={{ alignSelf: 'stretch', marginTop: 20 }}
            />
            {healthGranted === false ? (
              <Text style={styles.note}>
                Can&apos;t connect here — your weekly budget still works fine. (Health data needs a dev build.)
              </Text>
            ) : null}
          </Step>
        )}

        {step === 5 && (
          <Step
            stepKey={5}
            plain="You're"
            script="ready"
            body="Here's the plan. Tweak any of it in Settings whenever."
            art="done">
            <View style={styles.summaryCard}>
              <SummaryRow label="Goal" value={GOAL_OPTIONS.find((o) => o.value === goal)!.title} />
              <SummaryRow label="Weekly intake" value={`${formatNumber(weekly)} kcal`} />
              <SummaryRow label="Daily average" value={`${formatNumber(daily)} kcal`} />
              <SummaryRow label="Protein" value={`${proteinG} g/day · ${proteinPerKg.toFixed(1)} g/kg`} />
              <SummaryRow
                label={healthName}
                value={healthGranted ? 'Connected' : 'Not connected'}
                last
              />
            </View>
          </Step>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step === STEPS - 1 ? (
          <PrimaryButton title="START TRACKING" onPress={finish} style={{ alignSelf: 'stretch' }} />
        ) : (
          <PrimaryButton title="CONTINUE" onPress={next} style={{ alignSelf: 'stretch' }} />
        )}
        {step > 0 ? <GhostButton title="Back" onPress={back} /> : null}
      </View>
    </View>
  );
}

function Step({
  stepKey,
  plain,
  script,
  body,
  art,
  children,
}: {
  stepKey: number;
  plain: string;
  script?: string;
  body: string;
  art: ArtScene;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.step}>
      <OnboardingArt scene={art} stepKey={stepKey} />
      <DynamicTitle plain={plain} script={script} stepKey={stepKey} />
      <RevealText stepKey={stepKey}>{body}</RevealText>
      {children}
    </View>
  );
}

function SummaryRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.summaryRow, !last && styles.summaryRowBorder]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 24 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: theme.colors.cardStroke },
  dotActive: { backgroundColor: theme.colors.accent, width: 18 },
  body: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  step: { alignItems: 'center', width: '100%' },
  note: { color: theme.colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: 12, lineHeight: 17 },

  goalList: { alignSelf: 'stretch', gap: 10, marginTop: 20 },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    backgroundColor: theme.colors.card,
  },
  goalCardActive: { borderColor: theme.colors.accent },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitle: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '700' },
  goalSub: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 },

  bigStat: { alignItems: 'center', marginTop: 28 },
  bigStatValue: {
    color: theme.colors.textPrimary,
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 60,
    fontVariant: ['tabular-nums'],
  },
  bigStatUnit: { color: theme.colors.textSecondary, fontSize: 12, letterSpacing: 1.5, fontWeight: '600', marginTop: -4 },
  stepper: { flexDirection: 'row', gap: 20, marginTop: 20 },
  stepBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyHint: { color: theme.colors.textSecondary, fontSize: 14, marginTop: 20, fontWeight: '600' },

  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginTop: 24,
  },
  fieldLabel: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  stepperInline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtnSm: {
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
    minWidth: 64,
    textAlign: 'center',
  },
  chipRow: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  chip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    alignItems: 'center',
  },
  chipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accent },
  chipText: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  chipTextActive: { color: '#00121F' },

  summaryCard: {
    alignSelf: 'stretch',
    marginTop: 24,
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    paddingHorizontal: 16,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  summaryRowBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.cardStroke },
  summaryLabel: { color: theme.colors.textSecondary, fontSize: 13 },
  summaryValue: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600' },

  footer: { gap: 4 },
});
