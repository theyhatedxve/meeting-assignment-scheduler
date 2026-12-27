import * as XLSX from 'xlsx';
import { parsePublishersCsv, type ImportCandidate } from './csvParser';

/**
 * Parses an offline Excel workbook (.xlsx / .xls) into reviewable publisher
 * candidates by converting the first worksheet into CSV and running the
 * shared column auto-detector & deduplicator.
 */
export function parsePublishersExcel(
  bytes: Uint8Array,
  existingNormalizedNames: ReadonlySet<string>,
): ImportCandidate[] {
  const workbook = XLSX.read(bytes, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) return [];
  const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
  return parsePublishersCsv(csv, existingNormalizedNames);
}
