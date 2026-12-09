/**
 * TFT Tool — Core Type Definitions & Single Source of Truth
 *
 * All data structures for champions, items, traits, compositions,
 * positioning boards, and set-agnostic mechanics are defined here.
 * STRICT MODE: No `any` allowed.
 */

// ============================================================================
// 1. BASIC ENUMS & LITERAL TYPES
// ============================================================================

export type EntityType = 'champion' | 'trait' | 'item' | 'augment';

export type TelemetryEntityType = 'unit' | 'item' | 'trait' | 'augment';

export type TelemetryTier = 'S' | 'A' | 'B' | 'C' | 'D';

export type ItemCategory =
  | 'component'
  | 'craftable'
  | 'emblem'
  | 'artifact'
  | 'radiant'
  | 'support'
  | 'special';

export type SupportedLanguage = 'vi' | 'en';

export type ChampionCost = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type TierRating = 'S' | 'A' | 'B' | 'C' | 'D' | 'Spicy' | 'SPECIAL';

export type PlaystyleTag =
  | 'Fast 8'
  | 'Slow Roll Lvl 5'
  | 'Slow Roll Lvl 6'
  | 'Slow Roll Lvl 7'
  | 'Reroll Lvl 6'
  | 'Hyper Roll'
  | 'Lên 9 Exodia'
  | 'Fast 9 / Lên 11'
  | 'Standard 4 Tiền'
  | (string & {});

export type RegionCode = 'vn2' | 'kr' | 'na1' | 'euw1';
export type RankTier =
  | 'CHALLENGER'
  | 'GRANDMASTER'
  | 'MASTER'
  | 'DIAMOND'
  | 'EMERALD'
  | 'PLATINUM'
  | 'GOLD'
  | 'SILVER'
  | 'BRONZE'
  | 'IRON'
  | 'UNRANKED';
export type RegionalRouting = 'sea' | 'asia' | 'americas' | 'europe';

// ============================================================================
// 2. SET MECHANIC ABSTRACTIONS (SET-AGNOSTIC)
// ============================================================================

/**
 * Structured bilingual & item/augment metadata stored inside `static_entities.mechanics` JSONB.
 * Allows backward-compatible bilingual resolution even before `name_en` DDL migration runs.
 */
export interface BilingualEntityMetadata {
  name_en?: string;
  desc_vi?: string;
  desc_en?: string;
  composition?: string[];
  category?: ItemCategory;
  stage_tags?: string[];
  augment_categories?: string[];
  stat_bonuses_en?: string[];
  role?: string;
  trait_category?: 'band' | 'class' | 'unique';
  associated_units?: string[];
  catalog_source?: 'active-set';
  associated_traits?: string[];
  ability_name_en?: string;
  traits_en?: string[];
  tier?: TelemetryTier;
  rarity?: 'silver' | 'gold' | 'prismatic';
  is_prismatic_quest?: boolean;
  is_hero_augment?: boolean;
  isPrismaticQuest?: boolean;
  isHeroAugment?: boolean;
  bench_only?: boolean;
}

/**
 * Standard champion/entity with no extra set-specific unlock/mechanic
 */
export interface StandardMechanic extends BilingualEntityMetadata {
  type: 'standard';
}

/**
 * Set 18 mechanic representation (Charms / Bùa / Anomaly / Wisps)
 */
export interface Set18CharmMechanic extends BilingualEntityMetadata {
  type: 'charm';
  charmTier?: number;
  costInGold?: number;
  anomalyEligible?: boolean;
}

/**
 * Set 19 mechanic representation (Unlockable Champions / Nhiệm Vụ Mở Khóa)
 */
export interface Set19UnlockableMechanic extends BilingualEntityMetadata {
  type: 'unlockable';
  unlockCondition?: string;       // English condition
  unlockConditionVi?: string;     // Vietnamese condition (e.g. "Kích hoạt 4 Trùm Hóa Kỹ và đạt cấp 8")
  unlockCondition_vi?: string;
  unlockCondition_en?: string;
  isQuestReward?: boolean;
  questStepCount?: number;
  secretTier?: 'exclusive' | 'quest' | 'legendary';
  isLocked?: boolean;
  unlockCategory?: 'flexible' | 'capstone' | 'chase';
  slotsRequired?: number;         // e.g. 2 for Baron Nashor
}

/**
 * Extensible union for set-specific champion mechanics
 */
export type ChampionMechanic =
  | StandardMechanic
  | Set18CharmMechanic
  | Set19UnlockableMechanic;

// ============================================================================
// 3. STATIC ENTITIES (DATABASE: static_entities)
// ============================================================================

export interface ChampionAbilityScaling {
  label: string;
  values: string;                // e.g. '240 / 360 / 580'
}

export interface ChampionAbility {
  name: string;
  name_en?: string;
  icon_url?: string;
  description: string;           // Clean Vietnamese ability description
  description_en?: string;       // Clean English ability description
  damageType?: 'physical' | 'magic' | 'true' | 'utility';
  scaling?: ChampionAbilityScaling[];
}

export interface RawAbilityVariable {
  name: string;
  value?: number[];
}

export interface RawCDragonAbility {
  name?: string;
  nameEn?: string;
  desc?: string;
  descEn?: string;
  icon?: string;
  variables?: RawAbilityVariable[];
}

export interface ChampionStats {
  hp: number;
  armor: number;
  magicResist: number;
  attackDamage: number;
  attackSpeed: number;
  range: number;
  initialMana: number;
  maxMana: number;
  critChance?: number;
  critMultiplier?: number;
  hpByStar?: [number, number, number];
  adByStar?: [number, number, number];
  ability?: ChampionAbility | RawCDragonAbility;
  // Optional metadata when `static_entities.stats` stores trait or item details
  descriptionVi?: string;
  descriptionEn?: string;
  breakpoints?: number[];
  traitEffects?: TraitEffectTier[];
  statBonuses?: string[];
}

export interface TraitEffectTier {
  minUnits: number;
  maxUnits?: number;
  style: 'bronze' | 'silver' | 'gold' | 'prismatic';
  variables?: Record<string, number>;
  descriptionVi?: string;
  descriptionEn?: string;
}

export interface StaticEntity {
  id: string;                    // e.g. 'DA_18_Ezreal', 'TFT18_Sett', 'TFT_Item_InfinityEdge'
  set_id: string;                // e.g. 'TFT18', 'TFT19'
  entity_type: EntityType;
  name: string;                  // Vietnamese localized name
  name_en?: string;              // English localized name (populated when DDL applied or resolved via mechanics.name_en)
  icon_url: string;
  cost: number;                  // 1-5 for champions, 0 for others
  traits: string[];              // List of trait IDs/names
  stats: Partial<ChampionStats>;
  mechanics: ChampionMechanic;
  created_at?: string;
  updated_at?: string;
}

// ============================================================================
// 4. ITEMS & RECIPES
// ============================================================================

export interface ItemRecipe {
  id: string;
  name: string;                  // Vietnamese name (e.g., 'Vô Cực Kiếm')
  icon_url: string;
  is_component: boolean;
  is_radiant?: boolean;
  is_artifact?: boolean;
  components?: [string, string]; // [componentId1, componentId2]
  descriptionVi: string;
}

// ============================================================================
// 5. COMPOSITION UNITS & POSITIONING (28-HEX BOARD)
// ============================================================================

export interface CompUnit {
  champion_id: string;
  name: string;                  // Vietnamese name for fallback
  cost: ChampionCost;
  icon_url: string;
  star_level: 1 | 2 | 3 | 4;
  is_carry?: boolean;
  is_main_tank?: boolean;
  bis_items: string[];           // Array of up to 3 item IDs or icon URLs
  mechanic_badge?: string;       // Dynamic label e.g., 'Mở Khóa'
  is_locked?: boolean;
  slots_required?: number;
  unlock_condition_vi?: string;
  unlock_condition_en?: string;
  unlock_category?: 'flexible' | 'capstone' | 'chase';
}

export interface HexPosition {
  champion_id: string;
  row: 0 | 1 | 2 | 3;            // 4 rows (0 = Frontline, 3 = Backline)
  col: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 7 columns (0 to 6)
  cost?: ChampionCost;
  icon_url?: string;
  items?: string[];              // Up to 3 item IDs or icon URLs
  bias?: 1 | 2;
  is_locked?: boolean;
  slots_required?: number;
}

export interface BoardUnit {
  champion_id: string;
  name: string;
  row: number;
  col: number;
  cost: number;
  star_level: 1 | 2 | 3 | 4;
  items: string[];
  bias?: 1 | 2;
  icon_url: string;
  traits?: string[];
}

export type BoardObjectType =
  | 'beach_instrument'
  | 'rakan_clone'
  | 'rock_statue'
  | 'zzrot_voidling'
  | 'dummy_standard'
  | 'dummy_tower'
  | 'dummy_sacrificial';

export interface BuilderSpecialState {
  boardObjects?: Array<{ type: BoardObjectType; row: number; col: number }>;
  spotlightHex?: { row: number; col: number } | null;
  hereIAmEnabled?: boolean;
  hereIAmUnit?: BoardUnit | null; // Legacy URL payload; decoded into the regular (4,7) hex.
  traitConfig?: {
    heartsteelBias?: string[];
    trueDamageSide?: 'A' | 'B';
    illbeatsMixer?: { hp: number; ad: number; ap: number; gold: number };
    sonaBand?: string;
    collabChampionIds?: string[];
  };
}

export interface CompTraitInfo {
  trait_id: string;
  name: string;
  count: number;
  style: 'bronze' | 'silver' | 'gold' | 'prismatic';
  icon_url?: string;
}

/** Live tiers written by the Meta AI pipeline (`train_meta_v2.py`). */
export type AiCompTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'Spicy';

export type AiPlaystyleKey = 'slow_roll_1g' | 'slow_roll_2g' | 'slow_roll_3g' | 'fast_8' | 'fast_9' | 'flex';

export type CompDifficultyLevel = 'easy' | 'medium' | 'hard';

export interface CompDifficulty {
  level: CompDifficultyLevel;
  score: number;                 // 0..100
  /** Top reasons, e.g. { key: 'avg_level', value: 8.6 } */
  reasons: { key: string; value: number }[];
}

export interface CompTrend {
  avg_placement_delta: number;   // Negative = improved vs previous snapshot
  play_rate_delta: number;       // Percentage points
}

export interface CompLiveBisItem {
  item_id: string;
  name_vi?: string;
  icon_url?: string;
  category?: string;
  delta: number;                 // Bayesian placement delta (negative = better)
  avg_placement?: number;
  games?: number;
}

export interface CompLiveAugment {
  augment_id: string;
  name_vi?: string;
  name_en?: string;
  icon_url?: string;
  delta: number;
  avg_placement?: number;
  games?: number;
}

/**
 * AI-owned namespace inside `meta_comps.guide_notes.live`. Every field is optional so
 * curated / older rows stay valid. `owned` holds fingerprints of the AI-written values the
 * pipeline uses to detect admin edits; the web never needs it.
 */
export interface CompLiveStats {
  source: 'ai_live' | 'curated_with_ai_stats';
  tier?: AiCompTier;
  playstyle?: AiPlaystyleKey | (string & {});
  play_rate?: number;
  bayesian_avg_placement?: number;
  placement_dist?: number[];     // % of games finishing 1st..8th
  placement_std?: number;
  avg_level?: number;
  avg_board_gold?: number;
  avg_last_round?: number;
  avg_elimination_stage?: string | null;
  avg_damage_to_players?: number;
  three_star_rate?: number;
  emblem_rate?: number;
  high_cost_share?: number;
  contested_rate?: number;
  difficulty?: CompDifficulty;
  trend?: CompTrend | null;
  best_augments?: CompLiveAugment[];
  unit_bis?: Record<string, CompLiveBisItem[]>;
  generated_at?: string;
  sample_matches?: number;
  window_days?: number;
  sample_regions?: string[];
  seed_rank_floor?: string;
  model_auc?: number | null;
  model_mae?: number | null;
  owned?: Record<string, string>;
  // Display-only fields set in memory on the homepage when composed from meta_tier_list
  daily_tier?: DailyTier;
  daily_rank?: number;
  days_in_list?: number;
  peak?: PeakInfo;
}

/** Where a hand-curated guide came from (`guide_notes.reference`, written by reference SQL imports). */
export interface CompGuideReference {
  source?: string;
  source_url?: string;
  source_title?: string;
  source_patch_label?: string;
  is_variant?: boolean;
}

export interface CompGuideNotes {
  live?: CompLiveStats;
  reference?: CompGuideReference;
  playstyle: PlaystyleTag | (string & {});
  category?:
    | 'hero_augment'
    | 'reroll_1g'
    | 'reroll_2g'
    | 'reroll_3g'
    | 'fast_8'
    | 'exodia_9_10'
    | 'exodia_fast9_10'
    | 'collab_unlock'
    | 'seven_cost'
    | string;
  early_game?: string;           // Early game strategy notes
  roll_timing?: string;          // Level & roll timing guidelines
  early_game_units?: CompUnit[];
  vietnamese_tips: string[];
  recommended_augments?: string[];
  item_priority?: string[];
  custom_name_en?: string;       // Optional English auto/curated title
  is_spicy?: boolean;            // Optional explicit low-sample Spicy flag
  peak_watch?: boolean;          // Admin-flagged Peak hypothesis watched by Meta AI pipeline
  sona_unlock_viable?: boolean;  // Whether comp can realistically reach Lv 10 to unlock Sona
  sona_collab_tier?: TelemetryTier; // S-D rating for Sona Collab compatibility
  sona_collab_note?: string;     // Vietnamese note explaining Sona Lv 10 viability
  unlock_chains?: (
    | string
    | {
        champion_name: string;
        condition_vi: string;
        condition_en?: string;
        category?: 'flexible' | 'capstone' | 'chase';
      }
  )[];
}

// ============================================================================
// 6. META COMPOSITION (DATABASE: meta_comps)
// ============================================================================

export interface MetaComp {
  comp_signature: string;        // Stable hash identifier
  set_id: string;                // e.g. 'TFT18', 'TFT19'
  patch: string;                 // e.g. '18.1'
  core_units: CompUnit[];
  core_traits: CompTraitInfo[];
  games_count: number;
  avg_placement: number;         // e.g. 4.12
  top4_rate: number;             // e.g. 54.2%
  win_rate: number;              // e.g. 14.8%
  regions_seen: RegionCode[];
  custom_name?: string;          // Vietnamese curated name
  tier_override?: TierRating;
  is_pinned?: boolean;
  board_positioning: HexPosition[];
  guide_notes: CompGuideNotes;
  created_at?: string;
  updated_at?: string;
}

// ============================================================================
// 7. MATCH & CRAWLER PIPELINE TYPES
// ============================================================================

export interface ProcessedMatch {
  match_id: string;
  region: RegionCode;
  set_id: string;
  patch: string;
  played_at: string;
  game_version?: string;
  raw_participants?: RiotParticipantDto[];
  created_at?: string;
}

// ============================================================================
// 8. CHALLENGER ENTITY TELEMETRY (DATABASE: entity_telemetry)
// ============================================================================

/** Which pipeline published the live ranked data shown for the active set/patch. */
export interface LiveRankedSource {
  job: 'tft_meta_ai' | 'riot_meta_crawler';
  matchCount: number;
  lastUpdated: string | null;
  regions?: string[];
  seedRankFloor?: string | null;
}

export interface EntityTelemetryRelation {
  id: string;
  name: string;
  name_en?: string;
  icon_url?: string;
  games_count: number;
  avg_placement: number;
  top4_rate?: number;
  win_rate?: number;
  delta?: number;                // Bayesian placement delta vs the parent entity (Meta AI pipeline)
}

export interface EntityTelemetry {
  id: string;
  set_id: string;
  patch: string;
  entity_type: TelemetryEntityType;
  games_count: number;
  avg_placement: number;
  top4_rate: number;
  win_rate: number;
  pick_rate: number;
  tier: TelemetryTier;
  top_relations: EntityTelemetryRelation[];
  updated_at?: string;
}

export interface RiotMatchDto {
  metadata: {
    data_version: string;
    match_id: string;
    participants: string[];
  };
  info: {
    game_datetime: number;
    game_length: number;
    game_version: string;
    queue_id?: number;
    queueId?: number;
    tft_set_number: number;
    tft_set_core_name?: string;
    participants: RiotParticipantDto[];
  };
}

export interface RiotParticipantDto {
  puuid: string;
  placement: number;
  level: number;
  gold_left: number;
  last_round: number;
  time_eliminated: number;
  players_eliminated?: number;
  total_damage_to_players?: number;
  augments?: string[];
  traits: Array<{
    name: string;
    num_units: number;
    style: number;
    tier_current: number;
    tier_total: number;
  }>;
  units: Array<{
    character_id: string;
    itemNames: string[];
    name: string;
    rarity: number;
    tier: number;
  }>;
}

// ============================================================================
// 9. DAILY TIER LIST & PEAK DISCOVERY (DATABASE: meta_tier_list)
// ============================================================================

export type DailyTier = 'S' | 'A' | 'Peak';

export type PeakKind =
  | 'hidden_gem'
  | 'off_role_build'
  | 'hero_augment'
  | 'artifact_spike'
  | 'emerging'
  | 'admin_watch';

export type PeakStatus = 'needs_data' | 'confirmed' | 'not_working';

export interface PeakEvidence {
  boards: number;
  avg_placement: number;
  bayes_avg_placement: number;
  baseline_avg_placement: number;
  delta: number;
  top4_rate?: number;
  win_rate?: number;
  play_rate?: number;
  ci_upper?: number;
  baseline_label_vi?: string;
  baseline_label_en?: string;
}

export interface PeakInfo {
  kind: PeakKind;
  status: PeakStatus;
  headline_vi: string;
  headline_en: string;
  evidence: PeakEvidence;
  focus_champion_id?: string;
  focus_item_ids?: string[];
  focus_augment_id?: string;
  days_seen?: number;
}

export interface DailyTierEntry {
  rank: number;
  tier: DailyTier;
  comp_signature: string;
  score: number;
  smoothed_score: number;
  prev_tier?: DailyTier | null;
  days_in_list?: number;
  peak?: PeakInfo;
  comp?: MetaComp;
}

export interface DailyTierListContext {
  generated_at: string;
  sample_matches: number;
  window_days: number;
  sample_regions: string[];
  seed_rank_floor: string;
  augments_available: boolean;
  detectors_skipped?: string[];
  cluster_stats?: Record<string, { play_rate: number; bayes: number; games: number }>;
  watch_results?: {
    comp_signature: string;
    status: PeakStatus;
    boards: number;
    avg_placement: number | null;
  }[];
  thresholds?: Record<string, number>;
}

export interface DailyTierList {
  set_id: string;
  list_date: string;
  patch: string;
  generated_at: string;
  entries: DailyTierEntry[];
  context: DailyTierListContext;
}

// ============================================================================
// 10. PATCH RELEASES & BALANCE CHANGES (19.1 / 19.1B / 19.1C)
// ============================================================================

export type PatchChangeCategory = 'trait' | 'champion' | 'augment' | 'item' | 'system';
export type PatchChangeDirection = 'buff' | 'nerf' | 'adjust';
export type PatchApplyStatus = 'applied' | 'already-applied' | 'manual' | 'display-only';

export interface PatchChange {
  id: string; // `${label}:${entityId ?? 'system'}:${slug(statLabelEn)}`
  category: PatchChangeCategory;
  entityId: string | null;
  entityNameEn: string;
  statLabelEn: string;
  statLabelVi: string;
  before: string;
  after: string;
  direction: PatchChangeDirection;
  unitCost?: number;
  applyStatus: PatchApplyStatus;
}

export interface PatchRelease {
  label: string;         // "19.1", "19.1B", "19.1C"
  basePatch: string;     // "19.1"
  publishedDate: string; // "2026-12-08"
  sourceUrl: string;
  changes: PatchChange[];
  bugFixCount: number;
}

export interface PatchReleaseFile {
  setId: 'TFT19';
  currentLabel: string;
  releases: PatchRelease[];
}

export type SyncJobName =
  | 'live_static_sync'
  | 'cdragon_pbe_sync'
  | 'riot_meta_crawler'
  | 'riot_api_health'
  | 'tft_meta_ai';


export type BuildAgg = [instances: number, sumPlace: number, top4: number, top1: number];
export type BuildStar = 1 | 2 | 3 | 4;
export type BuildSize = 1 | 2 | 3;
export type BuildRankBand = 'master_plus' | 'diamond' | 'emerald' | 'platinum' | 'gold' | 'unknown';
export type RankBandFilter = 'master_plus' | 'diamond_plus' | 'emerald_plus' | 'platinum_plus' | 'gold_plus';
export type ChampionBuildTier = 'S' | 'A' | 'B' | 'C' | 'D';
export type ChampionBuildItem = [itemId: string, copy: 1 | 2 | 3, star: BuildStar, ...BuildAgg];
export type ChampionFullBuild = [star: BuildStar, key: string, ...BuildAgg];

export interface ChampionBuildDailyRow {
  set_id: string;
  stat_date: string;
  base_patch: string;
  patch_label: string;
  rank_band: BuildRankBand;
  champion_id: string;
  matches: number;
  instances: number;
  sum_place: number;
  top4: number;
  top1: number;
  stars: Partial<Record<BuildStar, BuildAgg>>;
  items: ChampionBuildItem[];
  builds: ChampionFullBuild[];
  updated_at: string;
}

export interface BuildRow {
  key: string;
  itemIds: string[];
  counts: BuildAgg;
  avg: number;
  delta: number;
  share: number;
  tier: ChampionBuildTier | null;
}

export interface ItemUsageRow extends BuildRow {
  championId: string;
  copy: ChampionBuildItem[1];
}

export interface ChampionSummaryRow {
  championId: string;
  counts: BuildAgg;
  matches: number;
  items: ChampionBuildItem[];
}

export interface ChampionBuildFilters {
  patch: string;
  days: 1 | 3 | 7 | 'all';
  rank: RankBandFilter;
}

export interface ChampionBuildScope {
  key: string;
  basePatch: string;
  label: string | null;
  latestDate: string;
  updatedAt: string;
}

export interface BuildContext {
  scopes: ChampionBuildScope[];
  filters: ChampionBuildFilters;
  floor: RankBandFilter;
}
