import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import type { TechnicalMeetingType } from '../../domain/technical/assignments';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';
import { AppInput } from '../common/AppInput';
import { SegmentedControl } from '../common/SegmentedControl';

const TYPE_OPTIONS = [
  { key: 'midweek', label: 'Midweek' },
  { key: 'weekend', label: 'Weekend' },
] as const;

interface TechnicalDateCardProps {
  readonly meetingType: TechnicalMeetingType;
  readonly meetingDate: string;
  readonly dateText: string;
  readonly onChangeType: (next: TechnicalMeetingType) => void;
  readonly onShiftWeek: (deltaDays: number) => void;
  readonly onChangeDateText: (text: string) => void;
  readonly onCommitDateText: () => void;
}

export function TechnicalDateCard({
  meetingType,
  meetingDate,
  dateText,
  onChangeType,
  onShiftWeek,
  onChangeDateText,
  onCommitDateText,
}: TechnicalDateCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <SegmentedControl
        options={TYPE_OPTIONS}
        value={meetingType}
        onChange={onChangeType}
      />

      <View style={styles.dateRow}>
        <Pressable
          accessibilityLabel="Previous week"
          onPress={() => onShiftWeek(-7)}
          style={({ pressed }) => [
            styles.stepBtn,
            {
              backgroundColor: pressed ? palette.pressed : palette.elevated,
            },
          ]}
        >
          <ChevronLeft size={20} color={palette.text} strokeWidth={2} />
        </Pressable>

        <View style={styles.dateCenter}>
          <Text style={[styles.readableDate, { color: palette.text }]}>
            {formatReadableDate(meetingDate)}
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Next week"
          onPress={() => onShiftWeek(7)}
          style={({ pressed }) => [
            styles.stepBtn,
            {
              backgroundColor: pressed ? palette.pressed : palette.elevated,
            },
          ]}
        >
          <ChevronRight size={20} color={palette.text} strokeWidth={2} />
        </Pressable>
      </View>

      <AppInput
        label="Jump to date (YYYY-MM-DD)"
        value={dateText}
        onChangeText={onChangeDateText}
        onBlur={onCommitDateText}
        onSubmitEditing={onCommitDateText}
        placeholder="2026-12-30"
        leftIcon={<Calendar size={17} color={palette.textMuted} strokeWidth={1.9} />}
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCenter: { flex: 1, alignItems: 'center', paddingHorizontal: SPACING.xs },
  readableDate: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
