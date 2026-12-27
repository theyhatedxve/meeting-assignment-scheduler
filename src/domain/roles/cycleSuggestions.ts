import { dayNumber, isCalendarDate } from '../common/dates';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatShortDate(date: string): string {
  if (!isCalendarDate(date)) return date;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const month = SHORT_MONTHS[parsed.getUTCMonth()] ?? '';
  return `${month} ${parsed.getUTCDate()}, ${parsed.getUTCFullYear()}`;
}

export interface CycleRankInput {
  readonly id: string;
  readonly displayName: string;
  readonly eligible: boolean;
  readonly preferred: boolean;
  readonly lastDate: string | null;
  readonly hasSameDayConflict: boolean;
}

/**
 * Picks up to `maxSuggestions` publisher IDs who are due next in the assignment
 * cycle: eligible, no same-day conflict, and either never assigned or longest
 * since their last assignment.
 */
export function computeCycleSuggestedIds(
  candidates: readonly CycleRankInput[],
  meetingDate: string,
  maxSuggestions = 3,
): Set<string> {
  const targetDay = isCalendarDate(meetingDate) ? dayNumber(meetingDate) : null;
  const pool = candidates
    .filter((c) => c.eligible && !c.hasSameDayConflict)
    .filter((c) => {
      if (!c.lastDate || targetDay === null || !isCalendarDate(c.lastDate)) return true;
      return targetDay - dayNumber(c.lastDate) >= 7;
    })
    .sort((a, b) => {
      if (a.preferred !== b.preferred) return a.preferred ? -1 : 1;
      if (a.lastDate !== b.lastDate) {
        if (!a.lastDate) return -1;
        if (!b.lastDate) return 1;
        return a.lastDate.localeCompare(b.lastDate);
      }
      return a.displayName.localeCompare(b.displayName);
    });

  return new Set(pool.slice(0, maxSuggestions).map((c) => c.id));
}
