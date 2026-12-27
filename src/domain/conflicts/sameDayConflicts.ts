import { normalizeName } from '../common/dates';

export type ConflictSource = 'technical' | 'midweek' | 'weekend';

export interface DatedAssignmentRef {
  readonly source: ConflictSource;
  readonly meetingDate: string;
  readonly displayName: string;
  readonly partLabel: string;
}

export interface SameDayConflict {
  readonly source: ConflictSource;
  readonly partLabel: string;
  readonly message: string;
}

/**
 * Matches cross-screen assignments on the same meeting date by normalized display name.
 * Used for soft warnings (coordinator can still override).
 */
export function findSameDayConflicts(
  publisherDisplayName: string,
  meetingDate: string,
  otherAssignments: readonly DatedAssignmentRef[],
  ignoreSource?: ConflictSource,
): SameDayConflict[] {
  const target = normalizeName(publisherDisplayName);
  if (!target) return [];

  const matches: SameDayConflict[] = [];
  for (const entry of otherAssignments) {
    if (entry.meetingDate !== meetingDate) continue;
    if (ignoreSource && entry.source === ignoreSource) continue;
    if (normalizeName(entry.displayName) !== target) continue;

    const screenLabel =
      entry.source === 'technical'
        ? 'Technical'
        : entry.source === 'midweek'
          ? 'Midweek'
          : 'Weekend';

    matches.push({
      source: entry.source,
      partLabel: entry.partLabel,
      message: `Also assigned to ${screenLabel}: ${entry.partLabel} on ${meetingDate}.`,
    });
  }

  return matches;
}
