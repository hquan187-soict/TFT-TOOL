/**
 * TFT Tool — Set 19 Collab Flex Solver Domain Model & PBE 19.1 Rules
 *
 * Official Set 19 ("Nhạc Hội Muôn Màu / Prismatic Tour") Collab ("Hợp Tác")
 * datamined eligibility filters, flexible unlockables, Producer bands,
 * Cashout table, Sona BiS/Anti-Shojin guide, and evaluator/solver contracts.
 * STRICT MODE: No `any` allowed.
 */

import { ChampionCost, CompTraitInfo } from '@/types/tft';
import { COLLAB_ELIGIBLE_CHAMPIONS } from '@/data/tft19-collab-groups';

export const COLLAB_RULES = {
  SONA_CHAMPION_ID: 'TFT19_Sona',
  COLLAB_TRAIT_ID: 'TFT19_Collab',
  PRODUCER_TRAIT_ID: 'TFT19_Producer',
  INSPIRATION_DAMAGE_INSTANCES: 8,
  COPY_REWARD_INTERVAL: 7,
  BREAKPOINTS: {
    three: { count: 3, bonusAdApPct: 12 },
    five: { count: 5, bonusAdApPct: 22 },
  },
  SONA_UNLOCK: {
    level: 10,
    inspirations: 20,
  },
  MIN_RANDOM_SLOTS: 3,
  MAX_RANDOM_SLOTS: 6,
  MAX_BASE_TRAITS_FOR_COLLAB: 2,
} as const;

export function normalizeCollabChampionKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeTraitToken(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * 5 Hyperpop units strictly excluded from the Set 19 PBE 19.1 Collab pool.
 */
const HYPERPOP_BANNED_SLUGS = new Set<string>([
  'kobuko',
  'ziggs',
  'lulu',
  'tristana',
  'teemo',
]);

/**
 * Forbidden 7-cost units, 5-cost Capstone/Verticals, and non-flexible unlockables
 * excluded from the random Collab pool per PBE 19.1 datamine.
 */
const FORBIDDEN_COLLAB_SLUGS = new Set<string>([
  'sona',
  'baronnashor',
  'rakan',
  'smeech',
  'akali',
  'akalikda',
  'akalitd',
  'akalitruedamage',
  'aphelios',
  'gwen',
  'janna',
  'leesin',
  'mordekaiser',
  'pyke',
  'taliyah',
  'seraphine',
  'ashe',
  'alistar',
  'thresh',
  'wukong',
  'ngokhong',
  'yasuo',
  'zac',
  'kayle',
  'kaisa',
  'nidalee',
]);

const ELIGIBLE_COLLAB_LOWER_IDS = new Set<string>(
  COLLAB_ELIGIBLE_CHAMPIONS.map((id) => id.toLowerCase())
);

const ELIGIBLE_COLLAB_SLUGS = new Set<string>(
  COLLAB_ELIGIBLE_CHAMPIONS.map((id) => normalizeCollabChampionKey(id))
);

/**
 * Exact 9 Flexible Unlockables allowed inside the random Collab pool (PBE 19.1).
 */
export const FLEXIBLE_COLLAB_UNLOCKABLES = new Set<string>([
  'nasus',
  'renataglasc',
  'evelynn',
  'galio',
  'syndra',
  'tibbers',
  'jinx',
  'vayne',
  'vladimir',
]);

export interface CollabCandidateInput {
  id?: string | null;
  name?: string | null;
  name_en?: string | null;
  cost?: number | null;
  traits?: readonly string[] | null;
  mechanics?: {
    name_en?: string | null;
    traits_en?: readonly string[] | null;
  } | null;
}

function getNormalizedCandidateKeys(champ: CollabCandidateInput): string[] {
  const keys: string[] = [];
  if (champ.id) keys.push(normalizeCollabChampionKey(champ.id));
  if (champ.name) keys.push(normalizeCollabChampionKey(champ.name));
  if (champ.name_en) keys.push(normalizeCollabChampionKey(champ.name_en));
  if (champ.mechanics?.name_en) {
    keys.push(normalizeCollabChampionKey(champ.mechanics.name_en));
  }
  return keys.filter(Boolean);
}

/**
 * Returns true if the champion is one of the 9 flexible unlockables eligible
 * to appear in a Collab pool.
 */
export function isCollabUnlockable(champ: CollabCandidateInput): boolean {
  if (!champ) return false;
  const keys = getNormalizedCandidateKeys(champ);
  return keys.some((k) => FLEXIBLE_COLLAB_UNLOCKABLES.has(k));
}

/**
 * Returns true if a champion is eligible to appear in the random Collab pool
 * per exact Set 19 PBE 19.1 datamined rules:
 * - Excludes Sona & all 7-cost units (Baron Nashor, Rakan, Smeech)
 * - Excludes all champions with >= 3 base traits
 * - Excludes all 5 Hyperpop units (Kobuko, Ziggs, Lulu, Tristana, Teemo)
 * - Excludes forbidden 5-cost Capstone/Verticals & non-flexible unlockables
 */
export function isEligibleCollabCandidate(champ: CollabCandidateInput): boolean {
  if (!champ?.id) return false;
  if (typeof champ.cost === 'number' && champ.cost >= 7) {
    return false;
  }

  const keys = getNormalizedCandidateKeys(champ);
  for (const key of keys) {
    if (HYPERPOP_BANNED_SLUGS.has(key) || FORBIDDEN_COLLAB_SLUGS.has(key)) {
      return false;
    }
  }

  const allTraits = [
    ...(champ.traits ?? []),
    ...(champ.mechanics?.traits_en ?? []),
  ];
  for (const tr of allTraits) {
    if (typeof tr === 'string' && normalizeTraitToken(tr) === 'hyperpop') {
      return false;
    }
  }

  const baseTraits = (champ.traits ?? []).filter(
    (tr) => typeof tr === 'string' && tr.trim().length > 0
  );
  if (baseTraits.length > COLLAB_RULES.MAX_BASE_TRAITS_FOR_COLLAB) {
    return false;
  }

  const lowerId = champ.id.trim().toLowerCase();
  if (/^(?:da_|tft18_)/i.test(lowerId)) {
    return false;
  }
  if (ELIGIBLE_COLLAB_LOWER_IDS.has(lowerId)) {
    return true;
  }
  return ELIGIBLE_COLLAB_SLUGS.has(normalizeCollabChampionKey(champ.id));
}

export interface BilingualText {
  vi: string;
  en: string;
}

export const PRODUCER_BANDS = [
  'K/DA',
  'Heartsteel',
  'Pentakill',
  'True Damage',
  'Ionic Spark',
] as const;

export type ProducerBand = (typeof PRODUCER_BANDS)[number];

export interface CollabCashoutRow {
  stage: BilingualText;
  reward: BilingualText;
  valueNote: BilingualText;
}

export const COLLAB_CASHOUT_TABLE: readonly CollabCashoutRow[] = [
  {
    stage: { vi: 'Stage 2', en: 'Stage 2' },
    reward: {
      vi: 'Tướng 1–2 Vàng ngẫu nhiên (hoặc 1–2g)',
      en: 'Random 1–2g Collab unit (or 1–2g)',
    },
    valueNote: {
      vi: 'Lăn sớm lấy 2★ giữ máu / tích lợi tức',
      en: 'Early 2★ tempo / fast interest',
    },
  },
  {
    stage: { vi: 'Stage 3', en: 'Stage 3' },
    reward: {
      vi: 'Tướng 2–3 Vàng (mốc 14 Cảm Hứng)',
      en: '2–3g Collab unit (~14 Inspirations)',
    },
    valueNote: {
      vi: 'Giữ nhịp Stage 3, đủ 20 Cảm Hứng cho Sona',
      en: 'Stabilizes Stage 3 & completes 20 Inspirations',
    },
  },
  {
    stage: { vi: 'Stage 4', en: 'Stage 4' },
    reward: {
      vi: 'Tướng 3–4 Vàng (hoặc mảnh đồ / vàng)',
      en: '3–4g unit (or gold / component value)',
    },
    valueNote: {
      vi: 'Bù tiền lên Cấp 8–9, chốt carry 4 Vàng',
      en: 'Funds Lv 8–9 push & 4g carry upgrades',
    },
  },
  {
    stage: { vi: 'Stage 5+', en: 'Stage 5+' },
    reward: {
      vi: 'Tướng 4–5 Vàng (mỗi 7 Cảm Hứng)',
      en: '4–5g unit (every 7 Inspirations)',
    },
    valueNote: {
      vi: 'Máy in vàng / tướng Cấp 10 kẹp Sona 7g',
      en: 'Late-game Lv 10 printer alongside 7g Sona',
    },
  },
] as const;

export const SONA_GUIDE = {
  producerBands: PRODUCER_BANDS,
  producerSummary: {
    vi: 'Nhà Sản Xuất (Producer) cho phép chọn 1 trong 5 Ban Nhạc (K/DA, Heartsteel, Pentakill, True Damage, Ionic Spark) để +1 mốc kích hoạt và chuyển SMCK/Tốc Đánh cộng thêm thành SMPT.',
    en: 'Producer lets Sona select 1 of 5 Bands (K/DA, Heartsteel, Pentakill, True Damage, Ionic Spark) for +1 trait count while converting bonus AD/AS into AP.',
  },
  bisItems: [
    {
      id: 'TFT_Item_AdaptiveHelm',
      name: { vi: 'Mũ Thích Nghi', en: 'Adaptive Helm' },
      role: { vi: 'Hồi năng lượng thụ động + SMPT chuẩn nhất', en: 'Best passive mana regen + AP' },
    },
    {
      id: 'TFT_Item_BlueBuff',
      name: { vi: 'Bùa Xanh', en: 'Blue Buff' },
      role: { vi: 'Giảm năng lượng tối đa, tung chiêu liên tục', en: 'Lowers max mana for fast casts' },
    },
    {
      id: 'TFT_Item_Morellonomicon',
      name: { vi: 'Quỷ Thư Morello', en: 'Morellonomicon' },
      role: { vi: 'Vết Thương Sâu diện rộng + SMPT', en: 'AoE anti-heal + AP' },
    },
    {
      id: 'TFT_Item_StatikkShiv',
      name: { vi: 'Trượng Hư Vô', en: 'Void Staff' },
      role: { vi: 'Xuyên Kháng Phép + năng lượng đầu giao tranh', en: 'MR shred + starting mana' },
    },
    {
      id: 'TFT_Item_RabadonsDeathcap',
      name: { vi: 'Mũ Phù Thủy Rabadon', en: 'Rabadon\'s Deathcap' },
      role: { vi: 'Khuếch đại sát thương phép tối đa (Mùa 19)', en: 'Max pure AP scaling (Set 19 rework)' },
    },
  ],
  avoidItem: {
    id: 'TFT_Item_SpearOfShojin',
    name: { vi: 'Ngọn Giáo Shojin', en: 'Spear of Shojin' },
    warning: {
      vi: 'Tránh Ngọn Giáo Shojin — Sona không đánh thường nên hoàn toàn không kích được nội tại hồi năng lượng từ Shojin.',
      en: 'Avoid Spear of Shojin — Sona cannot basic attack and gains zero mana from Shojin.',
    },
  },
} as const;

export type CollabTier = 'S' | 'A' | 'B' | 'C' | 'D';

export type CollabVerdict = 'auto_play' | 'flex_play' | 'situational' | 'skip';

export type CollabRecommendation =
  | 'three_collab_fast_9'
  | 'five_collab_vertical'
  | 'three_collab_econ_only'
  | 'skip';

export interface CollabSubScore {
  score: number; // 0..maxScore integer
  maxScore: 25 | 20 | 10;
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
  earlyCount: number; // 1g - 2g
  midCount: number; // 3g
  highCostCount: number; // 4g - 7g
}

export interface CollabStage2TaxUnit {
  championId: string;
  name: string;
  nameEn: string;
  cost: number;
  iconUrl: string;
  isUnlockable: boolean;
  isFrontline: boolean;
  isFrontlineTank: boolean;
}

export interface CollabStage2TaxPlan {
  recommendedUnits: CollabStage2TaxUnit[];
  hasUnlockedTrio: boolean;
  hasFrontlineTank: boolean;
  unlockedInTrioCount: number;
  targetHitsPerRound: number;
  targetInspirations: number;
  summary: BilingualText;
  tankAdvice: BilingualText;
  unlockablesInPool: CollabStage2TaxUnit[];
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
    traitWeb: CollabSubScore;
    carrySynergy: CollabSubScore;
    econToTen: CollabSubScore;
    unlockFriction: CollabSubScore;
  };
  sonaTaxRecommended: boolean;
  jazzSmeechCombo: boolean;
  strengths: BilingualText[];
  weaknesses: BilingualText[];
  sharedTraits: CollabSharedTrait[];
  costStats: CollabCostStats;
  stage2Tax: CollabStage2TaxPlan;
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
  producerBand?: ProducerBand;
  tacticalNote?: BilingualText;
  builderUrl: string;
  metaAvgPlacement?: number;
  compatibilityScore?: number;
  compatibilityTier?: CollabTier;
  playModeLabel?: BilingualText;
  isLowSonaViability?: boolean;
  lowSonaReason?: BilingualText;
  matchedUnitIds?: string[];
}
