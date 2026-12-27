import { createId } from '../common/dates';
import type {
  MidweekHall,
  MidweekPart,
  MidweekSection,
} from '../midweek/types';

export type WolLanguage = 'en' | 'war';

const LIBRARIES: Record<WolLanguage, string> = {
  en: 'en/wol/meetings/r1/lp-e',
  war: 'war/wol/meetings/r110/lp-sa',
};

const ARTICLE_PREFIXES: Record<WolLanguage, string> = {
  en: '/en/wol/d/r1/lp-e/',
  war: '/war/wol/d/r110/lp-sa/',
};

export interface WolWeekRef {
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

/** Computes ISO-8601 week-year and week number for a YYYY-MM-DD calendar date. */
export function wolWeekForDate(
  calendarDate: string,
  language: WolLanguage = 'en',
): WolWeekRef {
  const date = new Date(`${calendarDate}T00:00:00.000Z`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const isoYear = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const isoWeek = Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return {
    isoYear,
    isoWeek,
    url: `https://wol.jw.org/${LIBRARIES[language]}/${isoYear}/${isoWeek}`,
  };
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

export function extractWolArticleUrl(
  indexHtml: string,
  meetingType: 'midweek' | 'weekend',
  week: WolWeekRef,
  language: WolLanguage = 'en',
): string {
  const weekValue = /<input\b[^>]*\bid="todayWeek"[^>]*\bvalue="([^"]+)"/i.exec(indexHtml)?.[1];
  if (!weekValue || !week.url.endsWith(`/${weekValue}`)) {
    throw new Error('WOL returned a different meeting week. Try another date.');
  }
  const pubClass = meetingType === 'midweek' ? 'pub-mwb' : 'pub-w';
  const prefix = ARTICLE_PREFIXES[language];
  const matches = [...indexHtml.matchAll(/<a\b[^>]*>/gi)].flatMap((m) => {
    const tag = m[0];
    const classes = /\bclass="([^"]*)"/i.exec(tag)?.[1]?.split(/\s+/) ?? [];
    const href = /\bhref="([^"]*)"/i.exec(tag)?.[1];
    return classes.includes(pubClass) && href?.startsWith(prefix) && /^\d+$/.test(href.slice(prefix.length))
      ? [href]
      : [];
  });
  const unique = [...new Set(matches)];
  if (unique.length !== 1) {
    throw new Error('The meeting program is not available on WOL for this week.');
  }
  return `https://wol.jw.org${unique[0]}`;
}

interface ArticleBlock {
  readonly tag: string;
  readonly attributes: string;
  readonly text: string;
}

function readArticleBlocks(html: string): ArticleBlock[] {
  const clean = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  return [...clean.matchAll(/<(h[1-3]|p)\b([^>]*)>([\s\S]*?)<\/\1>/gi)]
    .filter((m) => /\bdata-pid="/.test(m[2] ?? ''))
    .map((m) => ({
      tag: (m[1] ?? '').toLowerCase(),
      attributes: m[2] ?? '',
      text: wolText(m[3] ?? ''),
    }))
    .filter((b) => b.text.length > 0);
}

function detectSection(text: string): MidweekSection | null {
  const upper = text.toUpperCase();
  if (upper.includes('TREASURES FROM GOD') || upper.includes('MGA BAHANDI TIKANG HA PULONG')) {
    return 'treasures';
  }
  if (upper.includes('APPLY YOURSELF TO THE FIELD MINISTRY') || upper.includes('MAGIN MAS EPEKTIBO HA MINISTERYO')) {
    return 'ministry';
  }
  if (upper.includes('LIVING AS CHRISTIANS') || upper.includes('PAGKINABUHI KOMO KRISTIANO')) {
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

  const h2Reading = blocks.find((b) => b.tag === 'h2' && !detectSection(b.text))?.text ?? '';
  const songs: string[] = [];
  for (const b of blocks) {
    const songMatch = /^(?:Song|Karantahon)\s+(\d{1,3})\b/i.exec(b.text);
    if (songMatch?.[1]) songs.push(songMatch[1]);
  }

  let currentSection: MidweekSection | null = null;
  const parts: MidweekPart[] = [];
  let order = 1;

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i]!;
    const sec = detectSection(block.text);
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
