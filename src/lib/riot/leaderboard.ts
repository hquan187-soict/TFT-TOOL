/**
 * TFT Tool — Challenger Leaderboard Engine (`GET /tft/league/v1/challenger`)
 *
 * Fetches Top 25 Challenger players for `vn2`, `kr`, `na1`, `euw1`,
 * resolves `gameName` / `tagLine` via `account-v1/accounts/by-puuid/{puuid}`,
 * and caches results for 30 minutes via `public.riot_api_cache` + in-memory fallback.
 */

import { RegionCode } from '@/types/tft';
import {
  ChallengerLeaderboardData,
  ChallengerLeaderboardEntry,
  RankCutoffTierInfo,
  RegionalRankCutoffs,
  RiotAccountDto,
  RiotChallengerLeagueItemDto,
  RiotChallengerLeagueListDto,
  RiotSummonerDto,
} from './types';
import {
  getAccountByPuuidUrl,
  getChallengerLeagueUrl,
  getGrandmasterLeagueUrl,
  getSummonerByIdUrl,
  RiotApiError,
  riotApiRequest,
} from './client';
import {
  buildLeaderboardCacheKey,
  getRiotCache,
  LEADERBOARD_CACHE_TTL_SECONDS,
  setRiotCache,
  SupabaseCacheClient,
} from './cache';

export const DEFAULT_LEADERBOARD_LIMIT = 25;
const RESOLVE_BATCH_SIZE = 5;
const RESOLVE_BATCH_DELAY_MS = 50;

const accountIdentityCache = new Map<
  string,
  { gameName: string; tagLine: string; expiresAt: number }
>();

export function clearLeaderboardIdentityCache(): void {
  accountIdentityCache.clear();
}

async function resolveAccountIdentity(
  region: RegionCode,
  entry: RiotChallengerLeagueItemDto,
  rank: number
): Promise<{ puuid: string; gameName: string; tagLine: string }> {
  let puuid = entry.puuid?.trim() || '';

  if (!puuid && entry.summonerId) {
    try {
      const sum = await riotApiRequest<RiotSummonerDto>(
        getSummonerByIdUrl(region, entry.summonerId),
        { retries: 1, maxRetryWaitSeconds: 2 }
      );
      puuid = sum.puuid || '';
    } catch (err) {
      if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
        throw err;
      }
    }
  }

  if (!puuid) {
    return {
      puuid: entry.summonerId || `challenger-${region}-${rank}`,
      gameName: `Thách Đấu #${rank}`,
      tagLine: region.toUpperCase(),
    };
  }

  const cached = accountIdentityCache.get(puuid);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return {
      puuid,
      gameName: cached.gameName,
      tagLine: cached.tagLine,
    };
  }

  try {
    const account = await riotApiRequest<RiotAccountDto>(
      getAccountByPuuidUrl(region, puuid),
      { retries: 1, maxRetryWaitSeconds: 2 }
    );
    const gameName = account.gameName || `Thách Đấu #${rank}`;
    const tagLine = account.tagLine || region.toUpperCase();

    if (accountIdentityCache.size > 500) {
      const oldestKey = accountIdentityCache.keys().next().value;
      if (oldestKey) accountIdentityCache.delete(oldestKey);
    }
    accountIdentityCache.set(puuid, {
      gameName,
      tagLine,
      expiresAt: now + 60 * 60 * 1000,
    });

    return { puuid, gameName, tagLine };
  } catch (err) {
    if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
      throw err;
    }
    return {
      puuid,
      gameName: `Thách Đấu #${rank}`,
      tagLine: region.toUpperCase(),
    };
  }
}

const CHALLENGER_MIN_LP_THRESHOLD = 500;
const GRANDMASTER_MIN_LP_THRESHOLD = 200;

function computeTierCutoff(
  entries: RiotChallengerLeagueItemDto[],
  minThreshold: number,
  isEstimated = false
): RankCutoffTierInfo {
  if (entries.length === 0) {
    return {
      cutoffLp: minThreshold,
      totalPlayers: 0,
      minThreshold,
      isEstimated: true,
    };
  }
  let lowestLp = Infinity;
  for (const entry of entries) {
    const lp = typeof entry.leaguePoints === 'number' ? entry.leaguePoints : 0;
    if (lp < lowestLp) {
      lowestLp = lp;
    }
  }
  const safeLowest = Number.isFinite(lowestLp) ? lowestLp : minThreshold;
  return {
    cutoffLp: Math.max(minThreshold, safeLowest),
    totalPlayers: entries.length,
    minThreshold,
    isEstimated,
  };
}

export async function fetchRawChallengerLeaderboard(
  region: RegionCode,
  limit: number = DEFAULT_LEADERBOARD_LIMIT
): Promise<ChallengerLeaderboardData> {
  const safeLimit = Math.min(Math.max(1, Math.round(limit)), DEFAULT_LEADERBOARD_LIMIT);
  const challengerUrl = getChallengerLeagueUrl(region);
  const grandmasterUrl = getGrandmasterLeagueUrl(region);

  // Serverless-safe: fetch ONLY /challenger and /grandmaster in parallel (never /master)
  const [league, gmResult] = await Promise.all([
    riotApiRequest<RiotChallengerLeagueListDto>(challengerUrl),
    riotApiRequest<RiotChallengerLeagueListDto>(grandmasterUrl, {
      retries: 1,
      maxRetryWaitSeconds: 2,
    }).catch((err: unknown) => {
      if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
        throw err;
      }
      return null;
    }),
  ]);

  const rawEntries = Array.isArray(league.entries) ? league.entries : [];
  const gmEntries = gmResult && Array.isArray(gmResult.entries) ? gmResult.entries : [];
  const useGrandmasterFallback = rawEntries.length === 0 && gmEntries.length > 0;
  const sourceEntries = useGrandmasterFallback ? gmEntries : rawEntries;
  const displayTier: 'CHALLENGER' | 'GRANDMASTER' = useGrandmasterFallback
    ? 'GRANDMASTER'
    : 'CHALLENGER';
  const entryTier = useGrandmasterFallback
    ? gmResult?.tier || 'GRANDMASTER'
    : league.tier || 'CHALLENGER';
  const sortedAll = [...sourceEntries].sort(
    (a, b) => (b.leaguePoints ?? 0) - (a.leaguePoints ?? 0)
  );
  const sortedTop = sortedAll.slice(0, safeLimit);

  const now = Date.now();
  const cutoffs: RegionalRankCutoffs = {
    challenger: computeTierCutoff(rawEntries, CHALLENGER_MIN_LP_THRESHOLD, false),
    grandmaster: computeTierCutoff(
      gmEntries,
      GRANDMASTER_MIN_LP_THRESHOLD,
      gmResult === null
    ),
    updatedAt: now,
  };

  const resolvedEntries: ChallengerLeaderboardEntry[] = [];

  for (let start = 0; start < sortedTop.length; start += RESOLVE_BATCH_SIZE) {
    const slice = sortedTop.slice(start, start + RESOLVE_BATCH_SIZE);
    const batch = await Promise.all(
      slice.map(async (entry, idx) => {
        const rank = start + idx + 1;
        const identity = await resolveAccountIdentity(region, entry, rank);
        const wins = Math.max(0, entry.wins ?? 0);
        const losses = Math.max(0, entry.losses ?? 0);
        const totalGames = wins + losses;
        const winRate =
          totalGames > 0 ? Number(((wins / totalGames) * 100).toFixed(1)) : 0;

        return {
          rank,
          puuid: identity.puuid,
          gameName: identity.gameName,
          tagLine: identity.tagLine,
          riotId: `${identity.gameName}#${identity.tagLine}`,
          tier: entryTier,
          leaguePoints: Math.max(0, entry.leaguePoints ?? 0),
          wins,
          losses,
          totalGames,
          winRate,
          hotStreak: Boolean(entry.hotStreak),
          veteran: Boolean(entry.veteran),
          freshBlood: Boolean(entry.freshBlood),
        };
      })
    );

    resolvedEntries.push(...batch);

    if (start + RESOLVE_BATCH_SIZE < sortedTop.length) {
      await new Promise((r) => setTimeout(r, RESOLVE_BATCH_DELAY_MS));
    }
  }

  return {
    region,
    tier: entryTier,
    displayTier,
    leagueName: useGrandmasterFallback
      ? gmResult?.name || `${region.toUpperCase()} Grandmaster`
      : league.name || `${region.toUpperCase()} Challenger`,
    totalChallengers: rawEntries.length,
    cutoffs,
    entries: resolvedEntries,
    cachedAt: now,
    expiresAt: now + LEADERBOARD_CACHE_TTL_SECONDS * 1000,
    cacheSource: 'live',
  };
}

export interface CachedLeaderboardOptions {
  limit?: number;
  bypassCache?: boolean;
  supabaseClient?: SupabaseCacheClient | null;
}

export type CachedLeaderboardResult = ChallengerLeaderboardData & {
  stale?: boolean;
  notice?: string;
};

const STALE_RIOT_KEY_NOTICE =
  'Riot API Key đã hết hạn (403) — đang hiển thị dữ liệu cache gần nhất.';
const EXPIRED_RIOT_KEY_NO_CACHE_ERROR =
  'Riot API Key đã hết hạn (403) và chưa có dữ liệu cache. Vui lòng cập nhật key mới trong /admin.';

export async function getCachedChallengerLeaderboard(
  region: RegionCode,
  options: CachedLeaderboardOptions = {}
): Promise<CachedLeaderboardResult> {
  const safeLimit = Math.min(
    Math.max(1, Math.round(options.limit ?? DEFAULT_LEADERBOARD_LIMIT)),
    DEFAULT_LEADERBOARD_LIMIT
  );
  const cacheKey = buildLeaderboardCacheKey(region, safeLimit);

  if (!options.bypassCache) {
    const cached = await getRiotCache<ChallengerLeaderboardData>(cacheKey, {
      allowExpired: true,
      supabaseClient: options.supabaseClient,
    });
    if (cached.hit && !cached.isExpired && cached.payload.cutoffs) {
      return {
        ...cached.payload,
        expiresAt: cached.expiresAt,
        cacheSource: cached.source,
      };
    }
  }

  try {
    const fresh = await fetchRawChallengerLeaderboard(region, safeLimit);
    const { expiresAt } = await setRiotCache(
      cacheKey,
      fresh,
      LEADERBOARD_CACHE_TTL_SECONDS,
      { supabaseClient: options.supabaseClient }
    );

    return {
      ...fresh,
      expiresAt,
      cacheSource: 'live',
    };
  } catch (err: unknown) {
    if (err instanceof RiotApiError && (err.status === 401 || err.status === 403)) {
      const staleCached = await getRiotCache<ChallengerLeaderboardData>(cacheKey, {
        allowExpired: true,
        supabaseClient: options.supabaseClient,
      });

      if (
        staleCached.hit &&
        staleCached.payload &&
        Array.isArray(staleCached.payload.entries)
      ) {
        return {
          ...staleCached.payload,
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
