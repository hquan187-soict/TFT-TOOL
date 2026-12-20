import { revalidatePath, revalidateTag } from 'next/cache';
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

// Refresh only the known data consumers. Never accept arbitrary paths or tags from a caller.
export async function POST(request: NextRequest): Promise<NextResponse> {
  const authError = await verifyAdminRequest(request);
  if (authError) return authError;
  for (const tag of ['sync-status', 'shell-data', 'meta-comps', 'ai-meta', 'champion-builds']) {
    revalidateTag(tag);
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({ refreshed: true }, { headers: NO_STORE_HEADERS });
}
