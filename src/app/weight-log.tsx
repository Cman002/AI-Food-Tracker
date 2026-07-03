import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

import { theme } from '../theme/theme';
import { Icon } from '../components/Icon';
import { Label, PrimaryButton, GhostButton } from '../components/ui';
import { processForAnalysis, persistWeightPhoto } from '../services/image';
import { readScaleWithRetry } from '../services/ai/ScaleReadingService';
import { useAppStore } from '../store/useAppStore';
import { newId } from '../utils/id';
import { unitToKg, weightInUnit } from '../utils/format';
import { ScaleReadingResult } from '../types';

type Phase = 'capture' | 'analyzing' | 'review' | 'error';

export default function WeightLogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addWeightLog = useAppStore((s) => s.addWeightLog);
  const settings = useAppStore((s) => s.settings);
  const unit = settings.weightUnit;

  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('capture');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScaleReadingResult | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [displayValue, setDisplayValue] = useState('');

  const cameraRef = useRef<CameraView>(null);
  const b64Ref = useRef<string>('');

  const analyze = async (b64: string) => {
    setPhase('analyzing');
    setError(null);
    try {
      const reading = await readScaleWithRetry(b64);
      setResult(reading);
      setDisplayValue(String(weightInUnit(reading.weightKg, unit)));
      setPhase('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the scale.');
      setPhase('error');
    }
  };

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const shot = await cameraRef.current.takePictureAsync({ quality: 0.85 });
    if (!shot?.uri) return;
    const processed = await processForAnalysis(shot.uri);
    b64Ref.current = processed.base64;
    setPhotoUri(processed.uri);
    await analyze(processed.base64);
  };

  const pickFromLibrary = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets[0]) return;
    const processed = await processForAnalysis(res.assets[0].uri);
    b64Ref.current = processed.base64;
    setPhotoUri(processed.uri);
    await analyze(processed.base64);
  };

  const retry = () => {
    setPhase('capture');
    setResult(null);
    setPhotoUri(null);
    setError(null);
  };

  const save = async () => {
    const val = parseFloat(displayValue);
    if (!Number.isFinite(val) || val <= 0) return;
    const weightKg = unitToKg(val, unit);
    const persisted = photoUri ? await persistWeightPhoto(photoUri) : null;
    await addWeightLog({
      id: newId(),
      timestamp: Date.now(),
      weightKg,
      source: 'scale_photo',
      photoUri: persisted,
      confidence: result?.confidence ?? null,
      notes: result?.rawDisplay ?? null,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  if (!permission) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, paddingHorizontal: 32 }]}>
        <Icon name="camera" size={44} color={theme.colors.textSecondary} />
        <Text style={styles.permTitle}>Camera needed</Text>
        <Text style={styles.permBody}>To read your scale display from a photo.</Text>
        <PrimaryButton title="ALLOW CAMERA" onPress={requestPermission} style={{ marginTop: 20, alignSelf: 'stretch' }} />
        <GhostButton title="Cancel" onPress={() => router.back()} />
      </View>
    );
  }

  if (phase === 'analyzing') {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Label style={{ marginTop: 16 }}>Reading scale…</Label>
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={[styles.center, { paddingTop: insets.top, paddingHorizontal: 32 }]}>
        <Icon name="alert" size={44} color={theme.colors.warn} />
        <Text style={styles.permTitle}>Couldn&apos;t read it</Text>
        <Text style={styles.permBody}>{error}</Text>
        <PrimaryButton title="TRY AGAIN" onPress={retry} style={{ marginTop: 20, alignSelf: 'stretch' }} />
        <GhostButton title="Enter manually" onPress={() => router.replace('/weight-manual' as never)} />
        <GhostButton title="Cancel" onPress={() => router.back()} />
      </View>
    );
  }

  if (phase === 'review' && result) {
    return (
      <View style={[styles.review, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.closeBtn}>
          <Icon name="close" size={26} color={theme.colors.textSecondary} />
        </Pressable>
        <Text style={styles.reviewTitle}>Looks right?</Text>
        {result.rawDisplay ? (
          <Text style={styles.rawDisplay}>Scale showed: {result.rawDisplay}</Text>
        ) : null}
        <View style={styles.inputRow}>
          <TextInput
            value={displayValue}
            onChangeText={setDisplayValue}
            keyboardType="decimal-pad"
            style={styles.input}
          />
          <Text style={styles.unit}>{unit === 'lbs' ? 'lb' : 'kg'}</Text>
        </View>
        {result.confidence < 0.5 ? (
          <Text style={styles.lowConf}>Low confidence — double-check the number.</Text>
        ) : null}
        <PrimaryButton title="SAVE WEIGH-IN" onPress={save} style={{ marginTop: 24, alignSelf: 'stretch' }} />
        <GhostButton title="Retake photo" onPress={retry} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      <View style={[styles.overlay, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.closeBtn}>
          <Icon name="close" size={26} color="#fff" />
        </Pressable>
        <View style={styles.hintBox}>
          <Label style={{ color: theme.colors.accent }}>Photograph your scale</Label>
          <Text style={styles.hint}>
            Get the display readable — we&apos;ll pull the number automatically.
          </Text>
        </View>
      </View>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.controls}>
          <Pressable onPress={pickFromLibrary} style={styles.sideBtn} hitSlop={10}>
            <Icon name="image" size={26} color="#fff" />
          </Pressable>
          <Pressable onPress={takePhoto} style={styles.shutterOuter}>
            <View style={styles.shutterInner} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/weight-manual' as never)}
            style={styles.sideBtn}
            hitSlop={10}>
            <Icon name="pencil" size={24} color="#fff" />
          </Pressable>
        </View>
        <Pressable onPress={() => router.push('/weight-manual' as never)} hitSlop={8}>
          <Text style={styles.manualLinkText}>Enter manually instead</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  closeBtn: { alignSelf: 'flex-start', marginLeft: 16, padding: 4 },
  hintBox: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    marginHorizontal: 24,
    alignItems: 'center',
    gap: 6,
  },
  hint: { color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 10,
    paddingTop: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  sideBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  manualLinkText: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' },
  permTitle: { color: theme.colors.textPrimary, fontSize: 20, fontWeight: '700', marginTop: 16 },
  permBody: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  review: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 24 },
  reviewTitle: { color: theme.colors.textPrimary, fontSize: 24, fontWeight: '800', marginTop: 24 },
  rawDisplay: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 28, gap: 8 },
  input: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 56,
    fontVariant: ['tabular-nums'],
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.accent,
    paddingVertical: 4,
  },
  unit: { color: theme.colors.textSecondary, fontSize: 20, fontWeight: '700' },
  lowConf: { color: theme.colors.warn, fontSize: 12, marginTop: 12 },
});
