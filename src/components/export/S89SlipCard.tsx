import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIGHT_PALETTE, RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import type { S89SlipData } from '../../domain/midweek/types';

/**
 * Editorial light-surface S-89 Student Assignment Slip card for PNG capture.
 */
export function S89SlipCard({
  slip,
  congregationName,
}: {
  readonly slip: S89SlipData;
  readonly congregationName: string;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Assignment Slip (S-89)</Text>
        <Text style={styles.sub}>
          {congregationName || 'Our Christian Life and Ministry Meeting'}
        </Text>
      </View>

      <View style={styles.body}>
        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.label}>Student</Text>
          <Text style={styles.valueStrong}>{slip.studentName}</Text>
        </View>

        {slip.assistantName ? (
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.label}>Assistant</Text>
            <Text style={styles.value}>{slip.assistantName}</Text>
          </View>
        ) : null}

        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.label}>Date</Text>
          <Text style={styles.value}>{formatReadableDate(slip.meetingDate)}</Text>
        </View>

        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.label}>Part</Text>
          <Text style={styles.value}>{slip.partTitle}</Text>
        </View>

        {slip.studyPoint ? (
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.label}>Study Point</Text>
            <Text style={styles.value}>{slip.studyPoint}</Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.label}>Hall</Text>
          <Text style={styles.value}>{slip.hallLabel}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT_PALETTE.card,
    borderRadius: RADII.card,
    borderWidth: 1.5,
    borderColor: LIGHT_PALETTE.accent,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: LIGHT_PALETTE.accentSoft,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_PALETTE.divider,
    gap: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    color: LIGHT_PALETTE.accent,
  },
  sub: {
    fontSize: 12,
    fontWeight: '500',
    color: LIGHT_PALETTE.textMuted,
  },
  body: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  row: {
    paddingVertical: SPACING.sm + 2,
    gap: 2,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_PALETTE.divider,
  },
  label: { fontSize: 11, fontWeight: '600', color: LIGHT_PALETTE.textMuted, textTransform: 'uppercase', letterSpacing: 0.4 },
  valueStrong: { fontSize: 17, fontWeight: '800', color: LIGHT_PALETTE.text },
  value: { fontSize: 15, fontWeight: '600', color: LIGHT_PALETTE.text },
});
