import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import type { WeekendMeeting } from '../../domain/weekend/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';
import { AppInput } from '../common/AppInput';

interface WeekendOverviewCardProps {
  readonly meeting: WeekendMeeting;
  readonly chairmanName: string;
  readonly openingPrayerName: string;
  readonly onChangeMeeting: (next: WeekendMeeting) => void;
  readonly onPickChairman: () => void;
  readonly onPickOpeningPrayer: () => void;
}

export function WeekendOverviewCard({
  meeting,
  chairmanName,
  openingPrayerName,
  onChangeMeeting,
  onPickChairman,
  onPickOpeningPrayer,
}: WeekendOverviewCardProps) {
  const { palette } = useAppTheme();

  const rows: readonly [string, string, boolean, boolean, () => void][] = [
    ['Chairman', chairmanName, meeting.chairmanPublisherId !== null, false, onPickChairman],
    ['Opening Prayer (Chairman)', openingPrayerName, meeting.chairmanPublisherId !== null, true, onPickOpeningPrayer],
  ];

  return (
    <AppCard>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>
        Opening & Chairman
      </Text>
      <View style={styles.list}>
        {rows.map(([label, value, assigned, locked, onPress], idx) => (
          <Pressable
            key={label}
            disabled={locked}
            onPress={onPress}
            style={({ pressed }) => [
              styles.pickRow,
              idx < rows.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: palette.divider,
              },
              !locked && pressed && { backgroundColor: palette.pressed },
            ]}
          >
            <View style={styles.pickText}>
              <Text style={[styles.pickLabel, { color: palette.textMuted }]}>
                {label}
              </Text>
              <Text
                style={[
                  styles.pickValue,
                  {
                    color: assigned ? palette.text : palette.textMuted,
                    fontWeight: assigned ? '600' : '400',
                  },
                ]}
              >
                {value}
              </Text>
            </View>
            {locked ? (
              <Text style={[styles.autoTag, { color: palette.textMuted }]}>
                Auto
              </Text>
            ) : (
              <ChevronRight size={18} color={palette.textMuted} strokeWidth={1.8} />
            )}
          </Pressable>
        ))}
      </View>
      <AppInput
        label="Opening Song"
        value={meeting.openingSong}
        onChangeText={(openingSong) =>
          onChangeMeeting({ ...meeting, openingSong })
        }
        keyboardType="number-pad"
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  list: { marginHorizontal: -SPACING.sm },
  pickRow: {
    minHeight: 56,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  pickText: { flex: 1, gap: 2 },
  pickLabel: { fontSize: 12, fontWeight: '500' },
  pickValue: { fontSize: 15 },
  autoTag: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
});
