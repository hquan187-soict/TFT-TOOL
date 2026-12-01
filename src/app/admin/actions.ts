'use server';

import { equipmentForSet } from '@/lib/data/catalog/equipment';
import { revalidatePath, revalidateTag } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { isNonPlayableUnit } from '@/lib/adapters/entity-resolver';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import {
  ADMIN_COOKIE_NAME,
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
import {
  isSafeHttpUrl,
  isWithinByteLimit,
  MAX_ADMIN_BODY_BYTES,
  stripControlChars,
} from '@/lib/security/validators';
import type {
  MetaComp,
  StaticEntity,
  TierRating,
  HexPosition,
  CompGuideNotes,
  Set19UnlockableMechanic,
} from '@/types/tft';

// ─── Constants ───────────────────────────────────────────────────────────────

const ADMIN_COOKIE_MAX_AGE = ADMIN_SESSION_TTL_SECONDS; // 24 hours
const VALID_COMP_TIERS = new Set<string>([
  'Auto',
  'S',
  'A',
  'B',
  'C',
  'D',
  'Spicy',
  'SPECIAL',
]);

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
      sameSite: 'strict',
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

    const { data, error } = await supabase
      .from('meta_comps')
      .select('*')
      .eq('set_id', ACTIVE_SET_ID)
      .order('is_pinned', { ascending: false })
      .order('avg_placement', { ascending: true });

    if (error) {
      console.error('[admin/actions] fetchCompsForAdmin error:', error);
      return { comps: [], error: 'Không thể tải danh sách đội hình từ cơ sở dữ liệu.' };
    }

    return { comps: (data as MetaComp[]) ?? [] };
  } catch (err) {
    console.error('[admin/actions] fetchCompsForAdmin exception:', err);
    return { comps: [], error: 'Lỗi máy chủ khi tải danh sách đội hình.' };
  }
}

function isValidPngUrl(url?: string | null): boolean {
  if (!url || !isSafeHttpUrl(url)) return false;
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
  const activeSetId = ACTIVE_SET_ID;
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
      console.error('[admin/actions] fetchChampionsForAdmin error:', error);
      return { champions: [], error: 'Không thể tải danh sách tướng.' };
    }

    return {
      champions: mergeAdminChampions((data as StaticEntity[]) ?? [], activeSetId),
    };
  } catch (err) {
    if (activeSetId.toUpperCase().includes('19')) {
      return { champions: mergeAdminChampions([], activeSetId) };
    }
    console.error('[admin/actions] fetchChampionsForAdmin exception:', err);
    return { champions: [], error: 'Lỗi máy chủ khi tải danh sách tướng.' };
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

    const { data, error } = await supabase
      .from('static_entities')
      .select('id, name, icon_url, cost, entity_type, set_id, traits, stats, mechanics')
      .eq('set_id', ACTIVE_SET_ID)
      .eq('entity_type', 'item')
      .not('name', 'ilike', 'tft_item_name_%')
      .not('name', 'ilike', '@%')
      .order('name', { ascending: true })
      .limit(600);

    if (error) {
      console.error('[admin/actions] fetchItemsForAdmin error:', error);
      return { items: [], error: 'Không thể tải danh sách trang bị.' };
    }

    return { items: equipmentForSet(ACTIVE_SET_ID, (data as StaticEntity[]) ?? []) };
  } catch (err) {
    console.error('[admin/actions] fetchItemsForAdmin exception:', err);
    return { items: [], error: 'Lỗi máy chủ khi tải danh sách trang bị.' };
  }
}

// ─── Save / Update Action ────────────────────────────────────────────────────

export interface SaveCompPayload {
  comp_signature: string;
  custom_name?: string | null;
  tier_override?: TierRating | 'Auto';
  is_pinned?: boolean;
  board_positioning?: HexPosition[];
  guide_notes?: Partial<Omit<CompGuideNotes, 'early_game' | 'roll_timing'>> & {
    early_game?: string | null;
    roll_timing?: string | null;
  };
}

function sanitizeStringArray(arr: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((v): v is string => typeof v === 'string')
    .map((s) => stripControlChars(s).trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeBoardPositioning(raw: unknown): HexPosition[] | null {
  if (!Array.isArray(raw) || raw.length > 28) return null;
  const result: HexPosition[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') return null;
    const obj = entry as Record<string, unknown>;
    const championId =
      typeof obj.champion_id === 'string'
        ? stripControlChars(obj.champion_id).trim().slice(0, 128)
        : '';
    const row = Number(obj.row);
    const col = Number(obj.col);
    if (
      !championId ||
      !Number.isInteger(row) ||
      row < 0 ||
      row > 3 ||
      !Number.isInteger(col) ||
      col < 0 ||
      col > 6
    ) {
      return null;
    }
    const sanitizedItems = sanitizeStringArray(obj.items, 3, 128);
    const costRaw = Number(obj.cost);
    const iconUrl =
      typeof obj.icon_url === 'string' && isSafeHttpUrl(obj.icon_url)
        ? obj.icon_url.slice(0, 512)
        : undefined;

    result.push({
      champion_id: championId,
      row: row as HexPosition['row'],
      col: col as HexPosition['col'],
      items: sanitizedItems,
      ...(Number.isFinite(costRaw) && costRaw >= 1 && costRaw <= 7
        ? { cost: costRaw as HexPosition['cost'] }
        : {}),
      ...(iconUrl ? { icon_url: iconUrl } : {}),
      ...(typeof obj.is_locked === 'boolean' ? { is_locked: obj.is_locked } : {}),
      ...(Number.isInteger(Number(obj.slots_required)) && Number(obj.slots_required) >= 1
        ? { slots_required: Number(obj.slots_required) }
        : {}),
    });
  }
  return result;
}

/**
 * Server Action: Save admin-curated fields for a meta comp.
 * Validates payload size & schema, enforces adminWrite rate limit,
 * updates only curated columns, and invalidates all downstream ISR caches.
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

    let reqLike: { headers: Pick<Headers, 'get'> } = { headers: new Headers() };
    try {
      reqLike = { headers: await headers() };
    } catch {
      // Non-request context fallback
    }

    const writeLimit = await checkRateLimit(reqLike, RATE_LIMIT_PRESETS.adminWrite);
    if (!writeLimit.allowed) {
      return {
        success: false,
        error: `Thao tác quá nhanh. Vui lòng chờ ${writeLimit.retryAfterSeconds} giây.`,
      };
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { success: false, error: 'Dữ liệu gửi lên không hợp lệ.' };
    }

    const serialized = JSON.stringify(payload);
    if (!isWithinByteLimit(serialized, MAX_ADMIN_BODY_BYTES)) {
      return { success: false, error: 'Dữ liệu đội hình vượt quá giới hạn 32 KB.' };
    }

    const signature =
      typeof payload.comp_signature === 'string'
        ? stripControlChars(payload.comp_signature).trim()
        : '';
    if (!signature || signature.length > 160) {
      return { success: false, error: 'comp_signature không hợp lệ.' };
    }

    const supabase = getSupabaseAdmin();
    const activeSetId = ACTIVE_SET_ID;

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (payload.custom_name !== undefined) {
      const cleanName =
        typeof payload.custom_name === 'string'
          ? stripControlChars(payload.custom_name).trim().slice(0, 120)
          : '';
      updateData.custom_name = cleanName || null;
    }

    if (payload.tier_override !== undefined) {
      if (
        typeof payload.tier_override !== 'string' ||
        !VALID_COMP_TIERS.has(payload.tier_override)
      ) {
        return { success: false, error: 'Hạng đội hình không hợp lệ.' };
      }
      updateData.tier_override =
        payload.tier_override === 'Auto' ? null : payload.tier_override;
    }

    if (payload.is_pinned !== undefined) {
      updateData.is_pinned = Boolean(payload.is_pinned);
    }

    if (payload.board_positioning !== undefined) {
      const cleanBoard = sanitizeBoardPositioning(payload.board_positioning);
      if (!cleanBoard) {
        return { success: false, error: 'Dữ liệu bàn cờ 28 ô không hợp lệ.' };
      }
      updateData.board_positioning = cleanBoard;
    }

    if (payload.guide_notes !== undefined && payload.guide_notes && typeof payload.guide_notes === 'object') {
      const { data: existingComp } = await supabase
        .from('meta_comps')
        .select('guide_notes')
        .eq('comp_signature', signature)
        .eq('set_id', activeSetId)
        .maybeSingle();

      const existingNotes: Record<string, unknown> = {
        ...((existingComp?.guide_notes as Record<string, unknown>) ?? {}),
      };
      const gn = payload.guide_notes;

      if (typeof gn.playstyle === 'string') {
        existingNotes.playstyle = stripControlChars(gn.playstyle).trim().slice(0, 64);
      }
      if (gn.early_game !== undefined) {
        const cleanEarly =
          typeof gn.early_game === 'string'
            ? stripControlChars(gn.early_game).trim().slice(0, 300)
            : '';
        if (cleanEarly) existingNotes.early_game = cleanEarly;
        else delete existingNotes.early_game;
      }
      if (gn.roll_timing !== undefined) {
        const cleanRoll =
          typeof gn.roll_timing === 'string'
            ? stripControlChars(gn.roll_timing).trim().slice(0, 300)
            : '';
        if (cleanRoll) existingNotes.roll_timing = cleanRoll;
        else delete existingNotes.roll_timing;
      }
      if (gn.vietnamese_tips !== undefined) {
        existingNotes.vietnamese_tips = sanitizeStringArray(gn.vietnamese_tips, 20, 400);
      }
      if (gn.item_priority !== undefined) {
        existingNotes.item_priority = sanitizeStringArray(gn.item_priority, 16, 120);
      }
      if (gn.recommended_augments !== undefined) {
        existingNotes.recommended_augments = sanitizeStringArray(gn.recommended_augments, 16, 120);
      }
      if (gn.unlock_chains !== undefined && Array.isArray(gn.unlock_chains)) {
        existingNotes.unlock_chains = gn.unlock_chains.slice(0, 12);
      }
      if (gn.is_spicy !== undefined) {
        existingNotes.is_spicy = Boolean(gn.is_spicy);
      }
      if (gn.category !== undefined) {
        existingNotes.category = gn.category;
      }
      if (typeof gn.custom_name_en === 'string') {
        const cleanEn = stripControlChars(gn.custom_name_en).trim().slice(0, 120);
        if (cleanEn) existingNotes.custom_name_en = cleanEn;
        else delete existingNotes.custom_name_en;
      }

      updateData.guide_notes = existingNotes;
    }

    const { error } = await supabase
      .from('meta_comps')
      .update(updateData)
      .eq('comp_signature', signature)
      .eq('set_id', activeSetId);

    if (error) {
      console.error('[admin/actions] saveComp DB error:', error);
      return { success: false, error: 'Không thể lưu thay đổi vào cơ sở dữ liệu.' };
    }

    // Bust all ISR & unstable_cache layers so edits appear everywhere immediately
    try {
      revalidateTag('shell-data');
      revalidateTag('meta-comps');
      revalidateTag('curated-tiers');
      revalidateTag('ai-meta');
      revalidatePath('/');
      revalidatePath('/', 'layout');
      revalidatePath('/tier-list');
      revalidatePath('/items');
      revalidatePath('/database');
      revalidatePath('/collab');
      revalidatePath('/builder');
      revalidatePath('/ai-meta');
      revalidatePath('/units/[slug]', 'page');
      revalidatePath('/admin');
    } catch {
      // Non-request context fallback
    }

    return { success: true };
  } catch (err) {
    console.error('[admin/actions] saveComp exception:', err);
    return { success: false, error: 'Lỗi máy chủ khi lưu đội hình.' };
  }
}
