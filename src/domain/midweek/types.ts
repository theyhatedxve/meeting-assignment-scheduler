import { MIDWEEK_DEFAULT_PART_TITLES } from '../../constants/meetingStrings';
import { addDays, createId, dayNumber } from '../common/dates';
import type { WolLanguage } from '../imports/wolParser';

export type MidweekSection = 'treasures' | 'ministry' | 'living';
export type MidweekHall = 'main' | 'aux';
export type SpecialEventType = 'none' | 'co-visit' | 'assembly' | 'memorial';

export const SPECIAL_EVENT_OPTIONS = [
  { key: 'none', label: 'Normal' },
  { key: 'co-visit', label: 'CO Visit' },
  { key: 'assembly', label: 'Assembly' },
  { key: 'memorial', label: 'Memorial' },
] as const;

export const MIDWEEK_SECTION_LABELS: Record<MidweekSection, string> = {
  treasures: "Treasures from God's Word",
  ministry: 'Apply Yourself to the Field Ministry',
  living: 'Living as Christians',
};

export interface MidweekPart {
  readonly id: string;
  readonly section: MidweekSection;
  readonly hall: MidweekHall;
  readonly sortOrder: number;
  readonly title: string;
  readonly durationMinutes: number;
  readonly studyPoint: string | null;
  readonly primaryPublisherId: string | null;
  readonly assistantPublisherId: string | null;
  readonly isStudentPart: boolean;
}

export interface MidweekMeeting {
  readonly id: string;
  readonly weekStartDate: string; // Monday YYYY-MM-DD
  readonly meetingDate: string;   // Actual meeting day YYYY-MM-DD
  readonly weeklyBibleReading: string;
  readonly openingSong: string;
  readonly middleSong: string;
  readonly closingSong: string;
  readonly chairmanPublisherId: string | null;
  readonly auxCounselorPublisherId: string | null;
  readonly openingPrayerPublisherId: string | null;
  readonly closingPrayerPublisherId: string | null;
  readonly specialEvent: SpecialEventType;
  readonly notes: string | null;
  readonly parts: readonly MidweekPart[];
  readonly updatedAt: number;
}

export interface S89SlipData {
  readonly partId: string;
  readonly meetingDate: string;
  readonly hallLabel: string;
  readonly partTitle: string;
  readonly studyPoint: string | null;
  readonly studentName: string;
  readonly assistantName: string | null;
}

export function mondayOfWeek(date: string): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const jsDay = parsed.getUTCDay(); // 0=Sun..6=Sat
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return addDays(date, -(isoDay - 1));
}

export function meetingDateForWeek(weekStartMonday: string, midweekIsoDay: number): string {
  const offset = Math.max(0, Math.min(4, midweekIsoDay - 1));
  return addDays(weekStartMonday, offset);
}

function makePart(
  section: MidweekSection,
  hall: MidweekHall,
  sortOrder: number,
  title: string,
  durationMinutes: number,
  isStudentPart: boolean,
): MidweekPart {
  return {
    id: createId('mp'),
    section,
    hall,
    sortOrder,
    title,
    durationMinutes,
    studyPoint: null,
    primaryPublisherId: null,
    assistantPublisherId: null,
    isStudentPart,
  };
}

export function createDefaultMidweekParts(
  hall: MidweekHall = 'main',
  language: WolLanguage = 'en',
): MidweekPart[] {
  const t = MIDWEEK_DEFAULT_PART_TITLES[language];
  if (hall === 'aux') {
    return [
      makePart('treasures', 'aux', 1, t.bibleReading, 4, true),
      makePart('ministry', 'aux', 2, t.startingConversation, 3, true),
      makePart('ministry', 'aux', 3, t.followingUp, 4, true),
    ];
  }

  return [
    makePart('treasures', 'main', 1, t.treasuresTalk, 10, false),
    makePart('treasures', 'main', 2, t.spiritualGems, 10, false),
    makePart('treasures', 'main', 3, t.bibleReading, 4, true),
    makePart('ministry', 'main', 4, t.startingConversation, 3, true),
    makePart('ministry', 'main', 5, t.followingUp, 4, true),
    makePart('ministry', 'main', 6, t.explainingBeliefs, 5, true),
    makePart('living', 'main', 7, t.localNeeds, 15, false),
    makePart('living', 'main', 8, t.congregationBibleStudy, 30, false),
  ];
}

export function createNewMidweekPart(
  section: MidweekSection,
  hall: MidweekHall,
  sortOrder: number,
): MidweekPart {
  return {
    id: createId('mp'),
    section,
    hall: section === 'living' ? 'main' : hall,
    sortOrder,
    title: section === 'ministry' ? 'Student Part' : 'Meeting Part',
    durationMinutes: section === 'ministry' ? 4 : 10,
    studyPoint: null,
    primaryPublisherId: null,
    assistantPublisherId: null,
    isStudentPart: section === 'ministry',
  };
}

export function createEmptyMidweekMeeting(
  weekStartDate: string,
  midweekIsoDay: number,
  includeAuxClass: boolean,
  language: WolLanguage = 'en',
): MidweekMeeting {
  const parts = includeAuxClass
    ? [
        ...createDefaultMidweekParts('main', language),
        ...createDefaultMidweekParts('aux', language),
      ]
    : createDefaultMidweekParts('main', language);

  return {
    id: createId('mw'),
    weekStartDate,
    meetingDate: meetingDateForWeek(weekStartDate, midweekIsoDay),
    weeklyBibleReading: '',
    openingSong: '',
    middleSong: '',
    closingSong: '',
    chairmanPublisherId: null,
    auxCounselorPublisherId: null,
    openingPrayerPublisherId: null,
    closingPrayerPublisherId: null,
    specialEvent: 'none',
    notes: null,
    parts,
    updatedAt: Date.now(),
  };
}

export function buildS89Slips(
  meeting: MidweekMeeting,
  nameById: ReadonlyMap<string, string>,
): S89SlipData[] {
  if (meeting.specialEvent === 'assembly') return [];
  return meeting.parts
    .filter((part) => part.isStudentPart)
    .map((part) => ({
      partId: part.id,
      meetingDate: meeting.meetingDate,
      hallLabel: part.hall === 'aux' ? 'Auxiliary Classroom 1' : 'Main Hall',
      partTitle: part.title,
      studyPoint: part.studyPoint,
      studentName: part.primaryPublisherId
        ? nameById.get(part.primaryPublisherId) ?? 'Not assigned'
        : 'Not assigned',
      assistantName: part.assistantPublisherId
        ? nameById.get(part.assistantPublisherId) ?? null
        : null,
    }));
}

export function weeksInMonth(year: number, monthIndex0: number): string[] {
  const firstDay = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-01`;
  let cursor = mondayOfWeek(firstDay);
  const weeks: string[] = [];
  const nextMonth = monthIndex0 === 11 ? `${year + 1}-01-01` : `${year}-${String(monthIndex0 + 2).padStart(2, '0')}-01`;
  const limitDay = dayNumber(nextMonth);

  while (dayNumber(cursor) < limitDay) {
    if (cursor.slice(0, 7) === firstDay.slice(0, 7) || addDays(cursor, 6).slice(0, 7) === firstDay.slice(0, 7)) {
      weeks.push(cursor);
    }
    cursor = addDays(cursor, 7);
  }
  return weeks;
}
