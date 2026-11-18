import { NextRequest, NextResponse } from 'next/server';
import { RegionCode } from '@/types/tft';
import {
  getCachedPlayerProfile,
  parseRiotIdInput,
} from '@/lib/riot/client';
import { refreshPlayerAction } from '@/lib/riot/actions';

const VALID_REGIONS = new Set<RegionCode>(['vn2', 'kr', 'na1', 'euw1']);

function resolveRegion(raw?: string | null): RegionCode {
  const normalized = (raw || 'vn2').trim().toLowerCase() as RegionCode;
  return VALID_REGIONS.has(normalized) ? normalized : 'vn2';
}

/**
 * GET /api/player
 *
 * Query Parameters:
 * - `region`: `vn2` (default) | `kr` | `na1` | `euw1`
 * - `q`: Riot ID string (e.g. `Y TASK D2JP#1129`)
 *   OR `gameName` + `tagLine` (also accepts `name` + `tag`)
 * - `refresh`: optional `1` / `true` to trigger cooldown-protected manual refresh
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const region = resolveRegion(searchParams.get('region'));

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
      tagLine = rawTagLine.replace(/^#/, '');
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
        error:
          'Thiếu tham số truy vấn người chơi. Truyền `q=Tên#Tag` hoặc `gameName=Tên&tagLine=Tag`.',
      },
      { status: 400 }
    );
  }

  const shouldRefresh =
    searchParams.get('refresh') === '1' ||
    searchParams.get('refresh') === 'true';

  if (shouldRefresh) {
    const refreshResult = await refreshPlayerAction(region, gameName, tagLine);
    const status = refreshResult.success
      ? 200
      : refreshResult.isCooldown
      ? 429
      : refreshResult.error?.includes('Không tìm thấy')
      ? 404
      : 500;
    return NextResponse.json(refreshResult, { status });
  }

  try {
    const data = await getCachedPlayerProfile(region, gameName, tagLine);
    return NextResponse.json(
      {
        success: true,
        data,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
        },
      }
    );
  } catch (err: unknown) {
    const message =
      (err as Error).message || 'Không thể truy vấn hồ sơ người chơi từ Riot API.';
    const status = message.includes('Không tìm thấy') || message.includes('404')
      ? 404
      : message.includes('429')
      ? 429
      : 500;

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status }
    );
  }
}
