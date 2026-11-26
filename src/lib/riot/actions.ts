'use server';

import { headers } from 'next/headers';
import { RegionCode } from '@/types/tft';
import {
  checkRateLimit,
  RATE_LIMIT_PRESETS,
} from '@/lib/security/rate-limit';
import { validateRegion, validateRiotId } from '@/lib/security/validators';
import {
  getCachedPlayerProfile,
  parseRiotIdInput,
  RiotApiError,
} from './client';
import { PlayerLookupResult, PlayerProfileData } from './types';

// Bounded in-memory tracker for client refresh cooldowns per player identifier
const lastRefreshTimes = new Map<string, number>();
const REFRESH_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
const MAX_REFRESH_ENTRIES = 1000;

function pruneRefreshMap(now: number): void {
  if (lastRefreshTimes.size < MAX_REFRESH_ENTRIES) return;
  for (const [k, ts] of lastRefreshTimes.entries()) {
    if (now - ts >= REFRESH_COOLDOWN_MS) {
      lastRefreshTimes.delete(k);
    }
  }
  while (lastRefreshTimes.size >= MAX_REFRESH_ENTRIES) {
    const oldest = lastRefreshTimes.keys().next().value;
    if (oldest === undefined) break;
    lastRefreshTimes.delete(oldest);
  }
}

async function getActionRequestHeaders(): Promise<{ headers: Pick<Headers, 'get'> }> {
  try {
    const hdrs = await headers();
    return { headers: hdrs };
  } catch {
    return { headers: new Headers() };
  }
}

export async function searchPlayerAction(
  region: RegionCode,
  rawQuery: string
): Promise<PlayerLookupResult> {
  try {
    const reqLike = await getActionRequestHeaders();
    const rateLimit = await checkRateLimit(reqLike, RATE_LIMIT_PRESETS.playerLookup);
    if (!rateLimit.allowed) {
      return {
        success: false,
        status: 429,
        code: 'RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds,
        error: 'Bạn đang tra cứu quá nhanh. Vui lòng thử lại sau ít giây.',
      };
    }

    const validRegion = validateRegion(region, false);
    if (!validRegion) {
      return {
        success: false,
        status: 400,
        code: 'BAD_REQUEST',
        error: 'Khu vực không hợp lệ. Hỗ trợ: vn2, kr, na1, euw1.',
      };
    }

    if (!rawQuery || !rawQuery.trim()) {
      return {
        success: false,
        status: 400,
        code: 'BAD_REQUEST',
        error: 'Vui lòng nhập tên người chơi (ví dụ: Tên#VN2)',
      };
    }

    const { gameName, tagLine } = parseRiotIdInput(rawQuery, validRegion);
    const idCheck = validateRiotId(gameName, tagLine);
    if (!idCheck.valid) {
      return {
        success: false,
        status: 400,
        code: 'BAD_REQUEST',
        error: idCheck.error,
      };
    }

    const data: PlayerProfileData = await getCachedPlayerProfile(
      validRegion,
      idCheck.gameName,
      idCheck.tagLine
    );

    return {
      success: true,
      data,
    };
  } catch (err: unknown) {
    if (err instanceof RiotApiError) {
      return {
        success: false,
        status: err.status,
        code: err.code,
        retryAfterSeconds: err.retryAfterSeconds,
        error: err.message,
      };
    }

    console.error('[searchPlayerAction] Unexpected error:', err);
    return {
      success: false,
      status: 500,
      code: 'UPSTREAM_ERROR',
      error: 'Không thể truy vấn hồ sơ người chơi từ Riot API. Vui lòng thử lại sau.',
    };
  }
}

export async function refreshPlayerAction(
  region: RegionCode,
  gameName: string,
  tagLine: string
): Promise<PlayerLookupResult> {
  const reqLike = await getActionRequestHeaders();
  const rateLimit = await checkRateLimit(reqLike, RATE_LIMIT_PRESETS.playerLookup);
  if (!rateLimit.allowed) {
    return {
      success: false,
      status: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: rateLimit.retryAfterSeconds,
      error: 'Bạn đang làm mới quá nhanh. Vui lòng thử lại sau ít giây.',
    };
  }

  const validRegion = validateRegion(region, false);
  if (!validRegion) {
    return {
      success: false,
      status: 400,
      code: 'BAD_REQUEST',
      error: 'Khu vực không hợp lệ. Hỗ trợ: vn2, kr, na1, euw1.',
    };
  }

  const idCheck = validateRiotId(gameName, tagLine);
  if (!idCheck.valid) {
    return {
      success: false,
      status: 400,
      code: 'BAD_REQUEST',
      error: idCheck.error,
    };
  }

  const cacheKey = `${validRegion}:${idCheck.gameName.toLowerCase()}:${idCheck.tagLine.toLowerCase()}`;
  const now = Date.now();
  pruneRefreshMap(now);
  const lastRefresh = lastRefreshTimes.get(cacheKey) || 0;
  const elapsed = now - lastRefresh;

  if (elapsed < REFRESH_COOLDOWN_MS && lastRefresh > 0) {
    const remainingSeconds = Math.ceil((REFRESH_COOLDOWN_MS - elapsed) / 1000);
    return {
      success: false,
      status: 429,
      code: 'COOLDOWN_ACTIVE',
      isCooldown: true,
      remainingCooldownSeconds: remainingSeconds,
      retryAfterSeconds: remainingSeconds,
      error: `Dữ liệu đang được bảo vệ chống spam (5 phút). Vui lòng đợi ${remainingSeconds} giây nữa để làm mới.`,
    };
  }

  try {
    const freshData = await getCachedPlayerProfile(
      validRegion,
      idCheck.gameName,
      idCheck.tagLine,
      { bypassCache: true }
    );
    lastRefreshTimes.set(cacheKey, now);

    return {
      success: true,
      data: freshData,
    };
  } catch (err: unknown) {
    if (err instanceof RiotApiError) {
      return {
        success: false,
        status: err.status,
        code: err.code,
        retryAfterSeconds: err.retryAfterSeconds,
        error: err.message,
      };
    }

    console.error('[refreshPlayerAction] Unexpected error:', err);
    return {
      success: false,
      status: 500,
      code: 'UPSTREAM_ERROR',
      error: 'Không thể làm mới dữ liệu từ Riot API. Vui lòng thử lại sau.',
    };
  }
}
