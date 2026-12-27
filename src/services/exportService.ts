import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { formatReadableDate } from '../domain/common/dates';
import { TASK_SLOTS, type TechnicalMeetingType } from '../domain/technical/assignments';

export interface TechnicalExportModel {
  readonly congregationName: string;
  readonly meetingType: TechnicalMeetingType;
  readonly meetingDate: string;
  readonly rows: readonly { readonly label: string; readonly assignee: string }[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeFileUri(uri: string): string {
  if (uri.startsWith('file://') || uri.startsWith('content://')) return uri;
  return `file://${uri}`;
}

/**
 * Copies any generated temp file into Paths.cache so Android FileProvider
 * is guaranteed read permission when opening ExpoSharing.shareAsync.
 */
function ensureShareableCacheUri(rawUri: string, extension: 'png' | 'pdf' | 'json'): string {
  const normalized = normalizeFileUri(rawUri);
  const target = new File(Paths.cache, `share-${Date.now()}.${extension}`);
  if (target.exists) {
    target.delete();
  }
  const source = new File(normalized);
  source.copy(target);
  return target.uri;
}

export function buildTechnicalScheduleHtml(model: TechnicalExportModel): string {
  const title = model.congregationName || 'Congregation Schedule';
  const typeLabel =
    model.meetingType === 'midweek' ? 'Midweek Meeting' : 'Weekend Meeting';
  const readableDate = formatReadableDate(model.meetingDate);

  const tableRows = model.rows
    .map(
      (row) => `
      <tr>
        <td class="role">${escapeHtml(row.label)}</td>
        <td class="assignee">${escapeHtml(row.assignee)}</td>
      </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, Roboto, sans-serif; color: #111111; padding: 32px; background: #FFFFFF; }
    .header { border-bottom: 3px solid #111111; padding-bottom: 14px; margin-bottom: 20px; }
    .cong { font-size: 22px; font-weight: 800; color: #111111; margin: 0 0 4px 0; }
    .meta { font-size: 14px; color: #595959; margin: 0; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.8px; color: #595959; margin: 0 0 12px 0; }
    table { width: 100%; border-collapse: collapse; }
    tr { border-bottom: 1px solid #E5E5E5; }
    td { padding: 12px 8px; font-size: 15px; vertical-align: top; }
    td.role { width: 45%; color: #595959; font-weight: 500; }
    td.assignee { width: 55%; color: #111111; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <p class="cong">${escapeHtml(title)}</p>
    <p class="meta">${escapeHtml(typeLabel)} &bull; ${escapeHtml(readableDate)}</p>
  </div>
  <h2>Technical Assignments</h2>
  <table>${tableRows}</table>
</body>
</html>`;
}

export async function captureViewAsPng(
  viewRef: RefObject<ComponentRef<typeof View> | null>,
): Promise<string> {
  if (!viewRef.current) {
    throw new Error('Preview canvas is not ready yet.');
  }
  const rawUri = await captureRef(viewRef as Parameters<typeof captureRef>[0], {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
  });
  return ensureShareableCacheUri(rawUri, 'png');
}

export async function exportTechnicalSchedulePdf(
  model: TechnicalExportModel,
): Promise<string> {
  const html = buildTechnicalScheduleHtml(model);
  const { uri } = await Print.printToFileAsync({ html });
  return ensureShareableCacheUri(uri, 'pdf');
}

export async function shareLocalFile(
  fileUri: string,
  mimeType: string,
  dialogTitle: string,
): Promise<'shared' | 'unavailable'> {
  const available = await Sharing.isAvailableAsync();
  if (!available) return 'unavailable';
  const ext =
    mimeType === 'image/png' ? 'png' : mimeType === 'application/pdf' ? 'pdf' : 'json';
  const safeUri = fileUri.startsWith(Paths.cache.uri)
    ? fileUri
    : ensureShareableCacheUri(fileUri, ext);
  await Sharing.shareAsync(safeUri, { mimeType, dialogTitle });
  return 'shared';
}

export function buildTechnicalExportRows(
  assignments: Record<string, string | null>,
  nameById: ReadonlyMap<string, string>,
): { readonly label: string; readonly assignee: string }[] {
  return TASK_SLOTS.map((slot) => {
    const id = assignments[slot.key] ?? null;
    const assignee = id ? (nameById.get(id) ?? 'Unknown publisher') : 'Not assigned';
    return { label: slot.label, assignee };
  });
}
