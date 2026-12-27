import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SPACING } from '../../constants/theme';
import type { WeekendMeeting } from '../../domain/weekend/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';
import { AppInput } from '../common/AppInput';
import { SegmentedControl } from '../common/SegmentedControl';

const SPEAKER_MODE_OPTIONS = [
  { key: 'local', label: 'Local Brother' },
  { key: 'visiting', label: 'Visiting Speaker' },
] as const;

interface WeekendPublicTalkCardProps {
  readonly meeting: WeekendMeeting;
  readonly speakerMode: 'local' | 'visiting';
  readonly localSpeakerName: string;
  readonly onChangeSpeakerMode: (next: 'local' | 'visiting') => void;
  readonly onChangeMeeting: (next: WeekendMeeting) => void;
  readonly onPickLocalSpeaker: () => void;
}

export function WeekendPublicTalkCard({
  meeting,
  speakerMode,
  localSpeakerName,
  onChangeSpeakerMode,
  onChangeMeeting,
  onPickLocalSpeaker,
}: WeekendPublicTalkCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <Text style={[styles.heading, { color: palette.accent }]}>
        Public Talk
      </Text>
      <AppInput
        label="Talk Theme"
        value={meeting.publicTalkTheme}
        onChangeText={(publicTalkTheme) =>
          onChangeMeeting({ ...meeting, publicTalkTheme })
        }
        placeholder="Enter public talk theme"
      />
      <AppInput
        label="Outline Number"
        value={meeting.publicTalkOutlineNo}
        onChangeText={(publicTalkOutlineNo) =>
          onChangeMeeting({ ...meeting, publicTalkOutlineNo })
        }
        keyboardType="number-pad"
        placeholder="e.g. 125"
      />
      <SegmentedControl
        options={SPEAKER_MODE_OPTIONS}
        value={speakerMode}
        onChange={onChangeSpeakerMode}
      />

      {speakerMode === 'local' ? (
        <Pressable
          onPress={onPickLocalSpeaker}
          style={[styles.pickRow, { borderColor: palette.divider }]}
        >
          <Text style={[styles.pickLabel, { color: palette.textMuted }]}>
            Local Speaker
          </Text>
          <Text style={[styles.pickValue, { color: palette.text }]}>
            {localSpeakerName}
          </Text>
        </Pressable>
      ) : (
        <>
          <AppInput
            label="Visiting Speaker Name"
            value={meeting.visitingSpeakerName ?? ''}
            onChangeText={(visitingSpeakerName) =>
              onChangeMeeting({
                ...meeting,
                visitingSpeakerName,
                speakerPublisherId: null,
              })
            }
          />
          <AppInput
            label="Visiting Congregation"
            value={meeting.visitingCongregation ?? ''}
            onChangeText={(visitingCongregation) =>
              onChangeMeeting({ ...meeting, visitingCongregation })
            }
          />
        </>
      )}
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
