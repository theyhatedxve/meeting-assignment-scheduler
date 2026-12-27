import { createId, normalizeName } from '../common/dates';
import {
  parseGenderText,
  parseStandingText,
  type PublisherGender,
  type PublisherStanding,
} from '../publishers/types';

export interface ImportCandidate {
  readonly id: string;
  readonly displayName: string;
  readonly gender: PublisherGender;
  readonly standing: PublisherStanding | null;
  readonly selected: boolean;
  readonly isDuplicate: boolean;
  readonly skipReason: string | null;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function looksLikeHeader(cells: readonly string[]): boolean {
  const joined = cells.join(' ').toLowerCase();
  return (
    joined.includes('name') ||
    joined.includes('publisher') ||
    joined.includes('standing') ||
    joined.includes('gender')
  );
}

/**
 * Parses a local CSV string into reviewable publisher import candidates.
 * Supports either single-column name lists or multi-column CSV with headers.
 */
export function parsePublishersCsv(
  csvText: string,
  existingNormalizedNames: ReadonlySet<string>,
): ImportCandidate[] {
  const rawLines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length === 0) return [];

  const firstCells = splitCsvLine(rawLines[0] ?? '');
  const hasHeader = looksLikeHeader(firstCells);

  let nameCol = 0;
  let genderCol = -1;
  let standingCol = -1;

  if (hasHeader) {
    firstCells.forEach((cell, idx) => {
      const h = cell.toLowerCase();
      if (h.includes('name') || h.includes('publisher')) nameCol = idx;
      else if (h.includes('gender') || h.includes('sex')) genderCol = idx;
      else if (h.includes('standing') || h.includes('privilege') || h.includes('role')) {
        standingCol = idx;
      }
    });
  }

  const startIndex = hasHeader ? 1 : 0;
  const seenInFile = new Set<string>();
  const results: ImportCandidate[] = [];

  for (let i = startIndex; i < rawLines.length; i += 1) {
    const cells = splitCsvLine(rawLines[i] ?? '');
    const rawName = (cells[nameCol] ?? '').replace(/\s+/g, ' ').trim();
    if (rawName.length < 2) continue;

    const norm = normalizeName(rawName);
    if (seenInFile.has(norm)) continue;
    seenInFile.add(norm);

    const isDuplicate = existingNormalizedNames.has(norm);
    const gender = genderCol >= 0 ? parseGenderText(cells[genderCol]) : 'brother';
    const standing = standingCol >= 0 ? parseStandingText(cells[standingCol]) : null;

    results.push({
      id: createId('imp'),
      displayName: rawName,
      gender,
      standing,
      selected: !isDuplicate,
      isDuplicate,
      skipReason: isDuplicate ? 'Already exists in this list' : null,
    });
  }

  return results;
}
