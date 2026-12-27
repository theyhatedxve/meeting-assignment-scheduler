import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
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
      <Text style={[styles.title, { color: palette.text }]}>Publishers</Text>

      <SegmentedControl
        options={PUBLISHER_SCOPES}
        value={scope}
        onChange={setScope}
      />

      <View style={styles.topActions}>
        <AppButton
          label="+ Add Publisher"
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          style={styles.actionBtn}
        />
        <AppButton
          label="Import CSV / PNG / PDF"
          variant="secondary"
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
          label="Search this list"
          value={search}
          onChangeText={setSearch}
          placeholder="Filter by name..."
        />
        <View style={styles.toggleRow}>
          <Text style={[styles.toggleLabel, { color: palette.textMuted }]}>
            Show inactive publishers
          </Text>
          <Switch value={showInactive} onValueChange={setShowInactive} />
        </View>
      </AppCard>

      <AppCard>
        <Text style={[styles.count, { color: palette.textMuted }]}>
          {visiblePublishers.length} publisher
          {visiblePublishers.length === 1 ? '' : 's'}
        </Text>

        {visiblePublishers.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            No publishers in this list yet. Add one manually or import a CSV,
            PNG, or PDF list.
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
                  style={[
                    styles.row,
                    idx < visiblePublishers.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.divider,
                    },
                  ]}
                >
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
                          • {pub.gender === 'sister' ? 'Sister' : 'Brother'}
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
                  <Text style={[styles.editHint, { color: palette.accent }]}>
                    Edit
                  </Text>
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
  title: { fontSize: 22, fontWeight: '700' },
  topActions: { flexDirection: 'row', gap: SPACING.sm },
  actionBtn: { flex: 1 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: { fontSize: 13, fontWeight: '500' },
  count: { fontSize: 13, fontWeight: '600' },
  empty: { fontSize: 14, lineHeight: 20, paddingVertical: SPACING.md },
  list: { gap: 2 },
  row: {
    minHeight: 54,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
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
  editHint: { fontSize: 13, fontWeight: '600' },
});
