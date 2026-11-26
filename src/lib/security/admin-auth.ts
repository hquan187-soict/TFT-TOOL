import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  createRateLimitResponse,
  isRateLimitBlocked,
  RATE_LIMIT_PRESETS,
} from './rate-limit';
import { isWithinByteLimit, MAX_ADMIN_BODY_BYTES } from './validators';

const INSECURE_PLACEHOLDER_KEY = 'generate-a-secure-random-secret-key-here';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
export const ADMIN_COOKIE_NAME = 'tft_admin_session';
export const ADMIN_SESSION_TTL_SECONDS = 86400; // 24 hours
const SESSION_TOKEN_V2_REGEX = /^\d+\.\d+\.[a-f0-9]{64}$/i;
const SESSION_TOKEN_V1_REGEX = /^\d+\.[a-f0-9]{64}$/i;
const SESSION_DOMAIN_PREFIX = 'tft-admin-v1';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

export function getConfiguredAdminSecret(): string | null {
  const raw = process.env.ADMIN_SECRET_KEY?.trim();
  if (!raw || raw.length === 0 || raw === INSECURE_PLACEHOLDER_KEY) {
    return null;
  }
  return raw;
}

/**
 * Generates a domain-separated HMAC-SHA256 signed admin session token (`<issuedAtUnix>.<expiresAtUnix>.<hmacHex>`).
 */
export function createAdminSessionToken(
  secret: string,
  ttlSeconds: number = ADMIN_SESSION_TTL_SECONDS
): string {
  const issuedAtUnix = Math.floor(Date.now() / 1000);
  const expiresAtUnix = issuedAtUnix + ttlSeconds;
  const payload = `${SESSION_DOMAIN_PREFIX}:${issuedAtUnix}:${expiresAtUnix}`;
  const hmacHex = crypto
    .createHmac('sha256', secret)
    .update(payload, 'utf8')
    .digest('hex');

  return `${issuedAtUnix}.${expiresAtUnix}.${hmacHex}`;
}

/**
 * Verifies an HMAC-SHA256 signed admin session token using `crypto.timingSafeEqual`
 * and checks expiration.
 */
export function verifyAdminSessionToken(
  token: string | undefined | null,
  secret: string
): boolean {
  if (!token || !secret) {
    return false;
  }

  let signedPayload = '';
  let expiresAtUnix = 0;
  let providedHex = '';

  if (SESSION_TOKEN_V2_REGEX.test(token)) {
    const [issuedStr, expiresStr, hex] = token.split('.');
    const issuedAtUnix = Number(issuedStr);
    expiresAtUnix = Number(expiresStr);
    if (
      !Number.isSafeInteger(issuedAtUnix) ||
      !Number.isSafeInteger(expiresAtUnix) ||
      expiresAtUnix <= issuedAtUnix
    ) {
      return false;
    }
    signedPayload = `${SESSION_DOMAIN_PREFIX}:${issuedStr}:${expiresStr}`;
    providedHex = hex.toLowerCase();
  } else if (SESSION_TOKEN_V1_REGEX.test(token)) {
    const dotIndex = token.indexOf('.');
    const expiresStr = token.slice(0, dotIndex);
    expiresAtUnix = Number(expiresStr);
    if (!Number.isSafeInteger(expiresAtUnix)) {
      return false;
    }
    signedPayload = expiresStr;
    providedHex = token.slice(dotIndex + 1).toLowerCase();
  } else {
    return false;
  }

  const nowUnix = Math.floor(Date.now() / 1000);
  if (expiresAtUnix <= nowUnix) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const providedBuf = Buffer.from(providedHex, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (providedBuf.length !== 32 || expectedBuf.length !== 32) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Constant-time secret key comparison.
 * Hashes both sides with SHA-256 first so buffer lengths always match (32 bytes),
 * preventing length-oracle and timing side-channel leaks.
 */
export function verifyAdminKeyConstantTime(
  provided: string,
  expected: string
): boolean {
  const trimmedProvided = provided.trim();
  const trimmedExpected = expected.trim();
  if (!trimmedProvided || !trimmedExpected) return false;

  const providedHash = crypto.createHash('sha256').update(trimmedProvided, 'utf8').digest();
  const expectedHash = crypto.createHash('sha256').update(trimmedExpected, 'utf8').digest();

  return crypto.timingSafeEqual(providedHash, expectedHash);
}

function isLocalhostHost(host: string): boolean {
  const hostname = host.split(':')[0]?.toLowerCase() || '';
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function normalizeHostHeader(rawHost: string | null): string | null {
  if (!rawHost) return null;
  return rawHost.split(',')[0]?.trim().toLowerCase() || null;
}

/**
 * Verifies Same-Origin CSRF protection on state-changing admin requests.
 */
export function verifySameOriginCsrf(request: NextRequest): boolean {
  if (!STATE_CHANGING_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const requestHost =
    normalizeHostHeader(request.headers.get('host')) ||
    normalizeHostHeader(request.headers.get('x-forwarded-host'));

  const originHeader = request.headers.get('origin')?.trim();
  const refererHeader = request.headers.get('referer')?.trim();
  const sourceHeader = originHeader || refererHeader;

  if (!sourceHeader) {
    // Allow CLI / curl integration tests in non-production, reject browser-less CSRF gaps in production
    return process.env.NODE_ENV !== 'production';
  }

  let sourceHost: string;
  try {
    sourceHost = new URL(sourceHeader).host.toLowerCase();
  } catch {
    return false;
  }

  if (!requestHost) {
    return process.env.NODE_ENV !== 'production' && isLocalhostHost(sourceHost);
  }

  if (sourceHost === requestHost) {
    return true;
  }

  // Allow localhost <-> 127.0.0.1 equivalence only in non-production dev
  if (
    process.env.NODE_ENV !== 'production' &&
    isLocalhostHost(sourceHost) &&
    isLocalhostHost(requestHost)
  ) {
    return true;
  }

  return false;
}

/**
 * Unified security gate for all `/api/admin/**` route handlers:
 * 1. Rejects missing or placeholder `ADMIN_SECRET_KEY`.
 * 2. Enforces 5-strike / 15m brute-force IP lockout (`429` + `Retry-After`).
 * 3. Validates `x-admin-key` via SHA-256 + `crypto.timingSafeEqual`.
 * 4. Enforces Same-Origin CSRF, write rate limit, and payload size cap on mutations.
 */
export async function verifyAdminRequest(
  request: NextRequest,
  options?: { maxBodyBytes?: number }
): Promise<NextResponse | null> {
  const serverKey = getConfiguredAdminSecret();
  if (!serverKey) {
    return NextResponse.json(
      { ok: false, error: 'Server chưa cấu hình ADMIN_SECRET_KEY hợp lệ.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  // Check brute-force lockout before validating key
  const lockoutCheck = await isRateLimitBlocked(
    request,
    RATE_LIMIT_PRESETS.adminAuthFail
  );
  if (!lockoutCheck.allowed) {
    return createRateLimitResponse(
      lockoutCheck.retryAfterSeconds,
      'Quá nhiều lần đăng nhập admin sai. Vui lòng thử lại sau.'
    );
  }

  const providedKey = request.headers.get('x-admin-key') || '';
  const sessionCookie = request.cookies?.get(ADMIN_COOKIE_NAME)?.value;

  const hasValidHeaderKey =
    providedKey.trim().length > 0 &&
    verifyAdminKeyConstantTime(providedKey, serverKey);
  const hasValidSessionCookie = verifyAdminSessionToken(sessionCookie, serverKey);

  if (!hasValidHeaderKey && !hasValidSessionCookie) {
    // Only record brute-force strikes when a key/token guess was actually supplied
    // (or on mutation attempts), preventing passive GET checks with an expired cookie
    // from locking out the admin.
    if (providedKey.trim().length > 0 || STATE_CHANGING_METHODS.has(request.method.toUpperCase())) {
      const failRecord = await checkRateLimit(
        request,
        RATE_LIMIT_PRESETS.adminAuthFail
      );
      if (!failRecord.allowed) {
        return createRateLimitResponse(
          failRecord.retryAfterSeconds,
          'Quá nhiều lần đăng nhập admin sai. Tài khoản tạm khóa.'
        );
      }
    }

    return NextResponse.json(
      { ok: false, error: 'Mật khẩu admin không đúng hoặc thiếu xác thực.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (STATE_CHANGING_METHODS.has(request.method.toUpperCase())) {
    if (!verifySameOriginCsrf(request)) {
      return NextResponse.json(
        { ok: false, error: 'Yêu cầu bị từ chối do kiểm tra nguồn gốc (CSRF).' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const writeLimit = await checkRateLimit(
      request,
      RATE_LIMIT_PRESETS.adminWrite
    );
    if (!writeLimit.allowed) {
      return createRateLimitResponse(
        writeLimit.retryAfterSeconds,
        'Thao tác admin quá nhanh. Vui lòng chờ giây lát.'
      );
    }

    const maxBytes = options?.maxBodyBytes ?? MAX_ADMIN_BODY_BYTES;
    const contentLengthHeader = request.headers.get('content-length');
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        return NextResponse.json(
          { ok: false, error: 'Kích thước dữ liệu gửi lên vượt quá giới hạn cho phép.' },
          { status: 413, headers: NO_STORE_HEADERS }
        );
      }
    }
  }

  return null;
}

/**
 * Safely reads and parses a JSON request body within a strict byte limit.
 */
export async function parseBoundedJsonBody<T>(
  request: NextRequest,
  maxBytes: number = MAX_ADMIN_BODY_BYTES
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Không thể đọc nội dung yêu cầu.' },
        { status: 400, headers: NO_STORE_HEADERS }
      ),
    };
  }

  if (!isWithinByteLimit(rawText, maxBytes)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Payload vượt quá kích thước tối đa cho phép.' },
        { status: 413, headers: NO_STORE_HEADERS }
      ),
    };
  }

  try {
    const parsed = JSON.parse(rawText) as T;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: 'Payload JSON phải là một đối tượng hợp lệ.' },
          { status: 400, headers: NO_STORE_HEADERS }
        ),
      };
    }
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Payload JSON không hợp lệ.' },
        { status: 400, headers: NO_STORE_HEADERS }
      ),
    };
  }
}
