/**
 * TFT Tool — Set 19 Team Builder Utilities
 *
 * Pure helpers for:
 * - Set 19 Board Base64URL Codec (`encodeSet19BoardState` / `decodeSet19BoardState`) preserving 4★
 * - Baron Nashor 2-slot & Tactician slot capacity calculations
 * - Set 19 Smart Trait Synergy Engine (Emblem +1, K/DA Star-Level Sum & 7-Song Ladder)
 * - In-Game Team Planner Code auto-placement & MetaComp hydration
 */

import { StaticEntity, MetaComp } from '@/types/tft';
import { BuilderHexUnit } from '@/lib/builder-codec';
import { CalculatedTraitSynergy, TraitStyle, calculateBoardTraits } from '@/lib/traits';
import {
  SET19_CHAMPIONS,
  SET19_TRAITS,
  SET19_EMBLEMS,
  Set19TraitDef,
} from '@/lib/adapters/set19-ground-truth';
import { isTwoSlotUnit, isUnlockableChampion } from '@/lib/adapters/set-mechanic';
import { normalizeItemKey } from '@/lib/adapters/item-resolver';
import { TRAIT_KEY_ALIASES } from '@/lib/adapters/trait-resolver';
import { TeamPlannerChampionRecord } from '@/lib/adapters/team-planner-code';
import {
  isWithinByteLimit,
  MAX_BUILDER_PAYLOAD_BYTES,
  stripControlChars,
} from '@/lib/security/validators';

export interface ExtendedBuilderUnit extends BuilderHexUnit {
  slotsRequired?: number;
  isLocked?: boolean;
}

export interface ExtendedTraitSynergy extends CalculatedTraitSynergy {
  traitId?: string;
  countingMode?: 'units' | 'stars';
  activeSongLabel?: string;
  emblemBonusCount?: number;
}

export interface DecodedSet19Board {
  title: string;
  rawUnits: Array<{
    champion_id: string;
    row: number;
    col: number;
    star_level: 1 | 2 | 3 | 4;
    items: string[];
  }>;
}

interface CompactUnitPayload {
  c: string;
  r: number;
  k: number;
  s?: number;
  i?: string[];
}

interface CompactBoardPayload {
  t?: string;
  u: CompactUnitPayload[];
}

function foldUnicode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function normalizeLookupSlug(input: string): string {
  return foldUnicode(input.trim().toLowerCase()).replace(/[^a-z0-9]/g, '');
}

// ── 1. Base64URL Board Codec (100% compatible with builder-codec.ts + 4★) ──

/**
 * Encodes board state into a URL-safe Base64 string matching `{ t, u: [{ c, r, k, s, i }] }`.
 * Preserves `star_level === 4` in addition to 1★/2★/3★.
 */
export function encodeSet19BoardState(
  title: string,
  units: ExtendedBuilderUnit[]
): string {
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
          item.i = u.items.slice(0, 3);
        }
        return item;
      }),
    };

    const jsonStr = JSON.stringify(compact);

    if (typeof window !== 'undefined') {
      const encoded = btoa(
        encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1: string) =>
          String.fromCharCode(parseInt(p1, 16))
        )
      );
      return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    return Buffer.from(jsonStr, 'utf-8').toString('base64url');
  } catch (err) {
    console.warn('[Set19BuilderCodec] Failed to encode board state:', err);
    return '';
  }
}

/**
 * Decodes a URL-safe Base64 string back into board units and title, preserving `star_level === 4`.
 */
export function decodeSet19BoardState(code: string): DecodedSet19Board | null {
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

    const rawUnits: DecodedSet19Board['rawUnits'] = [];
    for (const entry of (payload.u || []).slice(0, 28)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const u = entry as Partial<CompactUnitPayload>;
      if (typeof u.c !== 'string') continue;
      const champId = stripControlChars(u.c).trim().slice(0, 64);
      if (!champId) continue;

      const rowNum = typeof u.r === 'number' && Number.isFinite(u.r) ? Math.trunc(u.r) : 0;
      const colNum = typeof u.k === 'number' && Number.isFinite(u.k) ? Math.trunc(u.k) : 0;
      const star: 1 | 2 | 3 | 4 =
        u.s === 1 || u.s === 2 || u.s === 3 || u.s === 4 ? u.s : 2;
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
    console.warn('[Set19BuilderCodec] Failed to decode board state:', err);
    return null;
  }
}

// ── 2. Slot Capacity & Baron Nashor 2-Slot Helpers ─────────────────────────

const TACTICIAN_ITEM_SLUGS = new Set<string>([
  'forceofnature',
  'tacticianscrown',
  'tacticiansring',
  'tacticianscape',
  'tacticiansscepter',
  'tacticiansshield',
  'vuongmienchienthuat',
  'aochoangchienthuat',
  'lachanchienthuat',
]);

export function isTacticianSlotItem(rawItem: string): boolean {
  if (!rawItem) return false;
  const norm = normalizeItemKey(rawItem);
  if (TACTICIAN_ITEM_SLUGS.has(norm)) return true;
  const folded = normalizeLookupSlug(rawItem);
  return TACTICIAN_ITEM_SLUGS.has(folded);
}

export function getUnitSlotCount(unit: {
  slotsRequired?: number;
  slots_required?: number;
  champion_id?: string;
  name?: string;
}): number {
  if (typeof unit.slotsRequired === 'number' && unit.slotsRequired >= 1) {
    return unit.slotsRequired;
  }
  return isTwoSlotUnit(unit) ? 2 : 1;
}

/**
 * Sums total board slots occupied by placed units (Baron Nashor counts as 2 slots).
 */
export function countBoardSlots(units: ExtendedBuilderUnit[]): number {
  return units.reduce(
    (sum, u) => sum + (u.slotsRequired ?? (isTwoSlotUnit(u) ? 2 : 1)),
    0
  );
}

/**
 * Computes maximum board slots: base 10 + 1 for every equipped Tactician Crown / Cape / Shield.
 */
export function getMaxBoardSlots(units: ExtendedBuilderUnit[]): number {
  let bonusSlots = 0;
  for (const unit of units) {
    for (const itemId of unit.items || []) {
      if (isTacticianSlotItem(itemId)) {
        bonusSlots += 1;
      }
    }
  }
  return 10 + bonusSlots;
}

// ── 3. Set 19 Trait & Emblem Calculation Engine ────────────────────────────

const KDA_SONG_LADDER: Array<{ stars: number; label: string }> = [
  { stars: 21, label: '21★ GIRLS (4★)' },
  { stars: 15, label: '15★ FIRESTARTER' },
  { stars: 13, label: '13★ WATCH ME' },
  { stars: 10, label: "10★ I'LL SHOW YOU" },
  { stars: 7, label: '7★ VILLAIN' },
  { stars: 5, label: '5★ DRUM GO DUM' },
  { stars: 3, label: '3★ POP/STARS' },
];

export function getKdaSongLabel(starCount: number): string | undefined {
  for (const song of KDA_SONG_LADDER) {
    if (starCount >= song.stars) return song.label;
  }
  return undefined;
}

interface CanonicalTraitEntry {
  id: string;
  name: string;
  nameEn: string;
  breakpoints: number[];
  countingMode: 'units' | 'stars';
  iconUrl: string;
}

const SET19_TRAIT_INDEX: Map<string, CanonicalTraitEntry> = (() => {
  const map = new Map<string, CanonicalTraitEntry>();

  const register = (key: string, entry: CanonicalTraitEntry) => {
    const clean = key.trim().toLowerCase();
    if (clean && !map.has(clean)) {
      map.set(clean, entry);
    }
  };

  for (const tr of SET19_TRAITS) {
    const entry: CanonicalTraitEntry = {
      id: tr.id,
      name: tr.name,
      nameEn: tr.nameEn,
      breakpoints: tr.breakpoints,
      countingMode: tr.countingMode ?? 'units',
      iconUrl: tr.iconUrl,
    };

    register(tr.id, entry);
    register(tr.name, entry);
    register(tr.nameEn, entry);
    register(tr.id.replace(/^TFT19_/i, ''), entry);

    const slugId = normalizeLookupSlug(tr.id.replace(/^TFT19_/i, ''));
    const slugVi = normalizeLookupSlug(tr.name);
    const slugEn = normalizeLookupSlug(tr.nameEn);
    if (slugId) register(slugId, entry);
    if (slugVi) register(slugVi, entry);
    if (slugEn) register(slugEn, entry);
  }

  // Register TRAIT_KEY_ALIASES targets pointing to Set 19 canonical entries
  for (const [aliasKey, targetSlug] of Object.entries(TRAIT_KEY_ALIASES)) {
    const targetEntry = map.get(targetSlug);
    if (targetEntry) {
      register(aliasKey, targetEntry);
    }
  }

  return map;
})();

function resolveSet19Trait(rawTrait: string): CanonicalTraitEntry | null {
  if (!rawTrait || !rawTrait.trim()) return null;
  const trimmed = rawTrait.trim();
  const lower = trimmed.toLowerCase();
  const direct =
    SET19_TRAIT_INDEX.get(lower) ??
    SET19_TRAIT_INDEX.get(lower.replace(/^tft19_/, ''));
  if (direct) return direct;

  const slug = normalizeLookupSlug(trimmed.replace(/^tft19_/i, ''));
  const aliased = TRAIT_KEY_ALIASES[slug] || slug;
  return SET19_TRAIT_INDEX.get(aliased) ?? SET19_TRAIT_INDEX.get(slug) ?? null;
}

function buildEmblemTraitLookup(
  allItems: StaticEntity[] = []
): Map<string, CanonicalTraitEntry> {
  const lookup = new Map<string, CanonicalTraitEntry>();

  const registerEmblem = (key: string, trait: CanonicalTraitEntry | null) => {
    if (!trait) return;
    const clean = key.trim().toLowerCase();
    if (clean && !lookup.has(clean)) lookup.set(clean, trait);
    const norm = normalizeItemKey(key);
    if (norm && !lookup.has(norm)) lookup.set(norm, trait);
    const slug = normalizeLookupSlug(key);
    if (slug && !lookup.has(slug)) lookup.set(slug, trait);
  };

  // 1. Canonical SET19_EMBLEMS (16 emblems)
  for (const emb of SET19_EMBLEMS) {
    const resolvedTrait =
      resolveSet19Trait(emb.traitId) ??
      resolveSet19Trait(emb.traitVi) ??
      resolveSet19Trait(emb.traitEn);
    registerEmblem(emb.id, resolvedTrait);
    registerEmblem(emb.key, resolvedTrait);
    registerEmblem(emb.name, resolvedTrait);
    registerEmblem(emb.nameEn, resolvedTrait);
  }

  // 2. Live DB `allItems` (`mechanics.category === 'emblem'` & `associated_traits`)
  for (const item of allItems) {
    if (!item || item.entity_type !== 'item') continue;
    if (/^(?:da_18_|da_|tft18_)/i.test(item.id)) continue;
    if (item.mechanics?.category !== 'emblem') continue;

    const assocTraits = item.mechanics?.associated_traits;
    let resolvedTrait: CanonicalTraitEntry | null = null;
    if (Array.isArray(assocTraits)) {
      for (const rawT of assocTraits) {
        resolvedTrait = resolveSet19Trait(rawT);
        if (resolvedTrait) break;
      }
    }

    if (!resolvedTrait && item.name) {
      const strippedVi = item.name.replace(/^ấn\s+/i, '').replace(/\s*\(.*?\)\s*/g, '').trim();
      resolvedTrait = resolveSet19Trait(strippedVi);
    }

    if (resolvedTrait) {
      registerEmblem(item.id, resolvedTrait);
      registerEmblem(item.name, resolvedTrait);
      const nameEn = item.name_en || item.mechanics?.name_en;
      if (nameEn) registerEmblem(nameEn, resolvedTrait);
    }
  }

  return lookup;
}

function resolveItemEmblemTrait(
  rawItem: string,
  emblemLookup: Map<string, CanonicalTraitEntry>
): CanonicalTraitEntry | null {
  if (!rawItem || !rawItem.trim()) return null;
  const trimmed = rawItem.trim();
  const lower = trimmed.toLowerCase();
  const norm = normalizeItemKey(trimmed);
  const slug = normalizeLookupSlug(trimmed);

  const direct =
    emblemLookup.get(lower) ??
    emblemLookup.get(norm) ??
    emblemLookup.get(slug);
  if (direct) return direct;

  // Normalized `Ấn <Trait>` match
  if (/^ấn\s+/i.test(trimmed) || /^an\s+/i.test(foldUnicode(lower))) {
    const candidate = trimmed
      .replace(/^ấn\s+/i, '')
      .replace(/^an\s+/i, '')
      .replace(/\s*\(.*?\)\s*/g, '')
      .trim();
    const match = resolveSet19Trait(candidate);
    if (match) return match;
  }

  // Normalized `<Trait> Emblem` / `TFT19_Item_<Trait>EmblemItem`
  if (lower.includes('emblem')) {
    const stripped = lower
      .replace(/^tft\d*_item_/, '')
      .replace(/^tft_item_/, '')
      .replace(/emblemitem$/i, '')
      .replace(/emblem$/i, '')
      .trim();
    const match = resolveSet19Trait(stripped);
    if (match) return match;
  }

  return null;
}

function resolveTraitStyle(
  tiers: number[],
  activeTierIndex: number,
  countingMode: 'units' | 'stars'
): TraitStyle | null {
  if (activeTierIndex < 0) return null;
  if (tiers.length === 1) return 'gold';

  if (countingMode === 'stars' && tiers.length >= 6) {
    // K/DA 7-song ladder: [3, 5, 7, 10, 13, 15, 21]
    if (activeTierIndex === tiers.length - 1) return 'prismatic';
    if (activeTierIndex >= 4) return 'gold';
    if (activeTierIndex >= 2) return 'silver';
    return 'bronze';
  }

  const isMaxTier = activeTierIndex === tiers.length - 1;
  if (isMaxTier && tiers.length >= 3) return 'prismatic';
  if (activeTierIndex === 2 || (isMaxTier && tiers.length === 2)) return 'gold';
  if (activeTierIndex === 1) return 'silver';
  return 'bronze';
}

/**
 * Calculates Set 19 board trait synergies with:
 * - Unique champion deduplication (taking highest star level if duplicates exist)
 * - Emblem +1 detection (granting trait to non-native holders without double-counting native traits)
 * - K/DA Star-Level Sum rule `[3, 5, 7, 10, 13, 15, 21]` with active song labels
 * - All 47 Set 19 trait breakpoints & icons
 */
export function calculateSet19BoardTraits(
  units: ExtendedBuilderUnit[],
  traitIconMap?: Map<string, string>,
  allItems: StaticEntity[] = [],
  activeSetId: string = 'TFT19'
): {
  activeTraits: ExtendedTraitSynergy[];
  inactiveTraits: ExtendedTraitSynergy[];
} {
  if (!activeSetId.toUpperCase().includes('19')) {
    const legacy = calculateBoardTraits(units, traitIconMap, activeSetId);
    return {
      activeTraits: legacy.activeTraits,
      inactiveTraits: legacy.inactiveTraits,
    };
  }

  // 1. Deduplicate unique champions (keep highest star level, merge equipped items)
  interface UniqueBoardChamp {
    key: string;
    starLevel: number;
    nativeTraitNames: Set<string>;
    items: string[];
    canonicalTraits: Map<string, CanonicalTraitEntry | null>;
  }

  const uniqueMap = new Map<string, UniqueBoardChamp>();

  for (const unit of units) {
    if (!unit.champion_id && !unit.name) continue;
    const key = (unit.champion_id || unit.name).trim().toLowerCase();
    const unitStars = Math.min(Math.max(unit.star_level || 1, 1), 4);
    const existing = uniqueMap.get(key);

    if (existing) {
      existing.starLevel = Math.max(existing.starLevel, unitStars);
      for (const it of unit.items || []) {
        existing.items.push(it);
      }
      continue;
    }

    const nativeTraitNames = new Set<string>();
    const canonicalTraits = new Map<string, CanonicalTraitEntry | null>();

    for (const rawTrait of unit.traits || []) {
      const clean = rawTrait.trim();
      if (!clean) continue;
      const resolved = resolveSet19Trait(clean);
      const displayTraitName = resolved ? resolved.name : clean;
      nativeTraitNames.add(displayTraitName);
      canonicalTraits.set(displayTraitName, resolved);
    }

    uniqueMap.set(key, {
      key,
      starLevel: unitStars,
      nativeTraitNames,
      items: [...(unit.items || [])],
      canonicalTraits,
    });
  }

  // 2. Build emblem lookup and aggregate counts
  const emblemLookup = buildEmblemTraitLookup(allItems);
  const traitCounts = new Map<string, number>();
  const emblemBonusCounts = new Map<string, number>();
  const resolvedTraitMeta = new Map<string, CanonicalTraitEntry | null>();

  for (const champ of uniqueMap.values()) {
    // Count native traits
    for (const [traitName, meta] of champ.canonicalTraits.entries()) {
      resolvedTraitMeta.set(traitName, meta);
      const delta = meta?.countingMode === 'stars' ? champ.starLevel : 1;
      traitCounts.set(traitName, (traitCounts.get(traitName) || 0) + delta);
    }

    // Check equipped emblems (only grant if holder doesn't natively possess the trait)
    const grantedByEmblemOnChamp = new Set<string>();
    for (const rawItem of champ.items) {
      const emblemTrait = resolveItemEmblemTrait(rawItem, emblemLookup);
      if (!emblemTrait) continue;
      if (champ.nativeTraitNames.has(emblemTrait.name)) continue;
      if (grantedByEmblemOnChamp.has(emblemTrait.name)) continue;

      grantedByEmblemOnChamp.add(emblemTrait.name);
      resolvedTraitMeta.set(emblemTrait.name, emblemTrait);

      const delta = emblemTrait.countingMode === 'stars' ? champ.starLevel : 1;
      traitCounts.set(emblemTrait.name, (traitCounts.get(emblemTrait.name) || 0) + delta);
      emblemBonusCounts.set(
        emblemTrait.name,
        (emblemBonusCounts.get(emblemTrait.name) || 0) + 1
      );
    }
  }

  // 3. Evaluate breakpoints, styles & K/DA song labels
  const synergies: ExtendedTraitSynergy[] = [];

  for (const [traitName, count] of traitCounts.entries()) {
    const meta = resolvedTraitMeta.get(traitName) ?? resolveSet19Trait(traitName);
    const tiers = meta?.breakpoints || [2, 4, 6];
    const countingMode = meta?.countingMode ?? 'units';
    const maxTierCount = tiers[tiers.length - 1];

    let activeTierIndex = -1;
    for (let i = tiers.length - 1; i >= 0; i--) {
      if (count >= tiers[i]) {
        activeTierIndex = i;
        break;
      }
    }

    const isActive = activeTierIndex >= 0;
    const activeTierCount = isActive ? tiers[activeTierIndex] : 0;
    const nextTierCount =
      activeTierIndex < tiers.length - 1 ? tiers[activeTierIndex + 1] : null;

    const style = resolveTraitStyle(tiers, activeTierIndex, countingMode);

    const iconUrl =
      traitIconMap?.get(traitName.toLowerCase()) ||
      (meta?.nameEn ? traitIconMap?.get(meta.nameEn.toLowerCase()) : undefined) ||
      (meta?.id ? traitIconMap?.get(meta.id.toLowerCase()) : undefined) ||
      meta?.iconUrl;

    const activeSongLabel =
      meta?.id === 'TFT19_KDA' || countingMode === 'stars'
        ? getKdaSongLabel(count)
        : undefined;

    synergies.push({
      traitId: meta?.id,
      traitName,
      count,
      isActive,
      activeTierIndex,
      activeTierCount,
      nextTierCount,
      maxTierCount,
      tiers,
      style,
      iconUrl,
      countingMode,
      activeSongLabel,
      emblemBonusCount: emblemBonusCounts.get(traitName) || 0,
    });
  }

  // 4. Sort active traits: Prismatic > Gold > Silver > Bronze, then count descending
  const stylePriority: Record<TraitStyle, number> = {
    prismatic: 4,
    gold: 3,
    silver: 2,
    bronze: 1,
  };

  const activeTraits = synergies
    .filter((s) => s.isActive)
    .sort((a, b) => {
      const pA = a.style ? stylePriority[a.style] : 0;
      const pB = b.style ? stylePriority[b.style] : 0;
      if (pA !== pB) return pB - pA;
      return b.count - a.count;
    });

  const inactiveTraits = synergies
    .filter((s) => !s.isActive)
    .sort((a, b) => b.count - a.count);

  return { activeTraits, inactiveTraits };
}

// ── 4. Auto-Placement & MetaComp Board Hydration ───────────────────────────

const FRONTLINE_TRAIT_HINTS = new Set<string>([
  'vệ sĩ',
  'dũng sĩ',
  'chủ xướng',
  'đồ tể',
  'ngoại đạo',
  'độc tấu quái vật',
  'ban nhạc mỹ nam',
  'đồng quê',
  'synthwave',
  'cảm xúc',
  'bậc thầy tiết tấu',
  'trùm phát hành',
  'bodyguard',
  'juggernaut',
  'frontman',
  'slayer',
  'renegade',
]);

const BACKLINE_TRAIT_HINTS = new Set<string>([
  'pháp sư',
  'xạ thuật sư',
  'thần đồng',
  'tốc kích',
  'tạo hit',
  'biên đạo',
  'nhà sản xuất',
  'nhạc trưởng',
  'phong chúc',
  'hoạt náo viên',
  'arcanist',
  'trickshot',
  'prodigy',
  'swiftstriker',
  'hitmaker',
  'choreographer',
]);

function isFrontlineChampion(champ: StaticEntity): boolean {
  if (typeof champ.stats?.range === 'number' && champ.stats.range > 0) {
    return champ.stats.range <= 2;
  }
  const traitsLower = (champ.traits || []).map((t) => t.toLowerCase());
  const hasBackline = traitsLower.some((t) => BACKLINE_TRAIT_HINTS.has(t));
  const hasFrontline = traitsLower.some((t) => FRONTLINE_TRAIT_HINTS.has(t));
  if (hasFrontline && !hasBackline) return true;
  if (hasBackline && !hasFrontline) return false;
  return hasFrontline;
}

const FRONTLINE_SLOTS: Array<{ row: number; col: number }> = [
  { row: 0, col: 3 },
  { row: 0, col: 2 },
  { row: 0, col: 4 },
  { row: 0, col: 1 },
  { row: 0, col: 5 },
  { row: 0, col: 0 },
  { row: 0, col: 6 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 4 },
  { row: 1, col: 1 },
  { row: 1, col: 5 },
  { row: 1, col: 0 },
  { row: 1, col: 6 },
];

const BACKLINE_SLOTS: Array<{ row: number; col: number }> = [
  { row: 3, col: 6 },
  { row: 3, col: 0 },
  { row: 3, col: 5 },
  { row: 3, col: 1 },
  { row: 3, col: 4 },
  { row: 3, col: 2 },
  { row: 3, col: 3 },
  { row: 2, col: 6 },
  { row: 2, col: 0 },
  { row: 2, col: 5 },
  { row: 2, col: 1 },
  { row: 2, col: 4 },
  { row: 2, col: 2 },
  { row: 2, col: 3 },
];

export function buildChampionLookupMap(
  allChampions: StaticEntity[]
): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();
  for (const c of allChampions) {
    if (!c || !c.id) continue;
    map.set(c.id, c);
    map.set(c.id.toLowerCase(), c);
    if (c.name) {
      map.set(c.name.toLowerCase(), c);
      map.set(normalizeLookupSlug(c.name), c);
    }
    const nameEn = c.name_en || c.mechanics?.name_en;
    if (nameEn) {
      map.set(nameEn.toLowerCase(), c);
      map.set(normalizeLookupSlug(nameEn), c);
    }
    const stripped = c.id
      .toLowerCase()
      .replace(/^tft\d+_/, '')
      .replace(/^da_\d+_/, '')
      .replace(/^da_/, '')
      .replace(/_ad$|_ap$|_base$|small$/i, '');
    if (stripped && !map.has(stripped)) {
      map.set(stripped, c);
    }
  }
  return map;
}

export function extractChampionMetaFlags(entity?: StaticEntity | null): {
  slotsRequired: number;
  isLocked: boolean;
} {
  if (!entity) return { slotsRequired: 1, isLocked: false };
  const mech = entity.mechanics as { slotsRequired?: number } | undefined;
  const slotsRequired =
    mech?.slotsRequired === 2 || isTwoSlotUnit({ champion_id: entity.id, name: entity.name })
      ? 2
      : 1;
  return {
    slotsRequired,
    isLocked: isUnlockableChampion(entity.mechanics),
  };
}

/**
 * Places decoded Team Planner champions onto the 28-hex board using frontline/backline heuristics.
 */
export function autoPlaceDecodedChampions(
  records: TeamPlannerChampionRecord[],
  allChampions: StaticEntity[]
): ExtendedBuilderUnit[] {
  const champMap = buildChampionLookupMap(allChampions);
  const fallbackMap = new Map<string, typeof SET19_CHAMPIONS[number]>();
  for (const c of SET19_CHAMPIONS) {
    fallbackMap.set(c.id.toLowerCase(), c);
    fallbackMap.set(c.name.toLowerCase(), c);
    fallbackMap.set(c.nameEn.toLowerCase(), c);
  }

  const occupied = new Set<string>();
  const placed: ExtendedBuilderUnit[] = [];

  const claimSlot = (preferFrontline: boolean): { row: number; col: number } | null => {
    const primary = preferFrontline ? FRONTLINE_SLOTS : BACKLINE_SLOTS;
    const secondary = preferFrontline ? BACKLINE_SLOTS : FRONTLINE_SLOTS;
    for (const slot of [...primary, ...secondary]) {
      const key = `${slot.row}-${slot.col}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        return slot;
      }
    }
    return null;
  };

  for (const rec of records) {
    const stripped = rec.character_id
      .toLowerCase()
      .replace(/^da_18_|^da_|^tft18_|^tft19_|^tft_/, '')
      .replace(/_ad$|_ap$|_base$|small$/i, '');

    const entity =
      champMap.get(rec.character_id) ??
      champMap.get(rec.character_id.toLowerCase()) ??
      champMap.get(rec.display_name.toLowerCase()) ??
      champMap.get(normalizeLookupSlug(rec.display_name)) ??
      champMap.get(stripped);

    const gt =
      fallbackMap.get(rec.character_id.toLowerCase()) ??
      fallbackMap.get(rec.display_name.toLowerCase());

    const resolvedEntity: StaticEntity | null =
      entity ??
      (gt
        ? {
            id: gt.id,
            set_id: 'TFT19',
            entity_type: 'champion',
            name: gt.name,
            name_en: gt.nameEn,
            icon_url: gt.icon,
            cost: gt.cost,
            traits: gt.traits,
            stats: {},
            mechanics: gt.isLocked
              ? {
                  type: 'unlockable',
                  isLocked: true,
                  unlockCategory: gt.unlockCategory,
                  unlockCondition_vi: gt.unlockCondition_vi,
                  unlockCondition_en: gt.unlockCondition_en,
                  slotsRequired: gt.slotsRequired,
                }
              : { type: 'standard' },
          }
        : null);

    if (!resolvedEntity) continue;

    const slot = claimSlot(isFrontlineChampion(resolvedEntity));
    if (!slot) break;

    const flags = extractChampionMetaFlags(resolvedEntity);
    placed.push({
      champion_id: resolvedEntity.id,
      name: resolvedEntity.name,
      row: slot.row,
      col: slot.col,
      cost: resolvedEntity.cost,
      star_level: 2,
      items: [],
      icon_url: resolvedEntity.icon_url,
      traits: resolvedEntity.traits || [],
      slotsRequired: flags.slotsRequired,
      isLocked: flags.isLocked,
    });
  }

  return placed;
}

/**
 * Hydrates a MetaComp (`?comp=...`) into placed 28-hex `ExtendedBuilderUnit[]`.
 */
export function buildUnitsFromMetaComp(
  comp: MetaComp,
  allChampions: StaticEntity[]
): ExtendedBuilderUnit[] {
  const champMap = buildChampionLookupMap(allChampions);
  const coreByKey = new Map<string, MetaComp['core_units'][number]>();
  for (const cu of comp.core_units || []) {
    coreByKey.set(cu.champion_id.toLowerCase(), cu);
    if (cu.name) coreByKey.set(cu.name.toLowerCase(), cu);
  }

  const occupied = new Set<string>();
  const units: ExtendedBuilderUnit[] = [];

  for (const pos of comp.board_positioning || []) {
    const row = Math.min(Math.max(pos.row, 0), 3);
    const col = Math.min(Math.max(pos.col, 0), 6);
    const coordKey = `${row}-${col}`;
    if (occupied.has(coordKey)) continue;
    occupied.add(coordKey);

    const entity =
      champMap.get(pos.champion_id) ??
      champMap.get(pos.champion_id.toLowerCase());
    const coreMatch =
      coreByKey.get(pos.champion_id.toLowerCase()) ??
      (entity?.name ? coreByKey.get(entity.name.toLowerCase()) : undefined);

    const flags = extractChampionMetaFlags(entity);
    const rawItems =
      pos.items && pos.items.length > 0
        ? pos.items
        : coreMatch?.bis_items || [];

    units.push({
      champion_id: entity?.id || pos.champion_id,
      name:
        entity?.name ||
        coreMatch?.name ||
        pos.champion_id.replace(/^TFT\d+_/, '').replace(/^DA_\d+_/, ''),
      row,
      col,
      cost: entity?.cost || pos.cost || coreMatch?.cost || 1,
      star_level: coreMatch?.star_level || 2,
      items: rawItems.slice(0, 3),
      icon_url: entity?.icon_url || pos.icon_url || coreMatch?.icon_url || '',
      traits: entity?.traits || [],
      slotsRequired: pos.slots_required ?? coreMatch?.slots_required ?? flags.slotsRequired,
      isLocked: pos.is_locked ?? coreMatch?.is_locked ?? flags.isLocked,
    });
  }

  if (units.length > 0) return units;

  // Fallback if board_positioning was empty: place core_units cleanly
  for (const cu of comp.core_units || []) {
    const entity =
      champMap.get(cu.champion_id) ??
      champMap.get(cu.champion_id.toLowerCase()) ??
      champMap.get(cu.name.toLowerCase());

    const preferFront = entity
      ? isFrontlineChampion(entity)
      : Boolean(cu.is_main_tank);
    const candidates = preferFront
      ? [...FRONTLINE_SLOTS, ...BACKLINE_SLOTS]
      : [...BACKLINE_SLOTS, ...FRONTLINE_SLOTS];

    const free = candidates.find((s) => !occupied.has(`${s.row}-${s.col}`));
    if (!free) break;
    occupied.add(`${free.row}-${free.col}`);

    const flags = extractChampionMetaFlags(entity);
    units.push({
      champion_id: entity?.id || cu.champion_id,
      name: entity?.name || cu.name,
      row: free.row,
      col: free.col,
      cost: entity?.cost || cu.cost || 1,
      star_level: cu.star_level || 2,
      items: (cu.bis_items || []).slice(0, 3),
      icon_url: entity?.icon_url || cu.icon_url || '',
      traits: entity?.traits || [],
      slotsRequired: cu.slots_required ?? flags.slotsRequired,
      isLocked: cu.is_locked ?? flags.isLocked,
    });
  }

  return units;
}
