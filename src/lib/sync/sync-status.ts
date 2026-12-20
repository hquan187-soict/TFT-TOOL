/**
 * TFT Tool — System Sync Status Helpers (`public.system_sync_status`)
 *
 * Reads and updates job telemetry for:
 * - `live_static_sync` (with read fallback for legacy `cdragon_pbe_sync`)
 * - `riot_meta_crawler` (legacy, manual only)
 * - `tft_meta_ai` (Meta AI pipeline, the scheduled source of ranked data)
 * - `riot_api_health`
 *
 * Gracefully degrades when Supabase env vars are missing or migration 005
 * has not been applied yet (42P01 / PGRST205 / schema cache) so Vercel SSR
 * and API routes never crash.
 */

import { unstable_cache } from 'next/cache';
import { getConfiguredPatch } from '@/lib/config/set';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LiveRankedSource, SyncJobName } from '@/types/tft';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getSupabaseClient } from '@/lib/supabase/client';

export type { SyncJobName };

export type SyncJobStatus =
  | 'ok'
  | 'waiting_for_live_set'
  | 'key_expired_403'
  | 'rate_limited_429'
  | 'error';

export interface SystemSyncStatusRow {
  job_name: SyncJobName;
  active_set_id: string | null;
  detected_patch: string | null;
  status: SyncJobStatus;
  last_success_at: string | null;
  last_run_at: string | null;
  summary: Record<string, unknown>;
  updated_at: string | null;
}

export interface SystemSyncStatusResult {
  available: boolean;
  rows: SystemSyncStatusRow[];
  byJob: Partial<Record<SyncJobName, SystemSyncStatusRow>>;
}

export function getPublishedRankedMatchCount(
  crawler: SystemSyncStatusRow | undefined,
  setId: string,
  patch: string
): number {
  const count = crawler?.summary.matches_processed;
  return crawler?.status === 'ok' &&
    crawler.active_set_id === setId &&
    crawler.detected_patch === patch &&
    typeof count === 'number' &&
    Number.isSafeInteger(count) && count > 0
    ? count
    : 0;
}

/**
 * Matches behind the data the Meta AI job last published. Uses `published_*` instead of
 * `status`, because failed runs keep those keys and the previously published rows stay valid.
 */
export function getPublishedAiMatchCount(
  job: SystemSyncStatusRow | undefined,
  setId: string,
  patch: string
): number {
  const summary = job?.summary;
  const count = summary?.matches_processed;
  return summary?.published_set_id === setId &&
    summary.published_patch === patch &&
    typeof count === 'number' &&
    Number.isSafeInteger(count) && count > 0
    ? count
    : 0;
}

function parseSummaryRegions(summary: Record<string, unknown> | undefined): string[] {
  const raw = summary?.regions ?? summary?.sample_regions;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().toUpperCase());
}

// Share the same read across ISR pages and the shell. Admin diagnostics stay uncached.
export const getCachedSyncStatuses = unstable_cache(getSystemSyncStatuses, ['sync-status'], { revalidate: 3600, tags: ['sync-status'] });

export function resolveDataPatch(job: SystemSyncStatusRow | undefined, setId: string): string {
  const patch = job?.status === 'ok' ? job.detected_patch : job?.summary.published_patch;
  if (typeof patch === 'string' && job?.last_success_at && job.active_set_id === setId &&
      getConfiguredPatch(setId, patch) === patch && getPublishedAiMatchCount(job, setId, patch)) {
    return patch;
  }
  return getConfiguredPatch(setId);
}

export async function getDataPatch(setId: string): Promise<string> {
  return resolveDataPatch((await getCachedSyncStatuses())?.byJob.tft_meta_ai, setId);
}

/** Live ranked data source for the active set/patch: Meta AI first, legacy crawler as fallback. */
export function resolveLiveRankedSource(
  byJob: Partial<Record<SyncJobName, SystemSyncStatusRow>> | undefined,
  setId: string,
  patch: string
): LiveRankedSource | null {
  const ai = byJob?.tft_meta_ai;
  const aiCount = getPublishedAiMatchCount(ai, setId, patch);
  if (aiCount > 0) {
    const publishedAt = ai?.summary.published_at;
    const rawFloor = ai?.summary.seed_rank_floor;
    return {
      job: 'tft_meta_ai',
      matchCount: aiCount,
      lastUpdated: typeof publishedAt === 'string' ? publishedAt : ai?.last_success_at ?? null,
      regions: parseSummaryRegions(ai?.summary),
      seedRankFloor: typeof rawFloor === 'string' && rawFloor.trim() ? rawFloor.trim() : null,
    };
  }
  const crawler = byJob?.riot_meta_crawler;
  const crawlerCount = getPublishedRankedMatchCount(crawler, setId, patch);
  return crawlerCount > 0
    ? {
        job: 'riot_meta_crawler',
        matchCount: crawlerCount,
        lastUpdated: crawler?.last_success_at ?? null,
        regions: parseSummaryRegions(crawler?.summary),
      }
    : null;
}

export interface UpsertSyncStatusInput {
  job_name: SyncJobName;
  active_set_id?: string | null;
  detected_patch?: string | null;
  status: SyncJobStatus;
  last_success_at?: string | null;
  last_run_at?: string | null;
  summary?: Record<string, unknown>;
}

const VALID_JOB_NAMES: ReadonlySet<SyncJobName> = new Set<SyncJobName>([
  'live_static_sync',
  'cdragon_pbe_sync',
  'riot_meta_crawler',
  'riot_api_health',
  'tft_meta_ai',
]);

const VALID_JOB_STATUSES: ReadonlySet<SyncJobStatus> = new Set<SyncJobStatus>([
  'ok',
  'waiting_for_live_set',
  'key_expired_403',
  'rate_limited_429',
  'error',
]);

let loggedMissingReadTable = false;
let loggedMissingWriteTable = false;

function resolveAdminClientSafe(): SupabaseClient | null {
  try {
    return getSupabaseAdmin();
  } catch {
    return null;
  }
}

function resolveReadClientSafe(): SupabaseClient | null {
  const admin = resolveAdminClientSafe();
  if (admin) return admin;
  return getSupabaseClient();
}

function isMissingSyncTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('schema cache') ||
    ((msg.includes('system_sync_status') || msg.includes('relation') || msg.includes('table')) &&
      (msg.includes('does not exist') ||
        msg.includes('not found') ||
        msg.includes('could not find')))
  );
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function normalizeSyncRow(raw: unknown): SystemSyncStatusRow | null {
  if (!isPlainRecord(raw)) return null;

  const jobNameRaw = raw.job_name;
  if (typeof jobNameRaw !== 'string' || !VALID_JOB_NAMES.has(jobNameRaw as SyncJobName)) {
    return null;
  }

  const statusRaw = raw.status;
  const status: SyncJobStatus =
    typeof statusRaw === 'string' && VALID_JOB_STATUSES.has(statusRaw as SyncJobStatus)
      ? (statusRaw as SyncJobStatus)
      : 'error';

  return {
    job_name: jobNameRaw as SyncJobName,
    active_set_id: toNullableString(raw.active_set_id),
    detected_patch: toNullableString(raw.detected_patch),
    status,
    last_success_at: toNullableString(raw.last_success_at),
    last_run_at: toNullableString(raw.last_run_at),
    summary: isPlainRecord(raw.summary) ? raw.summary : {},
    updated_at: toNullableString(raw.updated_at),
  };
}

function emptyUnavailableResult(): SystemSyncStatusResult {
  return {
    available: false,
    rows: [],
    byJob: {},
  };
}

/**
 * Reads all rows from `public.system_sync_status` safely.
 * Never throws; returns `{ available: false, rows: [], byJob: {} }` when
 * Supabase is unconfigured or migration 005 is not yet applied.
 */
export async function getSystemSyncStatuses(): Promise<SystemSyncStatusResult | null> {
  const client = resolveReadClientSafe();
  if (!client) {
    return emptyUnavailableResult();
  }

  try {
    const { data, error } = await client
      .from('system_sync_status')
      .select(
        'job_name, active_set_id, detected_patch, status, last_success_at, last_run_at, summary, updated_at'
      );

    if (error) {
      if (isMissingSyncTableError(error)) {
        if (!loggedMissingReadTable) {
          loggedMissingReadTable = true;
          console.warn(
            '[SyncStatus] system_sync_status table is not available yet (run migration 005).'
          );
        }
      } else {
        console.warn('[SyncStatus] Failed to read system_sync_status:', error.message || error.code);
      }
      return emptyUnavailableResult();
    }

    const rows: SystemSyncStatusRow[] = [];
    const byJob: Partial<Record<SyncJobName, SystemSyncStatusRow>> = {};

    if (Array.isArray(data)) {
      for (const item of data) {
        const normalized = normalizeSyncRow(item);
        if (normalized) {
          rows.push(normalized);
          byJob[normalized.job_name] = normalized;
        }
      }
    }

    return {
      available: true,
      rows,
      byJob,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[SyncStatus] Unexpected error reading system_sync_status:', message);
    return emptyUnavailableResult();
  }
}

/**
 * Upserts a job status row in `public.system_sync_status` using `service_role`.
 * Omits `last_success_at` when `input.last_success_at === undefined` so prior
 * successful timestamps are preserved across error / 403 / waiting runs.
 * Never throws; returns `false` if Supabase is unavailable or migration 005 is unapplied.
 */
export async function upsertSystemSyncStatus(input: UpsertSyncStatusInput): Promise<boolean> {
  const admin = resolveAdminClientSafe();
  if (!admin) {
    return false;
  }

  const nowIso = new Date().toISOString();
  const payload: {
    job_name: SyncJobName;
    status: SyncJobStatus;
    last_run_at: string | null;
    updated_at: string;
    active_set_id?: string | null;
    detected_patch?: string | null;
    last_success_at?: string | null;
    summary?: Record<string, unknown>;
  } = {
    job_name: input.job_name,
    status: input.status,
    last_run_at: input.last_run_at !== undefined ? input.last_run_at : nowIso,
    updated_at: nowIso,
  };

  if (input.active_set_id !== undefined) {
    payload.active_set_id = input.active_set_id;
  }
  if (input.detected_patch !== undefined) {
    payload.detected_patch = input.detected_patch;
  }
  if (input.last_success_at !== undefined) {
    payload.last_success_at = input.last_success_at;
  }
  if (input.summary !== undefined) {
    payload.summary = input.summary;
  }

  try {
    const { error } = await admin
      .from('system_sync_status')
      .upsert(payload, { onConflict: 'job_name' });

    if (error) {
      if (isMissingSyncTableError(error)) {
        if (!loggedMissingWriteTable) {
          loggedMissingWriteTable = true;
          console.warn(
            '[SyncStatus] system_sync_status table is not available yet (run migration 005).'
          );
        }
      } else {
        console.warn(
          `[SyncStatus] Failed to upsert status for ${input.job_name}:`,
          error.message || error.code
        );
      }
      return false;
    }

    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[SyncStatus] Unexpected error upserting ${input.job_name}:`, message);
    return false;
  }
}
