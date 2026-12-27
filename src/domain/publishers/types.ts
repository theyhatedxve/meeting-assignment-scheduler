import { normalizeName } from '../common/dates';

export const PUBLISHER_SCOPES = [
  { key: 'technical', label: 'Technical' },
  { key: 'midweek', label: 'Midweek' },
  { key: 'weekend', label: 'Weekend' },
] as const;

export type PublisherScope = (typeof PUBLISHER_SCOPES)[number]['key'];

export const PUBLISHER_STANDINGS = [
  { key: 'unbaptized', label: 'Unbaptized' },
  { key: 'baptized', label: 'Baptized' },
  { key: 'ministerial-servant', label: 'Ministerial Servant' },
  { key: 'elder', label: 'Elder' },
] as const;

export type PublisherStanding = (typeof PUBLISHER_STANDINGS)[number]['key'];
export type PublisherGender = 'brother' | 'sister';

export interface PublisherCapabilities {
  readonly chairman?: boolean;
  readonly prayer?: boolean;
  readonly bibleReading?: boolean;
  readonly studentTalk?: boolean;
  readonly assistant?: boolean;
  readonly cbsConductor?: boolean;
  readonly cbsReader?: boolean;
  readonly wtConductor?: boolean;
  readonly wtReader?: boolean;
  readonly publicTalk?: boolean;
}

export interface Publisher {
  readonly id: string;
  readonly scope: PublisherScope;
  readonly displayName: string;
  readonly normalizedName: string;
  readonly gender: PublisherGender;
  readonly standing: PublisherStanding | null;
  readonly groupNumber: number | null;
  readonly capabilities: PublisherCapabilities;
  readonly isActive: boolean;
  readonly notes: string | null;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface PublisherDraft {
  readonly scope: PublisherScope;
  readonly displayName: string;
  readonly gender?: PublisherGender;
  readonly standing?: PublisherStanding | null;
  readonly groupNumber?: number | null;
  readonly capabilities?: PublisherCapabilities;
  readonly isActive?: boolean;
  readonly notes?: string | null;
}

export const SISTER_ALLOWED_STANDINGS: readonly PublisherStanding[] = [
  'unbaptized',
  'baptized',
];

export function allowedStandingsForGender(
  gender: PublisherGender,
): readonly (typeof PUBLISHER_STANDINGS)[number][] {
  if (gender === 'sister') {
    return PUBLISHER_STANDINGS.filter((item) =>
      SISTER_ALLOWED_STANDINGS.includes(item.key),
    );
  }
  return PUBLISHER_STANDINGS;
}

export function isPublisherScope(value: unknown): value is PublisherScope {
  return PUBLISHER_SCOPES.some((item) => item.key === value);
}

export function isPublisherStanding(value: unknown): value is PublisherStanding {
  return PUBLISHER_STANDINGS.some((item) => item.key === value);
}

export function publisherStandingLabel(
  standing: PublisherStanding | null | undefined,
): string | null {
  return PUBLISHER_STANDINGS.find((item) => item.key === standing)?.label ?? null;
}

export function parseStandingText(raw: string | null | undefined): PublisherStanding | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  if (clean.includes('elder')) return 'elder';
  if (clean.includes('ministerial') || clean === 'ms') return 'ministerial-servant';
  if (clean.includes('unbaptized')) return 'unbaptized';
  if (clean.includes('baptized')) return 'baptized';
  return null;
}

export function parseGenderText(raw: string | null | undefined): PublisherGender {
  if (!raw) return 'brother';
  const clean = raw.trim().toLowerCase();
  if (clean === 'f' || clean.includes('female') || clean.includes('sister')) {
    return 'sister';
  }
  return 'brother';
}

export function validatePublisherDraft(draft: PublisherDraft): {
  readonly scope: PublisherScope;
  readonly displayName: string;
  readonly normalizedName: string;
  readonly gender: PublisherGender;
  readonly standing: PublisherStanding | null;
  readonly groupNumber: number | null;
  readonly capabilities: PublisherCapabilities;
  readonly isActive: boolean;
  readonly notes: string | null;
} {
  if (!isPublisherScope(draft.scope)) {
    throw new Error('Choose Technical, Midweek, or Weekend scope.');
  }
  const displayName = draft.displayName.trim().replace(/\s+/g, ' ');
  if (displayName.length < 2) {
    throw new Error('Publisher name must be at least 2 characters.');
  }
  if (displayName.length > 80) {
    throw new Error('Publisher name must be 80 characters or fewer.');
  }
  const gender: PublisherGender = draft.gender === 'sister' ? 'sister' : 'brother';
  const standing = draft.standing ?? null;
  if (standing !== null && !isPublisherStanding(standing)) {
    throw new Error('Invalid publisher standing.');
  }
  if (
    gender === 'sister' &&
    standing !== null &&
    !SISTER_ALLOWED_STANDINGS.includes(standing)
  ) {
    throw new Error('Sisters can only be Unbaptized or Baptized.');
  }
  const groupNumber = validateGroupNumber(draft.groupNumber);
  return {
    scope: draft.scope,
    displayName,
    normalizedName: normalizeName(displayName),
    gender,
    standing,
    groupNumber,
    capabilities: draft.capabilities ?? {},
    isActive: draft.isActive ?? true,
    notes: draft.notes?.trim() || null,
  };
}

export function validateGroupNumber(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error('Group number must be a whole number from 1 to 5.');
  }
  return value;
}
