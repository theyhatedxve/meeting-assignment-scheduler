import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { RADII, SPACING } from '../../constants/theme';
import type { MidweekPart } from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from '../common/AppButton';
import { AppInput } from '../common/AppInput';

interface MidweekPartEditorModalProps {
  readonly visible: boolean;
  readonly part: MidweekPart | null;
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly onPickPublisher: (role: 'primary' | 'assistant') => void;
  readonly onSave: (updated: MidweekPart) => void;
  readonly onClose: () => void;
}

export function MidweekPartEditorModal({
  visible,
  part,
  publisherById,
  onPickPublisher,
  onSave,
  onClose,
}: MidweekPartEditorModalProps) {
  const { palette } = useAppTheme();
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('5');
  const [studyPoint, setStudyPoint] = useState('');
  const [isStudent, setIsStudent] = useState(false);

  useEffect(() => {
    if (!part) return;
    setTitle(part.title);
    setDuration(String(part.durationMinutes));
    setStudyPoint(part.studyPoint ?? '');
    setIsStudent(part.isStudentPart);
  }, [part]);

  if (!part) return null;

  const isBibleReading =
    part.section === 'treasures' &&
    (part.isStudentPart || /bible reading|pagbasa ha biblia/i.test(part.title));
  const supportsStudyPoint = part.section === 'ministry' || isBibleReading;
  const isCbs = /bible study|pag-aram ha biblia/i.test(part.title);

  const primaryLabel = supportsStudyPoint
    ? 'Student'
    : isCbs
      ? 'Conductor'
      : 'Speaker';

  const assistantLabel = isCbs ? 'Paragraph Reader' : 'Assistant (optional)';

  const primaryName = part.primaryPublisherId
    ? publisherById.get(part.primaryPublisherId)?.displayName ?? 'Unknown'
    : 'Not assigned';
  const assistantName = part.assistantPublisherId
    ? publisherById.get(part.assistantPublisherId)?.displayName ?? 'Unknown'
    : 'None';

  const handleSave = () => {
    const mins = Math.max(1, Math.min(60, Number.parseInt(duration, 10) || 5));
    onSave({
      ...part,
      title: title.trim() || 'Untitled Part',
      durationMinutes: mins,
      studyPoint: supportsStudyPoint ? studyPoint.trim() || null : null,
      isStudentPart: supportsStudyPoint ? isStudent : false,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: palette.card }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            <Text style={[styles.title, { color: palette.text }]}>Edit Meeting Part</Text>

            <AppInput label="Part Title" value={title} onChangeText={setTitle} />

            {supportsStudyPoint ? (
              <View style={styles.twoCol}>
                <View style={styles.half}>
                  <AppInput
                    label="Minutes"
                    value={duration}
                    onChangeText={setDuration}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.half}>
                  <AppInput
                    label="Study Point (optional)"
                    value={studyPoint}
                    onChangeText={setStudyPoint}
                    placeholder="e.g. lmd lesson 3"
                  />
                </View>
              </View>
            ) : (
              <AppInput
                label="Minutes"
                value={duration}
                onChangeText={setDuration}
                keyboardType="number-pad"
              />
            )}

            <Pressable
              onPress={() => onPickPublisher('primary')}
              style={[styles.pickerBox, { borderColor: palette.border, backgroundColor: palette.bg }]}
            >
              <Text style={[styles.pickerLabel, { color: palette.textMuted }]}>
                {primaryLabel}
              </Text>
              <Text style={[styles.pickerValue, { color: palette.text }]}>
                {primaryName}
              </Text>
            </Pressable>

            {part.section === 'ministry' || isCbs ? (
              <Pressable
                onPress={() => onPickPublisher('assistant')}
                style={[styles.pickerBox, { borderColor: palette.border, backgroundColor: palette.bg }]}
              >
                <Text style={[styles.pickerLabel, { color: palette.textMuted }]}>
                  {assistantLabel}
                </Text>
                <Text style={[styles.pickerValue, { color: palette.text }]}>
                  {assistantName}
                </Text>
              </Pressable>
            ) : null}

            {supportsStudyPoint ? (
              <View style={[styles.switchRow, { borderColor: palette.divider }]}>
                <View style={styles.switchCopy}>
                  <Text style={[styles.pickerValue, { color: palette.text }]}>
                    Generate S-89 Slip
                  </Text>
                  <Text style={[styles.pickerLabel, { color: palette.textMuted }]}>
                    Include this part in S-89 Student Assignment Slips.
                  </Text>
                </View>
                <Switch value={isStudent} onValueChange={setIsStudent} />
              </View>
            ) : null}

            <View style={styles.actions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={onClose}
                style={styles.btn}
              />
              <AppButton
                label="Done"
                onPress={handleSave}
                style={styles.btn}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: RADII.card,
    borderTopRightRadius: RADII.card,
    maxHeight: '90%',
  },
  body: { padding: SPACING.lg, gap: SPACING.md },
  title: { fontSize: 19, fontWeight: '700' },
  twoCol: { flexDirection: 'row', gap: SPACING.sm },
  half: { flex: 1 },
  pickerBox: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: RADII.control,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    justifyContent: 'center',
    gap: 2,
  },
  pickerLabel: { fontSize: 12 },
  pickerValue: { fontSize: 15, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  switchCopy: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xs },
  btn: { flex: 1 },
});
