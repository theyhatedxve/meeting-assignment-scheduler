import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  FileUp,
} from 'lucide-react-native';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import {
  SPECIAL_EVENT_OPTIONS,
  type MidweekHall,
  type SpecialEventType,
} from '../../domain/midweek/types';
import { useAppTheme } from '../../state/ThemeContext';

const HALL_OPTIONS = [
  { key: 'main', label: 'Main Hall' },
  { key: 'aux', label: 'Aux Class' },
] as const;

interface MidweekHeroCardProps {
  readonly meetingDate: string;
  readonly bibleReading: string;
  readonly specialEvent: SpecialEventType;
  readonly assignedCount: number;
  readonly totalCount: number;
  readonly fetchingWol: boolean;
  readonly importingPdf: boolean;
  readonly showHallToggle: boolean;
  readonly hall: MidweekHall;
  readonly onPrevWeek: () => void;
  readonly onNextWeek: () => void;
  readonly onFetchWol: () => void;
  readonly onImportPdf: () => void;
  readonly onCycleSpecialEvent: () => void;
  readonly onChangeHall: (next: MidweekHall) => void;
}

export function MidweekHeroCard({
  meetingDate,
  bibleReading,
  specialEvent,
  assignedCount,
  totalCount,
  fetchingWol,
  importingPdf,
  showHallToggle,
  hall,
  onPrevWeek,
  onNextWeek,
  onFetchWol,
  onImportPdf,
  onCycleSpecialEvent,
  onChangeHall,
}: MidweekHeroCardProps) {
  const { palette } = useAppTheme();

  const heroBg = palette.accent;
  const heroFg = palette.onAccent;
  const heroMuted = palette.isDark ? '#555555' : '#A8A8A8';
  const heroSurface = palette.isDark
    ? 'rgba(0,0,0,0.08)'
    : 'rgba(255,255,255,0.12)';

  const eventLabel =
    SPECIAL_EVENT_OPTIONS.find((e) => e.key === specialEvent)?.label ?? 'Normal';
  const ratio = totalCount > 0 ? Math.round((assignedCount / totalCount) * 100) : 0;

  return (
    <View
      style={[
        styles.hero,
        !palette.isDark && CARD_SHADOW,
        { backgroundColor: heroBg },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change meeting type"
          onPress={onCycleSpecialEvent}
          style={({ pressed }) => [
            styles.eventPill,
            { backgroundColor: heroSurface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={[styles.eventText, { color: heroFg }]}>
            {eventLabel}
          </Text>
        </Pressable>

        {showHallToggle && specialEvent !== 'assembly' ? (
          <View style={[styles.hallTrack, { backgroundColor: heroSurface }]}>
            {HALL_OPTIONS.map((opt) => {
              const active = opt.key === hall;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => onChangeHall(opt.key)}
                  style={[styles.hallPill, active && { backgroundColor: heroFg }]}
                >
                  <Text
                    style={[
                      styles.hallText,
                      { color: active ? heroBg : heroFg },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View style={styles.importGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import Midweek PDF workbook"
            disabled={importingPdf || fetchingWol}
            onPress={onImportPdf}
            style={({ pressed }) => [
              styles.wolBtn,
              { backgroundColor: heroSurface, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            {importingPdf ? (
              <ActivityIndicator size="small" color={heroFg} />
            ) : (
              <>
                <FileUp size={14} color={heroFg} strokeWidth={2} />
                <Text style={[styles.wolText, { color: heroFg }]}>PDF</Text>
              </>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import whole Midweek workbook from WOL"
            disabled={fetchingWol || importingPdf}
            onPress={onFetchWol}
            style={({ pressed }) => [
              styles.wolBtn,
              { backgroundColor: heroSurface, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            {fetchingWol ? (
              <ActivityIndicator size="small" color={heroFg} />
            ) : (
              <>
                <CloudDownload size={14} color={heroFg} strokeWidth={2} />
                <Text style={[styles.wolText, { color: heroFg }]}>WOL</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.dateRow}>
        <Pressable
          accessibilityLabel="Previous week"
          onPress={onPrevWeek}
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
          <Text style={[styles.reading, { color: heroMuted }]} numberOfLines={1}>
            {bibleReading || 'Tap WOL to import weekly reading'}
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Next week"
          onPress={onNextWeek}
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: heroSurface, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <ChevronRight size={20} color={heroFg} strokeWidth={2.2} />
        </Pressable>
      </View>

      {specialEvent !== 'assembly' ? (
        <View style={styles.progressWrap}>
          <View style={styles.progressHead}>
            <Text style={[styles.progressLabel, { color: heroMuted }]}>
              Parts assigned
            </Text>
            <Text style={[styles.progressCount, { color: heroFg }]}>
              {assignedCount}/{totalCount}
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
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: RADII.card + 2,
    padding: SPACING.lg,
    gap: SPACING.md + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  eventPill: {
    minHeight: 34,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.pill,
    justifyContent: 'center',
  },
  eventText: { fontSize: 12, fontWeight: '700' },
  hallTrack: {
    flexDirection: 'row',
    borderRadius: RADII.pill,
    padding: 3,
    gap: 2,
  },
  hallPill: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: RADII.pill,
    justifyContent: 'center',
  },
  hallText: { fontSize: 11, fontWeight: '700' },
  importGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wolBtn: {
    minHeight: 34,
    paddingHorizontal: SPACING.sm + 2,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  wolText: { fontSize: 12, fontWeight: '700' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCenter: { flex: 1, alignItems: 'center', gap: 2 },
  readableDate: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  reading: { fontSize: 12, fontWeight: '500', textAlign: 'center' },
  progressWrap: { gap: 5 },
  progressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { fontSize: 11, fontWeight: '500' },
  progressCount: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: { height: 4, borderRadius: RADII.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADII.pill },
});
