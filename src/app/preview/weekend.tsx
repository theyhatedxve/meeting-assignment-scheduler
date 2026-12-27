import React, { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../components/common/AppButton';
import { AppScreen } from '../../components/common/AppScreen';
import {
  WeekendScheduleCard,
  type WeekendExportModel,
} from '../../components/export/WeekendScheduleCard';
import { SPACING } from '../../constants/theme';
import { loadCongregationSettings } from '../../data/repositories/congregationRepo';
import { listPublishersByScope } from '../../data/repositories/publisherRepo';
import { loadWeekendMeeting } from '../../data/repositories/weekendScheduleRepo';
import { createEmptyWeekendMeeting } from '../../domain/weekend/types';
import { captureViewAsPng, shareLocalFile } from '../../services/exportService';
import { exportWeekendSchedulePdf } from '../../services/weekendExportService';
import { useAppTheme } from '../../state/ThemeContext';

export default function WeekendPreviewScreen() {
  const { palette } = useAppTheme();
  const params = useLocalSearchParams<{ meetingDate?: string }>();
  const meetingDate = params.meetingDate ?? '';

  const captureRefView = useRef<ComponentRef<typeof View> | null>(null);
  const [model, setModel] = useState<WeekendExportModel | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [settings, pubs, meeting] = await Promise.all([
        loadCongregationSettings(),
        listPublishersByScope('weekend', true),
        loadWeekendMeeting(meetingDate),
      ]);
      setModel({
        congregationName: settings.congregationName,
        meeting: meeting ?? createEmptyWeekendMeeting(meetingDate),
        nameById: new Map(pubs.map((p) => [p.id, p.displayName])),
      });
    })();
  }, [meetingDate]);

  const handleSharePng = async () => {
    setBusy(true);
    try {
      const uri = await captureViewAsPng(captureRefView);
      await shareLocalFile(uri, 'image/png', 'Share Weekend Schedule (PNG)');
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleSharePdf = async () => {
    if (!model) return;
    setBusy(true);
    try {
      const uri = await exportWeekendSchedulePdf(model);
      await shareLocalFile(uri, 'application/pdf', 'Share Weekend Schedule (PDF)');
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      {model ? (
        <>
          <View ref={captureRefView} collapsable={false}>
            <WeekendScheduleCard model={model} />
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
