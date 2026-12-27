import * as DocumentPicker from 'expo-document-picker';
import { File, FileMode, Paths } from 'expo-file-system';
import {
  loadMidweekMeetingByWeek,
  saveMidweekMeeting,
} from '../data/repositories/midweekScheduleRepo';
import {
  loadWeekendMeeting,
  saveWeekendMeeting,
} from '../data/repositories/weekendScheduleRepo';
import { todayCalendarDate } from '../domain/common/dates';
import {
  extractPdfTextPages,
  parseMidweekPdfWorkbook,
  parseWeekendPdfWatchtower,
  weekendDateForWeek,
} from '../domain/imports/pdfWorkbookParser';
import type { WolLanguage } from '../domain/imports/wolParser';
import {
  createEmptyMidweekMeeting,
  meetingDateForWeek,
} from '../domain/midweek/types';
import { createEmptyWeekendMeeting } from '../domain/weekend/types';

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const PDF_MAGIC = [37, 80, 68, 70, 45]; // %PDF-

export interface PdfWorkbookImportResult {
  readonly cancelled: boolean;
  readonly savedWeeks: number;
  readonly firstWeekStart: string | null;
  readonly firstWeekendDate: string | null;
}

async function pickValidatedPdf(): Promise<{
  readonly uri: string;
  readonly name: string;
  readonly text: string;
} | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    multiple: false,
    copyToCacheDirectory: true,
  });

  if (picked.canceled || !picked.assets?.[0]) return null;
  const asset = picked.assets[0];
  const file = new File(asset.uri);

  if (!file.exists || !Number.isSafeInteger(file.size) || file.size < 5 || file.size > MAX_PDF_BYTES) {
    throw new Error('Selected PDF file is invalid or exceeds the 20 MB limit.');
  }

  const handle = file.open(FileMode.ReadOnly);
  let validHeader = false;
  try {
    const header = await handle.readBytes(5);
    validHeader =
      header.length === PDF_MAGIC.length &&
      PDF_MAGIC.every((byte, idx) => header[idx] === byte);
  } finally {
    handle.close();
  }

  if (!validHeader) {
    throw new Error('This file is not a valid PDF workbook.');
  }

  const text = await file.text();
  return { uri: asset.uri, name: asset.name, text };
}

function cleanupCachedPdf(uri: string): void {
  const cacheRoot = `${Paths.cache.uri.replace(/\/+$/, '')}/`;
  if (!uri.startsWith(cacheRoot)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Cleanup errors should not block import completion.
  }
}

export async function importMidweekPdfWorkbook(
  midweekIsoDay: number,
  includeAuxClass: boolean,
  language: WolLanguage,
): Promise<PdfWorkbookImportResult> {
  const pdf = await pickValidatedPdf();
  if (!pdf) {
    return { cancelled: true, savedWeeks: 0, firstWeekStart: null, firstWeekendDate: null };
  }

  try {
    const pages = extractPdfTextPages(pdf.text);
    const weeks = parseMidweekPdfWorkbook(
      pages,
      pdf.name,
      todayCalendarDate().slice(0, 4),
      includeAuxClass,
    );

    if (weeks.length === 0) {
      throw new Error(
        'No Midweek workbook weeks could be read from this PDF. Compressed or scanned PDFs can be imported via the WOL button instead.',
      );
    }

    for (const wk of weeks) {
      const existing = await loadMidweekMeetingByWeek(wk.weekStartDate);
      const base =
        existing ??
        createEmptyMidweekMeeting(wk.weekStartDate, midweekIsoDay, includeAuxClass, language);

      await saveMidweekMeeting({
        ...base,
        meetingDate: meetingDateForWeek(wk.weekStartDate, midweekIsoDay),
        weeklyBibleReading: wk.weeklyBibleReading || base.weeklyBibleReading,
        openingSong: wk.openingSong || base.openingSong,
        middleSong: wk.middleSong || base.middleSong,
        closingSong: wk.closingSong || base.closingSong,
        parts: wk.parts,
      });
    }

    return {
      cancelled: false,
      savedWeeks: weeks.length,
      firstWeekStart: weeks[0]?.weekStartDate ?? null,
      firstWeekendDate: null,
    };
  } finally {
    cleanupCachedPdf(pdf.uri);
  }
}

export async function importWeekendPdfWorkbook(
  weekendIsoDay: number,
): Promise<PdfWorkbookImportResult> {
  const pdf = await pickValidatedPdf();
  if (!pdf) {
    return { cancelled: true, savedWeeks: 0, firstWeekStart: null, firstWeekendDate: null };
  }

  try {
    const pages = extractPdfTextPages(pdf.text);
    const studies = parseWeekendPdfWatchtower(pages, todayCalendarDate().slice(0, 4));

    if (studies.length === 0) {
      throw new Error(
        'No Watchtower Study weeks could be read from this PDF. Compressed or scanned PDFs can be imported via the WOL button instead.',
      );
    }

    let firstWeekendDate: string | null = null;
    for (const study of studies) {
      const targetDate = weekendDateForWeek(study.weekStartDate, weekendIsoDay);
      firstWeekendDate ??= targetDate;
      const existing = await loadWeekendMeeting(targetDate);
      const base = existing ?? createEmptyWeekendMeeting(targetDate);
      await saveWeekendMeeting({
        ...base,
        wtStudyTitle: study.wtStudyTitle || base.wtStudyTitle,
        middleSong: study.middleSong || base.middleSong,
        closingSong: study.closingSong || base.closingSong,
      });
    }

    return {
      cancelled: false,
      savedWeeks: studies.length,
      firstWeekStart: null,
      firstWeekendDate,
    };
  } finally {
    cleanupCachedPdf(pdf.uri);
  }
}
