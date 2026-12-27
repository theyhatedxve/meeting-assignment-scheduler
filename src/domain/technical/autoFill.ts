import type { Publisher } from '../publishers/types';
import {
  evaluateTechnicalCandidate,
  TASK_SLOTS,
  type TaskAssignments,
  type TechnicalMeetingType,
  type TechnicalSchedule,
} from './assignments';

/**
 * Fills empty technical slots with eligible publishers, prioritizing
 * task-rotation recommendations while strictly enforcing the 7-day cooldown,
 * standing matrix, and one-task-per-meeting rules.
 */
export function autoFillTechnicalDraft(
  currentDraft: TaskAssignments,
  publishers: readonly Publisher[],
  meetingType: TechnicalMeetingType,
  meetingDate: string,
  allSchedules: readonly TechnicalSchedule[],
): { readonly assignments: TaskAssignments; readonly filledCount: number } {
  const next: TaskAssignments = { ...currentDraft };
  let filledCount = 0;

  for (const slot of TASK_SLOTS) {
    if (next[slot.key] !== null) continue;

    const candidates = publishers
      .map((pub) =>
        evaluateTechnicalCandidate(
          pub,
          meetingType,
          meetingDate,
          slot.key,
          allSchedules,
          next,
        ),
      )
      .filter((c) => c.eligible)
      .sort((a, b) => {
        if (a.recommended !== b.recommended) return a.recommended ? -1 : 1;
        return a.displayName.localeCompare(b.displayName);
      });

    const pick = candidates[0];
    if (pick) {
      next[slot.key] = pick.id;
      filledCount += 1;
    }
  }

  return { assignments: next, filledCount };
}
