import { createId } from '../../domain/common/dates';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import type {
  MidweekHall,
  MidweekMeeting,
  MidweekPart,
  MidweekSection,
  SpecialEventType,
} from '../../domain/midweek/types';
import { TASK_SLOTS } from '../../domain/technical/assignments';
import { getDatabase } from '../database';

interface MidweekRow {
  id: string;
  week_start_date: string;
  meeting_date: string;
  weekly_bible_reading: string;
  opening_song: string;
  middle_song: string;
  closing_song: string;
  chairman_publisher_id: string | null;
  aux_counselor_publisher_id: string | null;
  opening_prayer_publisher_id: string | null;
  closing_prayer_publisher_id: string | null;
  special_event: SpecialEventType;
  notes: string | null;
  updated_at: number;
}

interface MidweekPartRow {
  id: string;
  midweek_meeting_id: string;
  section: MidweekSection;
  hall: MidweekHall;
  sort_order: number;
  title: string;
  duration_minutes: number;
  study_point: string | null;
  primary_publisher_id: string | null;
  assistant_publisher_id: string | null;
  is_student_part: number;
}

function mapPart(row: MidweekPartRow): MidweekPart {
  return {
    id: row.id,
    section: row.section,
    hall: row.hall,
    sortOrder: row.sort_order,
    title: row.title,
    durationMinutes: row.duration_minutes,
    studyPoint: row.study_point,
    primaryPublisherId: row.primary_publisher_id,
    assistantPublisherId: row.assistant_publisher_id,
    isStudentPart: row.is_student_part === 1,
  };
}

function mapMeeting(row: MidweekRow, parts: MidweekPart[]): MidweekMeeting {
  return {
    id: row.id,
    weekStartDate: row.week_start_date,
    meetingDate: row.meeting_date,
    weeklyBibleReading: row.weekly_bible_reading,
    openingSong: row.opening_song,
    middleSong: row.middle_song,
    closingSong: row.closing_song,
    chairmanPublisherId: row.chairman_publisher_id,
    auxCounselorPublisherId: row.aux_counselor_publisher_id,
    openingPrayerPublisherId: row.opening_prayer_publisher_id,
    closingPrayerPublisherId: row.closing_prayer_publisher_id,
    specialEvent: row.special_event,
    notes: row.notes,
    parts,
    updatedAt: row.updated_at,
  };
}

export async function loadMidweekMeetingByWeek(
  weekStartDate: string,
): Promise<MidweekMeeting | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<MidweekRow>(
    'SELECT * FROM midweek_meetings WHERE week_start_date = ?',
    [weekStartDate],
  );
  if (!row) return null;

  const partRows = await db.getAllAsync<MidweekPartRow>(
    'SELECT * FROM midweek_parts WHERE midweek_meeting_id = ? ORDER BY sort_order ASC',
    [row.id],
  );
  return mapMeeting(row, partRows.map(mapPart));
}

export async function listMidweekMeetingsByWeeks(
  weekStartDates: readonly string[],
): Promise<MidweekMeeting[]> {
  if (weekStartDates.length === 0) return [];
  const results: MidweekMeeting[] = [];
  for (const week of weekStartDates) {
    const meeting = await loadMidweekMeetingByWeek(week);
    if (meeting) results.push(meeting);
  }
  return results;
}

export async function saveMidweekMeeting(
  meeting: MidweekMeeting,
): Promise<MidweekMeeting> {
  const db = await getDatabase();
  const now = Date.now();
  let meetingId = meeting.id || createId('mw');

  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM midweek_meetings WHERE week_start_date = ?',
      [meeting.weekStartDate],
    );
    if (existing) {
      meetingId = existing.id;
      await db.runAsync(
        `UPDATE midweek_meetings
            SET meeting_date = ?, weekly_bible_reading = ?, opening_song = ?,
                middle_song = ?, closing_song = ?, chairman_publisher_id = ?,
                aux_counselor_publisher_id = ?, opening_prayer_publisher_id = ?,
                closing_prayer_publisher_id = ?, special_event = ?, notes = ?, updated_at = ?
          WHERE id = ?`,
        [
          meeting.meetingDate,
          meeting.weeklyBibleReading.trim(),
          meeting.openingSong.trim(),
          meeting.middleSong.trim(),
          meeting.closingSong.trim(),
          meeting.chairmanPublisherId,
          meeting.auxCounselorPublisherId,
          meeting.openingPrayerPublisherId,
          meeting.closingPrayerPublisherId,
          meeting.specialEvent,
          meeting.notes?.trim() || null,
          now,
          meetingId,
        ],
      );
      await db.runAsync(
        'DELETE FROM midweek_parts WHERE midweek_meeting_id = ?',
        [meetingId],
      );
    } else {
      await db.runAsync(
        `INSERT INTO midweek_meetings
          (id, week_start_date, meeting_date, weekly_bible_reading, opening_song, middle_song,
           closing_song, chairman_publisher_id, aux_counselor_publisher_id,
           opening_prayer_publisher_id, closing_prayer_publisher_id, special_event, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          meetingId,
          meeting.weekStartDate,
          meeting.meetingDate,
          meeting.weeklyBibleReading.trim(),
          meeting.openingSong.trim(),
          meeting.middleSong.trim(),
          meeting.closingSong.trim(),
          meeting.chairmanPublisherId,
          meeting.auxCounselorPublisherId,
          meeting.openingPrayerPublisherId,
          meeting.closingPrayerPublisherId,
          meeting.specialEvent,
          meeting.notes?.trim() || null,
          now,
        ],
      );
    }

    for (let i = 0; i < meeting.parts.length; i += 1) {
      const part = meeting.parts[i]!;
      await db.runAsync(
        `INSERT INTO midweek_parts
          (id, midweek_meeting_id, section, hall, sort_order, title, duration_minutes,
           study_point, primary_publisher_id, assistant_publisher_id, is_student_part)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          part.id || createId('mp'),
          meetingId,
          part.section,
          part.hall,
          i + 1,
          part.title.trim() || 'Untitled Part',
          part.durationMinutes,
          part.studyPoint?.trim() || null,
          part.primaryPublisherId,
          part.assistantPublisherId,
          part.isStudentPart ? 1 : 0,
        ],
      );
    }
  });

  return { ...meeting, id: meetingId, updatedAt: now };
}

export async function listMidweekLastAssignedDates(): Promise<Map<string, string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ pub_id: string; last_date: string }>(
    `SELECT pub_id, MAX(meeting_date) AS last_date FROM (
       SELECT primary_publisher_id AS pub_id, mm.meeting_date
         FROM midweek_parts mp JOIN midweek_meetings mm ON mm.id = mp.midweek_meeting_id
        WHERE primary_publisher_id IS NOT NULL
       UNION ALL
       SELECT assistant_publisher_id AS pub_id, mm.meeting_date
         FROM midweek_parts mp JOIN midweek_meetings mm ON mm.id = mp.midweek_meeting_id
        WHERE assistant_publisher_id IS NOT NULL
       UNION ALL
       SELECT chairman_publisher_id AS pub_id, meeting_date FROM midweek_meetings WHERE chairman_publisher_id IS NOT NULL
       UNION ALL
       SELECT aux_counselor_publisher_id AS pub_id, meeting_date FROM midweek_meetings WHERE aux_counselor_publisher_id IS NOT NULL
       UNION ALL
       SELECT opening_prayer_publisher_id AS pub_id, meeting_date FROM midweek_meetings WHERE opening_prayer_publisher_id IS NOT NULL
       UNION ALL
       SELECT closing_prayer_publisher_id AS pub_id, meeting_date FROM midweek_meetings WHERE closing_prayer_publisher_id IS NOT NULL
     ) GROUP BY pub_id`,
  );
  return new Map(rows.map((r) => [r.pub_id, r.last_date]));
}

export async function listTechnicalAssignmentsOnDate(
  meetingDate: string,
): Promise<DatedAssignmentRef[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ display_name: string; slot_key: string }>(
    `SELECT p.display_name, ta.slot_key
       FROM technical_assignments ta
       JOIN technical_schedules ts ON ts.id = ta.schedule_id
       JOIN publishers p ON p.id = ta.publisher_id
      WHERE ts.meeting_date = ?`,
    [meetingDate],
  );
  const labelBySlot = new Map<string, string>(TASK_SLOTS.map((s) => [s.key, s.label]));
  return rows.map((row) => ({
    source: 'technical',
    meetingDate,
    displayName: row.display_name,
    partLabel: labelBySlot.get(row.slot_key) ?? row.slot_key,
  }));
}
