import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SPACING } from '../../constants/theme';
import type { MidweekMeeting } from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';
import { AppInput } from '../common/AppInput';

export type MidweekHeaderPickerField =
  | 'chairman'
  | 'auxCounselor'
  | 'openingPrayer'
  | 'closingPrayer';

interface MidweekHeaderCardProps {
  readonly meeting: MidweekMeeting;
  readonly enableAux: boolean;
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly onChangeMeeting: (next: MidweekMeeting) => void;
  readonly onPickField: (field: MidweekHeaderPickerField) => void;
}

export function MidweekHeaderCard({
  meeting,
  enableAux,
  publisherById,
  onChangeMeeting,
  onPickField,
}: MidweekHeaderCardProps) {
  const { palette } = useAppTheme();

  const nameOf = (id: string | null) =>
    id ? publisherById.get(id)?.displayName ?? 'Unknown' : 'Not assigned';

  const rows: readonly (readonly [MidweekHeaderPickerField, string, string | null])[] = [
    ['chairman', 'Chairman', meeting.chairmanPublisherId],
    ...(enableAux
      ? ([['auxCounselor', 'Auxiliary Counselor', meeting.auxCounselorPublisherId]] as const)
      : []),
    ['openingPrayer', 'Opening Prayer', meeting.openingPrayerPublisherId],
    ['closingPrayer', 'Closing Prayer', meeting.closingPrayerPublisherId],
  ];

  return (
    <AppCard>
      <AppInput
        label="Weekly Bible Reading"
        value={meeting.weeklyBibleReading}
        onChangeText={(weeklyBibleReading) =>
          onChangeMeeting({ ...meeting, weeklyBibleReading })
        }
        placeholder="e.g. Isaiah 14-16"
      />
      <View style={styles.songRow}>
        <View style={styles.songBox}>
          <AppInput
            label="Song 1"
            value={meeting.openingSong}
            onChangeText={(openingSong) =>
              onChangeMeeting({ ...meeting, openingSong })
            }
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.songBox}>
          <AppInput
            label="Song 2"
            value={meeting.middleSong}
            onChangeText={(middleSong) =>
              onChangeMeeting({ ...meeting, middleSong })
            }
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.songBox}>
          <AppInput
            label="Song 3"
            value={meeting.closingSong}
            onChangeText={(closingSong) =>
              onChangeMeeting({ ...meeting, closingSong })
            }
            keyboardType="number-pad"
          />
        </View>
      </View>

      {rows.map(([field, label, pubId]) => (
        <Pressable
          key={field}
          onPress={() => onPickField(field)}
          style={[styles.pickRow, { borderColor: palette.divider }]}
        >
          <Text style={[styles.pickLabel, { color: palette.textMuted }]}>
            {label}
          </Text>
          <Text style={[styles.pickValue, { color: palette.text }]}>
            {nameOf(pubId)}
          </Text>
        </Pressable>
      ))}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  songRow: { flexDirection: 'row', gap: SPACING.sm },
  songBox: { flex: 1 },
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
