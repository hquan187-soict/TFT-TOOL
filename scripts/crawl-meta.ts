/**
 * scripts/crawl-meta.ts
 *
 * Riot Games API Challenger Crawler, Bayesian Comp Clustering & Entity Telemetry Engine.
 *
 * Core Capabilities:
 * - Dynamic TFT Set-based patch detection from `info.game_version` + `info.tft_set_number`
 *   (eliminates hardcoded LoL `14.23` strings; handles TFT Unreal client version strings cleanly).
 * - Filters out sold/troll participant boards (`units.length < 6`) and non-playable PvE units.
 * - Unbiased Jaccard clustering across all valid Ranked (`queue_id === 1100`) participant boards
 *   so `avg_placement`, `top4_rate`, and `win_rate` reflect real 1..8 Challenger outcomes.
 * - Bayesian Prior-Smoothed Tier Scoring (`K = 8`, prior `4.50`):
 *   - Requires `games_count >= 5` for `Tier S` or `Tier A`.
 *   - Low-sample outliers (`3 <= games_count < 5` with `avg_placement <= 3.5`) capped at `Spicy` (`Tier B` max).
 *   - Filters noise clusters (`games_count < 3`) unless genuinely pinned by Admin.
 *   - Full `S / A / B / C / D` (+ `Spicy`) tier assignment with graceful DB check-constraint fallback.
 * - Clean bilingual `[Top Activated Trait] [Primary Carry]` comp titles via `entity-resolver.ts`
 *   (zero raw API slugs like `Krug18`, `Nidalee18_AP`, or `Ẩn Danh`).
 * - Aggregates real Challenger `entity_telemetry` (`unit`, `item`, `trait`) + Top 3 `top_relations`
 *   with automatic snapshot persistence when remote DDL migration is pending.
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/crawl-meta.ts
 *   npx tsx --env-file=.env scripts/crawl-meta.ts --region=vn2
 *   npx tsx --env-file=.env scripts/crawl-meta.ts --seed
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  MetaComp,
  CompUnit,
  HexPosition,
  RegionCode,
  TierRating,
  TelemetryTier,
  EntityTelemetry,
  EntityTelemetryRelation,
  RiotMatchDto,
  RiotParticipantDto,
  ChampionCost,
  CompTraitInfo,
  CompGuideNotes,
  PlaystyleTag,
  ProcessedMatch,
  StaticEntity,
} from '../src/types/tft';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import { TFT18_BASELINE_COMPS } from '../src/lib/data/baseline-comps';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
  resolveUnit,
  resolveTrait,
  resolveItem,
  enrichResolvedTraits,
  generateBilingualCompTitle,
  isGarbageCompTitle,
  isNonPlayableUnit,
} from '../src/lib/adapters/entity-resolver';
import { getActiveRiotApiKey, recordRiotKeyStatus } from '../src/lib/riot/riot-key-resolver';
import { upsertSystemSyncStatus } from '../src/lib/sync/sync-status';

// ============================================================================
// 1. CONFIGURATION, CONSTANTS & CACHE PATHS
// ============================================================================

export interface RegionConfig {
  code: RegionCode;
  platformHost: string;
  regionalHost: string;
}

export const REGIONS: RegionConfig[] = [
  { code: 'vn2', platformHost: 'vn2.api.riotgames.com', regionalHost: 'sea.api.riotgames.com' },
  { code: 'kr', platformHost: 'kr.api.riotgames.com', regionalHost: 'asia.api.riotgames.com' },
  { code: 'na1', platformHost: 'na1.api.riotgames.com', regionalHost: 'americas.api.riotgames.com' },
  { code: 'euw1', platformHost: 'euw1.api.riotgames.com', regionalHost: 'europe.api.riotgames.com' },
];

export const TELEMETRY_CACHE_DIR = path.join(process.cwd(), '.cache', 'telemetry-audit');
export const MATCH_CACHE_PATH = path.join(TELEMETRY_CACHE_DIR, 'match-cache.json');
export const TELEMETRY_SNAPSHOT_PATH = path.join(
  TELEMETRY_CACHE_DIR,
  'entity_telemetry_snapshot.json'
);

export let ACTIVE_SET_ID = (process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18').trim();
export const MIN_BOARD_UNITS = 6;
export const BAYESIAN_PRIOR_K = 8;
export const BAYESIAN_PRIOR_MEAN = 4.5;
export const JACCARD_CLUSTER_THRESHOLD = 0.55;

const OUTDATED_SET13_SIGNATURES = new Set<string>([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

const OUTDATED_MOCK_UNIT_SLUGS = new Set<string>([
  'corki',
  'rumble',
  'gangplank',
  'silco',
  'sevika',
  'powder',
  'trundle',
  'singed',
]);

const TANK_ITEM_SLUGS = new Set<string>([
  'warmogsarmor',
  'gargoylestoneplate',
  'spiritvisage',
  'redemption',
  'dragonsclaw',
  'bramblevest',
  'protectorsvow',
  'frozenheart',
  'evenshroud',
  'spectralgauntlet',
  'steadfastheart',
  'nightharvester',
  'sunfirecape',
  'crownguard',
  'ionicspark',
  'adaptivehelm',
  'artifacttheindomitable',
  'theindomitable',
  'artifactmogulsmail',
  'mogulsmail',
  'artifactlightshieldcrest',
  'lightshieldcrest',
  'artifactaegisofdusk',
  'aegisofdusk',
  'artifacthullcrusher',
  'hullcrusher',
  'ornnhullbreaker',
  'ornneternalwinter',
]);

// ============================================================================
// 2. DYNAMIC SET & PATCH EXTRACTION
// ============================================================================

/**
 * Extracts integer set number from `NEXT_PUBLIC_ACTIVE_SET_ID` (e.g. `TFT18` -> `18`).
 */
export function parseSetNumber(setId: string = ACTIVE_SET_ID): number {
  const m = setId.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 18;
}

/**
 * Extracts clean Set-based TFT patch string directly from Riot Match-v1 `info.game_version`
 * and `info.tft_set_number`.
 *
 * Verified against live Riot Match-v1 payloads:
 * - Standard version strings (`Version 18.2.xxx` or `Linux Version 16.23.xxx` with `tft_set_number: 18`):
 *   derives `${setNum}.${minor}` (e.g. `18.2`).
 * - TFT Unreal Engine client strings (`"TFT Unreal Version ?.?.?.?"` where Riot masks build digits):
 *   derives `${setNum}.1` (e.g. `18.1`) rather than legacy hardcoded LoL `14.23`.
 */
export function extractTftPatch(
  info?: Partial<RiotMatchDto['info']> | null,
  fallbackSetId: string = ACTIVE_SET_ID
): string {
  const setNum =
    typeof info?.tft_set_number === 'number' && info.tft_set_number > 0
      ? info.tft_set_number
      : parseSetNumber(fallbackSetId);

  const rawVersion = (info?.game_version || '').trim();
  if (rawVersion) {
    // Look for explicit X.Y numeric version tokens
    const verMatch = rawVersion.match(/(?:version\s+|v)?(\d+)\.(\d+)/i);
    if (verMatch) {
      const major = parseInt(verMatch[1], 10);
      const minor = parseInt(verMatch[2], 10);
      if (major === setNum && minor >= 1 && minor <= 30) {
        return `${major}.${minor}`;
      }
      if (minor >= 1 && minor <= 24) {
        return `${setNum}.${minor}`;
      }
    }
  }

  // Allow explicit non-legacy env override if configured (`18.x`), never `14.23`
  const envPatch = (process.env.CURRENT_PATCH || '').trim();
  if (envPatch && envPatch !== '14.23' && envPatch.startsWith(`${setNum}.`)) {
    return envPatch;
  }

  return `${setNum}.1`;
}

/**
 * Resolves the dominant TFT patch across a batch of matches.
 */
export function detectDominantPatch(
  matches: Array<{ info?: Partial<RiotMatchDto['info']> | null }>,
  fallbackSetId: string = ACTIVE_SET_ID
): string {
  const counts = new Map<string, number>();
  for (const m of matches) {
    const p = extractTftPatch(m.info, fallbackSetId);
    counts.set(p, (counts.get(p) || 0) + 1);
  }
  let bestPatch = extractTftPatch(null, fallbackSetId);
  let bestCount = 0;
  for (const [patch, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestPatch = patch;
    }
  }
  return bestPatch;
}

// ============================================================================
// 3. RESILIENT RATE LIMITER & RIOT FETCH
// ============================================================================

export class RiotRateLimiter {
  private lastCallTime = 0;
  private minIntervalMs = 55; // ~18 req/s safely under 20 req/s burst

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
        const retryAfterSeconds = retryAfterHeader
          ? parseInt(retryAfterHeader, 10)
          : Math.pow(2, attempt);
        const waitTimeMs = (retryAfterSeconds || 2) * 1000 + Math.random() * 500;
        console.warn(
          `[RateLimiter] HTTP 429 encountered. Backing off ${Math.round(waitTimeMs)}ms (Attempt ${attempt}/4)...`
        );
        await new Promise((resolve) => setTimeout(resolve, waitTimeMs));
        return this.executeWithRetry(fn, attempt + 1);
      }
      throw err;
    }
  }
}

export const riotRateLimiter = new RiotRateLimiter();

export async function riotFetch<T>(url: string, apiKey?: string): Promise<T> {
  const token = (apiKey ?? process.env.RIOT_API_KEY ?? '').trim();
  return riotRateLimiter.schedule(async () => {
    const res = await fetch(url, {
      headers: {
        'X-Riot-Token': token,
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

const summonerPuuidCache = new Map<string, string>();

async function resolvePuuid(
  region: RegionConfig,
  summonerId: string,
  riotApiKey?: string
): Promise<string | null> {
  const cacheKey = `${region.code}:${summonerId}`;
  if (summonerPuuidCache.has(cacheKey)) {
    return summonerPuuidCache.get(cacheKey)!;
  }

  try {
    const summonerUrl = `https://${region.platformHost}/tft/summoner/v1/summoners/${summonerId}`;
    const data = await riotFetch<{ puuid: string }>(summonerUrl, riotApiKey);
    if (data?.puuid) {
      summonerPuuidCache.set(cacheKey, data.puuid);
      return data.puuid;
    }
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (status === 401 || status === 403) {
      throw err;
    }
    console.warn(
      `[Meta Crawler] [${region.code}] Failed to resolve PUUID for summoner: ${(err as Error).message}`
    );
  }
  return null;
}

export function inferRegionalHost(matchId: string, region?: string): string {
  if (region) {
    const found = REGIONS.find((r) => r.code === region.toLowerCase());
    if (found) return found.regionalHost;
  }
  const prefix = matchId.split('_')[0]?.toLowerCase() || 'vn2';
  const byPrefix = REGIONS.find((r) => r.code === prefix);
  return byPrefix ? byPrefix.regionalHost : 'sea.api.riotgames.com';
}

export function loadLocalMatchCache(): Record<string, RiotMatchDto> {
  try {
    if (fs.existsSync(MATCH_CACHE_PATH)) {
      const raw = fs.readFileSync(MATCH_CACHE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, RiotMatchDto>;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch (err) {
    console.warn(`[Telemetry Cache] Could not read ${MATCH_CACHE_PATH}: ${(err as Error).message}`);
  }
  return {};
}

export function saveLocalMatchCache(cache: Record<string, RiotMatchDto>): void {
  try {
    fs.mkdirSync(TELEMETRY_CACHE_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(MATCH_CACHE_PATH, JSON.stringify(cache, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn(`[Telemetry Cache] Could not write ${MATCH_CACHE_PATH}: ${(err as Error).message}`);
  }
}

// ============================================================================
// 4. BAYESIAN TIER SCORING & JACCARD SIMILARITY HELPERS
// ============================================================================

/**
 * Computes Jaccard Similarity between two sets: J(A, B) = |A ∩ B| / |A ∪ B|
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
 * Computes Bayesian prior-smoothed average placement:
 * smoothed_place = (games_count * avg_placement + K * 4.50) / (games_count + K), K = 8
 */
export function computeBayesianSmoothedPlace(
  gamesCount: number,
  avgPlacement: number,
  k: number = BAYESIAN_PRIOR_K
): number {
  if (gamesCount <= 0) return BAYESIAN_PRIOR_MEAN;
  return (gamesCount * avgPlacement + k * BAYESIAN_PRIOR_MEAN) / (gamesCount + k);
}

/**
 * Assigns composition TierRating (`S`, `A`, `B`, `C`, `D`, or `Spicy`) under strict sample rules:
 * - `gamesCount >= 5` required for `S` or `A`.
 * - `3 <= gamesCount < 5` with `avgPlacement <= 3.5` -> `Spicy` (`isSpicy = true`, Tier B max, NEVER S/A).
 * - Full `S / A / B / C / D` spectrum across valid clusters.
 */
export function calculateBayesianCompTier(
  avgPlacement: number,
  gamesCount: number
): { tier: TierRating; isSpicy: boolean; smoothedPlace: number } {
  const smoothedPlace = computeBayesianSmoothedPlace(gamesCount, avgPlacement, BAYESIAN_PRIOR_K);

  // Low-sample boards (3..4 games): NEVER Tier S or Tier A
  if (gamesCount < 5) {
    if (gamesCount >= 3 && avgPlacement <= 3.5) {
      return { tier: 'Spicy', isSpicy: true, smoothedPlace };
    }
    if (smoothedPlace <= 4.56) {
      return { tier: 'B', isSpicy: false, smoothedPlace };
    }
    if (smoothedPlace <= 4.78) {
      return { tier: 'C', isSpicy: false, smoothedPlace };
    }
    return { tier: 'D', isSpicy: false, smoothedPlace };
  }

  // Sufficient sample (`gamesCount >= 5`): full S / A / B / C / D assignment
  if (smoothedPlace <= 4.22) {
    return { tier: 'S', isSpicy: false, smoothedPlace };
  }
  if (smoothedPlace <= 4.38) {
    return { tier: 'A', isSpicy: false, smoothedPlace };
  }
  if (smoothedPlace <= 4.56) {
    return { tier: 'B', isSpicy: false, smoothedPlace };
  }
  if (smoothedPlace <= 4.78) {
    return { tier: 'C', isSpicy: false, smoothedPlace };
  }
  return { tier: 'D', isSpicy: false, smoothedPlace };
}

/**
 * Backward-compatible wrapper preserving exported function name.
 */
export function calculateTierRating(
  avgPlacement: number,
  gamesCount: number,
  _totalGames?: number
): TierRating {
  return calculateBayesianCompTier(avgPlacement, gamesCount).tier;
}

/**
 * Assigns Bayesian `S`..`D` tier for `entity_telemetry` (`unit`, `item`, `trait`).
 * Requires `gamesCount >= 5` for `Tier S` or `Tier A`.
 */
export function calculateEntityTelemetryTier(
  avgPlacement: number,
  gamesCount: number
): TelemetryTier {
  const smoothed = computeBayesianSmoothedPlace(gamesCount, avgPlacement, BAYESIAN_PRIOR_K);
  if (gamesCount >= 5) {
    if (smoothed <= 4.22) return 'S';
    if (smoothed <= 4.40) return 'A';
  }
  if (smoothed <= 4.56) return 'B';
  if (smoothed <= 4.74) return 'C';
  return 'D';
}

/**
 * Normalizes raw Riot Match-v1 unit IDs to canonical Set IDs via `entity-resolver`.
 */
export function normalizeChampionId(
  characterId: string,
  resolverIndex?: EntityResolverIndex
): string {
  const resolved = resolveUnit(characterId, { index: resolverIndex });
  if (resolved) return resolved.id;
  return characterId
    .replace(/^TFT\d+_/, '')
    .replace(/^TFT_/, '')
    .replace(/^DA_\d+_/, '')
    .replace(/^DA_/, '');
}

/**
 * Resolves an item identifier to a verified CDragon PNG icon URL.
 */
export function normalizeItemIcon(
  itemName: string,
  resolverIndex?: EntityResolverIndex
): string {
  const resolved = resolveItem(itemName, { index: resolverIndex });
  if (resolved?.iconUrl) return resolved.iconUrl;
  return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png';
}

function isBaseComponentItem(rawItemId: string, resolverIndex?: EntityResolverIndex): boolean {
  if (!rawItemId) return true;
  const lower = rawItemId.toLowerCase();
  if (lower.includes('_component_')) return true;
  const resolved = resolveItem(rawItemId, { index: resolverIndex });
  return resolved?.category === 'component';
}

function isTankItem(rawItemId: string, resolverIndex?: EntityResolverIndex): boolean {
  const lower = rawItemId
    .toLowerCase()
    .replace(/^da_\d+_item_|^da_item_|^tft\d+_item_|^tft_item_|^da_|^tft_/, '')
    .replace(/_?radiant$/, '')
    .replace(/[^a-z0-9]/g, '');
  if (TANK_ITEM_SLUGS.has(lower)) return true;
  const resolved = resolveItem(rawItemId, { index: resolverIndex });
  if (!resolved) return false;
  const resolvedSlug = resolved.id
    .toLowerCase()
    .replace(/^da_\d+_item_|^da_item_|^tft\d+_item_|^tft_item_|^da_|^tft_/, '')
    .replace(/_?radiant$/, '')
    .replace(/[^a-z0-9]/g, '');
  return TANK_ITEM_SLUGS.has(resolvedSlug);
}

/**
 * Checks whether a participant board is valid for competitive telemetry:
 * - At least `MIN_BOARD_UNITS` (6) playable units (eliminates sold-board troll rows like 1-unit Ahri).
 */
export function filterPlayableBoardUnits(
  participant: RiotParticipantDto,
  resolverIndex?: EntityResolverIndex
): RiotParticipantDto['units'] {
  if (!Array.isArray(participant.units)) return [];
  return participant.units.filter((u) => {
    if (!u || !u.character_id) return false;
    if (isNonPlayableUnit(u.character_id)) return false;
    if (resolverIndex) {
      return resolveUnit(u.character_id, { index: resolverIndex }) !== null;
    }
    return true;
  });
}

export function isValidParticipantBoard(
  participant: RiotParticipantDto,
  resolverIndex?: EntityResolverIndex
): boolean {
  const playableUnits = filterPlayableBoardUnits(participant, resolverIndex);
  return playableUnits.length >= MIN_BOARD_UNITS;
}

/**
 * Extracts top 5 core units (weighted by completed items, star level, and cost) for Jaccard clustering.
 */
export function extractCoreUnits(
  participant: RiotParticipantDto,
  resolverIndex?: EntityResolverIndex
): Set<string> {
  const playable = filterPlayableBoardUnits(participant, resolverIndex);
  const scoredByUnit = new Map<string, number>();

  for (const u of playable) {
    const canonicalId = normalizeChampionId(u.character_id, resolverIndex);
    const completedItems = (u.itemNames || []).filter(
      (it) => !isBaseComponentItem(it, resolverIndex)
    ).length;
    const score = completedItems * 4.0 + (u.tier || 1) * 2.5 + (u.rarity || 0) * 1.2;
    const prev = scoredByUnit.get(canonicalId) || 0;
    if (score > prev) {
      scoredByUnit.set(canonicalId, score);
    }
  }

  return new Set(
    Array.from(scoredByUnit.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id)
  );
}

function extractFullBoardUnitSet(
  participant: RiotParticipantDto,
  resolverIndex?: EntityResolverIndex
): Set<string> {
  const playable = filterPlayableBoardUnits(participant, resolverIndex);
  return new Set(playable.map((u) => normalizeChampionId(u.character_id, resolverIndex)));
}

function mapRiotTraitStyle(styleNum: number): CompTraitInfo['style'] {
  if (styleNum >= 4) return 'prismatic';
  if (styleNum === 3) return 'gold';
  if (styleNum === 2) return 'silver';
  return 'bronze';
}

// ============================================================================
// 5. COMP CLUSTER ACCUMULATOR
// ============================================================================

interface UnitStatTracker {
  championId: string;
  cost: ChampionCost;
  totalOccurrences: number;
  starLevels: number[];
  completedItemCounts: Map<string, number>;
  top4CompletedItemCounts: Map<string, number>;
  fallbackComponentCounts: Map<string, number>;
  carryItemScore: number;
  tankItemScore: number;
}

interface TraitStatTracker {
  traitId: string;
  occurrences: number;
  totalUnitsSum: number;
  styles: number[];
}

export class CompCluster {
  coreSet: Set<string>;
  signature: string;
  gamesCount: number;
  placements: number[];
  regionsSeen: Set<RegionCode>;
  unitsTracker: Map<string, UnitStatTracker>;
  traitsTracker: Map<string, TraitStatTracker>;

  constructor(
    initialCoreSet: Set<string>,
    initialParticipant: RiotParticipantDto,
    region: RegionCode,
    resolverIndex?: EntityResolverIndex
  ) {
    this.coreSet = new Set(initialCoreSet);
    this.gamesCount = 0;
    this.placements = [];
    this.regionsSeen = new Set<RegionCode>([region]);
    this.unitsTracker = new Map();
    this.traitsTracker = new Map();
    this.signature = '';

    this.addBoard(initialParticipant, region, resolverIndex);
  }

  getTopUnitSet(limit: number = 8): Set<string> {
    return new Set(
      Array.from(this.unitsTracker.entries())
        .sort((a, b) => b[1].totalOccurrences - a[1].totalOccurrences)
        .slice(0, limit)
        .map(([id]) => id)
    );
  }

  addBoard(
    p: RiotParticipantDto,
    region: RegionCode,
    resolverIndex?: EntityResolverIndex
  ): void {
    const playableUnits = filterPlayableBoardUnits(p, resolverIndex);
    if (playableUnits.length < MIN_BOARD_UNITS) return;

    this.gamesCount++;
    this.placements.push(p.placement);
    this.regionsSeen.add(region);

    const isTop4 = p.placement <= 4;
    const seenOnBoard = new Set<string>();

    for (const u of playableUnits) {
      const resolved = resolveUnit(u.character_id, { index: resolverIndex });
      const canonicalId = resolved?.id || normalizeChampionId(u.character_id, resolverIndex);
      const cost =
        resolved?.cost || (Math.min(Math.max((u.rarity || 0) + 1, 1), 5) as ChampionCost);

      if (!this.unitsTracker.has(canonicalId)) {
        this.unitsTracker.set(canonicalId, {
          championId: canonicalId,
          cost,
          totalOccurrences: 0,
          starLevels: [],
          completedItemCounts: new Map(),
          top4CompletedItemCounts: new Map(),
          fallbackComponentCounts: new Map(),
          carryItemScore: 0,
          tankItemScore: 0,
        });
      }

      const tracker = this.unitsTracker.get(canonicalId)!;
      // Count board presence once per game even if duplicate copies are fielded
      if (!seenOnBoard.has(canonicalId)) {
        seenOnBoard.add(canonicalId);
        tracker.totalOccurrences++;
        tracker.starLevels.push(u.tier || 1);
      }

      const itemList = u.itemNames || [];
      let boardCarryItems = 0;
      let boardTankItems = 0;

      for (const rawItem of itemList) {
        const resolvedItem = resolveItem(rawItem, { index: resolverIndex });
        const itemKey = resolvedItem?.id || rawItem;
        if (isBaseComponentItem(rawItem, resolverIndex)) {
          tracker.fallbackComponentCounts.set(
            itemKey,
            (tracker.fallbackComponentCounts.get(itemKey) || 0) + 1
          );
          continue;
        }

        tracker.completedItemCounts.set(
          itemKey,
          (tracker.completedItemCounts.get(itemKey) || 0) + 1
        );
        if (isTop4) {
          tracker.top4CompletedItemCounts.set(
            itemKey,
            (tracker.top4CompletedItemCounts.get(itemKey) || 0) + 1
          );
        }

        if (isTankItem(rawItem, resolverIndex)) {
          boardTankItems++;
        } else {
          boardCarryItems++;
        }
      }

      const top4Weight = isTop4 ? 1.6 : 1.0;
      if (boardCarryItems + boardTankItems >= 2) {
        tracker.carryItemScore += (boardCarryItems * 2.5 + boardTankItems * 0.5) * top4Weight;
        tracker.tankItemScore += (boardTankItems * 2.5 + boardCarryItems * 0.4) * top4Weight;
      } else if (boardCarryItems + boardTankItems === 1) {
        tracker.carryItemScore += boardCarryItems * 0.8 * top4Weight;
        tracker.tankItemScore += boardTankItems * 0.8 * top4Weight;
      }
    }

    // Track active traits (`style > 0 && num_units > 0`)
    for (const t of p.traits || []) {
      if (t.num_units > 0 && t.style > 0) {
        const resolvedTr = resolveTrait(t.name, { index: resolverIndex });
        if (!resolvedTr) continue;
        const canonicalTraitId = resolvedTr.id;

        if (!this.traitsTracker.has(canonicalTraitId)) {
          this.traitsTracker.set(canonicalTraitId, {
            traitId: canonicalTraitId,
            occurrences: 0,
            totalUnitsSum: 0,
            styles: [],
          });
        }
        const trTracker = this.traitsTracker.get(canonicalTraitId)!;
        trTracker.occurrences++;
        trTracker.totalUnitsSum += t.num_units;
        trTracker.styles.push(t.style);
      }
    }

    this.recomputeCentroidAndSignature(resolverIndex);
  }

  mergeFrom(other: CompCluster, resolverIndex?: EntityResolverIndex): void {
    this.gamesCount += other.gamesCount;
    this.placements.push(...other.placements);
    other.regionsSeen.forEach((r) => this.regionsSeen.add(r));

    for (const [uId, uTracker] of other.unitsTracker) {
      if (!this.unitsTracker.has(uId)) {
        this.unitsTracker.set(uId, uTracker);
      } else {
        const ex = this.unitsTracker.get(uId)!;
        ex.totalOccurrences += uTracker.totalOccurrences;
        ex.starLevels.push(...uTracker.starLevels);
        ex.carryItemScore += uTracker.carryItemScore;
        ex.tankItemScore += uTracker.tankItemScore;
        for (const [k, v] of uTracker.completedItemCounts) {
          ex.completedItemCounts.set(k, (ex.completedItemCounts.get(k) || 0) + v);
        }
        for (const [k, v] of uTracker.top4CompletedItemCounts) {
          ex.top4CompletedItemCounts.set(k, (ex.top4CompletedItemCounts.get(k) || 0) + v);
        }
        for (const [k, v] of uTracker.fallbackComponentCounts) {
          ex.fallbackComponentCounts.set(k, (ex.fallbackComponentCounts.get(k) || 0) + v);
        }
      }
    }

    for (const [tId, tTracker] of other.traitsTracker) {
      if (!this.traitsTracker.has(tId)) {
        this.traitsTracker.set(tId, tTracker);
      } else {
        const ex = this.traitsTracker.get(tId)!;
        ex.occurrences += tTracker.occurrences;
        ex.totalUnitsSum += tTracker.totalUnitsSum;
        ex.styles.push(...tTracker.styles);
      }
    }

    this.recomputeCentroidAndSignature(resolverIndex);
  }

  private recomputeCentroidAndSignature(resolverIndex?: EntityResolverIndex): void {
    this.coreSet = this.getTopUnitSet(5);

    const coreCandidates = Array.from(this.unitsTracker.values())
      .filter((u) => u.totalOccurrences >= Math.max(1, Math.ceil(this.gamesCount * 0.45)))
      .sort((a, b) => {
        const scoreA = a.totalOccurrences * 2 + a.carryItemScore * 0.4 + a.cost * 0.5;
        const scoreB = b.totalOccurrences * 2 + b.carryItemScore * 0.4 + b.cost * 0.5;
        return scoreB - scoreA;
      })
      .slice(0, 4)
      .map((u) => {
        const resolved = resolveUnit(u.championId, { index: resolverIndex });
        const cleanSlug = (resolved?.nameEn || u.championId)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        return cleanSlug;
      })
      .filter(Boolean)
      .sort();

    this.signature = coreCandidates.join('-') || 'tft-comp';
  }

  toMetaComp(patch: string, resolverIndex: EntityResolverIndex): MetaComp {
    const n = Math.max(this.placements.length, 1);
    const avgPlacement = this.placements.reduce((a, b) => a + b, 0) / n;
    const top4Rate = (this.placements.filter((p) => p <= 4).length / n) * 100;
    const winRate = (this.placements.filter((p) => p === 1).length / n) * 100;

    // Select top 8 core champions with meaningful board presence
    const minPresence = this.gamesCount >= 4 ? Math.max(2, Math.floor(this.gamesCount * 0.3)) : 1;
    let topTrackers = Array.from(this.unitsTracker.values())
      .filter((u) => u.totalOccurrences >= minPresence)
      .sort((a, b) => b.totalOccurrences - a.totalOccurrences)
      .slice(0, 8);

    if (topTrackers.length < MIN_BOARD_UNITS) {
      topTrackers = Array.from(this.unitsTracker.values())
        .sort((a, b) => b.totalOccurrences - a.totalOccurrences)
        .slice(0, 8);
    }

    // Identify Primary Carry and Main Tank based on itemization & presence
    let primaryCarryId = topTrackers[0]?.championId || '';
    let bestCarryMetric = -1;
    for (const u of topTrackers) {
      const presenceRatio = u.totalOccurrences / n;
      const resolved = resolveUnit(u.championId, { index: resolverIndex });
      const range = resolved?.entity.stats?.range ?? (u.cost >= 4 ? 3 : 1);
      const metric =
        u.carryItemScore * Math.min(presenceRatio + 0.25, 1.0) +
        (range >= 3 ? 1.5 : 0) +
        u.cost * 0.6;
      if (metric > bestCarryMetric) {
        bestCarryMetric = metric;
        primaryCarryId = u.championId;
      }
    }

    let mainTankId = '';
    let bestTankMetric = -1;
    for (const u of topTrackers) {
      if (u.championId === primaryCarryId) continue;
      const presenceRatio = u.totalOccurrences / n;
      const resolved = resolveUnit(u.championId, { index: resolverIndex });
      const range = resolved?.entity.stats?.range ?? 1;
      const metric =
        u.tankItemScore * Math.min(presenceRatio + 0.2, 1.0) +
        (range <= 1 ? 2.0 : 0) +
        u.cost * 0.4;
      if (metric > bestTankMetric) {
        bestTankMetric = metric;
        mainTankId = u.championId;
      }
    }

    // Order core_units: Primary Carry -> Main Tank -> remaining sorted by presence & cost
    const orderedTrackers = [...topTrackers].sort((a, b) => {
      if (a.championId === primaryCarryId) return -1;
      if (b.championId === primaryCarryId) return 1;
      if (a.championId === mainTankId) return -1;
      if (b.championId === mainTankId) return 1;
      if (b.totalOccurrences !== a.totalOccurrences) {
        return b.totalOccurrences - a.totalOccurrences;
      }
      return b.cost - a.cost;
    });

    const coreUnits: CompUnit[] = orderedTrackers.map((u) => {
      const resolved = resolveUnit(u.championId, { index: resolverIndex, lang: 'vi' });
      const championId = resolved?.id || u.championId;
      const championName = resolved?.nameVi || u.championId;
      const championCost = resolved?.cost || u.cost;
      const championIcon =
        resolved?.iconUrl ||
        'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png';

      const isCarry = u.championId === primaryCarryId;
      const isMainTank = u.championId === mainTankId;

      // Compute BiS items: prioritize Top 4 completed items, fallback to all completed items
      const itemSource =
        u.top4CompletedItemCounts.size >= 2
          ? u.top4CompletedItemCounts
          : u.completedItemCounts;

      const sortedItemIds = Array.from(itemSource.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, isCarry || isMainTank ? 3 : 2)
        .filter(([, count]) => isCarry || isMainTank || count >= Math.ceil(u.totalOccurrences * 0.35))
        .map(([itemKey]) => normalizeItemIcon(itemKey, resolverIndex));

      const avgStar = Math.round(
        u.starLevels.reduce((acc, s) => acc + s, 0) / Math.max(u.starLevels.length, 1)
      );
      const starLevel = Math.min(Math.max(avgStar, 1), 3) as 1 | 2 | 3;

      return {
        champion_id: championId,
        name: championName,
        cost: championCost,
        icon_url: championIcon,
        star_level: starLevel,
        is_carry: isCarry,
        is_main_tank: isMainTank,
        bis_items: sortedItemIds,
      };
    });

    // Build active traits present in >= 35% of boards in cluster
    const rawTraits: CompTraitInfo[] = Array.from(this.traitsTracker.values())
      .filter((t) => t.occurrences >= Math.max(1, Math.ceil(this.gamesCount * 0.35)))
      .map((t) => {
        const avgUnits = Math.max(1, Math.round(t.totalUnitsSum / Math.max(t.occurrences, 1)));
        const avgStyleNum = Math.round(
          t.styles.reduce((acc, s) => acc + s, 0) / Math.max(t.styles.length, 1)
        );
        return {
          trait_id: t.traitId,
          name: t.traitId,
          count: avgUnits,
          style: mapRiotTraitStyle(avgStyleNum),
        };
      });

    const allEnrichedTraits = enrichResolvedTraits(rawTraits, {
      index: resolverIndex,
      lang: 'vi',
    });

    const primaryResolvedUnit = primaryCarryId
      ? resolveUnit(primaryCarryId, { index: resolverIndex })
      : null;

    // Sort multi-unit team traits ahead of 1-unit personal UniqueTraits so 5-cost boards
    // never push real team synergies out of `core_traits` or steal another unit's UniqueTrait for titles
    const teamTraits = allEnrichedTraits.filter((tr) => {
      const res = resolveTrait(tr.trait_id, { index: resolverIndex });
      return !res?.isUnique && tr.count >= 2;
    });

    const carryOwnUniqueTraits = allEnrichedTraits.filter((tr) => {
      const res = resolveTrait(tr.trait_id, { index: resolverIndex });
      if (!res?.isUnique) return false;
      return primaryResolvedUnit?.traitsVi.includes(res.nameVi) ?? false;
    });

    const otherUniqueTraits = allEnrichedTraits.filter((tr) => {
      const res = resolveTrait(tr.trait_id, { index: resolverIndex });
      if (!res?.isUnique) return false;
      return !(primaryResolvedUnit?.traitsVi.includes(res.nameVi) ?? false);
    });

    const coreTraits = [...teamTraits, ...carryOwnUniqueTraits, ...otherUniqueTraits].slice(0, 5);
    const titleTraits = teamTraits.length > 0 ? teamTraits : [...carryOwnUniqueTraits];

    // Tactical 28-hex board positioning using CDragon attack range
    const frontlineUnits: CompUnit[] = [];
    const backlineUnits: CompUnit[] = [];
    for (const cu of coreUnits) {
      const resolved = resolveUnit(cu.champion_id, { index: resolverIndex });
      const range = resolved?.entity.stats?.range ?? (cu.is_carry && cu.cost >= 4 ? 4 : 1);
      if (range <= 2 && !cu.is_carry) {
        frontlineUnits.push(cu);
      } else if (range <= 1) {
        frontlineUnits.push(cu);
      } else {
        backlineUnits.push(cu);
      }
    }

    const frontCols: Array<0 | 1 | 2 | 3 | 4 | 5 | 6> = [3, 2, 4, 1, 5, 0, 6];
    const backCols: Array<0 | 1 | 2 | 3 | 4 | 5 | 6> = [0, 6, 1, 5, 2, 4, 3];
    const boardPositioning: HexPosition[] = [];

    frontlineUnits.forEach((u, idx) => {
      boardPositioning.push({
        champion_id: u.champion_id,
        row: (idx < 7 ? 0 : 1) as 0 | 1 | 2 | 3,
        col: frontCols[idx % 7],
        cost: u.cost,
        icon_url: u.icon_url,
        items: u.bis_items.length > 0 ? u.bis_items : undefined,
      });
    });

    backlineUnits.forEach((u, idx) => {
      boardPositioning.push({
        champion_id: u.champion_id,
        row: (idx < 7 ? 3 : 2) as 0 | 1 | 2 | 3,
        col: backCols[idx % 7],
        cost: u.cost,
        icon_url: u.icon_url,
        items: u.bis_items.length > 0 ? u.bis_items : undefined,
      });
    });

    const { tier, isSpicy } = calculateBayesianCompTier(avgPlacement, this.gamesCount);
    const bilingualTitle = generateBilingualCompTitle(titleTraits, coreUnits, resolverIndex);

    const primaryUnit = coreUnits[0];
    const secondaryUnit = coreUnits[1];
    const count5Cost = coreUnits.filter((u) => u.cost >= 5).length;

    let playstyle: PlaystyleTag = 'Fast 8';
    if (primaryUnit?.star_level === 3 && primaryUnit.cost === 1) {
      playstyle = 'Slow Roll Lvl 5';
    } else if (primaryUnit?.star_level === 3 && primaryUnit.cost === 2) {
      playstyle = 'Slow Roll Lvl 6';
    } else if (primaryUnit?.star_level === 3 && primaryUnit.cost === 3) {
      playstyle = 'Slow Roll Lvl 7';
    } else if (count5Cost >= 3 || (primaryUnit?.cost === 5 && count5Cost >= 2)) {
      playstyle = 'Lên 9 Exodia';
    } else if (primaryUnit?.cost === 4) {
      playstyle = 'Fast 8';
    }

    const topTraitVi = coreTraits.find((t) => t.count >= 2)?.name || coreTraits[0]?.name || '';
    const guideNotes: CompGuideNotes = {
      playstyle,
      custom_name_en: bilingualTitle.en,
      is_spicy: isSpicy,
      vietnamese_tips: [
        `Khung đội hình xoay quanh chủ lực ${primaryUnit?.name || ''}${
          secondaryUnit ? ` kết hợp dàn chắn ${secondaryUnit.name}` : ''
        }${topTraitVi ? ` kích mốc ${topTraitVi}` : ''}.`,
        playstyle.startsWith('Slow Roll')
          ? `Tích lợi tức 50 vàng và slow roll đúng cấp độ để nâng ${primaryUnit?.name || 'chủ lực'} lên 3 sao trước khi đẩy cấp.`
          : 'Giữ máu ổn định giai đoạn đầu trận, hướng tới cấp 8 ở vòng 4-2 để hoàn thiện khung chủ lực.',
        'Ưu tiên ghép sớm trang bị chuẩn cho chủ lực chính và trang bị chống chịu tuyến đầu.',
      ],
    };

    return {
      comp_signature: this.signature,
      set_id: ACTIVE_SET_ID,
      patch,
      custom_name: bilingualTitle.vi,
      tier_override: tier,
      is_pinned: false, // Strictly reserved for manual Admin pins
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

/**
 * Disambiguates duplicate auto-generated titles (e.g. two distinct `Hoa Linh Ahri` comps)
 * by appending `& [Main Tank / Secondary Carry]` resolved via `entity-resolver`.
 */
export function disambiguateCompTitles(
  comps: MetaComp[],
  resolverIndex: EntityResolverIndex
): MetaComp[] {
  const titleCounts = new Map<string, number>();
  for (const c of comps) {
    const key = (c.custom_name || '').trim().toLowerCase();
    titleCounts.set(key, (titleCounts.get(key) || 0) + 1);
  }

  const usedFinalTitles = new Set<string>();

  return comps.map((comp) => {
    const baseVi = (comp.custom_name || '').trim();
    const baseEn = (comp.guide_notes?.custom_name_en || baseVi).trim();
    const count = titleCounts.get(baseVi.toLowerCase()) || 0;

    if (count <= 1 && !usedFinalTitles.has(baseVi.toLowerCase())) {
      usedFinalTitles.add(baseVi.toLowerCase());
      return comp;
    }

    // Find secondary unit not already named in baseVi
    const secondary = comp.core_units.find((u, idx) => {
      if (idx === 0) return false;
      const res = resolveUnit(u.champion_id, { index: resolverIndex });
      const nameVi = res?.nameVi || u.name;
      return nameVi && !baseVi.toLowerCase().includes(nameVi.toLowerCase());
    });

    if (secondary) {
      const resSec = resolveUnit(secondary.champion_id, { index: resolverIndex });
      const secVi = resSec?.nameVi || secondary.name;
      const secEn = resSec?.nameEn || secVi;
      const candidateVi = `${baseVi} & ${secVi}`;
      const candidateEn = `${baseEn} & ${secEn}`;
      if (!usedFinalTitles.has(candidateVi.toLowerCase())) {
        usedFinalTitles.add(candidateVi.toLowerCase());
        return {
          ...comp,
          custom_name: candidateVi,
          guide_notes: {
            ...comp.guide_notes,
            custom_name_en: candidateEn,
          },
        };
      }
    }

    usedFinalTitles.add(baseVi.toLowerCase());
    return comp;
  });
}

// ============================================================================
// 6. FULL CLUSTERING & CHALLENGER ENTITY TELEMETRY AGGREGATION
// ============================================================================

export interface MatchWithRegion {
  matchId: string;
  region: RegionCode;
  match: RiotMatchDto;
}

export interface TelemetryAggregationResult {
  patch: string;
  totalMatches: number;
  totalParticipants: number;
  validBoardsCount: number;
  filteredShortBoardsCount: number;
  noiseClustersDroppedCount: number;
  metaComps: MetaComp[];
  entityTelemetry: EntityTelemetry[];
}

interface EntityAcc {
  games: number;
  placeSum: number;
  top4: number;
  wins: number;
}

interface PairAcc {
  allGames: number;
  allPlaceSum: number;
  top4Games: number;
  top4PlaceSum: number;
  wins: number;
}

function addEntityAcc(map: Map<string, EntityAcc>, id: string, placement: number): void {
  let acc = map.get(id);
  if (!acc) {
    acc = { games: 0, placeSum: 0, top4: 0, wins: 0 };
    map.set(id, acc);
  }
  acc.games++;
  acc.placeSum += placement;
  if (placement <= 4) acc.top4++;
  if (placement === 1) acc.wins++;
}

function addPairAcc(
  outer: Map<string, Map<string, PairAcc>>,
  sourceId: string,
  targetId: string,
  placement: number
): void {
  let inner = outer.get(sourceId);
  if (!inner) {
    inner = new Map();
    outer.set(sourceId, inner);
  }
  let pair = inner.get(targetId);
  if (!pair) {
    pair = { allGames: 0, allPlaceSum: 0, top4Games: 0, top4PlaceSum: 0, wins: 0 };
    inner.set(targetId, pair);
  }
  pair.allGames++;
  pair.allPlaceSum += placement;
  if (placement <= 4) {
    pair.top4Games++;
    pair.top4PlaceSum += placement;
  }
  if (placement === 1) {
    pair.wins++;
  }
}

/**
 * Ranks top 3 statistically best-performing related entities in Top 4 Challenger games
 * using Bayesian placement smoothing + Top 4 log-frequency confidence.
 */
function buildTopRelations(
  pairMap: Map<string, PairAcc> | undefined,
  targetKind: 'unit' | 'item',
  resolverIndex: EntityResolverIndex,
  preferredUnitTraitVi?: string
): EntityTelemetryRelation[] {
  if (!pairMap || pairMap.size === 0) return [];

  let entries = Array.from(pairMap.entries()).filter(([, stats]) => stats.top4Games >= 1);
  if (entries.length === 0) return [];

  // For Traits -> Champions: prefer native trait carriers when >= 3 have Top 4 Challenger games
  if (targetKind === 'unit' && preferredUnitTraitVi) {
    const nativeEntries = entries.filter(([unitId]) => {
      const resolved = resolveUnit(unitId, { index: resolverIndex });
      return resolved?.traitsVi.includes(preferredUnitTraitVi) ?? false;
    });
    if (nativeEntries.length >= 3) {
      entries = nativeEntries;
    }
  }

  const minSample2 = entries.filter(([, stats]) => stats.top4Games >= 2);
  const candidatePool = minSample2.length >= 3 ? minSample2 : entries;

  const scored = candidatePool
    .map(([targetId, stats]): { rankScore: number; relation: EntityTelemetryRelation } | null => {
      const avgAll = stats.allPlaceSum / stats.allGames;
      const smoothed = (stats.allGames * avgAll + 6 * 4.5) / (stats.allGames + 6);
      const confidenceBonus = Math.min(Math.log2(stats.top4Games + 1) * 0.14, 0.5);
      const rankScore = smoothed - confidenceBonus;

      if (targetKind === 'item') {
        const resItem = resolveItem(targetId, { index: resolverIndex });
        if (!resItem) return null;
        return {
          rankScore,
          relation: {
            id: resItem.id,
            name: resItem.nameVi,
            name_en: resItem.nameEn,
            icon_url: resItem.iconUrl,
            games_count: stats.allGames,
            avg_placement: Number(avgAll.toFixed(2)),
            top4_rate: Number(((stats.top4Games / stats.allGames) * 100).toFixed(2)),
            win_rate: Number(((stats.wins / stats.allGames) * 100).toFixed(2)),
          },
        };
      }

      const resUnit = resolveUnit(targetId, { index: resolverIndex });
      if (!resUnit) return null;
      return {
        rankScore,
        relation: {
          id: resUnit.id,
          name: resUnit.nameVi,
          name_en: resUnit.nameEn,
          icon_url: resUnit.iconUrl,
          games_count: stats.allGames,
          avg_placement: Number(avgAll.toFixed(2)),
          top4_rate: Number(((stats.top4Games / stats.allGames) * 100).toFixed(2)),
          win_rate: Number(((stats.wins / stats.allGames) * 100).toFixed(2)),
        },
      };
    })
    .filter((x): x is { rankScore: number; relation: EntityTelemetryRelation } => x !== null)
    .sort((a, b) => a.rankScore - b.rankScore);

  // Deduplicate by resolved canonical ID
  const uniqueRelations: EntityTelemetryRelation[] = [];
  const seenIds = new Set<string>();
  for (const item of scored) {
    if (seenIds.has(item.relation.id)) continue;
    seenIds.add(item.relation.id);
    uniqueRelations.push(item.relation);
    if (uniqueRelations.length >= 3) break;
  }

  return uniqueRelations;
}

/**
 * Pure, deterministic Challenger clustering + `entity_telemetry` aggregation engine
 * shared by both `scripts/crawl-meta.ts` and `scripts/recompute-telemetry.ts`.
 */
export function aggregateMatchesTelemetry(
  matches: MatchWithRegion[],
  staticEntities: StaticEntity[],
  pinnedSignatures: Set<string> = new Set()
): TelemetryAggregationResult {
  const resolverIndex = createEntityResolverIndex(staticEntities, ACTIVE_SET_ID);
  const expectedSetNum = parseSetNumber(ACTIVE_SET_ID);

  // Filter strictly to Ranked TFT (queue 1100) and active set matches
  const activeRankedMatches = matches
    .filter(({ match }) => {
      if (!match?.info?.participants) return false;
      const qId = match.info.queue_id ?? match.info.queueId;
      if (qId && qId !== 1100) return false;
      if (match.info.tft_set_number && match.info.tft_set_number !== expectedSetNum) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.matchId.localeCompare(b.matchId));

  const patch = detectDominantPatch(
    activeRankedMatches.map((m) => m.match),
    ACTIVE_SET_ID
  );

  const clusters: CompCluster[] = [];
  const unitAcc = new Map<string, EntityAcc>();
  const itemAcc = new Map<string, EntityAcc>();
  const traitAcc = new Map<string, EntityAcc>();

  const unitToItems = new Map<string, Map<string, PairAcc>>();
  const itemToUnits = new Map<string, Map<string, PairAcc>>();
  const traitToUnits = new Map<string, Map<string, PairAcc>>();

  let totalParticipants = 0;
  let validBoardsCount = 0;
  let filteredShortBoardsCount = 0;

  for (const { region, match } of activeRankedMatches) {
    const participants = [...(match.info.participants || [])].sort((a, b) =>
      (a.puuid || '').localeCompare(b.puuid || '')
    );

    for (const participant of participants) {
      totalParticipants++;
      const playableUnits = filterPlayableBoardUnits(participant, resolverIndex);
      if (playableUnits.length < MIN_BOARD_UNITS) {
        filteredShortBoardsCount++;
        continue;
      }

      validBoardsCount++;
      const placement = participant.placement;

      // --- A. Unbiased Comp Clustering (placements 1..8, units >= 6) ---
      const boardCore = extractCoreUnits(participant, resolverIndex);
      const boardFull = extractFullBoardUnitSet(participant, resolverIndex);

      let bestCluster: CompCluster | null = null;
      let highestSim = 0;

      for (const cluster of clusters) {
        const simCore = calculateJaccardSimilarity(cluster.coreSet, boardCore);
        const simFull = calculateJaccardSimilarity(cluster.getTopUnitSet(8), boardFull);
        const sim = Math.max(simCore, simFull);
        if (sim >= JACCARD_CLUSTER_THRESHOLD && sim > highestSim) {
          highestSim = sim;
          bestCluster = cluster;
        }
      }

      if (bestCluster) {
        bestCluster.addBoard(participant, region, resolverIndex);
      } else {
        clusters.push(new CompCluster(boardCore, participant, region, resolverIndex));
      }

      // --- B. Entity Telemetry Accumulation (Units, Items, Active Traits) ---
      const boardUnitIds = new Set<string>();
      const boardItemIds = new Set<string>();
      const boardUnitItemPairs = new Set<string>();

      for (const u of playableUnits) {
        const resolvedU = resolveUnit(u.character_id, { index: resolverIndex });
        if (!resolvedU) continue;
        boardUnitIds.add(resolvedU.id);

        for (const rawItem of u.itemNames || []) {
          const resolvedIt = resolveItem(rawItem, { index: resolverIndex });
          if (!resolvedIt) continue;
          boardItemIds.add(resolvedIt.id);

          // Exclude base components from Champion <-> Item BiS `top_relations`
          if (resolvedIt.category !== 'component' && !isBaseComponentItem(rawItem, resolverIndex)) {
            const pairKey = `${resolvedU.id}::${resolvedIt.id}`;
            if (!boardUnitItemPairs.has(pairKey)) {
              boardUnitItemPairs.add(pairKey);
              addPairAcc(unitToItems, resolvedU.id, resolvedIt.id, placement);
              addPairAcc(itemToUnits, resolvedIt.id, resolvedU.id, placement);
            }
          }
        }
      }

      for (const uid of boardUnitIds) {
        addEntityAcc(unitAcc, uid, placement);
      }
      for (const iid of boardItemIds) {
        addEntityAcc(itemAcc, iid, placement);
      }

      const seenTraitsOnBoard = new Set<string>();
      for (const tr of participant.traits || []) {
        if (tr.num_units > 0 && tr.style > 0) {
          const resolvedTr = resolveTrait(tr.name, { index: resolverIndex });
          if (!resolvedTr || seenTraitsOnBoard.has(resolvedTr.id)) continue;
          seenTraitsOnBoard.add(resolvedTr.id);

          addEntityAcc(traitAcc, resolvedTr.id, placement);
          for (const uid of boardUnitIds) {
            addPairAcc(traitToUnits, resolvedTr.id, uid, placement);
          }
        }
      }
    }
  }

  // Merge clusters sharing identical computed signatures
  const bySignature = new Map<string, CompCluster>();
  for (const cluster of clusters) {
    const existing = bySignature.get(cluster.signature);
    if (!existing) {
      bySignature.set(cluster.signature, cluster);
    } else {
      existing.mergeFrom(cluster, resolverIndex);
    }
  }

  // Filter noise (`gamesCount < 3` unless manually pinned by Admin)
  let noiseClustersDroppedCount = 0;
  const validClusters: CompCluster[] = [];
  for (const cluster of bySignature.values()) {
    if (cluster.gamesCount < 3 && !pinnedSignatures.has(cluster.signature)) {
      noiseClustersDroppedCount++;
      continue;
    }
    validClusters.push(cluster);
  }

  const rawMetaComps = validClusters
    .map((c) => c.toMetaComp(patch, resolverIndex))
    .sort((a, b) => {
      const sA = computeBayesianSmoothedPlace(a.games_count, a.avg_placement);
      const sB = computeBayesianSmoothedPlace(b.games_count, b.avg_placement);
      return sA - sB;
    });

  const metaComps = disambiguateCompTitles(rawMetaComps, resolverIndex);

  // Build `EntityTelemetry[]` rows
  const denom = Math.max(validBoardsCount, 1);
  const entityTelemetry: EntityTelemetry[] = [];

  for (const [uid, acc] of unitAcc.entries()) {
    const avgPlace = acc.placeSum / acc.games;
    entityTelemetry.push({
      id: uid,
      set_id: ACTIVE_SET_ID,
      patch,
      entity_type: 'unit',
      games_count: acc.games,
      avg_placement: Number(avgPlace.toFixed(2)),
      top4_rate: Number(((acc.top4 / acc.games) * 100).toFixed(2)),
      win_rate: Number(((acc.wins / acc.games) * 100).toFixed(2)),
      pick_rate: Number(Math.min((acc.games / denom) * 100, 100).toFixed(2)),
      tier: calculateEntityTelemetryTier(avgPlace, acc.games),
      top_relations: buildTopRelations(unitToItems.get(uid), 'item', resolverIndex),
    });
  }

  for (const [iid, acc] of itemAcc.entries()) {
    const avgPlace = acc.placeSum / acc.games;
    entityTelemetry.push({
      id: iid,
      set_id: ACTIVE_SET_ID,
      patch,
      entity_type: 'item',
      games_count: acc.games,
      avg_placement: Number(avgPlace.toFixed(2)),
      top4_rate: Number(((acc.top4 / acc.games) * 100).toFixed(2)),
      win_rate: Number(((acc.wins / acc.games) * 100).toFixed(2)),
      pick_rate: Number(Math.min((acc.games / denom) * 100, 100).toFixed(2)),
      tier: calculateEntityTelemetryTier(avgPlace, acc.games),
      top_relations: buildTopRelations(itemToUnits.get(iid), 'unit', resolverIndex),
    });
  }

  for (const [tid, acc] of traitAcc.entries()) {
    const avgPlace = acc.placeSum / acc.games;
    const resolvedTr = resolveTrait(tid, { index: resolverIndex });
    entityTelemetry.push({
      id: tid,
      set_id: ACTIVE_SET_ID,
      patch,
      entity_type: 'trait',
      games_count: acc.games,
      avg_placement: Number(avgPlace.toFixed(2)),
      top4_rate: Number(((acc.top4 / acc.games) * 100).toFixed(2)),
      win_rate: Number(((acc.wins / acc.games) * 100).toFixed(2)),
      pick_rate: Number(Math.min((acc.games / denom) * 100, 100).toFixed(2)),
      tier: calculateEntityTelemetryTier(avgPlace, acc.games),
      top_relations: buildTopRelations(
        traitToUnits.get(tid),
        'unit',
        resolverIndex,
        resolvedTr?.nameVi
      ),
    });
  }

  entityTelemetry.sort((a, b) => {
    if (a.entity_type !== b.entity_type) return a.entity_type.localeCompare(b.entity_type);
    return a.avg_placement - b.avg_placement;
  });

  return {
    patch,
    totalMatches: activeRankedMatches.length,
    totalParticipants,
    validBoardsCount,
    filteredShortBoardsCount,
    noiseClustersDroppedCount,
    metaComps,
    entityTelemetry,
  };
}

// ============================================================================
// 7. SUPABASE PERSISTENCE, ADMIN CURATION PROTECTION & NOISE PURGE
// ============================================================================

/**
 * Checks whether an existing DB row in `meta_comps` is legacy auto-crawler noise,
 * `< 6`-unit invalid board, or outdated Set 13 mock data vs genuine Admin curation.
 */
export function isLegacyOrInvalidMetaCompRow(row: Partial<MetaComp>): boolean {
  const sig = (row.comp_signature || '').trim().toLowerCase();
  if (!sig || OUTDATED_SET13_SIGNATURES.has(sig)) return true;

  const units = Array.isArray(row.core_units) ? row.core_units : [];
  if (units.length < MIN_BOARD_UNITS) return true;

  for (const u of units) {
    const uSlug = (u?.champion_id || u?.name || '')
      .toLowerCase()
      .replace(/^da_18_|^da_|^tft\d+_/, '')
      .replace(/[^a-z0-9]/g, '');
    if (OUTDATED_MOCK_UNIT_SLUGS.has(uSlug)) return true;
  }

  return false;
}

export function hasManualAdminGuideFields(notes?: Partial<CompGuideNotes> | null): boolean {
  if (!notes || typeof notes !== 'object') return false;
  if (typeof notes.early_game === 'string' && notes.early_game.trim().length > 0) return true;
  if (typeof notes.roll_timing === 'string' && notes.roll_timing.trim().length > 0) return true;
  if (Array.isArray(notes.recommended_augments) && notes.recommended_augments.length > 0) {
    return true;
  }
  if (Array.isArray(notes.item_priority) && notes.item_priority.length > 0) {
    return true;
  }
  return false;
}

export function isAutoGeneratedLegacyComp(row: Partial<MetaComp>): boolean {
  const name = (row.custom_name || '').trim();
  const firstTip = (row.guide_notes?.vietnamese_tips?.[0] || '').trim();

  // 1. Legacy v0 crawler rows (raw API slugs, Carry Thách Đấu, Ẩn Danh, or v0 tip template)
  if (
    isGarbageCompTitle(name) ||
    /carry thách đấu$/i.test(name) ||
    /ẩn danh thách đấu$/i.test(name) ||
    /^\[bài dị\]/i.test(name) ||
    /^đội hình xoay quanh chủ lực /i.test(firstTip)
  ) {
    return true;
  }

  // 2. Current crawler auto-generated rows (unpinned & no manual Admin curation fields)
  if (
    !row.is_pinned &&
    !hasManualAdminGuideFields(row.guide_notes) &&
    /^khung đội hình xoay quanh chủ lực /i.test(firstTip)
  ) {
    return true;
  }

  return false;
}

export async function probeProcessedMatchesExtendedCols(): Promise<boolean> {
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('processed_matches')
    .select('match_id, game_version, raw_participants')
    .limit(1);
  return !error;
}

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
  return new Set(data?.map((m) => m.match_id as string) || []);
}

/**
 * Records or backfills `processed_matches` rows, persisting `game_version` and
 * `raw_participants` automatically when those columns exist in Supabase.
 */
export async function recordProcessedMatches(matches: ProcessedMatch[]): Promise<void> {
  if (matches.length === 0) return;
  const admin = getSupabaseAdmin();
  const hasExtendedCols = await probeProcessedMatchesExtendedCols();

  const uniqueMatchMap = new Map<string, ProcessedMatch>();
  for (const m of matches) {
    uniqueMatchMap.set(m.match_id, m);
  }
  const uniqueMatches = Array.from(uniqueMatchMap.values());

  for (let i = 0; i < uniqueMatches.length; i += 50) {
    const chunk = uniqueMatches.slice(i, i + 50).map((m) => {
      if (hasExtendedCols) {
        return m;
      }
      const { game_version: _gv, raw_participants: _rp, ...baseRow } = m;
      void _gv;
      void _rp;
      return baseRow;
    });

    const { error } = await admin
      .from('processed_matches')
      .upsert(chunk, { onConflict: 'match_id' });

    if (error) {
      console.warn(`[Meta Crawler] Warning upserting processed_matches: ${error.message}`);
    }
  }

  console.log(
    `[Meta Crawler] Recorded ${uniqueMatches.length} matches into processed_matches (extended columns=${hasExtendedCols}).`
  );
}

/**
 * Loads all active-set `static_entities` rows (`champion`, `trait`, `item`) from Supabase
 * with range pagination so item catalogs > 1,000 rows are never truncated by PostgREST.
 */
export async function loadStaticEntitiesList(): Promise<StaticEntity[]> {
  try {
    const admin = getSupabaseAdmin();
    const [champsRes, traitsRes] = await Promise.all([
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
    ]);

    const allItems: StaticEntity[] = [];
    for (let from = 0; from < 4000; from += 1000) {
      const { data, error } = await admin
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'item')
        .range(from, from + 999);
      if (error || !data || data.length === 0) break;
      allItems.push(...(data as StaticEntity[]));
      if (data.length < 1000) break;
    }

    return [
      ...((champsRes.data as StaticEntity[]) || []),
      ...((traitsRes.data as StaticEntity[]) || []),
      ...allItems,
    ];
  } catch (err) {
    console.warn(`[Meta Crawler] Failed to load static_entities: ${(err as Error).message}`);
    return [];
  }
}

export async function loadStaticEntitiesMap(): Promise<Map<string, StaticEntity>> {
  const list = await loadStaticEntitiesList();
  const map = new Map<string, StaticEntity>();
  for (const entity of list) {
    map.set(entity.id, entity);
    map.set(entity.id.toLowerCase(), entity);
  }
  return map;
}

export interface UpsertAndPurgeReport {
  upsertedCount: number;
  purgedCount: number;
  preservedAdminCount: number;
  tierDConstraintFallbackUsed: boolean;
}

/**
 * Safely upserts valid `meta_comps` while:
 * 1. Strictly preserving genuine Admin-curated columns (`is_pinned`, manual `custom_name`, `tier_override`, `guide_notes`, `board_positioning`).
 * 2. Upgrading any legacy garbage `custom_name` (`*18*`, `Ẩn Danh`, `Carry Thách Đấu`).
 * 3. Purging stale `< 6`-unit troll rows, outdated Set 13 mocks, legacy `14.23` auto-crawler rows, and `< 3`-game noise.
 * 4. Handling `tier_override = 'D'` gracefully if remote DB constraint awaits `002_telemetry_and_bilingual.sql`.
 */
export async function safeUpsertMetaComps(
  comps: MetaComp[],
  options?: { purgeStaleNoise?: boolean }
): Promise<UpsertAndPurgeReport> {
  const admin = getSupabaseAdmin();
  const purgeStale = options?.purgeStaleNoise ?? false;

  const { data: existingRows, error: fetchError } = await admin
    .from('meta_comps')
    .select('*')
    .eq('set_id', ACTIVE_SET_ID);

  if (fetchError) {
    console.warn(`[Meta Crawler] Warning fetching existing comps: ${fetchError.message}`);
  }

  const allExisting = (existingRows as MetaComp[]) || [];
  const genuineAdminBySig = new Map<string, MetaComp>();

  for (const row of allExisting) {
    if (!isLegacyOrInvalidMetaCompRow(row) && !isAutoGeneratedLegacyComp(row)) {
      genuineAdminBySig.set(row.comp_signature, row);
    }
  }

  let preservedAdminCount = 0;
  const mergedByKey = new Map<string, MetaComp>();

  for (const newComp of comps) {
    const key = `${newComp.comp_signature}:${newComp.set_id}:${newComp.patch}`;
    const curated = genuineAdminBySig.get(newComp.comp_signature);

    let merged: MetaComp = newComp;
    if (curated) {
      preservedAdminCount++;
      const keepName =
        curated.custom_name && !isGarbageCompTitle(curated.custom_name)
          ? curated.custom_name
          : newComp.custom_name;

      merged = {
        ...newComp,
        custom_name: keepName,
        tier_override: curated.tier_override ?? newComp.tier_override,
        is_pinned: Boolean(curated.is_pinned),
        board_positioning:
          Array.isArray(curated.board_positioning) && curated.board_positioning.length >= MIN_BOARD_UNITS
            ? curated.board_positioning
            : newComp.board_positioning,
        guide_notes:
          curated.guide_notes && Object.keys(curated.guide_notes).length > 0
            ? {
                ...newComp.guide_notes,
                ...curated.guide_notes,
                custom_name_en:
                  curated.guide_notes.custom_name_en || newComp.guide_notes.custom_name_en,
              }
            : newComp.guide_notes,
      };
    }

    const prev = mergedByKey.get(key);
    if (!prev || merged.games_count > prev.games_count) {
      mergedByKey.set(key, merged);
    }
  }

  // Also carry forward any genuinely Admin-pinned Set 18 comp onto the active patch if absent from recent sample
  if (purgeStale && comps.length > 0) {
    const targetPatch = comps[0].patch;
    for (const [sig, curated] of genuineAdminBySig.entries()) {
      if (!curated.is_pinned) continue;
      const key = `${sig}:${ACTIVE_SET_ID}:${targetPatch}`;
      if (!mergedByKey.has(key)) {
        preservedAdminCount++;
        mergedByKey.set(key, {
          ...curated,
          patch: targetPatch,
        });
      }
    }
  }

  const finalComps = Array.from(mergedByKey.values());
  let tierDConstraintFallbackUsed = false;

  for (let i = 0; i < finalComps.length; i += 50) {
    const chunk = finalComps.slice(i, i + 50);
    const { error: upsertErr } = await admin
      .from('meta_comps')
      .upsert(chunk, { onConflict: 'comp_signature,set_id,patch' });

    if (upsertErr) {
      const msg = upsertErr.message || '';
      if (msg.includes('tier_override') || upsertErr.code === '23514') {
        tierDConstraintFallbackUsed = true;
        console.warn(
          `[Meta Crawler] Remote meta_comps_tier_override_check awaits 002_telemetry_and_bilingual.sql; mapping Tier 'D' -> 'C' in DB column while preserving computed stats.`
        );
        const fallbackChunk = chunk.map((c) =>
          c.tier_override === 'D' ? { ...c, tier_override: 'C' as TierRating } : c
        );
        const { error: retryErr } = await admin
          .from('meta_comps')
          .upsert(fallbackChunk, { onConflict: 'comp_signature,set_id,patch' });
        if (retryErr) throw retryErr;
      } else {
        throw upsertErr;
      }
    }
  }

  let purgedCount = 0;
  if (purgeStale) {
    const validKeys = new Set(
      finalComps.map((c) => `${c.comp_signature}::${c.set_id}::${c.patch}`)
    );

    const staleRows = allExisting.filter((row) => {
      const rowKey = `${row.comp_signature}::${row.set_id}::${row.patch}`;
      if (validKeys.has(rowKey)) return false;
      // Never delete a genuinely Admin-pinned valid comp unless already migrated to new patch above
      if (
        row.is_pinned &&
        !isLegacyOrInvalidMetaCompRow(row) &&
        !isAutoGeneratedLegacyComp(row) &&
        comps.length === 0
      ) {
        return false;
      }
      return true;
    });

    for (const stale of staleRows) {
      const { error: delErr } = await admin
        .from('meta_comps')
        .delete()
        .eq('comp_signature', stale.comp_signature)
        .eq('set_id', stale.set_id)
        .eq('patch', stale.patch);

      if (!delErr) {
        purgedCount++;
      } else {
        console.warn(
          `[Meta Crawler] Warning deleting stale comp ${stale.comp_signature} (${stale.patch}): ${delErr.message}`
        );
      }
    }
  }

  console.log(
    `[Meta Crawler] Upserted ${finalComps.length} valid comps | Purged ${purgedCount} stale/noise rows | Preserved ${preservedAdminCount} Admin-curated rows.`
  );

  return {
    upsertedCount: finalComps.length,
    purgedCount,
    preservedAdminCount,
    tierDConstraintFallbackUsed,
  };
}

/**
 * Persists Challenger `entity_telemetry` to `.cache/telemetry-audit/entity_telemetry_snapshot.json`
 * AND upserts into `public.entity_telemetry` when the table is live in Supabase.
 */
export async function upsertEntityTelemetry(
  rows: EntityTelemetry[]
): Promise<{ persistedToDb: boolean; snapshotPath: string; rowCount: number }> {
  try {
    fs.mkdirSync(TELEMETRY_CACHE_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(TELEMETRY_SNAPSHOT_PATH, JSON.stringify(rows, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn(
      `[Entity Telemetry] Warning writing local snapshot ${TELEMETRY_SNAPSHOT_PATH}: ${(err as Error).message}`
    );
  }

  if (rows.length === 0) {
    return { persistedToDb: false, snapshotPath: TELEMETRY_SNAPSHOT_PATH, rowCount: 0 };
  }

  const admin = getSupabaseAdmin();
  const { error: probeError } = await admin.from('entity_telemetry').select('id').limit(1);

  if (probeError) {
    console.warn(
      `[Entity Telemetry] ⚠️ Remote table public.entity_telemetry is not created yet (${probeError.message}).`
    );
    console.warn(
      `[Entity Telemetry] 👉 Run supabase/migrations/002_telemetry_and_bilingual.sql in Supabase SQL Editor, then re-run scripts/recompute-telemetry.ts.`
    );
    console.warn(
      `[Entity Telemetry] 💾 Saved all ${rows.length} computed Challenger telemetry rows to ${TELEMETRY_SNAPSHOT_PATH}.`
    );
    return {
      persistedToDb: false,
      snapshotPath: TELEMETRY_SNAPSHOT_PATH,
      rowCount: rows.length,
    };
  }

  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { error } = await admin
      .from('entity_telemetry')
      .upsert(chunk, { onConflict: 'id,set_id' });
    if (error) {
      throw error;
    }
  }

  console.log(
    `[Entity Telemetry] ✅ Upserted ${rows.length} Challenger telemetry rows into public.entity_telemetry!`
  );
  return {
    persistedToDb: true,
    snapshotPath: TELEMETRY_SNAPSHOT_PATH,
    rowCount: rows.length,
  };
}

/**
 * High-quality Set 18 Seed Compositions for offline development and fallback
 */
export function generateSeedComps(): MetaComp[] {
  const defaultPatch = extractTftPatch(null, ACTIVE_SET_ID);
  return TFT18_BASELINE_COMPS.map((comp) => ({
    ...comp,
    set_id: ACTIVE_SET_ID,
    patch: defaultPatch,
  }));
}

// ============================================================================
// 8. MAIN LIVE CRAWLER CONTROLLER
// ============================================================================

function loadDotEnvIfNeeded(): void {
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.RIOT_API_KEY
  ) {
    return;
  }
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function hasSupabaseCredentials(): boolean {
  return Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  );
}

async function main(): Promise<void> {
  loadDotEnvIfNeeded();
  ACTIVE_SET_ID = (process.env.NEXT_PUBLIC_ACTIVE_SET_ID || ACTIVE_SET_ID || 'TFT18').trim();

  const riotApiKey = (await getActiveRiotApiKey()).trim();
  const initialPatch = extractTftPatch(null, ACTIVE_SET_ID);

  console.log(`[Meta Crawler] ==============================================`);
  console.log(`[Meta Crawler] Active Set: ${ACTIVE_SET_ID} | Default Set Patch: ${initialPatch}`);

  const isSeedExplicit = process.argv.includes('--seed');
  const isPlaceholderKey =
    !riotApiKey ||
    riotApiKey.includes('xxxx') ||
    riotApiKey.startsWith('RGAPI-xxxx') ||
    riotApiKey.length < 30;

  const cliRegionArg =
    process.argv.find((arg) => arg.startsWith('--region='))?.split('=')[1] ||
    process.argv[2]?.replace(/^--/, '');

  let targetRegions = REGIONS;
  if (cliRegionArg && !['seed', 'limit'].includes(cliRegionArg.toLowerCase())) {
    const matched = REGIONS.find((r) => r.code.toLowerCase() === cliRegionArg.toLowerCase());
    if (matched) {
      targetRegions = [matched];
      console.log(
        `[Meta Crawler] Target: Single region ${matched.code.toUpperCase()} (${matched.regionalHost})`
      );
    } else {
      console.warn(
        `[Meta Crawler] Unknown region "${cliRegionArg}". Defaulting to 4-region rotation.`
      );
    }
  } else {
    console.log(
      `[Meta Crawler] Target: 4-Region Round-Robin [${REGIONS.map((r) => r.code.toUpperCase()).join(' -> ')}]`
    );
  }
  console.log(`[Meta Crawler] ==============================================`);

  const hasSupabaseCreds = hasSupabaseCredentials();

  if (isSeedExplicit || isPlaceholderKey) {
    if (isPlaceholderKey) {
      console.warn('\n[Meta Crawler] RIOT_API_KEY is unset or placeholder. Running Seed Mode...');
    } else {
      console.log('\n[Meta Crawler] Explicit --seed flag passed. Running Seed Mode...');
    }

    const seedComps = generateSeedComps();
    if (hasSupabaseCreds) {
      await safeUpsertMetaComps(seedComps, { purgeStaleNoise: false });
      console.log(`[Meta Crawler] Seed mode complete (${seedComps.length} comps).`);

      if (!isSeedExplicit && isPlaceholderKey) {
        const nowIso = new Date().toISOString();
        await upsertSystemSyncStatus({
          job_name: 'riot_meta_crawler',
          active_set_id: ACTIVE_SET_ID,
          status: 'key_expired_403',
          last_run_at: nowIso,
          summary: {
            regions: targetRegions.map((r) => r.code),
            active_set: ACTIVE_SET_ID,
            matches_processed: 0,
            error: 'RIOT_API_KEY is missing or placeholder',
          },
        });
        process.exitCode = 1;
      }
    } else if (!isSeedExplicit && isPlaceholderKey) {
      process.exitCode = 1;
    }
    return;
  }

  const staticEntities = await loadStaticEntitiesList();
  console.log(`[Meta Crawler] Loaded ${staticEntities.length} static_entities rows.`);

  const matchCache = loadLocalMatchCache();
  const newlyProcessedMatches: ProcessedMatch[] = [];
  const matchesForAggregation = new Map<string, MatchWithRegion>();

  // Include previously cached matches for stronger statistical sample alongside new matches
  const admin = getSupabaseAdmin();
  const hasExtendedCols = await probeProcessedMatchesExtendedCols();
  const { data: historicalRows } = await admin
    .from('processed_matches')
    .select(
      hasExtendedCols
        ? 'match_id, region, set_id, patch, played_at, game_version, raw_participants'
        : 'match_id, region, set_id, patch, played_at'
    )
    .eq('set_id', ACTIVE_SET_ID);

  for (const row of ((historicalRows as unknown) as ProcessedMatch[]) || []) {
    const cachedDto = matchCache[row.match_id];
    if (cachedDto) {
      matchesForAggregation.set(row.match_id, {
        matchId: row.match_id,
        region: (row.region || 'vn2') as RegionCode,
        match: cachedDto,
      });
    } else if (Array.isArray(row.raw_participants) && row.raw_participants.length > 0) {
      matchesForAggregation.set(row.match_id, {
        matchId: row.match_id,
        region: (row.region || 'vn2') as RegionCode,
        match: {
          metadata: { data_version: '2', match_id: row.match_id, participants: [] },
          info: {
            game_datetime: new Date(row.played_at).getTime(),
            game_length: 0,
            game_version: row.game_version || '',
            queue_id: 1100,
            tft_set_number: parseSetNumber(ACTIVE_SET_ID),
            participants: row.raw_participants,
          },
        },
      });
    }
  }

  const regionsSucceeded: RegionCode[] = [];
  const authFailedRegions: RegionCode[] = [];
  const otherFailedRegions: Array<{ region: RegionCode; error: string }> = [];
  let recorded200ThisRun = false;
  let lastAuthErrorMsg = '';

  for (const region of targetRegions) {
    console.log(
      `\n[Meta Crawler] Crawling Challenger ladder: ${region.code.toUpperCase()} (${region.platformHost})...`
    );

    try {
      interface LeagueEntryDto {
        summonerId: string;
        puuid?: string;
        leaguePoints: number;
      }
      interface LeagueListDto {
        entries: LeagueEntryDto[];
      }

      const challengerUrl = `https://${region.platformHost}/tft/league/v1/challenger?queue=RANKED_TFT`;
      const challengerList = await riotFetch<LeagueListDto>(challengerUrl, riotApiKey);

      if (!recorded200ThisRun) {
        recorded200ThisRun = true;
        await recordRiotKeyStatus(200, 'Crawler Riot API OK');
      }

      const topEntries = (challengerList.entries || [])
        .sort((a, b) => b.leaguePoints - a.leaguePoints)
        .slice(0, 5);

      for (const entry of topEntries) {
        let puuid = entry.puuid;
        if (!puuid && entry.summonerId) {
          puuid = (await resolvePuuid(region, entry.summonerId, riotApiKey)) || undefined;
        }
        if (!puuid) continue;

        const matchesUrl = `https://${region.regionalHost}/tft/match/v1/matches/by-puuid/${puuid}/ids?count=10`;
        const matchIds = await riotFetch<string[]>(matchesUrl, riotApiKey);

        const existingIds = await getExistingMatchIds(matchIds);
        const pendingMatchIds = matchIds.filter((id) => !existingIds.has(id));

        console.log(
          `[Meta Crawler] [${region.code}] ${pendingMatchIds.length} new matches (${matchIds.length - pendingMatchIds.length} already recorded).`
        );

        for (const matchId of pendingMatchIds) {
          const detailUrl = `https://${region.regionalHost}/tft/match/v1/matches/${matchId}`;
          const matchData = await riotFetch<RiotMatchDto>(detailUrl, riotApiKey);
          if (!matchData?.info?.participants) continue;

          const queueId = matchData.info.queue_id ?? matchData.info.queueId;
          if (queueId && queueId !== 1100) continue;

          const setNum = matchData.info.tft_set_number;
          if (setNum && setNum !== parseSetNumber(ACTIVE_SET_ID)) continue;

          matchCache[matchId] = matchData;
          matchesForAggregation.set(matchId, {
            matchId,
            region: region.code,
            match: matchData,
          });

          const detectedPatch = extractTftPatch(matchData.info, ACTIVE_SET_ID);
          newlyProcessedMatches.push({
            match_id: matchId,
            region: region.code,
            set_id: ACTIVE_SET_ID,
            patch: detectedPatch,
            played_at: new Date(matchData.info.game_datetime || Date.now()).toISOString(),
            game_version: matchData.info.game_version,
            raw_participants: matchData.info.participants,
          });
        }
      }

      regionsSucceeded.push(region.code);
    } catch (regErr) {
      const err = regErr as { status?: number; message?: string };
      const errMsg = err.message || 'Unknown Riot API error';
      console.error(`[Meta Crawler] [${region.code}] Region error: ${errMsg}`);
      if (err.status === 401 || err.status === 403) {
        authFailedRegions.push(region.code);
        lastAuthErrorMsg = errMsg;
        await recordRiotKeyStatus(err.status, 'Riot API key expired');
      } else {
        otherFailedRegions.push({ region: region.code, error: errMsg });
      }
    }
  }

  saveLocalMatchCache(matchCache);

  const nowIso = new Date().toISOString();

  // Track live Riot outcome independently of historical DB `matchesForAggregation.size`
  if (regionsSucceeded.length === 0 && authFailedRegions.length > 0) {
    console.warn(
      '\n[Meta Crawler] Riot API returned HTTP 401/403 across all target regions.'
    );
    if (hasSupabaseCreds) {
      await upsertSystemSyncStatus({
        job_name: 'riot_meta_crawler',
        active_set_id: ACTIVE_SET_ID,
        status: 'key_expired_403',
        last_run_at: nowIso,
        summary: {
          regions: authFailedRegions,
          active_set: ACTIVE_SET_ID,
          matches_processed: 0,
          error: lastAuthErrorMsg || 'Riot API key expired (401/403)',
        },
      });
    }
    process.exitCode = 1;
    return;
  }

  const allMatches = Array.from(matchesForAggregation.values());
  if (allMatches.length === 0) {
    if (regionsSucceeded.length > 0) {
      console.log(
        `[Meta Crawler] Riot API succeeded (${regionsSucceeded.join(', ')}), waiting for live ${ACTIVE_SET_ID} matches.`
      );
      if (hasSupabaseCreds) {
        await upsertSystemSyncStatus({
          job_name: 'riot_meta_crawler',
          active_set_id: ACTIVE_SET_ID,
          detected_patch: initialPatch,
          status: 'waiting_for_live_set',
          last_run_at: nowIso,
          summary: {
            regions: regionsSucceeded,
            active_set: ACTIVE_SET_ID,
            matches_processed: 0,
          },
        });
      }
    } else {
      console.log('[Meta Crawler] No matches available to aggregate.');
      if (hasSupabaseCreds && otherFailedRegions.length > 0) {
        await upsertSystemSyncStatus({
          job_name: 'riot_meta_crawler',
          active_set_id: ACTIVE_SET_ID,
          status: 'error',
          last_run_at: nowIso,
          summary: {
            regions: targetRegions.map((r) => r.code),
            active_set: ACTIVE_SET_ID,
            matches_processed: 0,
            error: otherFailedRegions.map((f) => `${f.region}:${f.error}`).join('; '),
          },
        });
      }
      if (otherFailedRegions.length > 0) {
        process.exitCode = 1;
      }
    }
    return;
  }

  const aggregation = aggregateMatchesTelemetry(allMatches, staticEntities);
  console.log(
    `\n[Meta Crawler] Aggregated ${aggregation.totalMatches} matches (${aggregation.validBoardsCount} valid boards >=6 units, ${aggregation.filteredShortBoardsCount} sold/troll boards ignored) on patch ${aggregation.patch}.`
  );
  console.log(
    `[Meta Crawler] Valid comps: ${aggregation.metaComps.length} (dropped ${aggregation.noiseClustersDroppedCount} low-sample <3 noise clusters) | Entity telemetry rows: ${aggregation.entityTelemetry.length}.`
  );

  await safeUpsertMetaComps(aggregation.metaComps, { purgeStaleNoise: true });
  await recordProcessedMatches(newlyProcessedMatches);
  await upsertEntityTelemetry(aggregation.entityTelemetry);

  if (hasSupabaseCreds) {
    try {
      const admin = getSupabaseAdmin();
      await admin.rpc('cleanup_expired_security_records');
    } catch {
      // Best-effort security housekeeping; older deployments may not have migration 007 yet
    }
    const completedAtIso = new Date().toISOString();
    await upsertSystemSyncStatus({
      job_name: 'riot_meta_crawler',
      active_set_id: ACTIVE_SET_ID,
      detected_patch: aggregation.patch,
      status: 'ok',
      last_run_at: completedAtIso,
      last_success_at: completedAtIso,
      summary: {
        regions: regionsSucceeded.length > 0 ? regionsSucceeded : targetRegions.map((r) => r.code),
        active_set: ACTIVE_SET_ID,
        matches_processed: aggregation.totalMatches,
        new_matches: newlyProcessedMatches.length,
        comps: aggregation.metaComps.length,
      },
    });
  }
}

if (
  process.argv[1] &&
  (process.argv[1].endsWith('crawl-meta.ts') || process.argv[1].endsWith('crawl-meta'))
) {
  main().catch(async (err) => {
    console.error('[Meta Crawler Fatal Error]', err);
    if (hasSupabaseCredentials()) {
      try {
        await upsertSystemSyncStatus({
          job_name: 'riot_meta_crawler',
          active_set_id: ACTIVE_SET_ID,
          status: 'error',
          last_run_at: new Date().toISOString(),
          summary: {
            active_set: ACTIVE_SET_ID,
            matches_processed: 0,
            error: err instanceof Error ? err.message : String(err),
          },
        });
      } catch {
        // Best-effort status reporting only
      }
    }
    process.exit(1);
  });
}
