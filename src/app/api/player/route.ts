import { NextRequest, NextResponse } from 'next/server';
import {
  CachedPlayerProfileResult,
  getCachedPlayerProfile,
  parseRiotIdInput,
  PLAYER_PROFILE_SCHEMA_VERSION,
  RiotApiError,
} from '@/lib/riot/client';
import { refreshPlayerAction } from '@/lib/riot/actions';
import {
  checkRateLimit,
  createRateLimitResponse,
  RATE_LIMIT_PRESETS,
} from '@/lib/security/rate-limit';
import { validateRegion, validateRiotId } from '@/lib/security/validators';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * GET /api/player
 *
 * Query Parameters:
 * - `region`: `vn2` (default) | `kr` | `na1` | `euw1`
 * - `q`: Riot ID string (e.g. `Ngườibàkhôngtay#qh187`)
 *   OR `gameName` + `tagLine` (also accepts `name` + `tag`)
 * - `refresh`: optional `1` / `true` to trigger cooldown-protected manual refresh
 */
export async function GET(request: NextRequest) {
  const rateLimit = await checkRateLimit(request, RATE_LIMIT_PRESETS.playerLookup);
  if (!rateLimit.allowed) {
    return createRateLimitResponse(
      rateLimit.retryAfterSeconds,
      'Bạn đang tra cứu quá nhanh. Vui lòng thử lại sau ít giây.'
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

  const rawGameName =
    searchParams.get('gameName')?.trim() ||
    searchParams.get('name')?.trim() ||
    '';
  const rawTagLine =
    searchParams.get('tagLine')?.trim() ||
    searchParams.get('tag')?.trim() ||
    '';
  const rawQuery = searchParams.get('q')?.trim() || '';

  let gameName = '';
  let tagLine = '';

  if (rawGameName) {
    if (rawTagLine) {
      gameName = rawGameName;
      tagLine = rawTagLine.replace(/^#/, '').trim();
    } else {
      const parsed = parseRiotIdInput(rawGameName, region);
      gameName = parsed.gameName;
      tagLine = parsed.tagLine;
    }
  } else if (rawQuery) {
    const parsed = parseRiotIdInput(rawQuery, region);
    gameName = parsed.gameName;
    tagLine = parsed.tagLine;
  }

  if (!gameName) {
    return NextResponse.json(
      {
        success: false,
        code: 'BAD_REQUEST',
        error:
          'Thiếu tham số truy vấn người chơi. Truyền `q=Tên#Tag` hoặc `gameName=Tên&tagLine=Tag`.',
      },
      { status: 400 }
    );
  }

  const riotIdValidation = validateRiotId(gameName, tagLine);
  if (!riotIdValidation.valid) {
    return NextResponse.json(
      {
        success: false,
        code: 'BAD_REQUEST',
        error: riotIdValidation.error,
      },
      { status: 400 }
    );
  }

  const validGameName = riotIdValidation.gameName;
  const validTagLine = riotIdValidation.tagLine;

  const shouldRefresh =
    searchParams.get('refresh') === '1' ||
    searchParams.get('refresh') === 'true';

  if (shouldRefresh) {
    const refreshResult = await refreshPlayerAction(
      region,
      validGameName,
      validTagLine
    );
    const status = refreshResult.success
      ? 200
      : refreshResult.status ??
        (refreshResult.isCooldown ? 429 : 500);

    const headers: Record<string, string> = {};
    if (
      status === 429 &&
      (refreshResult.retryAfterSeconds || refreshResult.remainingCooldownSeconds)
    ) {
      headers['Retry-After'] = String(
        refreshResult.retryAfterSeconds ?? refreshResult.remainingCooldownSeconds
      );
    }

    if (refreshResult.success && refreshResult.data) {
      const payloadWithStale = refreshResult.data as CachedPlayerProfileResult;
      if (payloadWithStale.stale) {
        const { stale, notice, ...cleanData } = payloadWithStale;
        headers['Cache-Control'] = 'no-store';
        return NextResponse.json(
          {
            success: true,
            data: cleanData,
            stale: Boolean(stale),
            notice:
              notice ||
              'Riot API Key đã hết hạn (403) — đang hiển thị dữ liệu cache gần nhất.',
          },
          { status: 200, headers }
        );
      }
    }

    if (!refreshResult.success && (status === 401 || status === 403)) {
      headers['Cache-Control'] = 'no-store';
    }

    return NextResponse.json(refreshResult, { status, headers });
  }

  try {
    const profile = await getCachedPlayerProfile(
      region,
      validGameName,
      validTagLine
    );
    const { stale, notice, ...data } = profile;

    return NextResponse.json(
      {
        success: true,
        data,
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
            : 'public, s-maxage=300, stale-while-revalidate=60',
          'X-Player-Schema-Version': String(PLAYER_PROFILE_SCHEMA_VERSION),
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

    console.error('[api/player] Unexpected error:', err);

    return NextResponse.json(
      {
        success: false,
        code: 'UPSTREAM_ERROR',
        error: 'Không thể truy vấn hồ sơ người chơi từ Riot API. Vui lòng thử lại sau.',
      },
      { status: 500 }
    );
  }
}
