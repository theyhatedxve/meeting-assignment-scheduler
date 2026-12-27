import { fetch } from 'expo/fetch';
import {
  loadMidweekMeetingByWeek,
  saveMidweekMeeting,
} from '../data/repositories/midweekScheduleRepo';
import {
  loadWeekendMeeting,
  saveWeekendMeeting,
} from '../data/repositories/weekendScheduleRepo';
import { addDays } from '../domain/common/dates';
import {
  extractWolArticleUrl,
  extractWolWorkbookIssueUrl,
  parseWolMidweekArticle,
  parseWolWeekendArticle,
  readWolWorkbookIssueWeeks,
  wolWeekForDate,
  type ParsedWolMidweek,
  type ParsedWolWeekend,
  type WolLanguage,
} from '../domain/imports/wolParser';
import {
  createEmptyMidweekMeeting,
  meetingDateForWeek,
} from '../domain/midweek/types';
import { createEmptyWeekendMeeting } from '../domain/weekend/types';

const MAX_HTML_BYTES = 2 * 1024 * 1024;

function requireWolUrl(value: string): void {
  const url = new URL(value);
  if (
    url.origin !== 'https://wol.jw.org' ||
    url.username ||
    url.password ||
    !/^\/(?:en|war)\/wol\/(?:meetings|d|library)\//.test(url.pathname)
  ) {
    throw new Error('Link is outside supported wol.jw.org meeting pages.');
  }
}

async function fetchWolHtml(url: string, signal: AbortSignal): Promise<string> {
  requireWolUrl(url);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response: Awaited<ReturnType<typeof fetch>> | undefined;
    try {
      response = await fetch(url, { signal, credentials: 'omit', redirect: 'error' });
    } catch (error) {
      if (attempt !== 0 || signal.aborted) throw error;
    }

    if (!response || response.status === 429 || response.status >= 500) {
      await response?.body?.cancel().catch(() => undefined);
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        continue;
      }
      throw new Error('WOL is temporarily unavailable. Try again shortly.');
    }

    if (!response.ok || !response.headers.get('content-type')?.includes('text/html') || !response.body) {
      throw new Error('WOL did not return a valid meeting page.');
    }

    const chunks: Uint8Array[] = [];
    const reader = response.body.getReader();
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX_HTML_BYTES) throw new Error('The WOL page exceeds the import size limit.');
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return new TextDecoder().decode(bytes);
  }
  throw new Error('Could not reach wol.jw.org.');
}

async function withTimeout<T>(ms: number, task: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await task(controller.signal);
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('WOL import timed out. Check your internet connection.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

export async function fetchWolMidweekProgram(
  calendarDate: string,
  includeAuxClass: boolean,
  language: WolLanguage = 'en',
): Promise<ParsedWolMidweek> {
  return withTimeout(30_000, async (signal) => {
    const week = wolWeekForDate(calendarDate, language);
    const indexHtml = await fetchWolHtml(week.url, signal);
    const articleUrl = extractWolArticleUrl(indexHtml, 'midweek', week, language);
    const articleHtml = await fetchWolHtml(articleUrl, signal);
    return parseWolMidweekArticle(articleHtml, includeAuxClass);
  });
}

export async function fetchWolWeekendProgram(
  calendarDate: string,
  language: WolLanguage = 'en',
): Promise<ParsedWolWeekend> {
  return withTimeout(30_000, async (signal) => {
    const week = wolWeekForDate(calendarDate, language);
    const indexHtml = await fetchWolHtml(week.url, signal);
    const articleUrl = extractWolArticleUrl(indexHtml, 'weekend', week, language);
    const articleHtml = await fetchWolHtml(articleUrl, signal);
    return parseWolWeekendArticle(articleHtml);
  });
}

export interface WorkbookImportSummary {
  readonly savedWeeks: number;
  readonly failedWeeks: number;
}

/**
 * Imports EVERY week in the current WOL 2-month Midweek workbook issue and
 * persists them locally so they remain available until the workbook ends.
 */
export async function importWholeWolMidweekWorkbook(
  calendarDate: string,
  midweekIsoDay: number,
  includeAuxClass: boolean,
  language: WolLanguage = 'en',
): Promise<WorkbookImportSummary> {
  return withTimeout(90_000, async (signal) => {
    const current = wolWeekForDate(calendarDate, language);
    const indexHtml = await fetchWolHtml(current.url, signal);
    const currentArticleUrl = extractWolArticleUrl(indexHtml, 'midweek', current, language);
    const currentArticleHtml = await fetchWolHtml(currentArticleUrl, signal);

    const issueUrl = extractWolWorkbookIssueUrl(currentArticleHtml, language);
    let weeks = [current];
    if (issueUrl) {
      try {
        const contentsHtml = await fetchWolHtml(issueUrl, signal);
        const discovered = readWolWorkbookIssueWeeks(contentsHtml, current, language);
        if (discovered.length > 0) weeks = [...discovered];
      } catch {
        weeks = [current];
      }
    }

    let savedWeeks = 0;
    let failedWeeks = 0;

    for (const week of weeks) {
      try {
        const html =
          week.monday === current.monday
            ? currentArticleHtml
            : await (async () => {
                const idx = await fetchWolHtml(week.url, signal);
                const artUrl = extractWolArticleUrl(idx, 'midweek', week, language);
                return fetchWolHtml(artUrl, signal);
              })();

        const parsed = parseWolMidweekArticle(html, includeAuxClass);
        const existing = await loadMidweekMeetingByWeek(week.monday);
        const base =
          existing ??
          createEmptyMidweekMeeting(week.monday, midweekIsoDay, includeAuxClass, language);

        await saveMidweekMeeting({
          ...base,
          meetingDate: meetingDateForWeek(week.monday, midweekIsoDay),
          weeklyBibleReading: parsed.weeklyBibleReading,
          openingSong: parsed.openingSong,
          middleSong: parsed.middleSong,
          closingSong: parsed.closingSong,
          parts: parsed.parts,
        });
        savedWeeks += 1;
      } catch {
        failedWeeks += 1;
      }
    }

    if (savedWeeks === 0) {
      throw new Error('No Midweek weeks could be imported from WOL.');
    }
    return { savedWeeks, failedWeeks };
  });
}

/**
 * Imports 5 consecutive Weekend Watchtower programs starting from the selected
 * weekend date and persists them locally while preserving existing assignments.
 */
export async function importWolWeekendBatch(
  startWeekendDate: string,
  language: WolLanguage = 'en',
  weekCount = 5,
): Promise<WorkbookImportSummary> {
  return withTimeout(60_000, async (signal) => {
    let savedWeeks = 0;
    let failedWeeks = 0;

    for (let i = 0; i < weekCount; i += 1) {
      const targetDate = addDays(startWeekendDate, i * 7);
      try {
        const week = wolWeekForDate(targetDate, language);
        const idx = await fetchWolHtml(week.url, signal);
        const artUrl = extractWolArticleUrl(idx, 'weekend', week, language);
        const artHtml = await fetchWolHtml(artUrl, signal);
        const parsed = parseWolWeekendArticle(artHtml);

        const existing = await loadWeekendMeeting(targetDate);
        const base = existing ?? createEmptyWeekendMeeting(targetDate);
        await saveWeekendMeeting({
          ...base,
          wtStudyTitle: parsed.wtStudyTitle,
          middleSong: parsed.middleSong,
          closingSong: parsed.closingSong,
        });
        savedWeeks += 1;
      } catch {
        failedWeeks += 1;
      }
    }

    if (savedWeeks === 0) {
      throw new Error('No Weekend Watchtower programs could be imported from WOL.');
    }
    return { savedWeeks, failedWeeks };
  });
}
