/**
 * TFT Tool — Riot API Client & Player Telemetry Engine
 *
 * Implements:
 * - Sanitized RIOT_API_KEY reading (strips whitespace & surrounding quotes)
 * - Exact multi-region routing split (`account-v1` vs `tft-match-v1` vs platform)
 * - Clean UTF-8 `encodeURIComponent` for Vietnamese diacritics (`Tên#VN2`)
 * - Honest HTTP error classification (400 / 401 / 403 / 404 / 429 with Retry-After)
 * - Exact `tft-match-v1` field mapping (`gold_left`, `last_round`, `level`, `placement`,
 *   `players_eliminated`, `total_damage_to_players`, `time_eliminated`)
 * - 5-axis Tactics.tools Playstyle Analysis (`analyzePlaystyle`)
 * - Vercel serverless-safe 5-minute cache (`public.riot_api_cache` + in-memory fallback)
 */

import { getReleaseForDay } from '@/lib/config/set';
import { findSetEquipment } from '@/lib/data/catalog/equipment';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { RegionCode, RiotMatchDto, RiotParticipantDto, StaticEntity } from '@/types/tft';
import {
  PlayerProfileData,
  PlayerMatchDetail,
  PlayerUnitMatch,
  PlayerUnitItemMatch,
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
import { getActiveRiotApiKey, recordRiotKeyStatus } from './riot-key-resolver';
import { analyzePlaystyle } from '@/lib/player/playstyle-analyzer';
import { resolveItemEntity, buildItemEntityMap } from '@/lib/adapters/item-resolver';
import { buildTraitEntityMap, resolveTraitEntity } from '@/lib/adapters/trait-resolver';
import {
  TFT18_CODEX_CHAMPIONS,
  TFT18_CODEX_TRAITS,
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
export const PLAYER_PROFILE_SCHEMA_VERSION = 2;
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

export function getGrandmasterLeagueUrl(region: RegionCode): string {
  const route = getRegionRoute(region);
  return `https://${route.platformHost}/tft/league/v1/grandmaster`;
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

const RIOT_HEALTH_200_THROTTLE_MS = 60_000;
let lastRecorded200At = 0;

export async function riotApiRequest<T>(
  url: string,
  options: RiotRequestOptions = {}
): Promise<T> {
  const retries = options.retries ?? 2;
  const maxRetryWaitSeconds = options.maxRetryWaitSeconds ?? 3;
  const apiKey = await getActiveRiotApiKey();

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
    signal: AbortSignal.timeout(8000),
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
      await recordRiotKeyStatus(401, 'Riot API key expired');
      throw new RiotApiError(
        401,
        'INVALID_API_KEY',
        'RIOT_API_KEY bị thiếu hoặc sai định dạng (HTTP 401).',
        url
      );
    }

    if (res.status === 403) {
      console.error(`[RiotAPI] HTTP 403 Forbidden on URL: ${url}`);
      await recordRiotKeyStatus(403, 'Riot API key expired');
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

  const parsed = (await res.json()) as T;
  const nowMs = Date.now();
  if (nowMs - lastRecorded200At >= RIOT_HEALTH_200_THROTTLE_MS) {
    lastRecorded200At = nowMs;
    await recordRiotKeyStatus(200);
  }

  return parsed;
}

// ── Set & Patch Extraction + Cache Staleness Validation ─────────────────────

export interface ParsedMatchSetInfo {
  tftSetNumber?: number;
  tftSetCoreName?: string;
  parsedPatch?: string;
}

/**
 * Extracts verified TFT Set number and set-matched patch string from Riot Match-v1 `info`.
 *
 * Ignore mismatched LoL versions. For masked versions use only a dated release for the same set.
 */
export function parseTftMatchSetAndPatch(info: {
  tft_set_number?: number;
  tft_set_core_name?: string;
  game_version?: string;
  game_datetime?: number;
  units?: Array<{ character_id?: string }>;
}): ParsedMatchSetInfo {
  const coreName =
    typeof info.tft_set_core_name === 'string' && info.tft_set_core_name.trim()
      ? info.tft_set_core_name.trim()
      : undefined;

  let tftSetNumber: number | undefined;
  if (
    typeof info.tft_set_number === 'number' &&
    Number.isFinite(info.tft_set_number) &&
    info.tft_set_number > 0
  ) {
    tftSetNumber = Math.round(info.tft_set_number);
  } else if (coreName) {
    const coreMatch = coreName.match(/set(\d{1,2})/i);
    if (coreMatch) {
      const parsed = parseInt(coreMatch[1], 10);
      if (Number.isFinite(parsed) && parsed > 0) tftSetNumber = parsed;
    }
  }

  if (tftSetNumber === undefined && Array.isArray(info.units)) {
    for (const u of info.units) {
      const cid = u.character_id || '';
      const mSet = cid.match(/^(?:tft|da_)(\d{1,2})_/i) || cid.match(/^da_[a-z]+(\d{2})(?:_|$)/i);
      if (mSet) {
        const parsed = parseInt(mSet[1], 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          tftSetNumber = parsed;
          break;
        }
      }
    }
  }

  let parsedPatch: string | undefined;
  const rawVersion = typeof info.game_version === 'string' ? info.game_version.trim() : '';
  if (rawVersion && !rawVersion.includes('?')) {
    const verMatch = rawVersion.match(/(?:version|release|patch)?\s*\b(\d{1,2})\.(\d{1,2})([B-Z]?)(?:\.\d+)?\b/i);
    if (verMatch) {
      const major = parseInt(verMatch[1], 10);
      const minor = parseInt(verMatch[2], 10);
      if (
        Number.isFinite(major) &&
        Number.isFinite(minor) &&
        tftSetNumber !== undefined &&
        major === tftSetNumber
      ) {
        parsedPatch = `${major}.${minor}${verMatch[3].toUpperCase()}`;
      }
    }
  }

  if (tftSetNumber && info.game_datetime) {
    const time = new Date(info.game_datetime);
    const release = Number.isFinite(time.getTime())
      ? getReleaseForDay(`TFT${tftSetNumber}`, time.toISOString().slice(0, 10)) : undefined;
    const masked = /^TFT Unreal Version \?(?:\.\?)+$/i.test(rawVersion);
    if (release && (masked || parsedPatch === release.basePatch)) parsedPatch = release.label;
  }

  return {
    tftSetNumber,
    tftSetCoreName: coreName,
    parsedPatch,
  };
}

/**
 * Defensive validator for cached `PlayerProfileData` rows (`riot_api_cache` / memory).
 * Treats legacy v1 rows, rows lacking `tftSetNumber`, or unverified all-zero damage/KO
 * rows (`hasCombatTelemetry !== false`) as stale so they are refetched cleanly.
 */
export function isCachedPlayerProfileStale(
  payload: PlayerProfileData | null | undefined
): boolean {
  if (!payload || !Array.isArray(payload.matches)) return true;
  if (payload.schemaVersion !== PLAYER_PROFILE_SCHEMA_VERSION) return true;
  if (!payload.playstyle || !payload.playstyle.summary) return true;

  if (payload.matches.length > 0) {
    const missingSetNumber = payload.matches.some(
      (m) => typeof m.tftSetNumber !== 'number' || !Number.isFinite(m.tftSetNumber)
    );
    if (missingSetNumber) return true;

    // If every match has 0 damage & 0 eliminations and was NOT explicitly verified
    // against Riot's lobby payload (`hasCombatTelemetry === false`), treat as stale.
    const unverifiedAllZeroTelemetry = payload.matches.every(
      (m) =>
        (m.totalDamageToPlayers || 0) === 0 &&
        (m.playersEliminated || 0) === 0 &&
        m.hasCombatTelemetry !== false
    );
    if (unverifiedAllZeroTelemetry) return true;
  }

  return false;
}

// ── Static Entity Enrichment Cache (Set-Partitioned: Set 18 + Set 19) ───────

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

function humanizeUnknownSlug(raw: string, fallback: string = 'Tướng'): string {
  const cleaned = raw
    .trim()
    .replace(/^tft\d+_/i, '')
    .replace(/^tft_/i, '')
    .replace(/^da_\d+_/i, '')
    .replace(/^da_/i, '')
    .replace(/_ad$|_ap$|_base$|small$/i, '')
    .replace(/\d+$/, '')
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
  if (!cleaned) return fallback;
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function indexChampionIntoMap(map: Map<string, StaticEntity>, c: StaticEntity): void {
  if (!c.id) return;
  const rawId = c.id.toLowerCase();
  const cleanId = normalizeChampKey(rawId);
  map.set(c.id, c);
  map.set(rawId, c);
  if (cleanId) {
    map.set(cleanId, c);
    if (c.set_id === 'TFT18') {
      map.set(`tft18_${cleanId}`, c);
      map.set(`da_18_${cleanId}`, c);
      map.set(`da_${cleanId}18`, c);
    } else if (c.set_id === 'TFT19') {
      map.set(`tft19_${cleanId}`, c);
    }
  }
  if (c.name) map.set(c.name.toLowerCase(), c);
  const nameEn = c.name_en || c.mechanics?.name_en;
  if (nameEn) map.set(nameEn.toLowerCase(), c);
}

function mapSet19DefToStaticEntity(def: (typeof SET19_CHAMPIONS)[number]): StaticEntity {
  return {
    id: def.id,
    set_id: 'TFT19',
    entity_type: 'champion',
    name: def.name,
    name_en: def.nameEn,
    icon_url: getSet19UnitArt(def.id) ?? def.icon,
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

const DA_ARTIFACT_CANONICAL_ID_MAP: Record<string, string> = {
  mogulsmail: 'TFT7_Item_ShimmerscaleMogulsMailRevival',
  gamblersblade: 'TFT7_Item_ShimmerscaleGamblersBladeRevival',
  zhonyasparadox: 'TFT4_Item_OrnnZhonyasParadox',
  manazane: 'TFT4_Item_OrnnMuramana',
  muramana: 'TFT4_Item_OrnnMuramana',
  infinityforce: 'TFT4_Item_OrnnInfinityForce',
  trickstersglass: 'TFT9_Item_OrnnTrickstersGlass',
  eternalwinter: 'TFT4_Item_OrnnEternalWinter',
  hullbreaker: 'TFT9_Item_OrnnHullbreaker',
  hullcrusher: 'TFT9_Item_OrnnHullbreaker',
  thecollector: 'TFT4_Item_OrnnTheCollector',
  goldcollector: 'TFT4_Item_OrnnTheCollector',
  lichbane: 'TFT_Item_Artifact_LichBane',
  forbiddenidol: 'TFT_Item_Artifact_ForbiddenIdol',
  seekersarmguard: 'TFT_Item_Artifact_SeekersArmguard',
  statikkshiv: 'TFT_Item_Artifact_StatikkShiv',
  stattikshiv: 'TFT_Item_Artifact_StatikkShiv',
  witsend: 'TFT_Item_Artifact_WitsEnd',
  horizonfocus: 'TFT_Item_Artifact_HorizonFocus',
  snipersfocus: 'TFT_Item_Artifact_HorizonFocus',
  fishbones: 'TFT_Item_Artifact_Fishbones',
  lightshieldcrest: 'TFT_Item_Artifact_LightshieldCrest',
  ludenstempest: 'TFT_Item_Artifact_LudensTempest',
  mittens: 'TFT_Item_Artifact_Mittens',
  silvermeredawn: 'TFT_Item_Artifact_SilvermereDawn',
  talismanofascension: 'TFT_Item_Artifact_TalismanOfAscension',
  blightingjewel: 'TFT_Item_Artifact_BlightingJewel',
  innervatinglocket: 'TFT_Item_Artifact_InnervatingLocket',
  navoriflickerblades: 'TFT_Item_Artifact_NavoriFlickerblades',
  flickerblade: 'TFT_Item_Artifact_NavoriFlickerblades',
  rapidfirecannon: 'TFT_Item_Artifact_RapidFirecannon',
  titanichydra: 'TFT_Item_Artifact_TitanicHydra',
  dawncore: 'TFT_Item_Artifact_Dawncore',
  aegisofdawn: 'TFT_Item_Artifact_AegisOfDawn',
  aegisofdusk: 'TFT_Item_Artifact_AegisOfDusk',
  hellfirehatchet: 'TFT_Item_Artifact_HellfireHatchet',
  witheringrelic: 'TFT_Item_Artifact_WitheringRelic',
  theindomitable: 'TFT_Item_Artifact_TheIndomitable',
  eternalpact: 'TFT16_Artifact_EternalPact',
  voidgauntlet: 'TFT16_Artifact_VoidGauntlet',
};

function buildSet18TraitEntities(): StaticEntity[] {
  const entities: StaticEntity[] = TFT18_CODEX_TRAITS.map((tr) => ({
    id: tr.id,
    set_id: 'TFT18',
    entity_type: 'trait',
    name: tr.name,
    name_en: tr.nameEn,
    icon_url: tr.icon_url,
    cost: 0,
    traits: [tr.name],
    stats: {
      breakpoints: tr.breakpoints,
      descriptionVi: tr.descriptionVi,
    },
    mechanics: {
      type: 'standard',
      ...(tr.nameEn ? { name_en: tr.nameEn } : {}),
      desc_vi: tr.descriptionVi,
    },
  }));

  // Ensure DA_18_Eclipse also carries its English localization
  entities.push({
    id: 'DA_18_Eclipse',
    set_id: 'TFT18',
    entity_type: 'trait',
    name: 'Thiên Thực',
    name_en: 'Eclipse',
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_eclipse.png',
    cost: 0,
    traits: ['Thiên Thực'],
    stats: {},
    mechanics: {
      type: 'standard',
      name_en: 'Eclipse',
    },
  });

  return entities;
}

export interface StaticEntityMaps {
  set18Champions: Map<string, StaticEntity>;
  set19Champions: Map<string, StaticEntity>;
  champions: Map<string, StaticEntity>;
  set18Traits: Map<string, StaticEntity>;
  set19Traits: Map<string, StaticEntity>;
  traits: Map<string, StaticEntity>;
  items: Map<string, StaticEntity>;
}

let staticEntityCache: (StaticEntityMaps & { timestamp: number }) | null = null;

export async function loadStaticEntityMaps(): Promise<StaticEntityMaps> {
  const now = Date.now();
  if (staticEntityCache && now - staticEntityCache.timestamp < 10 * 60 * 1000) {
    return staticEntityCache;
  }

  const set18ChampMap = new Map<string, StaticEntity>();
  const set19ChampMap = new Map<string, StaticEntity>();
  const mergedChampMap = new Map<string, StaticEntity>();
  let itemMap = new Map<string, StaticEntity>();

  // 1a. Seed verified Set 18 codex champions into dedicated Set 18 map
  for (const seedChamp of TFT18_CODEX_CHAMPIONS) {
    const enName =
      TFT18_CHAMPION_NAME_EN_BY_ID[seedChamp.id] ||
      TFT18_CHAMPION_NAME_EN_BY_ID[seedChamp.id.toLowerCase()] ||
      seedChamp.name;
    const enrichedSeed: StaticEntity = {
      ...seedChamp,
      name_en: enName,
      mechanics: {
        ...seedChamp.mechanics,
        name_en: enName,
      },
    };
    indexChampionIntoMap(set18ChampMap, enrichedSeed);
    indexChampionIntoMap(mergedChampMap, enrichedSeed);
  }

  // Register Set 18 AD/AP/elemental/jungle variant aliases explicitly
  const set18VariantAliases: Array<[string, string]> = [
    ['da_18_akali_ap', 'DA_18_Akali_AD'],
    ['da_18_akali', 'DA_18_Akali_AD'],
    ['da_18_masteryi_ap', 'DA_18_MasterYi_AD'],
    ['da_18_masteryi', 'DA_18_MasterYi_AD'],
    ['da_gromp18_ad', 'DA_Gromp18_AP'],
    ['da_gromp18', 'DA_Gromp18_AP'],
    ['da_kogmaw18_ap', 'DA_KogMaw18_AD'],
    ['da_kogmaw18', 'DA_KogMaw18_AD'],
    ['da_nidalee18_ad', 'DA_Nidalee18_AP'],
    ['da_nidalee18', 'DA_Nidalee18_AP'],
    ['da_krug18small', 'DA_Krug18'],
    ['da_18_raptor', 'DA_CrimsonRaptor18'],
    ['da_raptor18', 'DA_CrimsonRaptor18'],
    ['da_lux18_blackthorn', 'DA_Lux18_Base'],
    ['da_lux18_blossom', 'DA_Lux18_Base'],
    ['da_lux18_lunar', 'DA_Lux18_Base'],
    ['da_lux18_solar', 'DA_Lux18_Base'],
    ['da_18_lux_coven', 'DA_Lux18_Base'],
    ['da_18_lux_elderwood', 'DA_Lux18_Base'],
    ['da_18_lux_fae', 'DA_Lux18_Base'],
    ['da_18_lux_inferno', 'DA_Lux18_Base'],
    ['da_18_lux_moonbeam', 'DA_Lux18_Base'],
    ['da_18_lux_primal', 'DA_Lux18_Base'],
    ['da_18_lux_sunbeam', 'DA_Lux18_Base'],
  ];
  for (const [alias, canonicalId] of set18VariantAliases) {
    const target = set18ChampMap.get(canonicalId);
    if (target) {
      set18ChampMap.set(alias, target);
      mergedChampMap.set(alias, target);
    }
  }

  // 1b. Seed Set 19 ground-truth champions into dedicated Set 19 map
  for (const set19Champ of SET19_CHAMPIONS) {
    const entity = mapSet19DefToStaticEntity(set19Champ);
    indexChampionIntoMap(set19ChampMap, entity);
    indexChampionIntoMap(mergedChampMap, entity);
  }

  // 1c. Build dedicated Set 18 and Set 19 trait maps (with VI + EN + HTTP 200 icons)
  const set18TraitMap = buildTraitEntityMap(buildSet18TraitEntities(), 'TFT18');
  const set19TraitMap = buildTraitEntityMap([], ACTIVE_SET_ID);
  const mergedTraitMap = new Map<string, StaticEntity>(set19TraitMap);
  for (const [k, v] of set18TraitMap.entries()) {
    if (!mergedTraitMap.has(k)) mergedTraitMap.set(k, v);
  }

  // 2. Overlay live Supabase `static_entities` onto active set maps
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
        const targetChampMap = ACTIVE_SET_ID.toUpperCase().includes('18')
          ? set18ChampMap
          : set19ChampMap;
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
            indexChampionIntoMap(targetChampMap, c);
            indexChampionIntoMap(mergedChampMap, c);
          }
        }
      }

      if (traitsRes.data) {
        const builtTraits = buildTraitEntityMap(
          traitsRes.data as StaticEntity[],
          ACTIVE_SET_ID
        );
        const targetTraitMap = ACTIVE_SET_ID.toUpperCase().includes('18')
          ? set18TraitMap
          : set19TraitMap;
        for (const [k, v] of builtTraits.entries()) {
          targetTraitMap.set(k, v);
          mergedTraitMap.set(k, v);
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
    set18Champions: set18ChampMap,
    set19Champions: set19ChampMap,
    champions: mergedChampMap,
    set18Traits: set18TraitMap,
    set19Traits: set19TraitMap,
    traits: mergedTraitMap,
    items: itemMap,
    timestamp: now,
  };

  return staticEntityCache;
}

/**
 * Resolves a unit's `character_id` using set-partitioned maps so Set 18 units
 * (`DA_*`, `TFT18_*`, AD/AP/Lux/Jungle variants) never collide with Set 19 units.
 */
export function resolveMatchUnitEntity(
  rawCharId: string,
  rawName: string | undefined,
  tftSetNumber: number | undefined,
  maps: StaticEntityMaps
): StaticEntity | undefined {
  const lower = rawCharId.trim().toLowerCase();
  const clean = normalizeChampKey(rawCharId);
  const isSet18 =
    tftSetNumber === 18 ||
    /^da_/i.test(rawCharId) ||
    /^tft18_/i.test(rawCharId);

  const primary = isSet18 ? maps.set18Champions : maps.set19Champions;
  const secondary = isSet18 ? maps.set19Champions : maps.set18Champions;

  const lookupIn = (map: Map<string, StaticEntity>): StaticEntity | undefined => {
    const direct =
      map.get(rawCharId) ||
      map.get(lower) ||
      (clean ? map.get(clean) : undefined) ||
      (rawName ? map.get(rawName.trim().toLowerCase()) : undefined);
    if (direct) return direct;

    // Handle any dynamic Set 18 Lux elemental variant (`DA_Lux18_*` / `DA_18_Lux_*`)
    if (/^da_(?:18_)?lux/i.test(lower)) {
      return map.get('DA_Lux18_Base') || map.get('lux');
    }
    return undefined;
  };

  return lookupIn(primary) || lookupIn(secondary);
}

/**
 * Resolves a match trait cleanly against set-partitioned trait maps so Set 18 traits
 * (e.g. `DA_18_Slayer` -> `Tàn Phá` / `Ravager`) never collide with Set 19 (`Đồ Tể`).
 */
export function resolveMatchTraitEntity(
  rawTraitName: string,
  tftSetNumber: number | undefined,
  maps: StaticEntityMaps
): StaticEntity | null {
  const isSet18 =
    tftSetNumber === 18 ||
    /^da_/i.test(rawTraitName) ||
    /^tft18_/i.test(rawTraitName);

  const primary = isSet18 ? maps.set18Traits : maps.set19Traits;
  const secondary = isSet18 ? maps.set19Traits : maps.set18Traits;

  return (
    resolveTraitEntity(rawTraitName, primary) ??
    resolveTraitEntity(rawTraitName, secondary)
  );
}

/**
 * Resolves a Riot Match-v1 unit item into a canonical ID, localized VI/EN name, and
 * verified HTTP 200 icon URL — handling Set 18 Emblems (`DA_18_Emblem*`), Unreal
 * Artifacts (`DA_Artifact_*`), Radiant items (`DA_*Radiant`), and standard/Set 19 items.
 */
export function resolveMatchItem(
  rawItem: string,
  tftSetNumber: number | undefined,
  maps: StaticEntityMaps
): PlayerUnitItemMatch {
  const trimmed = rawItem.trim();
  const equipment = tftSetNumber === 19 ? findSetEquipment('TFT19', trimmed) : undefined;
  if (equipment) {
    return {
      id: equipment.id,
      nameVi: equipment.name,
      nameEn: equipment.name_en || equipment.name,
      iconUrl: equipment.icon_url,
    };
  }

  // 1. Set 18 Emblems (`DA_18_EmblemElderwood`, `DA_18_EmblemBrawler`, `DA_18_EmblemFloraFatalis`, etc.)
  const set18EmblemMatch =
    trimmed.match(/^da_18_emblem_?([a-z0-9_]+)$/i) ||
    trimmed.match(/^da_emblem_?([a-z0-9_]+?)18$/i) ||
    trimmed.match(/^tft18_(?:item_)?([a-z0-9_]+?)emblem(?:item)?$/i) ||
    (tftSetNumber === 18
      ? trimmed.match(/^(?:da_)?(?:18_)?(?:emblem_?([a-z0-9_]+)|([a-z0-9_]+?)emblem(?:item)?)$/i)
      : null);

  if (set18EmblemMatch) {
    const traitSlug = (set18EmblemMatch[1] || set18EmblemMatch[2] || '').trim();
    if (traitSlug) {
      const set18Trait = resolveTraitEntity(traitSlug, maps.set18Traits);
      if (set18Trait) {
        const traitEn =
          set18Trait.name_en ||
          set18Trait.mechanics?.name_en ||
          humanizeUnknownSlug(traitSlug, set18Trait.name);
        return {
          id: trimmed,
          nameVi: `Ấn ${set18Trait.name}`,
          nameEn: `${traitEn} Emblem`,
          iconUrl: set18Trait.icon_url,
          isSet18Emblem: true,
        };
      }
    }
  }

  // 2. Riot Unreal Artifacts (`DA_Artifact_ZhonyasParadox`, `DA_Artifact_MogulsMail`, `DA_Artifact_Manazane`, etc.)
  const daArtifactMatch = trimmed.match(/^da_artifact_([a-z0-9_]+)$/i);
  if (daArtifactMatch) {
    const artifactKey = daArtifactMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '');
    const canonicalArtifactId =
      DA_ARTIFACT_CANONICAL_ID_MAP[artifactKey] || `TFT_Item_Artifact_${daArtifactMatch[1]}`;
    const resolved = resolveItemEntity(canonicalArtifactId, maps.items);
    return {
      id: canonicalArtifactId,
      nameVi: resolved.name,
      nameEn:
        resolved.name_en ||
        resolved.mechanics?.name_en ||
        humanizeUnknownSlug(daArtifactMatch[1], resolved.name),
      iconUrl: resolved.icon_url,
    };
  }

  // 3. Radiant items (`DA_StrikersFlailRadiant`, `TFT5_Item_GuinsoosRagebladeRadiant`, etc.)
  if (/radiant$/i.test(trimmed)) {
    const baseRaw = trimmed
      .replace(/radiant$/i, '')
      .replace(/^da_(?:18_)?/i, 'TFT_Item_')
      .replace(/^tft5_item_/i, 'TFT_Item_');
    const resolvedBase = resolveItemEntity(baseRaw, maps.items);
    const baseEn =
      resolvedBase.name_en ||
      resolvedBase.mechanics?.name_en ||
      humanizeUnknownSlug(baseRaw, resolvedBase.name);
    return {
      id: resolvedBase.id || baseRaw,
      nameVi: `${resolvedBase.name} (Ánh Sáng)`,
      nameEn: `Radiant ${baseEn}`,
      iconUrl: resolvedBase.icon_url,
      isRadiant: true,
    };
  }

  // 4. Standard items & Set 19 emblems
  const resolved = resolveItemEntity(trimmed, maps.items);
  return {
    id: resolved.id || trimmed,
    nameVi: resolved.name,
    nameEn:
      resolved.name_en ||
      resolved.mechanics?.name_en ||
      humanizeUnknownSlug(trimmed, resolved.name),
    iconUrl: resolved.icon_url,
  };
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

interface ExtendedParticipantTelemetry extends RiotParticipantDto {
  totalDamageToPlayers?: number;
  playersEliminated?: number;
}

function extractFiniteNonNegativeInt(...candidates: Array<number | undefined>): number {
  for (const val of candidates) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Math.max(0, Math.round(val));
    }
  }
  return 0;
}

/**
 * Pure mapper converting a raw Riot Match-v1 payload for a specific `puuid` into
 * normalized `PlayerMatchDetail` with set-partitioned entity resolution, set/patch
 * extraction, and lobby-verified `hasCombatTelemetry`.
 */
export function mapRawRiotMatchToDetail(
  m: RiotMatchDto,
  puuid: string,
  matchIdFallback: string,
  entityMaps: StaticEntityMaps
): PlayerMatchDetail | null {
  if (!m || !m.info || !Array.isArray(m.info.participants)) return null;

  const participant = m.info.participants.find(
    (p) => p.puuid === puuid
  ) as ExtendedParticipantTelemetry | undefined;
  if (!participant) return null;

  const setMeta = parseTftMatchSetAndPatch({
    tft_set_number: m.info.tft_set_number,
    tft_set_core_name: m.info.tft_set_core_name,
    game_version: m.info.game_version,
    game_datetime: m.info.game_datetime,
    units: participant.units,
  });

  // Detect at lobby level whether Riot populated damage/elimination telemetry for this match
  const hasCombatTelemetry = m.info.participants.some((p) => {
    const ext = p as ExtendedParticipantTelemetry;
    const dmg = extractFiniteNonNegativeInt(
      ext.total_damage_to_players,
      ext.totalDamageToPlayers
    );
    const elim = extractFiniteNonNegativeInt(
      ext.players_eliminated,
      ext.playersEliminated
    );
    return dmg > 0 || elim > 0;
  });

  // Map final board units with set-partitioned lookup (Set 18 vs Set 19)
  const units: PlayerUnitMatch[] = (participant.units || []).map((u) => {
    const rawCharId = u.character_id || '';
    const champEntity = resolveMatchUnitEntity(
      rawCharId,
      u.name,
      setMeta.tftSetNumber,
      entityMaps
    );

    const nameVi =
      champEntity?.name || humanizeUnknownSlug(rawCharId || u.name || '', 'Tướng');
    const nameEn =
      champEntity?.name_en ||
      champEntity?.mechanics?.name_en ||
      TFT18_CHAMPION_NAME_EN_BY_ID[champEntity?.id || rawCharId] ||
      TFT18_CHAMPION_NAME_EN_BY_ID[(champEntity?.id || rawCharId).toLowerCase()] ||
      humanizeUnknownSlug(rawCharId || u.name || '', nameVi);

    const cost = champEntity?.cost || mapRiotRarityToCost(u.rarity);
    const localIcon = setMeta.tftSetNumber === 19
      ? getSet19UnitArt(rawCharId) ?? getSet19UnitArt(champEntity?.id)
      : undefined;
    const iconUrl =
      localIcon || champEntity?.icon_url ||
      'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png';

    const resolvedItems: PlayerUnitItemMatch[] = (u.itemNames || []).map((rawItem) =>
      resolveMatchItem(rawItem, setMeta.tftSetNumber, entityMaps)
    );
    const itemNames = resolvedItems.map((it) => it.id);
    const itemUrls = resolvedItems.map((it) => it.iconUrl);

    return {
      characterId: rawCharId,
      nameVi,
      nameEn,
      cost,
      iconUrl,
      tier: u.tier || 1,
      itemNames,
      itemUrls,
      items: resolvedItems,
    };
  });

  // Map active visible traits with set-partitioned lookup (prevents Set 18 <-> Set 19 collisions)
  const traits: PlayerTraitMatch[] = (participant.traits || [])
    .filter((t) => t.num_units > 0 && t.style > 0 && !/uniquetrait/i.test(t.name))
    .map((t): PlayerTraitMatch | null => {
      const traitEntity = resolveMatchTraitEntity(
        t.name,
        setMeta.tftSetNumber,
        entityMaps
      );
      if (!traitEntity) return null;

      return {
        traitId: traitEntity.id,
        nameVi: traitEntity.name,
        nameEn: traitEntity.name_en || traitEntity.mechanics?.name_en,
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
  const totalDamageToPlayers = extractFiniteNonNegativeInt(
    participant.total_damage_to_players,
    participant.totalDamageToPlayers
  );
  const playersEliminated = extractFiniteNonNegativeInt(
    participant.players_eliminated,
    participant.playersEliminated
  );
  const timeEliminated = Math.max(
    0,
    Math.round(participant.time_eliminated ?? m.info.game_length ?? 0)
  );
  const isAbnormalEcon =
    units.length === 0 || (queueId !== 1220 && level <= 6 && goldLeft >= 100 && placement >= 6);

  return {
    matchId: matchIdFallback || m.metadata?.match_id || 'match-unknown',
    gameDatetime: m.info.game_datetime,
    gameDuration: m.info.game_length,
    queueId,
    queueNameVi: getQueueNameVi(queueId, gameType),
    gameType,
    tftSetNumber: setMeta.tftSetNumber,
    tftSetCoreName: setMeta.tftSetCoreName,
    gameVersion: m.info.game_version,
    parsedPatch: setMeta.parsedPatch,
    hasCombatTelemetry,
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
  };
}

// ── Fetch Player Profile (Uncached Core Worker) ─────────────────────────────

const DDRAGON_VERSION_CACHE_KEY = 'ddragon:versions:latest';
const DDRAGON_VERSION_TTL_SECONDS = 86_400;
const FALLBACK_DDRAGON_VERSION = '15.1.1';

async function getLatestDdragonVersion(): Promise<string> {
  try {
    const cached = await getRiotCache<string>(DDRAGON_VERSION_CACHE_KEY);
    if (cached.hit && typeof cached.payload === 'string' && cached.payload.trim()) {
      return cached.payload.trim();
    }
  } catch {
    // Ignore cache read error and fall back to network/default
  }

  try {
    const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json', {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const versions = (await res.json()) as unknown;
      if (Array.isArray(versions) && typeof versions[0] === 'string' && versions[0].trim()) {
        const latest = versions[0].trim();
        await setRiotCache(DDRAGON_VERSION_CACHE_KEY, latest, DDRAGON_VERSION_TTL_SECONDS).catch(() => {});
        return latest;
      }
    }
  } catch {
    // Fall back to pinned version on offline/timeout error
  }

  return FALLBACK_DDRAGON_VERSION;
}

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

  const [sumData, matchIds, entityMaps, ddragonVersion] = await Promise.all([
    summonerPromise,
    matchIdsPromise,
    loadStaticEntityMaps(),
    getLatestDdragonVersion(),
  ]);

  const profileIconId = sumData?.profileIconId || 3839;
  const summonerLevel = sumData?.summonerLevel || 1;
  const profileIconUrl = `https://ddragon.leagueoflegends.com/cdn/${ddragonVersion}/img/profileicon/${profileIconId}.png`;

  // Fetch Ranked info + 20 Match Details in parallel with controlled batching
  const [ranked, rawMatches] = await Promise.all([
    fetchPlayerRankedInfo(region, puuid, sumData?.id),
    fetchMatchesBatched(region, matchIds.slice(0, MATCH_HISTORY_COUNT)),
  ]);

  // 3. Process player match history with verified Riot `tft-match-v1` field mappings
  const detailedMatches: PlayerMatchDetail[] = [];

  for (let i = 0; i < rawMatches.length; i++) {
    const m = rawMatches[i];
    if (!m) continue;
    const mapped = mapRawRiotMatchToDetail(
      m,
      puuid,
      matchIds[i] || m.metadata?.match_id || `match-${i}`,
      entityMaps
    );
    if (mapped) {
      detailedMatches.push(mapped);
    }
  }

  // 4. Compute 5-axis Tactics.tools playstyle analysis + aggregate stats
  const playstyle = analyzePlaystyle(detailedMatches);

  const now = Date.now();

  return {
    schemaVersion: PLAYER_PROFILE_SCHEMA_VERSION,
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

export type CachedPlayerProfileResult = PlayerProfileData & {
  stale?: boolean;
  notice?: string;
};

const STALE_RIOT_KEY_NOTICE =
  'Riot API Key đã hết hạn (403) — đang hiển thị dữ liệu cache gần nhất.';
const EXPIRED_RIOT_KEY_NO_CACHE_ERROR =
  'Riot API Key đã hết hạn (403) và chưa có dữ liệu cache. Vui lòng cập nhật key mới trong /admin.';

export async function getCachedPlayerProfile(
  region: RegionCode,
  gameName: string,
  tagLine: string,
  options: CachedPlayerLookupOptions = {}
): Promise<CachedPlayerProfileResult> {
  const cacheKey = buildPlayerCacheKey(region, gameName, tagLine);

  if (!options.bypassCache) {
    const cached = await getRiotCache<PlayerProfileData>(cacheKey, {
      allowExpired: true,
      supabaseClient: options.supabaseClient,
    });
    if (cached.hit && !cached.isExpired && !isCachedPlayerProfileStale(cached.payload)) {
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

  try {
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
  } catch (err: unknown) {
    if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
      const staleCached = await getRiotCache<PlayerProfileData>(cacheKey, {
        allowExpired: true,
        supabaseClient: options.supabaseClient,
      });

      if (
        staleCached.hit &&
        staleCached.payload &&
        Array.isArray(staleCached.payload.matches)
      ) {
        const payload = staleCached.payload;
        const playstyle = payload.playstyle || analyzePlaystyle(payload.matches || []);
        return {
          ...payload,
          playstyle,
          expiresAt: staleCached.expiresAt,
          cacheSource: staleCached.source,
          stale: true,
          notice: STALE_RIOT_KEY_NOTICE,
        };
      }

      throw new RiotApiError(
        err.status,
        err.code,
        EXPIRED_RIOT_KEY_NO_CACHE_ERROR,
        err.url,
        err.retryAfterSeconds
      );
    }

    throw err;
  }
}
