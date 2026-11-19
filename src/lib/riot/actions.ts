'use server';

import { RegionCode } from '@/types/tft';
import {
  getCachedPlayerProfile,
  parseRiotIdInput,
  RiotApiError,
} from './client';
import { PlayerLookupResult, PlayerProfileData } from './types';

// In-memory tracker for client refresh cooldowns per player identifier
const lastRefreshTimes = new Map<string, number>();
const REFRESH_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

export async function searchPlayerAction(
  region: RegionCode,
  rawQuery: string
): Promise<PlayerLookupResult> {
  try {
    if (!rawQuery || !rawQuery.trim()) {
      return {
        success: false,
        status: 400,
        code: 'BAD_REQUEST',
        error: 'Vui lòng nhập tên người chơi (ví dụ: Tên#VN2)',
      };
    }

    const { gameName, tagLine } = parseRiotIdInput(rawQuery, region);
    if (!gameName) {
      return {
        success: false,
        status: 400,
        code: 'BAD_REQUEST',
        error: 'Tên người chơi không hợp lệ.',
      };
    }

    const data: PlayerProfileData = await getCachedPlayerProfile(
      region,
      gameName,
      tagLine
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

    const msg = (err as Error).message || 'Có lỗi xảy ra khi tra cứu.';
    return {
      success: false,
      status: 500,
      code: 'UPSTREAM_ERROR',
      error: msg,
    };
  }
}

export async function refreshPlayerAction(
  region: RegionCode,
  gameName: string,
  tagLine: string
): Promise<PlayerLookupResult> {
  const cacheKey = `${region}:${gameName.trim().toLowerCase()}:${tagLine.trim().toLowerCase()}`;
  const now = Date.now();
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
    const freshData = await getCachedPlayerProfile(region, gameName, tagLine, {
      bypassCache: true,
    });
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

    const msg = (err as Error).message || 'Không thể làm mới dữ liệu từ Riot API.';
    return {
      success: false,
      status: 500,
      code: 'UPSTREAM_ERROR',
      error: msg,
    };
  }
}
