import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  formatKhmsDate,
  formatS89PartValue,
} from '../../domain/midweek/exportTemplates';
import type { S89SlipData } from '../../domain/midweek/types';

function CheckBox({ checked }: { readonly checked: boolean }) {
  return (
    <View style={styles.checkbox}>
      {checked ? (
        <View style={styles.checkOverlay} pointerEvents="none">
          <Svg width={24} height={24} viewBox="-4 0 32 32">
            <Path
              d="M19.375 5.063l-9.5 13.625-6.563-4.875-3.313 4.594 11.188 8.531 12.813-18.375z"
              fill="#070750"
            />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Official S-89-E 11/23 Student Assignment Slip card matching KHMS layout for PNG capture.
 */
export function S89SlipCard({
  slip,
}: {
  readonly slip: S89SlipData;
  readonly congregationName?: string;
}) {
  const lowerHall = slip.hallLabel.toLowerCase();
  const isMain = lowerHall.includes('main');
  const isAux1 = !isMain && (lowerHall.includes('1') || lowerHall.includes('aux'));
  const isAux2 = !isMain && lowerHall.includes('2');

  const studentDisplay =
    slip.studentName && slip.studentName !== 'Not assigned'
      ? slip.studentName
      : '';
  const assistantDisplay = slip.assistantName ?? '';
  const dateDisplay = formatKhmsDate(slip.meetingDate);
  const partDisplay = formatS89PartValue(slip.partTitle, slip.studyPoint);

  return (
    <View style={styles.card}>
      <Text style={styles.slipTitle}>
        OUR CHRISTIAN LIFE AND MINISTRY MEETING ASSIGNMENT
      </Text>

      <View style={styles.student}>
        <View style={styles.infoline}>
          <Text style={styles.fieldLabel}>Name:</Text>
          <View style={styles.dottedLine}>
            <Text style={styles.fieldValue} numberOfLines={1}>
              {studentDisplay}
            </Text>
          </View>
        </View>

        <View style={styles.infoline}>
          <Text style={styles.fieldLabel}>Assistant:</Text>
          <View style={styles.dottedLine}>
            <Text style={styles.fieldValue} numberOfLines={1}>
              {assistantDisplay}
            </Text>
          </View>
        </View>

        <View style={styles.infoline}>
          <Text style={styles.fieldLabel}>Date:</Text>
          <View style={styles.dottedLine}>
            <Text style={styles.fieldValue} numberOfLines={1}>
              {dateDisplay}
            </Text>
          </View>
        </View>

        <View style={styles.infoline}>
          <Text style={styles.fieldLabel}>Part no.:</Text>
          <View style={styles.dottedLine}>
            <Text style={styles.fieldValue} numberOfLines={1}>
              {partDisplay}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.classesBlock}>
        <Text style={styles.classesHeader}>To be given in:</Text>
        <View style={styles.classes}>
          <View style={styles.room}>
            <CheckBox checked={isMain} />
            <Text style={styles.roomText}>Main Hall</Text>
          </View>
          <View style={styles.room}>
            <CheckBox checked={isAux1} />
            <Text style={styles.roomText}>Auxiliary classroom 1</Text>
          </View>
          <View style={styles.room}>
            <CheckBox checked={isAux2} />
            <Text style={styles.roomText}>Auxiliary classroom 2</Text>
          </View>
        </View>
      </View>

      <Text style={styles.subnote}>
        <Text style={styles.bold}>Note to student: </Text>
        The source material and study point for your assignment can be found in
        the <Text style={styles.italic}>Life and Ministry Meeting Workbook</Text>
        . Please review the instructions for the part as outlined in{' '}
        <Text style={styles.italic}>
          Instructions for Our Christian Life and Ministry Meeting
        </Text>{' '}
        (S-38).
      </Text>

      <Text style={styles.version}>S-89-E 11/23</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(128, 128, 128, 0.35)',
    padding: 22,
    gap: 18,
  },
  slipTitle: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: '#111111',
    lineHeight: 20,
  },
  student: {
    gap: 10,
  },
  infoline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#111111',
  },
  dottedLine: {
    flex: 1,
    borderBottomWidth: 1.5,
    borderStyle: 'dotted',
    borderBottomColor: 'rgba(0, 0, 0, 0.56)',
    paddingLeft: 6,
    paddingBottom: 1,
    minHeight: 20,
    justifyContent: 'flex-end',
  },
  fieldValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#070777',
  },
  classesBlock: {
    gap: 6,
  },
  classesHeader: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#111111',
  },
  classes: {
    gap: 6,
  },
  room: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 20,
  },
  checkbox: {
    width: 14,
    height: 14,
    borderWidth: 1,
    borderColor: '#000000',
    position: 'relative',
    overflow: 'visible',
  },
  checkOverlay: {
    position: 'absolute',
    top: -8,
    left: -5,
  },
  roomText: {
    fontSize: 13.5,
    color: '#111111',
  },
  subnote: {
    fontSize: 12,
    lineHeight: 17,
    color: '#111111',
    textAlign: 'justify',
  },
  bold: {
    fontWeight: '700',
  },
  italic: {
    fontStyle: 'italic',
  },
  version: {
    fontSize: 11.5,
    color: '#222222',
  },
});
