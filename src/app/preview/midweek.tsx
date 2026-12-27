import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { S89SlipCard } from '../../components/export/S89SlipCard';
import { SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import {
  listMidweekMeetingsByWeeks,
  loadMidweekMeetingByWeek,
} from '../../data/repositories/midweekScheduleRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import {
  buildS89Slips,
  weeksInMonth,
  type MidweekMeeting,
  type S89SlipData,
} from '../../domain/midweek/types';
import type { WolLanguage } from '../../domain/imports/wolParser';
import { captureViewAsPng, shareLocalFile } from '../../services/exportService';
import {
  exportMidweekS140Pdf,
  exportS89SlipsPdf,
} from '../../services/midweekExportService';
import { useAppTheme } from '../../state/ThemeContext';

const MODE_OPTIONS = [
  { key: 's140', label: 'S-140 Schedule' },
  { key: 's89', label: 'S-89 Slips' },
] as const;

export default function MidweekPreviewScreen() {
  const { palette } = useAppTheme();
  const params = useLocalSearchParams<{ weekStart?: string }>();
  const weekStart = params.weekStart ?? '';

  const [mode, setMode] = useState<'s140' | 's89'>('s140');
  const [congName, setCongName] = useState('');
  const [language, setLanguage] = useState<WolLanguage>('en');
  const [meeting, setMeeting] = useState<MidweekMeeting | null>(null);
  const [monthMeetings, setMonthMeetings] = useState<MidweekMeeting[]>([]);
  const [nameById, setNameById] = useState<Map<string, string>>(new Map());
  const [selectedSlipIndex, setSelectedSlipIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  const slipCaptureRef = useRef<ComponentRef<typeof View> | null>(null);

  useEffect(() => {
    (async () => {
      const [settings, pubs, current] = await Promise.all([
        loadCongregationSettings(),
        listPublishersByScope('midweek', true),
        loadMidweekMeetingByWeek(weekStart),
      ]);
      setCongName(settings.congregationName);
      setLanguage(settings.programLanguage);
      setNameById(new Map(pubs.map((p) => [p.id, p.displayName])));
      setMeeting(current);

      if (current) {
        const y = Number.parseInt(current.meetingDate.slice(0, 4), 10);
        const m = Number.parseInt(current.meetingDate.slice(5, 7), 10) - 1;
        const weeks = weeksInMonth(y, m);
        const all = await listMidweekMeetingsByWeeks(weeks);
        setMonthMeetings(all.length > 0 ? all : [current]);
      }
    })();
  }, [weekStart]);

  const slips = useMemo<S89SlipData[]>(
    () => (meeting ? buildS89Slips(meeting, nameById) : []),
    [meeting, nameById],
  );

  const activeSlip = slips[selectedSlipIndex] ?? null;

  const handleShareS140 = async (allMonth: boolean) => {
    if (!meeting) return;
    setBusy(true);
    try {
      const targets = allMonth ? monthMeetings : [meeting];
      const uri = await exportMidweekS140Pdf(congName, targets, nameById, {
        language,
      });
      await shareLocalFile(uri, 'application/pdf', 'Share Midweek S-140 PDF');
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleShareSlipPng = async () => {
    setBusy(true);
    try {
      const uri = await captureViewAsPng(slipCaptureRef);
      await shareLocalFile(uri, 'image/png', 'Share S-89 Slip PNG');
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleShareAllSlipsPdf = async () => {
    if (slips.length === 0) return;
    setBusy(true);
    try {
      const uri = await exportS89SlipsPdf(congName, slips);
      await shareLocalFile(uri, 'application/pdf', 'Share S-89 Slips (4-Up PDF)');
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />

      {mode === 's140' ? (
        <AppCard>
          <Text style={[styles.heading, { color: palette.text }]}>
            Midweek Schedule (S-140 PDF)
          </Text>
          <Text style={[styles.meta, { color: palette.textMuted }]}>
            Export this single week or all {monthMeetings.length} saved week(s)
            in this month as a clean printable PDF ready to share via Messenger.
          </Text>
          <AppButton
            label="Share This Week S-140 (PDF)"
            onPress={() => handleShareS140(false)}
            loading={busy}
            disabled={!meeting}
          />
          <AppButton
            label={`Share Full Month S-140 (${monthMeetings.length} Week${monthMeetings.length === 1 ? '' : 's'} PDF)`}
            variant="secondary"
            onPress={() => handleShareS140(true)}
            disabled={busy || monthMeetings.length === 0}
          />
        </AppCard>
      ) : slips.length === 0 ? (
        <AppCard>
          <Text style={[styles.meta, { color: palette.textMuted }]}>
            No student parts (S-89) found for this week.
          </Text>
        </AppCard>
      ) : (
        <>
          <View style={styles.navRow}>
            <AppButton
              label="Prev Slip"
              variant="secondary"
              disabled={selectedSlipIndex <= 0}
              onPress={() => setSelectedSlipIndex((i) => Math.max(0, i - 1))}
              style={styles.navBtn}
            />
            <Text style={[styles.counter, { color: palette.text }]}>
              {selectedSlipIndex + 1} / {slips.length}
            </Text>
            <AppButton
              label="Next Slip"
              variant="secondary"
              disabled={selectedSlipIndex >= slips.length - 1}
              onPress={() =>
                setSelectedSlipIndex((i) => Math.min(slips.length - 1, i + 1))
              }
              style={styles.navBtn}
            />
          </View>

          {activeSlip ? (
            <View ref={slipCaptureRef} collapsable={false}>
              <S89SlipCard slip={activeSlip} congregationName={congName} />
            </View>
          ) : null}

          <View style={styles.actions}>
            <AppButton
              label="Share This Slip as PNG (Messenger)"
              onPress={handleShareSlipPng}
              loading={busy}
            />
            <AppButton
              label={`Share All ${slips.length} Slips (Printable PDF)`}
              variant="secondary"
              onPress={handleShareAllSlipsPdf}
              disabled={busy}
            />
          </View>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, lineHeight: 19 },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  navBtn: { flex: 1 },
  counter: { fontSize: 14, fontWeight: '700' },
  actions: { gap: SPACING.sm },
});
