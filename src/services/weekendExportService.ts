import { parseCoVisitDetails } from '../domain/common/coVisit';
import { formatReadableDate } from '../domain/common/dates';
import type { WeekendExportModel } from '../components/export/WeekendScheduleCard';
import { exportScheduleHtmlAsPdf } from './exportService';

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function who(id: string | null, map: ReadonlyMap<string, string>): string {
  if (!id) return 'Not assigned';
  return map.get(id) ?? 'Unknown';
}

export async function exportWeekendSchedulePdf(
  model: WeekendExportModel,
): Promise<string> {
  const { meeting, nameById } = model;
  const isCoVisit = meeting.specialEvent === 'co-visit';
  const coDetails = isCoVisit ? parseCoVisitDetails(meeting.notes) : null;
  const coSpeakerName =
    coDetails?.circuitOverseerName ||
    meeting.visitingSpeakerName ||
    'Circuit Overseer';

  const speaker = meeting.visitingSpeakerName
    ? `${meeting.visitingSpeakerName}${meeting.visitingCongregation ? ` (${meeting.visitingCongregation})` : ''}`
    : who(meeting.speakerPublisherId, nameById);

  const rows: readonly (readonly [string, string])[] = [
    ['Chairman', who(meeting.chairmanPublisherId, nameById)],
    ['Opening Song & Prayer', `${meeting.openingSong || '—'} • ${who(meeting.chairmanPublisherId, nameById)}`],
    ['Public Talk Theme', meeting.publicTalkTheme || '—'],
    ['Outline #', meeting.publicTalkOutlineNo || '—'],
    ['Public Talk Speaker', speaker],
    ['Middle Song', meeting.middleSong || '—'],
    [
      isCoVisit ? 'Watchtower Conductor (30 min)' : 'Watchtower Conductor',
      who(meeting.wtConductorPublisherId, nameById),
    ],
    ...(isCoVisit
      ? ([
          [
            'Concluding Service Talk (30 min)',
            coDetails?.serviceTalkTheme
              ? `${coDetails.serviceTalkTheme} — ${coSpeakerName}`
              : coSpeakerName,
          ],
        ] as const)
      : ([['Watchtower Reader', who(meeting.wtReaderPublisherId, nameById)]] as const)),
    ['Closing Song & Prayer', `${meeting.closingSong || '—'} • ${who(meeting.closingPrayerPublisherId, nameById)}`],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) =>
        `<tr><td class="k">${esc(label)}</td><td class="v">${esc(val)}</td></tr>`,
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, Roboto, sans-serif; color: #111111; padding: 32px; background: #FFF; }
    .head { border-bottom: 3px solid #111111; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { color: #111111; font-size: 22px; margin: 0 0 4px 0; }
    .sub { color: #595959; font-size: 14px; margin: 0; }
    table { width: 100%; border-collapse: collapse; }
    tr { border-bottom: 1px solid #E5E5E5; }
    td { padding: 11px 6px; font-size: 14px; }
    td.k { width: 42%; color: #595959; font-weight: 500; }
    td.v { width: 58%; font-weight: 600; }
  </style>
</head>
<body>
  <div class="head">
    <h1>${esc(model.congregationName || 'Congregation Schedule')}</h1>
    <p class="sub">Weekend Meeting &bull; ${esc(formatReadableDate(meeting.meetingDate))}${isCoVisit ? ' &bull; Circuit Overseer Visit' : ''}</p>
  </div>
  <table>${rowsHtml}</table>
</body>
</html>`;

  return exportScheduleHtmlAsPdf(html);
}
