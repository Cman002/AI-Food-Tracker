import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme/theme';

interface Props {
  visible: boolean;
  notes: string | null;
  /** Called with a prompt-ready instruction to append and re-analyze. */
  onAnswer: (instruction: string) => void;
  onDismiss: () => void;
}

interface Question {
  prompt: string;
  options: { label: string; instruction: string }[];
}

/** Pick the single most useful follow-up based on the AI's notes. */
function pickQuestion(notes: string | null): Question {
  const n = (notes ?? '').toLowerCase();

  if (/portion|amount|size/.test(n)) {
    return {
      prompt: 'How much did you eat?',
      options: [
        { label: 'HALF', instruction: 'The user ate about half of the portion shown. Halve the estimate accordingly.' },
        { label: 'MOST', instruction: 'The user ate most of the portion shown.' },
        { label: 'ALL', instruction: 'The user ate the entire portion shown.' },
        { label: 'MORE THAN ONE', instruction: 'The user ate more than one serving of what is shown. Scale the estimate up.' },
      ],
    };
  }
  if (/protein|meat|unclear ingredient/.test(n)) {
    return {
      prompt: 'Main protein here?',
      options: [
        { label: 'CHICKEN', instruction: 'The main protein is chicken.' },
        { label: 'BEEF', instruction: 'The main protein is beef.' },
        { label: 'FISH', instruction: 'The main protein is fish.' },
        { label: 'TOFU', instruction: 'The main protein is tofu.' },
        { label: 'OTHER', instruction: 'The main protein is something other than chicken, beef, fish, or tofu.' },
      ],
    };
  }
  if (/sauce|mixed|hidden/.test(n)) {
    return {
      prompt: 'Sauce or dressing?',
      options: [
        { label: 'NONE', instruction: 'There is no added sauce or dressing.' },
        { label: 'LIGHT', instruction: 'There is a light amount of sauce or dressing not fully visible. Add a small calorie adjustment.' },
        { label: 'MODERATE', instruction: 'There is a moderate amount of sauce or dressing not fully visible. Add an appropriate calorie adjustment.' },
        { label: 'HEAVY', instruction: 'There is a heavy amount of sauce or dressing not fully visible. Add a significant calorie adjustment.' },
      ],
    };
  }
  return {
    prompt: 'Roughly how many people is this sized for?',
    options: [
      { label: 'JUST ME', instruction: 'This portion is sized for one person.' },
      { label: 'TWO', instruction: 'This portion is sized for two people; the user ate about half.' },
      { label: 'SHARED PLATTER', instruction: 'This is a shared platter for several people; the user ate a small share.' },
    ],
  };
}

export function FollowUpSheet({ visible, notes, onAnswer, onDismiss }: Props) {
  const question = pickQuestion(notes);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onDismiss} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.hint}>NOT TOTALLY SURE ON THIS ONE</Text>
          <Text style={styles.prompt}>{question.prompt}</Text>
          <View style={styles.options}>
            {question.options.map((opt) => (
              <Pressable
                key={opt.label}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onAnswer(opt.instruction);
                }}>
                <Text style={styles.optionText}>{opt.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={onDismiss} style={styles.looksGood}>
            <Text style={styles.looksGoodText}>LOOKS GOOD</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.overlay,
  },
  sheet: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.cardStroke,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 36,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.cardStroke,
    marginBottom: 16,
  },
  hint: {
    color: theme.colors.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 6,
  },
  prompt: {
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.background,
  },
  optionPressed: { backgroundColor: theme.colors.accent },
  optionText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  looksGood: { alignSelf: 'center', marginTop: 20, paddingVertical: 8 },
  looksGoodText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
});
