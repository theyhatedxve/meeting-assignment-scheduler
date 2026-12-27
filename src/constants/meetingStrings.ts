import type { WolLanguage } from '../domain/imports/wolParser';
import type { MidweekSection } from '../domain/midweek/types';

export const LANGUAGE_OPTIONS = [
  { key: 'en', label: 'English' },
  { key: 'war', label: 'Waray-Waray' },
] as const;

export const MIDWEEK_SECTION_LABELS_BY_LANG: Record<
  WolLanguage,
  Record<MidweekSection, string>
> = {
  en: {
    treasures: "Treasures from God's Word",
    ministry: 'Apply Yourself to the Field Ministry',
    living: 'Living as Christians',
  },
  war: {
    treasures: 'Mga Bahandi Tikang ha Pulong han Dios',
    ministry: 'Magin Mas Epektibo ha Ministeryo',
    living: 'Pagkinabuhi Sugad nga mga Kristiano',
  },
};

export interface DefaultMidweekPartTitles {
  readonly bibleReading: string;
  readonly treasuresTalk: string;
  readonly spiritualGems: string;
  readonly startingConversation: string;
  readonly followingUp: string;
  readonly explainingBeliefs: string;
  readonly localNeeds: string;
  readonly congregationBibleStudy: string;
}

export const MIDWEEK_DEFAULT_PART_TITLES: Record<
  WolLanguage,
  DefaultMidweekPartTitles
> = {
  en: {
    bibleReading: 'Bible Reading',
    treasuresTalk: "Treasures from God's Word Talk",
    spiritualGems: 'Spiritual Gems',
    startingConversation: 'Starting a Conversation',
    followingUp: 'Following Up',
    explainingBeliefs: 'Explaining Your Beliefs',
    localNeeds: 'Local Needs / Living as Christians Part',
    congregationBibleStudy: 'Congregation Bible Study',
  },
  war: {
    bibleReading: 'Pagbasa ha Biblia',
    treasuresTalk: 'Mga Bahandi Tikang ha Pulong han Dios',
    spiritualGems: 'Espirituwal nga mga Hiyas',
    startingConversation: 'Pagtikang hin Pakiistorya',
    followingUp: 'Pagbalik-Bisita',
    explainingBeliefs: 'Pagsaysay han Imo mga Gintotoohan',
    localNeeds: 'Lokal nga mga Panginahanglan',
    congregationBibleStudy: 'Pag-aram han Kongregasyon ha Biblia',
  },
};

export function getMidweekSectionLabel(
  section: MidweekSection,
  language: WolLanguage = 'en',
): string {
  return MIDWEEK_SECTION_LABELS_BY_LANG[language][section];
}

export function getLanguageLabel(language: WolLanguage): string {
  return language === 'war' ? 'Waray-Waray' : 'English';
}
