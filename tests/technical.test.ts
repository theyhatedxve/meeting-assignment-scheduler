import test from 'node:test';
import assert from 'node:assert/strict';
import { findSameDayConflicts } from '../src/domain/conflicts/sameDayConflicts';
import type { Publisher } from '../src/domain/publishers/types';
import {
  emptyTaskAssignments,
  evaluateTechnicalCandidate,
  validateTaskAssignments,
  type TechnicalSchedule,
} from '../src/domain/technical/assignments';

function makePublisher(overrides: Partial<Publisher> = {}): Publisher {
  return {
    id: 'pub_1',
    scope: 'technical',
    displayName: 'Juan Dela Cruz',
    normalizedName: 'juan dela cruz',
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

test('blocks duplicate publisher within the same technical meeting', () => {
  const assignments = {
    ...emptyTaskAssignments(),
    'mic-server-1': 'pub_1',
    'mic-server-2': 'pub_1',
  };
  assert.throws(
    () => validateTaskAssignments(assignments),
    /only one task per meeting/i,
  );
});

test('enforces strict 7-day cooldown: 6 days blocked, 7 days allowed', () => {
  const pub = makePublisher();
  const priorSchedule: TechnicalSchedule = {
    id: 'tsch_1',
    meetingType: 'midweek',
    meetingDate: '2026-12-02',
    revision: 1,
    updatedAt: 1,
    assignments: {
      ...emptyTaskAssignments(),
      timer: pub.id,
    },
  };

  const sixDaysLater = evaluateTechnicalCandidate(
    pub,
    'weekend',
    '2026-12-08',
    'mic-server-1',
    [priorSchedule],
    emptyTaskAssignments(),
  );
  assert.equal(sixDaysLater.eligible, false);
  assert.equal(sixDaysLater.nextEligibleDate, '2026-12-09');

  const sevenDaysLater = evaluateTechnicalCandidate(
    pub,
    'midweek',
    '2026-12-09',
    'mic-server-1',
    [priorSchedule],
    emptyTaskAssignments(),
  );
  assert.equal(sevenDaysLater.eligible, true);
  assert.equal(sevenDaysLater.recommended, true);
});

test('recommends rotating away from previous task after cooldown', () => {
  const pub = makePublisher();
  const priorSchedule: TechnicalSchedule = {
    id: 'tsch_1',
    meetingType: 'midweek',
    meetingDate: '2026-12-02',
    revision: 1,
    updatedAt: 1,
    assignments: {
      ...emptyTaskAssignments(),
      'mic-server-1': pub.id,
    },
  };

  const repeatMic = evaluateTechnicalCandidate(
    pub,
    'midweek',
    '2026-12-09',
    'mic-server-2',
    [priorSchedule],
    emptyTaskAssignments(),
  );
  assert.equal(repeatMic.eligible, true);
  assert.equal(repeatMic.recommended, false);

  const rotateToTimer = evaluateTechnicalCandidate(
    pub,
    'midweek',
    '2026-12-09',
    'timer',
    [priorSchedule],
    emptyTaskAssignments(),
  );
  assert.equal(rotateToTimer.eligible, true);
  assert.equal(rotateToTimer.recommended, true);
});

test('enforces standing matrix for unbaptized publishers', () => {
  const unbaptized = makePublisher({ standing: 'unbaptized' });

  const mic = evaluateTechnicalCandidate(
    unbaptized,
    'midweek',
    '2026-12-09',
    'mic-server-1',
    [],
    emptyTaskAssignments(),
  );
  assert.equal(mic.eligible, true);

  const sound = evaluateTechnicalCandidate(
    unbaptized,
    'midweek',
    '2026-12-09',
    'sound-operator',
    [],
    emptyTaskAssignments(),
  );
  assert.equal(sound.eligible, false);
});

test('matches same-day cross-screen soft conflicts by normalized name', () => {
  const hits = findSameDayConflicts(
    '  Juan   Dela Cruz ',
    '2026-12-09',
    [
      {
        source: 'midweek',
        meetingDate: '2026-12-09',
        displayName: 'Juan Dela Cruz',
        partLabel: 'Bible Reading',
      },
      {
        source: 'weekend',
        meetingDate: '2026-12-13',
        displayName: 'Juan Dela Cruz',
        partLabel: 'Watchtower Reader',
      },
    ],
    'technical',
  );
  assert.equal(hits.length, 1);
  assert.match(hits[0]?.message ?? '', /Bible Reading/);
});
