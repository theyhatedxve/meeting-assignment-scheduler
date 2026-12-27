import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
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
    id ? publisherById.get(id)?.displayName ?? 'Unknown' : 'Tap to assign';

  const rows: readonly (readonly [MidweekHeaderPickerField, string, string | null])[] = [
    ['chairman', 'Chairman', meeting.chairmanPublisherId],
    ...(enableAux
      ? ([['auxCounselor', 'Auxiliary Counselor', meeting.auxCounselorPublisherId]] as const)
      : []),
    ['openingPrayer', 'Opening Prayer (Chairman)', meeting.chairmanPublisherId],
    ['closingPrayer', 'Closing Prayer', meeting.closingPrayerPublisherId],
  ];

  return (
    <View style={styles.stack}>
      <AppCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Opening & Closing Roles
        </Text>
        <View style={styles.list}>
          {rows.map(([field, label, pubId], idx) => {
            const assigned = pubId !== null;
            const isLockedToChairman = field === 'openingPrayer';
            return (
              <Pressable
                key={field}
                disabled={isLockedToChairman}
                onPress={() => onPickField(field)}
                style={({ pressed }) => [
                  styles.pickRow,
                  idx < rows.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: palette.divider,
                  },
                  !isLockedToChairman && pressed && { backgroundColor: palette.pressed },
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
                    {isLockedToChairman
                      ? assigned
                        ? nameOf(pubId)
                        : 'Same as Chairman'
                      : nameOf(pubId)}
                  </Text>
                </View>
                {isLockedToChairman ? (
                  <Text style={[styles.autoTag, { color: palette.textMuted }]}>
                    Auto
                  </Text>
                ) : (
                  <ChevronRight size={18} color={palette.textMuted} strokeWidth={1.8} />
                )}
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <AppCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Program Details
        </Text>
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
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: SPACING.md },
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
  songRow: { flexDirection: 'row', gap: SPACING.sm },
  songBox: { flex: 1 },
});
