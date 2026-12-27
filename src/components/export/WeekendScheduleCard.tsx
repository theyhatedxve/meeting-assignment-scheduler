import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIGHT_PALETTE, RADII, SPACING } from '../../constants/theme';
import { parseCoVisitDetails } from '../../domain/common/coVisit';
import { formatReadableDate } from '../../domain/common/dates';
import type { WeekendMeeting } from '../../domain/weekend/types';

export interface WeekendExportModel {
  readonly congregationName: string;
  readonly meeting: WeekendMeeting;
  readonly nameById: ReadonlyMap<string, string>;
}

function who(id: string | null, map: ReadonlyMap<string, string>): string {
  if (!id) return 'Not assigned';
  return map.get(id) ?? 'Unknown';
}

export function WeekendScheduleCard({ model }: { readonly model: WeekendExportModel }) {
  const { meeting, nameById } = model;
  const isCoVisit = meeting.specialEvent === 'co-visit';
  const coDetails = isCoVisit ? parseCoVisitDetails(meeting.notes) : null;
  const coSpeakerName =
    coDetails?.circuitOverseerName ||
    meeting.visitingSpeakerName ||
    'Circuit Overseer';

  const speakerLabel = meeting.visitingSpeakerName
    ? `${meeting.visitingSpeakerName}${meeting.visitingCongregation ? ` (${meeting.visitingCongregation})` : ''}`
    : who(meeting.speakerPublisherId, nameById);

  const rows: readonly (readonly [string, string])[] = [
    ['Chairman', who(meeting.chairmanPublisherId, nameById)],
    ['Opening', `Song ${meeting.openingSong || '—'}  •  ${who(meeting.chairmanPublisherId, nameById)}`],
    ['Public Talk', meeting.publicTalkTheme || '—'],
    ['Outline #', meeting.publicTalkOutlineNo || '—'],
    ['Speaker', speakerLabel],
    ['Middle Song', meeting.middleSong || '—'],
    [
      isCoVisit ? 'WT Conductor (30m)' : 'WT Conductor',
      who(meeting.wtConductorPublisherId, nameById),
    ],
    ...(isCoVisit
      ? ([
          [
            'Service Talk (30m)',
            coDetails?.serviceTalkTheme
              ? `${coDetails.serviceTalkTheme} — ${coSpeakerName}`
              : coSpeakerName,
          ],
        ] as const)
      : ([['WT Reader', who(meeting.wtReaderPublisherId, nameById)]] as const)),
    ['Closing', `Song ${meeting.closingSong || '—'}  •  ${who(meeting.closingPrayerPublisherId, nameById)}`],
  ];

  return (
    <View style={styles.sheet}>
      <View style={styles.headerBand}>
        <Text style={styles.congregation}>
          {model.congregationName || 'Congregation Schedule'}
        </Text>
        <Text style={styles.meta}>
          Weekend Meeting  •  {formatReadableDate(meeting.meetingDate)}
          {isCoVisit ? '  •  Circuit Overseer Visit' : ''}
        </Text>
      </View>

      <View style={styles.body}>
        {meeting.specialEvent === 'assembly' || meeting.specialEvent === 'memorial' ? (
          <Text style={styles.specialBanner}>
            {meeting.specialEvent === 'assembly'
              ? 'Special Event: Assembly / Convention — No Regular Weekend Meeting'
              : 'Special Event: Memorial Observance'}
          </Text>
        ) : (
          <View style={styles.rows}>
            {rows.map(([label, value], idx) => (
              <View
                key={label}
                style={[styles.row, idx < rows.length - 1 && styles.rowBorder]}
              >
                <Text style={styles.role}>{label}</Text>
                <Text style={styles.assignee}>{value}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: LIGHT_PALETTE.card,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: LIGHT_PALETTE.divider,
    overflow: 'hidden',
  },
  headerBand: {
    backgroundColor: LIGHT_PALETTE.accent,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    gap: 4,
  },
  congregation: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: '#FFFFFF' },
  meta: { fontSize: 13, fontWeight: '500', color: '#D4D4D4', fontVariant: ['tabular-nums'] },
  body: { padding: SPACING.xl },
  specialBanner: {
    fontSize: 15,
    fontWeight: '600',
    color: LIGHT_PALETTE.text,
    paddingVertical: SPACING.sm,
  },
  rows: { gap: 2 },
  row: {
    paddingVertical: SPACING.sm + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: LIGHT_PALETTE.divider },
  role: { fontSize: 12, fontWeight: '500', color: LIGHT_PALETTE.textMuted, width: '36%' },
  assignee: { fontSize: 14, fontWeight: '700', color: LIGHT_PALETTE.text, flex: 1, textAlign: 'right' },
});
