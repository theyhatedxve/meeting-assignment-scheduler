import { createId, isCalendarDate } from '../common/dates';
import type { SpecialEventType } from '../midweek/types';

export interface WeekendMeeting {
  readonly id: string;
  readonly meetingDate: string;
  readonly specialEvent: SpecialEventType;
  readonly chairmanPublisherId: string | null;
  readonly openingSong: string;
  readonly openingPrayerPublisherId: string | null;
  readonly publicTalkTheme: string;
  readonly publicTalkOutlineNo: string;
  readonly speakerPublisherId: string | null;
  readonly visitingSpeakerName: string | null;
  readonly visitingCongregation: string | null;
  readonly middleSong: string;
  readonly wtStudyTitle: string;
  readonly wtConductorPublisherId: string | null;
  readonly wtReaderPublisherId: string | null;
  readonly closingSong: string;
  readonly closingPrayerPublisherId: string | null;
  readonly notes: string | null;
  readonly updatedAt: number;
}

export function createEmptyWeekendMeeting(meetingDate: string): WeekendMeeting {
  return {
    id: createId('wk'),
    meetingDate,
    specialEvent: 'none',
    chairmanPublisherId: null,
    openingSong: '',
    openingPrayerPublisherId: null,
    publicTalkTheme: '',
    publicTalkOutlineNo: '',
    speakerPublisherId: null,
    visitingSpeakerName: null,
    visitingCongregation: null,
    middleSong: '',
    wtStudyTitle: '',
    wtConductorPublisherId: null,
    wtReaderPublisherId: null,
    closingSong: '',
    closingPrayerPublisherId: null,
    notes: null,
    updatedAt: Date.now(),
  };
}

/**
 * Enforces exclusivity between a local speaker and a visiting speaker.
 */
export function normalizeWeekendMeeting(meeting: WeekendMeeting): WeekendMeeting {
  if (!isCalendarDate(meeting.meetingDate)) {
    throw new Error('Enter a valid YYYY-MM-DD weekend meeting date.');
  }
  const hasVisiting = Boolean(meeting.visitingSpeakerName?.trim());
  return {
    ...meeting,
    openingPrayerPublisherId: meeting.chairmanPublisherId,
    openingSong: meeting.openingSong.trim(),
    middleSong: meeting.middleSong.trim(),
    closingSong: meeting.closingSong.trim(),
    publicTalkTheme: meeting.publicTalkTheme.trim(),
    publicTalkOutlineNo: meeting.publicTalkOutlineNo.trim(),
    wtStudyTitle: meeting.wtStudyTitle.trim(),
    speakerPublisherId: hasVisiting ? null : meeting.speakerPublisherId,
    visitingSpeakerName: hasVisiting ? meeting.visitingSpeakerName!.trim() : null,
    visitingCongregation: hasVisiting ? meeting.visitingCongregation?.trim() || null : null,
    notes: meeting.notes?.trim() || null,
  };
}
