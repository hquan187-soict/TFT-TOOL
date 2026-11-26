import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export type RateLimitRequestLike =
  | NextRequest
  | Request
  | { headers: Pick<Headers, 'get'> };

export interface RateLimitPreset {
  prefix: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  source: 'memory' | 'supabase';
}

export const RATE_LIMIT_PRESETS = {
  playerLookup: {
    prefix: 'rl:player',
    limit: 15,
    windowSeconds: 60,
  },
  leaderboard: {
    prefix: 'rl:leaderboard',
    limit: 30,
    windowSeconds: 60,
  },
  adminAuthFail: {
    prefix: 'rl:admin_fail',
    limit: 5,
    windowSeconds: 900,
  },
  adminWrite: {
    prefix: 'rl:admin_write',
    limit: 30,
    windowSeconds: 60,
  },
} as const satisfies Record<string, RateLimitPreset>;

interface MemoryRateBucket {
  count: number;
  resetAtMs: number;
}

interface RpcRateLimitRow {
  allowed: boolean;
  current_count: number;
  retry_after_seconds: number;
}

const MAX_MEMORY_BUCKETS = 2000;
const MAX_ADMIN_LOCKOUT_BUCKETS = 1000;
const memoryBuckets = new Map<string, MemoryRateBucket>();
const adminLockoutBuckets = new Map<string, MemoryRateBucket>();
const PROCESS_FALLBACK_SALT = crypto.randomBytes(16).toString('hex');

function getBucketMap(prefix: string): {
  map: Map<string, MemoryRateBucket>;
  maxSize: number;
} {
  if (prefix === RATE_LIMIT_PRESETS.adminAuthFail.prefix) {
    return { map: adminLockoutBuckets, maxSize: MAX_ADMIN_LOCKOUT_BUCKETS };
  }
  return { map: memoryBuckets, maxSize: MAX_MEMORY_BUCKETS };
}

function pruneExpiredMemoryBuckets(
  targetMap: Map<string, MemoryRateBucket>,
  maxSize: number,
  nowMs: number
): void {
  if (targetMap.size < maxSize) return;

  for (const [key, entry] of targetMap.entries()) {
    if (entry.resetAtMs <= nowMs) {
      targetMap.delete(key);
    }
  }

  while (targetMap.size >= maxSize) {
    const oldestKey = targetMap.keys().next().value;
    if (oldestKey === undefined) break;
    targetMap.delete(oldestKey);
  }
}

/**
 * Extracts the real client IP safely without trusting leftmost client-spoofable X-Forwarded-For hops.
 */
export function extractClientIp(request: RateLimitRequestLike): string {
  const vercelForwarded = request.headers.get('x-vercel-forwarded-for');
  if (vercelForwarded) {
    const hops = vercelForwarded.split(',').map((h) => h.trim()).filter(Boolean);
    const rightmost = hops[hops.length - 1];
    if (rightmost) return rightmost;
  }

  const cfConnectingIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfConnectingIp) return cfConnectingIp;

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const hops = forwardedFor.split(',').map((h) => h.trim()).filter(Boolean);
    const rightmost = hops[hops.length - 1];
    if (rightmost) return rightmost;
  }

  return '127.0.0.1';
}

/**
 * Hashes client IP with a server secret salt so raw IPs are never stored.
 */
export function hashClientIp(ip: string): string {
  const salt =
    process.env.ADMIN_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    PROCESS_FALLBACK_SALT;

  return crypto
    .createHash('sha256')
    .update(`${salt}:${ip}`)
    .digest('hex')
    .slice(0, 32);
}

function buildBucketKey(request: RateLimitRequestLike, preset: RateLimitPreset): string {
  const ipHash = hashClientIp(extractClientIp(request));
  return `${preset.prefix}:${ipHash}`;
}

function checkMemoryBucket(
  prefix: string,
  bucketKey: string,
  limit: number,
  windowSeconds: number,
  increment: boolean
): {
  allowed: boolean;
  count: number;
  retryAfterSeconds: number;
} {
  const { map: targetMap, maxSize } = getBucketMap(prefix);
  const nowMs = Date.now();
  pruneExpiredMemoryBuckets(targetMap, maxSize, nowMs);

  const existing = targetMap.get(bucketKey);
  if (!existing || existing.resetAtMs <= nowMs) {
    if (!increment) {
      return {
        allowed: true,
        count: 0,
        retryAfterSeconds: 0,
      };
    }

    const resetAtMs = nowMs + windowSeconds * 1000;
    targetMap.set(bucketKey, { count: 1, resetAtMs });
    return {
      allowed: 1 <= limit,
      count: 1,
      retryAfterSeconds: windowSeconds,
    };
  }

  const nextCount = increment ? existing.count + 1 : existing.count;
  if (increment) {
    existing.count = nextCount;
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existing.resetAtMs - nowMs) / 1000)
  );

  return {
    allowed: increment ? nextCount <= limit : nextCount < limit,
    count: nextCount,
    retryAfterSeconds,
  };
}

/**
 * Read-only lockout check (does not increment counter).
 * Used before checking admin credentials so valid requests don't add failures.
 */
export async function isRateLimitBlocked(
  request: RateLimitRequestLike,
  preset: RateLimitPreset
): Promise<RateLimitResult> {
  const bucketKey = buildBucketKey(request, preset);
  const { map: targetMap } = getBucketMap(preset.prefix);
  const mem = checkMemoryBucket(
    preset.prefix,
    bucketKey,
    preset.limit,
    preset.windowSeconds,
    false
  );

  if (!mem.allowed) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: mem.retryAfterSeconds,
      source: 'memory',
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('api_rate_limits')
      .select('count, reset_at')
      .eq('bucket_key', bucketKey)
      .maybeSingle();

    if (!error && data) {
      const resetMs = Date.parse(String(data.reset_at));
      const count = typeof data.count === 'number' ? data.count : 0;
      const nowMs = Date.now();
      if (Number.isFinite(resetMs) && resetMs > nowMs && count >= preset.limit) {
        const retryAfterSeconds = Math.max(1, Math.ceil((resetMs - nowMs) / 1000));
        // Sync memory guard so subsequent hot-lambda requests fail fast
        targetMap.set(bucketKey, { count, resetAtMs: resetMs });
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds,
          source: 'supabase',
        };
      }
    }
  } catch {
    // Graceful fallback to in-memory limiter if migration 006 / env is unavailable
  }

  return {
    allowed: true,
    remaining: Math.max(0, preset.limit - mem.count),
    retryAfterSeconds: 0,
    source: 'memory',
  };
}

/**
 * Two-tier serverless rate limiter:
 * 1. Fast in-memory guard absorbs hot-lambda bursts with zero DB hit once saturated.
 * 2. Atomic Supabase RPC (`check_and_increment_rate_limit`) coordinates across lambdas,
 *    gracefully falling back to in-memory if migration 006 hasn't been applied yet.
 */
export async function checkRateLimit(
  request: RateLimitRequestLike,
  preset: RateLimitPreset
): Promise<RateLimitResult> {
  const bucketKey = buildBucketKey(request, preset);
  const { map: targetMap } = getBucketMap(preset.prefix);
  const mem = checkMemoryBucket(
    preset.prefix,
    bucketKey,
    preset.limit,
    preset.windowSeconds,
    true
  );

  if (!mem.allowed) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: mem.retryAfterSeconds,
      source: 'memory',
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc('check_and_increment_rate_limit', {
      p_bucket_key: bucketKey,
      p_limit: preset.limit,
      p_window_seconds: preset.windowSeconds,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      const row = data[0] as RpcRateLimitRow;
      const allowed = Boolean(row.allowed);
      const currentCount = typeof row.current_count === 'number' ? row.current_count : mem.count;
      const retryAfterSeconds =
        typeof row.retry_after_seconds === 'number' && row.retry_after_seconds > 0
          ? row.retry_after_seconds
          : preset.windowSeconds;

      // Mirror authoritative count into local hot-lambda bucket
      targetMap.set(bucketKey, {
        count: Math.max(mem.count, currentCount),
        resetAtMs: Date.now() + retryAfterSeconds * 1000,
      });

      return {
        allowed,
        remaining: Math.max(0, preset.limit - currentCount),
        retryAfterSeconds: allowed ? 0 : retryAfterSeconds,
        source: 'supabase',
      };
    }
  } catch {
    // Graceful fallback to in-memory limiter if migration 006 / env is unavailable
  }

  return {
    allowed: mem.allowed,
    remaining: Math.max(0, preset.limit - mem.count),
    retryAfterSeconds: mem.allowed ? 0 : mem.retryAfterSeconds,
    source: 'memory',
  };
}

/**
 * Builds a standardized HTTP 429 response with `Retry-After` and `Cache-Control: no-store`.
 */
export function createRateLimitResponse(
  retryAfterSeconds: number,
  message: string = 'Quá nhiều yêu cầu. Vui lòng thử lại sau.'
): NextResponse {
  const safeRetryAfter = Math.max(1, Math.ceil(retryAfterSeconds));
  return NextResponse.json(
    {
      ok: false,
      success: false,
      code: 'RATE_LIMITED',
      retryAfterSeconds: safeRetryAfter,
      error: message,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(safeRetryAfter),
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
