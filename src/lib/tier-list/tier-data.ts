/**
 * TFT Tool — Unified Tier List Hub Data Engine (Set 19 Ground-Truth + Live Telemetry)
 *
 * Strictly client-safe exports (NEVER imports `crypto`, `next/headers`, `next/cache`, or `supabase/admin`).
 * - Paginates `static_entities` (without selecting `name_en` to stay safe before migration 002)
 * - Merges Set 19 ground-truth champions (94), traits (47), emblems (16), items, and augments
 * - Computes weighted global placement mean & signed `delta` for Comps, Units, Items, Traits
 * - Never emits fake Challenger winrates/placements/deltas for Augments
 * - Applies `curated_tiers` overrides at highest precedence
 */

import {
  EntityTelemetryRelation,
  ChampionCost,
  ChampionMechanic,
  EntityTelemetry,
  ItemCategory,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import {
  SET19_AUGMENTS,
  SET19_CHAMPIONS,
  SET19_EMBLEMS,
  SET19_HERO_AUGMENT_IDS,
  SET19_REWORKED_ITEMS,
  SET19_TRAITS,
  Set19AugmentDef,
  Set19ChampionDef,
  Set19ReworkedItemDef,
  Set19TraitDef,
} from '@/lib/adapters/set19-ground-truth';
import {
  createEntityResolverIndex,
  deduplicateAugments,
  generateBilingualCompTitle,
  isGarbageCompTitle,
  isNonPlayableUnit,
  normalizeEntitySlug,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import {
  computeSet19ItemTopHolders,
  getSet19EmblemVisual,
  isProxySet18EmblemUrl,
  ITEM_ALIASES,
  normalizeItemKey,
} from '@/lib/adapters/item-resolver';
import {
  isHiddenOrDummyTrait,
  normalizeTraitKey,
  TRAIT_KEY_ALIASES,
} from '@/lib/adapters/trait-resolver';
import {
  getUnlockCategory,
  getUnlockCondition,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import { TFT18_BASELINE_TELEMETRY_UNITS } from '@/lib/data/baseline-telemetry';
import {
  COMPONENT_NAME_TO_ID,
  ITEM_EN_FALLBACK_BY_KEY,
  TFT_ALL_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_BASE_COMPONENTS,
  TFT_EMBLEM_ITEMS,
  TFT_SPECIAL_ITEMS,
  TFT_STANDARD_ITEMS,
  type ItemMeta,
} from '@/lib/items';

// ============================================================================
// 1. SHARED PUBLIC CONTRACT TYPES & HELPERS
// ============================================================================

export type TierRank = 'S' | 'A' | 'B' | 'C' | 'D';

export const TIER_RANKS: readonly TierRank[] = ['S', 'A', 'B', 'C', 'D'] as const;

export type TierListTabKey = 'comps' | 'units' | 'items' | 'traits' | 'augments';

export type TierListViewMode = 'grid' | 'table';

export type CuratedEntityType = 'comp' | 'unit' | 'item' | 'trait' | 'augment';

export type AugmentCategoryKey =
  | 'silver'
  | 'gold'
  | 'prismatic'
  | 'prismatic_quest'
  | 'hero_augment';

export type AugmentStageTag = '2-1' | '3-2' | '4-2';

export type TraitCategoryKey = 'band' | 'solo' | 'class';

export type ItemFilterCategoryKey =
  | 'craftable'
  | 'emblem'
  | 'artifact'
  | 'radiant_special';

export type DataSourceMode = 'live_telemetry' | 'pbe_curated';

export type HubDataSource = 'live_crawler' | 'pbe_curated';

export interface CuratedTierRecord {
  entity_id: string;
  set_id: string;
  entity_type: CuratedEntityType;
  tier: TierRank;
  stage_tags: string[];
  notes_vi: string | null;
  notes_en: string | null;
  updated_at?: string;
}

export interface TierMiniIcon {
  id: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  cost?: number;
}

export interface TierCompRow {
  id: string;
  tier: TierRank;
  isCurated: boolean;
  isSpicy: boolean;
  isPinned: boolean;
  nameVi: string;
  nameEn: string;
  playstyle: string;
  unlockChainTagVi: string | null;
  unlockChainTagEn: string | null;
  unlockCount: number;
  avgPlacement: number;
  delta: number;
  top4Rate: number;
  winRate: number;
  gamesCount: number;
  dataSource: DataSourceMode;
  coreUnits: Array<{
    championId: string;
    nameVi: string;
    nameEn: string;
    cost: ChampionCost;
    iconUrl: string;
    isCarry: boolean;
    isMainTank: boolean;
    isLocked: boolean;
    bisItems: string[];
  }>;
  coreTraits: Array<{
    traitId: string;
    nameVi: string;
    nameEn: string;
    count: number;
    style: 'bronze' | 'silver' | 'gold' | 'prismatic';
    iconUrl?: string;
  }>;
  teamPlannerCode: string;
  metaComp: MetaComp;
}

export interface TierUnitRow {
  id: string;
  tier: TierRank;
  isCurated: boolean;
  nameVi: string;
  nameEn: string;
  cost: ChampionCost;
  iconUrl: string;
  isLocked: boolean;
  unlockCategory: 'flexible' | 'capstone' | 'chase' | null;
  unlockConditionVi: string | null;
  unlockConditionEn: string | null;
  slotsRequired: number;
  traitsVi: string[];
  traitsEn: string[];
  avgPlacement: number;
  delta: number;
  top4Rate: number;
  winRate: number;
  gamesCount: number;
  dataSource: DataSourceMode;
  topBisItems: TierMiniIcon[];
}

export interface TierItemRow {
  id: string;
  tier: TierRank;
  isCurated: boolean;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  rawCategory: ItemCategory;
  filterCategory: ItemFilterCategoryKey;
  recipeIcons: TierMiniIcon[];
  avgPlacement: number;
  delta: number;
  top4Rate: number;
  gamesCount: number;
  dataSource: DataSourceMode;
  topHolders: TierMiniIcon[];
  descVi: string;
  descEn: string;
}

export interface TierTraitRow {
  id: string;
  tier: TierRank;
  isCurated: boolean;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  traitType: TraitCategoryKey;
  breakpoints: number[];
  unitCount: number;
  avgPlacement: number;
  delta: number;
  top4Rate: number;
  gamesCount: number;
  dataSource: DataSourceMode;
  descVi: string;
  descEn: string;
}

export interface TierAugmentRow {
  id: string;
  tier: TierRank;
  isCurated: boolean;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  category: AugmentCategoryKey;
  rarity: 'silver' | 'gold' | 'prismatic';
  isPrismaticQuest: boolean;
  isHeroAugment: boolean;
  stages: AugmentStageTag[];
  shortEffectVi: string;
  shortEffectEn: string;
  notesVi: string | null;
  notesEn: string | null;
}

export interface TierListHubPayload {
  activeSetId: string;
  setNumber: string;
  patchLabel: string;
  dataSource: HubDataSource;
  processedMatchesCount: number;
  lastUpdated: string | null;
  globalMeanPlacement: number;
  telemetryCoverage: {
    hasLiveUnitTelemetry: boolean;
    hasLiveItemTelemetry: boolean;
    hasLiveTraitTelemetry: boolean;
    hasCuratedOverrides: boolean;
  };
  comps: TierCompRow[];
  units: TierUnitRow[];
  items: TierItemRow[];
  traits: TierTraitRow[];
  augments: TierAugmentRow[];
  availableTraits: Array<{ id: string; nameVi: string; nameEn: string }>;
  staticEntities: StaticEntity[];
  entityTelemetry: EntityTelemetry[];
}

const TIER_ORDER_MAP: Record<TierRank, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
};

export function getTierColorVars(tier: TierRank): { color: string; bg: string } {
  const lower = tier.toLowerCase();
  return {
    color: `var(--tier-${lower})`,
    bg: `var(--tier-${lower}-bg)`,
  };
}

export interface TierFrameClasses {
  frameClass: string;
  bannerClass: string;
  badgeClass: string;
  solidVar: string;
  borderVar: string;
  headerTextVar: string;
  glowVar: string;
}

const TIER_FRAME_CLASSES_MAP: Record<TierRank, TierFrameClasses> = {
  S: {
    frameClass: 'tier-frame-s',
    bannerClass: 'tier-banner-s',
    badgeClass: 'tier-badge-s',
    solidVar: 'var(--tier-frame-s-solid)',
    borderVar: 'var(--tier-frame-s-border)',
    headerTextVar: 'var(--tier-frame-s-header-text)',
    glowVar: 'var(--tier-frame-s-glow)',
  },
  A: {
    frameClass: 'tier-frame-a',
    bannerClass: 'tier-banner-a',
    badgeClass: 'tier-badge-a',
    solidVar: 'var(--tier-frame-a-solid)',
    borderVar: 'var(--tier-frame-a-border)',
    headerTextVar: 'var(--tier-frame-a-header-text)',
    glowVar: 'var(--tier-frame-a-glow)',
  },
  B: {
    frameClass: 'tier-frame-b',
    bannerClass: 'tier-banner-b',
    badgeClass: 'tier-badge-b',
    solidVar: 'var(--tier-frame-b-solid)',
    borderVar: 'var(--tier-frame-b-border)',
    headerTextVar: 'var(--tier-frame-b-header-text)',
    glowVar: 'var(--tier-frame-b-glow)',
  },
  C: {
    frameClass: 'tier-frame-c',
    bannerClass: 'tier-banner-c',
    badgeClass: 'tier-badge-c',
    solidVar: 'var(--tier-frame-c-solid)',
    borderVar: 'var(--tier-frame-c-border)',
    headerTextVar: 'var(--tier-frame-c-header-text)',
    glowVar: 'var(--tier-frame-c-glow)',
  },
  D: {
    frameClass: 'tier-frame-d',
    bannerClass: 'tier-banner-d',
    badgeClass: 'tier-badge-d',
    solidVar: 'var(--tier-frame-d-solid)',
    borderVar: 'var(--tier-frame-d-border)',
    headerTextVar: 'var(--tier-frame-d-header-text)',
    glowVar: 'var(--tier-frame-d-glow)',
  },
};

export function getTierFrameClasses(tier: TierRank): TierFrameClasses {
  return TIER_FRAME_CLASSES_MAP[tier] ?? TIER_FRAME_CLASSES_MAP.D;
}

export function tierRankOrder(tier: TierRank): number {
  return TIER_ORDER_MAP[tier] ?? 4;
}

// ============================================================================
// 2. INTERNAL CONSTANTS & NORMALIZATION HELPERS
// ============================================================================

const VALID_TIER_SET = new Set<string>(TIER_RANKS);
const VALID_STAGE_SET = new Set<AugmentStageTag>(['2-1', '3-2', '4-2']);

const OUTDATED_MOCK_SIGNATURES = new Set<string>([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

const PURGED_ITEM_IDS = new Set<string>([
  'tft18_item_darkfairyfruit',
  'tft18_item_faeriequeenscrown',
  'tft18_item_queenguardsarmor',
]);

const TACTICIAN_SLUGS = new Set<string>([
  'forceofnature',
  'tacticianscrown',
  'tacticiansring',
  'tacticianscape',
  'tacticiansscepter',
  'tacticiansshield',
]);

const STATIC_ITEM_NAMES_EN: Record<string, string> = {
  infinityedge: 'Infinity Edge',
  lastwhisper: 'Last Whisper',
  bloodthirster: 'Bloodthirster',
  madredsbloodrazor: 'Giant Slayer',
  giantslayer: 'Giant Slayer',
  deathblade: 'Deathblade',
  guardianangel: 'Edge of Night',
  edgeofnight: 'Edge of Night',
  steraksgage: "Sterak's Gage",
  hextechgunblade: 'Hextech Gunblade',
  spearofshojin: 'Spear of Shojin',
  bluebuff: 'Blue Buff',
  jeweledgauntlet: 'Jeweled Gauntlet',
  rabadonsdeathcap: "Rabadon's Deathcap",
  archangelsstaff: "Archangel's Staff",
  leviathan: "Nashor's Tooth",
  nashorstooth: "Nashor's Tooth",
  morellonomicon: 'Morellonomicon',
  voidstaff: 'Void Staff',
  statikkshiv: 'Void Staff',
  guinsoosrageblade: "Guinsoo's Rageblade",
  unstableconcoction: 'Hand of Justice',
  handofjustice: 'Hand of Justice',
  titansresolve: "Titan's Resolve",
  rapidfirecannon: 'Red Buff',
  redbuff: 'Sunfire Cape',
  sunfirecape: 'Sunfire Cape',
  powergauntlet: "Striker's Flail",
  strikersflail: "Striker's Flail",
  guardbreaker: "Striker's Flail",
  warmogsarmor: "Warmog's Armor",
  dragonsclaw: "Dragon's Claw",
  bramblevest: 'Bramble Vest',
  gargoylestoneplate: 'Gargoyle Stoneplate',
  nightharvester: 'Steadfast Heart',
  steadfastheart: 'Steadfast Heart',
  frozenheart: "Protector's Vow",
  protectorsvow: "Protector's Vow",
  crownguard: 'Crownguard',
  redemption: 'Spirit Visage',
  spiritvisage: 'Spirit Visage',
  spiritvisagerr: 'Spirit Visage',
  ionicspark: 'Ionic Spark',
  quicksilver: 'Quicksilver',
  spectralgauntlet: 'Evenshroud',
  evenshroud: 'Evenshroud',
  adaptivehelm: 'Adaptive Helm',
  thiefsgloves: "Thief's Gloves",
  runaanshurricane: "Kraken's Fury",
  krakenslayer: "Kraken's Fury",
  krakensfury: "Kraken's Fury",
  forceofnature: "Tactician's Crown",
  tacticianscrown: "Tactician's Crown",
  tacticiansring: "Tactician's Cape",
  tacticianscape: "Tactician's Cape",
  tacticiansscepter: "Tactician's Shield",
  tacticiansshield: "Tactician's Shield",
  ornnmuramana: 'Manazane',
  ornninfinityforce: 'Infinity Force',
  ornnzhonyasparadox: "Zhonya's Paradox",
  ornntrickstersglass: "Trickster's Glass",
  ornneternalwinter: 'Eternal Winter',
  ornnhullbreaker: 'Hullcrusher',
  artifactstatikkshiv: "Statikk's Favor",
  artifactwitheringrelic: 'Withering Relic',
  artifacttheindomitable: 'The Indomitable',
  artifactinnervatinglocket: 'Innervating Locket',
  supportlocket: 'Locket of the Iron Solari',
  supportzzrotportal: "Zz'Rot Portal",
  supportchalice: 'Chalice of Power',
  supportzephyr: 'Zephyr',
  supportzekesherald: "Zeke's Herald",
  supportaegisofthelegion: 'Aegis of the Legion',
  infinityedgeradiant: 'Radiant Infinity Edge',
  rabadonsdeathcapradiant: "Radiant Rabadon's Deathcap",
  warmogsarmorradiant: "Radiant Warmog's Armor",
  bluebuffradiant: 'Radiant Blue Buff',
  bloodthirsterradiant: 'Radiant Bloodthirster',
  spearofshojinradiant: 'Radiant Spear of Shojin',
  guinsoosragebladeradiant: "Radiant Guinsoo's Rageblade",
};

const AUGMENT_TIER_OVERRIDES_BASE: Record<string, TierRank> = {
  tft19_augment_kdaprismatictour: 'S',
  tft19_augment_pentakillprismatictour: 'S',
  tft19_augment_heartsteelprismatictour: 'S',
  tft19_augment_ionicsparkprismatictour: 'S',
  tft19_augment_truedamageprismatictour: 'S',
  tft19_augment_hangobaron: 'S',
  tft19_augment_lataday: 'S',
  tft19_augment_magianlan: 'S',
  tft19_augment_elisehero: 'S',
  tft19_augment_setthero: 'S',
  tft19_augment_anniehero: 'A',
  tft19_augment_kennenhero: 'A',
  tft19_augment_lilliahero: 'A',
  tft19_augment_renektonhero: 'A',
  tft19_augment_thoathuannhanban: 'A',
  tft19_augment_mohinhdacap: 'A',
  tft19_augment_rerollexe: 'A',
  tft19_augment_managementtrack: 'B',
};

const CURATED_PBE_ITEM_TIERS: Record<string, TierRank> = {
  bluebuff: 'S',
  jeweledgauntlet: 'S',
  rabadonsdeathcap: 'S',
  infinityedge: 'S',
  lastwhisper: 'S',
  warmogsarmor: 'S',
  guinsoosrageblade: 'S',
  crownguard: 'S',
  spearofshojin: 'A',
  bloodthirster: 'A',
  titansresolve: 'A',
  dragonsclaw: 'A',
  bramblevest: 'A',
  gargoylestoneplate: 'A',
  redbuff: 'A',
  rapidfirecannon: 'A',
  morellonomicon: 'A',
  hextechgunblade: 'A',
  steraksgage: 'A',
  guardianangel: 'A',
  unstableconcoction: 'B',
  archangelsstaff: 'B',
  leviathan: 'B',
  madredsbloodrazor: 'B',
  powergauntlet: 'B',
  ionicspark: 'B',
  spectralgauntlet: 'B',
  nightharvester: 'B',
  frozenheart: 'B',
  redemption: 'B',
  runaanshurricane: 'B',
  statikkshiv: 'B',
  adaptivehelm: 'C',
  quicksilver: 'C',
  thiefsgloves: 'C',
  deathblade: 'C',
};

function isTierRank(value: unknown): value is TierRank {
  return typeof value === 'string' && VALID_TIER_SET.has(value.toUpperCase());
}

function toTierRank(value: unknown): TierRank | null {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  return VALID_TIER_SET.has(upper) ? (upper as TierRank) : null;
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function sanitizeCleanText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/@[^@]+@/g, '')
    .replace(/\{[0-9a-fA-F]{8}\}/g, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/%i:[A-Za-z0-9_]+%/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned || cleaned.toLowerCase() === 'null') return '';
  return cleaned;
}

function isExcludedSet18OrDummy(
  id: string,
  iconUrl?: string,
  isSet19Mode = true
): boolean {
  if (!id) return true;
  const lowerId = id.toLowerCase();
  if (isSet19Mode && /^(?:da_18_|da_|tft18_)/i.test(lowerId)) return true;
  if (/_item$/i.test(lowerId)) return true;
  if (PURGED_ITEM_IDS.has(lowerId)) return true;
  const icon = (iconUrl || '').toLowerCase();
  if (icon.includes('set18_mechanicicon') || icon.includes('zaps/wands')) {
    return true;
  }
  return false;
}

function extractMechanicsTier(entity?: StaticEntity | null): TierRank | null {
  if (!entity?.mechanics || typeof entity.mechanics !== 'object') return null;
  const mech = entity.mechanics as unknown as Record<string, unknown>;
  return toTierRank(mech.tier);
}

function placementToTier(avgPlacement: number): TierRank {
  if (avgPlacement <= 3.85) return 'S';
  if (avgPlacement <= 4.15) return 'A';
  if (avgPlacement <= 4.45) return 'B';
  if (avgPlacement <= 4.75) return 'C';
  return 'D';
}

function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10) / 10;
}

function normalizeRatePercent(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return round1(raw);
}

function computeDelta(avgPlacement: number, globalMean: number): number {
  return round2(avgPlacement - globalMean);
}

function clampChampionCost(cost: number): ChampionCost {
  if (cost >= 7) return 7;
  if (cost === 6) return 6;
  if (cost === 5) return 5;
  if (cost === 4) return 4;
  if (cost === 3) return 3;
  if (cost === 2) return 2;
  return 1;
}

function canonicalItemSlug(rawId: string): string {
  const norm = normalizeItemKey(rawId);
  if (!norm) return '';
  return ITEM_ALIASES[norm] || norm;
}

function getMechanicsRecord(entity?: StaticEntity | null): Record<string, unknown> {
  if (!entity?.mechanics || typeof entity.mechanics !== 'object') return {};
  return entity.mechanics as unknown as Record<string, unknown>;
}

// ============================================================================
// 3. TELEMETRY & CURATED OVERRIDE LOOKUP HELPERS
// ============================================================================

function computeGlobalWeightedMean(telemetry: EntityTelemetry[]): number {
  let weightedSum = 0;
  let totalGames = 0;

  for (const row of telemetry) {
    if (!row || row.entity_type === 'augment') continue;
    const games = Number(row.games_count);
    const avg = Number(row.avg_placement);
    if (games >= 3 && Number.isFinite(avg) && avg >= 1 && avg <= 8) {
      weightedSum += avg * games;
      totalGames += games;
    }
  }

  if (totalGames <= 0) return 4.5;
  return round2(weightedSum / totalGames);
}

function buildCuratedMap(records: CuratedTierRecord[]): Map<string, CuratedTierRecord> {
  const map = new Map<string, CuratedTierRecord>();
  for (const rec of records) {
    if (!rec || !rec.entity_id || !rec.entity_type || !isTierRank(rec.tier)) {
      continue;
    }
    const idLower = rec.entity_id.trim().toLowerCase();
    map.set(`${rec.entity_type}:${idLower}`, rec);
    if (!map.has(idLower)) {
      map.set(idLower, rec);
    }
  }
  return map;
}

function findCuratedOverride(
  curatedMap: Map<string, CuratedTierRecord>,
  entityType: CuratedEntityType,
  id: string,
  altSlug?: string
): CuratedTierRecord | null {
  const idLower = id.trim().toLowerCase();
  const exact = curatedMap.get(`${entityType}:${idLower}`);
  if (exact) return exact;
  if (altSlug) {
    const slugLower = altSlug.trim().toLowerCase();
    const byAlt = curatedMap.get(`${entityType}:${slugLower}`);
    if (byAlt) return byAlt;
  }
  return null;
}

function buildTelemetryLookup(
  telemetry: EntityTelemetry[]
): Map<string, EntityTelemetry> {
  const map = new Map<string, EntityTelemetry>();
  for (const row of telemetry) {
    if (!row || !row.id || !row.entity_type) continue;
    if (Number(row.games_count) < 3) continue;

    const type = row.entity_type;
    const idLower = row.id.trim().toLowerCase();
    map.set(`${type}:${idLower}`, row);

    if (type === 'unit') {
      const slug = normalizeEntitySlug(row.id, 'unit');
      if (slug && !map.has(`unit:${slug}`)) map.set(`unit:${slug}`, row);
    } else if (type === 'trait') {
      const tSlug = normalizeTraitKey(row.id);
      const aliased = TRAIT_KEY_ALIASES[tSlug] || tSlug;
      if (tSlug && !map.has(`trait:${tSlug}`)) map.set(`trait:${tSlug}`, row);
      if (aliased && !map.has(`trait:${aliased}`)) map.set(`trait:${aliased}`, row);
    } else if (type === 'item') {
      const norm = normalizeItemKey(row.id);
      const canon = ITEM_ALIASES[norm] || norm;
      if (norm && !map.has(`item:${norm}`)) map.set(`item:${norm}`, row);
      if (canon && !map.has(`item:${canon}`)) map.set(`item:${canon}`, row);
    }
  }
  return map;
}

function lookupLiveTelemetry(
  map: Map<string, EntityTelemetry>,
  type: 'unit' | 'item' | 'trait',
  id: string,
  extraKeys: string[] = []
): EntityTelemetry | null {
  const idLower = id.trim().toLowerCase();
  const direct = map.get(`${type}:${idLower}`);
  if (direct) return direct;

  if (type === 'unit') {
    const slug = normalizeEntitySlug(id, 'unit');
    if (slug) {
      const hit = map.get(`unit:${slug}`);
      if (hit) return hit;
    }
  } else if (type === 'trait') {
    const tKey = normalizeTraitKey(id);
    const aliased = TRAIT_KEY_ALIASES[tKey] || tKey;
    const hit =
      (tKey ? map.get(`trait:${tKey}`) : undefined) ??
      (aliased ? map.get(`trait:${aliased}`) : undefined);
    if (hit) return hit;
  } else if (type === 'item') {
    const norm = normalizeItemKey(id);
    const canon = ITEM_ALIASES[norm] || norm;
    const hit =
      (norm ? map.get(`item:${norm}`) : undefined) ??
      (canon ? map.get(`item:${canon}`) : undefined);
    if (hit) return hit;
  }

  for (const k of extraKeys) {
    if (!k) continue;
    const hit = map.get(`${type}:${k.trim().toLowerCase()}`);
    if (hit) return hit;
  }
  return null;
}

// ============================================================================
// 4. MERGED ENTITY BUILDERS (SET 19 GROUND TRUTH + LIVE DB OVERLAY)
// ============================================================================

function extractLeadingStatBonuses(descVi?: string): string[] {
  if (!descVi) return [];
  const trimmed = descVi.trim();
  if (!trimmed.startsWith('+')) return [];
  const firstSentence = trimmed.split('.')[0] || trimmed;
  return firstSentence
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('+'));
}

function getReworkedItemDef(
  itemId: string,
  isSet19: boolean
): Set19ReworkedItemDef | undefined {
  if (!isSet19) return undefined;
  const direct = SET19_REWORKED_ITEMS[itemId];
  if (direct) return direct;
  const norm = normalizeItemKey(itemId);
  const canon = ITEM_ALIASES[norm] || norm;
  for (const def of Object.values(SET19_REWORKED_ITEMS)) {
    const defNorm = normalizeItemKey(def.id);
    if (defNorm === norm || defNorm === canon) return def;
  }
  return undefined;
}

function getItemEnFallback(itemId: string): { nameEn: string; descEn: string } | undefined {
  const norm = normalizeItemKey(itemId);
  const canon = ITEM_ALIASES[norm] || norm;
  return ITEM_EN_FALLBACK_BY_KEY[norm] || ITEM_EN_FALLBACK_BY_KEY[canon];
}

function mergeStaticEntitiesForTooltip(
  dbEntities: StaticEntity[],
  resolvedSetId: string,
  isSet19: boolean
): StaticEntity[] {
  const merged: StaticEntity[] = [];
  const seen = new Set<string>();
  const seenCanonItems = new Set<string>();

  const set19ChampById = new Map(
    SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c])
  );
  const set19ChampBySlug = new Map<string, Set19ChampionDef>();
  for (const c of SET19_CHAMPIONS) {
    const slug = normalizeEntitySlug(c.id, 'unit');
    if (slug && !set19ChampBySlug.has(slug)) set19ChampBySlug.set(slug, c);
  }

  const set19EmblemByNorm = new Map(
    SET19_EMBLEMS.map((e) => [normalizeItemKey(e.id), e])
  );
  const legacyMetaByNorm = new Map<string, ItemMeta>();
  for (const meta of Object.values(TFT_ALL_ITEMS)) {
    const norm = normalizeItemKey(meta.id);
    if (norm && !legacyMetaByNorm.has(norm)) legacyMetaByNorm.set(norm, meta);
  }

  for (const ent of dbEntities) {
    if (!ent || !ent.id) continue;
    if (isExcludedSet18OrDummy(ent.id, ent.icon_url, isSet19)) continue;
    if (ent.entity_type === 'champion') {
      if (isNonPlayableUnit(ent.id) || ent.cost < 1 || ent.cost > 7) continue;
    }
    const key = `${ent.entity_type}:${ent.id.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (ent.entity_type === 'champion' && isSet19) {
      const slug = normalizeEntitySlug(ent.id, 'unit');
      const gt =
        set19ChampById.get(ent.id.toLowerCase()) ??
        (slug ? set19ChampBySlug.get(slug) : undefined);
      if (gt) {
        const existingUnlock =
          ent.mechanics && ent.mechanics.type === 'unlockable'
            ? ent.mechanics
            : undefined;
        const isLegacyPlaceholderStats = Boolean(
          gt.stats &&
            !ent.stats?.ability &&
            ent.stats?.armor === 35 &&
            ent.stats?.magicResist === 35 &&
            ent.stats?.attackSpeed === 0.75 &&
            ent.stats?.initialMana === 20 &&
            ent.stats?.maxMana === 80
        );
        const mergedStats = {
          ...(gt.stats ?? {}),
          ...(isLegacyPlaceholderStats ? {} : ent.stats ?? {}),
          range: isLegacyPlaceholderStats
            ? gt.stats?.range ?? gt.range ?? 1
            : ent.stats?.range ?? gt.stats?.range ?? gt.range,
          ability:
            ent.stats?.ability ??
            (gt.ability
              ? {
                  ...gt.ability,
                  icon_url: gt.ability.icon_url || ent.icon_url || gt.icon,
                }
              : undefined),
          descriptionVi:
            ent.stats?.descriptionVi ?? gt.ability?.description,
          descriptionEn:
            ent.stats?.descriptionEn ??
            gt.ability?.description_en ??
            gt.ability?.description,
        };
        const gtAbilityMechFields = gt.ability
          ? {
              ability_name_en:
                ent.mechanics?.ability_name_en ||
                gt.ability.name_en ||
                gt.ability.name,
              desc_vi: ent.mechanics?.desc_vi || gt.ability.description,
              desc_en:
                ent.mechanics?.desc_en ||
                gt.ability.description_en ||
                gt.ability.description,
            }
          : {};
        const mergedMechanics: ChampionMechanic = gt.isLocked
          ? {
              ...(ent.mechanics || {}),
              type: 'unlockable',
              name_en: ent.mechanics?.name_en || gt.nameEn,
              traits_en:
                ent.mechanics?.traits_en && ent.mechanics.traits_en.length > 0
                  ? ent.mechanics.traits_en
                  : gt.traitsEn,
              ...gtAbilityMechFields,
              isLocked: true,
              unlockCategory:
                existingUnlock?.unlockCategory || gt.unlockCategory,
              unlockCondition_vi:
                existingUnlock?.unlockCondition_vi ||
                existingUnlock?.unlockConditionVi ||
                gt.unlockCondition_vi,
              unlockCondition_en:
                existingUnlock?.unlockCondition_en ||
                existingUnlock?.unlockCondition ||
                gt.unlockCondition_en,
              slotsRequired:
                existingUnlock?.slotsRequired ?? gt.slotsRequired,
            }
          : {
              ...(ent.mechanics || { type: 'standard' }),
              name_en: ent.mechanics?.name_en || gt.nameEn,
              traits_en:
                ent.mechanics?.traits_en && ent.mechanics.traits_en.length > 0
                  ? ent.mechanics.traits_en
                  : gt.traitsEn,
              ...gtAbilityMechFields,
            };
        merged.push({
          ...ent,
          name: ent.name?.trim() || gt.name,
          name_en: ent.name_en?.trim() || ent.mechanics?.name_en?.trim() || gt.nameEn,
          stats: mergedStats,
          mechanics: mergedMechanics,
        });
        continue;
      }
    }

    if (ent.entity_type === 'item') {
      const norm = normalizeItemKey(ent.id);
      const canon = canonicalItemSlug(ent.id);
      if (canon) seenCanonItems.add(canon);
      const reworked = getReworkedItemDef(ent.id, isSet19);
      const fallbackEn = getItemEnFallback(ent.id);
      const legacyMeta =
        legacyMetaByNorm.get(norm) ?? legacyMetaByNorm.get(canon);
      const embDef = set19EmblemByNorm.get(norm);

      const nameVi = reworked?.nameVi || ent.name;
      const nameEn =
        reworked?.nameEn ||
        ent.name_en?.trim() ||
        ent.mechanics?.name_en?.trim() ||
        fallbackEn?.nameEn ||
        nameVi;
      const descVi =
        reworked?.descriptionVi ||
        ent.mechanics?.desc_vi ||
        ent.stats?.descriptionVi ||
        legacyMeta?.description ||
        '';
      const descEn =
        reworked?.descriptionEn ||
        ent.mechanics?.desc_en ||
        ent.stats?.descriptionEn ||
        fallbackEn?.descEn ||
        descVi;

      const existingStatBonuses = ent.stats?.statBonuses;
      let statBonuses =
        reworked?.statBonusesVi && reworked.statBonusesVi.length > 0
          ? reworked.statBonusesVi
          : Array.isArray(existingStatBonuses) && existingStatBonuses.length > 0
          ? existingStatBonuses
          : legacyMeta?.statBonuses && legacyMeta.statBonuses.length > 0
          ? legacyMeta.statBonuses
          : extractLeadingStatBonuses(descVi);

      if (statBonuses.length === 0 && embDef) {
        statBonuses = extractLeadingStatBonuses(embDef.descriptionVi);
      }
      if (statBonuses.length === 0 && (TACTICIAN_SLUGS.has(norm) || TACTICIAN_SLUGS.has(canon))) {
        statBonuses = ['+1 Quy mô đội hình'];
      }
      if (statBonuses.length === 0 && (canon === 'guardianangel' || norm === 'guardianangel' || norm === 'edgeofnight')) {
        statBonuses = ['+10% SMCK', '+10 SMPT', '+15% Tốc Đánh', '+20 Giáp'];
      }

      merged.push({
        ...ent,
        name: nameVi,
        name_en: nameEn,
        icon_url: reworked?.iconUrl || ent.icon_url,
        stats: {
          ...ent.stats,
          descriptionVi: descVi || ent.stats?.descriptionVi,
          descriptionEn: descEn || ent.stats?.descriptionEn,
          ...(statBonuses.length > 0 ? { statBonuses } : {}),
        },
        mechanics: {
          ...ent.mechanics,
          name_en: nameEn,
          ...(embDef ? { composition: embDef.composition } : /^(?:tft19_item_)?(?:hyperpop|juggernaut|gufeng)emblem(?:item)?$/i.test(ent.id) ? { composition: [] } : {}),
          desc_vi: descVi || ent.mechanics?.desc_vi,
          desc_en: descEn || ent.mechanics?.desc_en,
        },
      });
      continue;
    }

    merged.push(ent);
  }

  if (isSet19) {
    for (const c of SET19_CHAMPIONS) {
      const key = `champion:${c.id.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const seedStats = c.stats
        ? {
            ...c.stats,
            ...(c.ability
              ? {
                  ability: { ...c.ability, icon_url: c.ability.icon_url || c.icon },
                  descriptionVi: c.ability.description,
                  descriptionEn: c.ability.description_en || c.ability.description,
                }
              : {}),
          }
        : c.range !== undefined
        ? { range: c.range }
        : {};
      const abilityMech = c.ability
        ? {
            ability_name_en: c.ability.name_en || c.ability.name,
            desc_vi: c.ability.description,
            desc_en: c.ability.description_en || c.ability.description,
          }
        : {};
      merged.push({
        id: c.id,
        set_id: resolvedSetId,
        entity_type: 'champion',
        name: c.name,
        name_en: c.nameEn,
        icon_url: c.icon,
        cost: c.cost,
        traits: c.traits,
        stats: seedStats,
        mechanics: c.isLocked
          ? {
              type: 'unlockable',
              name_en: c.nameEn,
              traits_en: c.traitsEn,
              ...abilityMech,
              isLocked: true,
              unlockCategory: c.unlockCategory,
              unlockCondition_vi: c.unlockCondition_vi,
              unlockCondition_en: c.unlockCondition_en,
              slotsRequired: c.slotsRequired,
            }
          : {
              type: 'standard',
              name_en: c.nameEn,
              traits_en: c.traitsEn,
              ...abilityMech,
            },
      });
    }

    for (const tr of SET19_TRAITS) {
      const key = `trait:${tr.id.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        id: tr.id,
        set_id: resolvedSetId,
        entity_type: 'trait',
        name: tr.name,
        name_en: tr.nameEn,
        icon_url: tr.iconUrl,
        cost: 0,
        traits: [tr.name],
        stats: {
          descriptionVi: tr.descriptionVi,
          descriptionEn: tr.descriptionEn,
          breakpoints: tr.breakpoints,
        },
        mechanics: {
          type: 'standard',
          name_en: tr.nameEn,
          desc_vi: tr.descriptionVi,
          desc_en: tr.descriptionEn,
        },
      });
    }

    for (const emb of SET19_EMBLEMS) {
      const key = `item:${emb.id.toLowerCase()}`;
      const canon = canonicalItemSlug(emb.id);
      if (seen.has(key) || (canon && seenCanonItems.has(canon))) continue;
      seen.add(key);
      if (canon) seenCanonItems.add(canon);
      const embStats = extractLeadingStatBonuses(emb.descriptionVi);
      merged.push({
        id: emb.id,
        set_id: resolvedSetId,
        entity_type: 'item',
        name: emb.name,
        name_en: emb.nameEn,
        icon_url: emb.iconUrl,
        cost: 0,
        traits: [emb.traitVi],
        stats: {
          descriptionVi: emb.descriptionVi,
          descriptionEn: emb.descriptionEn,
          ...(embStats.length > 0 ? { statBonuses: embStats } : {}),
        },
        mechanics: {
          type: 'standard',
          name_en: emb.nameEn,
          desc_vi: emb.descriptionVi,
          desc_en: emb.descriptionEn,
          category: 'emblem',
          composition: emb.composition,
          associated_traits: [emb.traitId],
        },
      });
    }

    for (const meta of Object.values(TFT_ALL_ITEMS)) {
      if (isExcludedSet18OrDummy(meta.id, meta.icon_url, isSet19)) continue;
      const key = `item:${meta.id.toLowerCase()}`;
      const norm = normalizeItemKey(meta.id);
      const canon = canonicalItemSlug(meta.id);
      if (seen.has(key) || (canon && seenCanonItems.has(canon))) continue;
      seen.add(key);
      if (canon) seenCanonItems.add(canon);

      const reworked = getReworkedItemDef(meta.id, isSet19);
      const fallbackEn = getItemEnFallback(meta.id);
      const nameVi = reworked?.nameVi || meta.name;
      const nameEn =
        reworked?.nameEn ||
        fallbackEn?.nameEn ||
        STATIC_ITEM_NAMES_EN[norm] ||
        STATIC_ITEM_NAMES_EN[canon] ||
        nameVi;
      const descVi = reworked?.descriptionVi || meta.description || '';
      const descEn = reworked?.descriptionEn || fallbackEn?.descEn || descVi;
      const statBonuses =
        reworked?.statBonusesVi && reworked.statBonusesVi.length > 0
          ? reworked.statBonusesVi
          : meta.statBonuses && meta.statBonuses.length > 0
          ? meta.statBonuses
          : extractLeadingStatBonuses(descVi);
      const composition = meta.recipe
        ? meta.recipe.map((cName) => {
            const cId = COMPONENT_NAME_TO_ID[cName];
            return cId ? `TFT_Item_${cId}` : cName;
          })
        : [];
      const category: ItemCategory = TACTICIAN_SLUGS.has(canon)
        ? 'support'
        : meta.category === 'emblem'
        ? 'emblem'
        : meta.category === 'artifact'
        ? 'artifact'
        : meta.id.toLowerCase().includes('radiant') || nameVi.includes('Ánh Sáng')
        ? 'radiant'
        : meta.category === 'standard'
        ? 'craftable'
        : 'support';

      merged.push({
        id: meta.id,
        set_id: resolvedSetId,
        entity_type: 'item',
        name: nameVi,
        name_en: nameEn,
        icon_url: reworked?.iconUrl || meta.icon_url,
        cost: 0,
        traits: [],
        stats: {
          descriptionVi: descVi || undefined,
          descriptionEn: descEn || undefined,
          ...(statBonuses.length > 0 ? { statBonuses } : {}),
        },
        mechanics: {
          type: 'standard',
          name_en: nameEn,
          desc_vi: descVi || undefined,
          desc_en: descEn || undefined,
          category,
          ...(composition.length > 0 ? { composition } : {}),
        },
      });
    }

    for (const aug of SET19_AUGMENTS) {
      const key = `augment:${aug.id.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        id: aug.id,
        set_id: resolvedSetId,
        entity_type: 'augment',
        name: aug.name,
        name_en: aug.nameEn,
        icon_url: aug.iconUrl,
        cost: 0,
        traits: [],
        stats: {
          descriptionVi: aug.descriptionVi,
          descriptionEn: aug.descriptionEn,
        },
        mechanics: {
          type: 'standard',
          name_en: aug.nameEn,
          desc_vi: aug.descriptionVi,
          desc_en: aug.descriptionEn,
          rarity: aug.tier,
          stage_tags: ['2-1'],
          ...(aug.isPrismaticQuest
            ? { is_prismatic_quest: true, isPrismaticQuest: true }
            : {}),
          ...(aug.isHeroAugment
            ? { is_hero_augment: true, isHeroAugment: true }
            : {}),
        },
      });
    }
  }

  return merged;
}

// ============================================================================
// 5. MAIN TAB BUILDERS
// ============================================================================

interface CompParticipationStats {
  weightedPlacementSum: number;
  weightTotal: number;
  top4Sum: number;
  winSum: number;
  carryAppearances: number;
  tankAppearances: number;
  appearances: number;
  bestCompPlacement: number;
  itemFreq: Map<string, { raw: string; count: number }>;
}

function buildCompsAndParticipation(
  rawComps: MetaComp[],
  resolvedSetId: string,
  globalMeanPlacement: number,
  curatedMap: Map<string, CuratedTierRecord>,
  resolverIndex: ReturnType<typeof createEntityResolverIndex>,
  hasLiveProcessedMatches: boolean
): {
  compRows: TierCompRow[];
  unitCompStats: Map<string, CompParticipationStats>;
  traitCompStats: Map<string, { weightedPlacementSum: number; weightTotal: number; top4Sum: number; winSum: number }>;
  itemCompStats: Map<
    string,
    {
      weightedPlacementSum: number;
      weightTotal: number;
      top4Sum: number;
      winSum: number;
      holders: Map<string, { id: string; nameVi: string; nameEn: string; iconUrl: string; cost: number; score: number }>;
    }
  >;
} {
  const unitCompStats = new Map<string, CompParticipationStats>();
  const traitCompStats = new Map<
    string,
    { weightedPlacementSum: number; weightTotal: number; top4Sum: number; winSum: number }
  >();
  const itemCompStats = new Map<
    string,
    {
      weightedPlacementSum: number;
      weightTotal: number;
      top4Sum: number;
      winSum: number;
      holders: Map<
        string,
        { id: string; nameVi: string; nameEn: string; iconUrl: string; cost: number; score: number }
      >;
    }
  >();

  const compRows: TierCompRow[] = rawComps.map((comp) => {
    const avgPlacement = round2(Number(comp.avg_placement) || 4.5);
    const delta = computeDelta(avgPlacement, globalMeanPlacement);
    const top4Rate = normalizeRatePercent(Number(comp.top4_rate));
    const winRate = normalizeRatePercent(Number(comp.win_rate));
    const rawGamesCount = Math.max(0, Math.round(Number(comp.games_count) || 0));
    const patchStr = (comp.patch || '').toLowerCase();
    const isPbeCurated =
      !hasLiveProcessedMatches ||
      patchStr.includes('pbe') ||
      rawGamesCount === 0 ||
      comp.set_id !== resolvedSetId;
    const dataSource: DataSourceMode = isPbeCurated
      ? 'pbe_curated'
      : 'live_telemetry';
    const gamesCount = isPbeCurated ? 0 : rawGamesCount;

    const curated = findCuratedOverride(curatedMap, 'comp', comp.comp_signature);
    const overrideRank = toTierRank(comp.tier_override);
    const tier: TierRank = curated?.tier ?? overrideRank ?? placementToTier(avgPlacement);
    const isCurated = Boolean(curated);

    const isSpicy =
      comp.tier_override === 'Spicy' ||
      Boolean(comp.guide_notes?.is_spicy) ||
      (gamesCount > 0 && gamesCount < 500 && avgPlacement < 3.6);

    const generated = generateBilingualCompTitle(
      comp.core_traits || [],
      comp.core_units || [],
      resolverIndex
    );
    const nameVi = !isGarbageCompTitle(comp.custom_name)
      ? (comp.custom_name as string).trim()
      : generated.vi;
    const nameEn = !isGarbageCompTitle(comp.guide_notes?.custom_name_en)
      ? (comp.guide_notes!.custom_name_en as string).trim()
      : generated.en;

    const coreUnits = (comp.core_units || []).map((u) => {
      const resolved = resolveUnit(u.champion_id, { index: resolverIndex });
      const isLocked = Boolean(
        u.is_locked || isUnlockableChampion(resolved?.entity?.mechanics)
      );
      const championId = resolved?.id || u.champion_id;
      const uNameVi = resolved?.nameVi || u.name;
      const uNameEn = resolved?.nameEn || u.name;
      const uCost = clampChampionCost(resolved?.cost || u.cost || 1);
      const uIconUrl = resolved?.iconUrl || u.icon_url;
      const bisItems = Array.isArray(u.bis_items) ? u.bis_items : [];

      // Accumulate unit & item participation stats
      const unitSlug = normalizeEntitySlug(championId, 'unit') || championId.toLowerCase();
      const weight = Math.max(1, rawGamesCount);
      let uStat = unitCompStats.get(unitSlug);
      if (!uStat) {
        uStat = {
          weightedPlacementSum: 0,
          weightTotal: 0,
          top4Sum: 0,
          winSum: 0,
          carryAppearances: 0,
          tankAppearances: 0,
          appearances: 0,
          bestCompPlacement: avgPlacement,
          itemFreq: new Map(),
        };
        unitCompStats.set(unitSlug, uStat);
      }
      uStat.weightedPlacementSum += avgPlacement * weight;
      uStat.weightTotal += weight;
      uStat.top4Sum += top4Rate * weight;
      uStat.winSum += winRate * weight;
      uStat.appearances += 1;
      if (u.is_carry) uStat.carryAppearances += 1;
      if (u.is_main_tank) uStat.tankAppearances += 1;
      if (avgPlacement < uStat.bestCompPlacement) {
        uStat.bestCompPlacement = avgPlacement;
      }

      for (const rawItem of bisItems) {
        if (!rawItem) continue;
        const resolvedItem = resolveItem(rawItem, { index: resolverIndex });
        const itemKey = canonicalItemSlug(resolvedItem?.id || rawItem);
        if (!itemKey) continue;

        const prevFreq = uStat.itemFreq.get(itemKey);
        if (prevFreq) {
          prevFreq.count += u.is_carry ? 2 : 1;
        } else {
          uStat.itemFreq.set(itemKey, {
            raw: resolvedItem?.id || rawItem,
            count: u.is_carry ? 2 : 1,
          });
        }

        let iStat = itemCompStats.get(itemKey);
        if (!iStat) {
          iStat = {
            weightedPlacementSum: 0,
            weightTotal: 0,
            top4Sum: 0,
            winSum: 0,
            holders: new Map(),
          };
          itemCompStats.set(itemKey, iStat);
        }
        iStat.weightedPlacementSum += avgPlacement * weight;
        iStat.weightTotal += weight;
        iStat.top4Sum += top4Rate * weight;
        iStat.winSum += winRate * weight;

        const holderWeight = (u.is_carry ? 3 : u.is_main_tank ? 2 : 1) + (uCost >= 4 ? 0.5 : 0);
        const prevHolder = iStat.holders.get(unitSlug);
        if (prevHolder) {
          prevHolder.score += holderWeight;
        } else {
          iStat.holders.set(unitSlug, {
            id: championId,
            nameVi: uNameVi,
            nameEn: uNameEn,
            iconUrl: uIconUrl,
            cost: uCost,
            score: holderWeight,
          });
        }
      }

      return {
        championId,
        nameVi: uNameVi,
        nameEn: uNameEn,
        cost: uCost,
        iconUrl: uIconUrl,
        isCarry: Boolean(u.is_carry),
        isMainTank: Boolean(u.is_main_tank),
        isLocked,
        bisItems,
      };
    });

    const dedupTraits = new Map<
      string,
      {
        traitId: string;
        nameVi: string;
        nameEn: string;
        count: number;
        style: 'bronze' | 'silver' | 'gold' | 'prismatic';
        iconUrl?: string;
      }
    >();
    const styleOrder: Record<'bronze' | 'silver' | 'gold' | 'prismatic', number> = {
      prismatic: 4,
      gold: 3,
      silver: 2,
      bronze: 1,
    };

    for (const tr of comp.core_traits || []) {
      if (!tr || tr.count <= 0) continue;
      const resolved =
        resolveTrait(tr.trait_id, { index: resolverIndex }) ??
        resolveTrait(tr.name, { index: resolverIndex });
      if (!resolved) {
        if (isHiddenOrDummyTrait(tr.trait_id) || isHiddenOrDummyTrait(tr.name)) {
          continue;
        }
        continue;
      }
      const traitKey = TRAIT_KEY_ALIASES[normalizeTraitKey(resolved.id)] || normalizeTraitKey(resolved.id);
      if (traitKey) {
        const weight = Math.max(1, rawGamesCount);
        const prevT = traitCompStats.get(traitKey) ?? {
          weightedPlacementSum: 0,
          weightTotal: 0,
          top4Sum: 0,
          winSum: 0,
        };
        prevT.weightedPlacementSum += avgPlacement * weight;
        prevT.weightTotal += weight;
        prevT.top4Sum += top4Rate * weight;
        prevT.winSum += winRate * weight;
        traitCompStats.set(traitKey, prevT);
      }

      const prev = dedupTraits.get(resolved.id);
      if (!prev || tr.count > prev.count) {
        dedupTraits.set(resolved.id, {
          traitId: resolved.id,
          nameVi: resolved.nameVi,
          nameEn: resolved.nameEn,
          count: tr.count,
          style: tr.style || 'bronze',
          iconUrl: resolved.iconUrl || tr.icon_url,
        });
      }
    }

    const coreTraits = Array.from(dedupTraits.values()).sort((a, b) => {
      const sDiff = (styleOrder[b.style] ?? 1) - (styleOrder[a.style] ?? 1);
      if (sDiff !== 0) return sDiff;
      return b.count - a.count;
    });

    const lockedUnits = coreUnits.filter((u) => u.isLocked);
    const unlockCount = lockedUnits.length;
    const sortedLocked = [...lockedUnits].sort((a, b) => b.cost - a.cost);

    let unlockChainTagVi: string | null = null;
    let unlockChainTagEn: string | null = null;
    if (unlockCount > 0) {
      const topNamesVi = sortedLocked.slice(0, 2).map((u) => u.nameVi).join(', ');
      const topNamesEn = sortedLocked.slice(0, 2).map((u) => u.nameEn).join(', ');
      unlockChainTagVi =
        unlockCount === 1
          ? `Mở khóa ${topNamesVi}`
          : `${unlockCount} mở khóa (${topNamesVi})`;
      unlockChainTagEn =
        unlockCount === 1
          ? `Unlock ${topNamesEn}`
          : `${unlockCount} unlocks (${topNamesEn})`;
    } else if (
      Array.isArray(comp.guide_notes?.unlock_chains) &&
      comp.guide_notes.unlock_chains.length > 0
    ) {
      const len = comp.guide_notes.unlock_chains.length;
      unlockChainTagVi = `${len} mốc mở khóa`;
      unlockChainTagEn = `${len} unlock chains`;
    }

    const teamPlannerCode = encodeTeamPlannerCode(
      comp.core_units || [],
      resolvedSetId
    );

    return {
      id: comp.comp_signature,
      tier,
      isCurated,
      isSpicy,
      isPinned: Boolean(comp.is_pinned),
      nameVi,
      nameEn,
      playstyle: comp.guide_notes?.playstyle || 'Fast 8',
      unlockChainTagVi,
      unlockChainTagEn,
      unlockCount,
      avgPlacement,
      delta,
      top4Rate,
      winRate,
      gamesCount,
      dataSource,
      coreUnits,
      coreTraits,
      teamPlannerCode,
      metaComp: comp,
    };
  });

  compRows.sort((a, b) => {
    const rDiff = tierRankOrder(a.tier) - tierRankOrder(b.tier);
    if (rDiff !== 0) return rDiff;
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return a.avgPlacement - b.avgPlacement;
  });

  return { compRows, unitCompStats, traitCompStats, itemCompStats };
}

function derivePbeUnitBaseline(
  cost: ChampionCost,
  unlockCategory: 'flexible' | 'capstone' | 'chase' | null,
  id: string,
  compStat?: CompParticipationStats
): { avgPlacement: number; top4Rate: number; winRate: number } {
  if (compStat && compStat.weightTotal > 0) {
    const compMean = compStat.weightedPlacementSum / compStat.weightTotal;
    const roleBoost =
      compStat.carryAppearances > 0
        ? -0.04
        : compStat.tankAppearances > 0
        ? 0.08
        : cost >= 7
        ? -0.08
        : cost === 5
        ? 0.16
        : cost === 4
        ? 0.30
        : 0.54 + (3 - cost) * 0.12;
    const avg = round2(Math.min(5.2, Math.max(3.35, compMean + roleBoost)));
    const top4 = round1(
      Math.min(78, Math.max(36, compStat.top4Sum / compStat.weightTotal - Math.max(0, roleBoost) * 16))
    );
    const win = round1(
      Math.min(32, Math.max(6, compStat.winSum / compStat.weightTotal - Math.max(0, roleBoost) * 8))
    );
    return { avgPlacement: avg, top4Rate: top4, winRate: win };
  }

  const h = (stableHash(id) % 50) / 100; // 0.00..0.49
  if (cost >= 7 || unlockCategory === 'chase') {
    const avg = round2(3.62 + (stableHash(id) % 28) / 100);
    return { avgPlacement: avg, top4Rate: round1(64.5 - (avg - 3.6) * 20), winRate: 23.4 };
  }
  if (cost === 5) {
    const avg = round2(3.84 + h * 0.8);
    return { avgPlacement: avg, top4Rate: round1(61 - (avg - 3.8) * 18), winRate: 19.2 };
  }
  if (cost === 4) {
    const avg = round2(4.02 + h * 1.1);
    return { avgPlacement: avg, top4Rate: round1(57 - (avg - 4.0) * 18), winRate: 15.4 };
  }
  if (cost === 3) {
    const avg = round2(4.24 + h * 1.15);
    return { avgPlacement: avg, top4Rate: round1(52 - (avg - 4.2) * 16), winRate: 11.8 };
  }
  if (cost === 2) {
    const avg = round2(4.36 + h * 1.2);
    return { avgPlacement: avg, top4Rate: round1(49 - (avg - 4.3) * 15), winRate: 10.2 };
  }
  const avg = round2(4.46 + h * 1.2);
  return { avgPlacement: avg, top4Rate: round1(49 - (avg - 4.3) * 15), winRate: 9.4 };
}

function buildUnitRows(
  dbEntities: StaticEntity[],
  isSet19: boolean,
  globalMeanPlacement: number,
  telemetryMap: Map<string, EntityTelemetry>,
  curatedMap: Map<string, CuratedTierRecord>,
  unitCompStats: Map<string, CompParticipationStats>,
  resolverIndex: ReturnType<typeof createEntityResolverIndex>
): TierUnitRow[] {
  const dbChampById = new Map<string, StaticEntity>();
  const dbChampBySlug = new Map<string, StaticEntity>();

  for (const ent of dbEntities) {
    if (ent.entity_type !== 'champion') continue;
    if (isExcludedSet18OrDummy(ent.id, ent.icon_url, isSet19)) continue;
    if (isNonPlayableUnit(ent.id) || ent.cost < 1 || ent.cost > 7) continue;
    dbChampById.set(ent.id.toLowerCase(), ent);
    const slug = normalizeEntitySlug(ent.id, 'unit');
    if (slug && !dbChampBySlug.has(slug)) {
      dbChampBySlug.set(slug, ent);
    }
  }

  interface MergedChampionInput {
    id: string;
    nameVi: string;
    nameEn: string;
    cost: ChampionCost;
    iconUrl: string;
    traitsVi: string[];
    traitsEn: string[];
    mechanics?: ChampionMechanic;
    dbEntity?: StaticEntity;
    gt?: Set19ChampionDef;
  }

  const combined: MergedChampionInput[] = [];
  const seenIds = new Set<string>();

  if (isSet19) {
    for (const gt of SET19_CHAMPIONS) {
      const slug = normalizeEntitySlug(gt.id, 'unit');
      const dbEnt =
        dbChampById.get(gt.id.toLowerCase()) ??
        (slug ? dbChampBySlug.get(slug) : undefined);

      const finalId = dbEnt?.id || gt.id;
      if (seenIds.has(finalId.toLowerCase())) continue;
      seenIds.add(finalId.toLowerCase());

      const nameVi = dbEnt?.name?.trim() || gt.name;
      const nameEn =
        dbEnt?.name_en?.trim() ||
        dbEnt?.mechanics?.name_en?.trim() ||
        gt.nameEn ||
        nameVi;
      const cost = clampChampionCost(dbEnt?.cost || gt.cost);
      const iconUrl =
        dbEnt?.icon_url &&
        !dbEnt.icon_url.includes('placeholder') &&
        !/\.(tex|dds)$/i.test(dbEnt.icon_url)
          ? dbEnt.icon_url
          : gt.icon;
      const traitsVi =
        dbEnt?.traits && dbEnt.traits.length > 0 ? dbEnt.traits : gt.traits;
      const traitsEn =
        dbEnt?.mechanics?.traits_en && dbEnt.mechanics.traits_en.length > 0
          ? dbEnt.mechanics.traits_en
          : gt.traitsEn;

      combined.push({
        id: finalId,
        nameVi,
        nameEn,
        cost,
        iconUrl,
        traitsVi,
        traitsEn,
        mechanics: dbEnt?.mechanics,
        dbEntity: dbEnt,
        gt,
      });
    }
  }

  for (const dbEnt of dbChampById.values()) {
    if (seenIds.has(dbEnt.id.toLowerCase())) continue;
    seenIds.add(dbEnt.id.toLowerCase());

    const nameVi = dbEnt.name.trim();
    const nameEn =
      dbEnt.name_en?.trim() || dbEnt.mechanics?.name_en?.trim() || nameVi;
    const traitsVi = Array.isArray(dbEnt.traits) ? dbEnt.traits : [];
    const traitsEn =
      dbEnt.mechanics?.traits_en && dbEnt.mechanics.traits_en.length > 0
        ? dbEnt.mechanics.traits_en
        : traitsVi.map(
            (tr) => resolveTrait(tr, { index: resolverIndex })?.nameEn || tr
          );

    combined.push({
      id: dbEnt.id,
      nameVi,
      nameEn,
      cost: clampChampionCost(dbEnt.cost),
      iconUrl: dbEnt.icon_url,
      traitsVi,
      traitsEn,
      mechanics: dbEnt.mechanics,
      dbEntity: dbEnt,
    });
  }

  const rows: TierUnitRow[] = combined.map((u) => {
    const unitSlug = normalizeEntitySlug(u.id, 'unit');
    const isLocked = Boolean(
      u.gt?.isLocked || isUnlockableChampion(u.mechanics)
    );
    const unlockCategory: 'flexible' | 'capstone' | 'chase' | null = isLocked
      ? u.gt?.unlockCategory || getUnlockCategory(u.mechanics)
      : null;
    const unlockConditionVi = isLocked
      ? getUnlockCondition(u.mechanics, 'vi') ||
        u.gt?.unlockCondition_vi ||
        null
      : null;
    const unlockConditionEn = isLocked
      ? getUnlockCondition(u.mechanics, 'en') ||
        u.gt?.unlockCondition_en ||
        null
      : null;

    const mechRec = getMechanicsRecord(u.dbEntity);
    const rawSlots =
      typeof mechRec.slotsRequired === 'number'
        ? mechRec.slotsRequired
        : u.gt?.slotsRequired;
    const slotsRequired =
      rawSlots && rawSlots >= 2
        ? rawSlots
        : u.id.toLowerCase().includes('baron')
        ? 2
        : 1;

    const liveTel = lookupLiveTelemetry(telemetryMap, 'unit', u.id, [
      u.nameEn,
      u.nameVi,
    ]);
    const compStat = unitCompStats.get(unitSlug);

    let avgPlacement: number;
    let top4Rate: number;
    let winRate: number;
    let gamesCount: number;
    let dataSource: DataSourceMode;

    if (liveTel) {
      avgPlacement = round2(Number(liveTel.avg_placement) || 4.5);
      top4Rate = normalizeRatePercent(Number(liveTel.top4_rate));
      winRate = normalizeRatePercent(Number(liveTel.win_rate));
      gamesCount = Math.max(0, Math.round(Number(liveTel.games_count) || 0));
      dataSource = 'live_telemetry';
    } else {
      const baseline = derivePbeUnitBaseline(
        u.cost,
        unlockCategory,
        u.id,
        compStat
      );
      avgPlacement = baseline.avgPlacement;
      top4Rate = baseline.top4Rate;
      winRate = baseline.winRate;
      gamesCount = 0;
      dataSource = 'pbe_curated';
    }

    const delta = computeDelta(avgPlacement, globalMeanPlacement);

    const curated = findCuratedOverride(curatedMap, 'unit', u.id, unitSlug);
    const mechTier = extractMechanicsTier(u.dbEntity);
    const tier: TierRank =
      curated?.tier ??
      mechTier ??
      (liveTel && isTierRank(liveTel.tier) ? liveTel.tier : null) ??
      placementToTier(avgPlacement);
    const isCurated = Boolean(curated || mechTier);

    // Derive topBisItems (up to 3) from live top_relations or meta_comps
    const bisMap = new Map<string, TierMiniIcon>();
    if (liveTel && Array.isArray(liveTel.top_relations)) {
      for (const rel of liveTel.top_relations) {
        if (bisMap.size >= 3) break;
        const resolved = resolveItem(rel.id, { index: resolverIndex });
        const key = canonicalItemSlug(resolved?.id || rel.id);
        if (!key || bisMap.has(key)) continue;
        bisMap.set(key, {
          id: resolved?.id || rel.id,
          nameVi: resolved?.nameVi || rel.name,
          nameEn: resolved?.nameEn || rel.name_en || rel.name,
          iconUrl: resolved?.iconUrl || rel.icon_url || '',
        });
      }
    }
    if (bisMap.size < 3 && compStat && compStat.itemFreq.size > 0) {
      const sortedItems = Array.from(compStat.itemFreq.entries()).sort(
        (a, b) => b[1].count - a[1].count
      );
      for (const [key, entry] of sortedItems) {
        if (bisMap.size >= 3) break;
        if (bisMap.has(key)) continue;
        const resolved = resolveItem(entry.raw, { index: resolverIndex });
        if (!resolved || !resolved.iconUrl) continue;
        bisMap.set(key, {
          id: resolved.id,
          nameVi: resolved.nameVi,
          nameEn: resolved.nameEn,
          iconUrl: resolved.iconUrl,
        });
      }
    }

    return {
      id: u.id,
      tier,
      isCurated,
      nameVi: u.nameVi,
      nameEn: u.nameEn,
      cost: u.cost,
      iconUrl: u.iconUrl,
      isLocked,
      unlockCategory,
      unlockConditionVi,
      unlockConditionEn,
      slotsRequired,
      traitsVi: u.traitsVi,
      traitsEn: u.traitsEn,
      avgPlacement,
      delta,
      top4Rate,
      winRate,
      gamesCount,
      dataSource,
      topBisItems: Array.from(bisMap.values()),
    };
  });

  rows.sort((a, b) => {
    const tDiff = tierRankOrder(a.tier) - tierRankOrder(b.tier);
    if (tDiff !== 0) return tDiff;
    if (a.avgPlacement !== b.avgPlacement) return a.avgPlacement - b.avgPlacement;
    return b.cost - a.cost || a.nameVi.localeCompare(b.nameVi, 'vi');
  });

  return rows;
}

function toFilterCategory(rawCat: ItemCategory): ItemFilterCategoryKey {
  if (rawCat === 'craftable') return 'craftable';
  if (rawCat === 'emblem') return 'emblem';
  if (rawCat === 'artifact') return 'artifact';
  return 'radiant_special';
}

function buildItemRows(
  dbEntities: StaticEntity[],
  isSet19: boolean,
  globalMeanPlacement: number,
  telemetryMap: Map<string, EntityTelemetry>,
  curatedMap: Map<string, CuratedTierRecord>,
  itemCompStats: Map<
    string,
    {
      weightedPlacementSum: number;
      weightTotal: number;
      top4Sum: number;
      winSum: number;
      holders: Map<
        string,
        { id: string; nameVi: string; nameEn: string; iconUrl: string; cost: number; score: number }
      >;
    }
  >,
  resolverIndex: ReturnType<typeof createEntityResolverIndex>
): TierItemRow[] {
  // Index 10 base components for recipeIcons lookup
  const componentByKey = new Map<string, TierMiniIcon>();
  for (const base of TFT_BASE_COMPONENTS) {
    const mini: TierMiniIcon = {
      id: `TFT_Item_${base.id}`,
      nameVi: base.name,
      nameEn: STATIC_ITEM_NAMES_EN[normalizeItemKey(base.id)] || base.id,
      iconUrl: base.iconUrl,
    };
    componentByKey.set(base.id.toLowerCase(), mini);
    componentByKey.set(normalizeItemKey(base.id), mini);
    componentByKey.set(base.name.toLowerCase(), mini);
    componentByKey.set(`tft_item_${base.id.toLowerCase()}`, mini);
  }

  for (const ent of dbEntities) {
    if (ent.entity_type !== 'item') continue;
    if (ent.mechanics?.category === 'component') {
      const key = normalizeItemKey(ent.id);
      const mini: TierMiniIcon = {
        id: ent.id,
        nameVi: ent.name,
        nameEn: ent.name_en || ent.mechanics?.name_en || STATIC_ITEM_NAMES_EN[key] || ent.name,
        iconUrl: ent.icon_url,
      };
      componentByKey.set(ent.id.toLowerCase(), mini);
      componentByKey.set(key, mini);
    }
  }

  const resolveRecipeIcons = (rawComponents?: string[]): TierMiniIcon[] => {
    if (!Array.isArray(rawComponents) || rawComponents.length === 0) return [];
    const icons: TierMiniIcon[] = [];
    for (const rawComp of rawComponents) {
      if (!rawComp) continue;
      const mappedId = COMPONENT_NAME_TO_ID[rawComp] || rawComp;
      const key = normalizeItemKey(mappedId);
      const hit =
        componentByKey.get(rawComp.toLowerCase()) ??
        componentByKey.get(mappedId.toLowerCase()) ??
        componentByKey.get(key);
      if (hit) {
        icons.push(hit);
      } else {
        const resolved = resolveItem(mappedId, { index: resolverIndex });
        if (resolved && resolved.iconUrl) {
          icons.push({
            id: resolved.id,
            nameVi: resolved.nameVi,
            nameEn: resolved.nameEn,
            iconUrl: resolved.iconUrl,
          });
        }
      }
    }
    return icons.slice(0, 2);
  };

  interface MergedItemCandidate {
    id: string;
    canonicalSlug: string;
    nameVi: string;
    nameEn: string;
    iconUrl: string;
    rawCategory: ItemCategory;
    recipeRaw: string[];
    descVi: string;
    descEn: string;
    dbEntity?: StaticEntity;
  }

  const itemMap = new Map<string, MergedItemCandidate>();

  const registerCandidate = (cand: MergedItemCandidate, overwrite = false) => {
    if (!cand.canonicalSlug) return;
    if (!overwrite && itemMap.has(cand.canonicalSlug)) return;
    itemMap.set(cand.canonicalSlug, cand);
  };

  // 1. Live DB items (authoritative IDs & descriptions, excluding components & Set 18 leftovers)
  for (const ent of dbEntities) {
    if (ent.entity_type !== 'item') continue;
    if (isExcludedSet18OrDummy(ent.id, ent.icon_url, isSet19)) continue;
    const rawCat = ent.mechanics?.category;
    if (rawCat === 'component') continue;

    const norm = normalizeItemKey(ent.id);
    const canon = canonicalItemSlug(ent.id);
    if (!canon || componentByKey.has(norm) || componentByKey.has(canon)) continue;

    const nameVi = sanitizeCleanText(ent.name) || ent.name;
    if (!nameVi || nameVi.toLowerCase() === 'null') continue;
    const reworked = getReworkedItemDef(ent.id, isSet19);
    const fallbackEn = getItemEnFallback(ent.id);

    const inferredCat: ItemCategory = TACTICIAN_SLUGS.has(canon)
      ? 'support'
      : rawCat
      ? rawCat
      : ent.id.toLowerCase().includes('emblem') || nameVi.toLowerCase().startsWith('ấn ')
      ? 'emblem'
      : ent.id.toLowerCase().includes('radiant') || nameVi.toLowerCase().includes('ánh sáng')
      ? 'radiant'
      : ent.id.toLowerCase().includes('artifact') || ent.id.toLowerCase().includes('ornn')
      ? 'artifact'
      : Array.isArray(ent.mechanics?.composition) && ent.mechanics.composition.length === 2
      ? 'craftable'
      : 'support';

    const nameEn =
      reworked?.nameEn ||
      ent.name_en?.trim() ||
      ent.mechanics?.name_en?.trim() ||
      fallbackEn?.nameEn ||
      STATIC_ITEM_NAMES_EN[norm] ||
      STATIC_ITEM_NAMES_EN[canon] ||
      nameVi;

    const descVi = sanitizeCleanText(
      reworked?.descriptionVi || ent.mechanics?.desc_vi || ent.stats?.descriptionVi
    );
    const descEn =
      sanitizeCleanText(
        reworked?.descriptionEn ||
          ent.mechanics?.desc_en ||
          ent.stats?.descriptionEn ||
          fallbackEn?.descEn
      ) || descVi;

    registerCandidate(
      {
        id: ent.id,
        canonicalSlug: canon,
        nameVi: reworked?.nameVi || nameVi,
        nameEn,
        iconUrl: reworked?.iconUrl || ent.icon_url,
        rawCategory: inferredCat,
        recipeRaw: Array.isArray(ent.mechanics?.composition)
          ? ent.mechanics.composition
          : [],
        descVi,
        descEn,
        dbEntity: ent,
      },
      true
    );
  }

  // 2. Standard Craftable Items (reconciled with Set 19 reworked items)
  for (const meta of Object.values(TFT_STANDARD_ITEMS)) {
    const canon = canonicalItemSlug(meta.id);
    const norm = normalizeItemKey(meta.id);
    const reworked = getReworkedItemDef(meta.id, isSet19);
    const fallbackEn = getItemEnFallback(meta.id);
    const existing = itemMap.get(canon);

    if (existing) {
      if (existing.recipeRaw.length === 0 && meta.recipe) {
        existing.recipeRaw = [...meta.recipe];
      }
      if (reworked) {
        existing.nameVi = reworked.nameVi;
        existing.nameEn = reworked.nameEn;
        existing.iconUrl = reworked.iconUrl;
        existing.descVi = sanitizeCleanText(reworked.descriptionVi);
        existing.descEn = sanitizeCleanText(reworked.descriptionEn);
      } else {
        if (!existing.descVi && meta.description) {
          existing.descVi = sanitizeCleanText(meta.description);
        }
        if (!existing.descEn || existing.descEn === existing.descVi) {
          existing.descEn =
            sanitizeCleanText(fallbackEn?.descEn) || existing.descVi;
        }
      }
      continue;
    }

    const nameVi = reworked?.nameVi || meta.name;
    const nameEn =
      reworked?.nameEn ||
      fallbackEn?.nameEn ||
      STATIC_ITEM_NAMES_EN[norm] ||
      STATIC_ITEM_NAMES_EN[canon] ||
      nameVi;
    const descVi = sanitizeCleanText(reworked?.descriptionVi || meta.description);
    const descEn =
      sanitizeCleanText(reworked?.descriptionEn || fallbackEn?.descEn) || descVi;

    registerCandidate({
      id: meta.id,
      canonicalSlug: canon,
      nameVi,
      nameEn,
      iconUrl: reworked?.iconUrl || meta.icon_url,
      rawCategory: 'craftable',
      recipeRaw: meta.recipe ? [...meta.recipe] : [],
      descVi,
      descEn,
    });
  }

  // 3. All 16 Set 19 Emblems + Tactician items
  if (isSet19) {
    for (const emb of SET19_EMBLEMS) {
      const canon = canonicalItemSlug(emb.id);
      const existing = itemMap.get(canon);
      if (existing) {
        existing.recipeRaw = [...emb.composition];
        if (!existing.descVi) existing.descVi = emb.descriptionVi;
        if (!existing.descEn) existing.descEn = emb.descriptionEn;
        continue;
      }
      registerCandidate({
        id: emb.id,
        canonicalSlug: canon,
        nameVi: emb.name,
        nameEn: emb.nameEn,
        iconUrl: emb.iconUrl,
        rawCategory: 'emblem',
        recipeRaw: [...emb.composition],
        descVi: emb.descriptionVi,
        descEn: emb.descriptionEn,
      });
    }
  }

  for (const meta of Object.values(TFT_EMBLEM_ITEMS)) {
    const canon = canonicalItemSlug(meta.id);
    const norm = normalizeItemKey(meta.id);
    const isTactician = TACTICIAN_SLUGS.has(canon) || TACTICIAN_SLUGS.has(norm);
    if (!isTactician && isSet19) continue; // Set 19 emblems already loaded from SET19_EMBLEMS
    const fallbackEn = getItemEnFallback(meta.id);
    const existing = itemMap.get(canon);
    if (existing) {
      if (existing.recipeRaw.length === 0 && meta.recipe) {
        existing.recipeRaw = [...meta.recipe];
      }
      if ((!existing.descEn || existing.descEn === existing.descVi) && fallbackEn?.descEn) {
        existing.descEn = sanitizeCleanText(fallbackEn.descEn);
      }
      continue;
    }
    const descVi = sanitizeCleanText(meta.description);
    registerCandidate({
      id: meta.id,
      canonicalSlug: canon,
      nameVi: meta.name,
      nameEn: fallbackEn?.nameEn || STATIC_ITEM_NAMES_EN[norm] || STATIC_ITEM_NAMES_EN[canon] || meta.name,
      iconUrl: meta.icon_url,
      rawCategory: isTactician ? 'support' : 'emblem',
      recipeRaw: meta.recipe ? [...meta.recipe] : [],
      descVi,
      descEn: sanitizeCleanText(fallbackEn?.descEn) || descVi,
    });
  }

  // 4. Artifacts & Special (Radiant / Support) Fallbacks
  const seenItemNamesByGroup = new Set<string>();
  for (const existing of itemMap.values()) {
    seenItemNamesByGroup.add(`${existing.rawCategory}:${existing.nameVi.trim().toLowerCase()}`);
  }

  const registerFallbackDict = (dict: Record<string, ItemMeta>, cat: ItemCategory) => {
    for (const meta of Object.values(dict)) {
      if (isExcludedSet18OrDummy(meta.id, meta.icon_url, isSet19)) continue;
      const canon = canonicalItemSlug(meta.id);
      const norm = normalizeItemKey(meta.id);
      if (itemMap.has(canon)) continue;
      const finalCat: ItemCategory =
        cat === 'support' && (meta.id.toLowerCase().includes('radiant') || meta.name.includes('Ánh Sáng'))
          ? 'radiant'
          : cat;
      const groupNameKey = `${finalCat}:${meta.name.trim().toLowerCase()}`;
      if (seenItemNamesByGroup.has(groupNameKey)) continue;
      seenItemNamesByGroup.add(groupNameKey);
      const fallbackEn = getItemEnFallback(meta.id);
      const descVi = sanitizeCleanText(meta.description);
      registerCandidate({
        id: meta.id,
        canonicalSlug: canon,
        nameVi: meta.name,
        nameEn: fallbackEn?.nameEn || STATIC_ITEM_NAMES_EN[norm] || STATIC_ITEM_NAMES_EN[canon] || meta.name,
        iconUrl: meta.icon_url,
        rawCategory: finalCat,
        recipeRaw: meta.recipe ? [...meta.recipe] : [],
        descVi,
        descEn: sanitizeCleanText(fallbackEn?.descEn) || descVi,
      });
    }
  };
  registerFallbackDict(TFT_ARTIFACT_ITEMS, 'artifact');
  registerFallbackDict(TFT_SPECIAL_ITEMS, 'support');

  const rows: TierItemRow[] = Array.from(itemMap.values()).map((it) => {
    const filterCategory = toFilterCategory(it.rawCategory);
    const recipeIcons = resolveRecipeIcons(it.recipeRaw);

    const liveTel = lookupLiveTelemetry(telemetryMap, 'item', it.id, [
      it.canonicalSlug,
      it.nameEn,
    ]);
    const compStat = itemCompStats.get(it.canonicalSlug);

    let avgPlacement: number;
    let top4Rate: number;
    let gamesCount: number;
    let dataSource: DataSourceMode;

    if (liveTel) {
      avgPlacement = round2(Number(liveTel.avg_placement) || 4.5);
      top4Rate = normalizeRatePercent(Number(liveTel.top4_rate));
      gamesCount = Math.max(0, Math.round(Number(liveTel.games_count) || 0));
      dataSource = 'live_telemetry';
    } else if (compStat && compStat.weightTotal > 0) {
      avgPlacement = round2(
        Math.min(4.85, Math.max(3.48, compStat.weightedPlacementSum / compStat.weightTotal))
      );
      top4Rate = round1(
        Math.min(74, Math.max(44, compStat.top4Sum / compStat.weightTotal))
      );
      gamesCount = 0;
      dataSource = 'pbe_curated';
    } else {
      const preset = CURATED_PBE_ITEM_TIERS[it.canonicalSlug];
      const h = (stableHash(it.id) % 30) / 100;
      if (preset === 'S') {
        avgPlacement = round2(3.68 + h * 0.45);
      } else if (preset === 'A') {
        avgPlacement = round2(3.96 + h * 0.45);
      } else if (preset === 'B') {
        avgPlacement = round2(4.22 + h * 0.5);
      } else if (preset === 'C') {
        avgPlacement = round2(4.52 + h * 0.45);
      } else if (it.rawCategory === 'radiant') {
        avgPlacement = round2(3.78 + h * 0.7);
      } else if (it.rawCategory === 'artifact') {
        avgPlacement = round2(3.92 + h * 1.1);
      } else if (it.rawCategory === 'emblem') {
        avgPlacement = round2(4.02 + h * 1.1);
      } else {
        avgPlacement = round2(4.24 + h * 1.1);
      }
      top4Rate = round1(Math.min(72, Math.max(40, 56 - (avgPlacement - 4.2) * 20)));
      gamesCount = 0;
      dataSource = 'pbe_curated';
    }

    const delta = computeDelta(avgPlacement, globalMeanPlacement);

    const curated = findCuratedOverride(
      curatedMap,
      'item',
      it.id,
      it.canonicalSlug
    );
    const mechTier = extractMechanicsTier(it.dbEntity);
    const presetTier = CURATED_PBE_ITEM_TIERS[it.canonicalSlug];
    const tier: TierRank =
      curated?.tier ??
      mechTier ??
      (liveTel && isTierRank(liveTel.tier) ? liveTel.tier : null) ??
      (compStat && compStat.weightTotal > 0 ? placementToTier(avgPlacement) : null) ??
      presetTier ??
      placementToTier(avgPlacement);
    const isCurated = Boolean(curated || mechTier);

    // Derive topHolders (up to 3): live top_relations -> meta_comps -> db mechanics/stats -> deterministic Set 19 fallback
    const holderMap = new Map<string, TierMiniIcon>();
    const appendRelationHolders = (rels?: EntityTelemetryRelation[]) => {
      if (!Array.isArray(rels)) return;
      for (const rel of rels) {
        if (holderMap.size >= 3) break;
        const resolved = resolveUnit(rel.id, { index: resolverIndex });
        const key = normalizeEntitySlug(resolved?.id || rel.id, 'unit');
        if (!key || holderMap.has(key)) continue;
        holderMap.set(key, {
          id: resolved?.id || rel.id,
          nameVi: resolved?.nameVi || rel.name,
          nameEn: resolved?.nameEn || rel.name_en || rel.name,
          iconUrl: resolved?.iconUrl || rel.icon_url || '',
          cost: resolved?.cost,
        });
      }
    };

    if (liveTel && Array.isArray(liveTel.top_relations)) {
      appendRelationHolders(liveTel.top_relations);
    }
    if (holderMap.size < 3 && compStat && compStat.holders.size > 0) {
      const sortedHolders = Array.from(compStat.holders.entries()).sort(
        (a, b) => b[1].score - a[1].score
      );
      for (const [key, h] of sortedHolders) {
        if (holderMap.size >= 3) break;
        if (holderMap.has(key)) continue;
        holderMap.set(key, {
          id: h.id,
          nameVi: h.nameVi,
          nameEn: h.nameEn,
          iconUrl: h.iconUrl,
          cost: h.cost,
        });
      }
    }
    if (holderMap.size < 3 && it.dbEntity) {
      const mechRec = it.dbEntity.mechanics as unknown as Record<string, unknown> | undefined;
      const statsRec = it.dbEntity.stats as unknown as Record<string, unknown> | undefined;
      const dbRels = (mechRec?.top_relations ?? statsRec?.top_relations) as
        | EntityTelemetryRelation[]
        | undefined;
      appendRelationHolders(dbRels);
    }
    if (holderMap.size < 3 && isSet19) {
      const derived = computeSet19ItemTopHolders(it.id, {
        category: it.rawCategory,
        nameVi: it.nameVi,
        nameEn: it.nameEn,
        descVi: it.descVi,
      });
      appendRelationHolders(derived);
    }

    const emblemVisual = isSet19 ? getSet19EmblemVisual(it.id, it.nameVi) : null;
    const safeIconUrl = emblemVisual
      ? emblemVisual.iconUrl
      : isProxySet18EmblemUrl(it.iconUrl) && isSet19
      ? ''
      : it.iconUrl;

    return {
      id: it.id,
      tier,
      isCurated,
      nameVi: it.nameVi,
      nameEn: it.nameEn,
      iconUrl: safeIconUrl,
      rawCategory: it.rawCategory,
      filterCategory,
      recipeIcons,
      avgPlacement,
      delta,
      top4Rate,
      gamesCount,
      dataSource,
      topHolders: Array.from(holderMap.values()),
      descVi: it.descVi || it.nameVi,
      descEn: it.descEn || it.descVi || it.nameEn,
    };
  });

  rows.sort((a, b) => {
    const tDiff = tierRankOrder(a.tier) - tierRankOrder(b.tier);
    if (tDiff !== 0) return tDiff;
    if (a.avgPlacement !== b.avgPlacement) return a.avgPlacement - b.avgPlacement;
    return a.nameVi.localeCompare(b.nameVi, 'vi');
  });

  return rows;
}

function mapGtTraitType(type: Set19TraitDef['type']): TraitCategoryKey {
  if (type === 'band') return 'band';
  if (type === 'unique') return 'solo';
  return 'class';
}

function buildTraitRows(
  dbEntities: StaticEntity[],
  unitRows: TierUnitRow[],
  isSet19: boolean,
  globalMeanPlacement: number,
  telemetryMap: Map<string, EntityTelemetry>,
  curatedMap: Map<string, CuratedTierRecord>,
  traitCompStats: Map<
    string,
    { weightedPlacementSum: number; weightTotal: number; top4Sum: number; winSum: number }
  >
): {
  traitRows: TierTraitRow[];
  availableTraits: Array<{ id: string; nameVi: string; nameEn: string }>;
} {
  const dbTraitById = new Map<string, StaticEntity>();
  const dbTraitByNorm = new Map<string, StaticEntity>();

  for (const ent of dbEntities) {
    if (ent.entity_type !== 'trait') continue;
    if (isExcludedSet18OrDummy(ent.id, ent.icon_url, isSet19)) continue;
    if (!ent.name || isHiddenOrDummyTrait(ent.name)) continue;
    dbTraitById.set(ent.id.toLowerCase(), ent);
    const norm = normalizeTraitKey(ent.id);
    const aliased = TRAIT_KEY_ALIASES[norm] || norm;
    if (norm && !dbTraitByNorm.has(norm)) dbTraitByNorm.set(norm, ent);
    if (aliased && !dbTraitByNorm.has(aliased)) dbTraitByNorm.set(aliased, ent);
  }

  // Count how many units carry each trait
  const unitCountByTrait = new Map<string, number>();
  for (const unit of unitRows) {
    const seenForUnit = new Set<string>();
    for (const tr of [...unit.traitsVi, ...unit.traitsEn]) {
      const k = TRAIT_KEY_ALIASES[normalizeTraitKey(tr)] || normalizeTraitKey(tr);
      if (k && !seenForUnit.has(k)) {
        seenForUnit.add(k);
        unitCountByTrait.set(k, (unitCountByTrait.get(k) ?? 0) + 1);
      }
    }
  }

  interface MergedTraitInput {
    id: string;
    normKey: string;
    nameVi: string;
    nameEn: string;
    iconUrl: string;
    traitType: TraitCategoryKey;
    breakpoints: number[];
    descVi: string;
    descEn: string;
    dbEntity?: StaticEntity;
  }

  const combined: MergedTraitInput[] = [];
  const seenKeys = new Set<string>();

  if (isSet19) {
    for (const gt of SET19_TRAITS) {
      const norm = TRAIT_KEY_ALIASES[normalizeTraitKey(gt.id)] || normalizeTraitKey(gt.id);
      const dbEnt =
        dbTraitById.get(gt.id.toLowerCase()) ??
        (norm ? dbTraitByNorm.get(norm) : undefined);

      const finalId = dbEnt?.id || gt.id;
      seenKeys.add(finalId.toLowerCase());
      if (norm) seenKeys.add(norm);

      const nameVi = dbEnt?.name?.trim() || gt.name;
      const nameEn =
        dbEnt?.name_en?.trim() ||
        dbEnt?.mechanics?.name_en?.trim() ||
        gt.nameEn ||
        nameVi;
      const iconUrl =
        dbEnt?.icon_url &&
        !dbEnt.icon_url.includes('placeholder') &&
        !/\.(tex|dds)$/i.test(dbEnt.icon_url)
          ? dbEnt.icon_url
          : gt.iconUrl;
      const breakpoints =
        dbEnt?.stats?.breakpoints && dbEnt.stats.breakpoints.length > 0
          ? dbEnt.stats.breakpoints
          : gt.breakpoints;
      const descVi = sanitizeCleanText(
        dbEnt?.mechanics?.desc_vi || dbEnt?.stats?.descriptionVi || gt.descriptionVi
      );
      const descEn =
        sanitizeCleanText(
          dbEnt?.mechanics?.desc_en || dbEnt?.stats?.descriptionEn || gt.descriptionEn
        ) || descVi;

      combined.push({
        id: finalId,
        normKey: norm,
        nameVi,
        nameEn,
        iconUrl,
        traitType: mapGtTraitType(gt.type),
        breakpoints,
        descVi,
        descEn,
        dbEntity: dbEnt,
      });
    }
  }

  for (const dbEnt of dbTraitById.values()) {
    const norm = TRAIT_KEY_ALIASES[normalizeTraitKey(dbEnt.id)] || normalizeTraitKey(dbEnt.id);
    if (seenKeys.has(dbEnt.id.toLowerCase()) || (norm && seenKeys.has(norm))) {
      continue;
    }
    seenKeys.add(dbEnt.id.toLowerCase());
    if (norm) seenKeys.add(norm);

    const breakpoints = dbEnt.stats?.breakpoints || [2, 4, 6];
    const traitType: TraitCategoryKey =
      breakpoints.length === 1 && breakpoints[0] === 1
        ? 'solo'
        : breakpoints.some((b) => b >= 6)
        ? 'band'
        : 'class';
    const descVi = sanitizeCleanText(
      dbEnt.mechanics?.desc_vi || dbEnt.stats?.descriptionVi
    );
    const descEn =
      sanitizeCleanText(dbEnt.mechanics?.desc_en || dbEnt.stats?.descriptionEn) ||
      descVi;

    combined.push({
      id: dbEnt.id,
      normKey: norm,
      nameVi: dbEnt.name.trim(),
      nameEn:
        dbEnt.name_en?.trim() ||
        dbEnt.mechanics?.name_en?.trim() ||
        dbEnt.name.trim(),
      iconUrl: dbEnt.icon_url,
      traitType,
      breakpoints,
      descVi,
      descEn,
      dbEntity: dbEnt,
    });
  }

  const traitRows: TierTraitRow[] = combined.map((tr) => {
    const liveTel = lookupLiveTelemetry(telemetryMap, 'trait', tr.id, [
      tr.normKey,
      tr.nameEn,
    ]);
    const compStat = traitCompStats.get(tr.normKey);
    const unitCount = unitCountByTrait.get(tr.normKey) ?? 0;

    let avgPlacement: number;
    let top4Rate: number;
    let winRate: number;
    let gamesCount: number;
    let dataSource: DataSourceMode;

    if (liveTel) {
      avgPlacement = round2(Number(liveTel.avg_placement) || 4.5);
      top4Rate = normalizeRatePercent(Number(liveTel.top4_rate));
      winRate = normalizeRatePercent(Number(liveTel.win_rate));
      gamesCount = Math.max(0, Math.round(Number(liveTel.games_count) || 0));
      dataSource = 'live_telemetry';
    } else if (compStat && compStat.weightTotal > 0) {
      avgPlacement = round2(
        Math.min(4.8, Math.max(3.52, compStat.weightedPlacementSum / compStat.weightTotal))
      );
      top4Rate = round1(
        Math.min(72, Math.max(44, compStat.top4Sum / compStat.weightTotal))
      );
      winRate = round1(
        Math.min(28, Math.max(8, compStat.winSum / compStat.weightTotal))
      );
      gamesCount = 0;
      dataSource = 'pbe_curated';
    } else {
      const h = (stableHash(tr.id) % 55) / 100;
      if (tr.traitType === 'solo') {
        avgPlacement = round2(3.85 + h * 1.35);
      } else if (tr.traitType === 'band') {
        avgPlacement = round2(3.95 + h * 1.25);
      } else {
        avgPlacement = round2(4.08 + h * 1.2);
      }
      top4Rate = round1(Math.min(70, Math.max(40, 56 - (avgPlacement - 4.2) * 18)));
      winRate = round1(Math.min(26, Math.max(8, 16 - (avgPlacement - 4.2) * 9)));
      gamesCount = 0;
      dataSource = 'pbe_curated';
    }

    const delta = computeDelta(avgPlacement, globalMeanPlacement);

    const curated = findCuratedOverride(curatedMap, 'trait', tr.id, tr.normKey);
    const mechTier = extractMechanicsTier(tr.dbEntity);
    const tier: TierRank =
      curated?.tier ??
      mechTier ??
      (liveTel && isTierRank(liveTel.tier) ? liveTel.tier : null) ??
      placementToTier(avgPlacement);
    const isCurated = Boolean(curated || mechTier);

    return {
      id: tr.id,
      tier,
      isCurated,
      nameVi: tr.nameVi,
      nameEn: tr.nameEn,
      iconUrl: tr.iconUrl,
      traitType: tr.traitType,
      breakpoints: tr.breakpoints,
      unitCount,
      avgPlacement,
      delta,
      top4Rate,
      winRate,
      gamesCount,
      dataSource,
      descVi: tr.descVi || tr.nameVi,
      descEn: tr.descEn || tr.descVi || tr.nameEn,
    };
  });

  traitRows.sort((a, b) => {
    const tDiff = tierRankOrder(a.tier) - tierRankOrder(b.tier);
    if (tDiff !== 0) return tDiff;
    return a.avgPlacement - b.avgPlacement || a.nameVi.localeCompare(b.nameVi, 'vi');
  });

  const typeOrder: Record<TraitCategoryKey, number> = {
    band: 0,
    class: 1,
    solo: 2,
  };
  const availableTraits = [...traitRows]
    .sort((a, b) => {
      const td = typeOrder[a.traitType] - typeOrder[b.traitType];
      if (td !== 0) return td;
      return a.nameVi.localeCompare(b.nameVi, 'vi');
    })
    .map((tr) => ({
      id: tr.id,
      nameVi: tr.nameVi,
      nameEn: tr.nameEn,
    }));

  return { traitRows, availableTraits };
}

function inferAugmentRarity(
  stageTags: string[],
  mechRarity?: unknown,
  gtTier?: 'silver' | 'gold' | 'prismatic',
  isPrismaticQuest?: boolean,
  iconUrl?: string,
  nameVi?: string
): 'silver' | 'gold' | 'prismatic' {
  if (isPrismaticQuest) return 'prismatic';
  if (stageTags.includes('prismatic') || mechRarity === 'prismatic' || gtTier === 'prismatic') {
    return 'prismatic';
  }
  if (stageTags.includes('gold') || mechRarity === 'gold' || gtTier === 'gold') {
    return 'gold';
  }
  if (stageTags.includes('silver') || mechRarity === 'silver' || gtTier === 'silver') {
    return 'silver';
  }
  if (iconUrl) {
    const lower = iconUrl.toLowerCase();
    if (/[-_]iii(?:\.|_|$)/.test(lower)) return 'prismatic';
    if (/[-_]ii(?:\.|_|$)/.test(lower)) return 'gold';
    if (/[-_]i(?:\.|_|$)/.test(lower)) return 'silver';
  }
  if (nameVi) {
    const n = nameVi.toLowerCase();
    if (n.includes('kim cương') || n.includes('lăng kính') || n.includes('vương miện')) {
      return 'prismatic';
    }
    if (n.includes('vàng') || n.includes('huy hiệu')) return 'gold';
    if (n.includes('bạc')) return 'silver';
  }
  return 'gold';
}

function resolveAugmentStages(
  curatedTags?: string[],
  mechTags?: unknown,
  isPrismaticQuest?: boolean,
  isHeroAugment?: boolean
): AugmentStageTag[] {
  const pickValid = (arr: unknown): AugmentStageTag[] => {
    if (!Array.isArray(arr)) return [];
    const out: AugmentStageTag[] = [];
    for (const item of arr) {
      if (typeof item === 'string' && VALID_STAGE_SET.has(item as AugmentStageTag)) {
        const tag = item as AugmentStageTag;
        if (!out.includes(tag)) out.push(tag);
      }
    }
    return out;
  };

  const fromCurated = pickValid(curatedTags);
  if (fromCurated.length > 0) return fromCurated;

  const fromMech = pickValid(mechTags);
  if (fromMech.length > 0) return fromMech;

  if (isPrismaticQuest || isHeroAugment) return ['2-1'];
  return ['2-1', '3-2', '4-2'];
}

function deterministicCuratedAugmentTier(
  id: string,
  nameEn: string,
  rarity: 'silver' | 'gold' | 'prismatic',
  isPrismaticQuest: boolean,
  isHeroAugment: boolean
): TierRank {
  if (isPrismaticQuest) return 'S';

  const idLower = id.toLowerCase();
  const direct = AUGMENT_TIER_OVERRIDES_BASE[idLower];
  if (direct) return direct;

  if (isHeroAugment) {
    return stableHash(idLower) % 3 === 0 ? 'S' : 'A';
  }

  const n = nameEn.toLowerCase();
  if (
    n.includes('level up') ||
    n.includes('radiant') ||
    n.includes('crown') ||
    n.includes('tactician') ||
    n.includes('prismatic ticket') ||
    n.includes('spoils of war') ||
    n.includes('investment')
  ) {
    return 'S';
  }
  if (
    n.includes('crest') ||
    n.includes('healing orbs') ||
    n.includes('pandora') ||
    n.includes('jeweled lotus') ||
    n.includes('pump up') ||
    n.includes('portable forge') ||
    n.includes('trade sector')
  ) {
    return 'A';
  }

  const bucket = stableHash(idLower) % 100;
  if (rarity === 'prismatic') {
    if (bucket < 22) return 'S';
    if (bucket < 56) return 'A';
    if (bucket < 84) return 'B';
    return 'C';
  }
  if (rarity === 'gold') {
    if (bucket < 14) return 'S';
    if (bucket < 44) return 'A';
    if (bucket < 76) return 'B';
    if (bucket < 94) return 'C';
    return 'D';
  }
  if (bucket < 10) return 'S';
  if (bucket < 32) return 'A';
  if (bucket < 68) return 'B';
  if (bucket < 90) return 'C';
  return 'D';
}

function buildAugmentRows(
  dbEntities: StaticEntity[],
  isSet19: boolean,
  curatedMap: Map<string, CuratedTierRecord>
): TierAugmentRow[] {
  const gtById = new Map<string, Set19AugmentDef>();
  const gtByName = new Map<string, Set19AugmentDef>();
  for (const aug of SET19_AUGMENTS) {
    gtById.set(aug.id.toLowerCase(), aug);
    gtByName.set(aug.name.toLowerCase(), aug);
  }

  const candidates: TierAugmentRow[] = [];

  for (const ent of dbEntities) {
    if (ent.entity_type !== 'augment') continue;
    if (isExcludedSet18OrDummy(ent.id, ent.icon_url, isSet19)) continue;
    if (isSet19 && (/_Set\d+$/i.test(ent.id) || /_PAIRS$/i.test(ent.id))) continue;

    const idLower = ent.id.toLowerCase();
    const gtMatch = isSet19
      ? gtById.get(idLower) ?? gtByName.get((ent.name || '').trim().toLowerCase())
      : undefined;

    const mechRec = getMechanicsRecord(ent);
    const rawStageTags = Array.isArray(mechRec.stage_tags)
      ? mechRec.stage_tags.filter((x): x is string => typeof x === 'string')
      : [];
    const hasValidMeta = Boolean(
      mechRec.rarity || rawStageTags.length > 0 || mechRec.desc_vi || gtMatch
    );
    if (!hasValidMeta) continue;

    const nameVi = sanitizeCleanText(ent.name);
    if (!nameVi || nameVi.toLowerCase() === 'null') continue;

    const nameEn =
      sanitizeCleanText(ent.name_en || ent.mechanics?.name_en || gtMatch?.nameEn) ||
      nameVi;

    const isPrismaticQuest = Boolean(
      mechRec.is_prismatic_quest ||
        mechRec.isPrismaticQuest ||
        gtMatch?.isPrismaticQuest ||
        /PrismaticTour/i.test(ent.id)
    );
    const isHeroAugment = Boolean(
      mechRec.is_hero_augment ||
        mechRec.isHeroAugment ||
        gtMatch?.isHeroAugment ||
        SET19_HERO_AUGMENT_IDS.has(idLower)
    );

    const rarity = inferAugmentRarity(
      rawStageTags,
      mechRec.rarity,
      gtMatch?.tier,
      isPrismaticQuest,
      ent.icon_url,
      nameVi
    );
    const category: AugmentCategoryKey = isPrismaticQuest
      ? 'prismatic_quest'
      : isHeroAugment
      ? 'hero_augment'
      : rarity;

    const curated = findCuratedOverride(
      curatedMap,
      'augment',
      ent.id,
      normalizeEntitySlug(ent.id, 'augment')
    );
    const mechTier = extractMechanicsTier(ent);
    const tier: TierRank =
      curated?.tier ??
      mechTier ??
      deterministicCuratedAugmentTier(
        ent.id,
        nameEn,
        rarity,
        isPrismaticQuest,
        isHeroAugment
      );
    const isCurated = Boolean(curated || mechTier);

    const stages = resolveAugmentStages(
      curated?.stage_tags,
      rawStageTags,
      isPrismaticQuest,
      isHeroAugment
    );

    const shortEffectVi =
      sanitizeCleanText(
        ent.mechanics?.desc_vi || ent.stats?.descriptionVi || gtMatch?.descriptionVi
      ) || nameVi;
    const shortEffectEn =
      sanitizeCleanText(
        ent.mechanics?.desc_en || ent.stats?.descriptionEn || gtMatch?.descriptionEn
      ) || shortEffectVi;

    candidates.push({
      id: ent.id,
      tier,
      isCurated,
      nameVi,
      nameEn,
      iconUrl: ent.icon_url,
      category,
      rarity,
      isPrismaticQuest,
      isHeroAugment,
      stages,
      shortEffectVi,
      shortEffectEn,
      notesVi: curated?.notes_vi ?? null,
      notesEn: curated?.notes_en ?? null,
    });
  }

  // Merge Set 19 Ground-Truth Quests, 6 Hero Augments & Key Set 19 Augments (preferring TFT19_)
  if (isSet19) {
    for (const aug of SET19_AUGMENTS) {
      const isPrismaticQuest = Boolean(aug.isPrismaticQuest);
      const isHeroAugment = Boolean(aug.isHeroAugment);
      const rarity: 'silver' | 'gold' | 'prismatic' = isPrismaticQuest
        ? 'prismatic'
        : aug.tier;
      const category: AugmentCategoryKey = isPrismaticQuest
        ? 'prismatic_quest'
        : isHeroAugment
        ? 'hero_augment'
        : rarity;

      const curated = findCuratedOverride(
        curatedMap,
        'augment',
        aug.id,
        normalizeEntitySlug(aug.id, 'augment')
      );
      const tier: TierRank =
        curated?.tier ??
        deterministicCuratedAugmentTier(
          aug.id,
          aug.nameEn,
          rarity,
          isPrismaticQuest,
          isHeroAugment
        );
      const stages = resolveAugmentStages(
        curated?.stage_tags,
        ['2-1'],
        isPrismaticQuest,
        isHeroAugment
      );

      candidates.push({
        id: aug.id,
        tier,
        isCurated: Boolean(curated),
        nameVi: aug.name,
        nameEn: aug.nameEn,
        iconUrl: aug.iconUrl,
        category,
        rarity,
        isPrismaticQuest,
        isHeroAugment,
        stages,
        shortEffectVi: sanitizeCleanText(aug.descriptionVi) || aug.name,
        shortEffectEn: sanitizeCleanText(aug.descriptionEn) || aug.nameEn,
        notesVi: curated?.notes_vi ?? null,
        notesEn: curated?.notes_en ?? null,
      });
    }
  }

  // Deduplicate cleanly on normalized `(apiName)` and `(nameEn + rarity)`, preferring `TFT19_` > `TFT10_` > `TFT_`
  const rows = deduplicateAugments(candidates, (r) => ({
    id: r.id,
    nameEn: r.nameEn,
    nameVi: r.nameVi,
    tier: r.rarity,
  }));

  const rarityPriority: Record<'silver' | 'gold' | 'prismatic', number> = {
    prismatic: 0,
    gold: 1,
    silver: 2,
  };

  rows.sort((a, b) => {
    const tDiff = tierRankOrder(a.tier) - tierRankOrder(b.tier);
    if (tDiff !== 0) return tDiff;
    const specA = a.isPrismaticQuest ? 0 : a.isHeroAugment ? 1 : 2;
    const specB = b.isPrismaticQuest ? 0 : b.isHeroAugment ? 1 : 2;
    if (specA !== specB) return specA - specB;
    const rDiff = rarityPriority[a.rarity] - rarityPriority[b.rarity];
    if (rDiff !== 0) return rDiff;
    return a.nameVi.localeCompare(b.nameVi, 'vi');
  });

  return rows;
}

// ============================================================================
// 6. MAIN ENTRYPOINT: loadTierListHubData
// ============================================================================

export async function loadTierListHubData(
  activeSetId?: string
): Promise<TierListHubPayload> {
  const resolvedSetId =
    activeSetId?.trim() || process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const setNumber = resolvedSetId.replace(/\D/g, '') || '19';
  const isSet19 = resolvedSetId.toUpperCase().includes('19');
  const defaultPatch = isSet19
    ? process.env.CURRENT_PATCH || '19.1 PBE'
    : '18.1';

  const fallbackComps = getBaselineComps(resolvedSetId);
  const supabase = getSupabaseClient();

  let dbEntities: StaticEntity[] = [];
  let rawComps: MetaComp[] = fallbackComps;
  let usedBaselineFallback = true;
  let processedMatchesCount = 0;
  let entityTelemetry: EntityTelemetry[] = isSet19
    ? []
    : TFT18_BASELINE_TELEMETRY_UNITS;
  let curatedRecords: CuratedTierRecord[] = [];

  if (supabase) {
    const fetchAllStaticEntities = async (): Promise<StaticEntity[]> => {
      const all: StaticEntity[] = [];
      const pageSize = 1000;
      let offset = 0;
      try {
        while (true) {
          const { data, error } = await supabase
            .from('static_entities')
            .select(
              'id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics'
            )
            .eq('set_id', resolvedSetId)
            .order('id', { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (error || !Array.isArray(data) || data.length === 0) break;
          all.push(...(data as StaticEntity[]));
          if (data.length < pageSize) break;
          offset += pageSize;
        }
      } catch {
        // Return partial or empty gracefully
      }
      return all;
    };

    const fetchMetaComps = async (): Promise<{
      comps: MetaComp[];
      fromDb: boolean;
    }> => {
      try {
        const { data, error } = await supabase
          .from('meta_comps')
          .select('*')
          .eq('set_id', resolvedSetId)
          .order('is_pinned', { ascending: false })
          .order('avg_placement', { ascending: true })
          .limit(80);
        if (!error && Array.isArray(data) && data.length > 0) {
          const clean = (data as MetaComp[]).filter(
            (c) =>
              c &&
              !OUTDATED_MOCK_SIGNATURES.has(c.comp_signature) &&
              (!isSet19 || !/^tft18-/i.test(c.comp_signature))
          );
          if (clean.length > 0) return { comps: clean, fromDb: true };
        }
      } catch {
        // Fallback to baseline comps
      }
      return { comps: fallbackComps, fromDb: false };
    };

    const fetchTelemetry = async (): Promise<EntityTelemetry[]> => {
      try {
        const { data, error } = await supabase
          .from('entity_telemetry')
          .select('*')
          .eq('set_id', resolvedSetId)
          .limit(1000);
        if (!error && Array.isArray(data) && data.length > 0) {
          return data as EntityTelemetry[];
        }
      } catch {
        // Migration 002 may not be applied yet; return [] cleanly
      }
      return isSet19 ? [] : TFT18_BASELINE_TELEMETRY_UNITS;
    };

    const fetchCuratedTiers = async (): Promise<CuratedTierRecord[]> => {
      try {
        const { data, error } = await supabase
          .from('curated_tiers')
          .select(
            'entity_id, set_id, entity_type, tier, stage_tags, notes_vi, notes_en, updated_at'
          )
          .eq('set_id', resolvedSetId);
        if (!error && Array.isArray(data)) {
          return data as CuratedTierRecord[];
        }
      } catch {
        // Migration 003 may not be applied yet; return [] cleanly
      }
      return [];
    };

    const fetchProcessedMatchesCount = async (): Promise<number> => {
      try {
        const { count, error } = await supabase
          .from('processed_matches')
          .select('match_id', { count: 'exact', head: true })
          .eq('set_id', resolvedSetId);
        if (!error && typeof count === 'number') {
          return count;
        }
      } catch {
        // processed_matches unavailable
      }
      return 0;
    };

    const [
      fetchedEntities,
      fetchedCompsResult,
      fetchedTelemetry,
      fetchedCurated,
      fetchedMatchCount,
    ] = await Promise.all([
      fetchAllStaticEntities(),
      fetchMetaComps(),
      fetchTelemetry(),
      fetchCuratedTiers(),
      fetchProcessedMatchesCount(),
    ]);

    dbEntities = fetchedEntities;
    rawComps = fetchedCompsResult.comps;
    usedBaselineFallback = !fetchedCompsResult.fromDb;
    entityTelemetry = fetchedTelemetry;
    curatedRecords = fetchedCurated;
    processedMatchesCount = fetchedMatchCount;
  }

  const staticEntities = mergeStaticEntitiesForTooltip(
    dbEntities,
    resolvedSetId,
    isSet19
  );
  rawComps = rawComps.map((comp) => enrichSet19CompSpecialItems(comp, staticEntities));
  const resolverIndex = createEntityResolverIndex(staticEntities, resolvedSetId);
  const globalMeanPlacement = computeGlobalWeightedMean(entityTelemetry);
  const telemetryMap = buildTelemetryLookup(entityTelemetry);
  const curatedMap = buildCuratedMap(curatedRecords);
  const hasLiveProcessedMatches =
    !usedBaselineFallback && processedMatchesCount > 0;

  const { compRows, unitCompStats, traitCompStats, itemCompStats } =
    buildCompsAndParticipation(
      rawComps,
      resolvedSetId,
      globalMeanPlacement,
      curatedMap,
      resolverIndex,
      hasLiveProcessedMatches
    );

  const unitRows = buildUnitRows(
    staticEntities,
    isSet19,
    globalMeanPlacement,
    telemetryMap,
    curatedMap,
    unitCompStats,
    resolverIndex
  );

  const itemRows = buildItemRows(
    staticEntities,
    isSet19,
    globalMeanPlacement,
    telemetryMap,
    curatedMap,
    itemCompStats,
    resolverIndex
  );

  const { traitRows, availableTraits } = buildTraitRows(
    staticEntities,
    unitRows,
    isSet19,
    globalMeanPlacement,
    telemetryMap,
    curatedMap,
    traitCompStats
  );

  const augmentRows = buildAugmentRows(staticEntities, isSet19, curatedMap);

  const rawPatch = rawComps[0]?.patch?.trim();
  const patchLabel =
    rawPatch && rawPatch !== '14.23' ? rawPatch : defaultPatch;

  const hasCuratedOverrides =
    curatedRecords.length > 0 ||
    compRows.some((c) => c.isCurated) ||
    unitRows.some((u) => u.isCurated) ||
    itemRows.some((i) => i.isCurated) ||
    traitRows.some((t) => t.isCurated) ||
    augmentRows.some((a) => a.isCurated);

  // Strip any augment rows from returned entityTelemetry so no consumer accidentally renders fake augment winrates
  const cleanEntityTelemetry = entityTelemetry.filter(
    (t) => t && t.entity_type !== 'augment'
  );

  let latestMs = 0;
  let lastUpdated: string | null = null;
  for (const c of rawComps) {
    if (!c.updated_at) continue;
    const ms = Date.parse(c.updated_at);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      lastUpdated = c.updated_at;
    }
  }
  for (const tel of cleanEntityTelemetry) {
    if (!tel.updated_at) continue;
    const ms = Date.parse(tel.updated_at);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      lastUpdated = tel.updated_at;
    }
  }

  const hasLiveCompTelemetry =
    hasLiveProcessedMatches &&
    compRows.some((c) => c.dataSource === 'live_telemetry');
  const hasLiveUnitTelemetry =
    hasLiveProcessedMatches &&
    unitRows.some((u) => u.dataSource === 'live_telemetry');
  const hasLiveItemTelemetry =
    hasLiveProcessedMatches &&
    itemRows.some((i) => i.dataSource === 'live_telemetry');
  const hasLiveTraitTelemetry =
    hasLiveProcessedMatches &&
    traitRows.some((t) => t.dataSource === 'live_telemetry');

  const dataSource: HubDataSource =
    hasLiveCompTelemetry ||
    hasLiveUnitTelemetry ||
    hasLiveItemTelemetry ||
    hasLiveTraitTelemetry
      ? 'live_crawler'
      : 'pbe_curated';

  return {
    activeSetId: resolvedSetId,
    setNumber,
    patchLabel,
    dataSource,
    processedMatchesCount,
    lastUpdated,
    globalMeanPlacement,
    telemetryCoverage: {
      hasLiveUnitTelemetry,
      hasLiveItemTelemetry,
      hasLiveTraitTelemetry,
      hasCuratedOverrides,
    },
    comps: compRows,
    units: unitRows,
    items: itemRows,
    traits: traitRows,
    augments: augmentRows,
    availableTraits,
    staticEntities,
    entityTelemetry: cleanEntityTelemetry,
  };
}
