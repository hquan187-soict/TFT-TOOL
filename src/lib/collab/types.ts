/**
 * TFT Tool — Set 19 Collab Flex Solver Domain Model & Rules
 *
 * Official Set 19 ("Nhạc Hội Muôn Màu / Prismatic Tour") Collab ("Hợp Tác")
 * constants, locked Sona (7g) anchor rules, and evaluator/solver contracts.
 * STRICT MODE: No `any` allowed.
 */

import { ChampionCost, CompTraitInfo } from '@/types/tft';

export const COLLAB_RULES = {
  SONA_CHAMPION_ID: 'TFT19_Sona',
  COLLAB_TRAIT_ID: 'TFT19_Collab',
  PRODUCER_TRAIT_ID: 'TFT19_Producer',
  INSPIRATION_DAMAGE_INSTANCES: 8,
  COPY_REWARD_INTERVAL: 7,
  BREAKPOINTS: {
    three: { count: 3, bonusAdApPct: 8 },
    five: { count: 5, bonusAdApPct: 20 },
  },
  SONA_UNLOCK: {
    level: 10,
    inspirations: 15,
  },
  MIN_RANDOM_SLOTS: 3,
  MAX_RANDOM_SLOTS: 6,
  MAX_BASE_TRAITS_FOR_COLLAB: 2,
} as const;

/**
 * Returns true if a champion is eligible to appear in the random Collab pool.
 * Excludes Sona (the fixed 7-cost anchor) and champions that already have 3+
 * base traits (since they cannot gain an additional Collab trait).
 */
export function isEligibleCollabCandidate(champ: {
  id?: string | null;
  traits?: readonly string[] | null;
}): boolean {
  if (!champ?.id) return false;
  if (champ.id.toLowerCase() === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()) {
    return false;
  }
  const traitCount = (champ.traits ?? []).filter(
    (tr) => typeof tr === 'string' && tr.trim().length > 0
  ).length;
  return traitCount <= COLLAB_RULES.MAX_BASE_TRAITS_FOR_COLLAB;
}

export interface BilingualText {
  vi: string;
  en: string;
}

export type CollabTier = 'S' | 'A' | 'B' | 'C' | 'D';

export type CollabVerdict = 'auto_play' | 'flex_play' | 'situational' | 'skip';

export type CollabRecommendation =
  | 'three_collab_fast_9'
  | 'five_collab_vertical'
  | 'three_collab_econ_only'
  | 'skip';

export interface CollabSubScore {
  score: number; // 0..100 integer
  weight: 0.3 | 0.2;
  label: BilingualText;
  detail: BilingualText;
}

export interface CollabSharedTrait {
  id: string;
  name: string;
  nameEn: string;
  count: number;
  championNames: string[];
  iconUrl?: string;
}

export interface CollabCostStats {
  avgCost: number;
  earlyCount: number;    // 1g - 2g
  midCount: number;      // 3g
  highCostCount: number; // 4g - 7g
}

export interface CollabEvaluationResult {
  score: number; // 0..100 integer
  tier: CollabTier;
  verdict: CollabVerdict;
  recommendation: CollabRecommendation;
  recommendationLabel: BilingualText;
  rationale: BilingualText;
  subScores: {
    earlyTempo: CollabSubScore;
    traitOverlap: CollabSubScore;
    inspirationPace: CollabSubScore;
    metaSynergy: CollabSubScore;
  };
  strengths: BilingualText[];
  weaknesses: BilingualText[];
  sharedTraits: CollabSharedTrait[];
  costStats: CollabCostStats;
}

export interface CollabSuggestedUnit {
  championId: string;
  name: string;
  nameEn: string;
  cost: ChampionCost;
  iconUrl: string;
  traits: string[];
  traitsEn: string[];
  row: 0 | 1 | 2 | 3;
  col: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  starLevel: 1 | 2 | 3 | 4;
  isCollab: boolean;
  isSona: boolean;
  isCarry: boolean;
  isTank: boolean;
  bisItems: string[];
  slotsRequired: number;
}

export interface CollabActiveTrait extends CompTraitInfo {
  id: string;
  name_en: string;
}

export type CollabCompSourceType = 'matched_meta' | 'auto_built';

export type CollabCompBadgeType =
  | 'meta_flex'
  | 'tempo_3_collab'
  | 'cap_5_collab_sona';

export interface CollabCompSuggestion {
  id: string;
  sourceType: CollabCompSourceType;
  badgeType: CollabCompBadgeType;
  title: BilingualText;
  targetLevel: 8 | 9 | 10;
  collabCount: 3 | 5;
  units: CollabSuggestedUnit[];
  activeTraits: CollabActiveTrait[];
  carryUnits: string[];
  carryUnitsEn?: string[];
  overlapChampions?: string[];
  overlapChampionsEn?: string[];
  flexSwapNote?: BilingualText;
  gameplayTip: BilingualText;
  builderUrl: string;
  metaAvgPlacement?: number;
}
