import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import {
  TASK_SLOTS,
  type TechnicalMeetingType,
} from '../../domain/technical/assignments';
import { useAppTheme } from '../../state/ThemeContext';
import { AppInput } from '../common/AppInput';

const TYPE_OPTIONS = [
  { key: 'midweek', label: 'Midweek' },
  { key: 'weekend', label: 'Weekend' },
] as const;

interface TechnicalDateCardProps {
  readonly meetingType: TechnicalMeetingType;
  readonly meetingDate: string;
  readonly dateText: string;
  readonly assignedCount: number;
  readonly isDirty: boolean;
  readonly onChangeType: (next: TechnicalMeetingType) => void;
  readonly onShiftWeek: (deltaDays: number) => void;
  readonly onChangeDateText: (text: string) => void;
  readonly onCommitDateText: () => void;
}

export function TechnicalDateCard({
  meetingType,
  meetingDate,
  dateText,
  assignedCount,
  isDirty,
  onChangeType,
  onShiftWeek,
  onChangeDateText,
  onCommitDateText,
}: TechnicalDateCardProps) {
  const { palette } = useAppTheme();
  const [showDateInput, setShowDateInput] = useState(false);

  const ratio = Math.round((assignedCount / TASK_SLOTS.length) * 100);
  const heroBg = palette.accent;
  const heroFg = palette.onAccent;
  const heroMuted = palette.isDark ? '#555555' : '#A8A8A8';
  const heroSurface = palette.isDark
    ? 'rgba(0,0,0,0.08)'
    : 'rgba(255,255,255,0.12)';

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.hero,
          !palette.isDark && CARD_SHADOW,
          { backgroundColor: heroBg },
        ]}
      >
        <View style={styles.topBar}>
          <View style={[styles.typeTrack, { backgroundColor: heroSurface }]}>
            {TYPE_OPTIONS.map((opt) => {
              const active = opt.key === meetingType;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onChangeType(opt.key)}
                  style={[
                    styles.typePill,
                    active && { backgroundColor: heroFg },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeText,
                      {
                        color: active ? heroBg : heroFg,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            accessibilityLabel="Jump to date"
            onPress={() => setShowDateInput((v) => !v)}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: showDateInput ? heroFg : heroSurface,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Calendar
              size={18}
              color={showDateInput ? heroBg : heroFg}
              strokeWidth={2}
            />
          </Pressable>
        </View>

        <View style={styles.dateRow}>
          <Pressable
            accessibilityLabel="Previous week"
            onPress={() => onShiftWeek(-7)}
            style={({ pressed }) => [
              styles.stepBtn,
              { backgroundColor: heroSurface, opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <ChevronLeft size={20} color={heroFg} strokeWidth={2.2} />
          </Pressable>

          <View style={styles.dateCenter}>
            <Text style={[styles.readableDate, { color: heroFg }]}>
              {formatReadableDate(meetingDate)}
            </Text>
            <Text style={[styles.isoDate, { color: heroMuted }]}>
              {meetingDate}
              {isDirty ? '  •  Unsaved changes' : ''}
            </Text>
          </View>

          <Pressable
            accessibilityLabel="Next week"
            onPress={() => onShiftWeek(7)}
            style={({ pressed }) => [
              styles.stepBtn,
              { backgroundColor: heroSurface, opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <ChevronRight size={20} color={heroFg} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View style={styles.progressWrap}>
          <View style={styles.progressHead}>
            <Text style={[styles.progressLabel, { color: heroMuted }]}>
              {assignedCount === TASK_SLOTS.length
                ? 'All duties assigned'
                : `${TASK_SLOTS.length - assignedCount} slot${TASK_SLOTS.length - assignedCount === 1 ? '' : 's'} remaining`}
            </Text>
            <Text style={[styles.progressCount, { color: heroFg }]}>
              {assignedCount}/{TASK_SLOTS.length}
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: heroSurface }]}>
            <View
              style={[
                styles.fill,
                { backgroundColor: heroFg, width: `${ratio}%` },
              ]}
            />
          </View>
        </View>
      </View>

      {showDateInput ? (
        <View
          style={[
            styles.jumpBox,
            { backgroundColor: palette.card, borderColor: palette.divider },
          ]}
        >
          <AppInput
            label="Jump to date (YYYY-MM-DD)"
            value={dateText}
            onChangeText={onChangeDateText}
            onBlur={onCommitDateText}
            onSubmitEditing={() => {
              onCommitDateText();
              setShowDateInput(false);
            }}
            placeholder="2026-12-30"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm },
  hero: {
    borderRadius: RADII.card + 2,
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  typeTrack: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: RADII.pill,
    padding: 3,
    gap: 3,
  },
  typePill: {
    flex: 1,
    minHeight: 36,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: { fontSize: 13 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  stepBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCenter: { flex: 1, alignItems: 'center', gap: 3 },
  readableDate: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  isoDate: {
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  progressWrap: { gap: 6 },
  progressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { fontSize: 12, fontWeight: '500' },
  progressCount: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 5,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  jumpBox: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.md,
  },
});
