/**
 * TFT Tool — Riot API Client & Player Telemetry Engine
 *
 * Implements:
 * - Sanitized RIOT_API_KEY reading (strips whitespace & surrounding quotes)
 * - Exact multi-region routing split (`account-v1` vs `tft-match-v1` vs platform)
 * - Clean UTF-8 `encodeURIComponent` for Vietnamese diacritics (`Ngườibàkhôngtay#qh187`)
 * - Honest HTTP error classification (400 / 401 / 403 / 404 / 429 with Retry-After)
 * - Exact `tft-match-v1` field mapping (`gold_left`, `last_round`, `level`, `placement`,
 *   `players_eliminated`, `total_damage_to_players`, `time_eliminated`)
 * - 5-axis Tactics.tools Playstyle Analysis (`analyzePlaystyle`)
 * - Vercel serverless-safe 5-minute cache (`public.riot_api_cache` + in-memory fallback)
 */

import { RegionCode, RiotMatchDto, RiotParticipantDto, StaticEntity } from '@/types/tft';
import {
  PlayerProfileData,
  PlayerMatchDetail,
  PlayerUnitMatch,
  PlayerTraitMatch,
  PlayerRankedInfo,
  RiotAccountDto,
  RiotLeagueEntryDto,
  RiotSummonerDto,
} from './types';
import {
  buildPlayerCacheKey,
  getRiotCache,
  PLAYER_CACHE_TTL_SECONDS,
  setRiotCache,
  SupabaseCacheClient,
} from './cache';
import { analyzePlaystyle } from '@/lib/player/playstyle-analyzer';
import { resolveItemEntity, buildItemEntityMap } from '@/lib/adapters/item-resolver';
import { buildTraitEntityMap, resolveTraitEntity } from '@/lib/adapters/trait-resolver';
import {
  TFT18_CODEX_CHAMPIONS,
  TFT18_CHAMPION_NAME_EN_BY_ID,
} from '@/lib/data/tft18-codex';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { getSupabaseClient } from '@/lib/supabase/client';

export interface RegionRoute {
  code: RegionCode;
  platformHost: string;
  regionalHost: string;
  accountHost: string;
}

export const REGION_ROUTES: Record<RegionCode, RegionRoute> = {
  vn2: {
    code: 'vn2',
    platformHost: 'vn2.api.riotgames.com',
    regionalHost: 'sea.api.riotgames.com',
    accountHost: 'asia.api.riotgames.com',
  },
  kr: {
    code: 'kr',
    platformHost: 'kr.api.riotgames.com',
    regionalHost: 'asia.api.riotgames.com',
    accountHost: 'asia.api.riotgames.com',
  },
  na1: {
    code: 'na1',
    platformHost: 'na1.api.riotgames.com',
    regionalHost: 'americas.api.riotgames.com',
    accountHost: 'americas.api.riotgames.com',
  },
  euw1: {
    code: 'euw1',
    platformHost: 'euw1.api.riotgames.com',
    regionalHost: 'europe.api.riotgames.com',
    accountHost: 'europe.api.riotgames.com',
  },
};

export const MATCH_HISTORY_COUNT = 20;
const MATCH_FETCH_BATCH_SIZE = 5;
const MATCH_BATCH_DELAY_MS = 65;

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

// ── Error Classification ─────────────────────────────────────────────────────

export type RiotErrorCode =
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'FORBIDDEN_API_KEY'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'RATE_LIMITED'
  | 'UPSTREAM_ERROR';

export class RiotApiError extends Error {
  readonly status: number;
  readonly code: RiotErrorCode;
  readonly url: string;
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: RiotErrorCode,
    message: string,
    url: string = '',
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'RiotApiError';
    this.status = status;
    this.code = code;
    this.url = url;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function getSanitizedRiotApiKey(): string {
  return (process.env.RIOT_API_KEY?.trim().replace(/^["']|["']$/g, '') || '').trim();
}

function isValidHeaderApiKey(key: string): boolean {
  return key.length > 0 && /^[\x21-\x7E]+$/.test(key);
}

// ── Regional & Platform URL Builders ─────────────────────────────────────────

export function getRegionRoute(region: RegionCode): RegionRoute {
  return REGION_ROUTES[region] || REGION_ROUTES.vn2;
}

export function getAccountByRiotIdUrl(
  region: RegionCode,
  gameName: string,
  tagLine: string
): string {
  const route = getRegionRoute(region);
  const encodedName = encodeURIComponent(gameName.trim());
  const encodedTag = encodeURIComponent(tagLine.trim());
  return `https://${route.accountHost}/riot/account/v1/accounts/by-riot-id/${encodedName}/${encodedTag}`;
}

export function getAccountByPuuidUrl(region: RegionCode, puuid: string): string {
  const route = getRegionRoute(region);
  return `https://${route.accountHost}/riot/account/v1/accounts/by-puuid/${encodeURIComponent(
    puuid.trim()
  )}`;
}

export function getMatchIdsByPuuidUrl(
  region: RegionCode,
  puuid: string,
  count: number = MATCH_HISTORY_COUNT
): string {
  const route = getRegionRoute(region);
  return `https://${route.regionalHost}/tft/match/v1/matches/by-puuid/${encodeURIComponent(
    puuid.trim()
  )}/ids?count=${count}`;
}

export function getMatchDetailUrl(region: RegionCode, matchId: string): string {
  const route = getRegionRoute(region);
  return `https://${route.regionalHost}/tft/match/v1/matches/${encodeURIComponent(
    matchId.trim()
  )}`;
}

export function getSummonerByPuuidUrl(region: RegionCode, puuid: string): string {
  const route = getRegionRoute(region);
  return `https://${route.platformHost}/tft/summoner/v1/summoners/by-puuid/${encodeURIComponent(
    puuid.trim()
  )}`;
}

export function getSummonerByIdUrl(region: RegionCode, summonerId: string): string {
  const route = getRegionRoute(region);
  return `https://${route.platformHost}/tft/summoner/v1/summoners/${encodeURIComponent(
    summonerId.trim()
  )}`;
}

export function getLeagueByPuuidUrl(region: RegionCode, puuid: string): string {
  const route = getRegionRoute(region);
  return `https://${route.platformHost}/tft/league/v1/by-puuid/${encodeURIComponent(
    puuid.trim()
  )}`;
}

export function getLeagueBySummonerUrl(region: RegionCode, summonerId: string): string {
  const route = getRegionRoute(region);
  return `https://${route.platformHost}/tft/league/v1/entries/by-summoner/${encodeURIComponent(
    summonerId.trim()
  )}`;
}

export function getChallengerLeagueUrl(region: RegionCode): string {
  const route = getRegionRoute(region);
  return `https://${route.platformHost}/tft/league/v1/challenger`;
}

// ── Riot ID Input Parsing & Stage Formatter ──────────────────────────────────

export function parseRiotIdInput(
  query: string,
  region: RegionCode
): { gameName: string; tagLine: string } {
  let defaultTag = 'VN2';
  if (region === 'kr') defaultTag = 'KR1';
  else if (region === 'na1') defaultTag = 'NA1';
  else if (region === 'euw1') defaultTag = 'EUW';

  const trimmed = query.trim();
  if (trimmed.includes('#')) {
    const parts = trimmed.split('#');
    const gameName = parts[0].trim();
    const tagLine = parts.slice(1).join('#').trim() || defaultTag;
    return { gameName, tagLine };
  }

  return {
    gameName: trimmed,
    tagLine: defaultTag,
  };
}

/**
 * Converts Riot Match-v1 `last_round` integer into TFT `Stage X-Y` notation.
 *
 * Verified empirically against live VN2 Ranked (`queue_id = 1100`) match payloads:
 * - Stage 1 has 4 rounds (`1..4` -> `1-1..1-4`)
 * - Every Stage >= 2 has 7 rounds (`X-1..X-3` PvP, `X-4` Carousel, `X-5..X-6` PvP, `X-7` PvE):
 *   `5 -> 2-1`, `8 -> 2-4`, `11 -> 2-7`, `12 -> 3-1`, `21 -> 4-3`, `22 -> 4-4`,
 *   `25 -> 4-7`, `26 -> 5-1`, `38 -> 6-6`, `40 -> 7-1`.
 */
export function formatLastRoundToStage(lastRound?: number, queueId: number = 1100): string {
  const r =
    typeof lastRound === 'number' && Number.isFinite(lastRound)
      ? Math.max(1, Math.round(lastRound))
      : 1;

  // Tocker's Trials single-player PvE (3 stages of 10 rounds)
  if (queueId === 1220) {
    const stage = Math.floor((r - 1) / 10) + 1;
    const sub = ((r - 1) % 10) + 1;
    return `${stage}-${sub}`;
  }

  // Hyper Roll (Stage 1 has 2 rounds; subsequent stages have 4 rounds)
  if (queueId === 1130) {
    if (r <= 2) return `1-${r}`;
    const zeroBased = r - 3;
    const stage = Math.floor(zeroBased / 4) + 2;
    const sub = (zeroBased % 4) + 1;
    return `${stage}-${sub}`;
  }

  // Standard TFT / Ranked / Normal / Double Up
  if (r <= 4) {
    return `1-${r}`;
  }
  const zeroBased = r - 5;
  const stage = Math.floor(zeroBased / 7) + 2;
  const sub = (zeroBased % 7) + 1;
  return `${stage}-${sub}`;
}

const RANK_TIER_VI: Record<string, string> = {
  CHALLENGER: 'Thách Đấu',
  GRANDMASTER: 'Đại Cao Thủ',
  MASTER: 'Cao Thủ',
  DIAMOND: 'Kim Cương',
  EMERALD: 'Lục Bảo',
  PLATINUM: 'Bạch Kim',
  GOLD: 'Vàng',
  SILVER: 'Bạc',
  BRONZE: 'Đồng',
  IRON: 'Sắt',
};

const APEX_TIERS = new Set(['CHALLENGER', 'GRANDMASTER', 'MASTER']);

function mapLeagueEntryToRankedInfo(entry?: RiotLeagueEntryDto | null): PlayerRankedInfo | null {
  if (!entry || !entry.tier) return null;
  const tierUpper = entry.tier.toUpperCase();
  const tierVi = RANK_TIER_VI[tierUpper] || tierUpper;
  const rank = APEX_TIERS.has(tierUpper) ? '' : entry.rank || 'I';
  const wins = Math.max(0, entry.wins ?? 0);
  const losses = Math.max(0, entry.losses ?? 0);
  const totalGames = wins + losses;
  const winRateSeason =
    totalGames > 0 ? Number(((wins / totalGames) * 100).toFixed(1)) : 0;

  return {
    queueType: entry.queueType || 'RANKED_TFT',
    tier: tierUpper,
    tierVi,
    rank,
    leaguePoints: entry.leaguePoints ?? 0,
    wins,
    losses,
    totalGames,
    winRateSeason,
    hotStreak: Boolean(entry.hotStreak),
    veteran: Boolean(entry.veteran),
    freshBlood: Boolean(entry.freshBlood),
    inactive: Boolean(entry.inactive),
  };
}

// ── Rate-limited & Honestly Classified Riot Fetch ────────────────────────────

export interface RiotRequestOptions {
  retries?: number;
  maxRetryWaitSeconds?: number;
}

export async function riotApiRequest<T>(
  url: string,
  options: RiotRequestOptions = {}
): Promise<T> {
  const retries = options.retries ?? 2;
  const maxRetryWaitSeconds = options.maxRetryWaitSeconds ?? 3;
  const apiKey = getSanitizedRiotApiKey();

  if (!isValidHeaderApiKey(apiKey)) {
    throw new RiotApiError(
      401,
      'MISSING_API_KEY',
      'Chưa cấu hình hoặc RIOT_API_KEY không hợp lệ trong hệ thống (HTTP 401).',
      url
    );
  }

  const res = await fetch(url, {
    headers: {
      'X-Riot-Token': apiKey,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 400) {
      throw new RiotApiError(
        400,
        'BAD_REQUEST',
        'Yêu cầu truy vấn Riot API không hợp lệ (HTTP 400). Vui lòng kiểm tra tên hoặc tag.',
        url
      );
    }

    if (res.status === 401) {
      throw new RiotApiError(
        401,
        'INVALID_API_KEY',
        'RIOT_API_KEY bị thiếu hoặc sai định dạng (HTTP 401).',
        url
      );
    }

    if (res.status === 403) {
      console.error(`[RiotAPI] HTTP 403 Forbidden on URL: ${url}`);
      throw new RiotApiError(
        403,
        'FORBIDDEN_API_KEY',
        'Riot API Key đã hết hạn (sau 24h) hoặc endpoint bị từ chối quyền truy cập (HTTP 403). Vui lòng cập nhật key mới tại developer.riotgames.com.',
        url
      );
    }

    if (res.status === 404) {
      throw new RiotApiError(
        404,
        'NOT_FOUND',
        'Không tìm thấy dữ liệu người chơi hoặc trận đấu trên máy chủ Riot (HTTP 404).',
        url
      );
    }

    if (res.status === 429) {
      const retryAfterRaw = res.headers.get('Retry-After');
      const parsedRetry = retryAfterRaw ? parseInt(retryAfterRaw, 10) : 2;
      const retryAfterSeconds =
        Number.isFinite(parsedRetry) && parsedRetry > 0 ? parsedRetry : 2;

      if (retries > 0 && retryAfterSeconds <= maxRetryWaitSeconds) {
        await new Promise((r) => setTimeout(r, retryAfterSeconds * 1000));
        return riotApiRequest<T>(url, {
          retries: retries - 1,
          maxRetryWaitSeconds,
        });
      }

      throw new RiotApiError(
        429,
        'RATE_LIMITED',
        `Riot API đang giới hạn tốc độ (HTTP 429). Vui lòng thử lại sau ${retryAfterSeconds} giây.`,
        url,
        retryAfterSeconds
      );
    }

    throw new RiotApiError(
      res.status,
      'UPSTREAM_ERROR',
      `Riot API trả về lỗi HTTP ${res.status}: ${res.statusText || 'Unknown Error'}`,
      url
    );
  }

  return (await res.json()) as T;
}

// ── Static Entity Enrichment Cache ──────────────────────────────────────────

function normalizeChampKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/_ad$|_ap$|_base$|small$/i, '')
    .replace(/\d+$/, '');
}

function indexChampionIntoMap(map: Map<string, StaticEntity>, c: StaticEntity): void {
  if (!c.id) return;
  const rawId = c.id.toLowerCase();
  const cleanId = normalizeChampKey(rawId);
  map.set(c.id, c);
  map.set(rawId, c);
  if (cleanId) map.set(cleanId, c);
  if (c.name) map.set(c.name.toLowerCase(), c);
}

function mapSet19DefToStaticEntity(def: (typeof SET19_CHAMPIONS)[number]): StaticEntity {
  return {
    id: def.id,
    set_id: 'TFT19',
    entity_type: 'champion',
    name: def.name,
    name_en: def.nameEn,
    icon_url: def.icon,
    cost: def.cost,
    traits: def.traits,
    stats: {},
    mechanics: def.isLocked
      ? {
          type: 'unlockable',
          name_en: def.nameEn,
          traits_en: def.traitsEn,
          isLocked: true,
          unlockCategory: def.unlockCategory,
          unlockConditionVi: def.unlockCondition_vi,
          unlockCondition: def.unlockCondition_en,
          slotsRequired: def.slotsRequired,
        }
      : {
          type: 'standard',
          name_en: def.nameEn,
          traits_en: def.traitsEn,
        },
  };
}

let staticEntityCache: {
  champions: Map<string, StaticEntity>;
  traits: Map<string, StaticEntity>;
  items: Map<string, StaticEntity>;
  timestamp: number;
} | null = null;

async function loadStaticEntityMaps(): Promise<{
  champions: Map<string, StaticEntity>;
  traits: Map<string, StaticEntity>;
  items: Map<string, StaticEntity>;
}> {
  const now = Date.now();
  if (staticEntityCache && now - staticEntityCache.timestamp < 10 * 60 * 1000) {
    return staticEntityCache;
  }

  const champMap = new Map<string, StaticEntity>();
  const traitMap = new Map<string, StaticEntity>();
  let itemMap = new Map<string, StaticEntity>();

  // 1. Seed verified Set 18 fallback + Set 19 ground-truth champions (active set wins on clean keys)
  for (const seedChamp of TFT18_CODEX_CHAMPIONS) {
    indexChampionIntoMap(champMap, seedChamp);
  }
  const luxBase = TFT18_CODEX_CHAMPIONS.find((c) => c.id === 'DA_Lux18_Base');
  if (luxBase) {
    for (const variant of [
      'da_lux18_blackthorn',
      'da_lux18_blossom',
      'da_18_lux_coven',
      'da_18_lux_elderwood',
      'da_18_lux_fae',
      'da_18_lux_inferno',
      'da_18_lux_moonbeam',
      'da_18_lux_primal',
      'da_18_lux_sunbeam',
    ]) {
      champMap.set(variant, luxBase);
    }
  }

  for (const set19Champ of SET19_CHAMPIONS) {
    indexChampionIntoMap(champMap, mapSet19DefToStaticEntity(set19Champ));
  }

  for (const [k, v] of buildTraitEntityMap([], ACTIVE_SET_ID).entries()) {
    traitMap.set(k, v);
  }
  if (ACTIVE_SET_ID !== 'TFT18') {
    for (const [k, v] of buildTraitEntityMap([], 'TFT18').entries()) {
      if (!traitMap.has(k)) traitMap.set(k, v);
    }
  }

  // 2. Overlay live Supabase `static_entities`
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const [champsRes, traitsRes, itemsRes] = await Promise.all([
        supabase
          .from('static_entities')
          .select('*')
          .eq('set_id', ACTIVE_SET_ID)
          .eq('entity_type', 'champion'),
        supabase
          .from('static_entities')
          .select('*')
          .eq('set_id', ACTIVE_SET_ID)
          .eq('entity_type', 'trait'),
        supabase
          .from('static_entities')
          .select('id, name, icon_url, cost, entity_type, mechanics')
          .eq('set_id', ACTIVE_SET_ID)
          .eq('entity_type', 'item')
          .limit(1000),
      ]);

      if (champsRes.data) {
        for (const c of champsRes.data as StaticEntity[]) {
          if (
            c.cost >= 1 &&
            c.cost <= 7 &&
            Array.isArray(c.traits) &&
            c.traits.length > 0 &&
            c.icon_url &&
            !c.icon_url.includes('placeholder') &&
            !/\.(tex|dds)$/i.test(c.icon_url)
          ) {
            indexChampionIntoMap(champMap, c);
          }
        }
      }

      if (traitsRes.data) {
        const builtTraits = buildTraitEntityMap(
          traitsRes.data as StaticEntity[],
          ACTIVE_SET_ID
        );
        for (const [k, v] of builtTraits.entries()) {
          traitMap.set(k, v);
        }
      }

      if (itemsRes.data) {
        itemMap = buildItemEntityMap(itemsRes.data as StaticEntity[]);
      }
    }
  } catch (err) {
    console.warn('[RiotClient] Warning loading static entities:', err);
  }

  staticEntityCache = {
    champions: champMap,
    traits: traitMap,
    items: itemMap,
    timestamp: now,
  };

  return staticEntityCache;
}

// ── In-Memory Match Cache (immutable match details) ─────────────────────────

const matchDetailCache = new Map<string, RiotMatchDto>();

export function clearInMemoryMatchDetailCache(): void {
  matchDetailCache.clear();
}

async function getMatchDetailWithCache(
  region: RegionCode,
  matchId: string
): Promise<RiotMatchDto | null> {
  if (matchDetailCache.has(matchId)) {
    return matchDetailCache.get(matchId)!;
  }

  try {
    const url = getMatchDetailUrl(region, matchId);
    const data = await riotApiRequest<RiotMatchDto>(url);
    if (data?.info?.participants) {
      if (matchDetailCache.size > 600) {
        const oldestKey = matchDetailCache.keys().next().value;
        if (oldestKey) matchDetailCache.delete(oldestKey);
      }
      matchDetailCache.set(matchId, data);
      return data;
    }
  } catch (err) {
    if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
      throw err;
    }
    console.warn(`[RiotClient] Failed to fetch match detail ${matchId}:`, err);
  }
  return null;
}

async function fetchMatchesBatched(
  region: RegionCode,
  matchIds: string[]
): Promise<Array<RiotMatchDto | null>> {
  const results: Array<RiotMatchDto | null> = new Array(matchIds.length).fill(null);

  for (let start = 0; start < matchIds.length; start += MATCH_FETCH_BATCH_SIZE) {
    const slice = matchIds.slice(start, start + MATCH_FETCH_BATCH_SIZE);
    const hadUncached = slice.some((id) => !matchDetailCache.has(id));
    const batchOut = await Promise.all(
      slice.map((id) => getMatchDetailWithCache(region, id))
    );
    for (let j = 0; j < batchOut.length; j++) {
      results[start + j] = batchOut[j];
    }
    if (hadUncached && start + MATCH_FETCH_BATCH_SIZE < matchIds.length) {
      await new Promise((r) => setTimeout(r, MATCH_BATCH_DELAY_MS));
    }
  }

  return results;
}

// ── Helper to resolve queue name & cost accurately ───────────────────────────

function getQueueNameVi(queueId: number, gameType?: string): string {
  switch (queueId) {
    case 1100:
      return 'Xếp Hạng TFT';
    case 1090:
      return 'Đấu Thường';
    case 1130:
      return 'Xúc Xắc Điên Cuồng';
    case 1160:
      return 'Cặp Đôi Hoàn Hảo';
    case 1170:
      return 'Kho Báu Choncc';
    case 1220:
      return 'Thử Thách Gà Máy (PvE)';
    case 6100:
    case 6110:
      return 'Tái Hiện Mùa Cũ';
    default:
      if (gameType && gameType.toLowerCase() === 'pairs') {
        return 'Cặp Đôi Hoàn Hảo';
      }
      return 'Trận Đấu TFT';
  }
}

function mapRiotRarityToCost(rarity?: number): number {
  if (typeof rarity !== 'number' || !Number.isFinite(rarity)) return 1;
  if (rarity <= 0) return 1;
  if (rarity === 1) return 2;
  if (rarity === 2) return 3;
  if (rarity === 4) return 4;
  if (rarity === 6) return 5;
  if (rarity >= 7) return 7;
  return Math.min(Math.max(rarity + 1, 1), 7);
}

interface ExtendedMatchInfo {
  tft_game_type?: string;
}

// ── Fetch Ranked League Entry (`tft-league-v1`) ────────────────────────────

async function fetchPlayerRankedInfo(
  region: RegionCode,
  puuid: string,
  summonerId?: string
): Promise<PlayerRankedInfo | null> {
  try {
    const byPuuidUrl = getLeagueByPuuidUrl(region, puuid);
    const entries = await riotApiRequest<RiotLeagueEntryDto[]>(byPuuidUrl);
    if (Array.isArray(entries) && entries.length > 0) {
      const rankedEntry =
        entries.find((e) => e.queueType === 'RANKED_TFT') || entries[0];
      return mapLeagueEntryToRankedInfo(rankedEntry);
    }
  } catch (err) {
    if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
      throw err;
    }
    if (!(err instanceof RiotApiError && err.status === 404)) {
      console.warn(
        `[RiotClient] League by-puuid lookup notice for ${puuid.slice(0, 12)}:`,
        err
      );
    }
  }

  if (summonerId) {
    try {
      const bySumUrl = getLeagueBySummonerUrl(region, summonerId);
      const entries = await riotApiRequest<RiotLeagueEntryDto[]>(bySumUrl);
      if (Array.isArray(entries) && entries.length > 0) {
        const rankedEntry =
          entries.find((e) => e.queueType === 'RANKED_TFT') || entries[0];
        return mapLeagueEntryToRankedInfo(rankedEntry);
      }
    } catch (err) {
      if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
        throw err;
      }
      // Ignore 404 when unranked
    }
  }

  return null;
}

// ── Fetch Player Profile (Uncached Core Worker) ─────────────────────────────

export async function fetchRawPlayerProfile(
  region: RegionCode,
  gameName: string,
  tagLine: string
): Promise<PlayerProfileData> {
  // 1. Riot Account-v1 lookup (enforces exact accountHost split: vn2 & kr -> asia, na1 -> americas, euw1 -> europe)
  const accountUrl = getAccountByRiotIdUrl(region, gameName, tagLine);
  let account: RiotAccountDto;

  try {
    account = await riotApiRequest<RiotAccountDto>(accountUrl);
  } catch (err: unknown) {
    if (err instanceof RiotApiError && err.status === 404) {
      throw new RiotApiError(
        404,
        'NOT_FOUND',
        `Không tìm thấy người chơi "${gameName.trim()}#${tagLine.trim()}" trên khu vực ${region.toUpperCase()}. Vui lòng kiểm tra lại Riot ID và Tag.`,
        accountUrl
      );
    }
    throw err;
  }

  const puuid = account.puuid;

  // 2. Parallel lookup: Summoner-v1 + Match IDs (last 20) + Static Entities
  const summonerPromise = riotApiRequest<RiotSummonerDto>(
    getSummonerByPuuidUrl(region, puuid)
  ).catch((err) => {
    if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
      throw err;
    }
    console.warn(`[RiotClient] Could not fetch summoner-v1 for ${puuid.slice(0, 12)}:`, err);
    return null;
  });

  const matchIdsPromise = riotApiRequest<string[]>(
    getMatchIdsByPuuidUrl(region, puuid, MATCH_HISTORY_COUNT)
  ).catch((err) => {
    if (
      err instanceof RiotApiError &&
      (err.status === 401 || err.status === 403 || err.status === 429)
    ) {
      throw err;
    }
    console.warn(`[RiotClient] Failed to fetch match IDs for ${puuid.slice(0, 12)}:`, err);
    return [] as string[];
  });

  const [sumData, matchIds, entityMaps] = await Promise.all([
    summonerPromise,
    matchIdsPromise,
    loadStaticEntityMaps(),
  ]);

  const profileIconId = sumData?.profileIconId || 3839;
  const summonerLevel = sumData?.summonerLevel || 1;
  const profileIconUrl = `https://ddragon.leagueoflegends.com/cdn/15.1.1/img/profileicon/${profileIconId}.png`;

  // Fetch Ranked info + 20 Match Details in parallel with controlled batching
  const [ranked, rawMatches] = await Promise.all([
    fetchPlayerRankedInfo(region, puuid, sumData?.id),
    fetchMatchesBatched(region, matchIds.slice(0, MATCH_HISTORY_COUNT)),
  ]);

  const { champions: champEntities, traits: traitEntities, items: itemEntities } = entityMaps;

  // 3. Process player match history with verified Riot `tft-match-v1` field mappings
  const detailedMatches: PlayerMatchDetail[] = [];

  for (let i = 0; i < rawMatches.length; i++) {
    const m = rawMatches[i];
    if (!m || !m.info || !m.info.participants) continue;

    const participant: RiotParticipantDto | undefined = m.info.participants.find(
      (p) => p.puuid === puuid
    );
    if (!participant) continue;

    // Map final board units
    const units: PlayerUnitMatch[] = (participant.units || []).map((u) => {
      const rawCharId = u.character_id || '';
      const cleanCharId = normalizeChampKey(rawCharId);

      const champEntity =
        champEntities.get(rawCharId) ||
        champEntities.get(rawCharId.toLowerCase()) ||
        champEntities.get(cleanCharId) ||
        (u.name ? champEntities.get(u.name.toLowerCase()) : undefined);

      const nameVi =
        champEntity?.name ||
        (cleanCharId ? cleanCharId.charAt(0).toUpperCase() + cleanCharId.slice(1) : 'Tướng');
      const nameEn =
        (champEntity as (StaticEntity & { name_en?: string }) | undefined)?.name_en ||
        champEntity?.mechanics?.name_en ||
        TFT18_CHAMPION_NAME_EN_BY_ID[champEntity?.id || rawCharId] ||
        TFT18_CHAMPION_NAME_EN_BY_ID[(champEntity?.id || rawCharId).toLowerCase()];

      const cost = champEntity?.cost || mapRiotRarityToCost(u.rarity);
      const iconUrl =
        champEntity?.icon_url ||
        'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png';

      const itemNames = u.itemNames || [];
      const itemUrls = itemNames.map((item) => {
        const resolved = resolveItemEntity(item, itemEntities);
        return resolved.icon_url;
      });

      return {
        characterId: rawCharId,
        nameVi,
        nameEn,
        cost,
        iconUrl,
        tier: u.tier || 1,
        itemNames,
        itemUrls,
      };
    });

    // Map active visible traits
    const traits: PlayerTraitMatch[] = (participant.traits || [])
      .filter((t) => t.num_units > 0 && t.style > 0 && !/uniquetrait/i.test(t.name))
      .map((t): PlayerTraitMatch | null => {
        const traitEntity = resolveTraitEntity(t.name, traitEntities);
        if (!traitEntity) return null;

        return {
          traitId: traitEntity.id,
          nameVi: traitEntity.name,
          numUnits: t.num_units,
          style: t.style,
          tierCurrent: t.tier_current,
          tierTotal: t.tier_total,
          iconUrl: traitEntity.icon_url,
        };
      })
      .filter((tr): tr is PlayerTraitMatch => tr !== null)
      .sort((a, b) => b.style - a.style || b.numUnits - a.numUnits);

    const queueId = m.info.queue_id ?? m.info.queueId ?? 1100;
    const gameType = (m.info as unknown as ExtendedMatchInfo).tft_game_type;
    const placement = Math.min(Math.max(Math.round(participant.placement || 8), 1), 8);
    const level = Math.max(1, Math.round(participant.level || 1));
    const goldLeft = Math.max(0, Math.round(participant.gold_left ?? 0));
    const lastRound = Math.max(1, Math.round(participant.last_round ?? 1));
    const stageFormatted = formatLastRoundToStage(lastRound, queueId);
    const totalDamageToPlayers = Math.max(
      0,
      Math.round(participant.total_damage_to_players ?? 0)
    );
    const playersEliminated = Math.max(
      0,
      Math.round(participant.players_eliminated ?? 0)
    );
    const timeEliminated = Math.max(
      0,
      Math.round(participant.time_eliminated ?? m.info.game_length ?? 0)
    );
    const isAbnormalEcon =
      units.length === 0 || (queueId !== 1220 && level <= 6 && goldLeft >= 100 && placement >= 6);

    detailedMatches.push({
      matchId: matchIds[i] || m.metadata?.match_id || `match-${i}`,
      gameDatetime: m.info.game_datetime,
      gameDuration: m.info.game_length,
      queueId,
      queueNameVi: getQueueNameVi(queueId, gameType),
      gameType,
      tftSetNumber: m.info.tft_set_number,
      gameVersion: m.info.game_version,
      placement,
      level,
      goldLeft,
      lastRound,
      stageFormatted,
      totalDamageToPlayers,
      playersEliminated,
      timeEliminated,
      isAbnormalEcon,
      augments: participant.augments || [],
      units,
      traits,
    });
  }

  // 4. Compute 5-axis Tactics.tools playstyle analysis + aggregate stats
  const playstyle = analyzePlaystyle(detailedMatches);

  const now = Date.now();

  return {
    puuid: account.puuid,
    gameName: account.gameName,
    tagLine: account.tagLine,
    region,
    profileIconId,
    profileIconUrl,
    summonerLevel,
    ranked,
    stats: {
      totalMatches: playstyle.summary.totalGames,
      avgPlacement: playstyle.summary.avgPlacement,
      top4Count: playstyle.summary.top4Count,
      top4Rate: playstyle.summary.top4Rate,
      winCount: playstyle.summary.winCount,
      winRate: playstyle.summary.winRate,
      recentPlacements: playstyle.recentTrend,
    },
    playstyle,
    matches: detailedMatches,
    cachedAt: now,
    expiresAt: now + PLAYER_CACHE_TTL_SECONDS * 1000,
    cacheSource: 'live',
  };
}

// ── 5-Minute Vercel Serverless-Safe Cache (`riot_api_cache` + memory) ────────

export interface CachedPlayerLookupOptions {
  bypassCache?: boolean;
  supabaseClient?: SupabaseCacheClient | null;
}

export async function getCachedPlayerProfile(
  region: RegionCode,
  gameName: string,
  tagLine: string,
  options: CachedPlayerLookupOptions = {}
): Promise<PlayerProfileData> {
  const cacheKey = buildPlayerCacheKey(region, gameName, tagLine);

  if (!options.bypassCache) {
    const cached = await getRiotCache<PlayerProfileData>(cacheKey, {
      supabaseClient: options.supabaseClient,
    });
    if (cached.hit) {
      // Ensure backward compatibility if an older cached row lacks `playstyle`
      const payload = cached.payload;
      const playstyle = payload.playstyle || analyzePlaystyle(payload.matches || []);
      return {
        ...payload,
        playstyle,
        expiresAt: cached.expiresAt,
        cacheSource: cached.source,
      };
    }
  }

  const freshData = await fetchRawPlayerProfile(region, gameName, tagLine);
  const { expiresAt } = await setRiotCache(
    cacheKey,
    freshData,
    PLAYER_CACHE_TTL_SECONDS,
    { supabaseClient: options.supabaseClient }
  );

  return {
    ...freshData,
    expiresAt,
    cacheSource: 'live',
  };
}
