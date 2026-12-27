import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import {
  batchInsertPublishers,
  listPublishersByScope,
} from '../data/repositories/publisherRepo';
import {
  parsePublishersCsv,
  type ImportCandidate,
} from '../domain/imports/csvParser';
import { extractNamesFromRawText } from '../domain/imports/textNameExtractor';
import type { PublisherDraft, PublisherScope } from '../domain/publishers/types';

export type ImportSourceKind = 'csv' | 'image' | 'pdf';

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
    source === 'csv'
      ? ['text/csv', 'text/comma-separated-values', 'text/plain']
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

  if (source === 'csv') {
    const content = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    const candidates = parsePublishersCsv(content, existing);
    return {
      cancelled: false,
      fileName: asset.name,
      candidates,
      notice:
        candidates.length === 0
          ? 'No valid publisher names were found in this CSV file.'
          : null,
    };
  }

  if (source === 'pdf') {
    const raw = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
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
  const drafts: PublisherDraft[] = selectedCandidates
    .filter((item) => item.selected)
    .map((item) => ({
      scope,
      displayName: item.displayName,
      gender: item.gender,
      standing: item.standing,
    }));
  return batchInsertPublishers(scope, drafts);
}
