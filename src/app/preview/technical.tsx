import React, { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../components/common/AppButton';
import { AppScreen } from '../../components/common/AppScreen';
import { TechnicalScheduleCard } from '../../components/export/TechnicalScheduleCard';
import { SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import { loadTechnicalSchedule } from '../../data/repositories/technicalScheduleRepo';
import {
  emptyTaskAssignments,
  type TechnicalMeetingType,
} from '../../domain/technical/assignments';
import {
  buildTechnicalExportRows,
  captureViewAsPng,
  exportTechnicalSchedulePdf,
  shareLocalFile,
  type TechnicalExportModel,
} from '../../services/exportService';
import { useAppTheme } from '../../state/ThemeContext';

export default function TechnicalPreviewScreen() {
  const { palette } = useAppTheme();
  const params = useLocalSearchParams<{
    meetingType?: string;
    meetingDate?: string;
  }>();

  const meetingType: TechnicalMeetingType =
    params.meetingType === 'weekend' ? 'weekend' : 'midweek';
  const meetingDate = params.meetingDate ?? '';

  const captureContainerRef = useRef<ComponentRef<typeof View> | null>(null);
  const [model, setModel] = useState<TechnicalExportModel | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [settings, pubs, schedule] = await Promise.all([
        loadCongregationSettings(),
        listPublishersByScope('technical', true),
        loadTechnicalSchedule(meetingType, meetingDate),
      ]);
      const nameById = new Map(pubs.map((p) => [p.id, p.displayName]));
      const rows = buildTechnicalExportRows(
        schedule?.assignments ?? emptyTaskAssignments(),
        nameById,
      );
      setModel({
        congregationName: settings.congregationName,
        meetingType,
        meetingDate,
        rows,
      });
    })();
  }, [meetingType, meetingDate]);

  const handleSharePng = async () => {
    setBusy(true);
    try {
      const uri = await captureViewAsPng(captureContainerRef);
      const result = await shareLocalFile(
        uri,
        'image/png',
        'Share Technical Schedule (PNG)',
      );
      if (result === 'unavailable') {
        Alert.alert('Sharing Unavailable', 'Sharing is not supported on this device.');
      }
    } catch (err) {
      Alert.alert(
        'Export Failed',
        err instanceof Error ? err.message : 'Could not export PNG.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSharePdf = async () => {
    if (!model) return;
    setBusy(true);
    try {
      const uri = await exportTechnicalSchedulePdf(model);
      const result = await shareLocalFile(
        uri,
        'application/pdf',
        'Share Technical Schedule (PDF)',
      );
      if (result === 'unavailable') {
        Alert.alert('Sharing Unavailable', 'Sharing is not supported on this device.');
      }
    } catch (err) {
      Alert.alert(
        'Export Failed',
        err instanceof Error ? err.message : 'Could not export PDF.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      {model ? (
        <>
          <View ref={captureContainerRef} collapsable={false}>
            <TechnicalScheduleCard model={model} />
          </View>

          <View style={styles.actions}>
            <AppButton
              label="Share PNG (Messenger / Apps)"
              onPress={handleSharePng}
              loading={busy}
            />
            <AppButton
              label="Share PDF (Print / Archive)"
              variant="secondary"
              onPress={handleSharePdf}
              disabled={busy}
            />
          </View>
        </>
      ) : (
        <Text style={[styles.loading, { color: palette.textMuted }]}>
          Loading preview...
        </Text>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: SPACING.sm, marginTop: SPACING.sm },
  loading: { fontSize: 14, textAlign: 'center', paddingVertical: SPACING.xl },
});
