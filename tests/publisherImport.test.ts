import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parsePublishersCsv } from '../src/domain/imports/csvParser';
import { parsePublishersExcel } from '../src/domain/imports/excelParser';
import { extractNamesFromRawText } from '../src/domain/imports/textNameExtractor';
import { selectedPublisherDrafts } from '../src/domain/imports/publisherImport';
import { validateGroupNumber, validatePublisherDraft } from '../src/domain/publishers/types';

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

test('parses Excel (.xlsx) workbook into publisher import candidates', () => {
  const sheet = XLSX.utils.aoa_to_sheet([
    ['Name', 'Gender', 'Standing'],
    ['Alexander Ballos', 'Brother', 'Elder'],
    ['Chelsea Abalos', 'Sister', 'Unbaptized'],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Publishers');
  const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));

  const results = parsePublishersExcel(bytes, new Set());
  assert.equal(results.length, 2);
  assert.equal(results[0]?.displayName, 'Alexander Ballos');
  assert.equal(results[0]?.standing, 'elder');
  assert.equal(results[1]?.gender, 'sister');
  assert.equal(results[1]?.standing, 'unbaptized');
});

function templateBytes(rows: unknown[][]): Uint8Array {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ['Name', 'Gender', 'Standing'], ['Derived sheet must not be imported', 'Brother', 'Elder'],
  ]), 'Brothers Publisher');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), 'All Publishers');
  for (const name of ['Sisters Publisher', 'Technicals', 'Per Groups']) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Name']]), name);
  }
  return new Uint8Array(XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }));
}

const templateRows = [
  ['Name', 'Gender', 'Standing', 'Technical', 'Group number', 'Notes', 'BrotherOrder', 'Edit publishers here. Tick Technical to include publishers.'],
  ['Juan Dela Cruz', 'Brother', 'Ministerial Servant', true, 1, 'Available, weekends\nConfirm first', 1, 'Choose Group number 1 to 5 to add publishers.'],
  ['Maria Santos', 'Sister', 'Baptized', false, 5, '', '', ''],
  ['Pedro Reyes', 'Brother', 'Unbaptized', false, '', '', 2, ''],
  ['', '', '', false, '', '', '', 'Do not import this note as a publisher'],
];

test('five-sheet templates use the master sheet and preserve groups, notes and duplicates', () => {
  const results = parsePublishersExcel(templateBytes(templateRows), new Set(['maria santos']), 'midweek');
  assert.deepEqual(results.map((item) => item.displayName), ['Juan Dela Cruz', 'Maria Santos', 'Pedro Reyes']);
  assert.deepEqual(results.map((item) => item.groupNumber), [1, 5, null]);
  assert.equal(results[0]?.notes, 'Available, weekends\nConfirm first');
  assert.equal(results[1]?.isDuplicate, true);
  assert.equal(results[1]?.selected, false);
  assert.equal(results[1]?.gender, 'sister');
});

test('Technical imports checked master rows without relying on derived formula caches', () => {
  const results = parsePublishersExcel(templateBytes(templateRows), new Set(), 'technical');
  assert.deepEqual(results.map((item) => item.displayName), ['Juan Dela Cruz']);
  const drafts = selectedPublisherDrafts('technical', results);
  assert.equal(drafts[0]?.scope, 'technical');
  assert.equal(drafts[0]?.groupNumber, 1);
  assert.equal(drafts[0]?.notes, 'Available, weekends\nConfirm first');
});

test('Weekend imports the full master list', () => {
  const results = parsePublishersExcel(templateBytes(templateRows), new Set(), 'weekend');
  assert.equal(results.length, 3);
  assert.equal(selectedPublisherDrafts('weekend', results).length, 3);
});

test('empty or unchecked master lists do not fall back to a populated derived sheet', () => {
  assert.deepEqual(parsePublishersExcel(templateBytes([templateRows[0] ?? []]), new Set(), 'midweek'), []);
  const unchecked = templateRows.map((row, index) => index === 0 ? row : [...row.slice(0, 3), false, ...row.slice(4)]);
  assert.deepEqual(parsePublishersExcel(templateBytes(unchecked), new Set(), 'technical'), []);
});

test('CSV exports accept checked values and preserve legacy name-only imports', () => {
  const csv = [
    'Name,Technical,Group number,Notes',
    'Juan Dela Cruz,TRUE,2,"Available, weekends"',
    'Pedro Reyes,FALSE,3,',
    'Mark Santos,\u2611,4,',
  ].join('\n');
  const results = parsePublishersCsv(csv, new Set(), 'technical');
  assert.deepEqual(results.map((item) => item.groupNumber), [2, 4]);
  assert.equal(results[0]?.notes, 'Available, weekends');
  const legacy = parsePublishersCsv('Juan Dela Cruz\nPedro Reyes', new Set(), 'technical');
  assert.equal(legacy.length, 2);
  assert.ok(legacy.every((item) => item.selected));
});

test('invalid group and checkbox values remain unselected and cannot be committed', () => {
  for (const group of ['0', '6', '1.5', '1;2', 'Group 1']) {
    const results = parsePublishersCsv(`Name,Technical,Group number\nJuan Dela Cruz,TRUE,${group}`, new Set(), 'technical');
    assert.equal(results[0]?.selected, false);
    assert.match(results[0]?.validationError ?? '', /group number/i);
    const forced = results.map((item) => ({ ...item, selected: true }));
    assert.throws(() => selectedPublisherDrafts('technical', forced), /group number/i);
  }
  const invalid = parsePublishersCsv('Name,Technical\nJuan Dela Cruz,maybe', new Set(), 'technical');
  assert.equal(invalid[0]?.selected, false);
  assert.match(invalid[0]?.validationError ?? '', /TRUE or FALSE/);
});

test('import review validates sister standings before database writes', () => {
  const results = parsePublishersCsv('Name,Gender,Standing\nMaria Santos,Sister,Elder', new Set(), 'midweek');
  assert.equal(results[0]?.selected, false);
  assert.match(results[0]?.skipReason ?? '', /Sisters can only/);
});

test('name detection uses exact headers and quoted multiline notes stay in their row', () => {
  const results = parsePublishersCsv('Publisher Name,Notes,PublisherNames\nJuan Dela Cruz,"Line 1\nLine 2",Ignore this helper', new Set());
  assert.equal(results.length, 1);
  assert.equal(results[0]?.displayName, 'Juan Dela Cruz');
  assert.equal(results[0]?.notes, 'Line 1\nLine 2');
  assert.throws(() => parsePublishersCsv('Gender,Standing\nBrother,Baptized', new Set()), /Name column/);
  assert.throws(() => parsePublishersCsv('Name,Notes\nJuan Dela Cruz,"Unclosed', new Set()), /unclosed quoted/);
});

test('group numbers remain validated for manual publisher drafts and old data', () => {
  assert.equal(validateGroupNumber(undefined), null);
  for (const value of [null, 1, 2, 3, 4, 5]) assert.equal(validateGroupNumber(value), value);
  for (const value of [0, 6, 1.5, '1', true, NaN]) assert.throws(() => validateGroupNumber(value), /Group number/);
  assert.equal(validatePublisherDraft({ scope: 'midweek', displayName: 'Juan Dela Cruz', groupNumber: 3 }).groupNumber, 3);
});
