import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { theme } from '../theme/theme';
import { Icon } from '../components/Icon';
import { Label, PrimaryButton, GhostButton } from '../components/ui';
import { useAppStore } from '../store/useAppStore';
import { newId } from '../utils/id';
import { unitToKg, weightInUnit } from '../utils/format';

export default function WeightManualScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addWeightLog = useAppStore((s) => s.addWeightLog);
  const settings = useAppStore((s) => s.settings);
  const unit = settings.weightUnit;

  const [displayValue, setDisplayValue] = useState(() =>
    settings.bodyweightKg ? String(weightInUnit(settings.bodyweightKg, unit)) : '',
  );

  const val = parseFloat(displayValue);
  const canSave = Number.isFinite(val) && val > 0;

  const save = async () => {
    if (!canSave) return;
    await addWeightLog({
      id: newId(),
      timestamp: Date.now(),
      weightKg: unitToKg(val, unit),
      source: 'manual',
      photoUri: null,
      confidence: null,
      notes: null,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View
        style={[
          styles.container,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 },
        ]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.closeBtn}>
          <Icon name="close" size={26} color={theme.colors.textSecondary} />
        </Pressable>

        <Label>Weigh-in</Label>
        <Text style={styles.title}>Enter your weight</Text>
        <Text style={styles.sub}>No photo needed — just type the number from your scale.</Text>

        <View style={styles.inputRow}>
          <TextInput
            value={displayValue}
            onChangeText={setDisplayValue}
            keyboardType="decimal-pad"
            placeholder="0.0"
            placeholderTextColor={theme.colors.textSecondary}
            autoFocus
            style={styles.input}
          />
          <Text style={styles.unitLabel}>{unit === 'lbs' ? 'lb' : 'kg'}</Text>
        </View>

        <PrimaryButton
          title="SAVE WEIGH-IN"
          onPress={save}
          disabled={!canSave}
          style={{ marginTop: 28, alignSelf: 'stretch' }}
        />
        <GhostButton title="Use scale photo instead" onPress={() => router.replace('/weight-log' as never)} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1, paddingHorizontal: 24 },
  closeBtn: { alignSelf: 'flex-start', padding: 4, marginBottom: 8 },
  title: {
    color: theme.colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 6,
  },
  sub: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 32,
    gap: 8,
  },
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
  unitLabel: { color: theme.colors.textSecondary, fontSize: 20, fontWeight: '700' },
});
