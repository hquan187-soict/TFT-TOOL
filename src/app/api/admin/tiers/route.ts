import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type {
  CuratedEntityType,
  CuratedTierRecord,
  TierRank,
} from '@/lib/tier-list/tier-data';

const VALID_ENTITY_TYPES = new Set<CuratedEntityType>([
  'comp',
  'unit',
  'item',
  'trait',
  'augment',
]);

const VALID_TIERS = new Set<TierRank>(['S', 'A', 'B', 'C', 'D']);

interface PostTierBody {
  verifyOnly?: boolean;
  entity_id?: unknown;
  set_id?: unknown;
  entity_type?: unknown;
  tier?: unknown;
  stage_tags?: unknown;
  notes_vi?: unknown;
  notes_en?: unknown;
}

function isMissingCuratedTableError(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('curated_tiers') && (msg.includes('does not exist') || msg.includes('schema cache'));
}

function verifyAdminHeader(request: NextRequest): NextResponse | null {
  const serverKey = process.env.ADMIN_SECRET_KEY;
  if (!serverKey || serverKey.trim().length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Server chưa cấu hình ADMIN_SECRET_KEY.' },
      { status: 500 }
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
      { status: 401 }
    );
  }

  return null;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const setId =
    searchParams.get('set_id')?.trim() ||
    process.env.NEXT_PUBLIC_ACTIVE_SET_ID ||
    'TFT19';

  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, data: [] as CuratedTierRecord[] });
  }

  try {
    const { data, error } = await supabase
      .from('curated_tiers')
      .select('entity_id, set_id, entity_type, tier, stage_tags, notes_vi, notes_en, updated_at')
      .eq('set_id', setId)
      .order('updated_at', { ascending: false });

    if (error) {
      if (isMissingCuratedTableError(error)) {
        return NextResponse.json({
          ok: true,
          data: [] as CuratedTierRecord[],
          migrationPending: true,
        });
      }
      return NextResponse.json({
        ok: true,
        data: [] as CuratedTierRecord[],
      });
    }

    return NextResponse.json({
      ok: true,
      data: (data as CuratedTierRecord[]) ?? [],
    });
  } catch {
    return NextResponse.json({
      ok: true,
      data: [] as CuratedTierRecord[],
    });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authError = verifyAdminHeader(request);
  if (authError) return authError;

  let body: PostTierBody;
  try {
    body = (await request.json()) as PostTierBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Payload JSON không hợp lệ.' },
      { status: 400 }
    );
  }

  if (body.verifyOnly === true) {
    return NextResponse.json({ ok: true, verified: true });
  }

  const entityId =
    typeof body.entity_id === 'string' ? body.entity_id.trim() : '';
  const setId =
    typeof body.set_id === 'string' && body.set_id.trim().length > 0
      ? body.set_id.trim()
      : process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const entityType =
    typeof body.entity_type === 'string'
      ? (body.entity_type.trim() as CuratedEntityType)
      : ('' as CuratedEntityType);
  const tier =
    typeof body.tier === 'string'
      ? (body.tier.trim().toUpperCase() as TierRank)
      : ('' as TierRank);

  if (!entityId) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu entity_id hợp lệ.' },
      { status: 400 }
    );
  }
  if (!setId) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu set_id hợp lệ.' },
      { status: 400 }
    );
  }
  if (!VALID_ENTITY_TYPES.has(entityType)) {
    return NextResponse.json(
      { ok: false, error: 'entity_type phải là comp, unit, item, trait hoặc augment.' },
      { status: 400 }
    );
  }
  if (!VALID_TIERS.has(tier)) {
    return NextResponse.json(
      { ok: false, error: 'tier phải là S, A, B, C hoặc D.' },
      { status: 400 }
    );
  }

  const stageTags: string[] = Array.isArray(body.stage_tags)
    ? body.stage_tags
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim())
    : [];

  const notesVi =
    typeof body.notes_vi === 'string'
      ? body.notes_vi.trim() || null
      : body.notes_vi === null
      ? null
      : null;

  const notesEn =
    typeof body.notes_en === 'string'
      ? body.notes_en.trim() || null
      : body.notes_en === null
      ? null
      : null;

  const nowIso = new Date().toISOString();
  const record: CuratedTierRecord = {
    entity_id: entityId,
    set_id: setId,
    entity_type: entityType,
    tier,
    stage_tags: stageTags,
    notes_vi: notesVi,
    notes_en: notesEn,
    updated_at: nowIso,
  };

  let admin;
  try {
    admin = getSupabaseAdmin();
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Không thể khởi tạo Supabase Admin client.',
      },
      { status: 500 }
    );
  }

  let migrationPending = false;

  try {
    const { error: upsertError } = await admin
      .from('curated_tiers')
      .upsert(record, { onConflict: 'entity_id,set_id' });

    if (upsertError) {
      if (isMissingCuratedTableError(upsertError)) {
        migrationPending = true;
      } else {
        return NextResponse.json(
          { ok: false, error: `Lỗi lưu curated_tiers: ${upsertError.message}` },
          { status: 500 }
        );
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('curated_tiers')) {
      migrationPending = true;
    } else {
      return NextResponse.json(
        { ok: false, error: msg || 'Lỗi máy chủ khi lưu hạng.' },
        { status: 500 }
      );
    }
  }

  // Keep meta_comps / static_entities.mechanics synced so Right Wing W3 & Homepage stay aligned
  try {
    if (entityType === 'comp') {
      await admin
        .from('meta_comps')
        .update({
          tier_override: tier,
          updated_at: nowIso,
        })
        .eq('comp_signature', entityId)
        .eq('set_id', setId);
    } else {
      const { data: existingRow } = await admin
        .from('static_entities')
        .select('id, mechanics')
        .eq('id', entityId)
        .eq('set_id', setId)
        .maybeSingle();

      if (existingRow) {
        const existingMech =
          existingRow.mechanics && typeof existingRow.mechanics === 'object'
            ? (existingRow.mechanics as Record<string, unknown>)
            : { type: 'standard' };
        const nextMech: Record<string, unknown> = {
          ...existingMech,
          tier,
          ...(stageTags.length > 0 ? { stage_tags: stageTags } : {}),
        };

        await admin
          .from('static_entities')
          .update({
            mechanics: nextMech,
            updated_at: nowIso,
          })
          .eq('id', entityId)
          .eq('set_id', setId);
      }
    }
  } catch {
    // Non-fatal secondary sync (e.g. ground-truth-only entities not yet in static_entities)
  }

  try {
    revalidatePath('/tier-list');
    revalidatePath('/');
    revalidatePath('/', 'layout');
  } catch {
    // Non-request context fallback
  }

  return NextResponse.json({
    ok: true,
    migrationPending,
    data: record,
  });
}
