import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus, Upload } from 'lucide-react-native';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import {
  PUBLISHER_SCOPES,
  type PublisherScope,
} from '../../domain/publishers/types';
import { useAppTheme } from '../../state/ThemeContext';

interface PublisherHeroCardProps {
  readonly scope: PublisherScope;
  readonly activeCount: number;
  readonly inactiveCount: number;
  readonly onChangeScope: (next: PublisherScope) => void;
  readonly onAdd: () => void;
  readonly onImport: () => void;
}

export function PublisherHeroCard({
  scope,
  activeCount,
  inactiveCount,
  onChangeScope,
  onAdd,
  onImport,
}: PublisherHeroCardProps) {
  const { palette } = useAppTheme();

  const heroBg = palette.accent;
  const heroFg = palette.onAccent;
  const heroMuted = palette.isDark ? '#555555' : '#A8A8A8';
  const heroSurface = palette.isDark
    ? 'rgba(0,0,0,0.08)'
    : 'rgba(255,255,255,0.12)';

  return (
    <View
      style={[
        styles.hero,
        !palette.isDark && CARD_SHADOW,
        { backgroundColor: heroBg },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[styles.scopeTrack, { backgroundColor: heroSurface }]}
      >
        {PUBLISHER_SCOPES.map((opt) => {
          const active = opt.key === scope;
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onChangeScope(opt.key)}
              style={({ pressed }) => [
                styles.scopePill,
                active && { backgroundColor: heroFg },
                !active && pressed && { opacity: 0.75 },
              ]}
            >
              <Text
                style={[
                  styles.scopeText,
                  { color: active ? heroBg : heroFg },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.metricRow}>
        <View style={styles.metricMain}>
          <Text style={[styles.metricCount, { color: heroFg }]}>
            {activeCount}
          </Text>
          <Text style={[styles.metricLabel, { color: heroMuted }]}>
            Active publishers
          </Text>
        </View>

        {inactiveCount > 0 ? (
          <View style={[styles.inactiveBadge, { backgroundColor: heroSurface }]}>
            <Text style={[styles.inactiveBadgeText, { color: heroFg }]}>
              {inactiveCount} inactive
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add publisher"
          onPress={onAdd}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: heroFg, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Plus size={16} color={heroBg} strokeWidth={2.4} />
          <Text style={[styles.actionText, { color: heroBg }]}>Add</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Import publishers"
          onPress={onImport}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: heroSurface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Upload size={15} color={heroFg} strokeWidth={2} />
          <Text style={[styles.actionText, { color: heroFg }]}>Import</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: RADII.card + 2,
    padding: SPACING.lg,
    gap: SPACING.md + 2,
  },
  scopeTrack: {
    flexDirection: 'row',
    borderRadius: RADII.pill,
    padding: 3,
    gap: 2,
  },
  scopePill: {
    flex: 1,
    minHeight: 34,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
  },
  scopeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingHorizontal: 2,
  },
  metricMain: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
  },
  metricCount: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
    lineHeight: 38,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  inactiveBadge: {
    paddingHorizontal: SPACING.md - 2,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  inactiveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
});
