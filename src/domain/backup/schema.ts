import { validateGroupNumber } from '../publishers/types';

export const BACKUP_FORMAT_VERSION = 1;

export interface BackupArchive {
  readonly formatVersion: number;
  readonly exportedAt: number;
  readonly settings: Record<string, unknown> | null;
  readonly publishers: readonly Record<string, unknown>[];
  readonly technicalSchedules: readonly Record<string, unknown>[];
  readonly technicalAssignments: readonly Record<string, unknown>[];
  readonly midweekMeetings: readonly Record<string, unknown>[];
  readonly midweekParts: readonly Record<string, unknown>[];
  readonly weekendMeetings: readonly Record<string, unknown>[];
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isRecordArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every(isObjectRecord);
}

/**
 * Strictly validates an imported JSON backup before any SQLite data is modified.
 */
export function parseAndValidateBackupJson(jsonText: string): BackupArchive {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!isObjectRecord(raw)) {
    throw new Error('Invalid backup structure.');
  }

  if (raw.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new Error(
      `Unsupported backup version (${String(raw.formatVersion)}). Expected version ${BACKUP_FORMAT_VERSION}.`,
    );
  }

  if (typeof raw.exportedAt !== 'number' || raw.exportedAt <= 0) {
    throw new Error('Backup timestamp is missing or invalid.');
  }

  if (raw.settings !== null && !isObjectRecord(raw.settings)) {
    throw new Error('Backup settings block is invalid.');
  }

  const requiredArrays = [
    'publishers',
    'technicalSchedules',
    'technicalAssignments',
    'midweekMeetings',
    'midweekParts',
    'weekendMeetings',
  ] as const;

  for (const key of requiredArrays) {
    if (!isRecordArray(raw[key])) {
      throw new Error(`Backup "${key}" list is missing or malformed.`);
    }
  }

  for (const publisher of raw.publishers as Record<string, unknown>[]) {
    validateGroupNumber(publisher.group_number);
  }

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: raw.exportedAt,
    settings: raw.settings,
    publishers: raw.publishers as Record<string, unknown>[],
    technicalSchedules: raw.technicalSchedules as Record<string, unknown>[],
    technicalAssignments: raw.technicalAssignments as Record<string, unknown>[],
    midweekMeetings: raw.midweekMeetings as Record<string, unknown>[],
    midweekParts: raw.midweekParts as Record<string, unknown>[],
    weekendMeetings: raw.weekendMeetings as Record<string, unknown>[],
  };
}
