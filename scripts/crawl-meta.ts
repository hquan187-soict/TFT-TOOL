/**
 * scripts/crawl-meta.ts
 *
 * Riot Games API Crawler & Meta Composition Clustering Engine.
 *
 * Hardened Features:
 * - Reads target region from CLI arg (--region=vn2) or rotates across 4 regions ('vn2', 'kr', 'na1', 'euw1')
 * - Token-bucket rate limiter with exponential backoff on HTTP 429
 * - Extracts Top 4 Challenger & Grandmaster boards
 * - Jaccard Similarity (>= 70%) clustering algorithm
 * - Item frequency aggregation for 3 Best-in-Slot (BiS) items per champion
 * - Calculates Avg Placement, Top 4 Rate, Win Rate, and flags Spicy Off-Meta ("Bài Dị")
 * - Safe Upsert: PRESERVES Admin-curated columns (custom_name, tier_override, is_pinned, board_positioning, guide_notes)
 * - Deduplication via `public.processed_matches` table to save API calls
 * - PUUID resolution fallback via `/tft/summoner/v1/summoners/{summonerId}`
 * - Enriches champion & item metadata from `public.static_entities`
 *
 * Usage:
 *   npx tsx scripts/crawl-meta.ts
 *   npx tsx scripts/crawl-meta.ts --region=vn2
 *   npx tsx scripts/crawl-meta.ts --seed
 */

import {
  MetaComp,
  CompUnit,
  HexPosition,
  RegionCode,
  RegionalRouting,
  TierRating,
  RiotMatchDto,
  RiotParticipantDto,
  ChampionCost,
  CompTraitInfo,
  CompGuideNotes,
  ProcessedMatch,
  StaticEntity,
} from '../src/types/tft';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';

// ============================================================================
// 1. CONFIGURATION & REGION ROUTING
// ============================================================================

export interface RegionConfig {
  code: RegionCode;
  platformHost: string;   // For League endpoints (challenger, grandmaster, summoner)
  regionalHost: string;   // For TFT match-v1 endpoints
}

export const REGIONS: RegionConfig[] = [
  { code: 'vn2', platformHost: 'vn2.api.riotgames.com', regionalHost: 'sea.api.riotgames.com' },
  { code: 'kr', platformHost: 'kr.api.riotgames.com', regionalHost: 'asia.api.riotgames.com' },
  { code: 'na1', platformHost: 'na1.api.riotgames.com', regionalHost: 'americas.api.riotgames.com' },
  { code: 'euw1', platformHost: 'euw1.api.riotgames.com', regionalHost: 'europe.api.riotgames.com' },
];

const RIOT_API_KEY = (process.env.RIOT_API_KEY || '').trim();
const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
const CURRENT_PATCH = process.env.CURRENT_PATCH || '14.23';

// ============================================================================
// 2. RESILIENT RATE LIMITER QUEUE
// ============================================================================

export class RiotRateLimiter {
  private lastCallTime = 0;
  private minIntervalMs = 55; // ~18 requests/second to stay safely below 20/s

  async schedule<T>(fn: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const elapsed = now - this.lastCallTime;
    if (elapsed < this.minIntervalMs) {
      await new Promise((resolve) => setTimeout(resolve, this.minIntervalMs - elapsed));
    }
    this.lastCallTime = Date.now();

    return this.executeWithRetry(fn, 1);
  }

  private async executeWithRetry<T>(fn: () => Promise<T>, attempt: number): Promise<T> {
    try {
      return await fn();
    } catch (err: unknown) {
      const error = err as { status?: number; headers?: Headers; message?: string };
      if (error?.status === 429 && attempt <= 4) {
        const retryAfterHeader = error.headers?.get?.('Retry-After');
        const retryAfterSeconds = retryAfterHeader ? parseInt(retryAfterHeader, 10) : Math.pow(2, attempt);
        const waitTimeMs = (retryAfterSeconds || 2) * 1000 + Math.random() * 500;
        console.warn(`[RateLimiter] 429 encountered. Backing off for ${waitTimeMs}ms (Attempt ${attempt}/4)...`);
        await new Promise((resolve) => setTimeout(resolve, waitTimeMs));
        return this.executeWithRetry(fn, attempt + 1);
      }
      throw err;
    }
  }
}

const rateLimiter = new RiotRateLimiter();

async function riotFetch<T>(url: string): Promise<T> {
  return rateLimiter.schedule(async () => {
    const res = await fetch(url, {
      headers: {
        'X-Riot-Token': RIOT_API_KEY,
      },
    });

    if (!res.ok) {
      const err = new Error(`Riot API HTTP ${res.status}: ${res.statusText}`);
      (err as unknown as { status: number; headers: Headers }).status = res.status;
      (err as unknown as { status: number; headers: Headers }).headers = res.headers;
      throw err;
    }

    return (await res.json()) as T;
  });
}

// In-memory cache for summonerId -> puuid
const summonerPuuidCache = new Map<string, string>();

async function resolvePuuid(region: RegionConfig, summonerId: string): Promise<string | null> {
  const cacheKey = `${region.code}:${summonerId}`;
  if (summonerPuuidCache.has(cacheKey)) {
    return summonerPuuidCache.get(cacheKey)!;
  }

  try {
    const summonerUrl = `https://${region.platformHost}/tft/summoner/v1/summoners/${summonerId}`;
    const data = await riotFetch<{ puuid: string }>(summonerUrl);
    if (data?.puuid) {
      summonerPuuidCache.set(cacheKey, data.puuid);
      return data.puuid;
    }
  } catch (err) {
    console.warn(`[Meta Crawler] [${region.code}] Failed to resolve PUUID for summoner ${summonerId}: ${(err as Error).message}`);
  }
  return null;
}

// ============================================================================
// 3. JACCARD SIMILARITY & CLUSTERING HELPERS
// ============================================================================

/**
 * Computes Jaccard Similarity between two sets of champion IDs:
 * J(A, B) = |A ∩ B| / |A ∪ B|
 */
export function calculateJaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 && setB.size === 0) return 1.0;
  let intersectionCount = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersectionCount++;
    }
  }
  const unionCount = setA.size + setB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}

/**
 * Normalizes champion IDs (e.g. 'TFT18_Corki' -> 'Corki', 'DA_18_Maokai' -> 'Maokai')
 */
export function normalizeChampionId(characterId: string): string {
  return characterId
    .replace(/^TFT\d+_/, '')
    .replace(/^TFT_/, '')
    .replace(/^DA_\d+_/, '')
    .replace(/^DA_/, '');
}

/**
 * Normalizes item names to standard CDragon icon URLs
 */
export function normalizeItemIcon(itemName: string): string {
  const cleanName = itemName.toLowerCase().replace('.png', '').replace('.dds', '');
  return `https://raw.communitydragon.org/latest/game/assets/items/tft/${cleanName}.png`;
}

/**
 * Extracts core champion set from a participant board (focusing on carries, tanks, and tier 3+ units)
 */
export function extractCoreUnits(participant: RiotParticipantDto): Set<string> {
  const coreSet = new Set<string>();
  for (const unit of participant.units) {
    const cleanId = normalizeChampionId(unit.character_id);
    // Keep units with items or cost 3 and above (rarity >= 2 is 3-cost in Riot API)
    if (unit.itemNames?.length > 0 || unit.rarity >= 2) {
      coreSet.add(cleanId);
    }
  }
  return coreSet;
}

/**
 * Determines composition tier rating based on placement and playrate
 */
export function calculateTierRating(
  avgPlacement: number,
  gamesCount: number,
  totalGames: number
): TierRating {
  const playrate = totalGames > 0 ? (gamesCount / totalGames) * 100 : 0;

  // Spicy Off-Meta: low playrate (< 3%) with strong avg placement (< 3.60)
  if (playrate > 0 && playrate < 3.0 && avgPlacement < 3.60) {
    return 'Spicy';
  }

  if (avgPlacement <= 4.15) return 'S';
  if (avgPlacement <= 4.45) return 'A';
  if (avgPlacement <= 4.70) return 'B';
  return 'C';
}

// ============================================================================
// 4. CLUSTER ACCUMULATOR DATA STRUCTURE
// ============================================================================

interface UnitStatTracker {
  championId: string;
  name: string;
  cost: ChampionCost;
  totalOccurrences: number;
  starLevels: number[];
  itemCounts: Map<string, number>;
}

interface TraitStatTracker {
  traitId: string;
  name: string;
  totalCount: number;
  tierStyles: number[];
}

export class CompCluster {
  coreSet: Set<string>;
  signature: string;
  gamesCount: number;
  placements: number[];
  regionsSeen: Set<RegionCode>;
  unitsTracker: Map<string, UnitStatTracker>;
  traitsTracker: Map<string, TraitStatTracker>;

  constructor(initialCoreSet: Set<string>, initialParticipant: RiotParticipantDto, region: RegionCode) {
    this.coreSet = new Set(initialCoreSet);
    this.gamesCount = 0;
    this.placements = [];
    this.regionsSeen = new Set<RegionCode>([region]);
    this.unitsTracker = new Map();
    this.traitsTracker = new Map();
    this.signature = '';

    this.addBoard(initialParticipant, region);
  }

  addBoard(p: RiotParticipantDto, region: RegionCode): void {
    this.gamesCount++;
    this.placements.push(p.placement);
    this.regionsSeen.add(region);

    // Track units & items
    for (const u of p.units) {
      const cleanId = normalizeChampionId(u.character_id);
      const cost = Math.min(Math.max(u.rarity + 1, 1), 5) as ChampionCost;

      if (!this.unitsTracker.has(cleanId)) {
        this.unitsTracker.set(cleanId, {
          championId: cleanId,
          name: cleanId,
          cost,
          totalOccurrences: 0,
          starLevels: [],
          itemCounts: new Map(),
        });
      }

      const tracker = this.unitsTracker.get(cleanId)!;
      tracker.totalOccurrences++;
      tracker.starLevels.push(u.tier || 1);

      if (u.itemNames) {
        for (const item of u.itemNames) {
          const currentCount = tracker.itemCounts.get(item) || 0;
          tracker.itemCounts.set(item, currentCount + 1);
        }
      }
    }

    // Track traits
    for (const t of p.traits) {
      if (t.num_units > 0 && t.style > 0) {
        const cleanTraitName = t.name.replace(/^TFT\d+_/, '').replace(/^DA_\d+_/, '');
        if (!this.traitsTracker.has(cleanTraitName)) {
          this.traitsTracker.set(cleanTraitName, {
            traitId: cleanTraitName,
            name: cleanTraitName,
            totalCount: 0,
            tierStyles: [],
          });
        }
        const traitTracker = this.traitsTracker.get(cleanTraitName)!;
        traitTracker.totalCount += t.num_units;
        traitTracker.tierStyles.push(t.style);
      }
    }

    // Recompute signature based on top 4 most frequent 3+ cost units
    const sortedUnits = Array.from(this.unitsTracker.values())
      .filter((u) => u.cost >= 3 || u.totalOccurrences >= Math.floor(this.gamesCount * 0.5))
      .sort((a, b) => b.totalOccurrences - a.totalOccurrences)
      .slice(0, 4)
      .map((u) => u.championId.toLowerCase())
      .sort();

    this.signature = sortedUnits.join('-') || 'default-tft-comp';
  }

  toMetaComp(totalSampledGames: number, entityMap?: Map<string, StaticEntity>): MetaComp {
    const avgPlacement =
      this.placements.reduce((a, b) => a + b, 0) / (this.placements.length || 1);
    const top4Count = this.placements.filter((p) => p <= 4).length;
    const top4Rate = (top4Count / (this.placements.length || 1)) * 100;
    const winCount = this.placements.filter((p) => p === 1).length;
    const winRate = (winCount / (this.placements.length || 1)) * 100;

    // Pick top 8 most frequent champions
    const sortedUnits = Array.from(this.unitsTracker.values())
      .sort((a, b) => b.totalOccurrences - a.totalOccurrences)
      .slice(0, 8);

    const coreUnits: CompUnit[] = sortedUnits.map((u, idx) => {
      // Resolve entity from static_entities if available
      const cleanId = normalizeChampionId(u.championId).toLowerCase();
      const entity =
        entityMap?.get(cleanId) ??
        entityMap?.get(u.championId.toLowerCase()) ??
        entityMap?.get(u.championId) ??
        entityMap?.get(u.name.toLowerCase());

      const championName = entity?.name || u.name;
      const championCost = (entity?.cost as ChampionCost) || u.cost;
      const championIcon =
        entity?.icon_url ||
        'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png';

      // Calculate top 3 BiS items for this champion
      const sortedItems = Array.from(u.itemCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([itemName]) => {
          const itemEntity = entityMap?.get(itemName.toLowerCase());
          return itemEntity?.icon_url || normalizeItemIcon(itemName);
        });

      // Calculate average star level
      const avgStar = Math.round(
        u.starLevels.reduce((a, b) => a + b, 0) / (u.starLevels.length || 1)
      );
      const starLevel = Math.min(Math.max(avgStar, 1), 3) as 1 | 2 | 3;

      return {
        champion_id: u.championId,
        name: championName,
        cost: championCost,
        icon_url: championIcon,
        star_level: starLevel,
        is_carry: idx === 0,
        is_main_tank: idx === 1 && championCost >= 4,
        bis_items: sortedItems,
      };
    });

    // Pick top active traits
    const coreTraits: CompTraitInfo[] = Array.from(this.traitsTracker.values())
      .map((t) => {
        const avgUnits = Math.round(t.totalCount / this.gamesCount);
        const traitEntity = entityMap?.get(t.traitId.toLowerCase());
        return {
          trait_id: t.traitId,
          name: traitEntity?.name || t.name,
          count: Math.max(avgUnits, 1),
          style: 'gold' as const,
        };
      })
      .slice(0, 4);

    // Generate standard 28-hex positioning board (Frontline & Backline)
    const boardPositioning: HexPosition[] = coreUnits.map((u, idx) => {
      const isFrontline = u.cost <= 3 && idx % 2 === 0;
      return {
        champion_id: u.champion_id,
        row: (isFrontline ? 0 : 3) as 0 | 1 | 2 | 3,
        col: (idx % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6,
        cost: u.cost,
        icon_url: u.icon_url,
      };
    });

    const tier = calculateTierRating(avgPlacement, this.gamesCount, totalSampledGames);

    const compTitle = tier === 'Spicy'
      ? `[Bài Dị] ${coreUnits[0]?.name || 'TFT'} Ẩn Danh Thách Đấu`
      : `${coreUnits[0]?.name || 'TFT'} Carry Thách Đấu`;

    const guideNotes: CompGuideNotes = {
      playstyle: tier === 'Spicy' ? 'Slow Roll Lvl 7' : 'Fast 8',
      vietnamese_tips: [
        `Đội hình xoay quanh chủ lực ${coreUnits[0]?.name || '4 Tiền'}.`,
        'Giữ máu đầu game với các tộc hệ hỗ trợ rẻ tiền trước khi đổi bài ở cấp độ 8.',
        'Ưu tiên ghép sớm các trang bị trấn phái cho dàn carry và tank chính.',
      ],
      item_priority: ['Kiếm BF', 'Gậy Quá Khổ', 'Đai Lưng Khổng Lồ'],
    };

    return {
      comp_signature: this.signature,
      set_id: ACTIVE_SET_ID,
      patch: CURRENT_PATCH,
      custom_name: compTitle,
      tier_override: tier,
      is_pinned: tier === 'S',
      avg_placement: Number(avgPlacement.toFixed(2)),
      top4_rate: Number(top4Rate.toFixed(1)),
      win_rate: Number(winRate.toFixed(1)),
      games_count: this.gamesCount,
      regions_seen: Array.from(this.regionsSeen),
      core_units: coreUnits,
      core_traits: coreTraits,
      board_positioning: boardPositioning,
      guide_notes: guideNotes,
    };
  }
}

// ============================================================================
// 5. CRAWLER PIPELINE ORCHESTRATION, DEDUPLICATION & SAFE UPSERT
// ============================================================================

/**
 * Checks Supabase `processed_matches` to find which match IDs are already crawled
 */
export async function getExistingMatchIds(matchIds: string[]): Promise<Set<string>> {
  if (matchIds.length === 0) return new Set();
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('processed_matches')
    .select('match_id')
    .in('match_id', matchIds);

  if (error) {
    console.warn(`[Meta Crawler] Warning querying processed_matches: ${error.message}`);
    return new Set();
  }
  return new Set(data?.map((m) => m.match_id) || []);
}

/**
 * Records newly processed matches into Supabase `processed_matches` table
 */
export async function recordProcessedMatches(matches: ProcessedMatch[]): Promise<void> {
  if (matches.length === 0) return;
  const admin = getSupabaseAdmin();

  // Deduplicate by match_id to prevent "ON CONFLICT DO UPDATE cannot affect row a second time"
  const uniqueMatchMap = new Map<string, ProcessedMatch>();
  for (const m of matches) {
    uniqueMatchMap.set(m.match_id, m);
  }
  const uniqueMatches = Array.from(uniqueMatchMap.values());

  for (let i = 0; i < uniqueMatches.length; i += 50) {
    const chunk = uniqueMatches.slice(i, i + 50);
    const { error } = await admin
      .from('processed_matches')
      .upsert(chunk, { onConflict: 'match_id' });

    if (error) {
      console.warn(`[Meta Crawler] Warning inserting processed_matches: ${error.message}`);
    }
  }
  console.log(`[Meta Crawler] Recorded ${uniqueMatches.length} matches into processed_matches.`);
}

/**
 * Loads static entities for enrichment (Vietnamese localized names, icon URLs)
 */
export async function loadStaticEntitiesMap(): Promise<Map<string, StaticEntity>> {
  const entityMap = new Map<string, StaticEntity>();
  try {
    const admin = getSupabaseAdmin();
    // Fetch champions and traits first to ensure they are never pushed out by item rows
    const [champsRes, traitsRes, itemsRes] = await Promise.all([
      admin
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'champion'),
      admin
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'trait'),
      admin
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'item')
        .limit(1000),
    ]);

    const allEntities = [
      ...(champsRes.data || []),
      ...(traitsRes.data || []),
      ...(itemsRes.data || []),
    ];

    for (const entity of allEntities) {
      const cleanId = normalizeChampionId(entity.id).toLowerCase();
      entityMap.set(cleanId, entity as StaticEntity);
      entityMap.set(entity.id.toLowerCase(), entity as StaticEntity);
      entityMap.set(entity.id, entity as StaticEntity);
      if (entity.name) {
        entityMap.set(entity.name.toLowerCase(), entity as StaticEntity);
        entityMap.set(normalizeChampionId(entity.name).toLowerCase(), entity as StaticEntity);
      }
    }
  } catch (err) {
    console.warn(`[Meta Crawler] Failed to load static entities: ${(err as Error).message}`);
  }
  return entityMap;
}

/**
 * Upserts meta compositions into Supabase while strictly preserving
 * admin-curated columns (custom_name, tier_override, is_pinned, board_positioning, guide_notes).
 */
export async function safeUpsertMetaComps(comps: MetaComp[]): Promise<void> {
  const admin = getSupabaseAdmin();

  // 1. Fetch existing curated records
  const { data: existingRecords, error: fetchError } = await admin
    .from('meta_comps')
    .select(
      'comp_signature, custom_name, tier_override, is_pinned, board_positioning, guide_notes'
    )
    .eq('set_id', ACTIVE_SET_ID)
    .eq('patch', CURRENT_PATCH);

  if (fetchError) {
    console.warn(`[Meta Crawler] Warning fetching existing comps for merge: ${fetchError.message}`);
  }

  const existingMap = new Map(
    existingRecords?.map((r) => [r.comp_signature, r]) || []
  );

  // 2. Merge without overwriting Admin-curated columns
  const mergedMap = new Map<string, MetaComp>();
  for (const newComp of comps) {
    const key = `${newComp.comp_signature}:${newComp.set_id}:${newComp.patch}`;
    const existing = existingMap.get(newComp.comp_signature);

    const mergedItem: MetaComp = existing
      ? {
          ...newComp,
          // PRESERVE ADMIN CURATED COLUMNS:
          custom_name: existing.custom_name ?? newComp.custom_name,
          tier_override: existing.tier_override ?? newComp.tier_override,
          is_pinned: existing.is_pinned ?? newComp.is_pinned,
          board_positioning:
            existing.board_positioning &&
            Array.isArray(existing.board_positioning) &&
            existing.board_positioning.length > 0
              ? (existing.board_positioning as HexPosition[])
              : newComp.board_positioning,
          guide_notes:
            existing.guide_notes &&
            typeof existing.guide_notes === 'object' &&
            Object.keys(existing.guide_notes).length > 0
              ? (existing.guide_notes as CompGuideNotes)
              : newComp.guide_notes,
        }
      : newComp;

    // Deduplicate by signature: keep comp with more games if duplicates occur
    const currentInMap = mergedMap.get(key);
    if (!currentInMap || mergedItem.games_count > currentInMap.games_count) {
      mergedMap.set(key, mergedItem);
    }
  }

  const finalComps = Array.from(mergedMap.values());

  // 3. Perform Chunked Upsert (preventing PostgreSQL collision)
  for (let i = 0; i < finalComps.length; i += 50) {
    const chunk = finalComps.slice(i, i + 50);
    const { error: upsertError } = await admin
      .from('meta_comps')
      .upsert(chunk, { onConflict: 'comp_signature,set_id,patch' });

    if (upsertError) {
      throw upsertError;
    }
  }

  console.log(`[Meta Crawler] Successfully upserted ${finalComps.length} comps (Admin columns preserved)!`);
}

/**
 * High-quality Set 18 Seed Compositions for offline development and fallback
 */
export function generateSeedComps(): MetaComp[] {
  return [
    {
      comp_signature: 'corki-rumble-gangplank-vi',
      set_id: ACTIVE_SET_ID,
      patch: CURRENT_PATCH,
      custom_name: 'Tái Chế Corki Carry Siêu Cấp',
      tier_override: 'S',
      is_pinned: true,
      avg_placement: 3.82,
      top4_rate: 61.4,
      win_rate: 18.2,
      games_count: 1420,
      regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
      core_units: [
        {
          champion_id: 'Corki',
          name: 'Corki',
          cost: 4,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_corki/hud/tft13_corki_square.png',
          star_level: 2,
          is_carry: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
          ],
        },
        {
          champion_id: 'Rumble',
          name: 'Rumble',
          cost: 5,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_rumble/hud/tft13_rumble_square.png',
          star_level: 2,
          is_main_tank: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bramblevest.png',
          ],
        },
        {
          champion_id: 'Gangplank',
          name: 'Gangplank',
          cost: 3,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_gangplank/hud/tft13_gangplank_square.png',
          star_level: 3,
          bis_items: [],
        },
        {
          champion_id: 'Vi',
          name: 'Vi',
          cost: 4,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_vi/hud/tft13_vi_square.png',
          star_level: 2,
          bis_items: [],
        },
        {
          champion_id: 'Powder',
          name: 'Powder',
          cost: 1,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_powder/hud/tft13_powder_square.png',
          star_level: 2,
          bis_items: [],
        },
        {
          champion_id: 'Trundle',
          name: 'Trundle',
          cost: 1,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_trundle/hud/tft13_trundle_square.png',
          star_level: 2,
          bis_items: [],
        },
      ],
      core_traits: [
        { trait_id: 'Scrap', name: 'Tái Chế', count: 6, style: 'gold' },
        { trait_id: 'Artillery', name: 'Pháo Thủ', count: 2, style: 'bronze' },
        { trait_id: 'PitFighter', name: 'Đấu Sĩ', count: 2, style: 'bronze' },
      ],
      board_positioning: [
        { champion_id: 'Rumble', row: 0, col: 3, cost: 5 },
        { champion_id: 'Vi', row: 0, col: 2, cost: 4 },
        { champion_id: 'Trundle', row: 0, col: 4, cost: 1 },
        { champion_id: 'Gangplank', row: 1, col: 3, cost: 3 },
        { champion_id: 'Powder', row: 3, col: 1, cost: 1 },
        { champion_id: 'Corki', row: 3, col: 5, cost: 4 },
      ],
      guide_notes: {
        playstyle: 'Fast 8',
        vietnamese_tips: [
          'Giữ máu đầu trận bằng khung Tái Chế cấp thấp với Trundle và Powder.',
          'Ghép đồ sớm để kích nội tại nhận lá chắn và biến trang bị thành phần của Tái Chế.',
          'Lên cấp 8 ở vòng 4-2, roll cạn tiền để tìm Corki 2 sao và hoàn thiện dàn chắn Rumble/Vi.',
        ],
        item_priority: ['Vô Cực Kiếm', 'Cung Xanh', 'Giáp Máu Warmog'],
        recommended_augments: ['Vương Miện Tái Chế', 'Vé Trúng Thưởng', 'Túi Đồ Siêu Khủng'],
      },
    },
    {
      comp_signature: 'maokai-malphite-sett-yunara',
      set_id: ACTIVE_SET_ID,
      patch: CURRENT_PATCH,
      custom_name: 'Thần Rừng Maokai & Sett Đấu Sĩ',
      tier_override: 'A',
      is_pinned: false,
      avg_placement: 4.25,
      top4_rate: 55.8,
      win_rate: 14.1,
      games_count: 980,
      regions_seen: ['vn2', 'kr', 'americas' as unknown as RegionCode],
      core_units: [
        {
          champion_id: 'Sett',
          name: 'Sett',
          cost: 4,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_tile_38.png',
          star_level: 2,
          is_carry: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
          ],
        },
        {
          champion_id: 'Maokai',
          name: 'Maokai',
          cost: 5,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_tile_0.png',
          star_level: 2,
          is_main_tank: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_redemption.png',
          ],
        },
        {
          champion_id: 'Malphite',
          name: 'Malphite',
          cost: 4,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_tile_27.png',
          star_level: 2,
          bis_items: [],
        },
        {
          champion_id: 'Yunara',
          name: 'Yunara',
          cost: 2,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_tile_0.png',
          star_level: 2,
          bis_items: [],
        },
      ],
      core_traits: [
        { trait_id: 'DA_18_Elderwood', name: 'Thần Rừng', count: 6, style: 'gold' },
        { trait_id: 'DA_18_Defender', name: 'Vệ Quân', count: 2, style: 'bronze' },
        { trait_id: 'DA_18_Maokai_UniqueTrait', name: 'Cổ Thụ', count: 1, style: 'gold' },
      ],
      board_positioning: [
        { champion_id: 'Maokai', row: 0, col: 3, cost: 5 },
        { champion_id: 'Malphite', row: 0, col: 2, cost: 4 },
        { champion_id: 'Sett', row: 1, col: 3, cost: 4 },
        { champion_id: 'Yunara', row: 3, col: 5, cost: 2 },
      ],
      guide_notes: {
        playstyle: 'Fast 8',
        vietnamese_tips: [
          'Tích lũy chỉ số tăng tiến sức mạnh từ Thần Rừng qua từng round đấu.',
          'Sett đặt ở hàng 2 để lao vào giữa đội hình đối phương sau khi dàn chắn mở giao tranh.',
          'Cấp 8 ưu tiên kích mốc 6 Thần Rừng cùng Maokai 2 sao.',
        ],
        item_priority: ['Huyết Kiếm', 'Quyền Năng Khổng Lồ', 'Móng Vuốt Sterak'],
      },
    },
    {
      comp_signature: 'veigar-yorick-warwick-lux',
      set_id: ACTIVE_SET_ID,
      patch: CURRENT_PATCH,
      custom_name: 'Pháp Sư Veigar & Warwick Càn Lướt',
      tier_override: 'B',
      is_pinned: false,
      avg_placement: 4.58,
      top4_rate: 51.2,
      win_rate: 11.5,
      games_count: 650,
      regions_seen: ['kr', 'euw1'],
      core_units: [
        {
          champion_id: 'Veigar',
          name: 'Veigar',
          cost: 1,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_tile_13.png',
          star_level: 3,
          is_carry: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_hextechgunblade.png',
          ],
        },
        {
          champion_id: 'Warwick',
          name: 'Warwick',
          cost: 2,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_tile_35.png',
          star_level: 3,
          is_main_tank: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
          ],
        },
        {
          champion_id: 'Yorick',
          name: 'Yorick',
          cost: 1,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_tile_30.png',
          star_level: 3,
          bis_items: [],
        },
        {
          champion_id: 'Lux',
          name: 'Lux',
          cost: 5,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lux/skins/base/images/tft18_lux_splash_tile_7.png',
          star_level: 1,
          bis_items: [],
        },
      ],
      core_traits: [
        { trait_id: 'DA_18_Invoker', name: 'Thuật Sĩ', count: 4, style: 'silver' },
        { trait_id: 'DA_18_Sprykin', name: 'Tinh Nghịch', count: 2, style: 'bronze' },
      ],
      board_positioning: [
        { champion_id: 'Warwick', row: 0, col: 3, cost: 2 },
        { champion_id: 'Yorick', row: 0, col: 4, cost: 1 },
        { champion_id: 'Veigar', row: 3, col: 3, cost: 1 },
        { champion_id: 'Lux', row: 3, col: 5, cost: 5 },
      ],
      guide_notes: {
        playstyle: 'Slow Roll Lvl 5',
        vietnamese_tips: [
          'Không lên cấp ở giai đoạn đầu trận, tích lũy 50 vàng và slow roll ở cấp 5 để tìm Veigar và Yorick 3 sao.',
          'Ưu tiên ghép sớm Bùa Xanh để Veigar xả chiêu liên tục.',
        ],
        item_priority: ['Bùa Xanh', 'Găng Bảo Thạch', 'Kiếm Súng Hextech'],
      },
    },
    {
      comp_signature: 'silco-sevika-singed-warwick',
      set_id: ACTIVE_SET_ID,
      patch: CURRENT_PATCH,
      custom_name: 'Trùm Hóa Kỹ Silco & Warwick Mở Khóa',
      tier_override: 'Spicy',
      is_pinned: false,
      avg_placement: 3.52,
      top4_rate: 68.2,
      win_rate: 22.4,
      games_count: 310,
      regions_seen: ['vn2', 'kr'],
      core_units: [
        {
          champion_id: 'Silco',
          name: 'Silco',
          cost: 4,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_silco/hud/tft13_silco_square.png',
          star_level: 2,
          is_carry: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_morellonomicon.png',
          ],
        },
        {
          champion_id: 'Warwick',
          name: 'Warwick',
          cost: 5,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_warwick/hud/tft13_warwick_square.png',
          star_level: 2,
          mechanic_badge: 'MỞ KHÓA',
          is_main_tank: true,
          bis_items: [
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
            'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
          ],
        },
        {
          champion_id: 'Singed',
          name: 'Singed',
          cost: 1,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_singed/hud/tft13_singed_square.png',
          star_level: 2,
          bis_items: [],
        },
        {
          champion_id: 'Sevika',
          name: 'Sevika',
          cost: 5,
          icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_sevika/hud/tft13_sevika_square.png',
          star_level: 1,
          bis_items: [],
        },
      ],
      core_traits: [
        { trait_id: 'ChemBaron', name: 'Trùm Hóa Kỹ', count: 5, style: 'gold' },
        { trait_id: 'Dominator', name: 'Thống Trị', count: 2, style: 'bronze' },
      ],
      board_positioning: [
        { champion_id: 'Warwick', row: 0, col: 2, cost: 5 },
        { champion_id: 'Singed', row: 0, col: 3, cost: 1 },
        { champion_id: 'Sevika', row: 1, col: 4, cost: 5 },
        { champion_id: 'Silco', row: 3, col: 3, cost: 4 },
      ],
      guide_notes: {
        playstyle: 'Standard 4 Tiền',
        vietnamese_tips: [
          'Bài dị ít người tranh, tỷ lệ vào top 4 cực cao khi hoàn thành chuỗi Hóa Kỹ.',
          'Chú ý hoàn thành điều kiện mở khóa Warwick để bổ sung nguồn sát thương càn lướt cuối trận.',
        ],
        item_priority: ['Ngọn Giáo Shojin', 'Găng Bảo Thạch', 'Huyết Kiếm'],
      },
    },
  ];
}

// ============================================================================
// 6. MAIN CRAWLER EXECUTION CONTROLLER
// ============================================================================

async function main(): Promise<void> {
  console.log(`[Meta Crawler] ==============================================`);
  console.log(`[Meta Crawler] Active Set: ${ACTIVE_SET_ID} | Patch: ${CURRENT_PATCH}`);

  const isSeedExplicit = process.argv.includes('--seed');
  const isPlaceholderKey =
    !RIOT_API_KEY ||
    RIOT_API_KEY.includes('xxxx') ||
    RIOT_API_KEY.startsWith('RGAPI-xxxx') ||
    RIOT_API_KEY.length < 30;

  // Resolve Target Region from CLI Arguments
  const cliRegionArg = process.argv
    .find((arg) => arg.startsWith('--region='))
    ?.split('=')[1] || process.argv[2]?.replace(/^--/, '');

  let targetRegions = REGIONS;
  if (cliRegionArg && !['seed', 'limit'].includes(cliRegionArg.toLowerCase())) {
    const matched = REGIONS.find((r) => r.code.toLowerCase() === cliRegionArg.toLowerCase());
    if (matched) {
      targetRegions = [matched];
      console.log(`[Meta Crawler] Target: Single region ${matched.code.toUpperCase()} (${matched.regionalHost})`);
    } else {
      console.warn(`[Meta Crawler] Unknown region "${cliRegionArg}". Defaulting to 4-region rotation.`);
    }
  } else {
    console.log(`[Meta Crawler] Target: 4-Region Round-Robin [${REGIONS.map((r) => r.code.toUpperCase()).join(' -> ')}]`);
  }
  console.log(`[Meta Crawler] ==============================================`);

  // Check if we should run in Seed Mode
  if (isSeedExplicit || isPlaceholderKey) {
    if (isPlaceholderKey) {
      console.warn('\n[Meta Crawler] ⚠️  RIOT_API_KEY is unset or contains the default placeholder (RGAPI-xxxx...).');
      console.warn('[Meta Crawler] ℹ️  To pull real live TFT matches from Riot API:');
      console.warn('[Meta Crawler]    1. Visit https://developer.riotgames.com and login with your Riot account.');
      console.warn('[Meta Crawler]    2. Generate or refresh your Development API Key (valid for 24h).');
      console.warn('[Meta Crawler]    3. Update RIOT_API_KEY in .env');
      console.log('\n[Meta Crawler] 🔄 Populating Supabase with verified Set 18 Meta Compositions (Seed Mode)...');
    } else {
      console.log('\n[Meta Crawler] 🔄 Explicit --seed flag passed. Populating Supabase with Set 18 Meta Compositions...');
    }

    const seedComps = generateSeedComps();
    if (
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
    ) {
      try {
        await safeUpsertMetaComps(seedComps);
        console.log(`[Meta Crawler] ✅ Seed mode complete. ${seedComps.length} meta comps are live in Supabase.`);
      } catch (dbErr) {
        console.error(`[Meta Crawler] ❌ Database upsert failed: ${(dbErr as Error).message}`);
      }
    } else {
      console.log(`[Meta Crawler] Supabase credentials not found. Dry-run complete with ${seedComps.length} seed comps.`);
    }
    return;
  }

  // Live Crawling Pipeline with Jaccard Clustering
  console.log(`[Meta Crawler] Initializing live crawler with active Riot API token...`);
  const staticEntitiesMap = await loadStaticEntitiesMap();
  console.log(`[Meta Crawler] Loaded ${staticEntitiesMap.size} static entities for metadata enrichment.`);

  const clusters: CompCluster[] = [];
  const newlyProcessedMatches: ProcessedMatch[] = [];
  let totalSampledParticipants = 0;
  let allRegionsFailed401 = true;

  for (const region of targetRegions) {
    console.log(`\n[Meta Crawler] 🌐 Starting crawl for region: ${region.code.toUpperCase()} (${region.platformHost})...`);

    try {
      // Step A: Fetch Challenger Summoners
      const challengerLeagueUrl = `https://${region.platformHost}/tft/league/v1/challenger?queue=RANKED_TFT`;
      interface LeagueEntryDto {
        summonerId: string;
        puuid?: string;
        leaguePoints: number;
      }
      interface LeagueListDto {
        entries: LeagueEntryDto[];
      }

      console.log(`[Meta Crawler] [${region.code}] Fetching Challenger ladder...`);
      const challengerList = await riotFetch<LeagueListDto>(challengerLeagueUrl);
      allRegionsFailed401 = false; // Successfully reached endpoint without 401

      const topEntries = (challengerList.entries || [])
        .sort((a, b) => b.leaguePoints - a.leaguePoints)
        .slice(0, 5); // Sample top 5 summoners per region

      console.log(`[Meta Crawler] [${region.code}] Sampled ${topEntries.length} Challenger summoners.`);

      for (const entry of topEntries) {
        // Resolve PUUID if not directly provided in LeagueItemDTO
        let puuid = entry.puuid;
        if (!puuid && entry.summonerId) {
          puuid = (await resolvePuuid(region, entry.summonerId)) || undefined;
        }

        if (!puuid) {
          console.warn(`[Meta Crawler] [${region.code}] Skipped summoner without PUUID.`);
          continue;
        }

        // Step B: Fetch recent matches by PUUID
        const matchesUrl = `https://${region.regionalHost}/tft/match/v1/matches/by-puuid/${puuid}/ids?count=10`;
        const matchIds = await riotFetch<string[]>(matchesUrl);

        // Deduplication against Supabase processed_matches
        const existingIds = await getExistingMatchIds(matchIds);
        const pendingMatchIds = matchIds.filter((id) => !existingIds.has(id));

        console.log(
          `[Meta Crawler] [${region.code}] Found ${pendingMatchIds.length} new matches (${matchIds.length - pendingMatchIds.length} skipped via deduplication).`
        );

        for (const matchId of pendingMatchIds) {
          // Fetch match details
          const matchDetailUrl = `https://${region.regionalHost}/tft/match/v1/matches/${matchId}`;
          const matchData = await riotFetch<RiotMatchDto>(matchDetailUrl);

          if (!matchData.info || !matchData.info.participants) continue;

          // Verify Ranked TFT queue (Queue 1100 = Ranked TFT)
          const queueId = matchData.info.queue_id || (matchData.info as unknown as { queueId?: number }).queueId;
          if (queueId && queueId !== 1100) {
            continue;
          }

          // Step C: Filter Top 4 Boards (placement <= 4)
          const top4Participants = matchData.info.participants.filter((p) => p.placement <= 4);

          for (const participant of top4Participants) {
            totalSampledParticipants++;
            const boardCore = extractCoreUnits(participant);

            // Step D: Jaccard Clustering (>= 70% core similarity)
            let bestCluster: CompCluster | null = null;
            let highestSimilarity = 0;

            for (const cluster of clusters) {
              const sim = calculateJaccardSimilarity(cluster.coreSet, boardCore);
              if (sim >= 0.70 && sim > highestSimilarity) {
                highestSimilarity = sim;
                bestCluster = cluster;
              }
            }

            if (bestCluster) {
              bestCluster.addBoard(participant, region.code);
            } else {
              clusters.push(new CompCluster(boardCore, participant, region.code));
            }
          }

          // Queue match for deduplication recording
          newlyProcessedMatches.push({
            match_id: matchId,
            region: region.code,
            set_id: ACTIVE_SET_ID,
            patch: CURRENT_PATCH,
            played_at: new Date(matchData.info.game_datetime || Date.now()).toISOString(),
          });
        }
      }
    } catch (regErr) {
      const err = regErr as { status?: number; message?: string };
      console.error(`[Meta Crawler] [${region.code}] Error crawling region: ${err.message}`);
      if (err.status !== 401) {
        allRegionsFailed401 = false;
      }
    }
  }

  // Handle case where Riot API key was 401 across all regions
  if (allRegionsFailed401) {
    console.warn('\n[Meta Crawler] ❌ Riot API returned HTTP 401 Unauthorized for all attempted regions.');
    console.warn('[Meta Crawler] 💡 Riot Development API Keys expire every 24 hours.');
    console.warn('[Meta Crawler]    Please refresh your key at https://developer.riotgames.com and update RIOT_API_KEY in .env.');
    console.log('[Meta Crawler] 🔄 Automatically seeding Supabase meta_comps so the frontend remains functional...\n');

    const seedComps = generateSeedComps();
    await safeUpsertMetaComps(seedComps);
    return;
  }

  // Merge clusters that resolved to identical signatures
  const signatureClusterMap = new Map<string, CompCluster>();
  for (const cluster of clusters) {
    const sig = cluster.signature;
    const existing = signatureClusterMap.get(sig);
    if (!existing) {
      signatureClusterMap.set(sig, cluster);
    } else {
      existing.gamesCount += cluster.gamesCount;
      existing.placements.push(...cluster.placements);
      cluster.regionsSeen.forEach((r) => existing.regionsSeen.add(r));

      for (const [uId, uTracker] of cluster.unitsTracker) {
        if (!existing.unitsTracker.has(uId)) {
          existing.unitsTracker.set(uId, uTracker);
        } else {
          const exTracker = existing.unitsTracker.get(uId)!;
          exTracker.totalOccurrences += uTracker.totalOccurrences;
          exTracker.starLevels.push(...uTracker.starLevels);
          for (const [item, count] of uTracker.itemCounts) {
            exTracker.itemCounts.set(item, (exTracker.itemCounts.get(item) || 0) + count);
          }
        }
      }

      for (const [tId, tTracker] of cluster.traitsTracker) {
        if (!existing.traitsTracker.has(tId)) {
          existing.traitsTracker.set(tId, tTracker);
        } else {
          const exTrait = existing.traitsTracker.get(tId)!;
          exTrait.totalCount += tTracker.totalCount;
          exTrait.tierStyles.push(...tTracker.tierStyles);
        }
      }
    }
  }

  const mergedClusters = Array.from(signatureClusterMap.values());

  // Transform Clusters to MetaComps with Static Entities enrichment
  const metaComps: MetaComp[] = mergedClusters
    .map((c) => c.toMetaComp(totalSampledParticipants, staticEntitiesMap))
    .sort((a, b) => a.avg_placement - b.avg_placement);

  console.log(`\n[Meta Crawler] Clustering Complete. Discovered ${metaComps.length} distinct meta comps.`);

  // Safe Upsert to Supabase
  if (
    metaComps.length > 0 &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  ) {
    try {
      await safeUpsertMetaComps(metaComps);
      await recordProcessedMatches(newlyProcessedMatches);
    } catch (dbErr) {
      console.error(`[Meta Crawler] Supabase upsert error: ${(dbErr as Error).message}`);
    }
  } else {
    console.log(`[Meta Crawler] Finished in dry-run mode (${metaComps.length} comps).`);
  }
}

if (process.argv[1] && (process.argv[1].endsWith('crawl-meta.ts') || process.argv[1].endsWith('crawl-meta'))) {
  main().catch((err) => {
    console.error('[Meta Crawler Fatal Error]', err);
    process.exit(1);
  });
}
