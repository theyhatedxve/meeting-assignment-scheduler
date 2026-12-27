import * as DocumentPicker from 'expo-document-picker';
import {
  batchInsertPublishers,
  listPublishersByScope,
} from '../data/repositories/publisherRepo';
import { parsePublishersCsv } from '../domain/imports/csvParser';
import { selectedPublisherDrafts, type ImportCandidate } from '../domain/imports/publisherImport';
import { parsePublishersExcel } from '../domain/imports/excelParser';
import { extractNamesFromRawText } from '../domain/imports/textNameExtractor';
import type { PublisherScope } from '../domain/publishers/types';
import {
  readPickedFileBytes,
  readPickedFileText,
  readValidatedPdfText,
} from './localFileReader';

export type ImportSourceKind = 'excel' | 'image' | 'pdf';

export interface OcrEngine {
  readonly extractTextFromImage: (fileUri: string) => Promise<string>;
}

let registeredOcrEngine: OcrEngine | null = null;

export function registerOcrEngine(engine: OcrEngine): void {
  registeredOcrEngine = engine;
}

export interface PickAndParseResult {
  readonly cancelled: boolean;
  readonly fileName: string | null;
  readonly candidates: ImportCandidate[];
  readonly notice: string | null;
}

async function getExistingActiveNormalized(
  scope: PublisherScope,
): Promise<Set<string>> {
  const publishers = await listPublishersByScope(scope, false);
  return new Set(publishers.map((p) => p.normalizedName));
}

/**
 * Lightweight offline extractor for uncompressed text streams inside simple PDFs.
 * For scanned/image-only PDFs, prompts the user to review or paste text.
 */
function extractReadableTextFromPdfBytes(rawLatin1: string): string {
  const chunks: string[] = [];
  const parenMatches = rawLatin1.match(/\(([^()\\]{2,80})\)/g) ?? [];
  for (const match of parenMatches) {
    const inner = match.slice(1, -1).trim();
    if (/[A-Za-z]{2,}/.test(inner) && !/^PDF|Font|Type|Catalog|Pages/i.test(inner)) {
      chunks.push(inner);
    }
  }
  return chunks.join('\n');
}

export async function pickAndParsePublishers(
  source: ImportSourceKind,
  scope: PublisherScope,
): Promise<PickAndParseResult> {
  const mimeTypes =
    source === 'excel'
      ? [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.template',
          'application/vnd.ms-excel',
          'text/csv',
          'text/comma-separated-values',
        ]
      : source === 'pdf'
        ? ['application/pdf']
        : ['image/png', 'image/jpeg', 'image/webp'];

  const picked = await DocumentPicker.getDocumentAsync({
    type: mimeTypes,
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (picked.canceled || !picked.assets?.[0]) {
    return { cancelled: true, fileName: null, candidates: [], notice: null };
  }

  const asset = picked.assets[0];
  const existing = await getExistingActiveNormalized(scope);

  if (source === 'excel') {
    const lowerName = (asset.name ?? '').toLowerCase();
    const isPlainCsv = lowerName.endsWith('.csv') || lowerName.endsWith('.txt');
    const candidates = isPlainCsv
      ? parsePublishersCsv(await readPickedFileText(asset.uri), existing, scope)
      : parsePublishersExcel(await readPickedFileBytes(asset.uri), existing, scope);
    return {
      cancelled: false,
      fileName: asset.name,
      candidates,
      notice:
        candidates.length === 0
          ? scope === 'technical'
            ? 'No publishers to import. In All Publishers, check Technical for the publishers to include, or choose Midweek or Weekend to import the full list.'
            : 'No valid publisher names were found in this Excel/CSV file.'
          : 'Review names, standings and group numbers before importing. When a Technical column is present, only checked publishers enter the Technical list.',
    };
  }

  if (source === 'pdf') {
    const raw = await readValidatedPdfText(asset.uri);
    const extracted = extractReadableTextFromPdfBytes(raw);
    const candidates = extractNamesFromRawText(extracted, existing);
    return {
      cancelled: false,
      fileName: asset.name,
      candidates,
      notice:
        candidates.length === 0
          ? 'This PDF looks scanned or compressed. You can paste names manually below to extract them.'
          : 'Review extracted PDF names before importing.',
    };
  }

  if (!registeredOcrEngine) {
    return {
      cancelled: false,
      fileName: asset.name,
      candidates: [],
      notice:
        'On-device PNG OCR requires a Development Build with ML Kit linked. You can paste names below to import immediately.',
    };
  }

  const ocrText = await registeredOcrEngine.extractTextFromImage(asset.uri);
  const candidates = extractNamesFromRawText(ocrText, existing);
  return {
    cancelled: false,
    fileName: asset.name,
    candidates,
    notice:
      candidates.length === 0
        ? 'No readable names were detected in this image.'
        : 'Review OCR results carefully before importing.',
  };
}

export async function parsePastedNamesForImport(
  rawText: string,
  scope: PublisherScope,
): Promise<ImportCandidate[]> {
  const existing = await getExistingActiveNormalized(scope);
  return extractNamesFromRawText(rawText, existing);
}

export async function commitImportedCandidates(
  scope: PublisherScope,
  selectedCandidates: readonly ImportCandidate[],
): Promise<{ readonly inserted: number; readonly skipped: number }> {
  const drafts = selectedPublisherDrafts(scope, selectedCandidates);
  return batchInsertPublishers(scope, drafts);
}
