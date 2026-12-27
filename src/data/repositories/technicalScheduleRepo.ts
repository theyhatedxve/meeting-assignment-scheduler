import { createId } from '../../domain/common/dates';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import {
  emptyTaskAssignments,
  TASK_SLOTS,
  validateTaskAssignments,
  validateTechnicalMeeting,
  type TaskSlot,
  type TechnicalMeetingType,
  type TechnicalSchedule,
  type TechnicalScheduleDraft,
} from '../../domain/technical/assignments';
import { getDatabase } from '../database';

interface ScheduleRow {
  id: string;
  meeting_type: TechnicalMeetingType;
  meeting_date: string;
  revision: number;
  updated_at: number;
}

interface AssignmentRow {
  schedule_id: string;
  slot_key: TaskSlot;
  publisher_id: string | null;
}

export async function listAllTechnicalSchedules(): Promise<TechnicalSchedule[]> {
  const db = await getDatabase();
  const schedules = await db.getAllAsync<ScheduleRow>(
    'SELECT * FROM technical_schedules ORDER BY meeting_date DESC',
  );
  if (schedules.length === 0) return [];

  const assignments = await db.getAllAsync<AssignmentRow>(
    'SELECT schedule_id, slot_key, publisher_id FROM technical_assignments',
  );

  const bySchedule = new Map<string, AssignmentRow[]>();
  for (const row of assignments) {
    const list = bySchedule.get(row.schedule_id) ?? [];
    list.push(row);
    bySchedule.set(row.schedule_id, list);
  }

  return schedules.map((s) => {
    const map = emptyTaskAssignments();
    for (const row of bySchedule.get(s.id) ?? []) {
      map[row.slot_key] = row.publisher_id;
    }
    return {
      id: s.id,
      meetingType: s.meeting_type,
      meetingDate: s.meeting_date,
      revision: s.revision,
      updatedAt: s.updated_at,
      assignments: map,
    };
  });
}

export async function loadTechnicalSchedule(
  meetingType: TechnicalMeetingType,
  meetingDate: string,
): Promise<TechnicalSchedule | null> {
  validateTechnicalMeeting(meetingType, meetingDate);
  const db = await getDatabase();
  const row = await db.getFirstAsync<ScheduleRow>(
    'SELECT * FROM technical_schedules WHERE meeting_type = ? AND meeting_date = ?',
    [meetingType, meetingDate],
  );
  if (!row) return null;

  const slotRows = await db.getAllAsync<AssignmentRow>(
    'SELECT schedule_id, slot_key, publisher_id FROM technical_assignments WHERE schedule_id = ?',
    [row.id],
  );
  const map = emptyTaskAssignments();
  for (const slot of slotRows) {
    map[slot.slot_key] = slot.publisher_id;
  }
  return {
    id: row.id,
    meetingType: row.meeting_type,
    meetingDate: row.meeting_date,
    revision: row.revision,
    updatedAt: row.updated_at,
    assignments: map,
  };
}

export async function saveTechnicalSchedule(
  draft: TechnicalScheduleDraft,
): Promise<TechnicalSchedule> {
  validateTechnicalMeeting(draft.meetingType, draft.meetingDate);
  const validated = validateTaskAssignments(draft.assignments);
  const db = await getDatabase();
  const now = Date.now();

  let savedId = createId('tsch');
  let nextRevision = 1;

  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<ScheduleRow>(
      'SELECT * FROM technical_schedules WHERE meeting_type = ? AND meeting_date = ?',
      [draft.meetingType, draft.meetingDate],
    );

    if (existing) {
      savedId = existing.id;
      nextRevision = existing.revision + 1;
      await db.runAsync(
        'UPDATE technical_schedules SET revision = ?, updated_at = ? WHERE id = ?',
        [nextRevision, now, savedId],
      );
      await db.runAsync(
        'DELETE FROM technical_assignments WHERE schedule_id = ?',
        [savedId],
      );
    } else {
      await db.runAsync(
        `INSERT INTO technical_schedules (id, meeting_type, meeting_date, revision, updated_at)
         VALUES (?, ?, ?, 1, ?)`,
        [savedId, draft.meetingType, draft.meetingDate, now],
      );
    }

    for (const slot of TASK_SLOTS) {
      await db.runAsync(
        `INSERT INTO technical_assignments (id, schedule_id, slot_key, publisher_id)
         VALUES (?, ?, ?, ?)`,
        [createId('tasg'), savedId, slot.key, validated[slot.key]],
      );
    }
  });

  return {
    id: savedId,
    meetingType: draft.meetingType,
    meetingDate: draft.meetingDate,
    revision: nextRevision,
    updatedAt: now,
    assignments: validated,
  };
}

/**
 * Reads Midweek and Weekend stage parts on a specific calendar date so Technical
 * pickers can show non-blocking soft warnings.
 */
export async function listStageAssignmentsOnDate(
  meetingDate: string,
): Promise<DatedAssignmentRef[]> {
  const db = await getDatabase();
  const refs: DatedAssignmentRef[] = [];

  const midweekRows = await db.getAllAsync<{ display_name: string; title: string }>(
    `SELECT p.display_name, mp.title
       FROM midweek_parts mp
       JOIN midweek_meetings mm ON mm.id = mp.midweek_meeting_id
       JOIN publishers p ON p.id IN (mp.primary_publisher_id, mp.assistant_publisher_id)
      WHERE mm.meeting_date = ?`,
    [meetingDate],
  );
  for (const row of midweekRows) {
    refs.push({
      source: 'midweek',
      meetingDate,
      displayName: row.display_name,
      partLabel: row.title,
    });
  }

  const weekendRows = await db.getAllAsync<{
    chairman: string | null;
    speaker: string | null;
    wt_conductor: string | null;
    wt_reader: string | null;
  }>(
    `SELECT
        pc.display_name AS chairman,
        ps.display_name AS speaker,
        pwc.display_name AS wt_conductor,
        pwr.display_name AS wt_reader
       FROM weekend_meetings wm
       LEFT JOIN publishers pc ON pc.id = wm.chairman_publisher_id
       LEFT JOIN publishers ps ON ps.id = wm.speaker_publisher_id
       LEFT JOIN publishers pwc ON pwc.id = wm.wt_conductor_publisher_id
       LEFT JOIN publishers pwr ON pwr.id = wm.wt_reader_publisher_id
      WHERE wm.meeting_date = ?`,
    [meetingDate],
  );
  for (const row of weekendRows) {
    if (row.chairman) refs.push({ source: 'weekend', meetingDate, displayName: row.chairman, partLabel: 'Chairman' });
    if (row.speaker) refs.push({ source: 'weekend', meetingDate, displayName: row.speaker, partLabel: 'Public Talk' });
    if (row.wt_conductor) refs.push({ source: 'weekend', meetingDate, displayName: row.wt_conductor, partLabel: 'Watchtower Conductor' });
    if (row.wt_reader) refs.push({ source: 'weekend', meetingDate, displayName: row.wt_reader, partLabel: 'Watchtower Reader' });
  }

  return refs;
}
