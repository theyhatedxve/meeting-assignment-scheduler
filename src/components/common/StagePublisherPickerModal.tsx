import React, { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Check, Search } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import {
  findSameDayConflicts,
  type ConflictSource,
  type DatedAssignmentRef,
} from '../../domain/conflicts/sameDayConflicts';
import {
  publisherStandingLabel,
  type Publisher,
} from '../../domain/publishers/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';

interface StagePublisherPickerModalProps {
  readonly visible: boolean;
  readonly title: string;
  readonly meetingDate: string;
  readonly currentSource: ConflictSource;
  readonly selectedPublisherId: string | null;
  readonly publishers: readonly Publisher[];
  readonly lastAssignedById: ReadonlyMap<string, string>;
  readonly otherDayRefs: readonly DatedAssignmentRef[];
  readonly onSelect: (publisherId: string | null) => void;
  readonly onClose: () => void;
}

export function StagePublisherPickerModal({
  visible,
  title,
  meetingDate,
  currentSource,
  selectedPublisherId,
  publishers,
  lastAssignedById,
  otherDayRefs,
  onSelect,
  onClose,
}: StagePublisherPickerModalProps) {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishers
      .filter((p) => p.isActive)
      .filter((p) => !q || p.displayName.toLowerCase().includes(q))
      .map((pub) => ({
        pub,
        lastDate: lastAssignedById.get(pub.id) ?? null,
        conflicts: findSameDayConflicts(
          pub.displayName,
          meetingDate,
          otherDayRefs,
          currentSource,
        ),
      }))
      .sort((a, b) => {
        if (a.lastDate !== b.lastDate) {
          if (!a.lastDate) return -1;
          if (!b.lastDate) return 1;
          return a.lastDate.localeCompare(b.lastDate);
        }
        return a.pub.displayName.localeCompare(b.pub.displayName);
      });
  }, [currentSource, lastAssignedById, meetingDate, otherDayRefs, publishers, query]);

  const handleChoose = (pub: Publisher, conflicts: readonly { message: string }[]) => {
    if (conflicts.length > 0) {
      const details = conflicts.map((c) => `• ${c.message}`).join('\n');
      Alert.alert(
        'Same-Day Assignment Warning',
        `${pub.displayName} also has another assignment on ${meetingDate}:\n\n${details}\n\nAssign anyway?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Assign Anyway',
            onPress: () => {
              onSelect(pub.id);
              onClose();
            },
          },
        ],
      );
      return;
    }
    onSelect(pub.id);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: palette.card }]}>
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
            <AppInput
              label="Search publisher"
              value={query}
              onChangeText={setQuery}
              placeholder="Type a name..."
              leftIcon={<Search size={17} color={palette.textMuted} strokeWidth={1.9} />}
            />
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
            {items.length === 0 ? (
              <Text style={[styles.empty, { color: palette.textMuted }]}>
                No active publishers in this list. Add or import them in the Publishers tab.
              </Text>
            ) : (
              items.map(({ pub, lastDate, conflicts }) => {
                const selected = pub.id === selectedPublisherId;
                const standing = publisherStandingLabel(pub.standing);
                return (
                  <Pressable
                    key={pub.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => handleChoose(pub, conflicts)}
                    style={({ pressed }) => [
                      styles.row,
                      {
                        backgroundColor: selected
                          ? palette.accentSoft
                          : pressed
                            ? palette.pressed
                            : palette.bg,
                        borderColor: selected ? palette.accent : palette.divider,
                      },
                    ]}
                  >
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, { color: palette.text }]}>
                        {pub.displayName}
                      </Text>
                      {selected ? (
                        <Check size={18} color={palette.accent} strokeWidth={2.5} />
                      ) : null}
                    </View>
                    <Text style={[styles.meta, { color: palette.textMuted }]}>
                      {[
                        pub.gender === 'sister' ? 'Sister' : 'Brother',
                        standing,
                        lastDate ? `Last: ${lastDate}` : 'Not yet assigned',
                      ]
                        .filter(Boolean)
                        .join('  •  ')}
                    </Text>
                    {conflicts.length > 0 ? (
                      <View style={styles.warnRow}>
                        <AlertTriangle
                          size={14}
                          color={palette.warningText}
                          strokeWidth={2}
                        />
                        <Text style={[styles.warnText, { color: palette.warningText }]}>
                          {conflicts[0]?.message}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </ScrollView>

          <View style={[styles.footer, { borderColor: palette.divider }]}>
            <AppButton
              label="Clear"
              variant="secondary"
              onPress={() => {
                onSelect(null);
                onClose();
              }}
              style={styles.footerBtn}
            />
            <AppButton
              label="Cancel"
              variant="ghost"
              onPress={onClose}
              style={styles.footerBtn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: RADII.card + 4,
    borderTopRightRadius: RADII.card + 4,
    maxHeight: '88%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: RADII.pill,
    alignSelf: 'center',
    marginTop: 10,
  },
  header: { padding: SPACING.lg, paddingBottom: SPACING.sm, gap: SPACING.sm },
  title: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: SPACING.sm },
  empty: { fontSize: 14, textAlign: 'center', paddingVertical: SPACING.xl },
  row: {
    borderWidth: 1,
    borderRadius: RADII.control,
    padding: SPACING.md,
    minHeight: 58,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: { fontSize: 15, fontWeight: '600', flex: 1 },
  meta: { fontSize: 12, fontVariant: ['tabular-nums'] },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  warnText: { fontSize: 12, flex: 1, fontWeight: '500' },
  footer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  footerBtn: { flex: 1 },
});
