/**
 * TFT Tool — URL-Encoded Zero-DB Team Builder Codec
 *
 * Serializes and deserializes the full 28-hex board state, champion IDs,
 * item assignments, star levels, and custom board titles into a compressed
 * Base64 URL parameter (?code=...).
 */

import {
  isWithinByteLimit,
  MAX_BUILDER_PAYLOAD_BYTES,
  stripControlChars,
} from '@/lib/security/validators';

export interface BuilderHexUnit {
  champion_id: string;
  name: string;
  row: number; // 0..3
  col: number; // 0..6
  cost: number;
  star_level: 1 | 2 | 3 | 4;
  items: string[];
  icon_url: string;
  traits?: string[];
}

interface CompactUnitPayload {
  c: string; // champion_id
  r: number; // row
  k: number; // col
  s?: number; // star level (default 2 omitted to save bytes)
  i?: string[]; // items (ids or names)
}

interface CompactBoardPayload {
  t?: string; // title
  u: CompactUnitPayload[];
}

/**
 * Encodes board state into a URL-safe Base64 string with UTF-8 support.
 */
export function encodeBoardState(title: string, units: BuilderHexUnit[]): string {
  try {
    const compact: CompactBoardPayload = {
      t: title.trim() || undefined,
      u: units.map((u) => {
        const item: CompactUnitPayload = {
          c: u.champion_id,
          r: u.row,
          k: u.col,
        };
        if (u.star_level !== 2) {
          item.s = u.star_level;
        }
        if (u.items && u.items.length > 0) {
          item.i = u.items;
        }
        return item;
      }),
    };

    const jsonStr = JSON.stringify(compact);

    if (typeof window !== 'undefined') {
      const encoded = btoa(
        encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1) =>
          String.fromCharCode(parseInt(p1, 16))
        )
      );
      return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } else {
      return Buffer.from(jsonStr, 'utf-8').toString('base64url');
    }
  } catch (err) {
    console.warn('[BuilderCodec] Failed to encode board state:', err);
    return '';
  }
}

/**
 * Decodes a URL-safe Base64 string back into board units and title.
 */
export function decodeBoardState(
  code: string
): { title: string; rawUnits: { champion_id: string; row: number; col: number; star_level: 1 | 2 | 3; items: string[] }[] } | null {
  if (!code || !code.trim()) return null;

  const trimmedCode = code.trim();
  if (!isWithinByteLimit(trimmedCode, MAX_BUILDER_PAYLOAD_BYTES)) {
    return null;
  }

  try {
    let b64 = trimmedCode.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';

    let jsonStr = '';
    if (typeof window !== 'undefined') {
      const binStr = atob(b64);
      jsonStr = decodeURIComponent(
        Array.prototype.map
          .call(binStr, (c: string) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } else {
      jsonStr = Buffer.from(b64, 'base64').toString('utf-8');
    }

    if (!isWithinByteLimit(jsonStr, MAX_BUILDER_PAYLOAD_BYTES * 2)) {
      return null;
    }

    const parsed: unknown = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const payload = parsed as Partial<CompactBoardPayload>;
    if (payload.u !== undefined && !Array.isArray(payload.u)) {
      return null;
    }

    const rawTitle =
      typeof payload.t === 'string'
        ? stripControlChars(payload.t).trim().slice(0, 80)
        : '';
    const title = rawTitle || 'Đội Hình Mới';

    const rawUnits: { champion_id: string; row: number; col: number; star_level: 1 | 2 | 3; items: string[] }[] = [];
    for (const entry of (payload.u || []).slice(0, 28)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const u = entry as Partial<CompactUnitPayload>;
      if (typeof u.c !== 'string') continue;
      const champId = stripControlChars(u.c).trim().slice(0, 64);
      if (!champId) continue;

      const rowNum = typeof u.r === 'number' && Number.isFinite(u.r) ? Math.trunc(u.r) : 0;
      const colNum = typeof u.k === 'number' && Number.isFinite(u.k) ? Math.trunc(u.k) : 0;
      const star: 1 | 2 | 3 = u.s === 1 || u.s === 3 ? u.s : 2;
      const items = Array.isArray(u.i)
        ? u.i
            .filter((it): it is string => typeof it === 'string')
            .map((it) => stripControlChars(it).trim().slice(0, 64))
            .filter((it) => it.length > 0)
            .slice(0, 3)
        : [];

      rawUnits.push({
        champion_id: champId,
        row: Math.min(Math.max(rowNum, 0), 3),
        col: Math.min(Math.max(colNum, 0), 6),
        star_level: star,
        items,
      });
    }

    return { title, rawUnits };
  } catch (err) {
    console.warn('[BuilderCodec] Failed to decode board state:', err);
    return null;
  }
}
