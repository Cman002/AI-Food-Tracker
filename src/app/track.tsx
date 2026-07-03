import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';

import { theme } from '../theme/theme';
import { Label, PrimaryButton, GhostButton } from '../components/ui';
import { DishChipRow } from '../components/DishChipRow';
import { AnalyzingView } from '../components/AnalyzingView';
import { ReviewCard } from '../components/ReviewCard';
import { FollowUpSheet } from '../components/FollowUpSheet';
import { useAppStore } from '../store/useAppStore';
import { processForAnalysis, persistPhoto } from '../services/image';
import { analyzeWithRetry, FoodAnalysisError, hasApiKey } from '../services/ai';
import type { AnalyzeInput } from '../services/ai';
import {
  FoodAnalysisResult,
  MealType,
  Meal,
  CookingMethod,
  MealContext,
  SauceLevel,
  Correction,
} from '../types';
import { newId } from '../utils/id';
import { normalizeFoodName } from '../utils/normalize';
import { computeCalibration, Calibration } from '../utils/calibration';
import { getCorrectionsForName } from '../db/queries';

type Phase = 'capture' | 'analyzing' | 'review' | 'error';
type CaptureStep = 'top' | 'side';

const COOKING_METHODS: CookingMethod[] = ['grilled', 'baked', 'pan-fried', 'fried'];

export default function TrackScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] = useCameraPermissions();

  const dishes = useAppStore((s) => s.dishes);
  const selectedDishId = useAppStore((s) => s.selectedDishId);
  const setSelectedDish = useAppStore((s) => s.setSelectedDish);
  const addMeal = useAppStore((s) => s.addMeal);
  const recordCorrection = useAppStore((s) => s.recordCorrection);
  const dishTooltipSeen = useAppStore((s) => s.settings.dishTooltipSeen);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const [phase, setPhase] = useState<Phase>('capture');
  const [captureStep, setCaptureStep] = useState<CaptureStep>('top');

  // Captured images: URIs for preview/persistence, base64 in refs for the API.
  const [topUri, setTopUri] = useState<string | null>(null);
  const [sideUri, setSideUri] = useState<string | null>(null);
  const topB64 = useRef<string | null>(null);
  const sideB64 = useRef<string | null>(null);

  // Capture-screen context.
  const [cookingMethod, setCookingMethod] = useState<CookingMethod | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const [userContext, setUserContext] = useState('');

  // Review-screen context (owned here so re-analysis can include them).
  const [mealContext, setMealContext] = useState<MealContext>('home');
  const [sauceLevel, setSauceLevel] = useState<SauceLevel | null>(null);

  const [result, setResult] = useState<FoodAnalysisResult | null>(null);
  const [calibration, setCalibration] = useState<Calibration | null>(null);
  const [followUpDismissed, setFollowUpDismissed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const failCountRef = useRef(0);

  const selectedDish = dishes.find((d) => d.id === selectedDishId) ?? null;

  const resolveDish = (id: string | null) =>
    id ? dishes.find((d) => d.id === id) ?? null : null;

  /** Build the current analysis input, allowing per-call overrides. */
  const buildInput = (over: Partial<AnalyzeInput> = {}): AnalyzeInput => ({
    topBase64: topB64.current ?? '',
    sideBase64: sideB64.current,
    dish: resolveDish(selectedDishId),
    cookingMethod,
    mealContext,
    userContext: userContext.trim() || null,
    sauceLevel,
    ...over,
  });

  const analyze = async (input: AnalyzeInput) => {
    setPhase('analyzing');
    if (!hasApiKey()) {
      setErrorMsg('No AI key configured yet. You can still log this meal manually.');
      setPhase('error');
      return;
    }
    try {
      const res = await analyzeWithRetry(input);
      failCountRef.current = 0;
      setResult(res);
      // Personal calibration for this food, if we've seen enough corrections.
      try {
        const corr = await getCorrectionsForName(normalizeFoodName(res.mealName));
        setCalibration(computeCalibration(corr));
      } catch {
        setCalibration(null);
      }
      setFollowUpDismissed(false);
      setPhase('review');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    } catch (e) {
      failCountRef.current += 1;
      const msg =
        e instanceof FoodAnalysisError
          ? e.message
          : 'Something went wrong analyzing the photo.';
      setErrorMsg(msg);
      setPhase('error');
    }
  };

  /** Store a freshly captured/picked image into the correct slot. */
  const acceptImage = async (uri: string) => {
    const { base64 } = await processForAnalysis(uri);
    if (captureStep === 'top') {
      setTopUri(uri);
      topB64.current = base64;
      setCaptureStep('side');
    } else {
      setSideUri(uri);
      sideB64.current = base64;
      await analyze(buildInput({ sideBase64: base64 }));
    }
  };

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (photo?.uri) await acceptImage(photo.uri);
    } catch {
      setErrorMsg('Could not capture photo. Try again or enter manually.');
      setPhase('error');
    }
  };

  const pickFromLibrary = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (!res.canceled && res.assets[0]?.uri) await acceptImage(res.assets[0].uri);
  };

  const skipSide = async () => {
    sideB64.current = null;
    setSideUri(null);
    await analyze(buildInput({ sideBase64: null }));
  };

  const handleChangeDish = (id: string | null) => {
    setSelectedDish(id);
    if (topB64.current) analyze(buildInput({ dish: resolveDish(id) }));
  };

  const handleChangeMealContext = (ctx: MealContext) => {
    setMealContext(ctx);
    if (topB64.current) analyze(buildInput({ mealContext: ctx }));
  };

  const handleApplySauce = (level: SauceLevel) => {
    setSauceLevel(level);
    if (topB64.current) analyze(buildInput({ sauceLevel: level }));
  };

  const handleFollowUp = (answer: string) => {
    setFollowUpDismissed(true);
    if (topB64.current) analyze(buildInput({ followUpAnswer: answer }));
  };

  const handleSave = async (edited: FoodAnalysisResult, mealType: MealType) => {
    setSaving(true);
    try {
      let storedTop: string | null = null;
      let storedSide: string | null = null;
      if (topUri) {
        try {
          storedTop = await persistPhoto(topUri);
        } catch {
          storedTop = null;
        }
      }
      if (sideUri) {
        try {
          storedSide = await persistPhoto(sideUri);
        } catch {
          storedSide = null;
        }
      }

      // Record a personal correction if the user changed the AI's estimate.
      if (result && edited.totalCalories !== result.totalCalories) {
        const correction: Correction = {
          id: newId(),
          timestamp: Date.now(),
          foodNameNormalized: normalizeFoodName(edited.mealName),
          aiEstimate: result.totalCalories,
          userValue: edited.totalCalories,
          delta: edited.totalCalories - result.totalCalories,
        };
        recordCorrection(correction).catch(() => {});
      }

      const meal: Meal = {
        id: newId(),
        timestamp: Date.now(),
        name: edited.mealName,
        items: edited.items,
        totalCalories: edited.totalCalories,
        protein: edited.protein,
        carbs: edited.carbs,
        fat: edited.fat,
        confidence: edited.confidence,
        photoUri: storedTop,
        photoUriSide: storedSide,
        mealType,
        isManualEntry: false,
        dishId: selectedDishId,
        cookingMethod,
        mealContext,
      };
      await addMeal(meal);
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const retake = () => {
    setTopUri(null);
    setSideUri(null);
    topB64.current = null;
    sideB64.current = null;
    setResult(null);
    setCalibration(null);
    setSauceLevel(null);
    setMealContext('home');
    setCaptureStep('top');
    setPhase('capture');
  };

  // --- Permission gate ---
  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.centered, { padding: 24 }]}>
        <Icon name="camera" size={44} color={theme.colors.textSecondary} />
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permBody}>
          SnapCal needs your camera to see your food. That&apos;s the whole trick.
        </Text>
        <PrimaryButton title="ENABLE CAMERA" onPress={requestPermission} style={{ alignSelf: 'stretch', marginTop: 16 }} />
        <GhostButton title="Enter manually instead" onPress={() => router.replace('/manual-entry')} />
        <GhostButton title="Cancel" onPress={() => router.back()} color={theme.colors.bad} />
      </View>
    );
  }

  // --- Analyzing ---
  if (phase === 'analyzing' && topUri) {
    return <AnalyzingView photoUri={topUri} />;
  }

  // --- Review ---
  if (phase === 'review' && result) {
    const showFollowUp = result.confidence < 0.4 && !followUpDismissed;
    return (
      <View style={styles.container}>
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Icon name="close" size={26} color={theme.colors.textSecondary} />
          </Pressable>
          <Text style={styles.title}>Review</Text>
          <View style={{ width: 26 }} />
        </View>
        <ReviewCard
          photoUri={topUri}
          result={result}
          dishes={dishes}
          selectedDishId={selectedDishId}
          onChangeDish={handleChangeDish}
          mealContext={mealContext}
          onChangeMealContext={handleChangeMealContext}
          calibration={calibration}
          sauceLevel={sauceLevel}
          onApplySauce={handleApplySauce}
          saving={saving}
          onSave={handleSave}
          onRetake={retake}
          onCancel={() => router.back()}
        />
        <FollowUpSheet
          visible={showFollowUp}
          notes={result.notes}
          onAnswer={handleFollowUp}
          onDismiss={() => setFollowUpDismissed(true)}
        />
      </View>
    );
  }

  // --- Error / fallback ---
  if (phase === 'error') {
    const showManual = failCountRef.current >= 2 || !hasApiKey();
    return (
      <View style={[styles.centered, { padding: 24 }]}>
        <Icon name="alert" size={44} color={theme.colors.warn} />
        <Text style={styles.permTitle}>That one didn&apos;t work</Text>
        <Text style={styles.permBody}>{errorMsg}</Text>
        {!showManual ? (
          <PrimaryButton
            title="TRY AGAIN"
            onPress={() => topB64.current && analyze(buildInput())}
            style={{ alignSelf: 'stretch', marginTop: 16 }}
          />
        ) : null}
        <PrimaryButton
          title="ENTER MANUALLY"
          color={showManual ? theme.colors.accent : theme.colors.card}
          onPress={() => router.replace('/manual-entry')}
          style={{ alignSelf: 'stretch', marginTop: 12 }}
        />
        <GhostButton title="Retake photo" onPress={retake} />
      </View>
    );
  }

  // --- Capture ---
  const onSide = captureStep === 'side';
  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      <View style={[styles.captureTop, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.closeBtn}>
          <Icon name="close" size={26} color="#fff" />
        </Pressable>
        {onSide ? (
          <View style={styles.stepBanner}>
            <Icon name="cube" size={20} color={theme.colors.accent} />
            <View>
              <Text style={styles.stepBannerTitle}>NOW ONE FROM THE SIDE</Text>
              <Text style={styles.stepBannerSub}>A flat photo hides how tall the food is.</Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={[styles.controls, { paddingBottom: insets.bottom + 20 }]}>
        {!onSide ? (
          <>
            {/* Cooking method tags */}
            <View style={styles.methodRow}>
              {COOKING_METHODS.map((m) => {
                const active = cookingMethod === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setCookingMethod(active ? null : m);
                    }}
                    style={[styles.methodPill, active && styles.methodPillActive]}>
                    <Text style={[styles.methodText, active && styles.methodTextActive]}>
                      {m.replace('-', ' ').toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <DishChipRow
              dishes={dishes}
              selectedDishId={selectedDishId}
              onSelect={setSelectedDish}
              style={{ marginBottom: 12 }}
              showTooltip={!dishTooltipSeen && dishes.length > 0}
              onDismissTooltip={() => updateSettings({ dishTooltipSeen: true })}
            />

            {/* Optional context field (collapsed by default) */}
            {contextOpen ? (
              <View style={styles.contextBox}>
                <TextInput
                  value={userContext}
                  onChangeText={setUserContext}
                  placeholder={'e.g. "used 100g dry pasta" or "tahini underneath"'}
                  placeholderTextColor={theme.colors.textSecondary}
                  maxLength={120}
                  returnKeyType="done"
                  style={styles.contextInput}
                />
              </View>
            ) : (
              <Pressable onPress={() => setContextOpen(true)} style={styles.addContextBtn} hitSlop={8}>
                <Icon name="plus" size={16} color={theme.colors.accent} />
                <Text style={styles.addContextText}>Tell it what the camera can&apos;t see</Text>
              </Pressable>
            )}
          </>
        ) : null}

        <View style={styles.shutterRow}>
          <Pressable onPress={pickFromLibrary} style={styles.sideBtn} hitSlop={10}>
            <Icon name="image" size={26} color="#fff" />
          </Pressable>
          <Pressable onPress={takePhoto} style={styles.shutterOuter}>
            <View style={styles.shutterInner} />
          </Pressable>
          {onSide ? (
            <Pressable onPress={skipSide} style={styles.sideBtn} hitSlop={10}>
              <Icon name="skip" size={24} color="#fff" />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.replace('/manual-entry')}
              style={styles.sideBtn}
              hitSlop={10}>
              <Icon name="pencil" size={26} color="#fff" />
            </Pressable>
          )}
        </View>

        {onSide ? (
          <Pressable onPress={skipSide} hitSlop={8}>
            <Text style={styles.skipLink}>Skip second photo</Text>
          </Pressable>
        ) : (
          <Text style={styles.hint}>
            {selectedDish ? `Reference: ${selectedDish.name}` : 'No reference dish'}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
    gap: 6,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  title: { color: theme.colors.textPrimary, fontSize: 17, fontWeight: '700' },
  captureTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    gap: 12,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  stepBannerTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  stepBannerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 1 },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: 'rgba(13,15,18,0.55)',
  },
  methodRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  methodPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
  },
  methodPillActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  methodText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  methodTextActive: { color: '#00121F' },
  contextBox: { marginBottom: 12 },
  contextInput: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
  },
  addContextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'center',
    marginBottom: 12,
  },
  addContextText: { color: theme.colors.accent, fontSize: 13, fontWeight: '600' },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  sideBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#fff',
  },
  hint: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  skipLink: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
    textDecorationLine: 'underline',
  },
  permTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 10,
  },
  permBody: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 4,
  },
});
