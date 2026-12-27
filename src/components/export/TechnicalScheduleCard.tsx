import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIGHT_PALETTE, RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import type { TechnicalExportModel } from '../../services/exportService';

/**
 * Editorial light-surface schedule card for preview and PNG capture.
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
      <View style={styles.headerBand}>
        <Text style={styles.congregation}>
          {model.congregationName || 'Congregation Schedule'}
        </Text>
        <Text style={styles.meta}>
          {typeLabel}  •  {formatReadableDate(model.meetingDate)}
        </Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.sectionTitle}>Technical Assignments</Text>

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
  congregation: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: '#FFFFFF',
  },
  meta: {
    fontSize: 13,
    fontWeight: '500',
    color: '#D4D4D4',
    fontVariant: ['tabular-nums'],
  },
  body: {
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: LIGHT_PALETTE.accent,
  },
  rows: { gap: 2 },
  row: {
    paddingVertical: SPACING.sm + 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_PALETTE.divider,
  },
  role: {
    fontSize: 13,
    fontWeight: '500',
    color: LIGHT_PALETTE.textMuted,
    flex: 1,
  },
  assignee: {
    fontSize: 15,
    fontWeight: '700',
    color: LIGHT_PALETTE.text,
    flex: 1,
    textAlign: 'right',
  },
  unassigned: {
    color: LIGHT_PALETTE.textMuted,
    fontWeight: '400',
  },
});
