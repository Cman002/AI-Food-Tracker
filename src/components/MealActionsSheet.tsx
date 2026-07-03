import React from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './Icon';
import { theme } from '../theme/theme';
import { Meal } from '../types';

interface Props {
  meal: Meal | null;
  onClose: () => void;
  onEdit: (meal: Meal) => void;
  onDuplicate: (meal: Meal) => void;
  onDelete: (meal: Meal) => void;
}

export function MealActionsSheet({ meal, onClose, onEdit, onDuplicate, onDelete }: Props) {
  const insets = useSafeAreaInsets();
  const visible = !!meal;

  const act = (fn: (m: Meal) => void) => () => {
    if (meal) fn(meal);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.handle} />
        {meal ? (
          <Text style={styles.title} numberOfLines={1}>
            {meal.name}
          </Text>
        ) : null}
        <Action icon="pencil" label="Edit" onPress={act(onEdit)} />
        <Action icon="copy" label="Duplicate" onPress={act(onDuplicate)} />
        <Action
          icon="trash"
          label="Delete"
          color={theme.colors.bad}
          onPress={act(onDelete)}
        />
      </View>
    </Modal>
  );
}

function Action({
  icon,
  label,
  color = theme.colors.textPrimary,
  onPress,
}: {
  icon: IconName;
  label: string;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={20} color={color} />
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: theme.colors.overlay },
  sheet: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: theme.colors.cardStroke,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.cardStroke,
    alignSelf: 'center',
    marginBottom: 12,
  },
  title: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  actionLabel: { fontSize: 16, fontWeight: '600' },
});
