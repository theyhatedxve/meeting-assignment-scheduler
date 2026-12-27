import { dateFromDay, dayNumber, isCalendarDate } from '../common/dates';
import type { SameDayConflict } from '../conflicts/sameDayConflicts';
import {
  publisherStandingLabel,
  type Publisher,
  type PublisherStanding,
} from '../publishers/types';

export type TechnicalMeetingType = 'midweek' | 'weekend';

export const TASK_SLOTS = [
  { key: 'mic-server-1', label: 'Microphone Server 1' },
  { key: 'mic-server-2', label: 'Microphone Server 2' },
  { key: 'timer', label: 'Timer' },
  { key: 'microphone-adjuster', label: 'Adjuster' },
  { key: 'laptop-operator', label: 'Laptop Operator' },
  { key: 'sound-operator', label: 'Amplifier/Sounds Operator' },
] as const;

export type TaskSlot = (typeof TASK_SLOTS)[number]['key'];
export type TaskAssignments = Record<TaskSlot, string | null>;

export const SLOT_ALLOWED_STANDINGS: Record<TaskSlot, readonly PublisherStanding[]> = {
  'mic-server-1': ['ministerial-servant', 'baptized', 'unbaptized'],
  'mic-server-2': ['ministerial-servant', 'baptized', 'unbaptized'],
  timer: ['ministerial-servant', 'baptized'],
  'microphone-adjuster': ['ministerial-servant', 'baptized'],
  'laptop-operator': ['ministerial-servant', 'baptized'],
  'sound-operator': ['ministerial-servant', 'baptized'],
};

export interface TechnicalScheduleDraft {
  readonly meetingType: TechnicalMeetingType;
  readonly meetingDate: string;
  readonly assignments: TaskAssignments;
}

export interface TechnicalSchedule extends TechnicalScheduleDraft {
  readonly id: string;
  readonly revision: number;
  readonly updatedAt: number;
}

export interface TechnicalCandidate extends Publisher {
  readonly eligible: boolean;
  readonly recommended: boolean;
  readonly reason: string | null;
  readonly nextEligibleDate: string | null;
  readonly softConflicts: readonly SameDayConflict[];
}

export function emptyTaskAssignments(): TaskAssignments {
  return {
    'mic-server-1': null,
    'mic-server-2': null,
    timer: null,
    'microphone-adjuster': null,
    'laptop-operator': null,
    'sound-operator': null,
  };
}

export function isStandingAllowedForSlot(
  standing: PublisherStanding | null | undefined,
  slot: TaskSlot,
): boolean {
  if (!standing) return false;
  return SLOT_ALLOWED_STANDINGS[slot].includes(standing);
}

export function validateTechnicalMeeting(
  meetingType: unknown,
  meetingDate: unknown,
): void {
  if (meetingType !== 'midweek' && meetingType !== 'weekend') {
    throw new Error('Choose Midweek or Weekend.');
  }
  if (!isCalendarDate(meetingDate)) {
    throw new Error('Enter a valid YYYY-MM-DD meeting date.');
  }
}

export function validateTaskAssignments(input: TaskAssignments): TaskAssignments {
  const used = new Set<string>();
  const result = emptyTaskAssignments();
  for (const slot of TASK_SLOTS) {
    const publisherId = input[slot.key] ?? null;
    if (publisherId !== null) {
      if (used.has(publisherId)) {
        throw new Error('A publisher can hold only one task per meeting.');
      }
      used.add(publisherId);
    }
    result[slot.key] = publisherId;
  }
  return result;
}

function taskKind(slot: TaskSlot): string {
  return slot.startsWith('mic-server-') ? 'microphones' : slot;
}

export function evaluateTechnicalCandidate(
  publisher: Publisher,
  meetingType: TechnicalMeetingType,
  meetingDate: string,
  slot: TaskSlot,
  allSchedules: readonly TechnicalSchedule[],
  currentDraft: TaskAssignments,
  softConflicts: readonly SameDayConflict[] = [],
): TechnicalCandidate {
  validateTechnicalMeeting(meetingType, meetingDate);
  const targetDay = dayNumber(meetingDate);

  const otherSlotInDraft = TASK_SLOTS.find(
    (item) => item.key !== slot && currentDraft[item.key] === publisher.id,
  );

  const savedAssignments = allSchedules.flatMap((schedule) =>
    TASK_SLOTS.filter((task) => schedule.assignments[task.key] === publisher.id)
      .filter(
        (task) =>
          !(
            schedule.meetingType === meetingType &&
            schedule.meetingDate === meetingDate &&
            task.key === slot
          ),
      )
      .map((task) => ({ day: dayNumber(schedule.meetingDate), slot: task.key })),
  );

  const cooldownConflict = savedAssignments.find(
    (item) => Math.abs(item.day - targetDay) < 7,
  );

  const previous = savedAssignments
    .filter((item) => item.day < targetDay)
    .sort((a, b) => b.day - a.day)[0];

  const isBrother = publisher.gender !== 'sister';
  const roleAllowed = isBrother && isStandingAllowedForSlot(publisher.standing, slot);
  const slotLabel = TASK_SLOTS.find((item) => item.key === slot)?.label ?? slot;

  let nextDay = targetDay;
  for (const item of [...savedAssignments].sort((a, b) => a.day - b.day)) {
    if (Math.abs(item.day - nextDay) < 7) {
      nextDay = item.day + 7;
    }
  }

  const eligible =
    publisher.isActive && roleAllowed && !otherSlotInDraft && !cooldownConflict;
  const recommended =
    eligible && (!previous || taskKind(previous.slot) !== taskKind(slot));

  let reason: string | null = null;
  if (!publisher.isActive) {
    reason = 'Publisher is inactive.';
  } else if (!isBrother) {
    reason = `Only brothers can be assigned to ${slotLabel}.`;
  } else if (!publisher.standing) {
    reason = `Set standing in Publishers tab before assigning to ${slotLabel}.`;
  } else if (!roleAllowed) {
    reason = `${publisherStandingLabel(publisher.standing) ?? 'This standing'} cannot be assigned to ${slotLabel}.`;
  } else if (otherSlotInDraft) {
    reason = `Already assigned to ${otherSlotInDraft.label} in this meeting.`;
  } else if (cooldownConflict) {
    reason = `Assigned on ${dateFromDay(cooldownConflict.day)}. Seven days are required between tasks.`;
  }

  return {
    ...publisher,
    eligible,
    recommended,
    reason,
    nextEligibleDate: publisher.isActive && roleAllowed ? dateFromDay(nextDay) : null,
    softConflicts,
  };
}
