import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SPACING } from '../../constants/theme';
import type { Publisher } from '../../domain/publishers/types';
import {
  TASK_SLOTS,
  type TaskAssignments,
  type TaskSlot,
} from '../../domain/technical/assignments';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';

interface TechnicalSlotListCardProps {
  readonly assignments: TaskAssignments;
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly assignedCount: number;
  readonly isDirty: boolean;
  readonly onPressSlot: (slot: TaskSlot) => void;
}

export function TechnicalSlotListCard({
  assignments,
  publisherById,
  assignedCount,
  isDirty,
  onPressSlot,
}: TechnicalSlotListCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <View style={styles.cardHeader}>
        <Text style={[styles.heading, { color: palette.text }]}>
          Assignments
        </Text>
        <Text style={[styles.count, { color: palette.textMuted }]}>
          {assignedCount} of {TASK_SLOTS.length} assigned
          {isDirty ? ' • Unsaved' : ''}
        </Text>
      </View>

      <View style={styles.slotList}>
        {TASK_SLOTS.map((slot, index) => {
          const pubId = assignments[slot.key];
          const pubName = pubId
            ? publisherById.get(pubId)?.displayName ?? 'Unknown publisher'
            : 'Not assigned';
          return (
            <Pressable
              key={slot.key}
              accessibilityRole="button"
              accessibilityLabel={`${slot.label}, assigned to ${pubName}`}
              onPress={() => onPressSlot(slot.key)}
              style={[
                styles.slotRow,
                index < TASK_SLOTS.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: palette.divider,
                },
              ]}
            >
              <View style={styles.slotText}>
                <Text style={[styles.slotLabel, { color: palette.textMuted }]}>
                  {slot.label}
                </Text>
                <Text
                  style={[
                    styles.assignee,
                    { color: pubId ? palette.text : palette.textMuted },
                  ]}
                >
                  {pubName}
                </Text>
              </View>
              <Text style={[styles.changeLabel, { color: palette.accent }]}>
                {pubId ? 'Change' : 'Assign'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  heading: { fontSize: 16, fontWeight: '600' },
  count: { fontSize: 13, fontWeight: '500' },
  slotList: { gap: 2 },
  slotRow: {
    minHeight: 56,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  slotText: { flex: 1, gap: 2 },
  slotLabel: { fontSize: 13, fontWeight: '500' },
  assignee: { fontSize: 15, fontWeight: '600' },
  changeLabel: { fontSize: 13, fontWeight: '600' },
});
