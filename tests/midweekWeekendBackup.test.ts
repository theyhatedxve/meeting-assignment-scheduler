import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_FORMAT_VERSION,
  parseAndValidateBackupJson,
} from '../src/domain/backup/schema';
import {
  applyMidweekSpecialEvent,
  applyWeekendSpecialEvent,
  parseCoVisitDetails,
  updateMidweekCoVisitDetails,
  updateWeekendCoVisitDetails,
} from '../src/domain/common/coVisit';
import {
  buildMidweekS140Html,
  buildS89SlipsHtml,
  formatS89PartValue,
} from '../src/domain/midweek/exportTemplates';
import {
  buildS89Slips,
  createEmptyMidweekMeeting,
  mondayOfWeek,
} from '../src/domain/midweek/types';
import {
  compareSemver,
  formatBytes,
  isNewerVersion,
  parseGitHubRelease,
} from '../src/domain/updates/releaseUtils';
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
    chairmanPublisherId: 'pub_chair',
    openingPrayerPublisherId: 'pub_other',
    speakerPublisherId: 'pub_local',
    visitingSpeakerName: '  Bro. Guest Speaker  ',
    visitingCongregation: '  North Congregation ',
  });

  assert.equal(normalized.openingPrayerPublisherId, 'pub_chair');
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

test('KHMS S-140 HTML includes themed section bars, aux columns, running times, and 2-weeks-per-page breaks', () => {
  const monday = mondayOfWeek('2026-12-30');
  const week1 = {
    ...createEmptyMidweekMeeting(monday, 3, true, 'en'),
    weeklyBibleReading: 'ISAIAH 14-16',
    openingSong: '12',
    middleSong: '45',
    closingSong: '89',
    chairmanPublisherId: 'p1',
    auxCounselorPublisherId: 'p2',
    openingPrayerPublisherId: 'p3',
    closingPrayerPublisherId: 'p4',
  };
  const week2 = createEmptyMidweekMeeting('2027-01-04', 3, true, 'en');
  const week3 = createEmptyMidweekMeeting('2027-01-11', 3, true, 'en');
  const names = new Map([
    ['p1', 'Bro. Chairman'],
    ['p2', 'Bro. Counselor'],
    ['p3', 'Bro. Opener'],
    ['p4', 'Bro. Closer'],
  ]);

  const html = buildMidweekS140Html('Central Congregation', [week1, week2, week3], names, {
    language: 'en',
  });

  assert.match(html, /#2a6b77/);
  assert.match(html, /#9b6d17/);
  assert.match(html, /#92101a/);
  assert.match(html, /s140-grid-col3/);
  assert.match(html, /Midweek Meeting Schedule/);
  assert.match(html, /DECEMBER 30, 2026|December 30, 2026/);
  assert.match(html, /ISAIAH 14-16/);
  assert.match(html, /06:00/);
  assert.match(html, /Bro\. Chairman/);
  assert.match(html, /Bro\. Counselor/);
  assert.match(html, /class="page-break"/);
});

test('KHMS S-89 HTML renders official S-89-E 11/23 4-up slips with checked hall box', () => {
  assert.equal(formatS89PartValue('3. Bible Reading', null), '#3');
  assert.equal(formatS89PartValue('Bible Reading', 'th study 10'), 'Bible Reading (th study 10)');

  const html = buildS89SlipsHtml([
    {
      partId: 'mp_1',
      meetingDate: '2026-12-30',
      hallLabel: 'Main Hall',
      partTitle: '3. Bible Reading',
      studyPoint: null,
      studentName: 'Juan Dela Cruz',
      assistantName: null,
    },
    {
      partId: 'mp_2',
      meetingDate: '2026-12-30',
      hallLabel: 'Auxiliary Classroom 1',
      partTitle: '4. Starting a Conversation',
      studyPoint: null,
      studentName: 'Maria Santos',
      assistantName: 'Ana Reyes',
    },
  ]);

  assert.match(html, /OUR CHRISTIAN LIFE AND MINISTRY MEETING ASSIGNMENT/);
  assert.match(html, /S-89-E 11\/23/);
  assert.match(html, /Juan Dela Cruz/);
  assert.match(html, /Maria Santos/);
  assert.match(html, /Ana Reyes/);
  assert.match(html, /#3/);
  assert.match(html, /#4/);
  assert.match(html, /checkbox checked/);
  assert.match(html, /Life and Ministry Meeting Workbook/);
});

test('GitHub release update utilities compare semver and pick APK asset', () => {
  assert.equal(compareSemver('1.0.0', 'v1.0.0'), 0);
  assert.equal(compareSemver('v1.0.1', '1.0.0'), 1);
  assert.equal(compareSemver('1.0.0', '1.2.0'), -1);
  assert.equal(isNewerVersion('v1.1.0', '1.0.0'), true);
  assert.equal(isNewerVersion('v1.0.0', '1.0.0'), false);
  assert.equal(formatBytes(1024 * 1024 * 25.5), '25.5 MB');

  const release = parseGitHubRelease({
    tag_name: 'v1.1.0',
    name: 'Meeting Assignments v1.1.0',
    body: '## Highlights\n- Faster exports',
    html_url: 'https://github.com/theyhatedxve/meeting-assignment-scheduler/releases/tag/v1.1.0',
    published_at: '2026-12-27T08:00:00Z',
    assets: [
      {
        name: 'checksums.txt',
        browser_download_url: 'https://example.com/checksums.txt',
        size: 120,
        content_type: 'text/plain',
      },
      {
        name: 'meeting-assignments-v1.1.0.apk',
        browser_download_url: 'https://example.com/app.apk',
        size: 42_000_000,
        content_type: 'application/vnd.android.package-archive',
      },
    ],
  });

  assert.equal(release.version, '1.1.0');
  assert.equal(release.apkAsset?.name, 'meeting-assignments-v1.1.0.apk');
  assert.equal(release.apkAsset?.downloadUrl, 'https://example.com/app.apk');
});

test('CO Visit transitions Midweek CBS to 1st Service Talk, renders CO on S-140, and syncs Weekend speaker', () => {
  const monday = mondayOfWeek('2026-12-30');
  const baseMidweek = createEmptyMidweekMeeting(monday, 3, false, 'en');
  const coMidweek = applyMidweekSpecialEvent(baseMidweek, 'co-visit', 'en');
  assert.equal(coMidweek.specialEvent, 'co-visit');
  assert.ok(coMidweek.parts.some((p) => /1st Service Talk/i.test(p.title)));

  const updatedMidweek = updateMidweekCoVisitDetails(
    coMidweek,
    { circuitOverseerName: 'Bro. Miguel Santos', serviceTalkTheme: 'Keep Walking in the Truth' },
    'en',
  );
  assert.deepEqual(parseCoVisitDetails(updatedMidweek.notes), {
    circuitOverseerName: 'Bro. Miguel Santos',
    serviceTalkTheme: 'Keep Walking in the Truth',
  });

  const s140Html = buildMidweekS140Html('Central Congregation', [updatedMidweek], new Map(), {
    language: 'en',
  });
  assert.match(s140Html, /Circuit Overseer Visit/);
  assert.match(s140Html, /1st Service Talk: Keep Walking in the Truth/);
  assert.match(s140Html, /Bro\. Miguel Santos/);

  const restoredMidweek = applyMidweekSpecialEvent(updatedMidweek, 'none', 'en');
  assert.ok(restoredMidweek.parts.some((p) => /Congregation Bible Study/i.test(p.title)));

  const baseWeekend = createEmptyWeekendMeeting('2027-01-03');
  const coWeekend = updateWeekendCoVisitDetails(
    applyWeekendSpecialEvent(baseWeekend, 'co-visit'),
    { circuitOverseerName: 'Bro. Miguel Santos', serviceTalkTheme: 'Remain Loyal to Jehovah' },
  );
  assert.equal(coWeekend.visitingSpeakerName, 'Bro. Miguel Santos');
  assert.equal(coWeekend.visitingCongregation, 'Circuit Overseer');
  assert.equal(parseCoVisitDetails(coWeekend.notes).serviceTalkTheme, 'Remain Loyal to Jehovah');
});
