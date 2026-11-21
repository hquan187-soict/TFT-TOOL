import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  maskApiKey,
  primeRiotApiKeyCache,
  recordRiotKeyStatus,
} from '@/lib/riot/riot-key-resolver';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

const RIOT_KEY_REGEX = /^RGAPI-[A-Za-z0-9-]{16,}$/;
const RIOT_VN2_STATUS_URL = 'https://vn2.api.riotgames.com/tft/status/v1/platform-data';

interface PostRiotKeyBody {
  apiKey?: unknown;
}

function verifyAdminHeader(request: NextRequest): NextResponse | null {
  const serverKey = process.env.ADMIN_SECRET_KEY;
  if (!serverKey || serverKey.trim().length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Server chưa cấu hình ADMIN_SECRET_KEY.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const providedKey = request.headers.get('x-admin-key') || '';
  const inputBuf = Buffer.from(providedKey.trim(), 'utf8');
  const serverBuf = Buffer.from(serverKey.trim(), 'utf8');

  if (
    inputBuf.length === 0 ||
    inputBuf.length !== serverBuf.length ||
    !crypto.timingSafeEqual(inputBuf, serverBuf)
  ) {
    return NextResponse.json(
      { ok: false, error: 'Mật khẩu admin không đúng hoặc thiếu xác thực.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  return null;
}

function isMissingAdminSecretsTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('schema cache') ||
    ((msg.includes('admin_secrets') || msg.includes('relation') || msg.includes('table')) &&
      (msg.includes('does not exist') ||
        msg.includes('not found') ||
        msg.includes('could not find')))
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authError = verifyAdminHeader(request);
  if (authError) return authError;

  let body: PostRiotKeyBody;
  try {
    body = (await request.json()) as PostRiotKeyBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Payload JSON không hợp lệ.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const rawApiKey = typeof body.apiKey === 'string' ? body.apiKey : '';
  const trimmedKey = rawApiKey.trim();

  if (
    !trimmedKey ||
    /\s/.test(trimmedKey) ||
    !RIOT_KEY_REGEX.test(trimmedKey)
  ) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Riot API Key không hợp lệ (phải có dạng RGAPI-... và không chứa khoảng trắng).',
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  let riotResponse: Response;
  try {
    riotResponse = await fetch(RIOT_VN2_STATUS_URL, {
      method: 'GET',
      headers: {
        'X-Riot-Token': trimmedKey,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Không thể kết nối tới Riot API (vn2) để xác thực key. Key hiện tại được giữ nguyên.',
      },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }

  if (riotResponse.status !== 200) {
    const status = riotResponse.status;
    const message =
      status === 401 || status === 403
        ? `Riot API Key không hợp lệ hoặc đã hết hạn (${status}). Key hiện tại được giữ nguyên.`
        : status === 429
        ? 'Riot API đang giới hạn tốc độ (429). Vui lòng thử lại sau. Key hiện tại được giữ nguyên.'
        : `Riot API trả về lỗi (${status}) khi xác thực key. Key hiện tại được giữ nguyên.`;

    return NextResponse.json(
      {
        ok: false,
        riotStatus: status,
        error: message,
      },
      { status: 422, headers: NO_STORE_HEADERS }
    );
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Server chưa cấu hình Supabase Admin (SUPABASE_SERVICE_ROLE_KEY) để lưu Riot API Key.',
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const nowIso = new Date().toISOString();

  try {
    const { error: upsertError } = await supabaseAdmin
      .from('admin_secrets')
      .upsert(
        {
          key: 'riot_api_key',
          value: trimmedKey,
          last_verified_at: nowIso,
          last_status: 200,
        },
        { onConflict: 'key' }
      );

    if (upsertError) {
      if (isMissingAdminSecretsTableError(upsertError)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Bảng admin_secrets chưa tồn tại trên Supabase. Vui lòng chạy migration 005 trước.',
          },
          { status: 503, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          ok: false,
          error: 'Không thể lưu Riot API Key vào cơ sở dữ liệu Supabase.',
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'Lỗi máy chủ khi lưu Riot API Key vào cơ sở dữ liệu.',
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  primeRiotApiKeyCache(trimmedKey, 'db_override');
  await recordRiotKeyStatus(200, 'Verified via Admin Hot-Swap');

  return NextResponse.json(
    {
      ok: true,
      maskedKey: maskApiKey(trimmedKey),
      source: 'db_override',
      verifiedAt: nowIso,
      message: 'Đã xác thực và lưu Riot API Key mới!',
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
