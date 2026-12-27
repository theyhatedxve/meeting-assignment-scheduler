import { fetch } from 'expo/fetch';
import {
  extractWolArticleUrl,
  parseWolMidweekArticle,
  parseWolWeekendArticle,
  wolWeekForDate,
  type ParsedWolMidweek,
  type ParsedWolWeekend,
  type WolLanguage,
} from '../domain/imports/wolParser';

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
      response = await fetch(url, {
        signal,
        credentials: 'omit',
        redirect: 'error',
      });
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

    if (
      !response.ok ||
      !response.headers.get('content-type')?.includes('text/html') ||
      !response.body
    ) {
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
        if (total > MAX_HTML_BYTES) {
          throw new Error('The WOL page exceeds the import size limit.');
        }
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

async function withTimeout<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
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
  return withTimeout(async (signal) => {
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
  return withTimeout(async (signal) => {
    const week = wolWeekForDate(calendarDate, language);
    const indexHtml = await fetchWolHtml(week.url, signal);
    const articleUrl = extractWolArticleUrl(indexHtml, 'weekend', week, language);
    const articleHtml = await fetchWolHtml(articleUrl, signal);
    return parseWolWeekendArticle(articleHtml);
  });
}
