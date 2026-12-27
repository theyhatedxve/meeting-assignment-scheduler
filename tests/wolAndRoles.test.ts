import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractWolArticleUrl,
  parseWolMidweekArticle,
  parseWolWeekendArticle,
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
