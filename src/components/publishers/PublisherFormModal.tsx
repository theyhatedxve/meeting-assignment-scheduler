import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { RADII, SPACING } from '../../constants/theme';
import {
  allowedStandingsForGender,
  SISTER_ALLOWED_STANDINGS,
  type Publisher,
  type PublisherDraft,
  type PublisherGender,
  type PublisherScope,
  type PublisherStanding,
} from '../../domain/publishers/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from '../common/AppButton';
import { AppInput } from '../common/AppInput';
import { SegmentedControl } from '../common/SegmentedControl';

interface PublisherFormModalProps {
  readonly visible: boolean;
  readonly scope: PublisherScope;
  readonly editing: Publisher | null;
  readonly onClose: () => void;
  readonly onSubmit: (draft: PublisherDraft, editingId: string | null) => Promise<void>;
}

const GENDER_OPTIONS = [
  { key: 'brother', label: 'Brother' },
  { key: 'sister', label: 'Sister' },
] as const;

export function PublisherFormModal({
  visible,
  scope,
  editing,
  onClose,
  onSubmit,
}: PublisherFormModalProps) {
  const { palette } = useAppTheme();
  const [name, setName] = useState('');
  const [gender, setGender] = useState<PublisherGender>('brother');
  const [standing, setStanding] = useState<PublisherStanding | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [groupNumber, setGroupNumber] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(editing?.displayName ?? '');
    setGender(editing?.gender ?? 'brother');
    setStanding(editing?.standing ?? null);
    setIsActive(editing?.isActive ?? true);
    setGroupNumber(editing?.groupNumber ?? null);
    setError(null);
  }, [visible, editing]);

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      await onSubmit(
        {
          scope,
          displayName: name,
          gender: scope === 'technical' ? 'brother' : gender,
          standing,
          isActive,
          groupNumber,
          notes: editing?.notes,
          capabilities: editing?.capabilities,
        },
        editing?.id ?? null,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save publisher.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: palette.card }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            <Text style={[styles.title, { color: palette.text }]}>
              {editing ? 'Edit Publisher' : 'Add Publisher'}
            </Text>

            <AppInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Juan Dela Cruz"
              autoFocus
              error={error}
            />

            {scope !== 'technical' ? (
              <View style={styles.section}>
                <Text style={[styles.label, { color: palette.text }]}>Gender</Text>
                <SegmentedControl
                  options={GENDER_OPTIONS}
                  value={gender}
                  onChange={(nextGender) => {
                    setGender(nextGender);
                    if (
                      nextGender === 'sister' &&
                      standing !== null &&
                      !SISTER_ALLOWED_STANDINGS.includes(standing)
                    ) {
                      setStanding(null);
                    }
                  }}
                />
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={[styles.label, { color: palette.text }]}>
                Standing (optional)
              </Text>
              <View style={styles.chipRow}>
                <Pressable
                  onPress={() => setStanding(null)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: standing === null ? palette.accentSoft : palette.elevated,
                      borderColor: standing === null ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: palette.text }]}>None</Text>
                </Pressable>
                {allowedStandingsForGender(
                  scope === 'technical' ? 'brother' : gender,
                ).map((item) => {
                  const selected = standing === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setStanding(item.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? palette.accentSoft : palette.elevated,
                          borderColor: selected ? palette.accent : palette.border,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: palette.text }]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: palette.text }]}>Group number (optional)</Text>
              <View style={styles.chipRow} accessibilityRole="radiogroup">
                {[null, 1, 2, 3, 4, 5].map((number) => (
                  <Pressable
                    key={number ?? 'none'}
                    accessibilityRole="radio"
                    accessibilityLabel={number === null ? 'No group' : `Group ${number}`}
                    accessibilityState={{ checked: groupNumber === number }}
                    onPress={() => setGroupNumber(number)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: groupNumber === number ? palette.accentSoft : palette.elevated,
                        borderColor: groupNumber === number ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: palette.text }]}>{number ?? 'None'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {editing ? (
              <View style={[styles.switchRow, { borderColor: palette.divider }]}>
                <View style={styles.switchText}>
                  <Text style={[styles.label, { color: palette.text }]}>Active</Text>
                  <Text style={[styles.helper, { color: palette.textMuted }]}>
                    Inactive publishers keep past history but cannot be newly assigned.
                  </Text>
                </View>
                <Switch value={isActive} onValueChange={setIsActive} />
              </View>
            ) : null}

            <View style={styles.actions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={onClose}
                disabled={saving}
                style={styles.actionBtn}
              />
              <AppButton
                label={editing ? 'Save Changes' : 'Add Publisher'}
                onPress={handleSave}
                loading={saving}
                style={styles.actionBtn}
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
    maxHeight: '88%',
  },
  body: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: '700' },
  section: { gap: SPACING.xs },
  label: { fontSize: 13, fontWeight: '600' },
  helper: { fontSize: 12, lineHeight: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '500' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.md,
  },
  switchText: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  actionBtn: { flex: 1 },
});
