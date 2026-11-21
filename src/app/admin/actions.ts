'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { isNonPlayableUnit } from '@/lib/adapters/entity-resolver';
import {
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  getConfiguredAdminSecret,
  verifyAdminKeyConstantTime,
  verifyAdminSessionToken,
} from '@/lib/security/admin-auth';
import {
  checkRateLimit,
  isRateLimitBlocked,
  RATE_LIMIT_PRESETS,
} from '@/lib/security/rate-limit';
import type {
  MetaComp,
  StaticEntity,
  TierRating,
  HexPosition,
  CompGuideNotes,
  Set19UnlockableMechanic,
} from '@/types/tft';

// ─── Constants ───────────────────────────────────────────────────────────────

const ADMIN_COOKIE_NAME = 'tft_admin_session';
const ADMIN_COOKIE_MAX_AGE = ADMIN_SESSION_TTL_SECONDS; // 24 hours

// ─── Auth Actions ────────────────────────────────────────────────────────────

/**
 * Verifies the admin secret key against the server env var using SHA-256 + timingSafeEqual
 * with 5-strike / 15-minute IP brute-force lockout.
 * On success, issues an HMAC-SHA256 signed HTTP-only cookie valid for 24 hours.
 */
export async function verifyAdminKey(inputKey: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const serverKey = getConfiguredAdminSecret();
  if (!serverKey) {
    return {
      success: false,
      error: 'Server chưa cấu hình ADMIN_SECRET_KEY hợp lệ.',
    };
  }

  let reqLike: { headers: Pick<Headers, 'get'> } = { headers: new Headers() };
  try {
    const reqHeaders = await headers();
    reqLike = { headers: reqHeaders };
  } catch {
    // Non-request context fallback
  }

  const lockoutCheck = await isRateLimitBlocked(
    reqLike,
    RATE_LIMIT_PRESETS.adminAuthFail
  );
  if (!lockoutCheck.allowed) {
    return {
      success: false,
      error: `Quá nhiều lần đăng nhập admin sai. Vui lòng thử lại sau ${lockoutCheck.retryAfterSeconds} giây.`,
    };
  }

  if (!inputKey || inputKey.trim().length === 0) {
    return { success: false, error: 'Vui lòng nhập mật khẩu admin.' };
  }

  if (!verifyAdminKeyConstantTime(inputKey, serverKey)) {
    const failRecord = await checkRateLimit(
      reqLike,
      RATE_LIMIT_PRESETS.adminAuthFail
    );
    if (!failRecord.allowed) {
      return {
        success: false,
        error: `Quá nhiều lần đăng nhập admin sai. Vui lòng thử lại sau ${failRecord.retryAfterSeconds} giây.`,
      };
    }

    return { success: false, error: 'Mật khẩu admin không đúng.' };
  }

  const signedToken = createAdminSessionToken(serverKey, ADMIN_COOKIE_MAX_AGE);

  // Set HMAC-signed HTTP-only session cookie
  try {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, signedToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ADMIN_COOKIE_MAX_AGE,
      path: '/',
    });
  } catch {
    // Non-request context fallback
  }

  return { success: true };
}

/**
 * Checks if the current request has a valid, non-expired HMAC-signed admin session cookie.
 */
export async function checkAdminSession(): Promise<boolean> {
  const serverKey = getConfiguredAdminSecret();
  if (!serverKey) {
    return false;
  }

  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_COOKIE_NAME);
    return verifyAdminSessionToken(session?.value, serverKey);
  } catch {
    return false;
  }
}

/**
 * Logs out the admin by deleting the session cookie.
 */
export async function logoutAdmin(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(ADMIN_COOKIE_NAME);
  } catch {
    // Non-request context fallback
  }
}

// ─── Data Fetching Actions ───────────────────────────────────────────────────

/**
 * Server Action: Fetch all meta_comps for the active set.
 * Uses supabaseAdmin (service-role) so this works regardless of RLS.
 */
export async function fetchCompsForAdmin(): Promise<{
  comps: MetaComp[];
  error?: string;
}> {
  try {
    const isAuthed = await checkAdminSession();
    if (!isAuthed) {
      return { comps: [], error: 'Chưa xác thực admin.' };
    }

    const supabase = getSupabaseAdmin();
    const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

    const { data, error } = await supabase
      .from('meta_comps')
      .select('*')
      .eq('set_id', activeSetId)
      .order('is_pinned', { ascending: false })
      .order('avg_placement', { ascending: true });

    if (error) {
      return { comps: [], error: `Lỗi truy vấn: ${error.message}` };
    }

    return { comps: (data as MetaComp[]) ?? [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { comps: [], error: message };
  }
}

function isValidPngUrl(url?: string | null): boolean {
  if (!url) return false;
  if (
    url.includes('placeholder') ||
    url.endsWith('/none') ||
    /\.(tex|dds)$/i.test(url) ||
    url.includes('{')
  ) {
    return false;
  }
  return true;
}

function mergeAdminChampions(
  liveChampions: StaticEntity[],
  activeSetId: string
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  const validLive = liveChampions.filter(
    (c) =>
      c &&
      c.id &&
      !isNonPlayableUnit(c.id) &&
      c.cost >= 1 &&
      c.cost <= 7
  );

  if (!isSet19) {
    return validLive;
  }

  const liveByKey = new Map<string, StaticEntity>();
  for (const row of validLive) {
    liveByKey.set(row.id.toLowerCase(), row);
    if (row.name) liveByKey.set(row.name.trim().toLowerCase(), row);
    const nameEn = row.name_en || row.mechanics?.name_en;
    if (nameEn) liveByKey.set(nameEn.trim().toLowerCase(), row);
  }

  return SET19_CHAMPIONS.map((gt) => {
    const live =
      liveByKey.get(gt.id.toLowerCase()) ??
      liveByKey.get(gt.name.toLowerCase()) ??
      liveByKey.get(gt.nameEn.toLowerCase());

    const liveMech = live?.mechanics as Set19UnlockableMechanic | undefined;
    const isLocked =
      gt.isLocked ||
      liveMech?.type === 'unlockable' ||
      Boolean(liveMech?.isLocked);

    const mechanics: StaticEntity['mechanics'] = isLocked
      ? {
          ...(liveMech || {}),
          type: 'unlockable',
          name_en: liveMech?.name_en || gt.nameEn,
          traits_en: liveMech?.traits_en || gt.traitsEn,
          isLocked: true,
          unlockCategory:
            liveMech?.unlockCategory || gt.unlockCategory || 'flexible',
          unlockCondition_vi:
            liveMech?.unlockCondition_vi ||
            liveMech?.unlockConditionVi ||
            gt.unlockCondition_vi,
          unlockCondition_en:
            liveMech?.unlockCondition_en ||
            liveMech?.unlockCondition ||
            gt.unlockCondition_en,
          slotsRequired: liveMech?.slotsRequired ?? gt.slotsRequired,
        }
      : {
          ...(live?.mechanics || {}),
          type: 'standard',
          name_en: live?.mechanics?.name_en || gt.nameEn,
          traits_en: live?.mechanics?.traits_en || gt.traitsEn,
        };

    return {
      id: live?.id || gt.id,
      set_id: live?.set_id || activeSetId,
      entity_type: 'champion',
      name: live?.name || gt.name,
      name_en: live?.name_en || live?.mechanics?.name_en || gt.nameEn,
      icon_url: isValidPngUrl(live?.icon_url) ? live!.icon_url : gt.icon,
      cost:
        live?.cost && live.cost >= 1 && live.cost <= 7 ? live.cost : gt.cost,
      traits:
        live?.traits && live.traits.length > 0 ? live.traits : gt.traits,
      stats: live?.stats ?? {},
      mechanics,
    };
  });
}

/**
 * Server Action: Fetch all champion static entities for the active set.
 * Supports 1g–7g units and merges Set 19 ground-truth Unlockable metadata.
 */
export async function fetchChampionsForAdmin(): Promise<{
  champions: StaticEntity[];
  error?: string;
}> {
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  try {
    const isAuthed = await checkAdminSession();
    if (!isAuthed) {
      return { champions: [], error: 'Chưa xác thực admin.' };
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('static_entities')
      .select('id, name, icon_url, cost, entity_type, set_id, traits, stats, mechanics')
      .eq('set_id', activeSetId)
      .eq('entity_type', 'champion')
      .order('cost', { ascending: true });

    if (error) {
      if (activeSetId.toUpperCase().includes('19')) {
        return { champions: mergeAdminChampions([], activeSetId) };
      }
      return { champions: [], error: `Lỗi truy vấn: ${error.message}` };
    }

    return {
      champions: mergeAdminChampions((data as StaticEntity[]) ?? [], activeSetId),
    };
  } catch (err) {
    if (activeSetId.toUpperCase().includes('19')) {
      return { champions: mergeAdminChampions([], activeSetId) };
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { champions: [], error: message };
  }
}

/**
 * Server Action: Fetch all item static entities for the active set.
 * Used by the board editor item picker.
 */
export async function fetchItemsForAdmin(): Promise<{
  items: StaticEntity[];
  error?: string;
}> {
  try {
    const isAuthed = await checkAdminSession();
    if (!isAuthed) {
      return { items: [], error: 'Chưa xác thực admin.' };
    }

    const supabase = getSupabaseAdmin();
    const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

    const { data, error } = await supabase
      .from('static_entities')
      .select('id, name, icon_url, cost, entity_type, set_id, traits, stats, mechanics')
      .eq('set_id', activeSetId)
      .eq('entity_type', 'item')
      .not('name', 'ilike', 'tft_item_name_%')
      .not('name', 'ilike', '@%')
      .order('name', { ascending: true })
      .limit(600);

    if (error) {
      return { items: [], error: `Lỗi truy vấn: ${error.message}` };
    }

    return { items: (data as StaticEntity[]) ?? [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { items: [], error: message };
  }
}

// ─── Save / Update Action ────────────────────────────────────────────────────

export interface SaveCompPayload {
  comp_signature: string;
  custom_name?: string;
  tier_override?: TierRating | 'Auto';
  is_pinned?: boolean;
  board_positioning?: HexPosition[];
  guide_notes?: Partial<CompGuideNotes>;
}

/**
 * Server Action: Save admin-curated fields for a meta comp.
 * Only updates the admin-editable columns (custom_name, tier_override,
 * is_pinned, board_positioning, guide_notes).
 * Triggers revalidatePath('/') to bust the ISR cache.
 */
export async function saveComp(payload: SaveCompPayload): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const isAuthed = await checkAdminSession();
    if (!isAuthed) {
      return { success: false, error: 'Chưa xác thực admin.' };
    }

    if (!payload.comp_signature) {
      return { success: false, error: 'Thiếu comp_signature.' };
    }

    const supabase = getSupabaseAdmin();
    const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

    // Build update payload — only include fields that are explicitly provided
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (payload.custom_name !== undefined) {
      updateData.custom_name = payload.custom_name || null;
    }

    if (payload.tier_override !== undefined) {
      // 'Auto' means remove the override (null in DB)
      updateData.tier_override =
        payload.tier_override === 'Auto' ? null : payload.tier_override;
    }

    if (payload.is_pinned !== undefined) {
      updateData.is_pinned = payload.is_pinned;
    }

    if (payload.board_positioning !== undefined) {
      updateData.board_positioning = payload.board_positioning;
    }

    if (payload.guide_notes !== undefined) {
      // Merge guide_notes: first fetch existing, then merge
      const { data: existingComp } = await supabase
        .from('meta_comps')
        .select('guide_notes')
        .eq('comp_signature', payload.comp_signature)
        .eq('set_id', activeSetId)
        .maybeSingle();

      const existingNotes =
        (existingComp?.guide_notes as Partial<CompGuideNotes>) ?? {};
      updateData.guide_notes = { ...existingNotes, ...payload.guide_notes };
    }

    const { error } = await supabase
      .from('meta_comps')
      .update(updateData)
      .eq('comp_signature', payload.comp_signature)
      .eq('set_id', activeSetId);

    if (error) {
      return { success: false, error: `Lỗi lưu: ${error.message}` };
    }

    // Bust ISR cache so changes appear immediately on the public home page and admin
    try {
      revalidatePath('/');
      revalidatePath('/admin');
    } catch {
      // Non-request context fallback
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: message };
  }
}
