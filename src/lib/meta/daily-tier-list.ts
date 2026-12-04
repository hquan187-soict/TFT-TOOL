/**
 * TFT Tool — Daily Tier List & Peak Discovery Loader (`public.meta_tier_list`)
 *
 * Reads the daily S / A / Peak tier list published by the Meta AI pipeline,
 * validates its JSONB payload with strict runtime type guards, and composes
 * display-ready MetaComp rows for the homepage.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CompLiveStats,
  DailyTier,
  DailyTierEntry,
  DailyTierList,
  DailyTierListContext,
  MetaComp,
  PeakEvidence,
  PeakInfo,
  PeakKind,
  PeakStatus,
} from '@/types/tft';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getSupabaseClient } from '@/lib/supabase/client';

const MAX_LIST_AGE_MS = 3 * 86_400_000;

const VALID_TIERS: ReadonlySet<DailyTier> = new Set<DailyTier>(['S', 'A', 'Peak']);
const VALID_PEAK_KINDS: ReadonlySet<PeakKind> = new Set<PeakKind>([
  'hidden_gem',
  'off_role_build',
  'hero_augment',
  'artifact_spike',
  'emerging',
  'admin_watch',
]);
const VALID_PEAK_STATUSES: ReadonlySet<PeakStatus> = new Set<PeakStatus>([
  'needs_data',
  'confirmed',
  'not_working',
]);

let loggedMissingTierListTable = false;

function resolveReadClientSafe(): SupabaseClient | null {
  try {
    return getSupabaseAdmin();
  } catch {
    return getSupabaseClient();
  }
}

function isMissingTierListTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('schema cache') ||
    ((msg.includes('meta_tier_list') || msg.includes('relation') || msg.includes('table')) &&
      (msg.includes('does not exist') ||
        msg.includes('not found') ||
        msg.includes('could not find')))
  );
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function parseMetaCompSnapshot(raw: unknown): MetaComp | null {
  if (!isPlainRecord(raw)) return null;
  if (!isNonEmptyString(raw.comp_signature) || !isNonEmptyString(raw.set_id) || !isNonEmptyString(raw.patch)) {
    return null;
  }
  if (!Array.isArray(raw.core_units) || !Array.isArray(raw.core_traits)) {
    return null;
  }
  if (!isFiniteNumber(raw.games_count) || !isFiniteNumber(raw.avg_placement)) {
    return null;
  }
  return raw as unknown as MetaComp;
}

function parsePeakEvidence(raw: unknown): PeakEvidence | null {
  if (!isPlainRecord(raw)) return null;
  if (
    !isFiniteNumber(raw.boards) ||
    !isFiniteNumber(raw.avg_placement) ||
    !isFiniteNumber(raw.bayes_avg_placement) ||
    !isFiniteNumber(raw.baseline_avg_placement) ||
    !isFiniteNumber(raw.delta)
  ) {
    return null;
  }

  return {
    boards: raw.boards,
    avg_placement: raw.avg_placement,
    bayes_avg_placement: raw.bayes_avg_placement,
    baseline_avg_placement: raw.baseline_avg_placement,
    delta: raw.delta,
    ...(isFiniteNumber(raw.top4_rate) ? { top4_rate: raw.top4_rate } : {}),
    ...(isFiniteNumber(raw.win_rate) ? { win_rate: raw.win_rate } : {}),
    ...(isFiniteNumber(raw.play_rate) ? { play_rate: raw.play_rate } : {}),
    ...(isFiniteNumber(raw.ci_upper) ? { ci_upper: raw.ci_upper } : {}),
    ...(typeof raw.baseline_label_vi === 'string' ? { baseline_label_vi: raw.baseline_label_vi } : {}),
    ...(typeof raw.baseline_label_en === 'string' ? { baseline_label_en: raw.baseline_label_en } : {}),
  };
}

function parsePeakInfo(raw: unknown): PeakInfo | null {
  if (!isPlainRecord(raw)) return null;
  if (
    typeof raw.kind !== 'string' ||
    !VALID_PEAK_KINDS.has(raw.kind as PeakKind) ||
    typeof raw.status !== 'string' ||
    !VALID_PEAK_STATUSES.has(raw.status as PeakStatus) ||
    !isNonEmptyString(raw.headline_vi) ||
    !isNonEmptyString(raw.headline_en)
  ) {
    return null;
  }
  const evidence = parsePeakEvidence(raw.evidence);
  if (!evidence) return null;

  return {
    kind: raw.kind as PeakKind,
    status: raw.status as PeakStatus,
    headline_vi: raw.headline_vi,
    headline_en: raw.headline_en,
    evidence,
    ...(isNonEmptyString(raw.focus_champion_id) ? { focus_champion_id: raw.focus_champion_id } : {}),
    ...(isStringArray(raw.focus_item_ids) ? { focus_item_ids: raw.focus_item_ids } : {}),
    ...(isNonEmptyString(raw.focus_augment_id) ? { focus_augment_id: raw.focus_augment_id } : {}),
    ...(isFiniteNumber(raw.days_seen) ? { days_seen: raw.days_seen } : {}),
  };
}

function parseDailyTierEntry(raw: unknown): DailyTierEntry | null {
  if (!isPlainRecord(raw)) return null;
  if (
    !isFiniteNumber(raw.rank) ||
    !Number.isInteger(raw.rank) ||
    raw.rank < 1 ||
    typeof raw.tier !== 'string' ||
    !VALID_TIERS.has(raw.tier as DailyTier) ||
    !isNonEmptyString(raw.comp_signature) ||
    !isFiniteNumber(raw.score) ||
    !isFiniteNumber(raw.smoothed_score)
  ) {
    return null;
  }

  const tier = raw.tier as DailyTier;
  const compSnapshot = raw.comp !== undefined ? parseMetaCompSnapshot(raw.comp) : null;
  let peak: PeakInfo | undefined;

  if (tier === 'Peak') {
    const parsedPeak = parsePeakInfo(raw.peak);
    if (!parsedPeak || !compSnapshot) {
      return null;
    }
    peak = parsedPeak;
  }

  const prevTierRaw = raw.prev_tier;
  const prevTier: DailyTier | null | undefined =
    prevTierRaw === null
      ? null
      : typeof prevTierRaw === 'string' && VALID_TIERS.has(prevTierRaw as DailyTier)
        ? (prevTierRaw as DailyTier)
        : undefined;

  return {
    rank: raw.rank,
    tier,
    comp_signature: raw.comp_signature,
    score: raw.score,
    smoothed_score: raw.smoothed_score,
    ...(prevTier !== undefined ? { prev_tier: prevTier } : {}),
    ...(isFiniteNumber(raw.days_in_list) ? { days_in_list: raw.days_in_list } : {}),
    ...(peak ? { peak } : {}),
    ...(compSnapshot ? { comp: compSnapshot } : {}),
  };
}

function parseDailyTierListContext(raw: unknown, fallbackGeneratedAt: string): DailyTierListContext {
  if (!isPlainRecord(raw)) {
    return {
      generated_at: fallbackGeneratedAt,
      sample_matches: 0,
      window_days: 4,
      sample_regions: [],
      seed_rank_floor: 'emerald',
      augments_available: false,
    };
  }

  return {
    generated_at: isNonEmptyString(raw.generated_at) ? raw.generated_at : fallbackGeneratedAt,
    sample_matches: isFiniteNumber(raw.sample_matches) ? raw.sample_matches : 0,
    window_days: isFiniteNumber(raw.window_days) ? raw.window_days : 4,
    sample_regions: isStringArray(raw.sample_regions) ? raw.sample_regions : [],
    seed_rank_floor: isNonEmptyString(raw.seed_rank_floor) ? raw.seed_rank_floor : 'emerald',
    augments_available: Boolean(raw.augments_available),
    ...(isStringArray(raw.detectors_skipped) ? { detectors_skipped: raw.detectors_skipped } : {}),
    ...(isPlainRecord(raw.cluster_stats)
      ? { cluster_stats: raw.cluster_stats as DailyTierListContext['cluster_stats'] }
      : {}),
    ...(Array.isArray(raw.watch_results)
      ? { watch_results: raw.watch_results as DailyTierListContext['watch_results'] }
      : {}),
    ...(isPlainRecord(raw.thresholds)
      ? { thresholds: raw.thresholds as Record<string, number> }
      : {}),
  };
}

/**
 * Validates and normalizes a raw `public.meta_tier_list` row.
 * Drops malformed entries rather than throwing; returns `null` if top-level required fields are invalid.
 */
export function parseDailyTierListRow(raw: unknown): DailyTierList | null {
  if (!isPlainRecord(raw)) return null;
  if (
    !isNonEmptyString(raw.set_id) ||
    !isNonEmptyString(raw.list_date) ||
    !isNonEmptyString(raw.patch) ||
    !isNonEmptyString(raw.generated_at) ||
    !Array.isArray(raw.entries)
  ) {
    return null;
  }

  const entries: DailyTierEntry[] = [];
  for (const item of raw.entries) {
    const parsed = parseDailyTierEntry(item);
    if (parsed) {
      entries.push(parsed);
    }
  }

  return {
    set_id: raw.set_id,
    list_date: raw.list_date,
    patch: raw.patch,
    generated_at: raw.generated_at,
    entries,
    context: parseDailyTierListContext(raw.context, raw.generated_at),
  };
}

/**
 * Fetches the newest daily tier list for `(setId, patchLabel)` if it exists and is ≤ 3 days old.
 */
export async function getDailyTierList(
  setId: string,
  patchLabel: string
): Promise<DailyTierList | null> {
  const client = resolveReadClientSafe();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('meta_tier_list')
      .select('set_id, list_date, patch, generated_at, entries, context')
      .eq('set_id', setId)
      .order('list_date', { ascending: false })
      .limit(1);

    if (error) {
      if (isMissingTierListTableError(error)) {
        if (!loggedMissingTierListTable) {
          loggedMissingTierListTable = true;
          console.warn(
            '[DailyTierList] meta_tier_list table is not available yet (run migration 008).'
          );
        }
      } else {
        console.warn('[DailyTierList] Failed to read meta_tier_list:', error.message || error.code);
      }
      return null;
    }

    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }

    const parsed = parseDailyTierListRow(data[0]);
    if (!parsed || parsed.entries.length === 0) {
      return null;
    }

    if (parsed.patch !== patchLabel) {
      return null;
    }

    const generatedMs = Date.parse(parsed.generated_at);
    if (Number.isNaN(generatedMs) || Date.now() - generatedMs > MAX_LIST_AGE_MS) {
      return null;
    }

    return parsed;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[DailyTierList] Unexpected error reading meta_tier_list:', msg);
    return null;
  }
}

/**
 * Composes display-ready `MetaComp[]` from a `DailyTierList` and existing `meta_comps` rows.
 * - S/A entries use the live-patch `meta_comps` row (keeping admin edits), else `entry.comp`.
 * - Peak `admin_watch` entries prefer the admin row from `allComps` (any patch), else `entry.comp`.
 * - Other Peak entries use their `entry.comp` snapshot.
 */
export function composeDailyTierComps(
  list: DailyTierList,
  liveComps: MetaComp[],
  allComps: MetaComp[]
): MetaComp[] {
  const liveBySig = new Map<string, MetaComp>();
  for (const comp of liveComps) {
    if (comp.comp_signature && !liveBySig.has(comp.comp_signature)) {
      liveBySig.set(comp.comp_signature, comp);
    }
  }

  const adminBySig = new Map<string, MetaComp>();
  for (const comp of allComps) {
    if (!comp.comp_signature) continue;
    const prev = adminBySig.get(comp.comp_signature);
    if (!prev || (comp.guide_notes?.peak_watch && !prev.guide_notes?.peak_watch)) {
      adminBySig.set(comp.comp_signature, comp);
    }
  }

  const out: MetaComp[] = [];
  for (const entry of list.entries) {
    let base: MetaComp | undefined;
    if (entry.tier === 'Peak') {
      base =
        entry.peak?.kind === 'admin_watch'
          ? adminBySig.get(entry.comp_signature) ?? entry.comp
          : entry.comp;
    } else {
      base = liveBySig.get(entry.comp_signature) ?? entry.comp;
    }

    if (!base) continue;

    const existingLive: CompLiveStats = base.guide_notes?.live ?? { source: 'ai_live' };
    const nextLive: CompLiveStats = {
      ...existingLive,
      daily_tier: entry.tier,
      daily_rank: entry.rank,
      ...(typeof entry.days_in_list === 'number' ? { days_in_list: entry.days_in_list } : {}),
      ...(entry.tier === 'Peak' && entry.peak ? { peak: entry.peak } : {}),
    };

    const nextComp: MetaComp = {
      ...base,
      guide_notes: {
        ...base.guide_notes,
        live: nextLive,
      },
    };

    if (entry.tier === 'Peak' && entry.peak?.evidence) {
      const ev = entry.peak.evidence;
      nextComp.games_count = ev.boards;
      nextComp.avg_placement = ev.avg_placement;
      if (typeof ev.top4_rate === 'number') {
        nextComp.top4_rate = ev.top4_rate;
      }
      if (typeof ev.win_rate === 'number') {
        nextComp.win_rate = ev.win_rate;
      }
    }

    out.push(nextComp);
  }

  return out;
}
