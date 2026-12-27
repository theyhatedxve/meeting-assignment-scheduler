import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIGHT_PALETTE, RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import type { TechnicalExportModel } from '../../services/exportService';

/**
 * Theme-independent light card for both previewing and PNG capture.
 * Contains zero buttons so screenshots and PNG exports stay clean.
 */
export function TechnicalScheduleCard({
  model,
}: {
  readonly model: TechnicalExportModel;
}) {
  const typeLabel =
    model.meetingType === 'midweek' ? 'Midweek Meeting' : 'Weekend Meeting';

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <Text style={styles.congregation}>
          {model.congregationName || 'Congregation Schedule'}
        </Text>
        <Text style={styles.meta}>
          {typeLabel} • {formatReadableDate(model.meetingDate)}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>TECHNICAL ASSIGNMENTS</Text>

      <View style={styles.rows}>
        {model.rows.map((row, index) => (
          <View
            key={row.label}
            style={[
              styles.row,
              index < model.rows.length - 1 && styles.rowBorder,
            ]}
          >
            <Text style={styles.role}>{row.label}</Text>
            <Text
              style={[
                styles.assignee,
                row.assignee === 'Not assigned' && styles.unassigned,
              ]}
            >
              {row.assignee}
            </Text>
          </View>
        ))}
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
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  header: {
    borderBottomWidth: 3,
    borderBottomColor: LIGHT_PALETTE.accent,
    paddingBottom: SPACING.md,
    gap: 4,
  },
  congregation: {
    fontSize: 20,
    fontWeight: '700',
    color: LIGHT_PALETTE.accent,
  },
  meta: {
    fontSize: 13,
    fontWeight: '500',
    color: LIGHT_PALETTE.textMuted,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: LIGHT_PALETTE.textMuted,
  },
  rows: { gap: 2 },
  row: {
    paddingVertical: SPACING.sm + 2,
    gap: 2,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_PALETTE.divider,
  },
  role: {
    fontSize: 13,
    fontWeight: '500',
    color: LIGHT_PALETTE.textMuted,
  },
  assignee: {
    fontSize: 16,
    fontWeight: '600',
    color: LIGHT_PALETTE.text,
  },
  unassigned: {
    color: LIGHT_PALETTE.textMuted,
    fontWeight: '400',
  },
});
