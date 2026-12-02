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
import type { BoardUnit, BuilderSpecialState, BoardObjectType } from '@/types/tft';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { resolveProducerTrait } from '@/lib/adapters/set-mechanic';

export type BuilderHexUnit = BoardUnit;

interface CompactUnitPayload {
  c: string; // champion_id
  r: number; // row
  k: number; // col
  s?: number; // star level (default 2 omitted to save bytes)
  i?: string[]; // items (ids or names)
  b?: 1 | 2;
}

interface CompactBoardPayload {
  t?: string; // title
  u: CompactUnitPayload[];
  o?: BuilderSpecialState['boardObjects'];
  p?: BuilderSpecialState['spotlightHex'];
  e?: BuilderSpecialState['hereIAmEnabled'];
  h?: CompactUnitPayload | null;
  g?: BuilderSpecialState['traitConfig'];
}

export interface DecodedBoardUnit {
  champion_id: string;
  row: number;
  col: number;
  star_level: 1 | 2 | 3 | 4;
  items: string[];
  bias?: 1 | 2;
}

export interface DecodedBoardState {
  title: string;
  rawUnits: DecodedBoardUnit[];
  boardObjects?: BuilderSpecialState['boardObjects'];
  spotlightHex?: BuilderSpecialState['spotlightHex'];
  hereIAmEnabled?: boolean;
  hereIAmUnit?: DecodedBoardUnit | null;
  traitConfig?: BuilderSpecialState['traitConfig'];
}

const OBJECT_TYPES = new Set<BoardObjectType>([
  'beach_instrument', 'rakan_clone', 'rock_statue', 'zzrot_voidling', 'dummy_standard', 'dummy_tower', 'dummy_sacrificial',
]);
const PRODUCER_BANDS = new Set(SET19_TRAITS.filter((trait) => trait.type === 'band').map((trait) => trait.name));
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isHex = (value: unknown): value is { row: number; col: number } =>
  isRecord(value) && Number.isInteger(value.row) && Number.isInteger(value.col) &&
  (value.row as number) >= 0 && (value.row as number) <= 3 &&
  (value.col as number) >= 0 && (value.col as number) <= 6;
const isIdentifier = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 64 &&
  stripControlChars(value) === value;

function isCompactHereUnit(value: unknown): value is CompactUnitPayload {
  if (!isRecord(value) || !isIdentifier(value.c) || value.r !== 4 || value.k !== 6 ||
      Object.keys(value).some((key) => !['c', 'r', 'k', 's', 'i'].includes(key)) ||
      (value.s !== undefined && ![1, 2, 3, 4].includes(value.s as number)) ||
      (value.i !== undefined && (!Array.isArray(value.i) || value.i.length > 3 || !value.i.every(isIdentifier)))) return false;
  return true;
}

function validExtras(payload: Record<string, unknown>): boolean {
  if (payload.o !== undefined && (!Array.isArray(payload.o) || payload.o.length > 28 ||
      !payload.o.every((o: unknown) => isHex(o) && OBJECT_TYPES.has((o as Record<string, unknown>).type as BoardObjectType) &&
        Object.keys(o).every((key) => ['type', 'row', 'col'].includes(key))) ||
      payload.o.filter((o: { type: string }) => o.type === 'beach_instrument').length > 2 ||
      new Set(payload.o.map((o: { row: number; col: number }) => `${o.row}-${o.col}`)).size !== payload.o.length)) return false;
  if (payload.p !== undefined && payload.p !== null &&
      (!isHex(payload.p) || Object.keys(payload.p).some((key) => !['row', 'col'].includes(key)))) return false;
  if (payload.e !== undefined && typeof payload.e !== 'boolean') return false;
  if (payload.h !== undefined && payload.h !== null && !isCompactHereUnit(payload.h)) return false;
  if (payload.h && payload.e !== true) return false;
  if (payload.g !== undefined) {
    if (!isRecord(payload.g)) return false;
    const g = payload.g;
    if (g.heartsteelBias !== undefined && (!Array.isArray(g.heartsteelBias) || g.heartsteelBias.length > 2 ||
        !g.heartsteelBias.every(isIdentifier) || new Set(g.heartsteelBias).size !== g.heartsteelBias.length)) return false;
    if (g.trueDamageSide !== undefined && g.trueDamageSide !== 'A' && g.trueDamageSide !== 'B') return false;
    if (g.sonaBand !== undefined && (!isIdentifier(g.sonaBand) ||
        (!PRODUCER_BANDS.has(g.sonaBand) && !resolveProducerTrait(g.sonaBand)))) return false;
    if (g.collabChampionIds !== undefined && (!Array.isArray(g.collabChampionIds) ||
        g.collabChampionIds.length > 6 || !g.collabChampionIds.every(isIdentifier) ||
        new Set(g.collabChampionIds).size !== g.collabChampionIds.length)) return false;
    if (g.illbeatsMixer !== undefined) {
      if (!isRecord(g.illbeatsMixer)) return false;
      const m = g.illbeatsMixer;
      if (Object.keys(m).some((key) => !['hp', 'ad', 'ap', 'gold'].includes(key))) return false;
      if (!['hp', 'ad', 'ap', 'gold'].every((key) => Number.isInteger(m[key]) &&
          (m[key] as number) >= 0 && (m[key] as number) <= 18)) return false;
      if (![10, 14, 18].includes((m.hp as number) + (m.ad as number) + (m.ap as number) + (m.gold as number))) return false;
    }
    if (Object.keys(g).some((key) => !['heartsteelBias', 'trueDamageSide', 'illbeatsMixer', 'sonaBand', 'collabChampionIds'].includes(key))) return false;
  }
  return true;
}

function compactUnit(u: BoardUnit): CompactUnitPayload {
  return { c: u.champion_id, r: u.row, k: u.col,
    ...(u.star_level !== 2 ? { s: u.star_level } : {}),
    ...(u.items.length ? { i: u.items.slice(0, 3) } : {}),
    ...(u.bias ? { b: u.bias } : {}) };
}

/**
 * Encodes board state into a URL-safe Base64 string with UTF-8 support.
 */
export function encodeBoardState(title: string, units: BuilderHexUnit[], extras: BuilderSpecialState = {}): string {
  try {
    const compact: CompactBoardPayload = {
      t: title.trim() || undefined,
      u: units.map(compactUnit),
      ...(extras.boardObjects !== undefined ? { o: extras.boardObjects } : {}),
      ...(extras.spotlightHex !== undefined ? { p: extras.spotlightHex } : {}),
      ...(extras.hereIAmEnabled !== undefined ? { e: extras.hereIAmEnabled } : {}),
      ...(extras.hereIAmUnit !== undefined ? { h: extras.hereIAmUnit ? compactUnit(extras.hereIAmUnit) : null } : {}),
      ...(extras.traitConfig !== undefined ? { g: extras.traitConfig } : {}),
    };

    const jsonStr = JSON.stringify(compact);
    if (!validExtras(compact as unknown as Record<string, unknown>) ||
        !isWithinByteLimit(jsonStr, MAX_BUILDER_PAYLOAD_BYTES)) return '';

    if (typeof window !== 'undefined') {
      const encoded = btoa(
        encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1) =>
          String.fromCharCode(parseInt(p1, 16))
        )
      );
      const token = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return isWithinByteLimit(token, MAX_BUILDER_PAYLOAD_BYTES) ? token : '';
    } else {
      const token = Buffer.from(jsonStr, 'utf-8').toString('base64url');
      return isWithinByteLimit(token, MAX_BUILDER_PAYLOAD_BYTES) ? token : '';
    }
  } catch (err) {
    console.warn('[BuilderCodec] Failed to encode board state:', err);
    return '';
  }
}

/**
 * Decodes a URL-safe Base64 string back into board units and title.
 */
export function decodeBoardState(code: string): DecodedBoardState | null {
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

    if (!isWithinByteLimit(jsonStr, MAX_BUILDER_PAYLOAD_BYTES)) {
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
    if (!validExtras(parsed as Record<string, unknown>)) return null;

    const rawTitle =
      typeof payload.t === 'string'
        ? stripControlChars(payload.t).trim().slice(0, 80)
        : '';
    const title = rawTitle || 'Đội Hình Mới';

    const rawUnits: DecodedBoardUnit[] = [];
    for (const entry of (payload.u || []).slice(0, 28)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const u = entry as Partial<CompactUnitPayload>;
      if (typeof u.c !== 'string') continue;
      const champId = stripControlChars(u.c).trim().slice(0, 64);
      if (!champId) continue;

      const rowNum = typeof u.r === 'number' && Number.isFinite(u.r) ? Math.trunc(u.r) : 0;
      const colNum = typeof u.k === 'number' && Number.isFinite(u.k) ? Math.trunc(u.k) : 0;
      const star: 1 | 2 | 3 | 4 = u.s === 1 || u.s === 3 || u.s === 4 ? u.s : 2;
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
        ...(u.b === 1 || u.b === 2 ? { bias: u.b } : {}),
      });
    }

    const hereIAmUnit = payload.h === null ? null : payload.h ? {
      champion_id: payload.h.c,
      row: 4,
      col: 6,
      star_level: (payload.h.s ?? 2) as 1 | 2 | 3 | 4,
      items: payload.h.i ?? [],
    } : undefined;
    return {
      title, rawUnits,
      ...(payload.o !== undefined ? { boardObjects: payload.o } : {}),
      ...(payload.p !== undefined ? { spotlightHex: payload.p } : {}),
      ...(payload.e !== undefined ? { hereIAmEnabled: payload.e } : {}),
      ...(payload.h !== undefined ? { hereIAmUnit } : {}),
      ...(payload.g !== undefined ? { traitConfig: payload.g } : {}),
    };
  } catch (err) {
    console.warn('[BuilderCodec] Failed to decode board state:', err);
    return null;
  }
}
