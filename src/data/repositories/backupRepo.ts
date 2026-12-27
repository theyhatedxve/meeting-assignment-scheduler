import {
  BACKUP_FORMAT_VERSION,
  type BackupArchive,
} from '../../domain/backup/schema';
import { getDatabase } from '../database';
import { validateGroupNumber } from '../../domain/publishers/types';

export async function exportDatabaseSnapshot(): Promise<BackupArchive> {
  const db = await getDatabase();
  const [
    settings,
    publishers,
    technicalSchedules,
    technicalAssignments,
    midweekMeetings,
    midweekParts,
    weekendMeetings,
  ] = await Promise.all([
    db.getFirstAsync<Record<string, unknown>>('SELECT * FROM congregation_settings WHERE id = 1'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM publishers'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM technical_schedules'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM technical_assignments'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM midweek_meetings'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM midweek_parts'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM weekend_meetings'),
  ]);

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: Date.now(),
    settings: settings ?? null,
    publishers,
    technicalSchedules,
    technicalAssignments,
    midweekMeetings,
    midweekParts,
    weekendMeetings,
  };
}

export async function restoreDatabaseSnapshot(
  archive: BackupArchive,
): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM technical_assignments;
      DELETE FROM technical_schedules;
      DELETE FROM midweek_parts;
      DELETE FROM midweek_meetings;
      DELETE FROM weekend_meetings;
      DELETE FROM publishers;
      DELETE FROM congregation_settings;
    `);

    if (archive.settings) {
      const s = archive.settings;
      await db.runAsync(
        `INSERT INTO congregation_settings
          (id, congregation_name, midweek_day, weekend_day, enable_aux_class, theme_mode, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?)`,
        [
          String(s.congregation_name ?? ''),
          Number(s.midweek_day ?? 3),
          Number(s.weekend_day ?? 7),
          Number(s.enable_aux_class ?? 0),
          String(s.theme_mode ?? 'system'),
          Number(s.updated_at ?? Date.now()),
        ],
      );
    }

    for (const p of archive.publishers) {
      await db.runAsync(
        `INSERT INTO publishers
          (id, scope, display_name, normalized_name, gender, standing, group_number, capabilities_json, is_active, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(p.id), String(p.scope), String(p.display_name), String(p.normalized_name),
          String(p.gender ?? 'brother'), p.standing ? String(p.standing) : null,
          validateGroupNumber(p.group_number),
          String(p.capabilities_json ?? '{}'), Number(p.is_active ?? 1),
          p.notes ? String(p.notes) : null, Number(p.created_at ?? Date.now()),
          Number(p.updated_at ?? Date.now()),
        ],
      );
    }

    for (const ts of archive.technicalSchedules) {
      await db.runAsync(
        `INSERT INTO technical_schedules (id, meeting_type, meeting_date, revision, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [String(ts.id), String(ts.meeting_type), String(ts.meeting_date), Number(ts.revision ?? 1), Number(ts.updated_at ?? Date.now())],
      );
    }

    for (const ta of archive.technicalAssignments) {
      await db.runAsync(
        `INSERT INTO technical_assignments (id, schedule_id, slot_key, publisher_id)
         VALUES (?, ?, ?, ?)`,
        [String(ta.id), String(ta.schedule_id), String(ta.slot_key), ta.publisher_id ? String(ta.publisher_id) : null],
      );
    }

    for (const mm of archive.midweekMeetings) {
      await db.runAsync(
        `INSERT INTO midweek_meetings
          (id, week_start_date, meeting_date, weekly_bible_reading, opening_song, middle_song,
           closing_song, chairman_publisher_id, aux_counselor_publisher_id,
           opening_prayer_publisher_id, closing_prayer_publisher_id, special_event, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(mm.id), String(mm.week_start_date), String(mm.meeting_date),
          String(mm.weekly_bible_reading ?? ''), String(mm.opening_song ?? ''),
          String(mm.middle_song ?? ''), String(mm.closing_song ?? ''),
          mm.chairman_publisher_id ? String(mm.chairman_publisher_id) : null,
          mm.aux_counselor_publisher_id ? String(mm.aux_counselor_publisher_id) : null,
          mm.opening_prayer_publisher_id ? String(mm.opening_prayer_publisher_id) : null,
          mm.closing_prayer_publisher_id ? String(mm.closing_prayer_publisher_id) : null,
          String(mm.special_event ?? 'none'), mm.notes ? String(mm.notes) : null,
          Number(mm.updated_at ?? Date.now()),
        ],
      );
    }

    for (const mp of archive.midweekParts) {
      await db.runAsync(
        `INSERT INTO midweek_parts
          (id, midweek_meeting_id, section, hall, sort_order, title, duration_minutes,
           study_point, primary_publisher_id, assistant_publisher_id, is_student_part)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(mp.id), String(mp.midweek_meeting_id), String(mp.section),
          String(mp.hall ?? 'main'), Number(mp.sort_order ?? 1), String(mp.title ?? ''),
          Number(mp.duration_minutes ?? 5), mp.study_point ? String(mp.study_point) : null,
          mp.primary_publisher_id ? String(mp.primary_publisher_id) : null,
          mp.assistant_publisher_id ? String(mp.assistant_publisher_id) : null,
          Number(mp.is_student_part ?? 0),
        ],
      );
    }

    for (const wm of archive.weekendMeetings) {
      await db.runAsync(
        `INSERT INTO weekend_meetings
          (id, meeting_date, special_event, chairman_publisher_id, opening_song,
           opening_prayer_publisher_id, public_talk_theme, public_talk_outline_no,
           speaker_publisher_id, visiting_speaker_name, visiting_congregation,
           middle_song, wt_study_title, wt_conductor_publisher_id, wt_reader_publisher_id,
           closing_song, closing_prayer_publisher_id, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(wm.id), String(wm.meeting_date), String(wm.special_event ?? 'none'),
          wm.chairman_publisher_id ? String(wm.chairman_publisher_id) : null,
          String(wm.opening_song ?? ''),
          wm.opening_prayer_publisher_id ? String(wm.opening_prayer_publisher_id) : null,
          String(wm.public_talk_theme ?? ''), String(wm.public_talk_outline_no ?? ''),
          wm.speaker_publisher_id ? String(wm.speaker_publisher_id) : null,
          wm.visiting_speaker_name ? String(wm.visiting_speaker_name) : null,
          wm.visiting_congregation ? String(wm.visiting_congregation) : null,
          String(wm.middle_song ?? ''), String(wm.wt_study_title ?? ''),
          wm.wt_conductor_publisher_id ? String(wm.wt_conductor_publisher_id) : null,
          wm.wt_reader_publisher_id ? String(wm.wt_reader_publisher_id) : null,
          String(wm.closing_song ?? ''),
          wm.closing_prayer_publisher_id ? String(wm.closing_prayer_publisher_id) : null,
          wm.notes ? String(wm.notes) : null, Number(wm.updated_at ?? Date.now()),
        ],
      );
    }
  });
}

export async function resetAllLocalData(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM technical_assignments;
      DELETE FROM technical_schedules;
      DELETE FROM midweek_parts;
      DELETE FROM midweek_meetings;
      DELETE FROM weekend_meetings;
      DELETE FROM publishers;
      DELETE FROM congregation_settings;
    `);
  });
}
