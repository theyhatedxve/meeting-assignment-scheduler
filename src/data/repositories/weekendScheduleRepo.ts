import { createId } from '../../domain/common/dates';
import type { SpecialEventType } from '../../domain/midweek/types';
import {
  normalizeWeekendMeeting,
  type WeekendMeeting,
} from '../../domain/weekend/types';
import { getDatabase } from '../database';

interface WeekendRow {
  id: string;
  meeting_date: string;
  special_event: SpecialEventType;
  chairman_publisher_id: string | null;
  opening_song: string;
  opening_prayer_publisher_id: string | null;
  public_talk_theme: string;
  public_talk_outline_no: string;
  speaker_publisher_id: string | null;
  visiting_speaker_name: string | null;
  visiting_congregation: string | null;
  middle_song: string;
  wt_study_title: string;
  wt_conductor_publisher_id: string | null;
  wt_reader_publisher_id: string | null;
  closing_song: string;
  closing_prayer_publisher_id: string | null;
  notes: string | null;
  updated_at: number;
}

function mapRow(row: WeekendRow): WeekendMeeting {
  return {
    id: row.id,
    meetingDate: row.meeting_date,
    specialEvent: row.special_event,
    chairmanPublisherId: row.chairman_publisher_id,
    openingSong: row.opening_song,
    openingPrayerPublisherId: row.opening_prayer_publisher_id,
    publicTalkTheme: row.public_talk_theme,
    publicTalkOutlineNo: row.public_talk_outline_no,
    speakerPublisherId: row.speaker_publisher_id,
    visitingSpeakerName: row.visiting_speaker_name,
    visitingCongregation: row.visiting_congregation,
    middleSong: row.middle_song,
    wtStudyTitle: row.wt_study_title,
    wtConductorPublisherId: row.wt_conductor_publisher_id,
    wtReaderPublisherId: row.wt_reader_publisher_id,
    closingSong: row.closing_song,
    closingPrayerPublisherId: row.closing_prayer_publisher_id,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}

export async function loadWeekendMeeting(
  meetingDate: string,
): Promise<WeekendMeeting | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<WeekendRow>(
    'SELECT * FROM weekend_meetings WHERE meeting_date = ?',
    [meetingDate],
  );
  return row ? mapRow(row) : null;
}

export async function saveWeekendMeeting(
  draft: WeekendMeeting,
): Promise<WeekendMeeting> {
  const clean = normalizeWeekendMeeting(draft);
  const db = await getDatabase();
  const now = Date.now();

  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM weekend_meetings WHERE meeting_date = ?',
    [clean.meetingDate],
  );
  const id = existing?.id ?? (clean.id || createId('wk'));

  if (existing) {
    await db.runAsync(
      `UPDATE weekend_meetings
          SET special_event = ?, chairman_publisher_id = ?, opening_song = ?,
              opening_prayer_publisher_id = ?, public_talk_theme = ?, public_talk_outline_no = ?,
              speaker_publisher_id = ?, visiting_speaker_name = ?, visiting_congregation = ?,
              middle_song = ?, wt_study_title = ?, wt_conductor_publisher_id = ?,
              wt_reader_publisher_id = ?, closing_song = ?, closing_prayer_publisher_id = ?,
              notes = ?, updated_at = ?
        WHERE id = ?`,
      [
        clean.specialEvent,
        clean.chairmanPublisherId,
        clean.openingSong,
        clean.openingPrayerPublisherId,
        clean.publicTalkTheme,
        clean.publicTalkOutlineNo,
        clean.speakerPublisherId,
        clean.visitingSpeakerName,
        clean.visitingCongregation,
        clean.middleSong,
        clean.wtStudyTitle,
        clean.wtConductorPublisherId,
        clean.wtReaderPublisherId,
        clean.closingSong,
        clean.closingPrayerPublisherId,
        clean.notes,
        now,
        id,
      ],
    );
  } else {
    await db.runAsync(
      `INSERT INTO weekend_meetings
        (id, meeting_date, special_event, chairman_publisher_id, opening_song,
         opening_prayer_publisher_id, public_talk_theme, public_talk_outline_no,
         speaker_publisher_id, visiting_speaker_name, visiting_congregation,
         middle_song, wt_study_title, wt_conductor_publisher_id, wt_reader_publisher_id,
         closing_song, closing_prayer_publisher_id, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        clean.meetingDate,
        clean.specialEvent,
        clean.chairmanPublisherId,
        clean.openingSong,
        clean.openingPrayerPublisherId,
        clean.publicTalkTheme,
        clean.publicTalkOutlineNo,
        clean.speakerPublisherId,
        clean.visitingSpeakerName,
        clean.visitingCongregation,
        clean.middleSong,
        clean.wtStudyTitle,
        clean.wtConductorPublisherId,
        clean.wtReaderPublisherId,
        clean.closingSong,
        clean.closingPrayerPublisherId,
        clean.notes,
        now,
      ],
    );
  }

  return { ...clean, id, updatedAt: now };
}

export async function listWeekendLastAssignedDates(): Promise<Map<string, string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ pub_id: string; last_date: string }>(
    `SELECT pub_id, MAX(meeting_date) AS last_date FROM (
       SELECT chairman_publisher_id AS pub_id, meeting_date FROM weekend_meetings WHERE chairman_publisher_id IS NOT NULL
       UNION ALL
       SELECT speaker_publisher_id AS pub_id, meeting_date FROM weekend_meetings WHERE speaker_publisher_id IS NOT NULL
       UNION ALL
       SELECT wt_conductor_publisher_id AS pub_id, meeting_date FROM weekend_meetings WHERE wt_conductor_publisher_id IS NOT NULL
       UNION ALL
       SELECT wt_reader_publisher_id AS pub_id, meeting_date FROM weekend_meetings WHERE wt_reader_publisher_id IS NOT NULL
       UNION ALL
       SELECT opening_prayer_publisher_id AS pub_id, meeting_date FROM weekend_meetings WHERE opening_prayer_publisher_id IS NOT NULL
       UNION ALL
       SELECT closing_prayer_publisher_id AS pub_id, meeting_date FROM weekend_meetings WHERE closing_prayer_publisher_id IS NOT NULL
     ) GROUP BY pub_id`,
  );
  return new Map(rows.map((r) => [r.pub_id, r.last_date]));
}
