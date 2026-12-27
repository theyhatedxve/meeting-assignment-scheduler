import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePublishersCsv } from '../src/domain/imports/csvParser';
import { extractNamesFromRawText } from '../src/domain/imports/textNameExtractor';

test('parses multi-column CSV and flags existing active duplicates', () => {
  const csv = [
    'Name,Gender,Standing',
    'Juan Dela Cruz,Brother,Ministerial Servant',
    'Maria Santos,Sister,Baptized',
    'Pedro Reyes,Brother,Unbaptized',
  ].join('\n');

  const existing = new Set(['juan dela cruz']);
  const results = parsePublishersCsv(csv, existing);

  assert.equal(results.length, 3);
  assert.equal(results[0]?.isDuplicate, true);
  assert.equal(results[0]?.selected, false);
  assert.equal(results[0]?.standing, 'ministerial-servant');

  assert.equal(results[1]?.gender, 'sister');
  assert.equal(results[1]?.selected, true);

  assert.equal(results[2]?.standing, 'unbaptized');
  assert.equal(results[2]?.selected, true);
});

test('extracts likely names from raw OCR/PDF text while filtering header noise', () => {
  const raw = [
    'Central Congregation',
    'Midweek Schedule - December 2026',
    '1. Juan Dela Cruz',
    '2. Mark Reyes',
    'Microphone Server 1',
    'Page 1',
  ].join('\n');

  const results = extractNamesFromRawText(raw, new Set());
  const selectedNames = results
    .filter((r) => r.selected)
    .map((r) => r.displayName);

  assert.deepEqual(selectedNames, ['Juan Dela Cruz', 'Mark Reyes']);
});
