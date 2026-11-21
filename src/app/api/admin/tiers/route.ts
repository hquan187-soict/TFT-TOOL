import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import {
  parseBoundedJsonBody,
  verifyAdminRequest,
} from '@/lib/security/admin-auth';
import {
  MAX_ADMIN_BODY_BYTES,
  stripControlChars,
  validateSetId,
} from '@/lib/security/validators';
import type {
  CuratedEntityType,
  CuratedTierRecord,
  TierRank,
} from '@/lib/tier-list/tier-data';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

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

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const rawSetId = searchParams.get('set_id');
  const defaultSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const setId =
    rawSetId && rawSetId.trim().length > 0
      ? validateSetId(rawSetId)
      : defaultSetId;

  if (!setId) {
    return NextResponse.json(
      { ok: false, error: 'Tham số set_id không hợp lệ.' },
      { status: 400 }
    );
  }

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
  const authError = await verifyAdminRequest(request, {
    maxBodyBytes: MAX_ADMIN_BODY_BYTES,
  });
  if (authError) return authError;

  const parsedBody = await parseBoundedJsonBody<PostTierBody>(
    request,
    MAX_ADMIN_BODY_BYTES
  );
  if (!parsedBody.ok) return parsedBody.response;

  const body = parsedBody.data;

  if (body.verifyOnly === true) {
    return NextResponse.json(
      { ok: true, verified: true },
      { headers: NO_STORE_HEADERS }
    );
  }

  const rawEntityId =
    typeof body.entity_id === 'string'
      ? stripControlChars(body.entity_id).trim()
      : '';
  const entityId = rawEntityId.slice(0, 128);

  const defaultSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const setId =
    typeof body.set_id === 'string' && body.set_id.trim().length > 0
      ? validateSetId(body.set_id)
      : defaultSetId;

  const entityType =
    typeof body.entity_type === 'string'
      ? (body.entity_type.trim() as CuratedEntityType)
      : ('' as CuratedEntityType);
  const tier =
    typeof body.tier === 'string'
      ? (body.tier.trim().toUpperCase() as TierRank)
      : ('' as TierRank);

  if (!entityId || rawEntityId.length > 128) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu hoặc vượt quá độ dài entity_id hợp lệ (tối đa 128 ký tự).' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  if (!setId) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu hoặc sai định dạng set_id hợp lệ.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  if (!VALID_ENTITY_TYPES.has(entityType)) {
    return NextResponse.json(
      { ok: false, error: 'entity_type phải là comp, unit, item, trait hoặc augment.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  if (!VALID_TIERS.has(tier)) {
    return NextResponse.json(
      { ok: false, error: 'tier phải là S, A, B, C hoặc D.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const stageTags: string[] = Array.isArray(body.stage_tags)
    ? body.stage_tags
        .filter((s): s is string => typeof s === 'string')
        .map((s) => stripControlChars(s).trim().slice(0, 32))
        .filter((s) => s.length > 0)
        .slice(0, 10)
    : [];

  const notesVi =
    typeof body.notes_vi === 'string'
      ? stripControlChars(body.notes_vi).trim().slice(0, 1000) || null
      : null;

  const notesEn =
    typeof body.notes_en === 'string'
      ? stripControlChars(body.notes_en).trim().slice(0, 1000) || null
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
    console.error('[api/admin/tiers] Failed to init Supabase admin client:', err);
    return NextResponse.json(
      { ok: false, error: 'Không thể khởi tạo kết nối cơ sở dữ liệu quản trị.' },
      { status: 500, headers: NO_STORE_HEADERS }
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
        console.error('[api/admin/tiers] Upsert error:', upsertError);
        return NextResponse.json(
          { ok: false, error: 'Không thể lưu hạng vào cơ sở dữ liệu.' },
          { status: 500, headers: NO_STORE_HEADERS }
        );
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('curated_tiers')) {
      migrationPending = true;
    } else {
      console.error('[api/admin/tiers] Unexpected upsert error:', err);
      return NextResponse.json(
        { ok: false, error: 'Lỗi máy chủ khi lưu hạng.' },
        { status: 500, headers: NO_STORE_HEADERS }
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

  return NextResponse.json(
    {
      ok: true,
      migrationPending,
      data: record,
    },
    { headers: NO_STORE_HEADERS }
  );
}
