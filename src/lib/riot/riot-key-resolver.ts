/**
 * SERVER-ONLY: Never import this module from Client Components.
 *
 * Unified Riot API Key Resolver & Health Telemetry:
 * - Resolves the active Riot API key with a 60s in-memory TTL cache and in-flight
 *   promise deduplication.
 * - Priority: `public.admin_secrets` (`key = 'riot_api_key'`) via `service_role`
 *   -> sanitized `process.env.RIOT_API_KEY`.
 * - Gracefully ignores missing `admin_secrets` table (`42P01`, `PGRST205`,
 *   `schema cache`) or missing Supabase env vars.
 * - Exposes cache invalidation / priming for `/api/admin/riot-key` hot-swaps.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { upsertSystemSyncStatus, type SyncJobStatus } from '@/lib/sync/sync-status';

export type RiotKeySource = 'db_override' | 'env_var' | 'none';

export interface ActiveRiotKeyInfo {
  apiKey: string;
  source: RiotKeySource;
  maskedKey: string;
  lastVerifiedAt: string | null;
  lastStatus: number | null;
}

interface DbOverrideEntry {
  apiKey: string;
  lastVerifiedAt: string | null;
  lastStatus: number | null;
}

interface CachedDbLookup {
  dbOverride: DbOverrideEntry | null;
  fetchedAt: number;
}

const KEY_CACHE_TTL_MS = 60_000;
const ADMIN_SECRET_RIOT_KEY = 'riot_api_key';

let cachedDbLookup: CachedDbLookup | null = null;
let inflightDbPromise: Promise<DbOverrideEntry | null> | null = null;
let cacheGeneration = 0;
let loggedMissingSecretsTable = false;

function sanitizeRiotKey(raw?: string | null): string {
  const cleaned = (raw ?? '').trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned) return '';
  return /^[\x21-\x7E]+$/.test(cleaned) ? cleaned : '';
}

function resolveAdminClientSafe(): SupabaseClient | null {
  try {
    return getSupabaseAdmin();
  } catch {
    return null;
  }
}

function isMissingSecretsTableError(err: { code?: string; message?: string } | null): boolean {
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

/**
 * Masks an API key for safe admin display (`RGAPI-••••-••••-1234`).
 * Never reveals middle characters; returns `''` if key is empty.
 */
export function maskApiKey(key: string): string {
  const clean = sanitizeRiotKey(key);
  if (!clean) return '';

  if (clean.startsWith('RGAPI-') && clean.length >= 10) {
    return `RGAPI-••••-••••-${clean.slice(-4)}`;
  }

  if (clean.length >= 8) {
    return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
  }

  return '••••';
}

/**
 * Clears the 60s in-memory Riot API key DB lookup cache and any in-flight lookup.
 */
export function invalidateRiotApiKeyCache(): void {
  cacheGeneration += 1;
  cachedDbLookup = null;
  inflightDbPromise = null;
}

/**
 * Immediately primes the 60s in-memory DB override cache (used after `/api/admin/riot-key` hot-swap).
 */
export function primeRiotApiKeyCache(
  apiKey: string,
  source: RiotKeySource = 'db_override'
): void {
  const clean = sanitizeRiotKey(apiKey);
  if (!clean) {
    invalidateRiotApiKeyCache();
    return;
  }

  cacheGeneration += 1;
  inflightDbPromise = null;

  if (source !== 'db_override') {
    cachedDbLookup = {
      dbOverride: null,
      fetchedAt: Date.now(),
    };
    return;
  }

  const nowIso = new Date().toISOString();
  cachedDbLookup = {
    dbOverride: {
      apiKey: clean,
      lastVerifiedAt: nowIso,
      lastStatus: 200,
    },
    fetchedAt: Date.now(),
  };
}

function buildActiveKeyInfo(dbOverride: DbOverrideEntry | null): ActiveRiotKeyInfo {
  if (dbOverride) {
    return {
      apiKey: dbOverride.apiKey,
      source: 'db_override',
      maskedKey: maskApiKey(dbOverride.apiKey),
      lastVerifiedAt: dbOverride.lastVerifiedAt,
      lastStatus: dbOverride.lastStatus,
    };
  }

  const envKey = sanitizeRiotKey(process.env.RIOT_API_KEY);
  return {
    apiKey: envKey,
    source: envKey ? 'env_var' : 'none',
    maskedKey: maskApiKey(envKey),
    lastVerifiedAt: null,
    lastStatus: null,
  };
}

async function lookupDbOverrideUncached(generation: number): Promise<DbOverrideEntry | null> {
  const admin = resolveAdminClientSafe();
  let dbOverride: DbOverrideEntry | null = null;

  if (admin) {
    try {
      const { data, error } = await admin
        .from('admin_secrets')
        .select('value, last_verified_at, last_status')
        .eq('key', ADMIN_SECRET_RIOT_KEY)
        .maybeSingle();

      if (error) {
        if (isMissingSecretsTableError(error)) {
          if (!loggedMissingSecretsTable) {
            loggedMissingSecretsTable = true;
            console.warn(
              '[RiotKeyResolver] admin_secrets table is not available yet (run migration 005); using RIOT_API_KEY env fallback.'
            );
          }
        } else {
          console.warn(
            '[RiotKeyResolver] Failed reading admin_secrets, falling back to env:',
            error.message || error.code
          );
        }
      } else if (data && typeof data.value === 'string') {
        const dbKey = sanitizeRiotKey(data.value);
        if (dbKey) {
          dbOverride = {
            apiKey: dbKey,
            lastVerifiedAt:
              typeof data.last_verified_at === 'string' && data.last_verified_at.length > 0
                ? data.last_verified_at
                : null,
            lastStatus: typeof data.last_status === 'number' ? data.last_status : null,
          };
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[RiotKeyResolver] Unexpected admin_secrets lookup error:', message);
    }
  }

  if (generation === cacheGeneration) {
    cachedDbLookup = {
      dbOverride,
      fetchedAt: Date.now(),
    };
  }

  return dbOverride;
}

/**
 * Returns full active Riot API key metadata (60s DB lookup cached + in-flight deduped;
 * dynamically reads `process.env.RIOT_API_KEY` whenever no DB override is cached).
 * WARNING: Callers returning data to clients/admin UI MUST strip `apiKey` and
 * only return `maskedKey`, `source`, `lastVerifiedAt`, and `lastStatus`.
 */
export async function getActiveRiotKeyInfo(): Promise<ActiveRiotKeyInfo> {
  if (cachedDbLookup && Date.now() - cachedDbLookup.fetchedAt < KEY_CACHE_TTL_MS) {
    return buildActiveKeyInfo(cachedDbLookup.dbOverride);
  }

  if (!inflightDbPromise) {
    const generation = cacheGeneration;
    inflightDbPromise = lookupDbOverrideUncached(generation).finally(() => {
      if (cacheGeneration === generation) {
        inflightDbPromise = null;
      }
    });
  }

  const dbOverride = await inflightDbPromise;
  return buildActiveKeyInfo(dbOverride);
}

/**
 * Resolves the active Riot API key string (60s cached + in-flight deduped).
 * Returns `''` if neither `admin_secrets` nor `process.env.RIOT_API_KEY` is configured.
 */
export async function getActiveRiotApiKey(): Promise<string> {
  const info = await getActiveRiotKeyInfo();
  return info.apiKey;
}

function mapHttpStatusToSyncStatus(httpStatus: number): SyncJobStatus {
  if (httpStatus >= 200 && httpStatus < 300) {
    return 'ok';
  }
  if (httpStatus === 401 || httpStatus === 403) {
    return 'key_expired_403';
  }
  if (httpStatus === 429) {
    return 'rate_limited_429';
  }
  return 'error';
}

/**
 * Records Riot API key health in `public.system_sync_status` (`riot_api_health`)
 * and best-effort updates `public.admin_secrets` (`last_verified_at`, `last_status`)
 * when a DB override row exists. Preserves prior `last_success_at` on non-2xx statuses.
 * Never throws.
 */
export async function recordRiotKeyStatus(httpStatus: number, detail?: string): Promise<void> {
  try {
    const status = mapHttpStatusToSyncStatus(httpStatus);
    const nowIso = new Date().toISOString();
    const activeSetId = (process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19').trim() || 'TFT19';

    await upsertSystemSyncStatus({
      job_name: 'riot_api_health',
      active_set_id: activeSetId,
      status,
      last_run_at: nowIso,
      ...(status === 'ok' ? { last_success_at: nowIso } : {}),
      summary: {
        httpStatus,
        detail: detail ?? null,
      },
    });

    if (cachedDbLookup?.dbOverride) {
      cachedDbLookup.dbOverride.lastVerifiedAt = nowIso;
      cachedDbLookup.dbOverride.lastStatus = httpStatus;
    }

    const admin = resolveAdminClientSafe();
    if (!admin) return;

    await admin
      .from('admin_secrets')
      .update({
        last_verified_at: nowIso,
        last_status: httpStatus,
      })
      .eq('key', ADMIN_SECRET_RIOT_KEY);
  } catch {
    // Non-fatal telemetry: never interrupt API routes or crawlers
  }
}
