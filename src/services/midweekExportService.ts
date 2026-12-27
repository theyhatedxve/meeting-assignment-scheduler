import type { WolLanguage } from '../domain/imports/wolParser';
import {
  buildMidweekS140Html,
  buildS89SlipsHtml,
} from '../domain/midweek/exportTemplates';
import type { MidweekMeeting, S89SlipData } from '../domain/midweek/types';
import { exportScheduleHtmlAsPdf } from './exportService';

export async function exportMidweekS140Pdf(
  congregationName: string,
  meetings: readonly MidweekMeeting[],
  nameById: ReadonlyMap<string, string>,
  options?: {
    readonly language?: WolLanguage;
    readonly startTime?: string;
  },
): Promise<string> {
  const html = buildMidweekS140Html(congregationName, meetings, nameById, options);
  return exportScheduleHtmlAsPdf(html);
}

export async function exportS89SlipsPdf(
  _congregationName: string,
  slips: readonly S89SlipData[],
): Promise<string> {
  const html = buildS89SlipsHtml(slips);
  return exportScheduleHtmlAsPdf(html);
}
