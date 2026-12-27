import React from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { Download, Trash2, Upload } from 'lucide-react-native';
import { resetAllLocalData } from '../../data/repositories/backupRepo';
import {
  exportLocalJsonBackup,
  pickAndRestoreJsonBackup,
} from '../../services/backupService';
import { useAppTheme } from '../../state/ThemeContext';
import { AppButton } from '../common/AppButton';
import { AppCard } from '../common/AppCard';

interface BackupSettingsCardProps {
  readonly onDataReplaced: () => Promise<void>;
  readonly onDataReset: () => Promise<void>;
}

export function BackupSettingsCard({
  onDataReplaced,
  onDataReset,
}: BackupSettingsCardProps) {
  const { palette } = useAppTheme();

  const handleExport = async () => {
    try {
      await exportLocalJsonBackup();
    } catch (err) {
      Alert.alert('Backup Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRestore = () => {
    Alert.alert(
      'Restore Backup?',
      'Restoring replaces all current local schedules and publishers on this phone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Choose File',
          onPress: async () => {
            try {
              const res = await pickAndRestoreJsonBackup();
              if (res.cancelled) return;
              await onDataReplaced();
              Alert.alert(
                'Restore Complete',
                `Restored ${res.publisherCount} publishers, ${res.technicalCount} technical, ${res.midweekCount} midweek, and ${res.weekendCount} weekend schedules.`,
              );
            } catch (err) {
              Alert.alert(
                'Restore Failed',
                err instanceof Error ? err.message : 'Error',
              );
            }
          },
        },
      ],
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Everything?',
      'This permanently deletes all local publishers and schedules on this phone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All Data',
          style: 'destructive',
          onPress: async () => {
            await resetAllLocalData();
            await onDataReset();
          },
        },
      ],
    );
  };

  return (
    <AppCard>
      <Text style={[styles.heading, { color: palette.text }]}>
        Local Backup & Restore
      </Text>
      <Text style={[styles.helper, { color: palette.textMuted }]}>
        Save a complete offline JSON snapshot of all schedules and rosters, or
        restore from a previous file.
      </Text>
      <AppButton
        label="Export JSON Backup"
        variant="secondary"
        icon={<Download size={16} color={palette.text} strokeWidth={2} />}
        onPress={handleExport}
      />
      <AppButton
        label="Restore from JSON Backup"
        variant="secondary"
        icon={<Upload size={16} color={palette.text} strokeWidth={2} />}
        onPress={handleRestore}
      />
      <AppButton
        label="Reset All Local Data"
        variant="danger"
        icon={<Trash2 size={16} color={palette.error} strokeWidth={2} />}
        onPress={handleReset}
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  helper: { fontSize: 13, lineHeight: 18 },
});
