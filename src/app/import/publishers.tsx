import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckSquare,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Square,
} from 'lucide-react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppInput } from '../../components/common/AppInput';
import { AppScreen } from '../../components/common/AppScreen';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { RADII, SPACING } from '../../constants/theme';
import type { ImportCandidate } from '../../domain/imports/publisherImport';
import {
  isPublisherScope,
  PUBLISHER_SCOPES,
  publisherStandingLabel,
  type PublisherScope,
} from '../../domain/publishers/types';
import {
  commitImportedCandidates,
  parsePastedNamesForImport,
  pickAndParsePublishers,
  type ImportSourceKind,
} from '../../services/publisherImportService';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

export default function ImportPublishersScreen() {
  const { palette } = useAppTheme();
  const { bumpRevision } = useAppRefresh();
  const router = useRouter();
  const params = useLocalSearchParams<{ scope?: string }>();

  const initialScope: PublisherScope = isPublisherScope(params.scope)
    ? params.scope
    : 'technical';

  const [scope, setScope] = useState<PublisherScope>(initialScope);
  const [fileName, setFileName] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [candidates, setCandidates] = useState<ImportCandidate[]>([]);
  const [busy, setBusy] = useState(false);

  const selectedCount = useMemo(
    () => candidates.filter((c) => c.selected).length,
    [candidates],
  );

  const handlePick = async (source: ImportSourceKind) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await pickAndParsePublishers(source, scope);
      if (result.cancelled) return;
      setFileName(result.fileName);
      setCandidates(result.candidates);
      setNotice(result.notice);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to read file.');
    } finally {
      setBusy(false);
    }
  };

  const handleParsePaste = async () => {
    if (!pastedText.trim()) return;
    setBusy(true);
    try {
      const parsed = await parsePastedNamesForImport(pastedText, scope);
      setFileName('Pasted text');
      setCandidates(parsed);
      setNotice(
        parsed.length === 0
          ? 'No valid names found in pasted text.'
          : 'Review extracted names below before importing.',
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleCandidate = (id: string) => {
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id && !item.validationError ? { ...item, selected: !item.selected } : item,
      ),
    );
  };

  const renameCandidate = (id: string, displayName: string) => {
    setCandidates((prev) =>
      prev.map((item) => (item.id === id ? { ...item, displayName } : item)),
    );
  };

  const handleCommit = async () => {
    if (selectedCount === 0) return;
    setBusy(true);
    try {
      const summary = await commitImportedCandidates(scope, candidates);
      bumpRevision();
      Alert.alert(
        'Import Complete',
        `Imported ${summary.inserted} publisher(s). Skipped ${summary.skipped} duplicate(s).`,
        [{ text: 'Done', onPress: () => router.back() }],
      );
    } catch (err) {
      Alert.alert(
        'Import Failed',
        err instanceof Error ? err.message : 'Could not import publishers.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <AppCard>
        <Text style={[styles.heading, { color: palette.text }]}>
          Target Publisher List
        </Text>
        <SegmentedControl
          options={PUBLISHER_SCOPES}
          value={scope}
          onChange={(nextScope) => {
            if (busy || nextScope === scope) return;
            setScope(nextScope);
            setCandidates([]);
            setFileName(null);
            setNotice(null);
          }}
        />
        <Text style={[styles.meta, { color: palette.textMuted }]}>
          In this template, Technical imports checked publishers. Midweek and Weekend import the full master list.
        </Text>
      </AppCard>

      <AppCard>
        <Text style={[styles.heading, { color: palette.text }]}>
          Import from Offline File
        </Text>
        <View style={styles.sourceRow}>
          <AppButton
            label="Excel"
            icon={<FileSpreadsheet size={16} color={palette.onAccent} strokeWidth={2} />}
            onPress={() => handlePick('excel')}
            disabled={busy}
            style={styles.sourceBtn}
          />
          <AppButton
            label="PNG"
            variant="secondary"
            icon={<ImageIcon size={16} color={palette.text} strokeWidth={2} />}
            onPress={() => handlePick('image')}
            disabled={busy}
            style={styles.sourceBtn}
          />
          <AppButton
            label="PDF"
            variant="secondary"
            icon={<FileText size={16} color={palette.text} strokeWidth={2} />}
            onPress={() => handlePick('pdf')}
            disabled={busy}
            style={styles.sourceBtn}
          />
        </View>

        <AppInput
          label="Or paste names (one per line)"
          value={pastedText}
          onChangeText={setPastedText}
          placeholder={'Juan Dela Cruz\nPedro Santos\nMark Reyes'}
          multiline
          style={styles.multiline}
        />
        <AppButton
          label="Extract Names from Text"
          variant="secondary"
          onPress={handleParsePaste}
          disabled={busy || !pastedText.trim()}
        />

        {notice ? (
          <Text style={[styles.notice, { color: palette.warningText }]}>
            {notice}
          </Text>
        ) : null}
      </AppCard>

      {candidates.length > 0 ? (
        <AppCard>
          <View style={styles.reviewHead}>
            <Text style={[styles.heading, { color: palette.text }]}>
              Review Names
            </Text>
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              {selectedCount}/{candidates.length} selected
            </Text>
          </View>
          {fileName ? (
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              Source: {fileName}
            </Text>
          ) : null}

          <View style={styles.list}>
            {candidates.map((item) => (
              <View
                key={item.id}
                style={[styles.row, { borderColor: palette.divider }]}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={`Import ${item.displayName}`}
                  accessibilityState={{ checked: item.selected, disabled: busy || Boolean(item.validationError) }}
                  disabled={busy || Boolean(item.validationError)}
                  onPress={() => toggleCandidate(item.id)}
                  style={styles.checkHit}
                >
                  {item.selected ? (
                    <CheckSquare size={22} color={palette.accent} strokeWidth={2} />
                  ) : (
                    <Square size={22} color={palette.textMuted} strokeWidth={2} />
                  )}
                </Pressable>

                <View style={styles.rowBody}>
                  <TextInput
                    value={item.displayName}
                    accessibilityLabel="Publisher name"
                    editable={!busy}
                    onChangeText={(text) => renameCandidate(item.id, text)}
                    style={[
                      styles.inlineInput,
                      {
                        color: palette.text,
                        borderColor: palette.divider,
                        backgroundColor: palette.bg,
                      },
                    ]}
                  />
                  <Text style={[styles.meta, { color: palette.textMuted }]}>
                    {[
                      item.gender === 'sister' ? 'Sister' : 'Brother',
                      publisherStandingLabel(item.standing),
                      item.groupNumber != null ? `Group ${item.groupNumber}` : null,
                    ].filter(Boolean).join(' | ')}
                  </Text>
                  {item.notes ? (
                    <Text numberOfLines={3} style={[styles.meta, { color: palette.textMuted }]}>
                      Notes: {item.notes}
                    </Text>
                  ) : null}
                  {item.skipReason ? (
                    <Text style={[styles.skipText, { color: palette.textMuted }]}>
                      {item.skipReason}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>

          <AppButton
            label={`Import ${selectedCount} Publisher${selectedCount === 1 ? '' : 's'}`}
            onPress={handleCommit}
            disabled={busy || selectedCount === 0}
            loading={busy}
          />
        </AppCard>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  sourceRow: { flexDirection: 'row', gap: SPACING.sm },
  sourceBtn: { flex: 1 },
  multiline: { minHeight: 84, textAlignVertical: 'top' },
  notice: { fontSize: 13, fontWeight: '500', lineHeight: 18 },
  reviewHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  list: { gap: SPACING.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderBottomWidth: 1,
    paddingBottom: SPACING.sm,
  },
  checkHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, gap: 4 },
  inlineInput: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 8,
    fontSize: 14,
  },
  skipText: { fontSize: 11 },
});
