import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AlertTriangle, Check, Search } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import {
  publisherStandingLabel,
  type PublisherStanding,
} from '../../domain/publishers/types';
import type { TechnicalCandidate } from '../../domain/technical/assignments';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from '../common/AppButton';
import { AppInput } from '../common/AppInput';

interface TechnicalPickerModalProps {
  readonly visible: boolean;
  readonly slotLabel: string;
  readonly selectedPublisherId: string | null;
  readonly candidates: readonly TechnicalCandidate[];
  readonly onSelect: (publisherId: string | null) => void;
  readonly onClose: () => void;
}

const STANDING_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unbaptized', label: 'Unbaptized' },
  { key: 'baptized', label: 'Baptized' },
  { key: 'elder', label: 'Elder' },
  { key: 'ministerial-servant', label: 'Ministerial' },
] as const satisfies readonly { key: PublisherStanding | 'all'; label: string }[];

export function TechnicalPickerModal({
  visible,
  slotLabel,
  selectedPublisherId,
  candidates,
  onSelect,
  onClose,
}: TechnicalPickerModalProps) {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState('');
  const [standingTab, setStandingTab] = useState<PublisherStanding | 'all'>('all');

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = candidates.filter((candidate) =>
      (standingTab === 'all' || candidate.standing === standingTab) &&
      candidate.displayName.toLowerCase().includes(q),
    );

    return filtered.sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      if (a.recommended !== b.recommended) return a.recommended ? -1 : 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [candidates, query, standingTab]);

  const closePicker = () => {
    setStandingTab('all');
    onClose();
  };

  const handleChoose = (candidate: TechnicalCandidate) => {
    if (!candidate.eligible) return;
    if (candidate.softConflicts.length > 0) {
      const details = candidate.softConflicts.map((c) => `• ${c.message}`).join('\n');
      Alert.alert(
        'Same-Day Assignment Warning',
        `${candidate.displayName} also has a meeting part on this date:\n\n${details}\n\nAssign anyway?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Assign Anyway',
            onPress: () => {
              onSelect(candidate.id);
              closePicker();
            },
          },
        ],
      );
      return;
    }
    onSelect(candidate.id);
    closePicker();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={closePicker}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: palette.card }]}>
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>
              Assign {slotLabel}
            </Text>
            <AppInput
              label="Search publisher"
              value={query}
              onChangeText={setQuery}
              placeholder="Type a name..."
              leftIcon={<Search size={17} color={palette.textMuted} strokeWidth={1.9} />}
            />
            <View accessibilityRole="tablist" style={styles.tabs}>
              {STANDING_TABS.map(({ key, label }) => {
                const selected = standingTab === key;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => setStandingTab(key)}
                    style={[
                      styles.tab,
                      {
                        backgroundColor: selected ? palette.accentSoft : palette.elevated,
                        borderColor: selected ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.tabLabel, { color: selected ? palette.accent : palette.text }]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ScrollView
            key={standingTab}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
          >
            {sorted.length === 0 ? (
              <Text style={[styles.empty, { color: palette.textMuted }]}>
                {candidates.length === 0
                  ? 'No Technical publishers found. Add publishers in the Publishers tab under Technical.'
                  : 'No publishers match this standing or search.'}
              </Text>
            ) : (
              sorted.map((candidate) => {
                const isSelected = candidate.id === selectedPublisherId;
                const standing = publisherStandingLabel(candidate.standing);
                return (
                  <Pressable
                    key={candidate.id}
                    accessibilityRole="button"
                    accessibilityState={{
                      disabled: !candidate.eligible,
                      selected: isSelected,
                    }}
                    disabled={!candidate.eligible}
                    onPress={() => handleChoose(candidate)}
                    style={({ pressed }) => [
                      styles.row,
                      {
                        backgroundColor: isSelected
                          ? palette.accentSoft
                          : pressed
                            ? palette.pressed
                            : palette.bg,
                        borderColor: isSelected ? palette.accent : palette.divider,
                        opacity: candidate.eligible ? 1 : 0.55,
                      },
                    ]}
                  >
                    <View style={styles.rowMain}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.name, { color: palette.text }]}>
                          {candidate.displayName}
                        </Text>
                        {isSelected ? (
                          <Check size={18} color={palette.accent} strokeWidth={2.5} />
                        ) : null}
                      </View>

                      <View style={styles.metaRow}>
                        {standing ? (
                          <Text style={[styles.meta, { color: palette.textMuted }]}>
                            {standing}
                          </Text>
                        ) : null}
                        {candidate.recommended ? (
                          <View
                            style={[
                              styles.pill,
                              { backgroundColor: palette.accentSoft },
                            ]}
                          >
                            <Text style={[styles.pillText, { color: palette.accent }]}>
                              Recommended
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {candidate.reason ? (
                        <Text style={[styles.reason, { color: palette.error }]}>
                          {candidate.reason}
                          {candidate.nextEligibleDate
                            ? ` Next eligible: ${candidate.nextEligibleDate}.`
                            : ''}
                        </Text>
                      ) : null}

                      {candidate.eligible && candidate.softConflicts.length > 0 ? (
                        <View style={styles.softRow}>
                          <AlertTriangle
                            size={14}
                            color={palette.warningText}
                            strokeWidth={2}
                          />
                          <Text style={[styles.softText, { color: palette.warningText }]}>
                            {candidate.softConflicts[0]?.message}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>

          <View style={[styles.footer, { borderColor: palette.divider }]}>
            <AppButton
              label="Clear Slot"
              variant="secondary"
              onPress={() => {
                onSelect(null);
                closePicker();
              }}
              style={styles.footerBtn}
            />
            <AppButton
              label="Cancel"
              variant="ghost"
              onPress={closePicker}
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
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  tab: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
  },
  tabLabel: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: SPACING.sm },
  empty: { fontSize: 14, textAlign: 'center', paddingVertical: SPACING.xl },
  row: {
    borderWidth: 1,
    borderRadius: RADII.control,
    padding: SPACING.md,
    minHeight: 58,
  },
  rowMain: { gap: 4 },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  name: { fontSize: 15, fontWeight: '600', flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flexWrap: 'wrap' },
  meta: { fontSize: 12 },
  pill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  pillText: { fontSize: 11, fontWeight: '700' },
  reason: { fontSize: 12, lineHeight: 16 },
  softRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  softText: { fontSize: 12, flex: 1, fontWeight: '500' },
  footer: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  footerBtn: { flex: 1 },
});
