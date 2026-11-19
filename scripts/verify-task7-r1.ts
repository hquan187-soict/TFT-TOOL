/**
 * Verification Suite for Task 7 — Step 1 (R1)
 *
 * Tests with mocked Riot API & Supabase payloads (zero external API calls):
 * 1. Regional routing split (`account-v1` vs `tft-match-v1` vs platform)
 * 2. Unicode encoding (`Ngườibàkhôngtay#qh187`)
 * 3. `RIOT_API_KEY` sanitization (quotes/whitespace) & malformed rejection
 * 4. Honest HTTP error classification (`401`, `403`, `404`, `429` with `Retry-After`)
 * 5. Exact `tft-match-v1` field mapping (`gold_left`, `last_round`, `level`, `placement`,
 *    `players_eliminated`, `total_damage_to_players`) & `formatLastRoundToStage`
 * 6. Vercel serverless cache (`5m` player / `30m` leaderboard) + in-memory fallback on missing table
 * 7. Deterministic 5-axis `0-100` / `S-D` Playstyle Analyzer (`placementCounts`, `topUnits`, `topTraits`)
 * 8. Challenger Leaderboard `/api/leaderboard` Top 25 sorting, account resolution & 30m cache
 */

import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import {
  clearInMemoryMatchDetailCache,
  formatLastRoundToStage,
  getAccountByPuuidUrl,
  getAccountByRiotIdUrl,
  getCachedPlayerProfile,
  getChallengerLeagueUrl,
  getLeagueByPuuidUrl,
  getMatchDetailUrl,
  getMatchIdsByPuuidUrl,
  getSanitizedRiotApiKey,
  getSummonerByPuuidUrl,
  parseRiotIdInput,
  RiotApiError,
} from '../src/lib/riot/client';
import {
  clearMemoryRiotCache,
  getRiotCache,
  LEADERBOARD_CACHE_TTL_SECONDS,
  PLAYER_CACHE_TTL_SECONDS,
  setRiotCache,
  SupabaseCacheClient,
} from '../src/lib/riot/cache';
import { analyzePlaystyle, scoreToPlaystyleGrade } from '../src/lib/player/playstyle-analyzer';
import { PlayerMatchDetail } from '../src/lib/riot/types';
import {
  clearLeaderboardIdentityCache,
  getCachedChallengerLeaderboard,
} from '../src/lib/riot/leaderboard';
import { GET as getPlayerRoute } from '../src/app/api/player/route';
import { GET as getLeaderboardRoute } from '../src/app/api/leaderboard/route';

let passed = 0;

async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

function makeJsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

function buildMockMatch(idx: number, overrides: Partial<PlayerMatchDetail> = {}): PlayerMatchDetail {
  const placements = [1, 2, 4, 3, 1, 5, 2, 4, 6, 3, 1, 2];
  const placement = overrides.placement ?? placements[idx % placements.length];
  return {
    matchId: `VN2_${1000 + idx}`,
    gameDatetime: 1732000000000 - idx * 3600000,
    gameDuration: 2100,
    queueId: 1100,
    queueNameVi: 'Xếp Hạng TFT',
    placement,
    level: overrides.level ?? (placement <= 4 ? 9 : 7),
    goldLeft: overrides.goldLeft ?? 14,
    lastRound: overrides.lastRound ?? (placement <= 2 ? 38 : 30),
    stageFormatted: overrides.stageFormatted ?? (placement <= 2 ? '6-6' : '5-5'),
    totalDamageToPlayers: overrides.totalDamageToPlayers ?? (placement <= 2 ? 145 : 78),
    playersEliminated: overrides.playersEliminated ?? (placement === 1 ? 3 : placement <= 4 ? 1 : 0),
    timeEliminated: 2050,
    isAbnormalEcon: overrides.isAbnormalEcon ?? false,
    units: overrides.units ?? [
      {
        characterId: `TFT19_Unit${idx % 6}`,
        nameVi: `Tướng ${idx % 6}`,
        cost: idx % 2 === 0 ? 4 : 5,
        iconUrl: 'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png',
        tier: 2,
        itemNames: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper', 'TFT_Item_Giantslayer'],
        itemUrls: ['a.png', 'b.png', 'c.png'],
      },
      {
        characterId: `TFT19_Tank${idx % 4}`,
        nameVi: `Đỡ Đòn ${idx % 4}`,
        cost: 4,
        iconUrl: 'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png',
        tier: 2,
        itemNames: ['TFT_Item_WarmogsArmor'],
        itemUrls: ['w.png'],
      },
    ],
    traits: overrides.traits ?? [
      {
        traitId: `TFT19_Trait${idx % 5}`,
        nameVi: `Tộc Hệ ${idx % 5}`,
        numUnits: 4,
        style: 3,
        tierCurrent: 2,
        tierTotal: 3,
      },
      {
        traitId: `TFT19_Class${idx % 3}`,
        nameVi: `Hệ ${idx % 3}`,
        numUnits: 2,
        style: 1,
        tierCurrent: 1,
        tierTotal: 2,
      },
    ],
  };
}

async function main() {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.RIOT_API_KEY;

  try {
    // 1. Regional Routing Split
    await test('Regional routing split across vn2, kr, na1, euw1', () => {
      // vn2: account-v1 -> asia (NEVER sea), match-v1 -> sea, platform -> vn2
      const vnAcc = getAccountByRiotIdUrl('vn2', 'PlayerOne', 'VN2');
      assert.ok(vnAcc.startsWith('https://asia.api.riotgames.com/riot/account/v1/accounts/by-riot-id/'));
      assert.ok(!vnAcc.includes('sea.api.riotgames.com'));

      assert.ok(
        getAccountByPuuidUrl('vn2', 'puuid-1').startsWith('https://asia.api.riotgames.com/riot/account/v1/')
      );
      assert.ok(
        getMatchIdsByPuuidUrl('vn2', 'puuid-1', 20).startsWith('https://sea.api.riotgames.com/tft/match/v1/')
      );
      assert.ok(
        getMatchDetailUrl('vn2', 'VN2_123').startsWith('https://sea.api.riotgames.com/tft/match/v1/matches/')
      );
      assert.ok(
        getSummonerByPuuidUrl('vn2', 'puuid-1').startsWith('https://vn2.api.riotgames.com/tft/summoner/v1/')
      );
      assert.ok(
        getLeagueByPuuidUrl('vn2', 'puuid-1').startsWith('https://vn2.api.riotgames.com/tft/league/v1/by-puuid/')
      );
      assert.ok(
        getChallengerLeagueUrl('vn2').startsWith('https://vn2.api.riotgames.com/tft/league/v1/challenger')
      );

      // kr: account -> asia, match -> asia, platform -> kr
      assert.ok(getAccountByRiotIdUrl('kr', 'Hide', 'KR1').startsWith('https://asia.api.riotgames.com/'));
      assert.ok(getMatchIdsByPuuidUrl('kr', 'p').startsWith('https://asia.api.riotgames.com/'));
      assert.ok(getLeagueByPuuidUrl('kr', 'p').startsWith('https://kr.api.riotgames.com/'));

      // na1: account -> americas, match -> americas, platform -> na1
      assert.ok(getAccountByRiotIdUrl('na1', 'Setsuko', 'NA1').startsWith('https://americas.api.riotgames.com/'));
      assert.ok(getMatchIdsByPuuidUrl('na1', 'p').startsWith('https://americas.api.riotgames.com/'));
      assert.ok(getLeagueByPuuidUrl('na1', 'p').startsWith('https://na1.api.riotgames.com/'));

      // euw1: account -> europe, match -> europe, platform -> euw1
      assert.ok(getAccountByRiotIdUrl('euw1', 'Title', 'EUW').startsWith('https://europe.api.riotgames.com/'));
      assert.ok(getMatchIdsByPuuidUrl('euw1', 'p').startsWith('https://europe.api.riotgames.com/'));
      assert.ok(getLeagueByPuuidUrl('euw1', 'p').startsWith('https://euw1.api.riotgames.com/'));
    });

    // 2. Unicode Encoding (`Ngườibàkhôngtay#qh187`)
    await test('Unicode diacritics encoding for Ngườibàkhôngtay#qh187', () => {
      const parsed = parseRiotIdInput(' Ngườibàkhôngtay # qh187 ', 'vn2');
      assert.equal(parsed.gameName, 'Ngườibàkhôngtay');
      assert.equal(parsed.tagLine, 'qh187');

      const url = getAccountByRiotIdUrl('vn2', parsed.gameName, parsed.tagLine);
      assert.equal(
        url,
        'https://asia.api.riotgames.com/riot/account/v1/accounts/by-riot-id/Ng%C6%B0%E1%BB%9Dib%C3%A0kh%C3%B4ngtay/qh187'
      );
    });

    // 3. Key Sanitization
    await test('RIOT_API_KEY strips surrounding quotes and whitespace', () => {
      process.env.RIOT_API_KEY = '  "RGAPI-mock-key-abc123"  ';
      assert.equal(getSanitizedRiotApiKey(), 'RGAPI-mock-key-abc123');

      process.env.RIOT_API_KEY = " 'RGAPI-single-quoted-xyz' ";
      assert.equal(getSanitizedRiotApiKey(), 'RGAPI-single-quoted-xyz');
    });

    // 4. Honest HTTP Error Classification (401, 403, 404, 429)
    await test('HTTP 401 when RIOT_API_KEY is missing or malformed', async () => {
      clearMemoryRiotCache();
      process.env.RIOT_API_KEY = '   ""   ';
      const req = new NextRequest('http://localhost:3000/api/player?region=vn2&q=Test%23VN2');
      const res = await getPlayerRoute(req);
      assert.equal(res.status, 401);
      const body = (await res.json()) as { success: boolean; code: string; error: string };
      assert.equal(body.success, false);
      assert.equal(body.code, 'MISSING_API_KEY');
    });

    await test('HTTP 403 logs failing URL and returns 403 FORBIDDEN_API_KEY', async () => {
      clearMemoryRiotCache();
      process.env.RIOT_API_KEY = '"RGAPI-expired-key"';
      const capturedErrors: string[] = [];
      const origConsoleError = console.error;
      console.error = (...args: unknown[]) => {
        capturedErrors.push(args.map(String).join(' '));
      };

      globalThis.fetch = async (input) => {
        const url = String(input);
        assert.ok(url.startsWith('https://asia.api.riotgames.com/'));
        return makeJsonResponse({ status: { status_code: 403, message: 'Forbidden' } }, 403);
      };

      try {
        const req = new NextRequest('http://localhost:3000/api/player?region=vn2&q=Expired%23VN2');
        const res = await getPlayerRoute(req);
        assert.equal(res.status, 403);
        const body = (await res.json()) as { success: boolean; code: string; error: string };
        assert.equal(body.success, false);
        assert.equal(body.code, 'FORBIDDEN_API_KEY');
        assert.ok(
          capturedErrors.some((line) => line.includes('403') && line.includes('asia.api.riotgames.com'))
        );
      } finally {
        console.error = origConsoleError;
      }
    });

    await test('HTTP 404 is NEVER masked as API Key Expired', async () => {
      clearMemoryRiotCache();
      process.env.RIOT_API_KEY = 'RGAPI-valid-key';
      globalThis.fetch = async () =>
        makeJsonResponse({ status: { status_code: 404, message: 'Data not found' } }, 404);

      const req = new NextRequest(
        'http://localhost:3000/api/player?region=vn2&q=KhongTonTai%23VN2'
      );
      const res = await getPlayerRoute(req);
      assert.equal(res.status, 404);
      const body = (await res.json()) as { success: boolean; code: string; error: string };
      assert.equal(body.success, false);
      assert.equal(body.code, 'NOT_FOUND');
      assert.ok(!body.error.toLowerCase().includes('hết hạn'));
      assert.ok(body.error.includes('Không tìm thấy'));
    });

    await test('HTTP 429 includes Retry-After countdown and is NEVER masked as API Key Expired', async () => {
      clearMemoryRiotCache();
      process.env.RIOT_API_KEY = 'RGAPI-valid-key';
      globalThis.fetch = async () =>
        makeJsonResponse(
          { status: { status_code: 429, message: 'Rate limit exceeded' } },
          429,
          { 'Retry-After': '17' }
        );

      const req = new NextRequest('http://localhost:3000/api/player?region=vn2&q=RateTest%23VN2');
      const res = await getPlayerRoute(req);
      assert.equal(res.status, 429);
      assert.equal(res.headers.get('Retry-After'), '17');
      const body = (await res.json()) as {
        success: boolean;
        code: string;
        retryAfterSeconds?: number;
        error: string;
      };
      assert.equal(body.success, false);
      assert.equal(body.code, 'RATE_LIMITED');
      assert.equal(body.retryAfterSeconds, 17);
      assert.ok(body.error.includes('17'));
      assert.ok(!body.error.toLowerCase().includes('hết hạn'));
    });

    // 5. Exact `tft-match-v1` field mapping + Unicode end-to-end `/api/player`
    await test('End-to-end /api/player Unicode lookup + exact tft-match-v1 fields & stage formatting', async () => {
      clearMemoryRiotCache();
      clearInMemoryMatchDetailCache();
      process.env.RIOT_API_KEY = ' "RGAPI-valid-live-mock" ';
      const fetchedUrls: string[] = [];

      globalThis.fetch = async (input, init) => {
        const url = String(input);
        fetchedUrls.push(url);

        const headers = new Headers(init?.headers);
        assert.equal(headers.get('X-Riot-Token'), 'RGAPI-valid-live-mock');

        if (url.includes('/riot/account/v1/accounts/by-riot-id/')) {
          return makeJsonResponse({
            puuid: 'puuid-viet-187',
            gameName: 'Ngườibàkhôngtay',
            tagLine: 'qh187',
          });
        }
        if (url.includes('/tft/summoner/v1/summoners/by-puuid/')) {
          return makeJsonResponse({
            id: 'sum-187',
            puuid: 'puuid-viet-187',
            profileIconId: 5432,
            summonerLevel: 215,
          });
        }
        if (url.includes('/tft/league/v1/by-puuid/')) {
          return makeJsonResponse([
            {
              puuid: 'puuid-viet-187',
              queueType: 'RANKED_TFT',
              tier: 'MASTER',
              rank: 'I',
              leaguePoints: 245,
              wins: 62,
              losses: 48,
              hotStreak: true,
            },
          ]);
        }
        if (url.includes('/tft/match/v1/matches/by-puuid/')) {
          return makeJsonResponse(['VN2_MATCH_999']);
        }
        if (url.includes('/tft/match/v1/matches/VN2_MATCH_999')) {
          return makeJsonResponse({
            metadata: {
              data_version: '6',
              match_id: 'VN2_MATCH_999',
              participants: ['puuid-viet-187'],
            },
            info: {
              game_datetime: 1732000000000,
              game_length: 2145.4,
              game_version: 'Linux Version 15.1.650',
              queue_id: 1100,
              tft_set_number: 19,
              participants: [
                {
                  puuid: 'puuid-viet-187',
                  placement: 1,
                  level: 9,
                  gold_left: 42,
                  last_round: 38,
                  time_eliminated: 2145.4,
                  players_eliminated: 3,
                  total_damage_to_players: 158,
                  traits: [
                    {
                      name: 'TFT19_Rock',
                      num_units: 4,
                      style: 3,
                      tier_current: 2,
                      tier_total: 3,
                    },
                  ],
                  units: [
                    {
                      character_id: 'TFT19_Elise',
                      itemNames: ['TFT_Item_InfinityEdge'],
                      name: 'Elise',
                      rarity: 0,
                      tier: 3,
                    },
                  ],
                },
              ],
            },
          });
        }

        throw new Error(`Unexpected fetch URL: ${url}`);
      };

      const req = new NextRequest(
        'http://localhost:3000/api/player?region=vn2&q=Ng%C6%B0%E1%BB%9Dib%C3%A0kh%C3%B4ngtay%23qh187'
      );
      const res = await getPlayerRoute(req);
      assert.equal(res.status, 200);

      const body = (await res.json()) as {
        success: boolean;
        data: Awaited<ReturnType<typeof getCachedPlayerProfile>>;
      };
      assert.equal(body.success, true);
      assert.equal(body.data.gameName, 'Ngườibàkhôngtay');
      assert.equal(body.data.tagLine, 'qh187');
      assert.equal(body.data.ranked?.tier, 'MASTER');
      assert.equal(body.data.ranked?.leaguePoints, 245);
      assert.equal(body.data.matches.length, 1);

      const m = body.data.matches[0];
      assert.equal(m.goldLeft, 42);
      assert.equal(m.lastRound, 38);
      assert.equal(m.stageFormatted, '6-6');
      assert.equal(m.level, 9);
      assert.equal(m.placement, 1);
      assert.equal(m.playersEliminated, 3);
      assert.equal(m.totalDamageToPlayers, 158);
      assert.equal(m.timeEliminated, 2145);

      // Verify playstyle radar payload is attached
      assert.equal(body.data.playstyle.axes.length, 5);
      assert.equal(body.data.playstyle.placementCounts[1], 1);

      // Verify exact host routing used
      assert.ok(
        fetchedUrls.some((u) =>
          u.startsWith(
            'https://asia.api.riotgames.com/riot/account/v1/accounts/by-riot-id/Ng%C6%B0%E1%BB%9Dib%C3%A0kh%C3%B4ngtay/qh187'
          )
        )
      );
      assert.ok(
        fetchedUrls.some((u) =>
          u.startsWith('https://sea.api.riotgames.com/tft/match/v1/matches/VN2_MATCH_999')
        )
      );
      assert.ok(
        fetchedUrls.some((u) =>
          u.startsWith('https://vn2.api.riotgames.com/tft/league/v1/by-puuid/')
        )
      );

      // Stage formatter checks
      assert.equal(formatLastRoundToStage(5, 1100), '2-1');
      assert.equal(formatLastRoundToStage(21, 1100), '4-3');
      assert.equal(formatLastRoundToStage(38, 1100), '6-6');
      assert.equal(formatLastRoundToStage(10, 1130), '3-4');
      assert.equal(formatLastRoundToStage(25, 1220), '3-5');
    });

    // 6. Serverless Cache TTL (5m & 30m) + In-Memory Fallback when Supabase Table Missing
    await test('Serverless cache 5m/30m TTL and in-memory fallback when riot_api_cache table missing', async () => {
      assert.equal(PLAYER_CACHE_TTL_SECONDS, 300);
      assert.equal(LEADERBOARD_CACHE_TTL_SECONDS, 1800);

      clearMemoryRiotCache();

      // Mock Supabase returning 42P01 (migration 004 not yet applied)
      const missingTableClient: SupabaseCacheClient = {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: null,
                error: { code: '42P01', message: 'relation "public.riot_api_cache" does not exist' },
              }),
            }),
          }),
          upsert: async () => ({
            error: { code: '42P01', message: 'relation "public.riot_api_cache" does not exist' },
          }),
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        }),
      };

      const writeRes = await setRiotCache(
        'player:vn2:fallback#vn2',
        { hello: 'world' },
        PLAYER_CACHE_TTL_SECONDS,
        { supabaseClient: missingTableClient }
      );
      assert.equal(writeRes.storedIn, 'memory');

      const readRes = await getRiotCache<{ hello: string }>('player:vn2:fallback#vn2', {
        supabaseClient: missingTableClient,
      });
      assert.equal(readRes.hit, true);
      if (readRes.hit) {
        assert.equal(readRes.source, 'memory');
        assert.equal(readRes.payload.hello, 'world');
      }

      // Now mock healthy Supabase backing store across cold memory
      const dbStore = new Map<string, { payload: unknown; expires_at: string }>();
      let capturedTtlSec = 0;
      const healthyClient: SupabaseCacheClient = {
        from: () => ({
          select: () => ({
            eq: (_col, key) => ({
              maybeSingle: async () => {
                const row = dbStore.get(key);
                return {
                  data: row
                    ? { cache_key: key, payload: row.payload, expires_at: row.expires_at }
                    : null,
                  error: null,
                };
              },
            }),
          }),
          upsert: async (values) => {
            dbStore.set(values.cache_key, {
              payload: values.payload,
              expires_at: values.expires_at,
            });
            capturedTtlSec = Math.round(
              (new Date(values.expires_at).getTime() - Date.now()) / 1000
            );
            return { error: null };
          },
          delete: () => ({
            eq: async (_col, key) => {
              dbStore.delete(key);
              return { error: null };
            },
          }),
        }),
      };

      await setRiotCache('leaderboard:challenger:vn2:25', { count: 25 }, LEADERBOARD_CACHE_TTL_SECONDS, {
        supabaseClient: healthyClient,
      });
      assert.ok(capturedTtlSec >= 1795 && capturedTtlSec <= 1805);

      // Clear memory to simulate cold serverless function; should read from Supabase
      clearMemoryRiotCache();
      const sbHit = await getRiotCache<{ count: number }>('leaderboard:challenger:vn2:25', {
        supabaseClient: healthyClient,
      });
      assert.equal(sbHit.hit, true);
      if (sbHit.hit) {
        assert.equal(sbHit.source, 'supabase');
        assert.equal(sbHit.payload.count, 25);
      }

      // Bypass flag skips cache
      const bypassRes = await getRiotCache<{ count: number }>('leaderboard:challenger:vn2:25', {
        bypass: true,
        supabaseClient: healthyClient,
      });
      assert.equal(bypassRes.hit, false);
    });

    // 7. Deterministic 5-Axis Playstyle Analyzer
    await test('5-axis Playstyle Analyzer produces deterministic 0-100 scores, S-D grades, histogram & favorites', () => {
      const matches: PlayerMatchDetail[] = Array.from({ length: 14 }, (_, i) => buildMockMatch(i));

      const runA = analyzePlaystyle(matches);
      const runB = analyzePlaystyle(matches);
      assert.deepEqual(runA, runB); // Strictly deterministic

      assert.equal(runA.axes.length, 5);
      const expectedKeys = ['flexibility', 'econTempo', 'clutchCap', 'consistency', 'aggression'];
      assert.deepEqual(
        runA.axes.map((a) => a.key),
        expectedKeys
      );

      for (const axis of runA.axes) {
        assert.ok(Number.isInteger(axis.score) && axis.score >= 0 && axis.score <= 100);
        assert.equal(axis.grade, scoreToPlaystyleGrade(axis.score));
        assert.ok(['S', 'A', 'B', 'C', 'D'].includes(axis.grade));
      }

      // Placement counts sum to totalGames
      const totalFromBins = Object.values(runA.placementCounts).reduce((a, b) => a + b, 0);
      assert.equal(totalFromBins, runA.summary.totalGames);
      assert.equal(runA.placementDistribution.length, 8);
      assert.equal(runA.recentTrend.length, 14);
      assert.ok(runA.topUnits.length >= 1 && runA.topUnits.length <= 5);
      assert.ok(runA.topTraits.length >= 1 && runA.topTraits.length <= 4);

      // Contrast: strong lobby closer vs. low-econ bottom-4 profile
      const strongMatches = Array.from({ length: 10 }, (_, i) =>
        buildMockMatch(i, {
          placement: i % 3 === 0 ? 1 : 2,
          level: 9,
          lastRound: 39,
          totalDamageToPlayers: 155,
          playersEliminated: 3,
        })
      );
      const weakMatches = Array.from({ length: 10 }, (_, i) =>
        buildMockMatch(i, {
          placement: 8,
          level: 6,
          lastRound: 19,
          totalDamageToPlayers: 32,
          playersEliminated: 0,
          isAbnormalEcon: true,
        })
      );
      const strong = analyzePlaystyle(strongMatches);
      const weak = analyzePlaystyle(weakMatches);
      assert.ok(strong.scores.clutchCap.score > weak.scores.clutchCap.score);
      assert.ok(strong.scores.consistency.score > weak.scores.consistency.score);
      assert.ok(strong.scores.econTempo.score > weak.scores.econTempo.score);
      assert.ok(strong.scores.aggression.score > weak.scores.aggression.score);

      // Empty sample safety
      const empty = analyzePlaystyle([]);
      assert.equal(empty.summary.totalGames, 0);
      assert.equal(empty.overallGrade, 'D');
    });

    // 8. Challenger Leaderboard (`/api/leaderboard`) Top 25 & 30m cache
    await test('Challenger Leaderboard returns Top 25 sorted by LP and caches for 30 minutes', async () => {
      clearMemoryRiotCache();
      clearLeaderboardIdentityCache();
      process.env.RIOT_API_KEY = 'RGAPI-leaderboard-mock';

      let leagueFetchCount = 0;
      const mockEntries = Array.from({ length: 30 }, (_, idx) => ({
        puuid: `chal-puuid-${idx}`,
        leaguePoints: 500 + idx * 35, // ascending in mock so sorting is proven
        rank: 'I',
        wins: 100 + idx,
        losses: 70,
        veteran: idx % 2 === 0,
        inactive: false,
        freshBlood: idx % 5 === 0,
        hotStreak: idx >= 25,
      }));

      globalThis.fetch = async (input) => {
        const url = String(input);
        if (url === 'https://vn2.api.riotgames.com/tft/league/v1/challenger') {
          leagueFetchCount += 1;
          return makeJsonResponse({
            tier: 'CHALLENGER',
            leagueId: 'chal-vn2',
            queue: 'RANKED_TFT',
            name: 'VN2 Challenger',
            entries: mockEntries,
          });
        }
        if (url.startsWith('https://asia.api.riotgames.com/riot/account/v1/accounts/by-puuid/')) {
          const puuid = decodeURIComponent(url.split('/').pop() || '');
          const idx = puuid.replace('chal-puuid-', '');
          return makeJsonResponse({
            puuid,
            gameName: `CaoThủ${idx}`,
            tagLine: 'VN2',
          });
        }
        throw new Error(`Unexpected leaderboard URL: ${url}`);
      };

      const req1 = new NextRequest('http://localhost:3000/api/leaderboard?region=vn2');
      const res1 = await getLeaderboardRoute(req1);
      assert.equal(res1.status, 200);
      assert.equal(res1.headers.get('Cache-Control'), 'public, s-maxage=1800, stale-while-revalidate=120');

      const body1 = (await res1.json()) as {
        success: boolean;
        data: Awaited<ReturnType<typeof getCachedChallengerLeaderboard>>;
      };
      assert.equal(body1.success, true);
      assert.equal(body1.data.entries.length, 25);
      assert.equal(body1.data.totalChallengers, 30);
      assert.equal(body1.data.entries[0].rank, 1);
      assert.equal(body1.data.entries[0].leaguePoints, 500 + 29 * 35);
      assert.equal(body1.data.entries[0].riotId, 'CaoThủ29#VN2');
      assert.equal(body1.data.entries[24].rank, 25);
      assert.equal(leagueFetchCount, 1);

      // Second request should hit 30-minute cache without hitting Riot API again
      const req2 = new NextRequest('http://localhost:3000/api/leaderboard?region=vn2');
      const res2 = await getLeaderboardRoute(req2);
      assert.equal(res2.status, 200);
      assert.equal(leagueFetchCount, 1);
    });

    console.log(`\nALL ${passed} TASK 7 R1 ASSERTIONS PASSED.`);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.RIOT_API_KEY;
    } else {
      process.env.RIOT_API_KEY = originalKey;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
