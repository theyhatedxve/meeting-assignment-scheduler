import { addDays, createId, dayNumber } from '../common/dates';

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

export function createDefaultMidweekParts(hall: MidweekHall = 'main'): MidweekPart[] {
  if (hall === 'aux') {
    return [
      {
        id: createId('mp'),
        section: 'treasures',
        hall: 'aux',
        sortOrder: 1,
        title: 'Bible Reading',
        durationMinutes: 4,
        studyPoint: null,
        primaryPublisherId: null,
        assistantPublisherId: null,
        isStudentPart: true,
      },
      {
        id: createId('mp'),
        section: 'ministry',
        hall: 'aux',
        sortOrder: 2,
        title: 'Starting a Conversation',
        durationMinutes: 3,
        studyPoint: null,
        primaryPublisherId: null,
        assistantPublisherId: null,
        isStudentPart: true,
      },
      {
        id: createId('mp'),
        section: 'ministry',
        hall: 'aux',
        sortOrder: 3,
        title: 'Following Up',
        durationMinutes: 4,
        studyPoint: null,
        primaryPublisherId: null,
        assistantPublisherId: null,
        isStudentPart: true,
      },
    ];
  }

  return [
    {
      id: createId('mp'),
      section: 'treasures',
      hall: 'main',
      sortOrder: 1,
      title: "Treasures from God's Word Talk",
      durationMinutes: 10,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: false,
    },
    {
      id: createId('mp'),
      section: 'treasures',
      hall: 'main',
      sortOrder: 2,
      title: 'Spiritual Gems',
      durationMinutes: 10,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: false,
    },
    {
      id: createId('mp'),
      section: 'treasures',
      hall: 'main',
      sortOrder: 3,
      title: 'Bible Reading',
      durationMinutes: 4,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: true,
    },
    {
      id: createId('mp'),
      section: 'ministry',
      hall: 'main',
      sortOrder: 4,
      title: 'Starting a Conversation',
      durationMinutes: 3,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: true,
    },
    {
      id: createId('mp'),
      section: 'ministry',
      hall: 'main',
      sortOrder: 5,
      title: 'Following Up',
      durationMinutes: 4,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: true,
    },
    {
      id: createId('mp'),
      section: 'ministry',
      hall: 'main',
      sortOrder: 6,
      title: 'Explaining Your Beliefs',
      durationMinutes: 5,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: true,
    },
    {
      id: createId('mp'),
      section: 'living',
      hall: 'main',
      sortOrder: 7,
      title: 'Local Needs / Living as Christians Part',
      durationMinutes: 15,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: false,
    },
    {
      id: createId('mp'),
      section: 'living',
      hall: 'main',
      sortOrder: 8,
      title: 'Congregation Bible Study',
      durationMinutes: 30,
      studyPoint: null,
      primaryPublisherId: null,
      assistantPublisherId: null,
      isStudentPart: false,
    },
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
): MidweekMeeting {
  const parts = includeAuxClass
    ? [...createDefaultMidweekParts('main'), ...createDefaultMidweekParts('aux')]
    : createDefaultMidweekParts('main');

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
