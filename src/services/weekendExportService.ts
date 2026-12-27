import * as Print from 'expo-print';
import { formatReadableDate } from '../domain/common/dates';
import type { WeekendExportModel } from '../components/export/WeekendScheduleCard';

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
  const speaker = meeting.visitingSpeakerName
    ? `${meeting.visitingSpeakerName}${meeting.visitingCongregation ? ` (${meeting.visitingCongregation})` : ''}`
    : who(meeting.speakerPublisherId, nameById);

  const rows: readonly [string, string][] = [
    ['Chairman', who(meeting.chairmanPublisherId, nameById)],
    ['Opening Song & Prayer', `${meeting.openingSong || '—'} • ${who(meeting.openingPrayerPublisherId, nameById)}`],
    ['Public Talk Theme', meeting.publicTalkTheme || '—'],
    ['Outline #', meeting.publicTalkOutlineNo || '—'],
    ['Public Talk Speaker', speaker],
    ['Middle Song', meeting.middleSong || '—'],
    ['Watchtower Conductor', who(meeting.wtConductorPublisherId, nameById)],
    ['Watchtower Reader', who(meeting.wtReaderPublisherId, nameById)],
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
    body { font-family: -apple-system, Roboto, sans-serif; color: #183130; padding: 32px; background: #FFF; }
    .head { border-bottom: 3px solid #087A71; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { color: #087A71; font-size: 22px; margin: 0 0 4px 0; }
    .sub { color: #536B65; font-size: 14px; margin: 0; }
    table { width: 100%; border-collapse: collapse; }
    tr { border-bottom: 1px solid #E4EBE7; }
    td { padding: 11px 6px; font-size: 14px; }
    td.k { width: 42%; color: #536B65; font-weight: 500; }
    td.v { width: 58%; font-weight: 600; }
  </style>
</head>
<body>
  <div class="head">
    <h1>${esc(model.congregationName || 'Congregation Schedule')}</h1>
    <p class="sub">Weekend Meeting &bull; ${esc(formatReadableDate(meeting.meetingDate))}</p>
  </div>
  <table>${rowsHtml}</table>
</body>
</html>`;

  const { uri } = await Print.printToFileAsync({ html });
  return uri;
}
