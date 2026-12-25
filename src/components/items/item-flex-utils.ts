import { ACTIVE_SET_ID } from '@/lib/config/set';
import { findSetEquipment } from '@/lib/data/catalog/equipment';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import type { CSSProperties } from 'react';
import { CompUnit, StaticEntity, TelemetryTier } from '@/types/tft';
import {
  SET19_CHAMPIONS,
  SET19_REWORKED_ITEMS,
  Set19ReworkedItemDef,
} from '@/lib/adapters/set19-ground-truth';
import {
  ITEM_ALIASES,
  ITEM_NAMES_VI,
  normalizeItemKey,
} from '@/lib/adapters/item-resolver';
import { ITEM_EN_FALLBACK_BY_KEY, resolveItem } from '@/lib/items';

export type TelemetryTierRank = TelemetryTier;

export interface ItemTelemetryEntry {
  tier: TelemetryTierRank;
  delta: number | null;
  avgPlacement: number | null;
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
    color: 'var(--on-action)',
    backgroundColor: vars.color,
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
  if (delta <= -0.15) return { color: 'var(--delta-good)' };
  if (delta < 0) return { color: 'var(--green-text)' };
  if (delta >= 0.2) return { color: 'var(--delta-bad)' };
  return { color: 'var(--text-muted)' };
}

const REVERSE_LOCALIZED_ITEM_KEY: Map<string, string> = (() => {
  const map = new Map<string, string>();
  const register = (label: string, key: string) => {
    const canon = ITEM_ALIASES[key] || key;
    const lower = label.trim().toLowerCase();
    const folded = foldDiacritics(lower).replace(/[^a-z0-9]/g, '');
    if (lower && !map.has(lower)) map.set(lower, canon);
    if (folded && !map.has(folded)) map.set(folded, canon);
  };
  for (const [k, viName] of Object.entries(ITEM_NAMES_VI)) {
    register(viName, k);
  }
  for (const [k, enDef] of Object.entries(ITEM_EN_FALLBACK_BY_KEY)) {
    register(enDef.nameEn, k);
  }
  return map;
})();

/**
 * Resolves any raw item identifier (CDragon URL, `TFT_Item_*` ID, VI/EN name, or alias)
 * to a single canonical lowercase slug for reliable equality checks across DB & static data.
 */
export function canonicalItemKey(rawIdOrName: string): string {
  if (!rawIdOrName || typeof rawIdOrName !== 'string') return '';
  const trimmed = rawIdOrName.trim();
  if (!trimmed) return '';
  const catalogItem = findSetEquipment(ACTIVE_SET_ID, trimmed);
  if (catalogItem) return normalizeItemKey(catalogItem.id);

  const isTechnicalIdOrUrl =
    trimmed.includes('/') ||
    /^tft\d*_/i.test(trimmed) ||
    /^da_/i.test(trimmed);

  if (!isTechnicalIdOrUrl) {
    const lower = trimmed.toLowerCase();
    const foldedCompact = foldDiacritics(lower).replace(/[^a-z0-9]/g, '');
    const byLocalized =
      REVERSE_LOCALIZED_ITEM_KEY.get(lower) ??
      REVERSE_LOCALIZED_ITEM_KEY.get(foldedCompact);
    if (byLocalized) return byLocalized;
  }

  const resolved = resolveItem(trimmed);
  const target = resolved && resolved.id !== 'unknown' ? resolved.id : trimmed;
  if (!target.includes('/') && !/^tft\d*_/i.test(target) && !/^da_/i.test(target)) {
    const resolvedLocalized =
      REVERSE_LOCALIZED_ITEM_KEY.get(target.toLowerCase()) ??
      REVERSE_LOCALIZED_ITEM_KEY.get(
        foldDiacritics(target).replace(/[^a-z0-9]/g, '')
      );
    if (resolvedLocalized) return resolvedLocalized;
  }

  const norm = normalizeItemKey(target);
  if (norm) {
    return ITEM_ALIASES[norm] || norm;
  }
  const fallbackNorm = normalizeItemKey(trimmed);
  return ITEM_ALIASES[fallbackNorm] || fallbackNorm;
}

export type CompUnitRole =
  | 'ad_carry'
  | 'ap_carry'
  | 'melee_fighter'
  | 'tank_support';

const SET19_CHAMP_BY_ID = new Map(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c])
);
const SET19_CHAMP_BY_NAME = new Map(
  SET19_CHAMPIONS.map((c) => [c.name.toLowerCase(), c])
);

const AD_ROLE_TRAITS = new Set([
  'Swiftstriker',
  'Trickshot',
  'Hitmaker',
  '8-Bit',
  'Goth',
  'Tốc Kích',
  'Xạ Thuật Sư',
  'Tạo Hit',
]);

const AP_ROLE_TRAITS = new Set([
  'Arcanist',
  'Prodigy',
  'Encore',
  'Choreographer',
  'Producer',
  'Windblessed',
  'Composer',
  'Pháp Sư',
  'Thần Đồng',
  'Tái Diễn',
  'Biên Đạo',
]);

const FIGHTER_ROLE_TRAITS = new Set([
  'Slayer',
  'Renegade',
  'Melodic Heart',
  'Đồ Tể',
  'Ngoại Đạo',
  'Trái Tim Giai Điệu',
]);

const TANK_ROLE_TRAITS = new Set([
  'Bodyguard',
  'Juggernaut',
  'Frontman',
  'Country',
  'Record Mogul',
  'Beat Master',
  'Vệ Sĩ',
  'Dũng Sĩ',
  'Chủ Xướng',
]);

const TANK_SIGNAL_KEYS = new Set([
  'warmogsarmor',
  'dragonsclaw',
  'bramblevest',
  'gargoylestoneplate',
  'nightharvester',
  'frozenheart',
  'redemption',
  'redbuff',
  'spectralgauntlet',
  'crownguard',
]);

const FIGHTER_SIGNAL_KEYS = new Set([
  'bloodthirster',
  'titansresolve',
  'steraksgage',
  'guardianangel',
  'unstableconcoction',
]);

const AD_SIGNAL_KEYS = new Set([
  'infinityedge',
  'lastwhisper',
  'guinsoosrageblade',
  'deathblade',
  'runaanshurricane',
  'madredsbloodrazor',
]);

const AP_SIGNAL_KEYS = new Set([
  'bluebuff',
  'jeweledgauntlet',
  'rabadonsdeathcap',
  'archangelsstaff',
  'spearofshojin',
  'morellonomicon',
  'leviathan',
  'statikkshiv',
]);

/**
 * Infers a comp unit's combat itemization role from its explicit flags, BiS items,
 * and Set 19 ground-truth traits/range.
 */
export function inferCompUnitRole(unit: CompUnit): CompUnitRole {
  const champ =
    SET19_CHAMP_BY_ID.get(unit.champion_id.toLowerCase()) ??
    SET19_CHAMP_BY_NAME.get(unit.name.toLowerCase());
  const range = champ?.range ?? 1;
  const bisKeys = (unit.bis_items ?? []).map(canonicalItemKey).filter(Boolean);

  if (unit.is_main_tank && !unit.is_carry) {
    return 'tank_support';
  }

  const tankHits = bisKeys.filter((k) => TANK_SIGNAL_KEYS.has(k)).length;
  const fighterHits = bisKeys.filter((k) => FIGHTER_SIGNAL_KEYS.has(k)).length;
  const adHits = bisKeys.filter((k) => AD_SIGNAL_KEYS.has(k)).length;
  const apHits = bisKeys.filter((k) => AP_SIGNAL_KEYS.has(k)).length;

  if (tankHits >= 2 && range <= 2) return 'tank_support';
  if (fighterHits >= 2 && range <= 2) return 'melee_fighter';
  if (apHits > adHits && apHits >= 1) return 'ap_carry';
  if (adHits > apHits && adHits >= 1) {
    return range <= 1 ? 'melee_fighter' : 'ad_carry';
  }
  if (fighterHits >= 1 && range <= 2) return 'melee_fighter';
  if (tankHits >= 1 && range <= 2) return 'tank_support';

  const allTraits = [...(champ?.traitsEn ?? []), ...(champ?.traits ?? [])];
  if (range >= 3) {
    if (allTraits.some((t) => AD_ROLE_TRAITS.has(t))) return 'ad_carry';
    if (allTraits.some((t) => AP_ROLE_TRAITS.has(t))) return 'ap_carry';
    return 'ap_carry';
  }
  if (allTraits.some((t) => FIGHTER_ROLE_TRAITS.has(t))) return 'melee_fighter';
  if (allTraits.some((t) => TANK_ROLE_TRAITS.has(t))) return 'tank_support';
  return unit.is_carry ? 'melee_fighter' : 'tank_support';
}

/**
 * Canonical post-alias flex slam item pools by combat role.
 * Covers all 36 standard completed items + universal utility items.
 */
export const ROLE_FLEX_ITEM_SLUGS: Record<CompUnitRole, ReadonlySet<string>> = {
  ap_carry: new Set([
    'spearofshojin',
    'bluebuff',
    'jeweledgauntlet',
    'rabadonsdeathcap',
    'archangelsstaff',
    'leviathan', // Nashor's Tooth
    'morellonomicon',
    'statikkshiv', // Void Staff
    'hextechgunblade',
    'powergauntlet', // Striker's Flail
    'adaptivehelm',
    'unstableconcoction', // Hand of Justice
    'madredsbloodrazor', // Giant Slayer
    'rapidfirecannon', // Red Buff
  ]),
  ad_carry: new Set([
    'infinityedge',
    'lastwhisper',
    'guinsoosrageblade',
    'madredsbloodrazor', // Giant Slayer
    'deathblade',
    'runaanshurricane', // Kraken's Fury
    'rapidfirecannon', // Red Buff
    'spearofshojin',
    'powergauntlet', // Striker's Flail
    'hextechgunblade',
    'guardianangel', // Edge of Night
    'quicksilver',
    'unstableconcoction', // Hand of Justice
    'bloodthirster',
  ]),
  melee_fighter: new Set([
    'bloodthirster',
    'titansresolve',
    'steraksgage',
    'unstableconcoction', // Hand of Justice
    'guardianangel', // Edge of Night
    'quicksilver',
    'infinityedge',
    'crownguard',
    'powergauntlet', // Striker's Flail
    'jeweledgauntlet',
    'nightharvester', // Steadfast Heart
  ]),
  tank_support: new Set([
    'warmogsarmor',
    'dragonsclaw',
    'bramblevest',
    'gargoylestoneplate',
    'nightharvester', // Steadfast Heart
    'frozenheart', // Protector's Vow
    'crownguard',
    'redemption', // Spirit Visage
    'redbuff', // Sunfire Cape
    'spectralgauntlet', // Evenshroud
    'ionicspark',
    'adaptivehelm',
    'morellonomicon',
  ]),
};

export const UNIVERSAL_FLEX_ITEM_SLUGS: ReadonlySet<string> = new Set([
  'thiefsgloves',
  'forceofnature',
  'tacticianscrown',
  'tacticianscape',
  'tacticiansring',
  'tacticiansshield',
  'tacticiansscepter',
]);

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
    icon_url: getSet19UnitArt(c.id) ?? c.icon,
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
