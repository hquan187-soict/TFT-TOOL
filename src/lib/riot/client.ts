/**
 * TFT Tool — Riot API Client & Player Telemetry Engine
 *
 * Implements:
 * - Multi-region routing (VN2, KR, NA1, EUW1)
 * - Token-bucket batched fetching & HTTP 429 Retry-After backoff
 * - Account-v1 -> (TFT-Summoner-v1 + TFT-League-v1 + TFT-Match-v1 last 20 matches)
 * - Exact `last_round` -> TFT `Stage X-Y` conversion verified on live VN2 match payloads
 * - Mapping units, items & traits to verified Vietnamese CDragon static entities
 * - Next.js `unstable_cache` 5-minute Rate-Limit Shield
 */

import { unstable_cache } from 'next/cache';
import { RegionCode, RiotMatchDto, RiotParticipantDto, StaticEntity } from '@/types/tft';
import {
  PlayerProfileData,
  PlayerMatchDetail,
  PlayerUnitMatch,
  PlayerTraitMatch,
  PlayerRankedInfo,
  RiotLeagueEntryDto,
  RiotSummonerDto,
} from './types';
import { resolveItemEntity, buildItemEntityMap } from '@/lib/adapters/item-resolver';
import { buildTraitEntityMap, resolveTraitEntity } from '@/lib/adapters/trait-resolver';
import {
  TFT18_CODEX_CHAMPIONS,
  TFT18_CHAMPION_NAME_EN_BY_ID,
} from '@/lib/data/tft18-codex';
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
  const r = typeof lastRound === 'number' && Number.isFinite(lastRound) ? Math.max(1, Math.round(lastRound)) : 1;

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

// ── Rate-limited internal fetch ─────────────────────────────────────────────

async function riotApiRequest<T>(url: string, retries = 2): Promise<T> {
  const apiKey = (process.env.RIOT_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('Chưa cấu hình RIOT_API_KEY trong hệ thống.');
  }

  const res = await fetch(url, {
    headers: {
      'X-Riot-Token': apiKey,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('404: Không tìm thấy dữ liệu.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('Riot API Key đã hết hạn (sau 24h) hoặc không hợp lệ. Vui lòng lấy key mới tại developer.riotgames.com và cập nhật vào file .env');
    }
    if (res.status === 429) {
      if (retries > 0) {
        const retryAfter = res.headers.get('Retry-After');
        const waitMs = (retryAfter ? parseInt(retryAfter, 10) : 2) * 1000;
        await new Promise((r) => setTimeout(r, waitMs));
        return riotApiRequest<T>(url, retries - 1);
      }
      throw new Error('429: Hệ thống Riot API đang quá tải. Vui lòng thử lại sau.');
    }
    throw new Error(`Riot API HTTP ${res.status}: ${res.statusText}`);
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

  // 1. Seed verified CDragon Set 18 champions & traits as baseline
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
  for (const [k, v] of buildTraitEntityMap([], ACTIVE_SET_ID).entries()) {
    traitMap.set(k, v);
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

async function getMatchDetailWithCache(
  regionalHost: string,
  matchId: string
): Promise<RiotMatchDto | null> {
  if (matchDetailCache.has(matchId)) {
    return matchDetailCache.get(matchId)!;
  }

  try {
    const url = `https://${regionalHost}/tft/match/v1/matches/${matchId}`;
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
    console.warn(`[RiotClient] Failed to fetch match detail ${matchId}:`, err);
  }
  return null;
}

async function fetchMatchesBatched(
  regionalHost: string,
  matchIds: string[]
): Promise<Array<RiotMatchDto | null>> {
  const results: Array<RiotMatchDto | null> = new Array(matchIds.length).fill(null);

  for (let start = 0; start < matchIds.length; start += MATCH_FETCH_BATCH_SIZE) {
    const slice = matchIds.slice(start, start + MATCH_FETCH_BATCH_SIZE);
    const hadUncached = slice.some((id) => !matchDetailCache.has(id));
    const batchOut = await Promise.all(
      slice.map((id) => getMatchDetailWithCache(regionalHost, id))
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

// ── Helper to resolve queue name accurately ────────────────────────────────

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

interface ExtendedParticipantDto extends RiotParticipantDto {
  players_eliminated?: number;
  total_damage_to_players?: number;
  augments?: string[];
}

interface ExtendedMatchInfo {
  tft_game_type?: string;
}

// ── Fetch Ranked League Entry (`tft-league-v1`) ────────────────────────────

async function fetchPlayerRankedInfo(
  platformHost: string,
  puuid: string,
  summonerId?: string
): Promise<PlayerRankedInfo | null> {
  try {
    const byPuuidUrl = `https://${platformHost}/tft/league/v1/by-puuid/${encodeURIComponent(puuid)}`;
    const entries = await riotApiRequest<RiotLeagueEntryDto[]>(byPuuidUrl);
    if (Array.isArray(entries) && entries.length > 0) {
      const rankedEntry =
        entries.find((e) => e.queueType === 'RANKED_TFT') || entries[0];
      return mapLeagueEntryToRankedInfo(rankedEntry);
    }
  } catch (err) {
    console.warn(`[RiotClient] League by-puuid lookup notice for ${puuid.slice(0, 12)}:`, err);
  }

  if (summonerId) {
    try {
      const bySumUrl = `https://${platformHost}/tft/league/v1/entries/by-summoner/${encodeURIComponent(summonerId)}`;
      const entries = await riotApiRequest<RiotLeagueEntryDto[]>(bySumUrl);
      if (Array.isArray(entries) && entries.length > 0) {
        const rankedEntry =
          entries.find((e) => e.queueType === 'RANKED_TFT') || entries[0];
        return mapLeagueEntryToRankedInfo(rankedEntry);
      }
    } catch {
      // Ignore fallback error when unranked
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
  const route = REGION_ROUTES[region] || REGION_ROUTES.vn2;

  // 1. Riot Account-v1 lookup
  const accountUrl = `https://${route.accountHost}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  let account: { puuid: string; gameName: string; tagLine: string };

  try {
    account = await riotApiRequest<{ puuid: string; gameName: string; tagLine: string }>(accountUrl);
  } catch (err: unknown) {
    const msg = (err as Error).message || '';
    if (msg.includes('404')) {
      throw new Error(
        `Không tìm thấy người chơi "${gameName}#${tagLine}" trên khu vực ${region.toUpperCase()}. Vui lòng kiểm tra lại Riot ID và Tag.`
      );
    }
    throw err;
  }

  const puuid = account.puuid;

  // 2. Parallel lookup: Summoner-v1 + League-v1 (by-puuid) + Match IDs (last 20) + Static Entities
  const summonerPromise = riotApiRequest<RiotSummonerDto>(
    `https://${route.platformHost}/tft/summoner/v1/summoners/by-puuid/${encodeURIComponent(puuid)}`
  ).catch((err) => {
    console.warn(`[RiotClient] Could not fetch summoner-v1 for ${puuid.slice(0, 12)}:`, err);
    return null;
  });

  const matchIdsPromise = riotApiRequest<string[]>(
    `https://${route.regionalHost}/tft/match/v1/matches/by-puuid/${encodeURIComponent(puuid)}/ids?count=${MATCH_HISTORY_COUNT}`
  ).catch((err) => {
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
    fetchPlayerRankedInfo(route.platformHost, puuid, sumData?.id),
    fetchMatchesBatched(route.regionalHost, matchIds.slice(0, MATCH_HISTORY_COUNT)),
  ]);

  const { champions: champEntities, traits: traitEntities, items: itemEntities } = entityMaps;

  // 3. Process player match history with verified Riot field mappings
  const detailedMatches: PlayerMatchDetail[] = [];

  for (let i = 0; i < rawMatches.length; i++) {
    const m = rawMatches[i];
    if (!m || !m.info || !m.info.participants) continue;

    const participant = m.info.participants.find(
      (p) => p.puuid === puuid
    ) as ExtendedParticipantDto | undefined;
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
        TFT18_CHAMPION_NAME_EN_BY_ID[champEntity?.id || rawCharId] ||
        TFT18_CHAMPION_NAME_EN_BY_ID[(champEntity?.id || rawCharId).toLowerCase()];

      const cost = champEntity?.cost || Math.min(Math.max((u.rarity ?? 0) + 1, 1), 5);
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
    const timeEliminated = Math.max(0, Math.round(participant.time_eliminated ?? m.info.game_length ?? 0));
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

  // 4. Calculate aggregate statistics across PvP matches (excluding single-player PvE queue 1220 unless all matches are PvE)
  const pvpMatches = detailedMatches.filter((m) => m.queueId !== 1220);
  const sampleMatches = pvpMatches.length > 0 ? pvpMatches : detailedMatches;
  const placements = sampleMatches.map((m) => m.placement);

  const totalMatches = placements.length;
  const avgPlacement =
    totalMatches > 0
      ? Number((placements.reduce((a, b) => a + b, 0) / totalMatches).toFixed(2))
      : 0;

  const top4Count = placements.filter((p) => p <= 4).length;
  const top4Rate =
    totalMatches > 0 ? Number(((top4Count / totalMatches) * 100).toFixed(1)) : 0;

  const winCount = placements.filter((p) => p === 1).length;
  const winRate =
    totalMatches > 0 ? Number(((winCount / totalMatches) * 100).toFixed(1)) : 0;

  const now = Date.now();
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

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
      totalMatches,
      avgPlacement,
      top4Count,
      top4Rate,
      winCount,
      winRate,
      recentPlacements: placements,
    },
    matches: detailedMatches,
    cachedAt: now,
    expiresAt: now + CACHE_TTL_MS,
  };
}

// ── 5-Minute Rate-Limit Shield via Next.js unstable_cache ────────────────────

const cachedWorker = unstable_cache(
  async (region: RegionCode, gameName: string, tagLine: string) => {
    return fetchRawPlayerProfile(region, gameName, tagLine);
  },
  ['player-profile-lookup-v2'],
  {
    revalidate: 300, // 5 minutes cache
    tags: ['player-profile'],
  }
);

export async function getCachedPlayerProfile(
  region: RegionCode,
  gameName: string,
  tagLine: string
): Promise<PlayerProfileData> {
  try {
    return await cachedWorker(region, gameName, tagLine);
  } catch (err: unknown) {
    const msg = (err as Error).message || '';
    if (msg.includes('incrementalCache missing')) {
      return fetchRawPlayerProfile(region, gameName, tagLine);
    }
    throw err;
  }
}
