import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  readonly parts: readonly MidweekPart[];
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly onPressPart: (part: MidweekPart) => void;
  readonly onAddPart: (section: MidweekSection) => void;
}

export function MidweekSectionCard({
  section,
  parts,
  publisherById,
  onPressPart,
  onAddPart,
}: MidweekSectionCardProps) {
  const { palette } = useAppTheme();

  return (
    <AppCard>
      <Text style={[styles.heading, { color: palette.accent }]}>
        {MIDWEEK_SECTION_LABELS[section]}
      </Text>

      {parts.length === 0 ? (
        <Text style={[styles.empty, { color: palette.textMuted }]}>
          No parts in this section yet.
        </Text>
      ) : (
        <View style={styles.list}>
          {parts.map((part, idx) => {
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
                style={[
                  styles.row,
                  idx < parts.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: palette.divider,
                  },
                ]}
              >
                <View style={styles.main}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.partTitle, { color: palette.text }]}>
                      {part.title} ({part.durationMinutes} min)
                    </Text>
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
                        color: part.primaryPublisherId
                          ? palette.text
                          : palette.textMuted,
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
                <Text style={[styles.editText, { color: palette.accent }]}>
                  Edit
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <AppButton
        label={`+ Add Part`}
        variant="secondary"
        onPress={() => onAddPart(section)}
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  empty: { fontSize: 13 },
  list: { gap: 2 },
  row: {
    minHeight: 56,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  main: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexWrap: 'wrap' },
  partTitle: { fontSize: 14, fontWeight: '600' },
  assignee: { fontSize: 14, fontWeight: '500' },
  meta: { fontSize: 12 },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
  editText: { fontSize: 13, fontWeight: '600' },
});
