import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getActiveRiotKeyInfo } from '@/lib/riot/riot-key-resolver';
import { getSystemSyncStatuses } from '@/lib/sync/sync-status';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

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

export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = verifyAdminHeader(request);
  if (authError) return authError;

  try {
    const [syncResult, keyInfo] = await Promise.all([
      getSystemSyncStatuses(),
      getActiveRiotKeyInfo(),
    ]);

    const available = syncResult?.available ?? false;
    const rows = syncResult?.rows ?? [];
    const statuses = syncResult?.byJob ?? {};

    return NextResponse.json(
      {
        ok: true,
        available,
        statuses,
        rows,
        riotKey: {
          configured: keyInfo.source !== 'none' && keyInfo.apiKey.length > 0,
          maskedKey: keyInfo.maskedKey || null,
          source: keyInfo.source,
          lastVerifiedAt: keyInfo.lastVerifiedAt,
          lastStatus: keyInfo.lastStatus,
        },
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Không thể đọc trạng thái đồng bộ hệ thống.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
