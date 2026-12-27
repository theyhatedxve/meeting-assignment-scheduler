import { MIDWEEK_DEFAULT_PART_TITLES } from '../../constants/meetingStrings';
import type { WolLanguage } from '../imports/wolParser';
import type {
  MidweekMeeting,
  MidweekPart,
  SpecialEventType,
} from '../midweek/types';
import type { WeekendMeeting } from '../weekend/types';

export interface CoVisitDetails {
  readonly circuitOverseerName: string;
  readonly serviceTalkTheme: string;
}

const META_PREFIX = '[CO_VISIT]';
const META_SUFFIX = '[/CO_VISIT]';

export const EMPTY_CO_VISIT_DETAILS: CoVisitDetails = {
  circuitOverseerName: '',
  serviceTalkTheme: '',
};

export function parseCoVisitDetails(notes: string | null | undefined): CoVisitDetails {
  if (!notes) return EMPTY_CO_VISIT_DETAILS;
  const start = notes.indexOf(META_PREFIX);
  const end = notes.indexOf(META_SUFFIX);
  if (start === -1 || end === -1 || end <= start) {
    return EMPTY_CO_VISIT_DETAILS;
  }
  const raw = notes.slice(start + META_PREFIX.length, end).trim();
  try {
    const parsed = JSON.parse(raw) as Partial<CoVisitDetails>;
    return {
      circuitOverseerName:
        typeof parsed.circuitOverseerName === 'string'
          ? parsed.circuitOverseerName
          : '',
      serviceTalkTheme:
        typeof parsed.serviceTalkTheme === 'string'
          ? parsed.serviceTalkTheme
          : '',
    };
  } catch {
    return EMPTY_CO_VISIT_DETAILS;
  }
}

export function stripCoVisitMeta(notes: string | null | undefined): string {
  if (!notes) return '';
  const start = notes.indexOf(META_PREFIX);
  const end = notes.indexOf(META_SUFFIX);
  if (start === -1 || end === -1 || end <= start) return notes.trim();
  const before = notes.slice(0, start).trim();
  const after = notes.slice(end + META_SUFFIX.length).trim();
  return [before, after].filter(Boolean).join('\n');
}

export function withCoVisitDetails(
  notes: string | null | undefined,
  details: CoVisitDetails,
): string | null {
  const plain = stripCoVisitMeta(notes);
  const clean: CoVisitDetails = {
    circuitOverseerName: details.circuitOverseerName.trim(),
    serviceTalkTheme: details.serviceTalkTheme.trim(),
  };
  const hasAny = Boolean(clean.circuitOverseerName || clean.serviceTalkTheme);
  if (!hasAny) return plain || null;
  const block = `${META_PREFIX}${JSON.stringify(clean)}${META_SUFFIX}`;
  return plain ? `${block}\n${plain}` : block;
}

export function isCbsPartTitle(title: string): boolean {
  return /congregation bible study|bible study|pag-aram han kongregasyon/i.test(
    title,
  );
}

export function isCoServiceTalkPartTitle(title: string): boolean {
  return /service talk|pahayag ha pag-alagad|circuit overseer/i.test(title);
}

export function formatMidweekServiceTalkTitle(
  theme: string,
  language: WolLanguage = 'en',
): string {
  const prefix =
    language === 'war'
      ? '1st Pahayag ha Pag-alagad'
      : '1st Service Talk';
  const clean = theme.trim();
  return clean ? `${prefix}: ${clean}` : `${prefix} (Circuit Overseer)`;
}

/**
 * Transitions a Midweek meeting when changing specialEvent:
 * - Entering 'co-visit': replaces Congregation Bible Study with the 30-min CO 1st Service Talk.
 * - Leaving 'co-visit': restores Congregation Bible Study (30 min).
 */
export function applyMidweekSpecialEvent(
  meeting: MidweekMeeting,
  nextEvent: SpecialEventType,
  language: WolLanguage = 'en',
): MidweekMeeting {
  const details = parseCoVisitDetails(meeting.notes);
  const cbsDefaultTitle = MIDWEEK_DEFAULT_PART_TITLES[language].congregationBibleStudy;

  let nextParts: readonly MidweekPart[] = meeting.parts;

  if (nextEvent === 'co-visit' && meeting.specialEvent !== 'co-visit') {
    const serviceTalkTitle = formatMidweekServiceTalkTitle(
      details.serviceTalkTheme,
      language,
    );
    let replaced = false;
    nextParts = meeting.parts.map((part) => {
      if (part.section === 'living' && isCbsPartTitle(part.title)) {
        replaced = true;
        return {
          ...part,
          title: serviceTalkTitle,
          durationMinutes: 30,
          primaryPublisherId: null,
          assistantPublisherId: null,
          isStudentPart: false,
        };
      }
      return part;
    });
    if (!replaced) {
      const livingParts = nextParts.filter((p) => p.section === 'living');
      const lastLiving = livingParts[livingParts.length - 1];
      if (lastLiving) {
        nextParts = nextParts.map((part) =>
          part.id === lastLiving.id
            ? {
                ...part,
                title: serviceTalkTitle,
                durationMinutes: 30,
                primaryPublisherId: null,
                assistantPublisherId: null,
                isStudentPart: false,
              }
            : part,
        );
      }
    }
  } else if (meeting.specialEvent === 'co-visit' && nextEvent !== 'co-visit') {
    nextParts = meeting.parts.map((part) => {
      if (part.section === 'living' && isCoServiceTalkPartTitle(part.title)) {
        return {
          ...part,
          title: cbsDefaultTitle,
          durationMinutes: 30,
        };
      }
      return part;
    });
  }

  return {
    ...meeting,
    specialEvent: nextEvent,
    parts: nextParts,
  };
}

/**
 * Updates the CO Visit details on a Midweek meeting and keeps the 1st Service Talk part title in sync.
 */
export function updateMidweekCoVisitDetails(
  meeting: MidweekMeeting,
  details: CoVisitDetails,
  language: WolLanguage = 'en',
): MidweekMeeting {
  const serviceTalkTitle = formatMidweekServiceTalkTitle(
    details.serviceTalkTheme,
    language,
  );
  const nextParts = meeting.parts.map((part) => {
    if (
      part.section === 'living' &&
      (isCoServiceTalkPartTitle(part.title) || isCbsPartTitle(part.title))
    ) {
      return {
        ...part,
        title: serviceTalkTitle,
        durationMinutes: 30,
      };
    }
    return part;
  });

  return {
    ...meeting,
    notes: withCoVisitDetails(meeting.notes, details),
    parts: nextParts,
  };
}

/**
 * Transitions a Weekend meeting when changing specialEvent:
 * - Entering 'co-visit': switches speaker to visiting mode with Circuit Overseer designation.
 */
export function applyWeekendSpecialEvent(
  meeting: WeekendMeeting,
  nextEvent: SpecialEventType,
): WeekendMeeting {
  if (nextEvent === 'co-visit' && meeting.specialEvent !== 'co-visit') {
    const details = parseCoVisitDetails(meeting.notes);
    const coName =
      details.circuitOverseerName ||
      meeting.visitingSpeakerName ||
      'Circuit Overseer';
    return {
      ...meeting,
      specialEvent: nextEvent,
      speakerPublisherId: null,
      visitingSpeakerName: coName,
      visitingCongregation: 'Circuit Overseer',
      notes: withCoVisitDetails(meeting.notes, {
        ...details,
        circuitOverseerName:
          coName === 'Circuit Overseer' ? '' : coName,
      }),
    };
  }
  return {
    ...meeting,
    specialEvent: nextEvent,
  };
}

/**
 * Updates CO Visit details on a Weekend meeting and keeps the visiting speaker in sync.
 */
export function updateWeekendCoVisitDetails(
  meeting: WeekendMeeting,
  details: CoVisitDetails,
): WeekendMeeting {
  const coName = details.circuitOverseerName.trim();
  return {
    ...meeting,
    speakerPublisherId: null,
    visitingSpeakerName: coName || 'Circuit Overseer',
    visitingCongregation: 'Circuit Overseer',
    notes: withCoVisitDetails(meeting.notes, details),
  };
}
