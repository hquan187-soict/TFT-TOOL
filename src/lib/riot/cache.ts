/**
 * TFT Tool — Vercel Serverless-Safe Cache (`public.riot_api_cache`)
 *
 * Uses Supabase PostgreSQL as a shared serverless cache with:
 * - 5-minute TTL (300s) for `/api/player`
 * - 30-minute TTL (1800s) for `/api/leaderboard`
 * - Graceful in-memory `Map` fallback if migration 004 has not been applied yet
 *   or if Supabase env vars / network are unavailable.
 */

import { RegionCode } from '@/types/tft';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export const PLAYER_CACHE_TTL_SECONDS = 300; // 5 minutes
export const LEADERBOARD_CACHE_TTL_SECONDS = 1800; // 30 minutes
export const PLAYER_CACHE_KEY_VERSION = 'v2';

const MAX_MEMORY_ENTRIES = 500;

interface MemoryCacheEntry {
  payload: unknown;
  expiresAt: number;
  updatedAt: number;
}

const memoryCache = new Map<string, MemoryCacheEntry>();

export interface RiotCacheRow {
  cache_key: string;
  payload: unknown;
  expires_at: string;
  updated_at?: string;
}

export interface SupabaseCacheQueryBuilder {
  select: (columns: string) => {
    eq: (column: string, value: string) => {
      maybeSingle: () => Promise<{
        data: RiotCacheRow | null;
        error: { code?: string; message?: string } | null;
      }>;
    };
  };
  upsert: (
    values: {
      cache_key: string;
      payload: unknown;
      expires_at: string;
      updated_at?: string;
    },
    options?: { onConflict?: string }
  ) => Promise<{
    error: { code?: string; message?: string } | null;
  }>;
  delete: () => {
    eq: (column: string, value: string) => Promise<{
      error: { code?: string; message?: string } | null;
    }>;
  };
}

export interface SupabaseCacheClient {
  from: (table: string) => SupabaseCacheQueryBuilder;
}

export interface RiotCacheOptions {
  bypass?: boolean;
  allowExpired?: boolean;
  supabaseClient?: SupabaseCacheClient | null;
}

export type RiotCacheReadResult<T> =
  | {
      hit: true;
      payload: T;
      expiresAt: number;
      source: 'supabase' | 'memory';
      isExpired?: boolean;
    }
  | {
      hit: false;
    };

export function buildPlayerCacheKey(
  region: RegionCode,
  gameName: string,
  tagLine: string
): string {
  return `player:${PLAYER_CACHE_KEY_VERSION}:${region.toLowerCase()}:${gameName.trim().toLowerCase()}#${tagLine.trim().toLowerCase()}`;
}

export function buildLeaderboardCacheKey(
  region: RegionCode,
  limit: number = 25
): string {
  return `leaderboard:challenger:${region.toLowerCase()}:${limit}`;
}

export function clearMemoryRiotCache(): void {
  memoryCache.clear();
}

function setMemoryEntry(cacheKey: string, payload: unknown, expiresAt: number): void {
  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey !== undefined) {
      memoryCache.delete(oldestKey);
    }
  }
  memoryCache.set(cacheKey, {
    payload,
    expiresAt,
    updatedAt: Date.now(),
  });
}

function resolveSupabaseAdminSafe(
  override?: SupabaseCacheClient | null
): SupabaseCacheClient | null {
  if (override !== undefined) {
    return override;
  }
  try {
    return getSupabaseAdmin() as unknown as SupabaseCacheClient;
  } catch {
    return null;
  }
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('riot_api_cache') && (msg.includes('does not exist') || msg.includes('not found'))
  );
}

/**
 * Reads cached Riot API payload from Supabase `riot_api_cache` with in-memory fallback.
 */
export async function getRiotCache<T>(
  cacheKey: string,
  options: RiotCacheOptions = {}
): Promise<RiotCacheReadResult<T>> {
  if (options.bypass) {
    return { hit: false };
  }

  const now = Date.now();
  const allowExpired = Boolean(options.allowExpired);
  let expiredMemoryFallback: MemoryCacheEntry | undefined;

  // 1. Check warm in-memory cache first for fast repeat hits
  const memHit = memoryCache.get(cacheKey);
  if (memHit) {
    if (memHit.expiresAt > now) {
      return {
        hit: true,
        payload: memHit.payload as T,
        expiresAt: memHit.expiresAt,
        source: 'memory',
        isExpired: false,
      };
    }
    if (allowExpired) {
      expiredMemoryFallback = memHit;
    } else {
      memoryCache.delete(cacheKey);
    }
  }

  // 2. Check shared Supabase `riot_api_cache` table
  const supabase = resolveSupabaseAdminSafe(options.supabaseClient);
  if (!supabase) {
    if (expiredMemoryFallback) {
      return {
        hit: true,
        payload: expiredMemoryFallback.payload as T,
        expiresAt: expiredMemoryFallback.expiresAt,
        source: 'memory',
        isExpired: true,
      };
    }
    return { hit: false };
  }

  try {
    const { data, error } = await supabase
      .from('riot_api_cache')
      .select('cache_key, payload, expires_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (error) {
      if (!isMissingTableError(error)) {
        console.warn('[RiotCache] Supabase read fallback to memory:', error.message || error.code);
      }
      if (expiredMemoryFallback) {
        return {
          hit: true,
          payload: expiredMemoryFallback.payload as T,
          expiresAt: expiredMemoryFallback.expiresAt,
          source: 'memory',
          isExpired: true,
        };
      }
      return { hit: false };
    }

    if (!data || data.payload === undefined || data.payload === null) {
      if (expiredMemoryFallback) {
        return {
          hit: true,
          payload: expiredMemoryFallback.payload as T,
          expiresAt: expiredMemoryFallback.expiresAt,
          source: 'memory',
          isExpired: true,
        };
      }
      return { hit: false };
    }

    const expiresAtMs = new Date(data.expires_at).getTime();
    const isExpired = !Number.isFinite(expiresAtMs) || expiresAtMs <= now;
    if (isExpired && !allowExpired) {
      return { hit: false };
    }

    if (!isExpired) {
      // Warm in-memory map for subsequent hits in the same instance
      setMemoryEntry(cacheKey, data.payload, expiresAtMs);
    }

    return {
      hit: true,
      payload: data.payload as T,
      expiresAt: Number.isFinite(expiresAtMs) ? expiresAtMs : 0,
      source: 'supabase',
      isExpired,
    };
  } catch (err) {
    console.warn('[RiotCache] Unexpected read error, falling back to memory:', err);
    if (expiredMemoryFallback) {
      return {
        hit: true,
        payload: expiredMemoryFallback.payload as T,
        expiresAt: expiredMemoryFallback.expiresAt,
        source: 'memory',
        isExpired: true,
      };
    }
    return { hit: false };
  }
}

/**
 * Persists a Riot API payload to Supabase `riot_api_cache` and warms the in-memory fallback Map.
 */
export async function setRiotCache<T>(
  cacheKey: string,
  payload: T,
  ttlSeconds: number,
  options: RiotCacheOptions = {}
): Promise<{ expiresAt: number; storedIn: 'supabase' | 'memory' }> {
  const safeTtl = Math.max(1, Math.round(ttlSeconds));
  const expiresAt = Date.now() + safeTtl * 1000;

  setMemoryEntry(cacheKey, payload, expiresAt);

  const supabase = resolveSupabaseAdminSafe(options.supabaseClient);
  if (!supabase) {
    return { expiresAt, storedIn: 'memory' };
  }

  try {
    const { error } = await supabase.from('riot_api_cache').upsert(
      {
        cache_key: cacheKey,
        payload,
        expires_at: new Date(expiresAt).toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'cache_key' }
    );

    if (error) {
      if (!isMissingTableError(error)) {
        console.warn('[RiotCache] Supabase upsert fallback to memory:', error.message || error.code);
      }
      return { expiresAt, storedIn: 'memory' };
    }

    return { expiresAt, storedIn: 'supabase' };
  } catch (err) {
    console.warn('[RiotCache] Unexpected write error, stored in memory only:', err);
    return { expiresAt, storedIn: 'memory' };
  }
}

/**
 * Deletes an entry from both in-memory and Supabase caches.
 */
export async function deleteRiotCache(
  cacheKey: string,
  options: RiotCacheOptions = {}
): Promise<void> {
  memoryCache.delete(cacheKey);

  const supabase = resolveSupabaseAdminSafe(options.supabaseClient);
  if (!supabase) return;

  try {
    await supabase.from('riot_api_cache').delete().eq('cache_key', cacheKey);
  } catch {
    // Graceful no-op when table is absent or unreachable
  }
}
