import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIGHT_PALETTE, RADII, SPACING } from '../../constants/theme';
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
  const speakerLabel = meeting.visitingSpeakerName
    ? `${meeting.visitingSpeakerName}${meeting.visitingCongregation ? ` (${meeting.visitingCongregation})` : ''}`
    : who(meeting.speakerPublisherId, nameById);

  const rows: readonly [string, string][] = [
    ['Chairman', who(meeting.chairmanPublisherId, nameById)],
    ['Opening Song & Prayer', `${meeting.openingSong || '—'} • ${who(meeting.openingPrayerPublisherId, nameById)}`],
    ['Public Talk Theme', meeting.publicTalkTheme || '—'],
    ['Outline #', meeting.publicTalkOutlineNo || '—'],
    ['Public Talk Speaker', speakerLabel],
    ['Middle Song', meeting.middleSong || '—'],
    ['Watchtower Conductor', who(meeting.wtConductorPublisherId, nameById)],
    ['Watchtower Reader', who(meeting.wtReaderPublisherId, nameById)],
    ['Closing Song & Prayer', `${meeting.closingSong || '—'} • ${who(meeting.closingPrayerPublisherId, nameById)}`],
  ];

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <Text style={styles.congregation}>
          {model.congregationName || 'Congregation Schedule'}
        </Text>
        <Text style={styles.meta}>
          Weekend Meeting • {formatReadableDate(meeting.meetingDate)}
        </Text>
      </View>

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
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: LIGHT_PALETTE.card,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: LIGHT_PALETTE.divider,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  header: {
    borderBottomWidth: 3,
    borderBottomColor: LIGHT_PALETTE.accent,
    paddingBottom: SPACING.md,
    gap: 4,
  },
  congregation: { fontSize: 20, fontWeight: '700', color: LIGHT_PALETTE.accent },
  meta: { fontSize: 13, fontWeight: '500', color: LIGHT_PALETTE.textMuted },
  specialBanner: {
    fontSize: 15,
    fontWeight: '600',
    color: LIGHT_PALETTE.text,
    paddingVertical: SPACING.md,
  },
  rows: { gap: 2 },
  row: { paddingVertical: SPACING.sm, gap: 2 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: LIGHT_PALETTE.divider },
  role: { fontSize: 12, fontWeight: '500', color: LIGHT_PALETTE.textMuted },
  assignee: { fontSize: 15, fontWeight: '600', color: LIGHT_PALETTE.text },
});
