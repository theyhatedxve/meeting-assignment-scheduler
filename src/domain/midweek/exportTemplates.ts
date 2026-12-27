import {
  isCoServiceTalkPartTitle,
  parseCoVisitDetails,
} from '../common/coVisit';
import { isCalendarDate } from '../common/dates';
import type { WolLanguage } from '../imports/wolParser';
import type {
  MidweekMeeting,
  MidweekPart,
  MidweekSection,
  S89SlipData,
} from './types';

interface S140Strings {
  readonly title: string;
  readonly song: string;
  readonly gems: string;
  readonly ministry: string;
  readonly living: string;
  readonly prayer: string;
  readonly openingComments: string;
  readonly demo: string;
  readonly student: string;
  readonly chairman: string;
  readonly coCounselor: string;
  readonly conductor: string;
  readonly mainHall: string;
  readonly auxClass: string;
  readonly assemblyWeek: string;
  readonly noMidweekMeeting: string;
  readonly coVisit: string;
}

const S140_STRINGS: Record<WolLanguage, S140Strings> = {
  en: {
    title: 'Midweek Meeting Schedule',
    song: 'Song',
    gems: 'TREASURES FROM GOD’S WORD',
    ministry: 'APPLY YOURSELF TO THE FIELD MINISTRY',
    living: 'LIVING AS CHRISTIANS',
    prayer: 'Prayer',
    openingComments: 'Opening Comments',
    demo: 'Student/Assistant',
    student: 'Student',
    chairman: 'Chairman',
    coCounselor: 'Auxiliary Class Counselor',
    conductor: 'Conductor',
    mainHall: 'Main Hall',
    auxClass: 'Auxiliary Class',
    assemblyWeek: 'Assembly / Convention Week',
    noMidweekMeeting: 'No Midweek Meeting',
    coVisit: 'Circuit Overseer Visit',
  },
  war: {
    title: 'Midweek nga Katirok',
    song: 'Karantahon',
    gems: 'MGA BAHANDI TIKANG HA PULONG HAN DIOS',
    ministry: 'MAGIN MAS EPEKTIBO HA MINISTERYO',
    living: 'PAGKINABUHI SUGAD NGA MGA KRISTIANO',
    prayer: 'Pag-ampo',
    openingComments: 'Introduksyon',
    demo: 'Estudyante/Kabulig',
    student: 'Estudyante',
    chairman: 'Tsirman',
    coCounselor: 'Magsaragdon ha Dugang nga Klase',
    conductor: 'Magdudumara',
    mainHall: 'Main Hall',
    auxClass: 'Auxiliary Class',
    assemblyWeek: 'Semana han Asembleya / Kombensyon',
    noMidweekMeeting: 'Waray Midweek nga Katirok',
    coVisit: 'Bisita han Paramangno han Sirkito',
  },
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CHECKMARK_SVG = `<svg viewBox="-4 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M19.375 5.063l-9.5 13.625-6.563-4.875-3.313 4.594 11.188 8.531 12.813-18.375z"/></svg>`;

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatKhmsDate(isoDate: string): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  const month = MONTH_NAMES[parsed.getUTCMonth()] ?? '';
  const day = parsed.getUTCDate();
  const year = parsed.getUTCFullYear();
  return `${month} ${day}, ${year}`;
}

export function formatS89PartValue(
  partTitle: string,
  studyPoint?: string | null,
): string {
  const trimmed = partTitle.trim();
  const dotIdx = trimmed.indexOf('.');
  let base = trimmed;
  if (dotIdx > 0) {
    const prefix = trimmed.substring(0, dotIdx).trim();
    if (/^\d+$/.test(prefix)) {
      base = `#${prefix}`;
    }
  }
  const sp = studyPoint?.trim();
  return sp ? `${base} (${sp})` : base;
}

function formatRuntime(startTime: string, offsetMinutes: number): string {
  const parts = startTime.split(':').map(Number);
  const rawH = parts[0];
  const rawM = parts[1];
  const baseH = typeof rawH === 'number' && Number.isFinite(rawH) ? rawH : 18;
  const baseM = typeof rawM === 'number' && Number.isFinite(rawM) ? rawM : 0;
  const total = baseH * 60 + baseM + offsetMinutes;
  let hours = Math.floor(total / 60) % 24;
  const mins = total % 60;
  if (hours === 0) hours = 12;
  else if (hours > 12) hours -= 12;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function resolveSingle(
  id: string | null,
  nameById: ReadonlyMap<string, string>,
): { text: string; faded: boolean } {
  if (!id) return { text: 'Not Assigned!', faded: true };
  const name = nameById.get(id);
  if (!name) return { text: 'Not Assigned!', faded: true };
  return { text: name, faded: false };
}

function resolvePartAssignee(
  part: MidweekPart | null,
  nameById: ReadonlyMap<string, string>,
): { text: string; faded: boolean } {
  if (!part) return { text: '', faded: false };
  const names: string[] = [];
  if (part.primaryPublisherId) {
    const p = nameById.get(part.primaryPublisherId);
    if (p) names.push(p);
  }
  if (part.assistantPublisherId) {
    const a = nameById.get(part.assistantPublisherId);
    if (a) names.push(a);
  }
  if (names.length === 0) return { text: 'Not Assigned!', faded: true };
  return { text: names.join(' & '), faded: false };
}

function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase().replace(/^\d+\.\s*/, '').replace(/\s+/g, ' ');
}

interface PairedPartRow {
  readonly main: MidweekPart | null;
  readonly aux: MidweekPart | null;
}

function pairSectionParts(
  parts: readonly MidweekPart[],
  section: MidweekSection,
  hasAux: boolean,
): PairedPartRow[] {
  const mainParts = parts
    .filter((p) => p.section === section && p.hall === 'main')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (!hasAux || section === 'living') {
    return mainParts.map((m) => ({ main: m, aux: null }));
  }

  const auxParts = parts
    .filter((p) => p.section === section && p.hall === 'aux')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const usedAux = new Set<string>();
  const rows: PairedPartRow[] = [];

  for (const main of mainParts) {
    let matchedAux: MidweekPart | null = null;
    if (main.isStudentPart) {
      const mainKey = normalizeTitleKey(main.title);
      matchedAux =
        auxParts.find(
          (a) => !usedAux.has(a.id) && normalizeTitleKey(a.title) === mainKey,
        ) ??
        auxParts.find((a) => !usedAux.has(a.id)) ??
        null;
      if (matchedAux) usedAux.add(matchedAux.id);
    }
    rows.push({ main, aux: matchedAux });
  }

  for (const aux of auxParts) {
    if (!usedAux.has(aux.id)) {
      rows.push({ main: null, aux });
    }
  }

  return rows;
}

function inferPartLabel(
  part: MidweekPart,
  auxPart: MidweekPart | null,
  strings: S140Strings,
): string | null {
  if (part.section === 'treasures' && part.isStudentPart) {
    return strings.student;
  }
  if (part.section === 'ministry') {
    const hasAssistant =
      Boolean(part.assistantPublisherId) || Boolean(auxPart?.assistantPublisherId);
    const lower = part.title.toLowerCase();
    const isTalk = /\btalk\b|\bpahayag\b/.test(lower);
    if (hasAssistant || !isTalk) return strings.demo;
    return strings.student;
  }
  if (part.section === 'living') {
    const lower = part.title.toLowerCase();
    if (/bible study|pag-aram/.test(lower)) {
      return strings.conductor;
    }
  }
  return null;
}

function renderS140Header(congregationName: string, strings: S140Strings): string {
  return `<div class="s140-header-wrap">
    <div class="s140-header">
      <div class="s140-header-cong">${esc(congregationName || 'Congregation')}</div>
      <div class="s140-header-title">${esc(strings.title)}</div>
    </div>
    <div class="s140-hr"></div>
  </div>`;
}

function renderPartRow(params: {
  readonly gridClass: string;
  readonly hasAux: boolean;
  readonly runtime: string;
  readonly titleText: string;
  readonly label: string | null;
  readonly auxAssignee?: { text: string; faded: boolean } | null;
  readonly mainAssignee?: { text: string; faded: boolean } | null;
}): string {
  const labelHtml = params.label
    ? `<span class="s140-part-label">${esc(params.label)}:</span>`
    : '';

  const auxCol = params.hasAux
    ? `<div class="assignee">${
        params.auxAssignee && params.auxAssignee.text
          ? `<div class="s140-person${params.auxAssignee.faded ? ' faded' : ''}">${esc(params.auxAssignee.text)}</div>`
          : ''
      }</div>`
    : '';

  const mainCol = `<div class="assignee">${
    params.mainAssignee && params.mainAssignee.text
      ? `<div class="s140-person${params.mainAssignee.faded ? ' faded' : ''}">${esc(params.mainAssignee.text)}</div>`
      : ''
  }</div>`;

  return `<div class="${params.gridClass} s140-part-item">
    <div class="s140-grid-titles">
      <span class="s140-runtime">${esc(params.runtime)}</span>
      <span class="s140-title-wrap">
        <span class="s140-part-title">${esc(params.titleText)}</span>
        ${labelHtml}
      </span>
    </div>
    ${auxCol}
    ${mainCol}
  </div>`;
}

function renderSectionBar(
  gridClass: string,
  barClass: string,
  title: string,
): string {
  return `<div class="${gridClass}">
    <div class="s140-meetingbar ${barClass}">${esc(title)}</div>
    <div></div>
  </div>`;
}

function renderS140Week(
  meeting: MidweekMeeting,
  nameById: ReadonlyMap<string, string>,
  strings: S140Strings,
  startTime: string,
): string {
  const dateText = formatKhmsDate(meeting.meetingDate);

  if (meeting.specialEvent === 'assembly') {
    return `<div class="s140-event">
      <div class="s140-event-week">${esc(dateText)} | ${esc(strings.assemblyWeek)}</div>
      <div class="s140-event-name">${esc(strings.noMidweekMeeting)}</div>
    </div>`;
  }

  const hasAux =
    Boolean(meeting.auxCounselorPublisherId) ||
    meeting.parts.some((p) => p.hall === 'aux');
  const gridClass = hasAux ? 's140-grid-col3' : 's140-grid-col2';

  const bibleReading = meeting.weeklyBibleReading.trim();
  const coTag =
    meeting.specialEvent === 'co-visit' ? `  |  ${strings.coVisit}` : '';
  const weekHeading = `${dateText}${bibleReading ? `  |  ${bibleReading}` : ''}${coTag}`;

  let runtime = 0;
  const rows: string[] = [];

  // 1. Opening Song & Prayer (always the Chairman)
  const openSongText = meeting.openingSong.trim()
    ? `${strings.song} ${meeting.openingSong.trim()}`
    : strings.song;
  rows.push(
    renderPartRow({
      gridClass,
      hasAux,
      runtime: formatRuntime(startTime, runtime),
      titleText: openSongText,
      label: strings.prayer,
      auxAssignee: null,
      mainAssignee: resolveSingle(meeting.chairmanPublisherId, nameById),
    }),
  );
  runtime += 4;

  // 2. Opening Comments + Chairman / Auxiliary Class Counselor
  rows.push(
    renderPartRow({
      gridClass,
      hasAux,
      runtime: formatRuntime(startTime, runtime),
      titleText: `${strings.openingComments} (1 min.)`,
      label: hasAux
        ? `${strings.coCounselor} / ${strings.chairman}`
        : strings.chairman,
      auxAssignee: hasAux
        ? resolveSingle(meeting.auxCounselorPublisherId, nameById)
        : null,
      mainAssignee: resolveSingle(meeting.chairmanPublisherId, nameById),
    }),
  );
  runtime += 1;

  // 3. Treasures from God's Word
  rows.push(renderSectionBar(gridClass, 'part-gems', strings.gems));
  for (const pair of pairSectionParts(meeting.parts, 'treasures', hasAux)) {
    const refPart = pair.main ?? pair.aux!;
    rows.push(
      renderPartRow({
        gridClass,
        hasAux,
        runtime: formatRuntime(startTime, runtime),
        titleText: `${refPart.title} (${refPart.durationMinutes} min.)`,
        label: inferPartLabel(refPart, pair.aux, strings),
        auxAssignee: pair.aux ? resolvePartAssignee(pair.aux, nameById) : null,
        mainAssignee: pair.main ? resolvePartAssignee(pair.main, nameById) : null,
      }),
    );
    runtime += refPart.durationMinutes + 1;
  }

  // 4. Apply Yourself to the Field Ministry
  rows.push(renderSectionBar(gridClass, 'part-ministry', strings.ministry));
  for (const pair of pairSectionParts(meeting.parts, 'ministry', hasAux)) {
    const refPart = pair.main ?? pair.aux!;
    rows.push(
      renderPartRow({
        gridClass,
        hasAux,
        runtime: formatRuntime(startTime, runtime),
        titleText: `${refPart.title} (${refPart.durationMinutes} min.)`,
        label: inferPartLabel(refPart, pair.aux, strings),
        auxAssignee: pair.aux ? resolvePartAssignee(pair.aux, nameById) : null,
        mainAssignee: pair.main ? resolvePartAssignee(pair.main, nameById) : null,
      }),
    );
    runtime += refPart.durationMinutes + 1;
  }

  // 5. Living as Christians
  rows.push(renderSectionBar(gridClass, 'part-living', strings.living));
  const midSongText = meeting.middleSong.trim()
    ? `${strings.song} ${meeting.middleSong.trim()}`
    : strings.song;
  rows.push(
    renderPartRow({
      gridClass,
      hasAux,
      runtime: formatRuntime(startTime, runtime),
      titleText: midSongText,
      label: null,
      auxAssignee: null,
      mainAssignee: null,
    }),
  );
  runtime += 3;

  const coDetails =
    meeting.specialEvent === 'co-visit'
      ? parseCoVisitDetails(meeting.notes)
      : null;

  for (const pair of pairSectionParts(meeting.parts, 'living', false)) {
    const part = pair.main!;
    const isCoTalk =
      meeting.specialEvent === 'co-visit' && isCoServiceTalkPartTitle(part.title);
    const mainAssignee = isCoTalk
      ? {
          text: coDetails?.circuitOverseerName || 'Circuit Overseer',
          faded: false,
        }
      : resolvePartAssignee(part, nameById);
    rows.push(
      renderPartRow({
        gridClass,
        hasAux,
        runtime: formatRuntime(startTime, runtime),
        titleText: `${part.title} (${part.durationMinutes} min.)`,
        label: isCoTalk ? null : inferPartLabel(part, null, strings),
        auxAssignee: null,
        mainAssignee,
      }),
    );
    runtime += part.durationMinutes;
  }

  // 6. Closing Song & Prayer
  const closeSongText = meeting.closingSong.trim()
    ? `${strings.song} ${meeting.closingSong.trim()}`
    : strings.song;
  rows.push(
    renderPartRow({
      gridClass,
      hasAux,
      runtime: formatRuntime(startTime, runtime),
      titleText: closeSongText,
      label: strings.prayer,
      auxAssignee: null,
      mainAssignee: resolveSingle(meeting.closingPrayerPublisherId, nameById),
    }),
  );

  const classroomHeaders = hasAux
    ? `<div class="classrooms"><span class="classlabel">${esc(strings.auxClass)}</span></div>
       <div class="classrooms"><span class="classlabel">${esc(strings.mainHall)}</span></div>`
    : `<div class="classrooms"></div>`;

  return `<div class="s140-week">
    <div class="${gridClass} s140-week-head">
      <div class="s140-week-title">${esc(weekHeading)}</div>
      ${classroomHeaders}
    </div>
    ${rows.join('')}
  </div>`;
}

export function buildMidweekS140Html(
  congregationName: string,
  meetings: readonly MidweekMeeting[],
  nameById: ReadonlyMap<string, string>,
  options?: {
    readonly language?: WolLanguage;
    readonly startTime?: string;
  },
): string {
  const strings = S140_STRINGS[options?.language ?? 'en'];
  const startTime = options?.startTime ?? '18:00';

  const body = meetings
    .map((meeting, index) => {
      const header = index % 2 === 0 ? renderS140Header(congregationName, strings) : '';
      const week = renderS140Week(meeting, nameById, strings, startTime);
      const pageBreak =
        index % 2 === 1 && index + 1 < meetings.length
          ? '<div class="page-break"></div>'
          : '';
      return `${header}${week}${pageBreak}`;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    :root {
      --theme-gems: #2a6b77;
      --theme-ministry: #9b6d17;
      --theme-living: #92101a;
    }
    @page { size: A4; margin: 12mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: "Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #202020;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.35;
    }
    .s140-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 2px 0 4px;
    }
    .s140-header-cong {
      font-size: 16px;
      font-weight: 600;
      color: #111111;
    }
    .s140-header-title {
      font-family: Lora, Georgia, "Times New Roman", serif;
      font-size: 22px;
      font-weight: 800;
      color: #111111;
    }
    .s140-hr {
      border-top: 4px solid #444444;
      border-bottom: 1px solid #444444;
      width: 100%;
      height: 9px;
    }
    .s140-week {
      margin: 14px 0 24px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .s140-grid-col2 {
      display: grid;
      grid-template-columns: 1fr 195px;
      gap: 6px;
    }
    .s140-grid-col3 {
      display: grid;
      grid-template-columns: 1fr 155px 155px;
      gap: 6px;
    }
    .s140-week-head {
      align-items: end;
      margin-bottom: 4px;
    }
    .s140-week-title {
      text-transform: uppercase;
      font-size: 14px;
      font-weight: 700;
      color: #111111;
      padding: 2px 6px 4px 0;
    }
    .classrooms {
      display: flex;
      align-items: center;
      text-align: left;
      text-transform: uppercase;
      font-size: 10px;
      font-weight: 600;
      color: #333333;
    }
    .classlabel {
      border-bottom: 2px solid #808080;
      min-width: 85%;
      padding: 0 8px 2px;
    }
    .s140-meetingbar {
      color: #ffffff;
      margin: 10px 0 4px;
      padding: 3px 8px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.2px;
    }
    .part-gems { background-color: var(--theme-gems); }
    .part-ministry { background-color: var(--theme-ministry); }
    .part-living { background-color: var(--theme-living); }
    .s140-part-item {
      padding: 2px 4px 3px;
      align-items: baseline;
    }
    .s140-grid-titles {
      display: grid;
      grid-template-columns: 42px 1fr;
      align-items: baseline;
      color: #202020;
      font-weight: 500;
    }
    .s140-runtime {
      color: #3a3a3a;
      font-size: 11px;
      font-weight: 400;
    }
    .s140-title-wrap {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .s140-part-title {
      flex: 1;
    }
    .s140-part-label {
      color: #777777;
      font-size: 10.5px;
      font-weight: 400;
      white-space: nowrap;
      text-align: right;
    }
    .assignee {
      position: relative;
    }
    .s140-person {
      padding: 1px 0 1px 8px;
      font-size: 11.5px;
      font-weight: 600;
      color: #222222;
    }
    .faded {
      color: rgba(58, 58, 58, 0.28);
      font-weight: 400;
    }
    .s140-event {
      border: 1px solid #f0e4cc;
      border-left: 16px solid #fdf5e6;
      margin: 24px 0;
      padding: 36px 28px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .s140-event-week {
      font-size: 13px;
      color: #444444;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .s140-event-name {
      font-size: 20px;
      font-weight: 700;
      color: #777777;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
  </style>
</head>
<body>
  <div id="s140">${body}</div>
</body>
</html>`;
}

function renderS89SlipHtml(slip: S89SlipData): string {
  const isMain = slip.hallLabel.toLowerCase().includes('main');
  const isAux1 =
    !isMain &&
    (slip.hallLabel.toLowerCase().includes('1') ||
      slip.hallLabel.toLowerCase().includes('aux'));
  const isAux2 = !isMain && slip.hallLabel.toLowerCase().includes('2');

  const studentDisplay =
    slip.studentName && slip.studentName !== 'Not assigned'
      ? slip.studentName
      : '';
  const assistantDisplay = slip.assistantName ?? '';
  const dateDisplay = formatKhmsDate(slip.meetingDate);
  const partDisplay = formatS89PartValue(slip.partTitle, slip.studyPoint);

  return `<div class="slip-wrapper">
    <div class="wrapper">
      <div class="slip-title bold">OUR CHRISTIAN LIFE AND MINISTRY MEETING ASSIGNMENT</div>
      <div class="student">
        <div class="infoline">
          <span class="bold">Name:</span>
          <span class="line"><span class="field bold">${esc(studentDisplay)}</span></span>
        </div>
        <div class="infoline">
          <span class="bold">Assistant:</span>
          <span class="line"><span class="field bold">${esc(assistantDisplay)}</span></span>
        </div>
        <div class="infoline">
          <span class="bold">Date:</span>
          <span class="line"><span class="field bold">${esc(dateDisplay)}</span></span>
        </div>
        <div class="infoline">
          <span class="bold">Part no.:</span>
          <span class="line"><span class="field bold">${esc(partDisplay)}</span></span>
        </div>
      </div>
      <div>
        <div class="bold classesheader">To be given in:</div>
        <div class="classes">
          <div class="room">
            <span class="checkbox${isMain ? ' checked' : ''}">${CHECKMARK_SVG}</span>
            <span>Main Hall</span>
          </div>
          <div class="room">
            <span class="checkbox${isAux1 ? ' checked' : ''}">${CHECKMARK_SVG}</span>
            <span>Auxiliary classroom 1</span>
          </div>
          <div class="room">
            <span class="checkbox${isAux2 ? ' checked' : ''}">${CHECKMARK_SVG}</span>
            <span>Auxiliary classroom 2</span>
          </div>
        </div>
      </div>
      <div class="subnote">
        <strong class="bold">Note to student:</strong>
        The source material and study point for your assignment can be found in the
        <i>Life and Ministry Meeting Workbook</i>. Please review the instructions for the part
        as outlined in <i>Instructions for Our Christian Life and Ministry Meeting</i> (S-38).
      </div>
      <div class="version">S-89-E 11/23</div>
    </div>
  </div>`;
}

export function buildS89SlipsHtml(slips: readonly S89SlipData[]): string {
  const pages: string[] = [];
  for (let i = 0; i < slips.length; i += 4) {
    const chunk = slips.slice(i, i + 4);
    const isLast = i + 4 >= slips.length;
    pages.push(
      `<div class="grid-slips${isLast ? '' : ' page-break'}">${chunk
        .map(renderS89SlipHtml)
        .join('')}</div>`,
    );
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4; margin: 10mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: "Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111111;
      background: #ffffff;
    }
    .grid-slips {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-auto-rows: 132mm;
      gap: 8px;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
    .slip-wrapper {
      background-color: #ffffff;
      border: 1px solid rgba(128, 128, 128, 0.3);
      width: 100%;
      height: 100%;
      padding: 20px 22px;
      font-size: 13px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .wrapper {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .slip-title {
      text-align: center;
      font-size: 14.5px;
      line-height: 1.3;
    }
    .bold {
      font-weight: 700;
    }
    .student {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .infoline {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      width: 100%;
    }
    .infoline > span:first-child {
      white-space: nowrap;
    }
    .line {
      border-bottom: 2px dotted rgba(0, 0, 0, 0.56);
      flex: 1;
      display: flex;
      align-items: flex-end;
      padding-left: 6px;
      min-height: 18px;
    }
    .field {
      color: #070777;
      font-size: 13px;
    }
    .classesheader {
      margin-bottom: 6px;
    }
    .classes {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .room {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-left: 22px;
    }
    .checkbox {
      border: 1px solid #000000;
      width: 13.5px;
      height: 13.5px;
      display: inline-flex;
      position: relative;
      flex-shrink: 0;
    }
    .checkbox:not(.checked) svg {
      display: none;
    }
    .checkbox.checked svg {
      fill: #070750;
      width: 24px;
      height: 24px;
      position: absolute;
      top: -8px;
      left: -5px;
    }
    .subnote {
      text-align: justify;
      font-size: 11.5px;
      line-height: 1.4;
    }
    .version {
      font-size: 11px;
      font-weight: 400;
      color: #222222;
    }
  </style>
</head>
<body>
  ${pages.join('')}
</body>
</html>`;
}
