import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseMidweekPdfWorkbook,
  parseWeekendPdfWatchtower,
} from '../src/domain/imports/pdfWorkbookParser';
import {
  extractWolArticleUrl,
  extractWolWorkbookIssueUrl,
  parseWolMidweekArticle,
  parseWolWeekendArticle,
  readWolWorkbookIssueWeeks,
  wolWeekForDate,
} from '../src/domain/imports/wolParser';
import {
  allowedStandingsForGender,
  validatePublisherDraft,
  type Publisher,
} from '../src/domain/publishers/types';
import {
  checkStageRoleEligibility,
  resolveMidweekPartRole,
} from '../src/domain/roles/roleEligibility';
import {
  emptyTaskAssignments,
  evaluateTechnicalCandidate,
} from '../src/domain/technical/assignments';

function pub(overrides: Partial<Publisher>): Publisher {
  return {
    id: 'p1',
    scope: 'midweek',
    displayName: 'Test Publisher',
    normalizedName: 'test publisher',
    gender: 'brother',
    standing: 'baptized',
    groupNumber: null,
    capabilities: {},
    isActive: true,
    notes: null,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

test('sister standings only allow Unbaptized and Baptized', () => {
  const keys = allowedStandingsForGender('sister').map((s) => s.key);
  assert.deepEqual(keys, ['unbaptized', 'baptized']);

  assert.throws(
    () =>
      validatePublisherDraft({
        scope: 'midweek',
        displayName: 'Maria Santos',
        gender: 'sister',
        standing: 'elder',
      }),
    /Unbaptized or Baptized/i,
  );
});

test('enforces Midweek role limitations across Treasures, Bible Reading, Ministry, and Living', () => {
  const elder = pub({ standing: 'elder' });
  const ms = pub({ standing: 'ministerial-servant' });
  const baptized = pub({ standing: 'baptized' });
  const unbaptized = pub({ standing: 'unbaptized' });
  const sister = pub({ gender: 'sister', standing: 'baptized' });

  // Opening & Closing Prayer (Midweek & Weekend): MS & Elder brothers only
  assert.equal(checkStageRoleEligibility(ms, 'midweek-prayer').eligible, true);
  assert.equal(checkStageRoleEligibility(elder, 'weekend-prayer').eligible, true);
  assert.equal(checkStageRoleEligibility(baptized, 'midweek-prayer').eligible, false);
  assert.equal(checkStageRoleEligibility(baptized, 'weekend-prayer').eligible, false);

  // Treasures: MS & Elder brothers only
  assert.equal(checkStageRoleEligibility(elder, 'midweek-treasures').eligible, true);
  assert.equal(checkStageRoleEligibility(ms, 'midweek-treasures').eligible, true);
  assert.equal(checkStageRoleEligibility(baptized, 'midweek-treasures').eligible, false);
  assert.equal(checkStageRoleEligibility(sister, 'midweek-treasures').eligible, false);

  // Bible Reading: Brothers only; Unbaptized & Baptized preferred, MS & Elder also allowed
  const brUnbap = checkStageRoleEligibility(unbaptized, 'midweek-bible-reading');
  assert.equal(brUnbap.eligible, true);
  assert.equal(brUnbap.preferred, true);
  assert.equal(checkStageRoleEligibility(elder, 'midweek-bible-reading').eligible, true);
  assert.equal(checkStageRoleEligibility(sister, 'midweek-bible-reading').eligible, false);

  // Apply Yourself: everyone allowed
  assert.equal(checkStageRoleEligibility(sister, 'midweek-ministry').eligible, true);
  assert.equal(checkStageRoleEligibility(unbaptized, 'midweek-ministry').eligible, true);
  assert.equal(checkStageRoleEligibility(elder, 'midweek-ministry').eligible, true);

  // Living as Christians: MS & Elder only; CBS Paragraph Reader: Baptized/MS/Elder brothers
  assert.equal(checkStageRoleEligibility(ms, 'midweek-living').eligible, true);
  assert.equal(checkStageRoleEligibility(baptized, 'midweek-living').eligible, false);
  assert.equal(checkStageRoleEligibility(baptized, 'midweek-cbs-reader').eligible, true);
  assert.equal(checkStageRoleEligibility(unbaptized, 'midweek-cbs-reader').eligible, false);

  const cbsPart = {
    id: '1',
    section: 'living' as const,
    hall: 'main' as const,
    sortOrder: 8,
    title: 'Congregation Bible Study',
    durationMinutes: 30,
    studyPoint: null,
    primaryPublisherId: null,
    assistantPublisherId: null,
    isStudentPart: false,
  };
  assert.equal(resolveMidweekPartRole(cbsPart, 'primary'), 'midweek-living');
  assert.equal(resolveMidweekPartRole(cbsPart, 'assistant'), 'midweek-cbs-reader');
});

test('enforces Technical role limitations for Mic, Timer, Laptop, and Sound', () => {
  const unbap = pub({ scope: 'technical', standing: 'unbaptized' });
  const bap = pub({ scope: 'technical', standing: 'baptized' });
  const ms = pub({ scope: 'technical', standing: 'ministerial-servant' });
  const elder = pub({ scope: 'technical', standing: 'elder' });

  assert.equal(evaluateTechnicalCandidate(unbap, 'midweek', '2026-12-30', 'mic-server-1', [], emptyTaskAssignments()).eligible, true);
  assert.equal(evaluateTechnicalCandidate(elder, 'midweek', '2026-12-30', 'mic-server-1', [], emptyTaskAssignments()).eligible, false);
  assert.equal(evaluateTechnicalCandidate(unbap, 'midweek', '2026-12-30', 'timer', [], emptyTaskAssignments()).eligible, false);
  assert.equal(evaluateTechnicalCandidate(bap, 'midweek', '2026-12-30', 'laptop-operator', [], emptyTaskAssignments()).eligible, true);
  assert.equal(evaluateTechnicalCandidate(ms, 'midweek', '2026-12-30', 'sound-operator', [], emptyTaskAssignments()).eligible, true);
});

test('parses WOL week URL, Midweek article, and Weekend article', () => {
  const week = wolWeekForDate('2026-12-30', 'en');
  assert.equal(week.url, 'https://wol.jw.org/en/wol/meetings/r1/lp-e/2026/53');

  const indexHtml = `
    <input id="todayWeek" value="2026/53" />
    <a class="pub-mwb" href="/en/wol/d/r1/lp-e/202026441">Midweek</a>
    <a class="pub-w" href="/en/wol/d/r1/lp-e/2026601">Weekend</a>
  `;
  assert.equal(
    extractWolArticleUrl(indexHtml, 'midweek', week, 'en'),
    'https://wol.jw.org/en/wol/d/r1/lp-e/202026441',
  );
  assert.equal(
    extractWolArticleUrl(indexHtml, 'weekend', week, 'en'),
    'https://wol.jw.org/en/wol/d/r1/lp-e/2026601',
  );

  const mwHtml = `
    <h2 data-pid="1">ISAIAH 14-16</h2>
    <p data-pid="2">Song 10</p>
    <h2 data-pid="3">TREASURES FROM GOD'S WORD</h2>
    <h3 data-pid="4">1. Trust in Jehovah</h3>
    <p data-pid="5">(10 min.) Talk.</p>
    <h3 data-pid="6">3. Bible Reading</h3>
    <p data-pid="7">(4 min.) Isa 14:1-12</p>
    <h2 data-pid="8">APPLY YOURSELF TO THE FIELD MINISTRY</h2>
    <h3 data-pid="9">4. Starting a Conversation</h3>
    <p data-pid="10">(3 min.) House to house.</p>
    <p data-pid="11">Song 45</p>
    <h2 data-pid="12">LIVING AS CHRISTIANS</h2>
    <h3 data-pid="13">7. Congregation Bible Study</h3>
    <p data-pid="14">(30 min.) lfb lesson 10</p>
    <p data-pid="15">Song 89</p>
  `;
  const mw = parseWolMidweekArticle(mwHtml, false);
  assert.equal(mw.weeklyBibleReading, 'ISAIAH 14-16');
  assert.equal(mw.openingSong, '10');
  assert.equal(mw.middleSong, '45');
  assert.equal(mw.closingSong, '89');
  assert.equal(mw.parts.length, 4);
  assert.equal(mw.parts[1]?.isStudentPart, true);

  const wkHtml = `
    <h1 data-pid="1">Keep Drawing Close to Jehovah</h1>
    <p data-pid="2" class="pubRefs">SONG 22</p>
    <p data-pid="3" class="pubRefs">SONG 114</p>
  `;
  const wk = parseWolWeekendArticle(wkHtml);
  assert.equal(wk.wtStudyTitle, 'Keep Drawing Close to Jehovah');
  assert.equal(wk.middleSong, '22');
  assert.equal(wk.closingSong, '114');
});

test('parses Waray-Waray Living as Christians (PAGKINABUHI SUGAD NGA MGA KRISTIANO) into living section', () => {
  const warHtml = `
    <h2 data-pid="1">ISAIAS 14-16</h2>
    <p data-pid="2">Karantahon 10</p>
    <h2 data-pid="3">MGA BAHANDI TIKANG HA PULONG HAN DIOS</h2>
    <h3 data-pid="4">1. Sarig kan Jehova</h3>
    <p data-pid="5">(10 min.)</p>
    <h2 data-pid="6">MAGIN MAS EPEKTIBO HA MINISTERYO</h2>
    <h3 data-pid="7">4. Pagtikang hin Pakiistorya</h3>
    <p data-pid="8">(3 min.)</p>
    <p data-pid="9">Karantahon 45</p>
    <h2 data-pid="10">PAGKINABUHI SUGAD NGA MGA KRISTIANO</h2>
    <h3 data-pid="11">7. Lokal nga mga Panginahanglan</h3>
    <p data-pid="12">(15 min.)</p>
    <h3 data-pid="13">8. Pag-aram han Kongregasyon ha Biblia</h3>
    <p data-pid="14">(30 min.)</p>
    <li>Kataposan nga Komento (3 min.) | Karantahon 89 ngan Pag-ampo</li>
  `;
  const parsed = parseWolMidweekArticle(warHtml, false);
  const living = parsed.parts.filter((p) => p.section === 'living');
  assert.equal(living.length, 2);
  assert.equal(living[0]?.title, 'Lokal nga mga Panginahanglan');
  assert.equal(parsed.openingSong, '10');
  assert.equal(parsed.middleSong, '45');
  assert.equal(parsed.closingSong, '89');

  const jan2027 = wolWeekForDate('2027-01-06', 'en');
  const paddedIndex = `<input id="todayWeek" value="2027/01" /><a class="pub-mwb" href="/en/wol/d/r1/lp-e/202027001">MWB</a>`;
  assert.equal(
    extractWolArticleUrl(paddedIndex, 'midweek', jan2027, 'en'),
    'https://wol.jw.org/en/wol/d/r1/lp-e/202027001',
  );

  const issueHtml = `<a href="/war/wol/library/r110/lp-sa/issue1">mwb26 Nobyembre</a>`;
  assert.equal(
    extractWolWorkbookIssueUrl(issueHtml, 'war'),
    'https://wol.jw.org/war/wol/library/r110/lp-sa/issue1',
  );
  const contentsHtml = `
    <a href="/war/wol/d/r110/lp-sa/202026401">Nobyembre 2-8</a>
    <a href="/war/wol/d/r110/lp-sa/202026402">Nobyembre 9-15</a>
  `;
  const current = wolWeekForDate('2026-11-04', 'war');
  const weeks = readWolWorkbookIssueWeeks(contentsHtml, current, 'war');
  assert.equal(weeks.length, 2);
});

test('parses Midweek and Weekend PDF workbook pages in English and Waray-Waray', () => {
  const warPage = [
    'NOBYEMBRE 2-8',
    'ISAIAS 14-16',
    'Karantahon 12',
    'MGA BAHANDI TIKANG HA PULONG HAN DIOS',
    '1. Sarig kan Jehova (10 min.)',
    'MAGIN MAS EPEKTIBO HA MINISTERYO',
    '4. Pagtikang hin Pakiistorya (3 min.)',
    'Karantahon 44',
    'PAGKINABUHI SUGAD NGA MGA KRISTIANO',
    '7. Pag-aram han Kongregasyon ha Biblia (30 min.)',
    'Karantahon 90',
  ].join('\n');

  const mwWeeks = parseMidweekPdfWorkbook([warPage], 'mwb_SA_202611.pdf', '2026', false);
  assert.equal(mwWeeks.length, 1);
  assert.equal(mwWeeks[0]?.parts.filter((p) => p.section === 'living').length, 1);

  const wtPage = [
    'NOBYEMBRE 2-8, 2026',
    'Padayon nga Magin Duok kan Jehova',
    'KARANTAHON 22',
    'KARANTAHON 114',
  ].join('\n');
  const wkStudies = parseWeekendPdfWatchtower([wtPage], '2026');
  assert.equal(wkStudies.length, 1);
  assert.equal(wkStudies[0]?.wtStudyTitle, 'Padayon nga Magin Duok kan Jehova');
  assert.equal(wkStudies[0]?.middleSong, '22');
});
