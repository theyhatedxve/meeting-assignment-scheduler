import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  Laptop,
  Mic,
  SlidersHorizontal,
  Timer,
  Volume2,
} from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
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

function SlotIcon({ slot, color }: { readonly slot: TaskSlot; readonly color: string }) {
  if (slot === 'mic-server-1' || slot === 'mic-server-2') {
    return <Mic size={18} color={color} strokeWidth={1.9} />;
  }
  if (slot === 'timer') {
    return <Timer size={18} color={color} strokeWidth={1.9} />;
  }
  if (slot === 'microphone-adjuster') {
    return <SlidersHorizontal size={18} color={color} strokeWidth={1.9} />;
  }
  if (slot === 'laptop-operator') {
    return <Laptop size={18} color={color} strokeWidth={1.9} />;
  }
  return <Volume2 size={18} color={color} strokeWidth={1.9} />;
}

export function TechnicalSlotListCard({
  assignments,
  publisherById,
  assignedCount,
  isDirty,
  onPressSlot,
}: TechnicalSlotListCardProps) {
  const { palette } = useAppTheme();
  const ratio = Math.round((assignedCount / TASK_SLOTS.length) * 100);

  return (
    <AppCard>
      <View style={styles.headerBlock}>
        <View style={styles.cardHeader}>
          <Text style={[styles.heading, { color: palette.text }]}>
            Duty Roster
          </Text>
          <Text style={[styles.count, { color: palette.textMuted }]}>
            {assignedCount}/{TASK_SLOTS.length} filled
            {isDirty ? '  •  Unsaved' : ''}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: palette.elevated }]}>
          <View
            style={[
              styles.fill,
              { backgroundColor: palette.accent, width: `${ratio}%` },
            ]}
          />
        </View>
      </View>

      <View style={styles.slotList}>
        {TASK_SLOTS.map((slot, index) => {
          const pubId = assignments[slot.key];
          const pubName = pubId
            ? publisherById.get(pubId)?.displayName ?? 'Unknown publisher'
            : 'Not assigned';
          const assigned = pubId !== null;
          return (
            <Pressable
              key={slot.key}
              accessibilityRole="button"
              accessibilityLabel={`${slot.label}, assigned to ${pubName}`}
              onPress={() => onPressSlot(slot.key)}
              style={({ pressed }) => [
                styles.slotRow,
                index < TASK_SLOTS.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: palette.divider,
                },
                pressed && { backgroundColor: palette.pressed },
              ]}
            >
              <View
                style={[
                  styles.iconWell,
                  {
                    backgroundColor: assigned
                      ? palette.accentSoft
                      : palette.elevated,
                  },
                ]}
              >
                <SlotIcon
                  slot={slot.key}
                  color={assigned ? palette.accent : palette.textMuted}
                />
              </View>

              <View style={styles.slotText}>
                <Text style={[styles.slotLabel, { color: palette.textMuted }]}>
                  {slot.label}
                </Text>
                <Text
                  style={[
                    styles.assignee,
                    {
                      color: assigned ? palette.text : palette.textMuted,
                      fontWeight: assigned ? '600' : '400',
                    },
                  ]}
                >
                  {pubName}
                </Text>
              </View>

              <ChevronRight size={18} color={palette.textMuted} strokeWidth={1.8} />
            </Pressable>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: SPACING.sm },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  heading: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  count: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 4,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  slotList: { marginHorizontal: -SPACING.sm },
  slotRow: {
    minHeight: 62,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconWell: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotText: { flex: 1, gap: 2 },
  slotLabel: { fontSize: 12, fontWeight: '500' },
  assignee: { fontSize: 15 },
});
