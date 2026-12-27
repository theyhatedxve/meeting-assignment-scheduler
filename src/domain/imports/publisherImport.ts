import type {
  PublisherDraft,
  PublisherGender,
  PublisherScope,
  PublisherStanding,
} from '../publishers/types';

export interface ImportCandidate {
  readonly id: string;
  readonly displayName: string;
  readonly gender: PublisherGender;
  readonly standing: PublisherStanding | null;
  readonly groupNumber?: number | null;
  readonly notes?: string | null;
  readonly selected: boolean;
  readonly isDuplicate: boolean;
  readonly skipReason: string | null;
  readonly validationError?: string | null;
}

export function selectedPublisherDrafts(
  scope: PublisherScope,
  candidates: readonly ImportCandidate[],
): PublisherDraft[] {
  return candidates.filter((item) => item.selected).map((item) => {
    if (item.validationError) throw new Error(item.validationError);
    return {
      scope,
      displayName: item.displayName,
      gender: item.gender,
      standing: item.standing,
      groupNumber: item.groupNumber,
      notes: item.notes,
    };
  });
}
