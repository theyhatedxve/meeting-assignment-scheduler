import * as Print from 'expo-print';
import { formatReadableDate } from '../domain/common/dates';
import {
  MIDWEEK_SECTION_LABELS,
  type MidweekMeeting,
  type MidweekSection,
  type S89SlipData,
} from '../domain/midweek/types';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveName(id: string | null, map: ReadonlyMap<string, string>): string {
  if (!id) return 'Not assigned';
  return map.get(id) ?? 'Unknown';
}

function renderWeekHtml(
  meeting: MidweekMeeting,
  nameById: ReadonlyMap<string, string>,
): string {
  const dateLabel = formatReadableDate(meeting.meetingDate);
  if (meeting.specialEvent === 'assembly') {
    return `<div class="week">
      <div class="week-head"><strong>${esc(dateLabel)}</strong> &mdash; No Midweek Meeting (Assembly / Convention)</div>
    </div>`;
  }

  const sections: MidweekSection[] = ['treasures', 'ministry', 'living'];
  const sectionHtml = sections
    .map((sec) => {
      const rows = meeting.parts
        .filter((p) => p.section === sec)
        .map((p) => {
          const who = resolveName(p.primaryPublisherId, nameById);
          const asst = p.assistantPublisherId
            ? ` / ${resolveName(p.assistantPublisherId, nameById)}`
            : '';
          const hallTag = p.hall === 'aux' ? ' [Aux]' : '';
          return `<tr>
            <td class="part">${esc(p.title)} (${p.durationMinutes} min)${esc(hallTag)}</td>
            <td class="who">${esc(who + asst)}</td>
          </tr>`;
        })
        .join('');

      return `<div class="sec-title">${esc(MIDWEEK_SECTION_LABELS[sec])}</div>
        <table>${rows}</table>`;
    })
    .join('');

  return `<div class="week">
    <div class="week-head">
      <strong>${esc(dateLabel)}</strong>
      ${meeting.weeklyBibleReading ? ` &bull; ${esc(meeting.weeklyBibleReading)}` : ''}
      ${meeting.specialEvent === 'co-visit' ? ' &bull; <em>Circuit Overseer Visit</em>' : ''}
    </div>
    <div class="meta-grid">
      <span><strong>Chairman:</strong> ${esc(resolveName(meeting.chairmanPublisherId, nameById))}</span>
      <span><strong>Opening Prayer:</strong> ${esc(resolveName(meeting.openingPrayerPublisherId, nameById))}</span>
      <span><strong>Closing Prayer:</strong> ${esc(resolveName(meeting.closingPrayerPublisherId, nameById))}</span>
      <span><strong>Songs:</strong> ${esc([meeting.openingSong, meeting.middleSong, meeting.closingSong].filter(Boolean).join(', ') || '—')}</span>
    </div>
    ${sectionHtml}
  </div>`;
}

export async function exportMidweekS140Pdf(
  congregationName: string,
  meetings: readonly MidweekMeeting[],
  nameById: ReadonlyMap<string, string>,
): Promise<string> {
  const weeksBody = meetings.map((m) => renderWeekHtml(m, nameById)).join('');
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, Roboto, sans-serif; color: #183130; padding: 24px; background: #FFF; }
    h1 { color: #087A71; font-size: 20px; margin: 0 0 4px 0; }
    .sub { color: #536B65; font-size: 13px; margin: 0 0 18px 0; }
    .week { border: 1px solid #D5E2DE; border-radius: 8px; padding: 14px; margin-bottom: 16px; page-break-inside: avoid; }
    .week-head { background: #E1F3F1; color: #183130; padding: 8px 10px; border-radius: 6px; font-size: 14px; margin-bottom: 10px; }
    .meta-grid { display: flex; flex-wrap: wrap; gap: 10px 20px; font-size: 12px; color: #536B65; margin-bottom: 10px; }
    .sec-title { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #087A71; margin: 10px 0 4px 0; }
    table { width: 100%; border-collapse: collapse; }
    tr { border-bottom: 1px solid #EDF3F1; }
    td { padding: 5px 4px; font-size: 13px; }
    td.part { width: 58%; }
    td.who { width: 42%; font-weight: 600; }
  </style>
</head>
<body>
  <h1>${esc(congregationName || 'Congregation')} &mdash; Midweek Meeting Schedule (S-140)</h1>
  <p class="sub">Our Christian Life and Ministry Meeting</p>
  ${weeksBody}
</body>
</html>`;

  const { uri } = await Print.printToFileAsync({ html });
  return uri;
}

export async function exportS89SlipsPdf(
  congregationName: string,
  slips: readonly S89SlipData[],
): Promise<string> {
  const cards = slips
    .map(
      (s) => `<div class="slip">
        <div class="kicker">OUR CHRISTIAN LIFE AND MINISTRY MEETING</div>
        <div class="title">ASSIGNMENT SLIP (S-89)</div>
        ${congregationName ? `<div class="cong">${esc(congregationName)}</div>` : ''}
        <p><strong>Name:</strong> ${esc(s.studentName)}</p>
        ${s.assistantName ? `<p><strong>Assistant:</strong> ${esc(s.assistantName)}</p>` : ''}
        <p><strong>Date:</strong> ${esc(formatReadableDate(s.meetingDate))}</p>
        <p><strong>Assignment:</strong> ${esc(s.partTitle)}</p>
        ${s.studyPoint ? `<p><strong>Study Point:</strong> ${esc(s.studyPoint)}</p>` : ''}
        <p><strong>Location:</strong> ${esc(s.hallLabel)}</p>
      </div>`,
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, Roboto, sans-serif; color: #183130; padding: 18px; background: #FFF; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .slip { border: 2px solid #087A71; border-radius: 10px; padding: 14px; page-break-inside: avoid; }
    .kicker { font-size: 9px; font-weight: 700; color: #536B65; text-align: center; }
    .title { font-size: 14px; font-weight: 700; color: #087A71; text-align: center; margin-bottom: 4px; }
    .cong { font-size: 11px; color: #536B65; text-align: center; margin-bottom: 8px; }
    p { font-size: 12px; margin: 4px 0; }
  </style>
</head>
<body>
  <div class="grid">${cards}</div>
</body>
</html>`;

  const { uri } = await Print.printToFileAsync({ html });
  return uri;
}
