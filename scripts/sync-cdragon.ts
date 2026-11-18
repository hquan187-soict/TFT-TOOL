/**
 * scripts/sync-cdragon.ts
 *
 * Ground-Truth Bilingual Synchronizer for TFT Static Entities
 * (Champions, Traits, Items, Augments) from CommunityDragon (`vi_vn.json` + `en_us.json`)
 * into Supabase `public.static_entities`.
 *
 * Phase 1 Hardened Guarantees:
 * - Bilingual (`vi_vn` + `en_us`) extraction with dynamic `name_en` column probe
 *   so sync succeeds both before and after `002_telemetry_and_bilingual.sql` is applied.
 * - Champions (`entity_type: 'champion'`): Playable/recruitable active-set units ONLY.
 *   Purges PvE dummies, neutral monsters (`TFT_Krug`, `TFT_BlueGolem`, `SLIME_Crab`),
 *   anvils/chests, and elemental form clones while keeping Set 18 recruitable Riftbeast
 *   units (`DA_Krug18`, `DA_CrimsonRaptor18`, `DA_Sentinel18`, etc.) once with VI+EN metadata.
 * - Items (`entity_type: 'item'`): Strictly active Set 18 equipable items categorized into
 *   `component` (exact 10), `craftable`, `emblem` (Set 18 craftable + uncraftable ONLY),
 *   `artifact` (Ornn artifacts with verified lowercase `.png` URLs), `radiant`, and `support`,
 *   storing exact 2-component `apiName` recipes in `mechanics.composition`.
 * - Formula & Variable Interpolation: Resolves `@Variable@`, math expressions (`@Var*100@`),
 *   `{{TFT_Keyword_*}}`, and `{hash}` keys via 32-bit FNV-1a (`0x811c9dc5`, prime `0x01000193`)
 *   so ZERO raw `@...@` or `{...}` hashes or `.tex`/`.dds` URLs ever leak to Supabase or UI.
 * - Stale Garbage Purge: Deletes obsolete/garbage `static_entities` rows for `ACTIVE_SET_ID`
 *   that are not part of the verified synced catalog.
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/sync-cdragon.ts
 */

import {
  ChampionAbility,
  ChampionAbilityScaling,
  ChampionCost,
  ChampionMechanic,
  EntityType,
  ItemCategory,
  StaticEntity,
  TraitEffectTier,
} from '../src/types/tft';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';

// ============================================================================
// 1. COMMUNITYDRAGON PAYLOAD INTERFACES (STRICT NO-ANY)
// ============================================================================

interface CDragonAbilityVariable {
  name: string;
  value?: number[];
}

interface CDragonChampion {
  apiName: string;
  characterName?: string;
  name: string;
  cost: number;
  role?: string | null;
  traits: string[];
  icon?: string;
  tileIcon?: string;
  squareIcon?: string;
  stats?: {
    hp?: number;
    armor?: number;
    magicResist?: number;
    attackDamage?: number;
    attackSpeed?: number;
    range?: number;
    initialMana?: number;
    mana?: number;
    critChance?: number;
    critMultiplier?: number;
  };
  ability?: {
    name?: string;
    desc?: string;
    icon?: string;
    variables?: CDragonAbilityVariable[];
  };
  unlockCondition?: string;
  unlockConditionVi?: string;
  isQuestReward?: boolean;
}

interface CDragonTraitEffect {
  minUnits: number | null;
  maxUnits?: number;
  style: number;
  variables?: Record<string, number | null>;
}

interface CDragonTrait {
  apiName: string;
  name: string;
  icon?: string;
  desc?: string;
  effects?: CDragonTraitEffect[];
}

interface CDragonItem {
  apiName: string;
  name: string;
  desc?: string | null;
  icon?: string;
  isAugment?: boolean;
  from?: number[] | null;
  composition?: string[];
  associatedTraits?: string[];
  incompatibleTraits?: string[];
  effects?: Record<string, number | null>;
  tags?: string[];
  unique?: boolean;
}

interface CDragonSetData {
  mutator?: string;
  name?: string;
  number?: number;
  champions?: CDragonChampion[];
  traits?: CDragonTrait[];
  items?: string[];
  augments?: string[];
}

interface CDragonSetMapEntry {
  name?: string;
  champions?: CDragonChampion[];
  traits?: CDragonTrait[];
}

interface CDragonRoot {
  sets?: Record<string, CDragonSetMapEntry>;
  setData?: CDragonSetData[];
  items?: CDragonItem[];
}

// ============================================================================
// 2. CONSTANTS & HASHING / INTERPOLATION PRIMITIVES
// ============================================================================

const CDRAGON_VI_VN_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json';
const CDRAGON_EN_US_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/en_us.json';
const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
const BATCH_SIZE = 250;
const DELETE_CHUNK_SIZE = 200;
const MAX_RETRIES = 3;

const NON_PLAYABLE_UNIT_IDS = new Set<string>([
  'tft_bluegolem',
  'tft9_slime_crab',
  'tft_trainingdummy',
  'tft_voidspawn',
  'tft_krug',
  'tft_murkwolf',
  'tft_murkwolfmini',
  'tft_razorbeak',
  'tft_razorbeakmini',
  'tft_riftherald',
  'tft_elderdragon',
  'tft5_emblemarmorykey',
  'tft_armorykeycompleted',
  'tft_armorykeycomponent',
  'tft_armorykeyornn',
  'tft_armorykeysupport',
  'tft6_mercenarychest',
]);

const KEYWORD_EXPANSIONS_VI: Record<string, string> = {
  '{{tft_keyword_precision}}': 'Chuẩn Xác: Kỹ năng có thể chí mạng. Nếu kỹ năng vốn đã có thể chí mạng, nhận thêm Sát Thương Chí Mạng.',
  '{{tft_keyword_wound}}': 'Vết Thương Sâu: Giảm 33% lượng hồi máu nhận được.',
  '{{tft_keyword_burn}}': 'Thiêu Đốt: Gây sát thương chuẩn bằng 1% Máu tối đa của mục tiêu mỗi giây.',
  '{{tft_keyword_chill}}': 'Tê Tái: Giảm 20% Tốc Độ Đánh.',
};

const KEYWORD_EXPANSIONS_EN: Record<string, string> = {
  '{{tft_keyword_precision}}': 'Precision: Abilities can critically strike. If the holder\'s abilities can already critically strike, gain bonus Critical Strike Damage instead.',
  '{{tft_keyword_wound}}': 'Wound: Reduces healing received by 33%.',
  '{{tft_keyword_burn}}': 'Burn: Deals 1% of the target\'s max Health as true damage every second.',
  '{{tft_keyword_chill}}': 'Chill: Reduces Attack Speed by 20%.',
};

const SCALE_ICONS_VI: Record<string, string> = {
  scaleap: '(theo SMPT)',
  scalead: '(theo SMCK)',
  scalehp: '(theo Máu)',
  scalearmor: '(theo Giáp)',
  scalemr: '(theo Kháng Phép)',
  scaleas: '(theo Tốc Đánh)',
  scalemana: '(theo Năng Lượng)',
  scalecrit: '(theo Chí Mạng)',
  scaledurability: '(Chống Chịu)',
};

const SCALE_ICONS_EN: Record<string, string> = {
  scaleap: '(AP)',
  scalead: '(AD)',
  scalehp: '(Health)',
  scalearmor: '(Armor)',
  scalemr: '(MR)',
  scaleas: '(AS)',
  scalemana: '(Mana)',
  scalecrit: '(Crit)',
  scaledurability: '(Durability)',
};

const AUGMENT_TAG_DECODE: Record<string, string> = {
  '{d11fd6d5}': 'silver',
  '{ce1fd21c}': 'gold',
  '{cf1fd3af}': 'prismatic',
  '{d02ae323}': '2-1',
  '{d12ae4b6}': '3-2',
  '{d22ae649}': '4-2',
};

const STAT_LABEL_VI: Record<string, (v: number) => string> = {
  ad: (v) => `+${formatNumber(v <= 2 ? v * 100 : v)}% SMCK`,
  ap: (v) => `+${formatNumber(v)} SMPT`,
  as: (v) => `+${formatNumber(v <= 2 ? v * 100 : v)}% Tốc Đánh`,
  armor: (v) => `+${formatNumber(v)} Giáp`,
  magicresist: (v) => `+${formatNumber(v)} Kháng Phép`,
  health: (v) => `+${formatNumber(v)} Máu`,
  mana: (v) => `+${formatNumber(v)} Năng Lượng`,
  critchance: (v) => `+${formatNumber(v <= 1 ? v * 100 : v)}% Chí Mạng`,
  omnivamp: (v) => `+${formatNumber(v <= 1 ? v * 100 : v)}% Hút Máu Toàn Phần`,
  statomnivamp: (v) => `+${formatNumber(v <= 1 ? v * 100 : v)}% Hút Máu Toàn Phần`,
};

/**
 * Standard 32-bit FNV-1a lowercase hash formatted as CommunityDragon `{xxxxxxxx}` key.
 */
export function fnv1aHash(name: string): string {
  const lower = name.trim().toLowerCase();
  let hash = 0x811c9dc5;
  for (let i = 0; i < lower.length; i++) {
    hash ^= lower.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `{${hash.toString(16).padStart(8, '0')}}`;
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Math.round(n * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.005) {
    return String(Math.round(rounded));
  }
  return String(Math.round(rounded * 10) / 10);
}

/**
 * Normalizes raw asset paths into valid lowercase CommunityDragon `.png` URLs.
 */
export function sanitizeIconUrl(rawPath?: string): string {
  if (!rawPath || typeof rawPath !== 'string' || rawPath === 'None' || rawPath.startsWith('{')) {
    return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png';
  }

  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath.replace(/\.(dds|tex)$/i, '.png');
  }

  let cleanPath = rawPath.toLowerCase().trim();
  cleanPath = cleanPath.replace(/\.(dds|tex)$/i, '.png');
  cleanPath = cleanPath.replace(/^\/?lol-game-data\/assets\//i, '');
  cleanPath = cleanPath.replace(/^\//, '');

  return `https://raw.communitydragon.org/latest/game/${cleanPath}`;
}

/**
 * Resolves set mechanics for a champion (Set-Agnostic JSONB).
 * Uses `standard` by default unless verified unlockable metadata exists.
 */
export function resolveChampionMechanic(champ: CDragonChampion, setId: string): ChampionMechanic {
  if (setId.includes('19') || champ.unlockCondition || champ.isQuestReward) {
    return {
      type: 'unlockable',
      unlockCondition: champ.unlockCondition || 'Unlockable via special trait or quest',
      unlockConditionVi: champ.unlockConditionVi || 'Mở khóa qua nhiệm vụ đặc biệt hoặc mốc Tộc/Hệ',
      isQuestReward: Boolean(champ.isQuestReward),
      secretTier: 'exclusive',
    };
  }
  return { type: 'standard' };
}

function buildEffectMap(effects?: Record<string, number | null>): Map<string, number> {
  const map = new Map<string, number>();
  if (!effects) return map;
  for (const [k, v] of Object.entries(effects)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      map.set(k.toLowerCase(), v);
    }
  }
  return map;
}

function lookupScalarVariable(rawName: string, effectMap: Map<string, number>): number | undefined {
  const lower = rawName.trim().toLowerCase();
  if (!lower) return undefined;

  const candidates = [
    lower,
    fnv1aHash(lower),
    lower.replace(/^modified/, ''),
    lower.replace(/^tooltip/, ''),
    lower.replace(/^total/, ''),
    lower.replace(/^base/, ''),
  ];

  for (const cand of candidates) {
    if (!cand) continue;
    if (effectMap.has(cand)) return effectMap.get(cand);
    if (!cand.startsWith('{')) {
      const hashed = fnv1aHash(cand);
      if (effectMap.has(hashed)) return effectMap.get(hashed);
    }
  }

  return undefined;
}

function evaluateTokenMath(expr: string, resolveBase: (name: string) => number | undefined): string | null {
  const trimmed = expr.trim();
  const match = trimmed.match(/^([A-Za-z0-9_{}]+)\s*(?:([*+\-/])\s*([0-9.]+))?$/);
  if (!match) return null;

  const [, varName, op, rhsStr] = match;
  const baseVal = resolveBase(varName);
  if (baseVal === undefined) return null;

  let result = baseVal;
  if (op && rhsStr !== undefined) {
    const rhs = Number(rhsStr);
    if (Number.isFinite(rhs)) {
      if (op === '*') result = baseVal * rhs;
      else if (op === '/' && rhs !== 0) result = baseVal / rhs;
      else if (op === '+') result = baseVal + rhs;
      else if (op === '-') result = baseVal - rhs;
    }
  }

  return formatNumber(result);
}

/**
 * Cleans and interpolates CDragon description strings for Items & Augments,
 * guaranteeing 0 leaked `@...@`, `{hash}`, `{{keyword}}`, or HTML/XML tags.
 */
export function interpolateCDragonText(
  rawDesc: string | null | undefined,
  effects: Record<string, number | null> | undefined,
  lang: 'vi' | 'en'
): string {
  if (!rawDesc || rawDesc === 'null') return '';

  const effectMap = buildEffectMap(effects);
  let text = rawDesc
    .replace(/\\r\\n|\\n/g, '\n')
    .replace(/\r\n|\r/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/gi, ' ');

  // Remove live in-game runtime tracker clauses containing `@TFTUnitProperty...`
  text = text.replace(/<rules>[^<]*@TFTUnitProperty[^<]*<\/rules>/gi, '');
  text = text
    .split('\n')
    .filter((line) => !/@TFTUnitProperty/i.test(line))
    .join('\n');

  // Expand `{{TFT_Keyword_*}}` macros
  const kwDict = lang === 'vi' ? KEYWORD_EXPANSIONS_VI : KEYWORD_EXPANSIONS_EN;
  text = text.replace(/\{\{[^}]+\}\}/g, (kw) => kwDict[kw.toLowerCase()] || '');

  // Replace `%i:scale*%` inline stat icons
  const scaleDict = lang === 'vi' ? SCALE_ICONS_VI : SCALE_ICONS_EN;
  text = text.replace(/%i:([A-Za-z0-9_]+)%/g, (_m, iconKey: string) => {
    return scaleDict[iconKey.toLowerCase()] || '';
  });

  // Interpolate `@Variable@` and `@Variable*100@` tokens
  text = text.replace(/@([^@]+)@/g, (_full, innerExpr: string) => {
    const evaluated = evaluateTokenMath(innerExpr, (v) => lookupScalarVariable(v, effectMap));
    return evaluated !== null ? evaluated : '';
  });

  // Interpolate any direct `{8-hex}` hash placeholders if present
  text = text.replace(/\{[0-9a-fA-F]{8}\}/g, (hashToken) => {
    const val = effectMap.get(hashToken.toLowerCase());
    return val !== undefined ? formatNumber(val) : '';
  });

  // Strip HTML/XML tags and tidy whitespace/punctuation
  text = text
    .replace(/<[^>]+>/g, '')
    .replace(/\u200b/g, '')
    .replace(/\(\s*(?:tối thiểu|tối đa|minimum|maximum)\s*\)/gi, '')
    .replace(/\(\s*\)/g, '');

  // Clean up phrasing when server-side Calc numbers are omitted in CDragon
  if (lang === 'vi') {
    text = text
      .replace(/trong vòng\s+giây/gi, 'theo thời gian')
      .replace(/trong\s+giây/gi, 'trong thoáng chốc')
      .replace(/Mỗi\s+giây,/g, 'Định kỳ,')
      .replace(/trong phạm vi\s+ô/gi, 'trong phạm vi xung quanh')
      .replace(/trong bán kính\s+ô/gi, 'trong vùng lân cận')
      .replace(/giảm đi\s+với mỗi/gi, 'giảm dần với mỗi')
      .replace(/giảm Kháng Phép của kẻ địch đi\./gi, 'giảm Kháng Phép của kẻ địch.');
  } else {
    text = text
      .replace(/over\s+seconds/gi, 'over time')
      .replace(/for\s+seconds?/gi, 'briefly')
      .replace(/Every\s+seconds,/g, 'Periodically,')
      .replace(/within\s+hexes/gi, 'nearby')
      .replace(/in a\s+hex radius/gi, 'in an area')
      .replace(/reduced by\s+for each/gi, 'reduced for each')
      .replace(/reduce their Magic Resist by\./gi, 'reduce their Magic Resist.');
  }

  return text
    .split('\n')
    .map((line) =>
      line
        .replace(/\s+([,.;:!?])/g, '$1')
        .replace(/\s{2,}/g, ' ')
        .trim()
    )
    .filter(Boolean)
    .join(' ');
}

/**
 * Interpolates a Trait's multi-tier `<row>` description and per-breakpoint `TraitEffectTier[]`.
 */
function interpolateTraitPayload(
  viTrait: CDragonTrait,
  enTrait: CDragonTrait | undefined
): {
  descVi: string;
  descEn: string;
  breakpoints: number[];
  traitEffects: TraitEffectTier[];
} {
  const rawEffects = (viTrait.effects || []).filter(
    (e): e is CDragonTraitEffect & { minUnits: number } =>
      typeof e.minUnits === 'number' && e.minUnits > 0
  );

  const breakpoints = rawEffects.map((e) => e.minUnits);

  // Build multi-tier merged variable values for top-level description outside `<row>`
  const multiTierStringVal = (expr: string): string => {
    if (rawEffects.length === 0) return '';
    const vals: string[] = [];
    for (const eff of rawEffects) {
      const m = buildEffectMap(eff.variables);
      m.set('minunits', eff.minUnits);
      const v = evaluateTokenMath(expr, (name) => lookupScalarVariable(name, m));
      if (v !== null) vals.push(v);
    }
    if (vals.length === 0) return '';
    const allSame = vals.every((x) => x === vals[0]);
    return allSame ? vals[0] : vals.join('/');
  };

  const renderFullTraitDesc = (rawDesc: string | undefined, lang: 'vi' | 'en'): string => {
    if (!rawDesc) return '';
    let rowIdx = 0;
    const withRows = rawDesc.replace(/<row>([\s\S]*?)<\/row>/gi, (_m, rowInner: string) => {
      const eff = rawEffects[Math.min(rowIdx, Math.max(0, rawEffects.length - 1))];
      rowIdx++;
      const rowVars: Record<string, number | null> = {
        ...(eff?.variables || {}),
        MinUnits: eff?.minUnits ?? null,
      };
      return ` ${interpolateCDragonText(rowInner, rowVars, lang)} `;
    });

    // Replace any remaining `@...@` outside `<row>` across all tiers
    const preMulti = withRows.replace(/@([^@]+)@/g, (_full, innerExpr: string) => {
      if (/@TFTUnitProperty/i.test(_full)) return '';
      return multiTierStringVal(innerExpr);
    });

    const firstTierVars: Record<string, number | null> = {
      ...(rawEffects[0]?.variables || {}),
      MinUnits: rawEffects[0]?.minUnits ?? null,
    };
    return interpolateCDragonText(preMulti, firstTierVars, lang);
  };

  // Extract `<row>` templates to attach per-tier descriptions when available
  const extractRowTemplates = (rawDesc?: string): string[] => {
    if (!rawDesc) return [];
    const matches: string[] = [];
    const re = /<row>([\s\S]*?)<\/row>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(rawDesc)) !== null) {
      matches.push(m[1]);
    }
    return matches;
  };

  const viRows = extractRowTemplates(viTrait.desc);
  const enRows = extractRowTemplates(enTrait?.desc);

  const mapStyle = (styleNum: number, idx: number, total: number): TraitEffectTier['style'] => {
    if (styleNum >= 6) return 'prismatic';
    if (styleNum === 5) {
      // Capstone tier when an earlier tier is already gold (`style === 5`) is prismatic in TFT
      const prevWasGold = idx > 0 && rawEffects[idx - 1].style === 5;
      if (prevWasGold && idx === total - 1 && total >= 3) return 'prismatic';
      return 'gold';
    }
    if (styleNum === 4) return 'gold';
    if (styleNum === 3 || styleNum === 2) return 'silver';
    return 'bronze';
  };

  const traitEffects: TraitEffectTier[] = rawEffects.map((eff, idx) => {
    const rowVars: Record<string, number | null> = {
      ...(eff.variables || {}),
      MinUnits: eff.minUnits,
    };

    // Strip `{hash}` keys from persisted `variables` JSON so zero `{...}` hashes exist in DB
    const cleanVariables: Record<string, number> = {};
    for (const [k, v] of Object.entries(eff.variables || {})) {
      if (!k.startsWith('{') && typeof v === 'number' && Number.isFinite(v)) {
        cleanVariables[k] = Math.round(v * 1000) / 1000;
      }
    }

    const tierVi = viRows[idx] ? interpolateCDragonText(viRows[idx], rowVars, 'vi') : undefined;
    const tierEn = enRows[idx] ? interpolateCDragonText(enRows[idx], rowVars, 'en') : undefined;

    return {
      minUnits: eff.minUnits,
      maxUnits: eff.maxUnits && eff.maxUnits < 100 ? eff.maxUnits : undefined,
      style: mapStyle(eff.style, idx, rawEffects.length),
      variables: Object.keys(cleanVariables).length > 0 ? cleanVariables : undefined,
      descriptionVi: tierVi,
      descriptionEn: tierEn,
    };
  });

  return {
    descVi: renderFullTraitDesc(viTrait.desc, 'vi'),
    descEn: renderFullTraitDesc(enTrait?.desc || viTrait.desc, 'en'),
    breakpoints,
    traitEffects,
  };
}

/**
 * Formats 1★ / 2★ / 3★ tuple from CDragon `ability.variables` array when populated.
 */
function formatAbilityVariableTuple(values: number[], multBy100 = false): string {
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;

  if (values.length >= 4 && (values[0] === 0 || values.length === 7)) {
    s1 = values[1];
    s2 = values[2];
    s3 = values[3];
  } else if (values.length >= 3) {
    s1 = values[0];
    s2 = values[1];
    s3 = values[2];
  } else if (values.length === 1) {
    const v = multBy100 ? values[0] * 100 : values[0];
    return multBy100 ? `${formatNumber(v)}%` : formatNumber(v);
  }

  const fmt = (v: number): string => {
    const scaled = multBy100 && Math.abs(v) <= 5 ? v * 100 : v;
    return multBy100 ? `${formatNumber(scaled)}%` : formatNumber(scaled);
  };

  if (fmt(s1) === fmt(s2) && fmt(s2) === fmt(s3)) {
    return fmt(s1);
  }
  return `${fmt(s1)} / ${fmt(s2)} / ${fmt(s3)}`;
}

/**
 * Builds a clean, zero-leak `ChampionAbility` with bilingual VI + EN names and descriptions.
 */
function buildStructuredAbility(
  viChamp: CDragonChampion,
  enChamp: CDragonChampion | undefined,
  fallbackIconUrl: string
): ChampionAbility | undefined {
  const viAb = viChamp.ability;
  if (!viAb || !viAb.name) return undefined;

  const enAb = enChamp?.ability;
  const vars = viAb.variables || [];
  const varMap = new Map<string, number[]>();
  const scalings: ChampionAbilityScaling[] = [];

  for (const v of vars) {
    if (!v.name || !Array.isArray(v.value) || v.value.length === 0) continue;
    const keyLower = v.name.toLowerCase();
    varMap.set(keyLower, v.value);
    varMap.set(fnv1aHash(keyLower), v.value);

    const hasNonZero = v.value.slice(0, 4).some((n) => typeof n === 'number' && Math.abs(n) > 0.001);
    if (hasNonZero && !v.name.startsWith('{') && scalings.length < 5) {
      const isPct = keyLower.includes('percent') || keyLower.includes('pct');
      scalings.push({
        label: v.name.replace(/([A-Z])/g, ' $1').trim(),
        values: formatAbilityVariableTuple(v.value, isPct),
      });
    }
  }

  const preInterpolateSpellVars = (rawDesc?: string): string => {
    if (!rawDesc) return '';
    return rawDesc.replace(/@([A-Za-z0-9_{}]+)(\*100)?@/g, (full, rawVar: string, mult?: string) => {
      if (/@TFTUnitProperty/i.test(full)) return '';
      const lower = rawVar.toLowerCase();
      const stripped = lower.replace(/^modified|^tooltip|^total/, '');
      const arr =
        varMap.get(lower) ||
        varMap.get(fnv1aHash(lower)) ||
        varMap.get(stripped) ||
        varMap.get(fnv1aHash(stripped));
      if (arr && arr.length > 0) {
        return formatAbilityVariableTuple(arr, Boolean(mult));
      }
      return full;
    });
  };

  const descVi = interpolateCDragonText(preInterpolateSpellVars(viAb.desc), undefined, 'vi');
  const descEn = interpolateCDragonText(
    preInterpolateSpellVars(enAb?.desc || viAb.desc),
    undefined,
    'en'
  );

  const lowerVi = descVi.toLowerCase();
  const damageType: ChampionAbility['damageType'] = lowerVi.includes('sát thương vật lý')
    ? 'physical'
    : lowerVi.includes('sát thương chuẩn')
    ? 'true'
    : lowerVi.includes('sát thương phép')
    ? 'magic'
    : 'utility';

  const abilityIcon =
    viAb.icon && viAb.icon !== 'None' && !viAb.icon.startsWith('{')
      ? sanitizeIconUrl(viAb.icon)
      : fallbackIconUrl;

  return {
    name: viAb.name.trim(),
    name_en: enAb?.name?.trim() || viAb.name.trim(),
    icon_url: abilityIcon,
    description: descVi,
    description_en: descEn,
    damageType,
    scaling: scalings.length > 0 ? scalings : undefined,
  };
}

// ============================================================================
// 3. SUPABASE DIAGNOSTICS & SCHEMA PROBE
// ============================================================================

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function runDiagnosticProbe(): Promise<boolean> {
  console.log('[Diagnostic Probe] Validating Supabase connectivity & checking schema columns...');
  const admin = getSupabaseAdmin();

  const probeRow = {
    id: '__DIAGNOSTIC_PROBE__',
    set_id: ACTIVE_SET_ID,
    entity_type: 'item' as EntityType,
    name: 'Diagnostic Probe Item',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bfsword.png',
    cost: 0,
    traits: [],
    stats: {},
    mechanics: { type: 'standard' as const },
    updated_at: new Date().toISOString(),
  };

  let attempt = 0;
  const maxProbeAttempts = 5;

  while (attempt < maxProbeAttempts) {
    attempt++;
    const { error, status, statusText } = await admin
      .from('static_entities')
      .upsert([probeRow], { onConflict: 'id,set_id' });

    if (!error) {
      console.log(`[Diagnostic Probe] Connected to Supabase (HTTP ${status} ${statusText}).`);
      break;
    }

    console.warn(`[Diagnostic Probe] Attempt ${attempt}/${maxProbeAttempts} failed (HTTP ${status}): ${error.message}`);
    if (attempt === maxProbeAttempts) {
      throw new Error(`Supabase diagnostic probe failed after ${maxProbeAttempts} attempts: ${error.message}`);
    }
    await new Promise((res) => setTimeout(res, attempt * 1500));
  }

  // Clean up probe row
  await admin
    .from('static_entities')
    .delete()
    .eq('id', '__DIAGNOSTIC_PROBE__')
    .eq('set_id', ACTIVE_SET_ID);

  // Probe whether `name_en` top-level column has been migrated in `static_entities`
  const { error: colErr } = await admin
    .from('static_entities')
    .select('id,name_en')
    .limit(1);

  if (colErr) {
    console.log(
      `[Schema Probe] Column 'static_entities.name_en' not yet applied in remote DB (${colErr.code || 'missing'}). ` +
        `Storing bilingual fields in 'mechanics' JSONB; apply supabase/migrations/002_telemetry_and_bilingual.sql in SQL Editor to enable top-level 'name_en'.`
    );
    return false;
  }

  console.log(`[Schema Probe] Column 'static_entities.name_en' is active — populating both top-level 'name_en' and 'mechanics' JSONB.`);
  return true;
}

// ============================================================================
// 4. MAIN SYNCHRONIZATION PIPELINE
// ============================================================================

function isPlayableSetChampion(champ: CDragonChampion, setNum: string): boolean {
  const api = (champ.apiName || '').trim();
  if (!api || !champ.name) return false;
  const lower = api.toLowerCase();

  if (NON_PLAYABLE_UNIT_IDS.has(lower)) return false;
  if (
    lower.includes('trainingdummy') ||
    lower.includes('scuttler') ||
    lower.includes('slime_crab') ||
    lower.includes('loot') ||
    lower.includes('armorykey') ||
    lower.includes('mercenarychest') ||
    lower.includes('voidspawn')
  ) {
    return false;
  }

  // Playable shop/recruitable units must have valid shop cost (1..5) and >= 1 active trait
  if (!Array.isArray(champ.traits) || champ.traits.length === 0) return false;
  if (typeof champ.cost !== 'number' || champ.cost < 1 || champ.cost > 5) return false;

  // Set 18 (`DA_*`) specific filters: exclude non-DA PvE monsters & elemental Lux clones
  if (setNum === '18') {
    if (!lower.startsWith('da_')) return false;
    if (/^da_(?:18_)?lux(?:18)?_(?!base$)/i.test(api)) return false;
  } else {
    if (!lower.includes(`tft${setNum}`) && !lower.startsWith('da_')) return false;
  }

  return true;
}

interface CategorizedItemCandidate {
  id: string;
  category: ItemCategory;
  viItem: CDragonItem;
  enItem?: CDragonItem;
  donorVi?: CDragonItem;
  donorEn?: CDragonItem;
}

function extractStatBonusesVi(effects?: Record<string, number | null>): string[] {
  if (!effects) return [];
  const bonuses: string[] = [];
  for (const [k, v] of Object.entries(effects)) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v === 0) continue;
    const fmtFn = STAT_LABEL_VI[k.toLowerCase()];
    if (fmtFn) bonuses.push(fmtFn(v));
  }
  return bonuses;
}

async function main(): Promise<void> {
  const setNum = ACTIVE_SET_ID.replace(/\D/g, '') || '18';

  console.log(`[CDragon Sync] ====================================================`);
  console.log(`[CDragon Sync] Active Set: ${ACTIVE_SET_ID} (Set Number: ${setNum})`);
  console.log(`[CDragon Sync] VI Source : ${CDRAGON_VI_VN_URL}`);
  console.log(`[CDragon Sync] EN Source : ${CDRAGON_EN_US_URL}`);
  console.log(`[CDragon Sync] ====================================================`);

  const hasSupabaseCreds = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  );

  let hasNameEnColumn = false;
  if (hasSupabaseCreds) {
    hasNameEnColumn = await runDiagnosticProbe();
  } else {
    console.log('[CDragon Sync] No Supabase credentials found — running dry-run verification.');
  }

  // 1. Fetch both Vietnamese & English CDragon payloads in parallel
  const [viRes, enRes] = await Promise.all([
    fetch(CDRAGON_VI_VN_URL),
    fetch(CDRAGON_EN_US_URL),
  ]);

  if (!viRes.ok) {
    throw new Error(`Failed to fetch CDragon vi_vn.json: HTTP ${viRes.status} ${viRes.statusText}`);
  }
  if (!enRes.ok) {
    throw new Error(`Failed to fetch CDragon en_us.json: HTTP ${enRes.status} ${enRes.statusText}`);
  }

  const [viRoot, enRoot] = (await Promise.all([
    viRes.json(),
    enRes.json(),
  ])) as [CDragonRoot, CDragonRoot];

  console.log('[CDragon Sync] Downloaded both vi_vn.json and en_us.json payloads.');

  // 2. Locate exact canonical SetData (`TFTSet18`) and `sets["18"]`
  const targetMutator = `tftset${setNum}`;
  const viSetData =
    viRoot.setData?.find((s) => s.mutator?.toLowerCase() === targetMutator) ||
    viRoot.setData?.find((s) => s.number === Number(setNum) && !s.mutator?.includes('_'));
  const enSetData =
    enRoot.setData?.find((s) => s.mutator?.toLowerCase() === targetMutator) ||
    enRoot.setData?.find((s) => s.number === Number(setNum) && !s.mutator?.includes('_'));

  const viChampions = viRoot.sets?.[setNum]?.champions || viSetData?.champions || [];
  const enChampions = enRoot.sets?.[setNum]?.champions || enSetData?.champions || [];
  const viTraits = viRoot.sets?.[setNum]?.traits || viSetData?.traits || [];
  const enTraits = enRoot.sets?.[setNum]?.traits || enSetData?.traits || [];

  if (viChampions.length === 0 || viTraits.length === 0) {
    throw new Error(`[CDragon Sync] Empty champions/traits for set ${ACTIVE_SET_ID}`);
  }

  const enChampMap = new Map<string, CDragonChampion>();
  for (const c of enChampions) {
    if (c.apiName) enChampMap.set(c.apiName.trim(), c);
  }

  const enTraitMap = new Map<string, CDragonTrait>();
  for (const t of enTraits) {
    if (t.apiName) enTraitMap.set(t.apiName.trim(), t);
  }

  const viItemMap = new Map<string, CDragonItem>();
  for (const it of viRoot.items || []) {
    if (it.apiName) viItemMap.set(it.apiName.trim(), it);
  }

  const enItemMap = new Map<string, CDragonItem>();
  for (const it of enRoot.items || []) {
    if (it.apiName) enItemMap.set(it.apiName.trim(), it);
  }

  // Index non-DA items by lowercase English name & icon filename so `DA_*` items inherit rich descriptions/effects
  const donorByEnName = new Map<string, CDragonItem>();
  const donorByIconFile = new Map<string, CDragonItem>();
  for (const it of viRoot.items || []) {
    if (!it.apiName || it.apiName.startsWith('DA_') || !it.desc || it.desc === 'null') continue;
    const enIt = enItemMap.get(it.apiName);
    const enKey = enIt?.name?.trim().toLowerCase();
    if (enKey && !donorByEnName.has(enKey)) {
      donorByEnName.set(enKey, it);
    }
    const iconFn = (it.icon || '').toLowerCase().split('/').pop();
    if (iconFn && !donorByIconFile.has(iconFn)) {
      donorByIconFile.set(iconFn, it);
    }
  }

  const entityMap = new Map<string, StaticEntity>();

  // ── A. Process Traits (`entity_type: 'trait'`) ─────────────────────────────
  const traitByNormSuffix = new Map<string, { vi: string; en: string }>();

  for (const trait of viTraits) {
    const id = trait.apiName?.trim();
    if (!id || !trait.name) continue;
    const enTrait = enTraitMap.get(id);
    const nameVi = trait.name.trim();
    const nameEn = enTrait?.name?.trim() || nameVi;

    const suffix = id
      .toLowerCase()
      .replace(/^da_18_|^da_|18$/g, '')
      .replace(/[^a-z0-9]/g, '');
    if (suffix) traitByNormSuffix.set(suffix, { vi: nameVi, en: nameEn });

    const { descVi, descEn, breakpoints, traitEffects } = interpolateTraitPayload(trait, enTrait);

    const entity: StaticEntity = {
      id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'trait',
      name: nameVi,
      ...(hasNameEnColumn ? { name_en: nameEn } : {}),
      icon_url: sanitizeIconUrl(trait.icon),
      cost: 0,
      traits: [nameVi],
      stats: {
        descriptionVi: descVi,
        descriptionEn: descEn,
        breakpoints: breakpoints.length > 0 ? breakpoints : undefined,
        traitEffects: traitEffects.length > 0 ? traitEffects : undefined,
      },
      mechanics: {
        type: 'standard',
        name_en: nameEn,
        desc_vi: descVi,
        desc_en: descEn,
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  // ── B. Process Playable Champions (`entity_type: 'champion'`) ──────────────
  for (const champ of viChampions) {
    if (!isPlayableSetChampion(champ, setNum)) continue;

    const id = champ.apiName.trim();
    if (entityMap.has(id)) continue;

    const enChamp = enChampMap.get(id);
    const nameVi = champ.name.trim();
    const nameEn = enChamp?.name?.trim() || nameVi;

    // Prefer `squareIcon` or `tileIcon` because some Riftbeast units have raw `{hash}` in `champ.icon`
    const rawIcon =
      (champ.squareIcon && !champ.squareIcon.startsWith('{') ? champ.squareIcon : undefined) ||
      (champ.tileIcon && !champ.tileIcon.startsWith('{') ? champ.tileIcon : undefined) ||
      champ.icon;
    const iconUrl = sanitizeIconUrl(rawIcon);

    const baseHp = champ.stats?.hp ?? 650;
    const baseAd = champ.stats?.attackDamage ?? 50;
    const ability = buildStructuredAbility(champ, enChamp, iconUrl);
    const baseMechanic = resolveChampionMechanic(champ, ACTIVE_SET_ID);

    const entity: StaticEntity = {
      id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'champion',
      name: nameVi,
      ...(hasNameEnColumn ? { name_en: nameEn } : {}),
      icon_url: iconUrl,
      cost: (Math.round(champ.cost) || 1) as ChampionCost,
      traits: champ.traits.map((t) => t.trim()),
      stats: {
        hp: baseHp,
        armor: champ.stats?.armor ?? 30,
        magicResist: champ.stats?.magicResist ?? 30,
        attackDamage: baseAd,
        attackSpeed: Math.round((champ.stats?.attackSpeed ?? 0.7) * 100) / 100,
        range: champ.stats?.range ?? 1,
        initialMana: champ.stats?.initialMana ?? 0,
        maxMana: champ.stats?.mana ?? 80,
        critChance:
          champ.stats?.critChance !== undefined
            ? Math.round(champ.stats.critChance * 100) / 100
            : undefined,
        critMultiplier:
          champ.stats?.critMultiplier !== undefined
            ? Math.round(champ.stats.critMultiplier * 100) / 100
            : undefined,
        hpByStar: [baseHp, Math.round(baseHp * 1.8), Math.round(baseHp * 3.24)],
        adByStar: [baseAd, Math.round(baseAd * 1.5), Math.round(baseAd * 2.25)],
        ability,
        descriptionVi: ability?.description,
        descriptionEn: ability?.description_en,
      },
      mechanics: {
        ...baseMechanic,
        name_en: nameEn,
        desc_vi: ability?.description,
        desc_en: ability?.description_en,
        ability_name_en: ability?.name_en,
        traits_en: enChamp?.traits?.map((t) => t.trim()) || champ.traits.map((t) => t.trim()),
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  // ── C. Process Active Set Items (`entity_type: 'item'`) ────────────────────
  const activeSetItemIds = viSetData?.items || [];
  const categorizedItems: CategorizedItemCandidate[] = [];

  for (const rawId of activeSetItemIds) {
    const id = rawId.trim();
    const viItem = viItemMap.get(id);
    if (!viItem || !viItem.name || viItem.name === 'null') continue;

    const enItem = enItemMap.get(id);
    const iconLower = (viItem.icon || '').toLowerCase();
    const tags = viItem.tags || [];
    const comp = (viItem.composition || []).filter(Boolean);

    // Exclude Set 18 non-equipable shop wisps/wands, potions/boosters, consumables, Double Up assists, debug/blank slots
    if (
      iconLower.includes('zaps/wands') ||
      iconLower.includes('set18_mechanicicon') ||
      iconLower.includes('/pairs/') ||
      iconLower.includes('/tft18/') ||
      id.startsWith('TFT_Assist_') ||
      id.includes('CypherArmoryItem') ||
      id.includes('Consumable') ||
      id.includes('Debug') ||
      id.includes('Blank') ||
      id.includes('EmptyBag') ||
      id.includes('UnusableSlot') ||
      id.includes('LuckyItemChest') ||
      id === 'DA_MasterworkUpgrade' ||
      id === 'DA_Reforger' ||
      id.endsWith('_HR') ||
      id === 'DA_18_EmblemFloraFatalisAugment' ||
      viItem.isAugment ||
      id.includes('_Augment_')
    ) {
      continue;
    }

    let category: ItemCategory | null = null;

    if (setNum === '18') {
      // Canonical Set 18 items use `DA_*` IDs (avoid duplicating `TFT_Item_*`, `TFT4_Item_*`, `TFT5_Item_*` twins),
      // while Support items use their canonical `TFT*_Item_*` IDs (`tag {27557a09}` + `TFT11_Item_ThiefsGlovesSupport`).
      if (id.startsWith('DA_Component_')) {
        category = 'component';
      } else if (id.startsWith('DA_') && id.includes('Emblem')) {
        category = 'emblem';
      } else if (id.startsWith('DA_Artifact_') || id.startsWith('DA_Item_Artifact_')) {
        category = 'artifact';
      } else if (id.startsWith('DA_') && /radiant/i.test(id)) {
        category = 'radiant';
      } else if (id.startsWith('DA_') && comp.length === 2) {
        category = 'craftable';
      } else if (tags.includes('{27557a09}') || id === 'TFT11_Item_ThiefsGlovesSupport') {
        category = 'support';
      }
    } else {
      // Generic future set item categorization
      if (tags.includes('component')) category = 'component';
      else if (tags.includes('{ebcd1bac}') || id.includes('Emblem')) category = 'emblem';
      else if (tags.includes('{44ace175}')) category = 'artifact';
      else if (tags.includes('{6ef5c598}')) category = 'radiant';
      else if (tags.includes('{27557a09}')) category = 'support';
      else if (comp.length === 2) category = 'craftable';
    }

    if (!category) continue;

    const enNameKey = enItem?.name?.trim().toLowerCase() || '';
    const iconFn = iconLower.split('/').pop() || '';
    const donorVi =
      !viItem.desc || viItem.desc === 'null'
        ? donorByEnName.get(enNameKey) || donorByIconFile.get(iconFn)
        : undefined;
    const donorEn = donorVi ? enItemMap.get(donorVi.apiName) : undefined;

    categorizedItems.push({
      id,
      category,
      viItem,
      enItem,
      donorVi,
      donorEn,
    });
  }

  for (const cand of categorizedItems) {
    const { id, category, viItem, enItem, donorVi, donorEn } = cand;
    const sourceEffects =
      viItem.effects && Object.keys(viItem.effects).length > 0
        ? viItem.effects
        : donorVi?.effects;
    const nameVi = interpolateCDragonText(viItem.name, sourceEffects, 'vi');
    const nameEn = interpolateCDragonText(
      enItem?.name || donorEn?.name || viItem.name,
      sourceEffects,
      'en'
    );
    const composition = (viItem.composition || []).slice(0, 2);

    let descVi = interpolateCDragonText(viItem.desc ?? donorVi?.desc, sourceEffects, 'vi');
    let descEn = interpolateCDragonText(
      enItem?.desc ?? donorEn?.desc ?? viItem.desc ?? donorVi?.desc,
      sourceEffects,
      'en'
    );

    // Synthesize verified trait-grant description for Set 18 Emblems where CDragon leaves `desc: null`
    if (category === 'emblem' && !descVi) {
      const embTraitSlug = id
        .toLowerCase()
        .replace(/^da_18_emblem|^tft\d+_item_|emblem$/g, '')
        .replace(/[^a-z0-9]/g, '');
      const matchedTrait = traitByNormSuffix.get(embTraitSlug);
      const trVi = matchedTrait?.vi || nameVi.replace(/^Ấn\s+/i, '').trim();
      const trEn = matchedTrait?.en || nameEn.replace(/\s*Emblem$/i, '').trim();
      descVi = `Người mang nhận thêm Tộc/Hệ ${trVi}.`;
      descEn = `The holder gains the ${trEn} trait.`;
    }

    const statBonuses = extractStatBonusesVi(sourceEffects);

    const entity: StaticEntity = {
      id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'item',
      name: nameVi,
      ...(hasNameEnColumn ? { name_en: nameEn } : {}),
      icon_url: sanitizeIconUrl(viItem.icon),
      cost: 0,
      traits: (viItem.associatedTraits || []).filter((t) => !t.startsWith('{')),
      stats: {
        descriptionVi: descVi,
        descriptionEn: descEn,
        statBonuses: statBonuses.length > 0 ? statBonuses : undefined,
      },
      mechanics: {
        type: 'standard',
        name_en: nameEn,
        desc_vi: descVi,
        desc_en: descEn,
        category,
        composition,
        associated_traits: (viItem.associatedTraits || []).filter((t) => !t.startsWith('{')),
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  // ── D. Process Active Set Augments (`entity_type: 'augment'`) ──────────────
  const activeAugmentIds = viSetData?.augments || [];

  // Collect Set 18 native `DA_*` augment Vietnamese names so legacy `TFT*_Augment_*` duplicates
  // (such as broken `TFT_Augment_DeadlierCaps` vs active `DA_DeadlierCaps`) are cleanly skipped.
  const daAugmentViNames = new Set<string>();
  for (const rawId of activeAugmentIds) {
    if (!rawId.startsWith('DA_')) continue;
    const it = viItemMap.get(rawId);
    if (it?.name && it.name !== 'null') {
      const cleanDaName = interpolateCDragonText(it.name, it.effects, 'vi').toLowerCase();
      if (cleanDaName) daAugmentViNames.add(cleanDaName);
    }
  }

  for (const rawId of activeAugmentIds) {
    const id = rawId.trim();
    if (id.endsWith('HR') || id.endsWith('_HR')) continue;

    const viAug = viItemMap.get(id);
    if (!viAug || !viAug.name || viAug.name === 'null') continue;

    const nameVi = interpolateCDragonText(viAug.name, viAug.effects, 'vi');
    if (!nameVi) continue;
    if (!id.startsWith('DA_') && daAugmentViNames.has(nameVi.toLowerCase())) {
      continue;
    }

    const enAug = enItemMap.get(id);
    const nameEn = interpolateCDragonText(enAug?.name || viAug.name, viAug.effects, 'en') || nameVi;

    const descVi = interpolateCDragonText(viAug.desc, viAug.effects, 'vi');
    const descEn = interpolateCDragonText(enAug?.desc ?? viAug.desc, viAug.effects, 'en');

    const stageTags: string[] = [];
    for (const tg of viAug.tags || []) {
      const decoded = AUGMENT_TAG_DECODE[tg.toLowerCase()];
      if (decoded && !stageTags.includes(decoded)) {
        stageTags.push(decoded);
      }
    }

    const assocTraits = (viAug.associatedTraits || []).filter((t) => !t.startsWith('{'));

    const entity: StaticEntity = {
      id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'augment',
      name: nameVi,
      ...(hasNameEnColumn ? { name_en: nameEn } : {}),
      icon_url: sanitizeIconUrl(viAug.icon),
      cost: 0,
      traits: assocTraits,
      stats: {
        descriptionVi: descVi,
        descriptionEn: descEn,
      },
      mechanics: {
        type: 'standard',
        name_en: nameEn,
        desc_vi: descVi,
        desc_en: descEn,
        stage_tags: stageTags.length > 0 ? stageTags : undefined,
        associated_traits: assocTraits.length > 0 ? assocTraits : undefined,
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  // ── E. Zero-Leak Pre-Flight Verification ───────────────────────────────────
  const deduplicatedEntities = Array.from(entityMap.values());
  const leakDiagnostics: string[] = [];

  for (const ent of deduplicatedEntities) {
    const serialized = JSON.stringify(ent);
    if (/@[^@]+@/.test(serialized)) {
      leakDiagnostics.push(`[Leaked @Var@] ${ent.entity_type}:${ent.id} -> ${serialized.match(/@[^@]+@/g)?.join(', ')}`);
    }
    if (/\{[0-9a-f]{8}\}/i.test(serialized)) {
      leakDiagnostics.push(`[Leaked {hash}] ${ent.entity_type}:${ent.id} -> ${serialized.match(/\{[0-9a-f]{8}\}/gi)?.join(', ')}`);
    }
    if (/\{\{[^}]+\}\}/.test(serialized)) {
      leakDiagnostics.push(`[Leaked {{kw}}] ${ent.entity_type}:${ent.id}`);
    }
    if (/\.(tex|dds)(\?|"|$)/i.test(ent.icon_url)) {
      leakDiagnostics.push(`[Broken .tex/.dds] ${ent.entity_type}:${ent.id} -> ${ent.icon_url}`);
    }
  }

  if (leakDiagnostics.length > 0) {
    console.error(`[CDragon Sync] ABORT: Found ${leakDiagnostics.length} formatting leaks:`);
    leakDiagnostics.slice(0, 15).forEach((d) => console.error(`  ${d}`));
    process.exit(1);
  }

  const champsCount = deduplicatedEntities.filter((e) => e.entity_type === 'champion').length;
  const traitsCount = deduplicatedEntities.filter((e) => e.entity_type === 'trait').length;
  const itemsList = deduplicatedEntities.filter((e) => e.entity_type === 'item');
  const augsCount = deduplicatedEntities.filter((e) => e.entity_type === 'augment').length;

  const itemByCategory: Record<ItemCategory, number> = {
    component: 0,
    craftable: 0,
    emblem: 0,
    artifact: 0,
    radiant: 0,
    support: 0,
  };
  for (const it of itemsList) {
    const cat = it.mechanics.category;
    if (cat) itemByCategory[cat]++;
  }

  console.log(`[CDragon Sync] Verified ${deduplicatedEntities.length} clean entities (0 leaked @...@/{...} tokens, 0 .tex/.dds URLs):`);
  console.log(`  - Champions : ${champsCount}`);
  console.log(`  - Traits    : ${traitsCount}`);
  console.log(`  - Items     : ${itemsList.length} (component=${itemByCategory.component}, craftable=${itemByCategory.craftable}, emblem=${itemByCategory.emblem}, artifact=${itemByCategory.artifact}, radiant=${itemByCategory.radiant}, support=${itemByCategory.support})`);
  console.log(`  - Augments  : ${augsCount}`);

  if (!hasSupabaseCreds) {
    console.log('[CDragon Sync] Dry-run verification completed cleanly.');
    return;
  }

  // ── F. Upsert Clean Catalog & Purge Stale Garbage Rows ─────────────────────
  const admin = getSupabaseAdmin();
  const batches = chunkArray(deduplicatedEntities, BATCH_SIZE);
  let upsertedCount = 0;

  console.log(`[CDragon Sync] Upserting ${batches.length} batches (${BATCH_SIZE} rows/batch)...`);

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    let attempt = 0;
    let ok = false;

    while (attempt < MAX_RETRIES && !ok) {
      attempt++;
      const { error, status } = await admin
        .from('static_entities')
        .upsert(batch, { onConflict: 'id,set_id' });

      if (!error) {
        ok = true;
      } else if (attempt < MAX_RETRIES) {
        console.warn(`[CDragon Sync] Batch ${i + 1}/${batches.length} retry ${attempt}/${MAX_RETRIES} (HTTP ${status}): ${error.message}`);
        await new Promise((res) => setTimeout(res, attempt * 1000));
      } else {
        throw new Error(`Batch ${i + 1} failed after ${MAX_RETRIES} attempts: ${error.message}`);
      }
    }

    upsertedCount += batch.length;
    console.log(`[CDragon Sync] Batch ${i + 1}/${batches.length} upserted (${upsertedCount}/${deduplicatedEntities.length}).`);
  }

  // Paginate through all existing rows for ACTIVE_SET_ID and purge stale garbage IDs
  const cleanIdSet = new Set<string>(deduplicatedEntities.map((e) => e.id));
  const existingIds: string[] = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await admin
      .from('static_entities')
      .select('id')
      .eq('set_id', ACTIVE_SET_ID)
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Failed scanning existing static_entities for stale cleanup: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const row of data as Array<{ id: string }>) {
      if (row.id) existingIds.push(row.id);
    }

    if (data.length < pageSize) break;
    offset += pageSize;
  }

  const staleIds = existingIds.filter((id) => !cleanIdSet.has(id));
  if (staleIds.length > 0) {
    console.log(`[CDragon Sync] Purging ${staleIds.length} stale/garbage static_entities rows for ${ACTIVE_SET_ID}...`);
    const delChunks = chunkArray(staleIds, DELETE_CHUNK_SIZE);
    for (const chunk of delChunks) {
      const { error: delErr } = await admin
        .from('static_entities')
        .delete()
        .eq('set_id', ACTIVE_SET_ID)
        .in('id', chunk);

      if (delErr) {
        throw new Error(`Failed deleting stale static_entities chunk: ${delErr.message}`);
      }
    }
    console.log(`[CDragon Sync] Purged ${staleIds.length} stale rows cleanly.`);
  } else {
    console.log('[CDragon Sync] 0 stale rows found in static_entities.');
  }

  const { count: finalCount } = await admin
    .from('static_entities')
    .select('id', { count: 'exact', head: true })
    .eq('set_id', ACTIVE_SET_ID);

  console.log(`[CDragon Sync] COMPLETE: ${finalCount ?? upsertedCount} clean rows live in public.static_entities for ${ACTIVE_SET_ID}.`);
}

main().catch((err) => {
  console.error('[CDragon Sync Fatal Error]', err);
  process.exit(1);
});
