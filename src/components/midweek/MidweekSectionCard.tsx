import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Plus } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import {
  MIDWEEK_SECTION_LABELS,
  type MidweekPart,
  type MidweekSection,
} from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from '../common/AppButton';
import { AppCard } from '../common/AppCard';

interface MidweekSectionCardProps {
  readonly section: MidweekSection;
  readonly sectionLabel?: string;
  readonly parts: readonly MidweekPart[];
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly onPressPart: (part: MidweekPart) => void;
  readonly onAddPart: (section: MidweekSection) => void;
}

export function MidweekSectionCard({
  section,
  sectionLabel,
  parts,
  publisherById,
  onPressPart,
  onAddPart,
}: MidweekSectionCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <View style={styles.sectionHead}>
        <Text style={[styles.heading, { color: palette.accent }]}>
          {sectionLabel ?? MIDWEEK_SECTION_LABELS[section]}
        </Text>
        <Text style={[styles.count, { color: palette.textMuted }]}>
          {parts.length}
        </Text>
      </View>

      {parts.length === 0 ? (
        <Text style={[styles.empty, { color: palette.textMuted }]}>
          No parts added yet.
        </Text>
      ) : (
        <View style={styles.list}>
          {parts.map((part, idx) => {
            const assigned = part.primaryPublisherId !== null;
            const primary = part.primaryPublisherId
              ? publisherById.get(part.primaryPublisherId)?.displayName ?? 'Unknown'
              : 'Not assigned';
            const assistant = part.assistantPublisherId
              ? publisherById.get(part.assistantPublisherId)?.displayName ?? null
              : null;

            return (
              <Pressable
                key={part.id}
                accessibilityRole="button"
                onPress={() => onPressPart(part)}
                style={({ pressed }) => [
                  styles.row,
                  idx < parts.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: palette.divider,
                  },
                  pressed && { backgroundColor: palette.pressed },
                ]}
              >
                <View style={styles.main}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.partTitle, { color: palette.text }]}>
                      {part.title}
                    </Text>
                    <View
                      style={[
                        styles.timePill,
                        { backgroundColor: palette.elevated },
                      ]}
                    >
                      <Text style={[styles.timeText, { color: palette.textMuted }]}>
                        {part.durationMinutes}m
                      </Text>
                    </View>
                    {part.isStudentPart ? (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: palette.accentSoft },
                        ]}
                      >
                        <Text style={[styles.badgeText, { color: palette.accent }]}>
                          S-89
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.assignee,
                      {
                        color: assigned ? palette.text : palette.textMuted,
                        fontWeight: assigned ? '600' : '400',
                      },
                    ]}
                  >
                    {primary}
                    {assistant ? ` / ${assistant}` : ''}
                  </Text>

                  {part.studyPoint ? (
                    <Text style={[styles.meta, { color: palette.textMuted }]}>
                      Study: {part.studyPoint}
                    </Text>
                  ) : null}
                </View>

                <ChevronRight size={18} color={palette.textMuted} strokeWidth={1.8} />
              </Pressable>
            );
          })}
        </View>
      )}

      <AppButton
        label="Add Part"
        variant="secondary"
        icon={<Plus size={16} color={palette.text} strokeWidth={2} />}
        onPress={() => onAddPart(section)}
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: { fontSize: 15, fontWeight: '700', letterSpacing: -0.1 },
  count: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  empty: { fontSize: 13 },
  list: { marginHorizontal: -SPACING.sm },
  row: {
    minHeight: 60,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  main: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  partTitle: { fontSize: 14, fontWeight: '600' },
  timePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  timeText: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  assignee: { fontSize: 14 },
  meta: { fontSize: 12 },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
});
