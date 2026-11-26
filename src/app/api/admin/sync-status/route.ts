import { NextRequest, NextResponse } from 'next/server';
import { getActiveRiotKeyInfo } from '@/lib/riot/riot-key-resolver';
import { verifyAdminRequest } from '@/lib/security/admin-auth';
import { getSystemSyncStatuses } from '@/lib/sync/sync-status';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = await verifyAdminRequest(request);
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
  } catch (err) {
    console.error('[api/admin/sync-status] Unexpected error:', err);
    return NextResponse.json(
      { ok: false, error: 'Không thể đọc trạng thái đồng bộ hệ thống.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
