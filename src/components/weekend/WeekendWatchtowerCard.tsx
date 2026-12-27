import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SPACING } from '../../constants/theme';
import type { WeekendMeeting } from '../../domain/weekend/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';
import { AppInput } from '../common/AppInput';

interface WeekendWatchtowerCardProps {
  readonly meeting: WeekendMeeting;
  readonly conductorName: string;
  readonly readerName: string;
  readonly closingPrayerName: string;
  readonly onChangeMeeting: (next: WeekendMeeting) => void;
  readonly onPickConductor: () => void;
  readonly onPickReader: () => void;
  readonly onPickClosingPrayer: () => void;
}

export function WeekendWatchtowerCard({
  meeting,
  conductorName,
  readerName,
  closingPrayerName,
  onChangeMeeting,
  onPickConductor,
  onPickReader,
  onPickClosingPrayer,
}: WeekendWatchtowerCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <Text style={[styles.heading, { color: palette.accent }]}>
        Watchtower Study & Closing
      </Text>
      <AppInput
        label="Watchtower Study Title"
        value={meeting.wtStudyTitle}
        onChangeText={(wtStudyTitle) =>
          onChangeMeeting({ ...meeting, wtStudyTitle })
        }
        placeholder="Extracted from WOL or enter manually"
      />
      <AppInput
        label="Middle Song"
        value={meeting.middleSong}
        onChangeText={(middleSong) =>
          onChangeMeeting({ ...meeting, middleSong })
        }
        keyboardType="number-pad"
      />
      <Pressable
        onPress={onPickConductor}
        style={[styles.pickRow, { borderColor: palette.divider }]}
      >
        <Text style={[styles.pickLabel, { color: palette.textMuted }]}>
          Watchtower Conductor
        </Text>
        <Text style={[styles.pickValue, { color: palette.text }]}>
          {conductorName}
        </Text>
      </Pressable>
      <Pressable
        onPress={onPickReader}
        style={[styles.pickRow, { borderColor: palette.divider }]}
      >
        <Text style={[styles.pickLabel, { color: palette.textMuted }]}>
          Watchtower Reader
        </Text>
        <Text style={[styles.pickValue, { color: palette.text }]}>
          {readerName}
        </Text>
      </Pressable>
      <AppInput
        label="Closing Song"
        value={meeting.closingSong}
        onChangeText={(closingSong) =>
          onChangeMeeting({ ...meeting, closingSong })
        }
        keyboardType="number-pad"
      />
      <Pressable
        onPress={onPickClosingPrayer}
        style={[styles.pickRow, { borderColor: palette.divider }]}
      >
        <Text style={[styles.pickLabel, { color: palette.textMuted }]}>
          Closing Prayer
        </Text>
        <Text style={[styles.pickValue, { color: palette.text }]}>
          {closingPrayerName}
        </Text>
      </Pressable>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 15, fontWeight: '700' },
  pickRow: {
    minHeight: 50,
    borderBottomWidth: 1,
    paddingVertical: SPACING.xs,
    justifyContent: 'center',
    gap: 2,
  },
  pickLabel: { fontSize: 12 },
  pickValue: { fontSize: 15, fontWeight: '600' },
});
