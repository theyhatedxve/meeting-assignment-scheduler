import type { MidweekPart } from '../midweek/types';
import {
  publisherStandingLabel,
  type Publisher,
  type PublisherStanding,
} from '../publishers/types';

export type StageRoleKey =
  | 'midweek-chairman'
  | 'midweek-aux-counselor'
  | 'midweek-prayer'
  | 'midweek-treasures'
  | 'midweek-bible-reading'
  | 'midweek-ministry'
  | 'midweek-living'
  | 'midweek-cbs-reader'
  | 'weekend-chairman'
  | 'weekend-prayer'
  | 'weekend-speaker'
  | 'weekend-wt-conductor'
  | 'weekend-wt-reader';

interface RoleRule {
  readonly brothersOnly: boolean;
  readonly allowedStandings: readonly PublisherStanding[];
  readonly preferredStandings?: readonly PublisherStanding[];
  readonly requirementLabel: string;
}

const ROLE_RULES: Record<StageRoleKey, RoleRule> = {
  'midweek-chairman': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Elder or Ministerial Servant brother',
  },
  'midweek-aux-counselor': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Elder or Ministerial Servant brother',
  },
  'midweek-prayer': {
    brothersOnly: true,
    allowedStandings: ['baptized', 'ministerial-servant', 'elder'],
    requirementLabel: 'Baptized, Ministerial Servant, or Elder brother',
  },
  'midweek-treasures': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Ministerial Servant or Elder brother',
  },
  'midweek-bible-reading': {
    brothersOnly: true,
    allowedStandings: ['unbaptized', 'baptized', 'ministerial-servant', 'elder'],
    preferredStandings: ['unbaptized', 'baptized'],
    requirementLabel: 'Brother (Unbaptized/Baptized preferred; MS/Elder allowed)',
  },
  'midweek-ministry': {
    brothersOnly: false,
    allowedStandings: ['unbaptized', 'baptized', 'ministerial-servant', 'elder'],
    requirementLabel: 'Any active publisher',
  },
  'midweek-living': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Ministerial Servant or Elder brother',
  },
  'midweek-cbs-reader': {
    brothersOnly: true,
    allowedStandings: ['baptized', 'ministerial-servant', 'elder'],
    requirementLabel: 'Baptized, Ministerial Servant, or Elder brother',
  },
  'weekend-chairman': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Ministerial Servant or Elder brother',
  },
  'weekend-prayer': {
    brothersOnly: true,
    allowedStandings: ['baptized', 'ministerial-servant', 'elder'],
    requirementLabel: 'Baptized, Ministerial Servant, or Elder brother',
  },
  'weekend-speaker': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Ministerial Servant or Elder brother',
  },
  'weekend-wt-conductor': {
    brothersOnly: true,
    allowedStandings: ['ministerial-servant', 'elder'],
    requirementLabel: 'Ministerial Servant or Elder brother',
  },
  'weekend-wt-reader': {
    brothersOnly: true,
    allowedStandings: ['baptized', 'ministerial-servant', 'elder'],
    requirementLabel: 'Baptized, Ministerial Servant, or Elder brother',
  },
};

export interface StageRoleCheck {
  readonly eligible: boolean;
  readonly preferred: boolean;
  readonly reason: string | null;
}

export function resolveMidweekPartRole(
  part: MidweekPart,
  slot: 'primary' | 'assistant',
): StageRoleKey {
  if (part.section === 'treasures') {
    const isBibleReading =
      part.isStudentPart || /bible reading|pagbasa ha biblia/i.test(part.title);
    return isBibleReading ? 'midweek-bible-reading' : 'midweek-treasures';
  }
  if (part.section === 'ministry') {
    return 'midweek-ministry';
  }
  const isCbs = /bible study|pag-aram ha biblia/i.test(part.title);
  if (slot === 'assistant' && isCbs) {
    return 'midweek-cbs-reader';
  }
  return 'midweek-living';
}

export function checkStageRoleEligibility(
  publisher: Publisher,
  role: StageRoleKey,
): StageRoleCheck {
  if (!publisher.isActive) {
    return { eligible: false, preferred: false, reason: 'Publisher is inactive.' };
  }

  const rule = ROLE_RULES[role];
  if (rule.brothersOnly && publisher.gender === 'sister') {
    return {
      eligible: false,
      preferred: false,
      reason: `Requires ${rule.requirementLabel}.`,
    };
  }

  if (role === 'midweek-ministry') {
    return { eligible: true, preferred: false, reason: null };
  }

  if (!publisher.standing) {
    return {
      eligible: false,
      preferred: false,
      reason: `Standing not set. Requires ${rule.requirementLabel}.`,
    };
  }

  if (!rule.allowedStandings.includes(publisher.standing)) {
    const current = publisherStandingLabel(publisher.standing) ?? publisher.standing;
    return {
      eligible: false,
      preferred: false,
      reason: `${current} is not eligible. Requires ${rule.requirementLabel}.`,
    };
  }

  const preferred = rule.preferredStandings
    ? rule.preferredStandings.includes(publisher.standing)
    : false;

  return { eligible: true, preferred, reason: null };
}
