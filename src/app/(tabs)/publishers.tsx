import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Plus, Search, Upload } from 'lucide-react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppInput } from '../../components/common/AppInput';
import { AppScreen } from '../../components/common/AppScreen';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { PublisherFormModal } from '../../components/publishers/PublisherFormModal';
import { RADII, SPACING } from '../../constants/theme';
import {
  createPublisher,
  listPublishersByScope,
  updatePublisher,
} from '../../data/repositories/publisherRepo';
import {
  PUBLISHER_SCOPES,
  publisherStandingLabel,
  type Publisher,
  type PublisherDraft,
  type PublisherScope,
} from '../../domain/publishers/types';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const second = parts[1]?.[0] ?? '';
  return (first + second).toUpperCase() || '?';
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
    const rows = await listPublishersByScope(scope, true);
    setPublishers(rows);
  }, [scope]);

  useEffect(() => {
    loadList();
  }, [loadList, revision]);

  const visiblePublishers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishers.filter((p) => {
      if (!showInactive && !p.isActive) return false;
      if (q && !p.displayName.toLowerCase().includes(q)) return false;
      return true;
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
          Separate local rosters for Technical, Midweek, and Weekend schedules
        </Text>
      </View>

      <SegmentedControl
        options={PUBLISHER_SCOPES}
        value={scope}
        onChange={setScope}
      />

      <View style={styles.topActions}>
        <AppButton
          label="Add Publisher"
          icon={<Plus size={17} color={palette.onAccent} strokeWidth={2.2} />}
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          style={styles.actionBtn}
        />
        <AppButton
          label="Import List"
          variant="secondary"
          icon={<Upload size={16} color={palette.text} strokeWidth={2} />}
          onPress={() =>
            router.push({
              pathname: '/import/publishers',
              params: { scope },
            })
          }
          style={styles.actionBtn}
        />
      </View>

      <AppCard>
        <AppInput
          label="Filter roster"
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name..."
          leftIcon={<Search size={17} color={palette.textMuted} strokeWidth={1.9} />}
        />
        <View style={styles.toggleRow}>
          <Text style={[styles.toggleLabel, { color: palette.textMuted }]}>
            Show inactive publishers
          </Text>
          <Switch value={showInactive} onValueChange={setShowInactive} />
        </View>
      </AppCard>

      <AppCard>
        <View style={styles.listHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Roster
          </Text>
          <Text style={[styles.count, { color: palette.textMuted }]}>
            {visiblePublishers.length}
          </Text>
        </View>

        {visiblePublishers.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            No publishers in this roster yet. Add someone manually or import from
            CSV, PNG, or PDF.
          </Text>
        ) : (
          <View style={styles.list}>
            {visiblePublishers.map((pub, idx) => {
              const standing = publisherStandingLabel(pub.standing);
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
                      {
                        backgroundColor: pub.isActive
                          ? palette.accentSoft
                          : palette.elevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarText,
                        {
                          color: pub.isActive
                            ? palette.accent
                            : palette.textMuted,
                        },
                      ]}
                    >
                      {initialsOf(pub.displayName)}
                    </Text>
                  </View>

                  <View style={styles.rowMain}>
                    <Text style={[styles.name, { color: palette.text }]}>
                      {pub.displayName}
                    </Text>
                    <View style={styles.badges}>
                      {standing ? (
                        <Text style={[styles.meta, { color: palette.textMuted }]}>
                          {standing}
                        </Text>
                      ) : null}
                      {scope !== 'technical' ? (
                        <Text style={[styles.meta, { color: palette.textMuted }]}>
                          {standing ? '• ' : ''}
                          {pub.gender === 'sister' ? 'Sister' : 'Brother'}
                        </Text>
                      ) : null}
                      {!pub.isActive ? (
                        <View
                          style={[
                            styles.inactivePill,
                            { backgroundColor: palette.elevated },
                          ]}
                        >
                          <Text
                            style={[
                              styles.inactiveText,
                              { color: palette.textMuted },
                            ]}
                          >
                            Inactive
                          </Text>
                        </View>
                      ) : null}
                    </View>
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
  topActions: { flexDirection: 'row', gap: SPACING.sm },
  actionBtn: { flex: 1 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: { fontSize: 13, fontWeight: '500' },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  count: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  empty: { fontSize: 14, lineHeight: 20, paddingVertical: SPACING.md },
  list: { marginHorizontal: -SPACING.sm },
  row: {
    minHeight: 60,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700' },
  rowMain: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600' },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  meta: { fontSize: 12 },
  inactivePill: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  inactiveText: { fontSize: 11, fontWeight: '600' },
});
