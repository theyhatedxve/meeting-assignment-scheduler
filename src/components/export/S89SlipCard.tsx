import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIGHT_PALETTE, RADII, SPACING } from '../../constants/theme';
import { formatReadableDate } from '../../domain/common/dates';
import type { S89SlipData } from '../../domain/midweek/types';

/**
 * Light-surface S-89 Student Assignment Slip card for preview & PNG capture.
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
        <Text style={styles.kicker}>OUR CHRISTIAN LIFE AND MINISTRY MEETING</Text>
        <Text style={styles.title}>ASSIGNMENT SLIP (S-89)</Text>
        {congregationName ? (
          <Text style={styles.cong}>{congregationName}</Text>
        ) : null}
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>Name:</Text>
        <Text style={styles.value}>{slip.studentName}</Text>
      </View>

      {slip.assistantName ? (
        <View style={styles.row}>
          <Text style={styles.label}>Assistant:</Text>
          <Text style={styles.value}>{slip.assistantName}</Text>
        </View>
      ) : null}

      <View style={styles.row}>
        <Text style={styles.label}>Date:</Text>
        <Text style={styles.value}>{formatReadableDate(slip.meetingDate)}</Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>Assignment:</Text>
        <Text style={styles.value}>{slip.partTitle}</Text>
      </View>

      {slip.studyPoint ? (
        <View style={styles.row}>
          <Text style={styles.label}>Study Point:</Text>
          <Text style={styles.value}>{slip.studyPoint}</Text>
        </View>
      ) : null}

      <View style={styles.row}>
        <Text style={styles.label}>To be given in:</Text>
        <Text style={styles.value}>{slip.hallLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT_PALETTE.card,
    borderRadius: RADII.card,
    borderWidth: 2,
    borderColor: LIGHT_PALETTE.accent,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_PALETTE.divider,
    paddingBottom: SPACING.sm,
    alignItems: 'center',
    gap: 2,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: LIGHT_PALETTE.textMuted,
    textAlign: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: LIGHT_PALETTE.accent,
  },
  cong: {
    fontSize: 12,
    color: LIGHT_PALETTE.textMuted,
  },
  row: { gap: 2, paddingVertical: 2 },
  label: { fontSize: 12, fontWeight: '600', color: LIGHT_PALETTE.textMuted },
  value: { fontSize: 15, fontWeight: '600', color: LIGHT_PALETTE.text },
});
