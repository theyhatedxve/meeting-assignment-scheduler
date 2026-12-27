import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import {
  SPECIAL_EVENT_OPTIONS,
  type MidweekHall,
  type SpecialEventType,
} from '../../domain/midweek/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from './AppCard';
import { SegmentedControl } from './SegmentedControl';

const HALL_OPTIONS = [
  { key: 'main', label: 'Main Hall' },
  { key: 'aux', label: 'Auxiliary Class' },
] as const;

interface WeekNavigationCardProps {
  readonly meetingDate: string;
  readonly subtitle?: string;
  readonly specialEvent: SpecialEventType;
  readonly onPrevWeek: () => void;
  readonly onNextWeek: () => void;
  readonly onChangeSpecialEvent: (next: SpecialEventType) => void;
  readonly showHallToggle?: boolean;
  readonly hall?: MidweekHall;
  readonly onChangeHall?: (next: MidweekHall) => void;
}

export function WeekNavigationCard({
  meetingDate,
  subtitle,
  specialEvent,
  onPrevWeek,
  onNextWeek,
  onChangeSpecialEvent,
  showHallToggle = false,
  hall = 'main',
  onChangeHall,
}: WeekNavigationCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <View style={styles.dateRow}>
        <Pressable
          accessibilityLabel="Previous week"
          onPress={onPrevWeek}
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: pressed ? palette.pressed : palette.elevated },
          ]}
        >
          <ChevronLeft size={20} color={palette.text} strokeWidth={2} />
        </Pressable>
        <View style={styles.dateCenter}>
          <Text style={[styles.dateText, { color: palette.text }]}>
            {formatReadableDate(meetingDate)}
          </Text>
          {subtitle ? (
            <Text style={[styles.subDate, { color: palette.textMuted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityLabel="Next week"
          onPress={onNextWeek}
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: pressed ? palette.pressed : palette.elevated },
          ]}
        >
          <ChevronRight size={20} color={palette.text} strokeWidth={2} />
        </Pressable>
      </View>

      <SegmentedControl
        options={SPECIAL_EVENT_OPTIONS}
        value={specialEvent}
        onChange={onChangeSpecialEvent}
      />

      {showHallToggle && specialEvent !== 'assembly' && onChangeHall ? (
        <SegmentedControl
          options={HALL_OPTIONS}
          value={hall}
          onChange={onChangeHall}
        />
      ) : null}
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
  dateCenter: { flex: 1, alignItems: 'center', gap: 2 },
  dateText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  subDate: { fontSize: 12, fontVariant: ['tabular-nums'] },
});
