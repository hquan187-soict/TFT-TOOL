import type { RegionCode } from '@/types/tft';

export const MAX_BUILDER_PAYLOAD_BYTES = 16 * 1024;
export const MAX_ADMIN_BODY_BYTES = 32 * 1024;

const ALLOWED_REGIONS = new Set<RegionCode>(['vn2', 'kr', 'na1', 'euw1']);
const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;
const TAG_LINE_REGEX = /^[\p{L}\p{N}]{2,8}$/u;
const SET_ID_REGEX = /^[A-Za-z0-9_-]{2,16}$/;

/**
 * Validates Riot region code against strict allowlist.
 * Returns null when a non-empty value is invalid (never falls back silently).
 */
export function validateRegion(
  raw?: string | null,
  defaultToVn2WhenEmpty: boolean = true
): RegionCode | null {
  if (raw === undefined || raw === null || raw.trim().length === 0) {
    return defaultToVn2WhenEmpty ? 'vn2' : null;
  }

  const normalized = raw.trim().toLowerCase() as RegionCode;
  return ALLOWED_REGIONS.has(normalized) ? normalized : null;
}

/**
 * Validates Riot ID (`gameName` + `tagLine`) against length, control-char,
 * path-traversal, and URL-injection rules before making outbound Riot calls.
 */
export function validateRiotId(
  gameName: string,
  tagLine: string
): { valid: true; gameName: string; tagLine: string } | { valid: false; error: string } {
  const cleanName = gameName.trim();
  const cleanTag = tagLine.trim().replace(/^#/, '');

  if (cleanName.length < 1 || cleanName.length > 32) {
    return {
      valid: false,
      error: 'Tên người chơi (gameName) phải từ 1 đến 32 ký tự.',
    };
  }

  if (
    CONTROL_CHAR_REGEX.test(cleanName) ||
    cleanName.includes('..') ||
    cleanName.includes('/') ||
    cleanName.includes('\\') ||
    cleanName.includes('?') ||
    cleanName.includes('&') ||
    cleanName.includes('#')
  ) {
    return {
      valid: false,
      error: 'Tên người chơi chứa ký tự không hợp lệ.',
    };
  }

  if (
    CONTROL_CHAR_REGEX.test(cleanTag) ||
    cleanTag.includes('..') ||
    cleanTag.includes('/') ||
    cleanTag.includes('\\') ||
    cleanTag.includes('?') ||
    cleanTag.includes('&') ||
    cleanTag.includes('#') ||
    !TAG_LINE_REGEX.test(cleanTag)
  ) {
    return {
      valid: false,
      error: 'TagLine không hợp lệ (chỉ gồm 2–8 ký tự chữ hoặc số).',
    };
  }

  return {
    valid: true,
    gameName: cleanName,
    tagLine: cleanTag,
  };
}

/**
 * Validates active Set identifier (`TFT18`, `TFT19`, etc.).
 */
export function validateSetId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return SET_ID_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * Strips PostgREST reserved filter operators and control characters
 * before interpolating user search strings into `.or()` or `.ilike()`.
 */
export function sanitizePostgrestSearch(input: string): string {
  return input
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/[,()%*\\]/g, '')
    .trim()
    .slice(0, 64);
}

/**
 * Checks whether a UTF-8 string fits within the given byte budget.
 */
export function isWithinByteLimit(input: string, maxBytes: number): boolean {
  return new TextEncoder().encode(input).byteLength <= maxBytes;
}

/**
 * Validates that a URL is either a relative app path or an http(s) URL,
 * blocking `javascript:`, `vbscript:`, and `data:` schemes.
 */
export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Strips ASCII control characters from user-supplied text fields.
 */
export function stripControlChars(input: string): string {
  return input.replace(/[\x00-\x1F\x7F]/g, '');
}
