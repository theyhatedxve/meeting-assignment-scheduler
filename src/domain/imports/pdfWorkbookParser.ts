import { addDays, createId } from '../common/dates';
import type { MidweekHall, MidweekPart, MidweekSection } from '../midweek/types';
import {
  detectMidweekSection,
  readWorkbookDate,
  wolWeekForDate,
  type WolLanguage,
} from './wolParser';

export interface ParsedPdfMidweekWeek {
  readonly weekStartDate: string;
  readonly weeklyBibleReading: string;
  readonly openingSong: string;
  readonly middleSong: string;
  readonly closingSong: string;
  readonly parts: readonly MidweekPart[];
}

export interface ParsedPdfWeekendStudy {
  readonly weekStartDate: string;
  readonly wtStudyTitle: string;
  readonly middleSong: string;
  readonly closingSong: string;
}

const HEADINGS = [
  {
    section: 'treasures' as const,
    pattern: /TREASURES\s+FROM\s+GOD['’]S\s+WORD|MGA\s+BAHANDI\s+TIKANG\s+HA\s*PULONG\s+HAN\s+DIOS/gi,
  },
  {
    section: 'ministry' as const,
    pattern: /APPLY\s+YOURSELF\s*TO\s+THE\s+FIELD\s+MINISTRY|MAGIN\s+MAS\s+EPEKTIBO\s+HA\s+MINISTERYO/gi,
  },
  {
    section: 'living' as const,
    pattern: /LIVING\s*AS\s+CHRISTIANS|PAGKINABUHI\s+SUGAD\s+NGA\s+(?:MGA\s+)?KRISTIANO|PAGKINABUHI\s+KOMO\s+KRISTIANO/gi,
  },
];

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizePage(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00ad/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00A0]+/g, ' ');
}

/**
 * Extracts text chunks per page from a PDF string.
 * Supports plain text streams (`BT ... ET` / parenthesized strings) and form-feed pages.
 */
export function extractPdfTextPages(rawPdfText: string): string[] {
  if (!rawPdfText.startsWith('%PDF-')) {
    return rawPdfText.split('\f').filter((p) => p.trim().length > 0);
  }
  const pageChunks = rawPdfText.split(/\/Type\s*\/Page\b/);
  const pages: string[] = [];
  for (const chunk of pageChunks) {
    const lines: string[] = [];
    const matches = chunk.match(/\(([^()\\]{2,180})\)/g) ?? [];
    for (const m of matches) {
      const text = m.slice(1, -1).replace(/\\([()\\])/g, '$1').trim();
      if (text.length >= 2 && /[A-Za-z0-9]/.test(text) && !/^(?:PDF|Font|Catalog|Pages|MediaBox)/i.test(text)) {
        lines.push(text);
      }
    }
    if (lines.length > 0) pages.push(lines.join('\n'));
  }
  return pages;
}

function resolveYearFromFilenameOrPages(
  filename: string,
  pages: readonly string[],
  fallbackYear: string,
): string {
  const fromFile = /_(20\d{2})\d{2}\.pdf$/i.exec(filename)?.[1];
  if (fromFile) return fromFile;
  const joined = pages.slice(0, 2).join(' ');
  const fromCover = /\b(20\d{2})\b/.exec(joined)?.[1];
  return fromCover ?? fallbackYear;
}

/**
 * Parses Midweek Meeting Workbook PDF pages (English & Waray-Waray)
 * following JW-Timer's workbookParser heading and part rules.
 */
export function parseMidweekPdfWorkbook(
  rawPages: readonly string[],
  filename: string,
  fallbackYear: string,
  includeAuxClass = false,
): ParsedPdfMidweekWeek[] {
  const pages = rawPages.map(normalizePage);
  const year = resolveYearFromFilenameOrPages(filename, pages, fallbackYear);
  const results: ParsedPdfMidweekWeek[] = [];
  const seenWeeks = new Set<string>();

  for (let pIdx = 0; pIdx < pages.length; pIdx += 1) {
    const first = pages[pIdx]!;
    const date = readWorkbookDate(first, year);
    if (!date) continue;

    const nextPage = pages[pIdx + 1];
    const hasContinuation =
      Boolean(nextPage) &&
      !readWorkbookDate(nextPage!, year) &&
      HEADINGS[2]!.pattern.test(nextPage!);
    HEADINGS[2]!.pattern.lastIndex = 0;

    const combined = hasContinuation ? `${first}\n${nextPage}` : first;
    const headingHits = HEADINGS.flatMap((h) =>
      [...combined.matchAll(new RegExp(h.pattern.source, 'gi'))].map((m) => ({
        section: h.section,
        index: m.index ?? 0,
      })),
    ).sort((a, b) => a.index - b.index);

    if (headingHits.length === 0) continue;

    const partMatches = [...combined.matchAll(/^[ \t]*(\d{1,2})\.[ \t]*/gm)];
    if (partMatches.length === 0 || partMatches.length > 30) continue;

    const songs = [...combined.matchAll(/\b(?:Song|Karantahon)\s+(\d{1,3})\b/gi)]
      .map((m) => m[1] ?? '')
      .filter(Boolean);

    const firstLines = combined.split('\n').map(clean).filter(Boolean);
    const readingLine =
      firstLines.find(
        (line) =>
          !readWorkbookDate(line, year) &&
          !detectMidweekSection(line) &&
          /\d/.test(line) &&
          !/^(?:Song|Karantahon)\b/i.test(line) &&
          !/^\d+\./.test(line),
      ) ?? '';

    const parts: MidweekPart[] = [];
    let order = 1;

    for (let i = 0; i < partMatches.length; i += 1) {
      const start = partMatches[i]!;
      const offset = start.index ?? 0;
      const nextOffset = partMatches[i + 1]?.index ?? combined.length;
      const chunk = combined.slice(offset + start[0].length, Math.min(nextOffset, offset + 400));

      let section: MidweekSection = 'treasures';
      for (const h of headingHits) {
        if (h.index < offset) section = h.section;
      }

      const durMatch = /\(\s*(\d{1,3})\s*min\.?\s*\)/i.exec(chunk);
      const durationMinutes = durMatch?.[1] ? Math.min(120, Math.max(1, Number(durMatch[1]))) : 5;
      const rawTitle = durMatch ? chunk.slice(0, durMatch.index) : (chunk.split('\n')[0] ?? '');
      const title = clean(rawTitle) || `Part ${start[1]}`;
      const isBibleReading = /bible reading|pagbasa ha biblia/i.test(title);
      const isStudentPart = section === 'ministry' || isBibleReading;

      const pushPart = (hall: MidweekHall) => {
        parts.push({
          id: createId('mp'),
          section,
          hall,
          sortOrder: order++,
          title,
          durationMinutes,
          studyPoint: null,
          primaryPublisherId: null,
          assistantPublisherId: null,
          isStudentPart,
        });
      };

      pushPart('main');
      if (includeAuxClass && isStudentPart) pushPart('aux');
    }

    const weekStartDate = wolWeekForDate(date).monday;
    if (parts.length > 0 && !seenWeeks.has(weekStartDate)) {
      seenWeeks.add(weekStartDate);
      results.push({
        weekStartDate,
        weeklyBibleReading: readingLine,
        openingSong: songs[0] ?? '',
        middleSong: songs[1] ?? '',
        closingSong: songs[2] ?? '',
        parts,
      });
    }
  }

  return results;
}

/**
 * Parses Watchtower Study Edition PDF pages (English & Waray-Waray)
 * following JW-Timer's watchtowerParser date & song rules.
 */
export function parseWeekendPdfWatchtower(
  rawPages: readonly string[],
  fallbackYear: string,
): ParsedPdfWeekendStudy[] {
  const pages = rawPages.map(normalizePage);
  const results: ParsedPdfWeekendStudy[] = [];
  const seenWeeks = new Set<string>();

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i]!;
    const dateLine = page
      .split('\n')
      .map(clean)
      .find((line) => readWorkbookDate(line, fallbackYear) !== null);
    if (!dateLine) continue;

    const explicitYear = /\b(20\d{2})\b/.exec(dateLine)?.[1] ?? fallbackYear;
    const date = readWorkbookDate(dateLine, explicitYear);
    if (!date) continue;

    const weekStartDate = wolWeekForDate(date).monday;
    if (seenWeeks.has(weekStartDate)) continue;

    const combined = [page, pages[i + 1] ?? '', pages[i + 2] ?? ''].join('\n');
    const lang: WolLanguage = /\bKARANTAHON\b/i.test(combined) ? 'war' : 'en';
    const songLabel = lang === 'war' ? 'KARANTAHON' : 'SONG';
    const songs = [...combined.matchAll(new RegExp(`\\b${songLabel}\\s+(\\d{1,3})\\b`, 'gi'))]
      .map((m) => m[1] ?? '')
      .filter(Boolean);

    const lines = page.split('\n').map(clean).filter(Boolean);
    const dateIdx = lines.findIndex((l) => l === dateLine);
    const title =
      lines
        .slice(Math.max(0, dateIdx + 1))
        .find((l) => l.length >= 6 && !/^(?:SONG|KARANTAHON|STUDY ARTICLE|ARADMAN)/i.test(l)) ??
      '';

    if (!title && songs.length === 0) continue;

    seenWeeks.add(weekStartDate);
    results.push({
      weekStartDate,
      wtStudyTitle: title,
      middleSong: songs[0] ?? '',
      closingSong: songs[1] ?? '',
    });
  }

  return results;
}

export function weekendDateForWeek(weekStartDate: string, weekendIsoDay: number): string {
  const offset = weekendIsoDay === 6 ? 5 : 6;
  return addDays(weekStartDate, offset);
}
