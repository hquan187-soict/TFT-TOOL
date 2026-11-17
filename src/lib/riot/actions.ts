'use server';

import { revalidateTag } from 'next/cache';
import { RegionCode } from '@/types/tft';
import { getCachedPlayerProfile, fetchRawPlayerProfile } from './client';
import { PlayerLookupResult, PlayerProfileData } from './types';

// In-memory tracker for client refresh cooldowns per player identifier
const lastRefreshTimes = new Map<string, number>();
const REFRESH_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

function parseRiotId(query: string, region: RegionCode): { gameName: string; tagLine: string } {
  const trimmed = query.trim();
  if (trimmed.includes('#')) {
    const parts = trimmed.split('#');
    const gameName = parts[0].trim();
    const tagLine = parts.slice(1).join('#').trim();
    return { gameName, tagLine };
  }

  // Default tags by region
  let defaultTag = 'VN2';
  if (region === 'kr') defaultTag = 'KR1';
  else if (region === 'na1') defaultTag = 'NA1';
  else if (region === 'euw1') defaultTag = 'EUW';

  return {
    gameName: trimmed,
    tagLine: defaultTag,
  };
}

export async function searchPlayerAction(
  region: RegionCode,
  rawQuery: string
): Promise<PlayerLookupResult> {
  try {
    if (!rawQuery || !rawQuery.trim()) {
      return {
        success: false,
        error: 'Vui lòng nhập tên người chơi (ví dụ: Tên#VN2)',
      };
    }

    const { gameName, tagLine } = parseRiotId(rawQuery, region);
    if (!gameName) {
      return {
        success: false,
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
    const msg = (err as Error).message || 'Có lỗi xảy ra khi tra cứu.';
    return {
      success: false,
      error: msg,
    };
  }
}

export async function refreshPlayerAction(
  region: RegionCode,
  gameName: string,
  tagLine: string
): Promise<PlayerLookupResult> {
  const cacheKey = `${region}:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`;
  const now = Date.now();
  const lastRefresh = lastRefreshTimes.get(cacheKey) || 0;
  const elapsed = now - lastRefresh;

  if (elapsed < REFRESH_COOLDOWN_MS && lastRefresh > 0) {
    const remainingSeconds = Math.ceil((REFRESH_COOLDOWN_MS - elapsed) / 1000);
    return {
      success: false,
      isCooldown: true,
      remainingCooldownSeconds: remainingSeconds,
      error: `Dữ liệu đang được bảo vệ chống spam (5 phút). Vui lòng đợi ${remainingSeconds} giây nữa để làm mới.`,
    };
  }

  try {
    // Invalidate next/cache tag for player-profile
    try {
      revalidateTag('player-profile');
    } catch {
      // Silently ignore if called outside Next.js request context (e.g. unit tests / scripts)
    }

    // Fetch fresh profile directly
    const freshData = await fetchRawPlayerProfile(region, gameName, tagLine);
    lastRefreshTimes.set(cacheKey, now);

    return {
      success: true,
      data: freshData,
    };
  } catch (err: unknown) {
    const msg = (err as Error).message || 'Không thể làm mới dữ liệu từ Riot API.';
    return {
      success: false,
      error: msg,
    };
  }
}
