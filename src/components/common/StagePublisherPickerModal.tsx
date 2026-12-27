import React, { useEffect, useMemo, useState } from 'react';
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
  type PublisherGender,
} from '../../domain/publishers/types';
import {
  computeCycleSuggestedIds,
  formatShortDate,
} from '../../domain/roles/cycleSuggestions';
import {
  checkStageRoleEligibility,
  type StageRoleKey,
} from '../../domain/roles/roleEligibility';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { SegmentedControl } from './SegmentedControl';

const GENDER_TABS = [
  { key: 'brother', label: 'Brother' },
  { key: 'sister', label: 'Sister' },
] as const;

interface StagePublisherPickerModalProps {
  readonly visible: boolean;
  readonly title: string;
  readonly meetingDate: string;
  readonly currentSource: ConflictSource;
  readonly roleKey: StageRoleKey;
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
  roleKey,
  selectedPublisherId,
  publishers,
  lastAssignedById,
  otherDayRefs,
  onSelect,
  onClose,
}: StagePublisherPickerModalProps) {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState('');
  const [genderTab, setGenderTab] = useState<PublisherGender>('brother');
  const isMinistry = roleKey === 'midweek-ministry';

  useEffect(() => {
    if (!visible || !isMinistry) return;
    const current = publishers.find((p) => p.id === selectedPublisherId);
    setGenderTab(current?.gender === 'sister' ? 'sister' : 'brother');
  }, [isMinistry, publishers, selectedPublisherId, visible]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const mapped = publishers
      .filter((p) => p.isActive && (!isMinistry || p.gender === genderTab))
      .filter((p) => !q || p.displayName.toLowerCase().includes(q))
      .map((pub) => {
        const roleCheck = checkStageRoleEligibility(pub, roleKey);
        const lastDate = lastAssignedById.get(pub.id) ?? null;
        const conflicts = findSameDayConflicts(pub.displayName, meetingDate, otherDayRefs, currentSource);
        return { pub, roleCheck, lastDate, conflicts };
      });
    const suggestedIds = computeCycleSuggestedIds(
      mapped.map((m) => ({
        id: m.pub.id,
        displayName: m.pub.displayName,
        eligible: m.roleCheck.eligible,
        preferred: m.roleCheck.preferred,
        lastDate: m.lastDate,
        hasSameDayConflict: m.conflicts.length > 0,
      })),
      meetingDate,
    );
    return mapped
      .map((m) => ({ ...m, suggested: suggestedIds.has(m.pub.id) }))
      .sort((a, b) => {
        if (a.roleCheck.eligible !== b.roleCheck.eligible) return a.roleCheck.eligible ? -1 : 1;
        if (a.suggested !== b.suggested) return a.suggested ? -1 : 1;
        if (a.roleCheck.preferred !== b.roleCheck.preferred) return a.roleCheck.preferred ? -1 : 1;
        if (a.lastDate !== b.lastDate) {
          if (!a.lastDate) return -1;
          if (!b.lastDate) return 1;
          return a.lastDate.localeCompare(b.lastDate);
        }
        return a.pub.displayName.localeCompare(b.pub.displayName);
      });
  }, [currentSource, genderTab, isMinistry, lastAssignedById, meetingDate, otherDayRefs, publishers, query, roleKey]);

  const handleChoose = (
    pub: Publisher,
    eligible: boolean,
    conflicts: readonly { message: string }[],
  ) => {
    if (!eligible) return;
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
            {isMinistry ? (
              <SegmentedControl
                options={GENDER_TABS}
                value={genderTab}
                onChange={setGenderTab}
              />
            ) : null}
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
              items.map(({ pub, roleCheck, lastDate, conflicts, suggested }) => {
                const selected = pub.id === selectedPublisherId;
                const standing = publisherStandingLabel(pub.standing);
                return (
                  <Pressable
                    key={pub.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected, disabled: !roleCheck.eligible }}
                    disabled={!roleCheck.eligible}
                    onPress={() => handleChoose(pub, roleCheck.eligible, conflicts)}
                    style={({ pressed }) => [
                      styles.row,
                      {
                        backgroundColor: selected
                          ? palette.accentSoft
                          : pressed
                            ? palette.pressed
                            : palette.bg,
                        borderColor: selected ? palette.accent : palette.divider,
                        opacity: roleCheck.eligible ? 1 : 0.5,
                      },
                    ]}
                  >
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, { color: palette.text }]}>
                        {pub.displayName}
                      </Text>
                      {suggested ? (
                        <View style={[styles.pill, { backgroundColor: palette.accent }]}>
                          <Text style={[styles.pillText, { color: palette.onAccent }]}>
                            Suggested
                          </Text>
                        </View>
                      ) : roleCheck.preferred && roleCheck.eligible ? (
                        <View style={[styles.pill, { backgroundColor: palette.accentSoft }]}>
                          <Text style={[styles.pillText, { color: palette.accent }]}>
                            Preferred
                          </Text>
                        </View>
                      ) : null}
                      {selected ? (
                        <Check size={18} color={palette.accent} strokeWidth={2.5} />
                      ) : null}
                    </View>
                    <Text style={[styles.meta, { color: palette.textMuted }]}>
                      {[
                        pub.gender === 'sister' ? 'Sister' : 'Brother',
                        standing ?? 'No standing set',
                        lastDate
                          ? `Last assigned: ${formatShortDate(lastDate)}`
                          : 'Not yet assigned • Next in cycle',
                      ].join('  •  ')}
                    </Text>
                    {roleCheck.reason ? (
                      <Text style={[styles.reason, { color: palette.error }]}>
                        {roleCheck.reason}
                      </Text>
                    ) : null}
                    {roleCheck.eligible && conflicts.length > 0 ? (
                      <View style={styles.warnRow}>
                        <AlertTriangle size={14} color={palette.warningText} strokeWidth={2} />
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
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: RADII.card + 4, borderTopRightRadius: RADII.card + 4, maxHeight: '88%' },
  handle: { width: 40, height: 4, borderRadius: RADII.pill, alignSelf: 'center', marginTop: 10 },
  header: { padding: SPACING.lg, paddingBottom: SPACING.sm, gap: SPACING.sm },
  title: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: SPACING.sm },
  empty: { fontSize: 14, textAlign: 'center', paddingVertical: SPACING.xl },
  row: { borderWidth: 1, borderRadius: RADII.control, padding: SPACING.md, minHeight: 58, gap: 4 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: SPACING.sm },
  name: { fontSize: 15, fontWeight: '600', flex: 1 },
  pill: { paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADII.pill },
  pillText: { fontSize: 11, fontWeight: '700' },
  meta: { fontSize: 12, fontVariant: ['tabular-nums'] },
  reason: { fontSize: 12, lineHeight: 16 },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  warnText: { fontSize: 12, flex: 1, fontWeight: '500' },
  footer: { flexDirection: 'row', padding: SPACING.lg, borderTopWidth: 1, gap: SPACING.sm },
  footerBtn: { flex: 1 },
});
