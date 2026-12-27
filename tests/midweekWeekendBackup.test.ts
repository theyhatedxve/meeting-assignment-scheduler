import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_FORMAT_VERSION,
  parseAndValidateBackupJson,
} from '../src/domain/backup/schema';
import {
  buildS89Slips,
  createEmptyMidweekMeeting,
  mondayOfWeek,
} from '../src/domain/midweek/types';
import {
  createEmptyWeekendMeeting,
  normalizeWeekendMeeting,
} from '../src/domain/weekend/types';

test('midweek template creates Main + Auxiliary parts and builds S-89 slips', () => {
  const monday = mondayOfWeek('2026-12-30');
  assert.equal(monday, '2026-12-28');

  const meeting = createEmptyMidweekMeeting(monday, 3, true);
  assert.equal(meeting.meetingDate, '2026-12-30');

  const slips = buildS89Slips(meeting, new Map());
  assert.equal(slips.length, 7); // 4 Main Hall + 3 Auxiliary Class student parts
  assert.ok(slips.some((s) => s.hallLabel === 'Auxiliary Classroom 1'));
});

test('weekend normalization enforces local vs visiting speaker exclusivity', () => {
  const base = createEmptyWeekendMeeting('2027-01-03');
  const normalized = normalizeWeekendMeeting({
    ...base,
    speakerPublisherId: 'pub_local',
    visitingSpeakerName: '  Bro. Guest Speaker  ',
    visitingCongregation: '  North Congregation ',
  });

  assert.equal(normalized.speakerPublisherId, null);
  assert.equal(normalized.visitingSpeakerName, 'Bro. Guest Speaker');
  assert.equal(normalized.visitingCongregation, 'North Congregation');
});

test('backup validator accepts valid v1 archive and rejects unsupported version', () => {
  const valid = JSON.stringify({
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: 1700000000000,
    settings: null,
    publishers: [],
    technicalSchedules: [],
    technicalAssignments: [],
    midweekMeetings: [],
    midweekParts: [],
    weekendMeetings: [],
  });

  const parsed = parseAndValidateBackupJson(valid);
  assert.equal(parsed.formatVersion, 1);

  assert.throws(
    () => parseAndValidateBackupJson(JSON.stringify({ formatVersion: 99 })),
    /Unsupported backup version/i,
  );
  assert.throws(
    () => parseAndValidateBackupJson('not-json'),
    /not valid JSON/i,
  );
});
