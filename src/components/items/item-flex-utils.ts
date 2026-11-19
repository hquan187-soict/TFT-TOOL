import type { CSSProperties } from 'react';
import { StaticEntity, TelemetryTier } from '@/types/tft';
import {
  SET19_CHAMPIONS,
  SET19_REWORKED_ITEMS,
  Set19ReworkedItemDef,
} from '@/lib/adapters/set19-ground-truth';
import { ITEM_ALIASES, normalizeItemKey } from '@/lib/adapters/item-resolver';
import { resolveItem } from '@/lib/items';

export type TelemetryTierRank = TelemetryTier;

export interface ItemTelemetryEntry {
  tier: TelemetryTierRank;
  delta: number;
  avgPlacement: number;
  isLive: boolean;
}

export const MAX_BENCH_SLOTS = 8;

export const TIER_ORDER: Record<TelemetryTierRank, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
};

const TIER_CSS_VARS: Record<TelemetryTierRank, { color: string; bg: string }> = {
  S: { color: 'var(--tier-s)', bg: 'var(--tier-s-bg)' },
  A: { color: 'var(--tier-a)', bg: 'var(--tier-a-bg)' },
  B: { color: 'var(--tier-b)', bg: 'var(--tier-b-bg)' },
  C: { color: 'var(--tier-c)', bg: 'var(--tier-c-bg)' },
  D: { color: 'var(--tier-d)', bg: 'var(--tier-d-bg)' },
};

/**
 * Returns Cream Stone & Smoked Basalt pastel tier inline styles.
 */
export function getTierBadgeStyle(tier: TelemetryTierRank): CSSProperties {
  const vars = TIER_CSS_VARS[tier] ?? TIER_CSS_VARS.B;
  return {
    color: vars.color,
    backgroundColor: vars.bg,
    borderColor: `color-mix(in srgb, ${vars.color} 35%, transparent)`,
  };
}

/**
 * Formats signed placement delta (e.g. `-0.42`, `+0.15`, `0.00`).
 */
export function formatSignedDelta(delta: number): string {
  if (!Number.isFinite(delta)) return '0.00';
  const rounded = Math.round(delta * 100) / 100;
  if (Math.abs(rounded) < 0.005) return '0.00';
  return rounded > 0 ? `+${rounded.toFixed(2)}` : rounded.toFixed(2);
}

/**
 * Returns CSS color style for signed placement delta (negative is stronger).
 */
export function getDeltaTextStyle(delta: number): CSSProperties {
  if (delta <= -0.15) return { color: 'var(--accent-primary)' };
  if (delta < 0) return { color: 'var(--tier-c)' };
  if (delta >= 0.2) return { color: 'var(--tier-s)' };
  return { color: 'var(--text-muted)' };
}

const REWORKED_LOOKUP: Map<string, Set19ReworkedItemDef> = (() => {
  const map = new Map<string, Set19ReworkedItemDef>();
  for (const [id, def] of Object.entries(SET19_REWORKED_ITEMS)) {
    map.set(id, def);
    map.set(id.toLowerCase(), def);
    map.set(normalizeItemKey(id), def);
    map.set(normalizeItemKey(def.key), def);
    map.set(def.nameVi.toLowerCase(), def);
    map.set(def.nameEn.toLowerCase(), def);
  }
  return map;
})();

/**
 * Checks whether an item is one of the 3 Set 19 reworked core items
 * (`Crownguard`, `Rabadon's Deathcap`, `Blue Buff`).
 */
export function getReworkedItemDef(
  idOrName: string
): Set19ReworkedItemDef | null {
  if (!idOrName) return null;
  const trimmed = idOrName.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const norm = normalizeItemKey(trimmed);
  return (
    REWORKED_LOOKUP.get(trimmed) ??
    REWORKED_LOOKUP.get(lower) ??
    REWORKED_LOOKUP.get(norm) ??
    null
  );
}

/**
 * Resolves telemetry stats for an item ID, slug, icon URL, or localized name.
 */
export function lookupItemTelemetry(
  map: Record<string, ItemTelemetryEntry> | undefined,
  rawIdOrName: string
): ItemTelemetryEntry | null {
  if (!map || !rawIdOrName) return null;
  const trimmed = rawIdOrName.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();

  const direct = map[trimmed] ?? map[lower];
  if (direct) return direct;

  const norm = normalizeItemKey(trimmed);
  const aliased = ITEM_ALIASES[norm] || norm;
  const bySlug = map[norm] ?? map[aliased];
  if (bySlug) return bySlug;

  const resolved = resolveItem(trimmed);
  if (resolved && resolved.id !== 'unknown') {
    const resLower = resolved.id.toLowerCase();
    const resNorm = normalizeItemKey(resolved.id);
    const resAliased = ITEM_ALIASES[resNorm] || resNorm;
    return (
      map[resolved.id] ??
      map[resLower] ??
      map[resNorm] ??
      map[resAliased] ??
      null
    );
  }

  return null;
}

/**
 * Strips Vietnamese diacritics for instant VI/EN filtering.
 */
export function foldDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/**
 * Converts all 94 Set 19 ground-truth champions into `StaticEntity` contracts,
 * preserving unlockable metadata and Baron Nashor's 2-slot footprint.
 */
export function buildSet19FallbackChampions(
  activeSetId: string = 'TFT19'
): StaticEntity[] {
  return SET19_CHAMPIONS.map((c) => ({
    id: c.id,
    set_id: activeSetId,
    entity_type: 'champion',
    name: c.name,
    name_en: c.nameEn,
    icon_url: c.icon,
    cost: c.cost,
    traits: c.traits,
    stats: c.range !== undefined ? { range: c.range } : {},
    mechanics: c.isLocked
      ? {
          type: 'unlockable',
          name_en: c.nameEn,
          traits_en: c.traitsEn,
          isLocked: true,
          unlockCategory: c.unlockCategory || 'flexible',
          unlockCondition_vi: c.unlockCondition_vi,
          unlockCondition_en: c.unlockCondition_en,
          slotsRequired: c.slotsRequired,
        }
      : {
          type: 'standard',
          name_en: c.nameEn,
          traits_en: c.traitsEn,
          slotsRequired: c.slotsRequired,
        },
  }));
}
