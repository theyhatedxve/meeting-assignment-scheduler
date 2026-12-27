import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import {
  exportDatabaseSnapshot,
  restoreDatabaseSnapshot,
} from '../data/repositories/backupRepo';
import { parseAndValidateBackupJson } from '../domain/backup/schema';
import { todayCalendarDate } from '../domain/common/dates';
import { shareLocalFile } from './exportService';
import { readPickedFileText } from './localFileReader';

export async function exportLocalJsonBackup(): Promise<string> {
  const snapshot = await exportDatabaseSnapshot();
  const fileName = `meeting-assignments-backup-${todayCalendarDate()}.json`;
  const targetFile = new File(Paths.cache, fileName);
  targetFile.write(JSON.stringify(snapshot, null, 2));

  await shareLocalFile(targetFile.uri, 'application/json', 'Export Local JSON Backup');
  return targetFile.uri;
}

export interface RestoreSummary {
  readonly cancelled: boolean;
  readonly publisherCount: number;
  readonly technicalCount: number;
  readonly midweekCount: number;
  readonly weekendCount: number;
}

export async function pickAndRestoreJsonBackup(): Promise<RestoreSummary> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (picked.canceled || !picked.assets?.[0]) {
    return {
      cancelled: true,
      publisherCount: 0,
      technicalCount: 0,
      midweekCount: 0,
      weekendCount: 0,
    };
  }

  const content = await readPickedFileText(picked.assets[0].uri);
  const archive = parseAndValidateBackupJson(content);
  await restoreDatabaseSnapshot(archive);

  return {
    cancelled: false,
    publisherCount: archive.publishers.length,
    technicalCount: archive.technicalSchedules.length,
    midweekCount: archive.midweekMeetings.length,
    weekendCount: archive.weekendMeetings.length,
  };
}
