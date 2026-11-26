import { NextRequest, NextResponse } from 'next/server';
import { RiotApiError } from '@/lib/riot/client';
import {
  DEFAULT_LEADERBOARD_LIMIT,
  getCachedChallengerLeaderboard,
} from '@/lib/riot/leaderboard';
import {
  checkRateLimit,
  createRateLimitResponse,
  RATE_LIMIT_PRESETS,
} from '@/lib/security/rate-limit';
import { validateRegion } from '@/lib/security/validators';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const LEADERBOARD_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;
const lastLeaderboardRefreshByRegion = new Map<string, number>();

/**
 * GET /api/leaderboard
 *
 * Query Parameters:
 * - `region`: `vn2` (default) | `kr` | `na1` | `euw1`
 * - `limit`: optional `1..25` (default `25`)
 * - `refresh`: optional `1` / `true` to bypass 30-minute cache
 */
export async function GET(request: NextRequest) {
  const rateLimit = await checkRateLimit(request, RATE_LIMIT_PRESETS.leaderboard);
  if (!rateLimit.allowed) {
    return createRateLimitResponse(
      rateLimit.retryAfterSeconds,
      'Bạn đang tải bảng xếp hạng quá nhanh. Vui lòng thử lại sau ít giây.'
    );
  }

  const { searchParams } = request.nextUrl;
  const region = validateRegion(searchParams.get('region'), true);

  if (!region) {
    return NextResponse.json(
      {
        success: false,
        code: 'BAD_REQUEST',
        error: 'Khu vực không hợp lệ. Hỗ trợ: vn2, kr, na1, euw1.',
      },
      { status: 400 }
    );
  }

  const rawLimit = searchParams.get('limit');
  const parsedLimit = rawLimit ? parseInt(rawLimit, 10) : DEFAULT_LEADERBOARD_LIMIT;
  const limit = Number.isFinite(parsedLimit)
    ? Math.min(Math.max(1, parsedLimit), DEFAULT_LEADERBOARD_LIMIT)
    : DEFAULT_LEADERBOARD_LIMIT;

  const wantsBypass =
    searchParams.get('refresh') === '1' ||
    searchParams.get('refresh') === 'true';

  let bypassCache = false;
  if (wantsBypass) {
    const nowMs = Date.now();
    const lastRefresh = lastLeaderboardRefreshByRegion.get(region) || 0;
    const elapsed = nowMs - lastRefresh;
    if (lastRefresh > 0 && elapsed < LEADERBOARD_REFRESH_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((LEADERBOARD_REFRESH_COOLDOWN_MS - elapsed) / 1000)
      );
      return createRateLimitResponse(
        retryAfterSeconds,
        `Bảng xếp hạng khu vực ${region.toUpperCase()} đang trong thời gian bảo vệ chống spam. Vui lòng đợi ${retryAfterSeconds} giây nữa để làm mới.`
      );
    }
    bypassCache = true;
  }

  try {
    const leaderboard = await getCachedChallengerLeaderboard(region, {
      limit,
      bypassCache,
    });
    if (bypassCache && !leaderboard.stale) {
      lastLeaderboardRefreshByRegion.set(region, Date.now());
    }
    const { stale, notice, ...data } = leaderboard;

    return NextResponse.json(
      {
        success: true,
        data,
        cutoffs: data.cutoffs ?? null,
        ...(stale
          ? {
              stale: true,
              notice:
                notice ||
                'Riot API Key đã hết hạn (403) — đang hiển thị dữ liệu cache gần nhất.',
            }
          : {}),
      },
      {
        status: 200,
        headers: {
          'Cache-Control':
            stale || bypassCache
              ? 'no-store'
              : 'public, s-maxage=1800, stale-while-revalidate=120',
        },
      }
    );
  } catch (err: unknown) {
    if (err instanceof RiotApiError) {
      const headers: Record<string, string> = {};
      if (err.status === 429 && err.retryAfterSeconds) {
        headers['Retry-After'] = String(err.retryAfterSeconds);
      }
      if (err.status === 401 || err.status === 403) {
        headers['Cache-Control'] = 'no-store';
      }

      return NextResponse.json(
        {
          success: false,
          code: err.code,
          retryAfterSeconds: err.retryAfterSeconds,
          error: err.message,
          ...(err.status === 401 || err.status === 403 ? { notice: err.message } : {}),
        },
        { status: err.status, headers }
      );
    }

    console.error('[api/leaderboard] Unexpected error:', err);

    return NextResponse.json(
      {
        success: false,
        code: 'UPSTREAM_ERROR',
        error: 'Không thể tải Bảng Xếp Hạng Thách Đấu từ Riot API. Vui lòng thử lại sau.',
      },
      { status: 500 }
    );
  }
}
