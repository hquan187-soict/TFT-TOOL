/**
 * TFT Tool — Riot API Client & Data Processing Engine
 *
 * Implements:
 * - Multi-region routing (VN2, KR, NA1, EUW1)
 * - Rate-limit backoff handling
 * - Account-v1 -> TFT-Summoner-v1 -> TFT-Match-v1 pipeline
 * - Mapping units & traits to localized Vietnamese static entities
 * - Next.js unstable_cache 5-minute shielding
 */

import { unstable_cache } from 'next/cache';
import { RegionCode, RiotMatchDto, RiotParticipantDto, StaticEntity } from '@/types/tft';
import {
  PlayerProfileData,
  PlayerMatchDetail,
  PlayerUnitMatch,
  PlayerTraitMatch,
} from './types';
import { resolveItem } from '@/lib/items';
import { resolveItemEntity, buildItemEntityMap } from '@/lib/adapters/item-resolver';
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

const RIOT_API_KEY = (process.env.RIOT_API_KEY || '').trim();
const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';

// ── Rate-limited internal fetch ─────────────────────────────────────────────

async function riotApiRequest<T>(url: string, retries = 2): Promise<T> {
  if (!RIOT_API_KEY) {
    throw new Error('Chưa cấu hình RIOT_API_KEY trong hệ thống.');
  }

  const res = await fetch(url, {
    headers: {
      'X-Riot-Token': RIOT_API_KEY,
    },
    // Don't cache raw API calls; we wrap the high-level player profile in unstable_cache
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('404: Không tìm thấy dữ liệu.');
    }
    if (res.status === 403) {
      throw new Error('403: Riot API Key không hợp lệ hoặc đã hết hạn.');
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
          const rawId = c.id.toLowerCase();
          const cleanId = rawId
            .replace(/^tft\d+_/, '')
            .replace(/^tft_/, '')
            .replace(/^da_\d+_/, '')
            .replace(/^da_/, '')
            .replace(/\d+$/, '');
          champMap.set(rawId, c);
          champMap.set(cleanId, c);
          champMap.set(c.id, c);
          if (c.name) champMap.set(c.name.toLowerCase(), c);
        }
      }

      if (traitsRes.data) {
        for (const t of traitsRes.data as StaticEntity[]) {
          const rawId = t.id.toLowerCase();
          const cleanId = rawId
            .replace(/^tft\d+_/, '')
            .replace(/^tft_/, '')
            .replace(/^da_\d+_/, '')
            .replace(/^da_/, '')
            .replace(/\d+$/, '');
          traitMap.set(rawId, t);
          traitMap.set(cleanId, t);
          traitMap.set(t.id, t);
          if (t.name) traitMap.set(t.name.toLowerCase(), t);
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
      matchDetailCache.set(matchId, data);
      return data;
    }
  } catch (err) {
    console.warn(`[RiotClient] Failed to fetch match detail ${matchId}:`, err);
  }
  return null;
}

// ── Helper to resolve queue name ───────────────────────────────────────────

function getQueueNameVi(queueId: number): string {
  switch (queueId) {
    case 1100:
      return 'Xếp Hạng TFT';
    case 1090:
      return 'Đấu Thường';
    case 1130:
    case 1160:
      return 'Xúc Xắc Điên Cuồng';
    case 1170:
      return 'Cặp Đôi Hoàn Hảo';
    default:
      return 'Trận TFT';
  }
}

// ── Fetch Player Profile (Uncached Core Worker) ─────────────────────────────

export async function fetchRawPlayerProfile(
  region: RegionCode,
  gameName: string,
  tagLine: string
): Promise<PlayerProfileData> {
  const route = REGION_ROUTES[region] || REGION_ROUTES.vn2;

  // 1. Step 1: Riot Account-v1 lookup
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

  // 2. Step 2: TFT Summoner-v1 lookup
  let profileIconId = 3839;
  let summonerLevel = 1;

  try {
    const summonerUrl = `https://${route.platformHost}/tft/summoner/v1/summoners/by-puuid/${puuid}`;
    const sumData = await riotApiRequest<{
      profileIconId: number;
      summonerLevel: number;
    }>(summonerUrl);
    if (sumData?.profileIconId) profileIconId = sumData.profileIconId;
    if (sumData?.summonerLevel) summonerLevel = sumData.summonerLevel;
  } catch (sumErr) {
    console.warn(`[RiotClient] Could not fetch summoner v1 for ${puuid}:`, sumErr);
  }

  const profileIconUrl = `https://ddragon.leagueoflegends.com/cdn/14.23.1/img/profileicon/${profileIconId}.png`;

  // 3. Step 3: TFT Match-v1 Match IDs lookup (last 10 matches)
  const matchesUrl = `https://${route.regionalHost}/tft/match/v1/matches/by-puuid/${puuid}/ids?count=10`;
  let matchIds: string[] = [];

  try {
    matchIds = await riotApiRequest<string[]>(matchesUrl);
  } catch (matchErr) {
    console.warn(`[RiotClient] Failed to fetch match IDs for ${puuid}:`, matchErr);
  }

  // 4. Step 4: Fetch Match Details in parallel (bounded batch)
  const matchPromises = matchIds.map((id) => getMatchDetailWithCache(route.regionalHost, id));
  const rawMatches = await Promise.all(matchPromises);

  // 5. Load static entities for Vietnamese names & icons
  const { champions: champEntities, traits: traitEntities, items: itemEntities } = await loadStaticEntityMaps();

  // 6. Process player match history
  const detailedMatches: PlayerMatchDetail[] = [];
  const placements: number[] = [];

  for (let i = 0; i < rawMatches.length; i++) {
    const m = rawMatches[i];
    if (!m || !m.info || !m.info.participants) continue;

    const participant: RiotParticipantDto | undefined = m.info.participants.find(
      (p) => p.puuid === puuid
    );
    if (!participant) continue;

    placements.push(participant.placement);

    // Map units
    const units: PlayerUnitMatch[] = (participant.units || []).map((u) => {
      const rawCharId = u.character_id;
      const cleanCharId = rawCharId
        .toLowerCase()
        .replace(/^tft\d+_/, '')
        .replace(/^tft_/, '')
        .replace(/^da_\d+_/, '')
        .replace(/^da_/, '')
        .replace(/\d+$/, '');

      const champEntity =
        champEntities.get(rawCharId.toLowerCase()) ||
        champEntities.get(cleanCharId) ||
        champEntities.get(u.name?.toLowerCase());

      const nameVi = champEntity?.name || cleanCharId.charAt(0).toUpperCase() + cleanCharId.slice(1);
      const cost = champEntity?.cost || Math.min(Math.max((u.rarity ?? 0) + 1, 1), 5);
      const iconUrl =
        champEntity?.icon_url ||
        `https://raw.communitydragon.org/latest/game/assets/characters/tft18_${cleanCharId}/skins/base/images/tft18_${cleanCharId}_splash_tile_13.png`;

      // Map item icons with resilient CDragon resolver
      const itemNames = u.itemNames || [];
      const itemUrls = itemNames.map((item) => {
        const resolved = resolveItemEntity(item, itemEntities);
        return resolved.icon_url;
      });

      return {
        characterId: rawCharId,
        nameVi,
        cost,
        iconUrl,
        tier: u.tier || 1,
        itemNames,
        itemUrls,
      };
    });

    // Map traits (only keep traits with at least 1 unit, sorted by style tier)
    const traits: PlayerTraitMatch[] = (participant.traits || [])
      .filter((t) => t.num_units > 0 && t.style > 0)
      .map((t) => {
        const rawTraitId = t.name;
        const cleanTraitId = rawTraitId
          .toLowerCase()
          .replace(/^tft\d+_/, '')
          .replace(/^tft_/, '')
          .replace(/^da_\d+_/, '')
          .replace(/^da_/, '')
          .replace(/\d+$/, '');

        const traitEntity =
          traitEntities.get(rawTraitId.toLowerCase()) ||
          traitEntities.get(cleanTraitId);

        const nameVi = traitEntity?.name || cleanTraitId;
        const iconUrl = traitEntity?.icon_url;

        return {
          traitId: rawTraitId,
          nameVi,
          numUnits: t.num_units,
          style: t.style,
          tierCurrent: t.tier_current,
          tierTotal: t.tier_total,
          iconUrl,
        };
      })
      .sort((a, b) => b.style - a.style || b.numUnits - a.numUnits);

    const queueId =
      m.info.queue_id || (m.info as unknown as { queueId?: number }).queueId || 1100;

    detailedMatches.push({
      matchId: matchIds[i] || `match-${i}`,
      gameDatetime: m.info.game_datetime,
      gameDuration: m.info.game_length,
      queueId,
      queueNameVi: getQueueNameVi(queueId),
      placement: participant.placement,
      level: participant.level,
      goldLeft: participant.gold_left,
      timeEliminated: participant.time_eliminated,
      units,
      traits,
    });
  }

  // 7. Calculate aggregate statistics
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
  ['player-profile-lookup-v1'],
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
      // Running outside Next.js server runtime (e.g. tsx verification scripts or test runners)
      return fetchRawPlayerProfile(region, gameName, tagLine);
    }
    throw err;
  }
}
