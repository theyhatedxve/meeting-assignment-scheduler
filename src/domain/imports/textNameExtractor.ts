import { createId, normalizeName } from '../common/dates';
import type { ImportCandidate } from './publisherImport';

const NOISE_PATTERNS: readonly RegExp[] = [
  /^\d+$/,
  /^page\s+\d+/i,
  /^(january|february|march|april|may|june|july|august|september|october|november|december)\b/i,
  /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  /\b(schedule|assignment|congregation|microphone|timer|adjuster|laptop|amplifier|sound|midweek|weekend|chairman|watchtower|treasures|ministry|living|prayer|song|date)\b/i,
];

function cleanCandidateLine(rawLine: string): string {
  return rawLine
    .replace(/^[\d.\-*•)]+\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyPersonName(cleaned: string): boolean {
  if (cleaned.length < 3 || cleaned.length > 60) return false;
  const letterCount = (cleaned.match(/[A-Za-zÀ-ÿ]/g) ?? []).length;
  if (letterCount < 3) return false;
  if (/\d{2,}/.test(cleaned)) return false;
  return !NOISE_PATTERNS.some((pattern) => pattern.test(cleaned));
}

/**
 * Extracts reviewable publisher candidates from raw OCR (PNG) or PDF text.
 * Noise lines are kept unchecked so the coordinator can review or enable them.
 */
export function extractNamesFromRawText(
  rawText: string,
  existingNormalizedNames: ReadonlySet<string>,
): ImportCandidate[] {
  const lines = rawText
    .split(/\r?\n/)
    .map(cleanCandidateLine)
    .filter((line) => line.length >= 2);

  const seen = new Set<string>();
  const results: ImportCandidate[] = [];

  for (const line of lines) {
    const norm = normalizeName(line);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);

    const isDuplicate = existingNormalizedNames.has(norm);
    const looksValid = isLikelyPersonName(line);

    if (!looksValid && line.length > 60) continue;

    results.push({
      id: createId('imp'),
      displayName: line,
      gender: 'brother',
      standing: null,
      selected: looksValid && !isDuplicate,
      isDuplicate,
      skipReason: isDuplicate
        ? 'Already exists in this list'
        : looksValid
          ? null
          : 'Filtered as non-name line (check to include)',
    });
  }

  return results;
}
