import * as XLSX from 'xlsx';
import { parsePublishersCsv } from './csvParser';
import type { ImportCandidate } from './publisherImport';
import type { PublisherScope } from '../publishers/types';

/**
 * Parses an offline Excel workbook (.xlsx / .xls) into reviewable publisher
 * candidates. The master list owns template data; derived sheets and hidden
 * ordering columns must never create extra publishers.
 */
export function parsePublishersExcel(
  bytes: Uint8Array,
  existingNormalizedNames: ReadonlySet<string>,
  scope?: PublisherScope,
): ImportCandidate[] {
  const workbook = XLSX.read(bytes, { type: 'array' });
  const sheetName = workbook.SheetNames.find((name) =>
    /^allpublishers?$/.test(name.trim().toLowerCase().replace(/[\s_-]+/g, '')),
  ) ?? workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
  return parsePublishersCsv(csv, existingNormalizedNames, scope);
}
