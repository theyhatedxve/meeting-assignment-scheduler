import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Search, X } from 'lucide-react-native';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { PublisherFormModal } from '../../components/publishers/PublisherFormModal';
import { PublisherHeroCard } from '../../components/publishers/PublisherHeroCard';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import {
  createPublisher,
  listPublishersByScope,
  updatePublisher,
} from '../../data/repositories/publisherRepo';
import {
  publisherStandingLabel,
  type Publisher,
  type PublisherDraft,
  type PublisherScope,
} from '../../domain/publishers/types';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

function buildSubtitle(pub: Publisher, scope: PublisherScope): string | null {
  const standing = publisherStandingLabel(pub.standing);
  const gender = scope !== 'technical' ? (pub.gender === 'sister' ? 'Sister' : 'Brother') : null;
  const group = pub.groupNumber !== null ? `Group ${pub.groupNumber}` : null;
  const parts = [standing, gender, group].filter(Boolean);
  return parts.length > 0 ? parts.join(' • ') : null;
}

export default function PublishersScreen() {
  const { palette } = useAppTheme();
  const { revision, bumpRevision } = useAppRefresh();
  const router = useRouter();

  const [scope, setScope] = useState<PublisherScope>('technical');
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Publisher | null>(null);

  const loadList = useCallback(async () => {
    setPublishers(await listPublishersByScope(scope, true));
  }, [scope]);

  useEffect(() => {
    loadList();
  }, [loadList, revision]);

  const { activeCount, inactiveCount } = useMemo(() => {
    const active = publishers.filter((p) => p.isActive).length;
    return { activeCount: active, inactiveCount: publishers.length - active };
  }, [publishers]);

  const visiblePublishers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishers.filter((p) => {
      if (!showInactive && !p.isActive) return false;
      return !q || p.displayName.toLowerCase().includes(q);
    });
  }, [publishers, search, showInactive]);

  const handleSubmit = async (draft: PublisherDraft, editingId: string | null) => {
    if (editingId) {
      await updatePublisher(editingId, draft);
    } else {
      await createPublisher(draft);
    }
    bumpRevision();
    await loadList();
  };

  return (
    <AppScreen>
      <View style={styles.headerBlock}>
        <Text style={[styles.title, { color: palette.text }]}>Publishers</Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Local publisher lists for Technical, Midweek, and Weekend
        </Text>
      </View>

      <PublisherHeroCard
        scope={scope}
        activeCount={activeCount}
        inactiveCount={inactiveCount}
        onChangeScope={setScope}
        onAdd={() => {
          setEditing(null);
          setModalOpen(true);
        }}
        onImport={() => router.push({ pathname: '/import/publishers', params: { scope } })}
      />

      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBox,
            !palette.isDark && CARD_SHADOW,
            { backgroundColor: palette.card, borderColor: palette.divider },
          ]}
        >
          <Search size={16} color={palette.textMuted} strokeWidth={2} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search publishers..."
            placeholderTextColor={palette.textMuted}
            returnKeyType="search"
            style={[styles.searchInput, { color: palette.text }]}
          />
          {search.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={8}
              onPress={() => setSearch('')}
            >
              <X size={15} color={palette.textMuted} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: showInactive }}
          accessibilityLabel="Show inactive publishers"
          onPress={() => setShowInactive((prev) => !prev)}
          style={({ pressed }) => [
            styles.filterChip,
            !palette.isDark && !showInactive && CARD_SHADOW,
            {
              backgroundColor: showInactive ? palette.accent : palette.card,
              borderColor: showInactive ? palette.accent : palette.divider,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.filterChipText,
              { color: showInactive ? palette.onAccent : palette.textMuted },
            ]}
          >
            Inactive
          </Text>
        </Pressable>
      </View>

      <AppCard>
        <View style={styles.listHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Publisher List</Text>
          <Text style={[styles.count, { color: palette.textMuted }]}>
            {visiblePublishers.length}
          </Text>
        </View>

        {visiblePublishers.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            {search.trim()
              ? 'No publishers match your search.'
              : 'No publishers in this list yet. Tap Add or Import above.'}
          </Text>
        ) : (
          <View style={styles.list}>
            {visiblePublishers.map((pub, idx) => {
              const metaText = buildSubtitle(pub, scope);
              return (
                <Pressable
                  key={pub.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setEditing(pub);
                    setModalOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    idx < visiblePublishers.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.divider,
                    },
                    pressed && { backgroundColor: palette.pressed },
                  ]}
                >
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: pub.isActive ? palette.accentSoft : palette.elevated },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarText,
                        { color: pub.isActive ? palette.accent : palette.textMuted },
                      ]}
                    >
                      {initialsOf(pub.displayName)}
                    </Text>
                  </View>

                  <View style={styles.rowMain}>
                    <Text numberOfLines={1} style={[styles.name, { color: palette.text }]}>
                      {pub.displayName}
                    </Text>
                    {metaText || !pub.isActive ? (
                      <View style={styles.badges}>
                        {metaText ? (
                          <Text numberOfLines={1} style={[styles.meta, { color: palette.textMuted }]}>
                            {metaText}
                          </Text>
                        ) : null}
                        {!pub.isActive ? (
                          <View style={[styles.inactivePill, { backgroundColor: palette.elevated }]}>
                            <Text style={[styles.inactiveText, { color: palette.textMuted }]}>
                              Inactive
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>

                  <ChevronRight size={18} color={palette.textMuted} strokeWidth={1.8} />
                </Pressable>
              );
            })}
          </View>
        )}
      </AppCard>

      <PublisherFormModal
        visible={modalOpen}
        scope={scope}
        editing={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: 4, paddingTop: SPACING.xs },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, lineHeight: 18 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  searchBox: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 8 },
  filterChip: {
    minHeight: 44,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipText: { fontSize: 13, fontWeight: '600' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  count: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  empty: { fontSize: 14, lineHeight: 20, paddingVertical: SPACING.md },
  list: { marginHorizontal: -SPACING.sm },
  row: {
    minHeight: 58,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: { width: 38, height: 38, borderRadius: RADII.pill, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 13, fontWeight: '700' },
  rowMain: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600' },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  meta: { fontSize: 12, fontVariant: ['tabular-nums'] },
  inactivePill: { borderRadius: RADII.pill, paddingHorizontal: SPACING.sm, paddingVertical: 2 },
  inactiveText: { fontSize: 11, fontWeight: '600' },
});
