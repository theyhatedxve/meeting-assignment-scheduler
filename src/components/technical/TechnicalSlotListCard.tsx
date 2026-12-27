import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Check,
  Laptop,
  Mic,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Volume2,
} from 'lucide-react-native';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import type { Publisher } from '../../domain/publishers/types';
import {
  TASK_SLOTS,
  type TaskAssignments,
  type TaskSlot,
} from '../../domain/technical/assignments';
import { useAppTheme } from '../../state/ThemeContext';

interface TechnicalSlotListCardProps {
  readonly assignments: TaskAssignments;
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly assignedCount: number;
  readonly onPressSlot: (slot: TaskSlot) => void;
  readonly onAutoFill: () => void;
  readonly onClearAll: () => void;
}

const SHORT_LABELS: Record<TaskSlot, string> = {
  'mic-server-1': 'Mic Server 1',
  'mic-server-2': 'Mic Server 2',
  timer: 'Timer',
  'microphone-adjuster': 'Adjuster',
  'laptop-operator': 'Laptop',
  'sound-operator': 'Sound / Amp',
};

function SlotIcon({
  slot,
  color,
}: {
  readonly slot: TaskSlot;
  readonly color: string;
}) {
  if (slot === 'mic-server-1' || slot === 'mic-server-2') {
    return <Mic size={18} color={color} strokeWidth={2} />;
  }
  if (slot === 'timer') {
    return <Timer size={18} color={color} strokeWidth={2} />;
  }
  if (slot === 'microphone-adjuster') {
    return <SlidersHorizontal size={18} color={color} strokeWidth={2} />;
  }
  if (slot === 'laptop-operator') {
    return <Laptop size={18} color={color} strokeWidth={2} />;
  }
  return <Volume2 size={18} color={color} strokeWidth={2} />;
}

export function TechnicalSlotListCard({
  assignments,
  publisherById,
  assignedCount,
  onPressSlot,
  onAutoFill,
  onClearAll,
}: TechnicalSlotListCardProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.section}>
      <View style={styles.toolbar}>
        <Text style={[styles.heading, { color: palette.text }]}>
          Duty Assignments
        </Text>

        <View style={styles.toolBtns}>
          {assignedCount < TASK_SLOTS.length ? (
            <Pressable
              accessibilityRole="button"
              onPress={onAutoFill}
              style={({ pressed }) => [
                styles.chipBtn,
                {
                  backgroundColor: pressed ? palette.pressed : palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <RefreshCw size={14} color={palette.accent} strokeWidth={2} />
              <Text style={[styles.chipText, { color: palette.text }]}>
                Auto-Fill
              </Text>
            </Pressable>
          ) : null}

          {assignedCount > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={onClearAll}
              style={({ pressed }) => [
                styles.chipBtn,
                {
                  backgroundColor: pressed ? palette.pressed : palette.elevated,
                  borderColor: 'transparent',
                },
              ]}
            >
              <RotateCcw size={13} color={palette.textMuted} strokeWidth={2} />
              <Text style={[styles.chipText, { color: palette.textMuted }]}>
                Clear
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.grid}>
        {TASK_SLOTS.map((slot) => {
          const pubId = assignments[slot.key];
          const pubName = pubId
            ? publisherById.get(pubId)?.displayName ?? 'Unknown'
            : null;
          const assigned = pubName !== null;

          return (
            <Pressable
              key={slot.key}
              accessibilityRole="button"
              accessibilityLabel={`${slot.label}, assigned to ${pubName ?? 'Not assigned'}`}
              onPress={() => onPressSlot(slot.key)}
              style={({ pressed }) => [
                styles.tile,
                !palette.isDark && assigned && CARD_SHADOW,
                {
                  backgroundColor: assigned ? palette.card : palette.elevated,
                  borderColor: assigned ? palette.accent : palette.border,
                  borderStyle: assigned ? 'solid' : 'dashed',
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={styles.tileTop}>
                <View
                  style={[
                    styles.iconWell,
                    {
                      backgroundColor: assigned
                        ? palette.accent
                        : palette.card,
                    },
                  ]}
                >
                  <SlotIcon
                    slot={slot.key}
                    color={assigned ? palette.onAccent : palette.textMuted}
                  />
                </View>

                {assigned ? (
                  <View
                    style={[
                      styles.checkDot,
                      { backgroundColor: palette.accentSoft },
                    ]}
                  >
                    <Check size={12} color={palette.accent} strokeWidth={2.8} />
                  </View>
                ) : null}
              </View>

              <View style={styles.tileBottom}>
                <Text style={[styles.roleLabel, { color: palette.textMuted }]}>
                  {SHORT_LABELS[slot.key]}
                </Text>
                <Text
                  style={[
                    styles.assignee,
                    {
                      color: assigned ? palette.text : palette.textMuted,
                      fontWeight: assigned ? '700' : '500',
                    },
                  ]}
                >
                  {pubName ?? 'Tap to assign'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACING.md },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  heading: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  toolBtns: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm + 2,
  },
  tile: {
    width: '48.2%',
    minHeight: 118,
    borderRadius: RADII.card - 2,
    borderWidth: 1,
    padding: SPACING.md,
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBottom: { gap: 2 },
  roleLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
  assignee: { fontSize: 14, lineHeight: 19 },
});
