import { createId, normalizeName } from '../common/dates';
import {
  parseGenderText,
  parseStandingText,
  validatePublisherDraft,
  type PublisherScope,
} from '../publishers/types';
import type { ImportCandidate } from './publisherImport';

function splitCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      cells.push(current.trim());
      if (cells.some(Boolean)) rows.push(cells);
      cells = [];
      current = '';
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
    } else {
      current += ch;
    }
  }
  if (inQuotes) throw new Error('The CSV contains an unclosed quoted field.');
  cells.push(current.trim());
  if (cells.some(Boolean)) rows.push(cells);
  return rows;
}

const HEADERS = {
  name: ['name', 'publisher', 'publisher name', 'full name', 'display name'],
  gender: ['gender', 'sex'],
  standing: ['standing', 'privilege', 'role'],
  technical: ['technical', 'technicals'],
  group: ['group number', 'group', 'group no', 'group no.', 'groupnumber'],
  notes: ['notes', 'note'],
} as const;

const CHECKED = new Set(['true', '1', 'yes', 'checked', '\u2611', '\u2713', '\u2714']);
const UNCHECKED = new Set(['', 'false', '0', 'no', 'unchecked', '\u2610']);

/**
 * Parses a local CSV string into reviewable publisher import candidates.
 * Supports either single-column name lists or multi-column CSV with headers.
 */
export function parsePublishersCsv(
  csvText: string,
  existingNormalizedNames: ReadonlySet<string>,
  scope?: PublisherScope,
): ImportCandidate[] {
  const rows = splitCsvRows(csvText.replace(/^\uFEFF/, ''));
  const headers = rows[0]?.map((cell) => cell.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')) ?? [];
  if (rows.length === 0) return [];
  const findColumn = (aliases: readonly string[]) => headers.findIndex((h) => aliases.includes(h));
  const hasHeader = [HEADERS.name, HEADERS.gender, HEADERS.standing].some((aliases) => findColumn(aliases) >= 0);
  const nameCol = hasHeader ? findColumn(HEADERS.name) : 0;
  if (nameCol < 0) throw new Error('The publisher sheet needs a Name column.');
  const genderCol = hasHeader ? findColumn(HEADERS.gender) : -1;
  const standingCol = hasHeader ? findColumn(HEADERS.standing) : -1;
  const technicalCol = hasHeader ? findColumn(HEADERS.technical) : -1;
  const groupCol = hasHeader ? findColumn(HEADERS.group) : -1;
  const notesCol = hasHeader ? findColumn(HEADERS.notes) : -1;

  const startIndex = hasHeader ? 1 : 0;
  const seenInFile = new Set<string>();
  const results: ImportCandidate[] = [];

  for (let i = startIndex; i < rows.length; i += 1) {
    const cells = rows[i] ?? [];
    const rawName = (cells[nameCol] ?? '').replace(/\s+/g, ' ').trim();
    if (rawName.length < 2) continue;

    const technical = (cells[technicalCol] ?? '').toLowerCase();
    if (scope === 'technical' && technicalCol >= 0 && UNCHECKED.has(technical)) continue;

    const norm = normalizeName(rawName);
    if (seenInFile.has(norm)) continue;
    seenInFile.add(norm);

    const isDuplicate = existingNormalizedNames.has(norm);
    const gender = genderCol >= 0 ? parseGenderText(cells[genderCol]) : 'brother';
    const standing = standingCol >= 0 ? parseStandingText(cells[standingCol]) : null;
    const groupText = cells[groupCol] ?? '';
    const groupNumber = groupText === '' ? null : Number(groupText);
    const notes = (cells[notesCol] ?? '').trim() || null;
    let validationError: string | null = null;
    try {
      if (technicalCol >= 0 && !CHECKED.has(technical) && !UNCHECKED.has(technical)) {
        throw new Error('Technical must be checked or unchecked (TRUE or FALSE).');
      }
      if (groupText !== '' && !/^[1-5]$/.test(groupText)) {
        throw new Error('Group number must be one number from 1 to 5.');
      }
      validatePublisherDraft({ scope: scope ?? 'midweek', displayName: rawName, gender, standing, groupNumber, notes });
    } catch (error) {
      validationError = error instanceof Error ? error.message : 'Invalid publisher row.';
    }

    results.push({
      id: createId('imp'),
      displayName: rawName,
      gender,
      standing,
      groupNumber: validationError ? null : groupNumber,
      notes,
      selected: !isDuplicate && !validationError,
      isDuplicate,
      skipReason: validationError ?? (isDuplicate ? 'Already exists in this list' : null),
      validationError,
    });
  }

  return results;
}
