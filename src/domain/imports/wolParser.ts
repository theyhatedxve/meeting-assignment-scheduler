import { addDays, createId, isCalendarDate } from '../common/dates';
import type { MidweekHall, MidweekPart, MidweekSection } from '../midweek/types';

export type WolLanguage = 'en' | 'war';

const LIBRARIES: Record<WolLanguage, string> = { en: 'en/wol/meetings/r1/lp-e', war: 'war/wol/meetings/r110/lp-sa' };
const ARTICLE_PREFIXES: Record<WolLanguage, string> = { en: '/en/wol/d/r1/lp-e/', war: '/war/wol/d/r110/lp-sa/' };
const ISSUE_PREFIXES: Record<WolLanguage, string> = { en: '/en/wol/library/r1/lp-e/', war: '/war/wol/library/r110/lp-sa/' };

const MONTHS: Readonly<Record<string, number>> = {
  JANUARY: 1, ENERO: 1, FEBRUARY: 2, PEBRERO: 2, MARCH: 3, MARSO: 3,
  APRIL: 4, ABRIL: 4, MAY: 5, MAYO: 5, JUNE: 6, HUNYO: 6,
  JULY: 7, HULYO: 7, AUGUST: 8, AGOSTO: 8,
  SEPTEMBER: 9, SEPTYEMBRE: 9, SETYEMBRE: 9,
  OCTOBER: 10, OKTUBRE: 10, NOVEMBER: 11, NOBYEMBRE: 11,
  DECEMBER: 12, DISYEMBRE: 12,
};

const DATE_RANGE_PATTERN = new RegExp(
  `\\b(${Object.keys(MONTHS).join('|')})\\s+(\\d{1,2})\\s*[-–—]\\s*(?:[A-Z]+\\s+)?\\d{1,2}\\b`,
  'i',
);

export interface WolWeekRef {
  readonly monday: string;
  readonly isoYear: number;
  readonly isoWeek: number;
  readonly url: string;
}
export interface ParsedWolMidweek {
  readonly weeklyBibleReading: string;
  readonly openingSong: string;
  readonly middleSong: string;
  readonly closingSong: string;
  readonly parts: readonly MidweekPart[];
}
export interface ParsedWolWeekend {
  readonly wtStudyTitle: string;
  readonly middleSong: string;
  readonly closingSong: string;
}

export function wolWeekForDate(
  calendarDate: string,
  language: WolLanguage = 'en',
): WolWeekRef {
  const src = new Date(`${calendarDate}T00:00:00.000Z`);
  const isoDay = src.getUTCDay() || 7;
  const monday = addDays(calendarDate, -(isoDay - 1));

  const thursday = new Date(`${calendarDate}T00:00:00.000Z`);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - isoDay);
  const isoYear = thursday.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const isoWeek = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return {
    monday,
    isoYear,
    isoWeek,
    url: `https://wol.jw.org/${LIBRARIES[language]}/${isoYear}/${isoWeek}`,
  };
}

export function readWorkbookDate(source: string, year: string): string | null {
  const match = DATE_RANGE_PATTERN.exec(source);
  const month = MONTHS[match?.[1]?.toUpperCase() ?? ''];
  const day = match?.[2];
  if (!month || !day) return null;
  const date = `${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isCalendarDate(date) ? date : null;
}

export function wolText(html: string): string {
  const named: Readonly<Record<string, string>> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–',
    hellip: '…', shy: '', thinsp: ' ', ensp: ' ', emsp: ' ',
  };
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity: string, code: string) => {
      if (!code.startsWith('#')) return named[code] ?? entity;
      const val = code[1]?.toLowerCase() === 'x'
        ? Number.parseInt(code.slice(2), 16)
        : Number(code.slice(1));
      return val > 0 && val <= 0x10ffff && (val < 0xd800 || val > 0xdfff)
        ? String.fromCodePoint(val)
        : '';
    })
    .replace(/[\u00ad\u200b]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sameWolWeek(weekValue: string, week: WolWeekRef): boolean {
  const parts = weekValue.trim().split('/');
  if (parts.length !== 2) return false;
  return Number(parts[0]) === week.isoYear && Number(parts[1]) === week.isoWeek;
}

export function extractWolArticleUrl(
  indexHtml: string,
  meetingType: 'midweek' | 'weekend',
  week: WolWeekRef,
  language: WolLanguage = 'en',
): string {
  const weekValue = /<input\b[^>]*\bid="todayWeek"[^>]*\bvalue="([^"]+)"/i.exec(indexHtml)?.[1];
  if (!weekValue || !sameWolWeek(weekValue, week)) {
    throw new Error(`WOL has not published ${week.isoYear} week ${week.isoWeek} yet. Try a published week or import a PDF.`);
  }
  const pubClass = meetingType === 'midweek' ? 'pub-mwb' : 'pub-w';
  const prefix = ARTICLE_PREFIXES[language];
  const matches = [...indexHtml.matchAll(/<a\b[^>]*>/gi)].flatMap((m) => {
    const tag = m[0];
    const classes = /\bclass="([^"]*)"/i.exec(tag)?.[1]?.split(/\s+/) ?? [];
    const href = /\bhref="([^"]*)"/i.exec(tag)?.[1];
    return classes.includes(pubClass) && href?.startsWith(prefix) && /^\d+$/.test(href.slice(prefix.length)) ? [href] : [];
  });
  const unique = [...new Set(matches)];
  if (unique.length !== 1) throw new Error(`The ${meetingType} program for ${week.monday} is not available on WOL yet.`);
  return `https://wol.jw.org${unique[0]}`;
}

export function extractWolWorkbookIssueUrl(
  articleHtml: string,
  language: WolLanguage = 'en',
): string | null {
  const library = ISSUE_PREFIXES[language];
  const links = [...articleHtml.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .filter((m) => m[1]?.startsWith(library) && /^mwb\d{2}\b/i.test(wolText(m[2] ?? '')))
    .map((m) => m[1] ?? '');
  const unique = [...new Set(links)];
  return unique.length === 1 ? `https://wol.jw.org${unique[0]}` : null;
}

export function readWolWorkbookIssueWeeks(
  contentsHtml: string,
  current: WolWeekRef,
  language: WolLanguage = 'en',
): readonly WolWeekRef[] {
  const prefix = ARTICLE_PREFIXES[language];
  const entries = [...contentsHtml.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .filter((m) => m[1]?.startsWith(prefix) && /^\d{8,10}$/.test((m[1] ?? '').slice(prefix.length)))
    .map((m) => wolText(m[2] ?? ''));

  const baseYear = current.monday.slice(0, 4);
  const currentMonth = Number(current.monday.slice(5, 7));
  const dates = new Set<string>([current.monday]);

  for (const title of entries) {
    const explicitYear = /\b(20\d{2})\b/.exec(title)?.[1];
    const parsed = readWorkbookDate(title.replace(/,?\s+20\d{2}/g, ''), explicitYear ?? baseYear);
    if (!parsed) continue;
    const month = Number(parsed.slice(5, 7));
    const adjustedYear =
      explicitYear ??
      (currentMonth === 12 && month === 1
        ? String(Number(baseYear) + 1)
        : currentMonth === 1 && month === 12
          ? String(Number(baseYear) - 1)
          : baseYear);
    const finalDate = `${adjustedYear}${parsed.slice(4)}`;
    if (isCalendarDate(finalDate)) {
      dates.add(wolWeekForDate(finalDate, language).monday);
    }
  }

  return [...dates].sort().map((monday) => wolWeekForDate(monday, language));
}

interface ArticleBlock {
  readonly tag: string;
  readonly attributes: string;
  readonly text: string;
}

function readArticleBlocks(html: string): ArticleBlock[] {
  const clean = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  return [...clean.matchAll(/<(h[1-3]|p|li)\b([^>]*)>([\s\S]*?)<\/\1>/gi)]
    .filter((m) => /\bdata-pid="/.test(m[2] ?? '') || /(?:Song|Karantahon)\s+\d{1,3}\b/i.test(m[3] ?? ''))
    .map((m) => ({
      tag: (m[1] ?? '').toLowerCase(),
      attributes: m[2] ?? '',
      text: wolText(m[3] ?? ''),
    }))
    .filter((b) => b.text.length > 0);
}

export function detectMidweekSection(text: string): MidweekSection | null {
  if (/TREASURES\s+FROM\s+GOD['’]S\s+WORD|MGA\s+BAHANDI\s+TIKANG\s+HA\s*PULONG\s+HAN\s+DIOS/i.test(text)) {
    return 'treasures';
  }
  if (/APPLY\s+YOURSELF\s*TO\s+THE\s+FIELD\s+MINISTRY|MAGIN\s+MAS\s+EPEKTIBO\s+HA\s+MINISTERYO/i.test(text)) {
    return 'ministry';
  }
  if (/LIVING\s*AS\s+CHRISTIANS|PAGKINABUHI\s+SUGAD\s+NGA\s+(?:MGA\s+)?KRISTIANO|PAGKINABUHI\s+KOMO\s+KRISTIANO/i.test(text)) {
    return 'living';
  }
  return null;
}

export function parseWolMidweekArticle(
  html: string,
  includeAuxClass = false,
): ParsedWolMidweek {
  const blocks = readArticleBlocks(html);
  if (blocks.length === 0) {
    throw new Error('The WOL Midweek article has no readable program.');
  }

  const h2Reading = blocks.find((b) => b.tag === 'h2' && !detectMidweekSection(b.text))?.text ?? '';
  const songs: string[] = [];
  for (const b of blocks) {
    for (const songMatch of b.text.matchAll(/\b(?:Song|Karantahon)\s+(\d{1,3})\b/gi)) {
      const num = songMatch[1];
      if (num && songs[songs.length - 1] !== num) {
        songs.push(num);
      }
    }
  }

  let currentSection: MidweekSection | null = null;
  const parts: MidweekPart[] = [];
  let order = 1;

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i]!;
    const sec = detectMidweekSection(block.text);
    if (sec) {
      currentSection = sec;
      continue;
    }
    if (!currentSection) continue;

    if (block.tag === 'h3' && /^\d+\.\s+/.test(block.text)) {
      const title = block.text.replace(/^\d+\.\s+/, '').trim();
      const nextText = blocks[i + 1]?.text ?? '';
      const durMatch = /^\((\d{1,3})\s*min\.?\)/i.exec(nextText);
      const durationMinutes = durMatch?.[1] ? Number(durMatch[1]) : 5;
      const isBibleReading = /bible reading|pagbasa ha biblia/i.test(title);
      const isStudentPart = currentSection === 'ministry' || isBibleReading;

      const addForHall = (hall: MidweekHall) => {
        parts.push({
          id: createId('mp'),
          section: currentSection!,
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

      addForHall('main');
      if (includeAuxClass && isStudentPart) {
        addForHall('aux');
      }
    }
  }

  if (parts.length === 0) {
    throw new Error('Could not find numbered Midweek parts in the WOL article.');
  }

  return {
    weeklyBibleReading: h2Reading,
    openingSong: songs[0] ?? '',
    middleSong: songs[1] ?? '',
    closingSong: songs[2] ?? '',
    parts,
  };
}

export function parseWolWeekendArticle(html: string): ParsedWolWeekend {
  const blocks = readArticleBlocks(html);
  const title = blocks.find((b) => b.tag === 'h1')?.text ?? '';
  const songs = blocks
    .filter((b) => /\bpubRefs\b/.test(b.attributes))
    .flatMap((b) => {
      const m = /^(?:SONG|KARANTAHON)\s+(\d{1,3})\b/i.exec(b.text);
      return m?.[1] ? [m[1]] : [];
    });

  if (!title) {
    throw new Error('Could not read the Watchtower Study title from WOL.');
  }

  return {
    wtStudyTitle: title,
    middleSong: songs[0] ?? '',
    closingSong: songs[1] ?? '',
  };
}
