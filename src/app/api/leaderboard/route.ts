import { NextRequest, NextResponse } from 'next/server';
import { RegionCode } from '@/types/tft';
import { RiotApiError } from '@/lib/riot/client';
import {
  DEFAULT_LEADERBOARD_LIMIT,
  getCachedChallengerLeaderboard,
} from '@/lib/riot/leaderboard';

export const dynamic = 'force-dynamic';

const VALID_REGIONS = new Set<RegionCode>(['vn2', 'kr', 'na1', 'euw1']);

function resolveRegion(raw?: string | null): RegionCode | null {
  if (!raw || !raw.trim()) return 'vn2';
  const normalized = raw.trim().toLowerCase() as RegionCode;
  return VALID_REGIONS.has(normalized) ? normalized : null;
}

/**
 * GET /api/leaderboard
 *
 * Query Parameters:
 * - `region`: `vn2` (default) | `kr` | `na1` | `euw1`
 * - `limit`: optional `1..25` (default `25`)
 * - `refresh`: optional `1` / `true` to bypass 30-minute cache
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const region = resolveRegion(searchParams.get('region'));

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

  const bypassCache =
    searchParams.get('refresh') === '1' ||
    searchParams.get('refresh') === 'true';

  try {
    const leaderboard = await getCachedChallengerLeaderboard(region, {
      limit,
      bypassCache,
    });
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
          'Cache-Control': stale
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

    const message =
      (err as Error).message || 'Không thể tải Bảng Xếp Hạng Thách Đấu từ Riot API.';

    return NextResponse.json(
      {
        success: false,
        code: 'UPSTREAM_ERROR',
        error: message,
      },
      { status: 500 }
    );
  }
}
