/**
 * scripts/sync-live-static.ts
 *
 * Live Static Entity Synchronizer for TFT (Champions, Traits, Items, Augments)
 * into Supabase `public.static_entities`.
 *
 * Set 19+ static data comes from official Riot Data Dragon (names, costs, icons,
 * augment text) combined with patch-adjusted ground truth & catalog data
 * (stats, abilities, traits, items). Never reads or requires `RIOT_API_KEY`.
 *
 * Usage:
 *   npx tsx scripts/sync-live-static.ts --dry-run
 *   npx tsx scripts/sync-live-static.ts --generate-only
 *   npx tsx --env-file=.env scripts/sync-live-static.ts
 */

import { createClient } from '@supabase/supabase-js';
import { equipmentForSet, findSetEquipment } from '../src/lib/data/catalog/equipment';
import {
  PATCHED_SET19_CATALOG_AUGMENTS,
  PATCHED_SET19_CATALOG_CHAMPIONS,
  PATCHED_SET19_CATALOG_ITEMS,
  PATCHED_SET19_CATALOG_TRAITS,
  SET19_CATALOG_PATCH_SUMMARY,
} from '../src/lib/data/catalog/patched-catalog';
import {
  buildDDragonSet19Map,
  writeDDragonSet19MapFile,
  type DDragonGenerationSeed,
} from '../src/lib/data/generated/ddragon-generator';
import existingDDragonMap from '../src/lib/data/generated/ddragon-tft19.json';
import { officialArt } from '../src/lib/assets/official-art';
import { getDisplayPatch } from '../src/lib/config/set';
import fs from 'fs';
import path from 'path';
import {
  ChampionAbility,
  ChampionAbilityScaling,
  ChampionCost,
  ChampionMechanic,
  ChampionStats,
  EntityType,
  ItemCategory,
  StaticEntity,
  TraitEffectTier,
} from '../src/types/tft';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import {
  SET19_AUGMENTS,
  SET19_CHAMPIONS,
  SET19_EMBLEMS,
  SET19_GROUND_TRUTH_PATCH_SUMMARY,
  SET19_HERO_AUGMENT_IDS,
  SET19_REWORKED_ITEMS,
  SET19_TRAITS,
  type Set19ChampionDef,
} from '../src/lib/adapters/set19-ground-truth';
import {
  computeSet19ItemTopHolders,
  getSet19EmblemVisual,
  isProxySet18EmblemUrl,
} from '../src/lib/adapters/item-resolver';
import {
  getAugmentIdPriority,
  normalizeAugmentApiName,
} from '../src/lib/adapters/entity-resolver';
import abilityVi from '../src/lib/data/i18n/tft19-ability-vi.json';
import { upsertSystemSyncStatus } from '../src/lib/sync/sync-status';
import { isSet19BenchOnlyUnit, isSet19SpecialItem } from '../src/lib/adapters/entity-resolver';

// Auto-load `.env` so `npx tsx scripts/sync-live-static.ts` works with or without `--env-file=.env`
function loadDotEnvIfNeeded(): void {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return;
  }
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnvIfNeeded();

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

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
const SET_NUM = ACTIVE_SET_ID.replace(/\D/g, '') || '19';
const CDRAGON_BRANCH = process.env.CDRAGON_BRANCH || 'latest';
// Same label the UI shows (e.g. "19.1C"), so the admin panel and navbar always agree.
const DETECTED_PATCH = getDisplayPatch(ACTIVE_SET_ID);
const CDRAGON_VI_VN_URL = `https://raw.communitydragon.org/${CDRAGON_BRANCH}/cdragon/tft/vi_vn.json`;
const CDRAGON_EN_US_URL = `https://raw.communitydragon.org/${CDRAGON_BRANCH}/cdragon/tft/en_us.json`;
const CDRAGON_FALLBACK_VI_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json';
const CDRAGON_FALLBACK_EN_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/en_us.json';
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
 * Prefers `pbe/game/` when syncing PBE Set 19 (verified later with `latest/game/` 404 fallback).
 */
export function sanitizeIconUrl(
  rawPath?: string,
  branch: 'pbe' | 'latest' = CDRAGON_BRANCH === 'pbe' ? 'pbe' : 'latest'
): string {
  if (!rawPath || typeof rawPath !== 'string' || rawPath === 'None' || rawPath.startsWith('{')) {
    return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bfsword.png';
  }

  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath.replace(/\.(dds|tex)$/i, '.png');
  }

  let cleanPath = rawPath.toLowerCase().trim();
  cleanPath = cleanPath.replace(/\.(dds|tex)$/i, '.png');
  cleanPath = cleanPath.replace(/^\/?lol-game-data\/assets\//i, '');
  cleanPath = cleanPath.replace(/^\//, '');

  return `https://raw.communitydragon.org/${branch}/game/${cleanPath}`;
}

/**
 * Resolves set mechanics for a champion (Set-Agnostic JSONB).
 * Uses `standard` by default unless verified unlockable metadata (`isLocked === true`) exists.
 */
export function resolveChampionMechanic(
  champ: CDragonChampion,
  _setId: string,
  gtChamp?: Set19ChampionDef
): ChampionMechanic {
  if (gtChamp) {
    if (gtChamp.isLocked) {
      return {
        type: 'unlockable',
        isLocked: true,
        unlockCategory: gtChamp.unlockCategory || 'flexible',
        unlockCondition: gtChamp.unlockCondition_en || 'Unlockable via special quest',
        unlockConditionVi: gtChamp.unlockCondition_vi || 'Mở khóa qua nhiệm vụ đặc biệt',
        unlockCondition_vi: gtChamp.unlockCondition_vi,
        unlockCondition_en: gtChamp.unlockCondition_en,
        isQuestReward: true,
        secretTier: gtChamp.unlockCategory === 'chase' ? 'legendary' : 'exclusive',
        ...(gtChamp.slotsRequired ? { slotsRequired: gtChamp.slotsRequired } : {}),
      };
    }
    return {
      type: 'standard',
      ...(gtChamp.slotsRequired ? { slotsRequired: gtChamp.slotsRequired } : {}),
    };
  }

  if (champ.unlockCondition || champ.isQuestReward) {
    return {
      type: 'unlockable',
      isLocked: true,
      unlockCondition: champ.unlockCondition || 'Unlockable via special trait or quest',
      unlockConditionVi: champ.unlockConditionVi || 'Mở khóa qua nhiệm vụ đặc biệt hoặc mốc Tộc/Hệ',
      unlockCondition_en: champ.unlockCondition,
      unlockCondition_vi: champ.unlockConditionVi,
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
  // cleanly without deleting inline parent paragraphs (fixes BigSpender, BulkingUp1/2, Expedition, Pilfer, TheVidalion)
  text = text.replace(/<rules>[\s\S]*?@TFTUnitProperty[\s\S]*?<\/rules>/gi, '');
  text = text.replace(/@TFTUnitProperty[^@]*@\//gi, '');
  text = text.replace(/\([^()]*@TFTUnitProperty[^()]*\)/gi, '');
  text = text.replace(/@TFTUnitProperty[^@]*@/gi, '');
  text = text
    .split('\n')
    .filter((line) => line.trim().length > 0)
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
  const enAb = enChamp?.ability;
  const hasVi = Boolean(viAb?.name && viAb?.desc);
  const hasEn = Boolean(enAb?.name && enAb?.desc);
  if (!hasVi && !hasEn) return undefined;

  const vars = (viAb?.variables && viAb.variables.length > 0 ? viAb.variables : enAb?.variables) || [];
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

  const descEn = interpolateCDragonText(
    preInterpolateSpellVars(enAb?.desc || viAb?.desc),
    undefined,
    'en'
  );
  const descViRaw = viAb?.desc
    ? interpolateCDragonText(preInterpolateSpellVars(viAb.desc), undefined, 'vi')
    : '';
  const localized = abilityVi[viChamp.apiName as keyof typeof abilityVi];
  const descVi = (descViRaw && descViRaw !== descEn ? descViRaw : localized?.description) || descEn;

  const lowerDetect = `${descVi} ${descEn}`.toLowerCase();
  const damageType: ChampionAbility['damageType'] =
    lowerDetect.includes('sát thương vật lý') || lowerDetect.includes('physical damage')
      ? 'physical'
      : lowerDetect.includes('sát thương chuẩn') || lowerDetect.includes('true damage')
      ? 'true'
      : lowerDetect.includes('sát thương phép') || lowerDetect.includes('magic damage')
      ? 'magic'
      : 'utility';

  const rawIcon = viAb?.icon || enAb?.icon;
  const abilityIcon =
    rawIcon && rawIcon !== 'None' && !rawIcon.startsWith('{')
      ? sanitizeIconUrl(rawIcon)
      : fallbackIconUrl;

  const finalNameEn = (enAb?.name || viAb?.name || '').trim();
  const finalNameVi = (viAb?.name || finalNameEn).trim();

  return {
    name: finalNameVi,
    name_en: finalNameEn,
    icon_url: abilityIcon,
    description: descVi,
    description_en: descEn || descVi,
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

const SET19_CANONICAL_COMPONENTS = new Set<string>([
  'TFT_Item_BFSword',
  'TFT_Item_RecurveBow',
  'TFT_Item_NeedlesslyLargeRod',
  'TFT_Item_TearOfTheGoddess',
  'TFT_Item_ChainVest',
  'TFT_Item_NegatronCloak',
  'TFT_Item_GiantsBelt',
  'TFT_Item_SparringGloves',
  'TFT_Item_Spatula',
  'TFT_Item_FryingPan',
]);

const SET19_CANONICAL_CRAFTABLE_AND_TACTICIAN = new Set<string>([
  'TFT_Item_AdaptiveHelm',
  'TFT_Item_ArchangelsStaff',
  'TFT_Item_Bloodthirster',
  'TFT_Item_BlueBuff',
  'TFT_Item_BrambleVest',
  'TFT_Item_Crownguard',
  'TFT_Item_Deathblade',
  'TFT_Item_DragonsClaw',
  'TFT_Item_GuardianAngel',
  'TFT_Item_SpectralGauntlet',
  'TFT_Item_GargoyleStoneplate',
  'TFT_Item_MadredsBloodrazor',
  'TFT_Item_GuinsoosRageblade',
  'TFT_Item_UnstableConcoction',
  'TFT_Item_HextechGunblade',
  'TFT_Item_InfinityEdge',
  'TFT_Item_IonicSpark',
  'TFT_Item_JeweledGauntlet',
  'TFT_Item_RunaansHurricane',
  'TFT_Item_LastWhisper',
  'TFT_Item_Morellonomicon',
  'TFT_Item_Leviathan',
  'TFT_Item_FrozenHeart',
  'TFT_Item_Quicksilver',
  'TFT_Item_RabadonsDeathcap',
  'TFT_Item_RapidFireCannon',
  'TFT_Item_Redemption',
  'TFT_Item_SpearOfShojin',
  'TFT_Item_NightHarvester',
  'TFT_Item_SteraksGage',
  'TFT_Item_PowerGauntlet',
  'TFT_Item_RedBuff',
  'TFT_Item_ThiefsGloves',
  'TFT_Item_TitansResolve',
  'TFT_Item_StatikkShiv',
  'TFT_Item_WarmogsArmor',
  // Tactician items
  'TFT_Item_ForceOfNature',
  'TFT_Item_TacticiansRing',
  'TFT_Item_TacticiansScepter',
]);

const SET19_CANONICAL_ARTIFACTS = new Set<string>([
  'TFT_Item_Artifact_AegisOfDawn',
  'TFT_Item_Artifact_AegisOfDusk',
  'TFT_Item_Artifact_BlightingJewel',
  'TFT_Item_Artifact_Dawncore',
  'TFT_Item_Artifact_EternalPact',
  'TFT_Item_Artifact_Fishbones',
  'TFT_Item_Artifact_ForbiddenIdol',
  'TFT7_Item_ShimmerscaleGamblersBlade_Revival',
  'TFT4_Item_OrnnTheCollector',
  'TFT_Item_Artifact_HellfireHatchet',
  'TFT_Item_Artifact_HorizonFocus',
  'TFT9_Item_OrnnHullbreaker',
  'TFT4_Item_OrnnInfinityForce',
  'TFT_Item_Artifact_LichBane',
  'TFT_Item_Artifact_LightshieldCrest',
  'TFT_Item_Artifact_LudensTempest',
  'TFT4_Item_OrnnMuramana',
  'TFT_Item_Artifact_Mittens',
  'TFT7_Item_ShimmerscaleMogulsMail_Revival',
  'TFT_Item_Artifact_NavoriFlickerblades',
  'TFT_Item_Artifact_RapidFirecannon',
  'TFT_Item_Artifact_SeekersArmguard',
  'TFT_Item_Artifact_SilvermereDawn',
  'TFT_Item_Artifact_StatikkShiv',
  'TFT_Item_Artifact_TheIndomitable',
  'TFT_Item_Artifact_TitanicHydra',
  'TFT_Item_Artifact_VoidGauntlet',
  'TFT_Item_Artifact_WitsEnd',
  'TFT4_Item_OrnnZhonyasParadox',
  'TFT_Item_Artifact_TalismanOfAscension',
]);

const SET19_CANONICAL_SUPPORT_ITEMS = new Set<string>([
  'TFT11_Item_ThiefsGlovesSupport',
  'TFT4_Item_OrnnObsidianCleaver',
  'TFT4_Item_OrnnRanduinsSanctum',
  'TFT5_Item_ZzRotPortalRadiant',
  'TFT_Item_AegisOfTheLegion',
  'TFT_Item_BansheesVeil',
  'TFT_Item_Chalice',
  'TFT_Item_EternalFlame',
  'TFT_Item_Moonstone',
  'TFT_Item_RadiantVirtue',
  'TFT_Item_Shroud',
  'TFT_Item_SupportKnightsVow',
  'TFT_Item_UnstableTreasureChest',
  'TFT_Item_ZekesHerald',
  'TFT_Item_Zephyr',
  'TFT7_Item_ShimmerscaleHeartOfGold',
]);

async function fetchJsonWithRetry(
  primaryUrl: string,
  fallbackUrl: string,
  label: string,
  attempts = 2,
  timeoutMs = 35000
): Promise<CDragonRoot> {
  for (let i = 1; i <= attempts; i++) {
    try {
      console.log(`[CDragon Fetch] Downloading ${label} (${primaryUrl}) [attempt ${i}/${attempts}]...`);
      const res = await fetch(primaryUrl, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as CDragonRoot;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CDragon Fetch] ${label} attempt ${i}/${attempts} (${primaryUrl}) failed: ${msg}`);
      if (i < attempts) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }

  for (let j = 1; j <= 2; j++) {
    try {
      console.warn(`[CDragon Fetch] Falling back to ${fallbackUrl} for ${label} [attempt ${j}/2]...`);
      const fbRes = await fetch(fallbackUrl, { signal: AbortSignal.timeout(60000) });
      if (!fbRes.ok) {
        throw new Error(`HTTP ${fbRes.status} ${fbRes.statusText}`);
      }
      return (await fbRes.json()) as CDragonRoot;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (j === 2) {
        throw new Error(`Failed both primary and fallback CDragon fetch for ${label}: ${msg}`);
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw new Error(`Unreachable fallback failure for ${label}`);
}

async function verifyPbeIconsWithLatestFallback(entities: StaticEntity[]): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(
      entities
        .map((e) => e.icon_url)
        .filter((u) => typeof u === 'string' && u.includes('/pbe/game/'))
    )
  );
  if (uniqueUrls.length === 0) return;

  console.log(`[Asset Verify] Probing ${uniqueUrls.length} PBE asset URLs (4s timeout, concurrency 6, 45s cap)...`);
  const replacementMap = new Map<string, string>();
  const brokenUrls: string[] = [];
  let cursor = 0;
  let completed = 0;
  let timedOut = 0;
  const concurrency = 6;
  const deadlineMs = Date.now() + 45000;

  const worker = async () => {
    while (cursor < uniqueUrls.length && Date.now() < deadlineMs) {
      const url = uniqueUrls[cursor++];
      let status = 0;
      try {
        const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
        status = res.status;
      } catch {
        status = 0;
      }

      if (status === 404) {
        const latestUrl = url.replace('/pbe/game/', '/latest/game/');
        let fbStatus = 0;
        try {
          const fbRes = await fetch(latestUrl, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
          fbStatus = fbRes.status;
        } catch {
          fbStatus = 0;
        }
        if (fbStatus === 200) {
          replacementMap.set(url, latestUrl);
        } else if (fbStatus === 404) {
          brokenUrls.push(url);
        }
      } else if (status === 0) {
        timedOut++;
      }

      completed++;
      if (completed % 100 === 0) {
        console.log(`[Asset Verify] Progress: ${completed}/${uniqueUrls.length} checked...`);
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  if (cursor < uniqueUrls.length) {
    console.warn(`[Asset Verify] Reached 45s verification cap after ${completed}/${uniqueUrls.length} URLs (timeouts: ${timedOut}).`);
  }

  if (replacementMap.size > 0) {
    for (const ent of entities) {
      const rep = replacementMap.get(ent.icon_url);
      if (rep) ent.icon_url = rep;
    }
    console.log(`[Asset Verify] Fell back to latest/game/ for ${replacementMap.size} asset(s) missing on PBE.`);
  }
  if (brokenUrls.length > 0) {
    console.warn(`[Asset Verify] ${brokenUrls.length} URL(s) returned 404 on both PBE and latest:`, brokenUrls.slice(0, 10));
  }
}

function isPlayableSetChampion(champ: CDragonChampion, setNum: string): boolean {
  const api = (champ.apiName || '').trim();
  if (!api || !champ.name) return false;
  const lower = api.toLowerCase();

  if (NON_PLAYABLE_UNIT_IDS.has(lower)) return false;
  if (setNum === '19' && (isSet19BenchOnlyUnit(api) || isSet19BenchOnlyUnit(champ.name))) return false;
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

  // Playable shop/recruitable units must have valid shop cost (1..7, supporting Set 19 7-cost units) and >= 1 active trait
  if (!Array.isArray(champ.traits) || champ.traits.length === 0) return false;
  if (typeof champ.cost !== 'number' || champ.cost < 1 || champ.cost > 7) return false;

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

function buildSet19DDragonSeed(): DDragonGenerationSeed {
  const champSeen = new Map<string, { id: string; nameEn: string; cost: number }>();
  for (const c of SET19_CHAMPIONS) {
    champSeen.set(c.id, { id: c.id, nameEn: c.nameEn, cost: c.cost });
  }

  const traitSeen = new Map<string, { id: string; nameEn: string }>();
  for (const tr of PATCHED_SET19_CATALOG_TRAITS) {
    traitSeen.set(tr.id, { id: tr.id, nameEn: tr.nameEn });
  }
  for (const tr of SET19_TRAITS) {
    if (!traitSeen.has(tr.id)) {
      traitSeen.set(tr.id, { id: tr.id, nameEn: tr.nameEn });
    }
  }

  const itemSeen = new Map<string, { id: string; nameEn?: string }>();
  for (const it of PATCHED_SET19_CATALOG_ITEMS) {
    itemSeen.set(it.id, { id: it.id, nameEn: it.name_en || it.name });
  }
  for (const emb of SET19_EMBLEMS) {
    if (!itemSeen.has(emb.id)) {
      itemSeen.set(emb.id, { id: emb.id, nameEn: emb.nameEn });
    }
  }
  for (const rew of Object.values(SET19_REWORKED_ITEMS)) {
    if (!itemSeen.has(rew.id)) {
      itemSeen.set(rew.id, { id: rew.id, nameEn: rew.nameEn });
    }
  }

  const augSeen = new Map<string, { id: string; nameEn?: string }>();
  for (const aug of PATCHED_SET19_CATALOG_AUGMENTS) {
    augSeen.set(aug.id, { id: aug.id, nameEn: aug.name_en || aug.name });
  }
  for (const aug of SET19_AUGMENTS) {
    if (!augSeen.has(aug.id)) {
      augSeen.set(aug.id, { id: aug.id, nameEn: aug.nameEn });
    }
  }

  return {
    champions: Array.from(champSeen.values()),
    traits: Array.from(traitSeen.values()),
    items: Array.from(itemSeen.values()),
    augments: Array.from(augSeen.values()),
  };
}

function buildSet19StaticEntities(hasNameEnColumn: boolean): StaticEntity[] {
  const nowIso = new Date().toISOString();
  const entities: StaticEntity[] = [];
  const catalogChampMap = new Map(
    PATCHED_SET19_CATALOG_CHAMPIONS.map((c) => [c.id, c])
  );
  const catalogTraitMap = new Map(
    PATCHED_SET19_CATALOG_TRAITS.map((t) => [t.id, t])
  );
  const gtTraitMap = new Map(SET19_TRAITS.map((t) => [t.id, t]));

  // 1. Champions (94)
  for (const u of SET19_CHAMPIONS) {
    const catChamp = catalogChampMap.get(u.id);
    const baseMechanic = resolveChampionMechanic(
      { apiName: u.id, name: u.name, cost: u.cost, traits: u.traits },
      ACTIVE_SET_ID,
      u
    );
    const st = u.stats ?? catChamp?.stats;
    const ab = u.ability
      ? { ...u.ability, icon_url: u.ability.icon_url || u.icon }
      : undefined;
    const baseHp = st?.hp ?? 1000;
    const baseAd = st?.attackDamage ?? 50;

    entities.push({
      id: u.id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'champion',
      name: u.name,
      ...(hasNameEnColumn ? { name_en: u.nameEn } : {}),
      icon_url: officialArt('champion', u.id) ?? u.icon,
      cost: u.cost,
      traits: u.traits,
      stats: {
        hp: baseHp,
        armor: st?.armor ?? 40,
        magicResist: st?.magicResist ?? 40,
        attackDamage: baseAd,
        attackSpeed: st?.attackSpeed ?? 0.75,
        range: st?.range ?? u.range ?? 1,
        initialMana: st?.initialMana ?? 0,
        maxMana: st?.maxMana ?? 80,
        ...(st?.critChance !== undefined ? { critChance: st.critChance } : {}),
        ...(st?.critMultiplier !== undefined ? { critMultiplier: st.critMultiplier } : {}),
        hpByStar: st?.hpByStar ?? [baseHp, Math.round(baseHp * 1.8), Math.round(baseHp * 3.24)],
        adByStar: st?.adByStar ?? [baseAd, Math.round(baseAd * 1.5), Math.round(baseAd * 2.25)],
        ...(ab ? { ability: ab } : {}),
        ...(ab?.description ? { descriptionVi: ab.description } : {}),
        ...(ab?.description_en || ab?.description
          ? { descriptionEn: ab.description_en || ab.description }
          : {}),
      },
      mechanics: {
        ...baseMechanic,
        role: catChamp?.role ?? baseMechanic.role,
        name_en: u.nameEn,
        traits_en: u.traitsEn,
        ...(ab?.name_en || ab?.name ? { ability_name_en: ab.name_en || ab.name } : {}),
        ...(ab?.description ? { desc_vi: ab.description } : {}),
        ...(ab?.description_en || ab?.description
          ? { desc_en: ab.description_en || ab.description }
          : {}),
      },
      updated_at: nowIso,
    });
  }

  // 2. Traits (merged SET19_TRAITS + catalog traits such as Superstar/Rising Star)
  const seenTraitIds = new Set<string>();
  const orderedTraits = [
    ...SET19_TRAITS.map((tr) => ({
      id: tr.id,
      nameVi: tr.name,
      nameEn: tr.nameEn,
      descriptionVi: tr.descriptionVi,
      descriptionEn: tr.descriptionEn,
      breakpoints: tr.breakpoints,
      traitEffects: catalogTraitMap.get(tr.id)?.stats.traitEffects ?? tr.traitEffects,
      category: catalogTraitMap.get(tr.id)?.category,
      championIds: catalogTraitMap.get(tr.id)?.championIds,
      iconFallback: tr.iconUrl,
    })),
    ...PATCHED_SET19_CATALOG_TRAITS.filter(
      (cat) => !SET19_TRAITS.some((t) => t.id === cat.id)
    ).map((cat) => ({
      id: cat.id,
      nameVi: cat.nameVi,
      nameEn: cat.nameEn,
      descriptionVi: cat.stats.descriptionVi || '',
      descriptionEn: cat.stats.descriptionEn || '',
      breakpoints: cat.stats.breakpoints ?? [],
      traitEffects: cat.stats.traitEffects,
      category: cat.category,
      championIds: cat.championIds,
      iconFallback: gtTraitMap.get(cat.id)?.iconUrl || '',
    })),
  ];

  for (const tr of orderedTraits) {
    if (seenTraitIds.has(tr.id)) continue;
    seenTraitIds.add(tr.id);
    // no Data Dragon asset for this when officialArt returns undefined
    const iconUrl = officialArt('trait', tr.id) ?? tr.iconFallback;
    entities.push({
      id: tr.id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'trait',
      name: tr.nameVi,
      ...(hasNameEnColumn ? { name_en: tr.nameEn } : {}),
      icon_url: iconUrl,
      cost: 0,
      traits: [tr.nameVi],
      stats: {
        descriptionVi: tr.descriptionVi,
        descriptionEn: tr.descriptionEn,
        breakpoints: tr.breakpoints,
        ...(tr.traitEffects ? { traitEffects: tr.traitEffects } : {}),
      },
      mechanics: {
        type: 'standard',
        name_en: tr.nameEn,
        desc_vi: tr.descriptionVi,
        desc_en: tr.descriptionEn,
        ...(tr.category ? { trait_category: tr.category } : {}),
        ...(tr.championIds ? { associated_units: tr.championIds } : {}),
      },
      updated_at: nowIso,
    });
  }

  // 3. Items (all Set 19 catalog items + emblems with Data Dragon icons & patched effects)
  for (const item of equipmentForSet(ACTIVE_SET_ID, [])) {
    const { name_en, ...row } = item;
    entities.push({
      ...row,
      ...(hasNameEnColumn && name_en ? { name_en } : {}),
      mechanics: {
        ...row.mechanics,
        catalog_source: 'active-set',
      },
      updated_at: nowIso,
    });
  }

  // 4. Augments (all patched catalog augments + any missing SET19_AUGMENTS)
  const augByNormName = new Map<string, string>();
  for (const aug of PATCHED_SET19_CATALOG_AUGMENTS) {
    const gtHeroOrQuest = SET19_AUGMENTS.find(
      (g) => normalizeAugmentApiName(g.id) === normalizeAugmentApiName(aug.id)
    );
    const { name_en, ...row } = aug;
    const descVi = aug.mechanics.desc_vi || aug.stats.descriptionVi || '';
    const descEn = aug.mechanics.desc_en || aug.stats.descriptionEn || descVi;
    // no Data Dragon asset for this when officialArt returns undefined
    const iconUrl = officialArt('augment', aug.id) ?? aug.icon_url;
    entities.push({
      ...row,
      ...(hasNameEnColumn && name_en ? { name_en } : {}),
      icon_url: iconUrl,
      stats: { ...row.stats, descriptionVi: descVi, descriptionEn: descEn },
      mechanics: {
        ...row.mechanics,
        desc_vi: descVi,
        desc_en: descEn,
        ...(gtHeroOrQuest?.isPrismaticQuest
          ? { is_prismatic_quest: true, isPrismaticQuest: true }
          : {}),
        ...(gtHeroOrQuest?.isHeroAugment
          ? { is_hero_augment: true, isHeroAugment: true }
          : {}),
      },
      updated_at: nowIso,
    });
    augByNormName.set(normalizeAugmentApiName(aug.id), aug.id);
  }
  for (const aug of SET19_AUGMENTS) {
    if (augByNormName.has(normalizeAugmentApiName(aug.id))) continue;
    // no Data Dragon asset for this when officialArt returns undefined
    const iconUrl = officialArt('augment', aug.id) ?? aug.iconUrl;
    entities.push({
      id: aug.id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'augment',
      name: aug.name,
      ...(hasNameEnColumn ? { name_en: aug.nameEn } : {}),
      icon_url: iconUrl,
      cost: 0,
      traits: [],
      stats: {
        descriptionVi: aug.descriptionVi,
        descriptionEn: aug.descriptionEn,
      },
      mechanics: {
        type: 'standard',
        name_en: aug.nameEn,
        desc_vi: aug.descriptionVi,
        desc_en: aug.descriptionEn,
        rarity: aug.tier,
        stage_tags: [aug.tier],
        ...(aug.isPrismaticQuest ? { is_prismatic_quest: true, isPrismaticQuest: true } : {}),
        ...(aug.isHeroAugment ? { is_hero_augment: true, isHeroAugment: true } : {}),
      },
      updated_at: nowIso,
    });
  }

  return entities;
}

function isSet18LeftoverRow(
  row: { id: string; name?: string; icon_url?: string },
  cleanIdSet: Set<string>
): boolean {
  if (SET_NUM !== '19' || cleanIdSet.has(row.id)) return false;
  const idLower = row.id.toLowerCase();
  const nameLower = (row.name || '').trim().toLowerCase();
  const iconLower = (row.icon_url || '').toLowerCase();
  return (
    idLower.startsWith('tft18_') ||
    idLower.startsWith('da_') ||
    iconLower.includes('set18_mechanicicon') ||
    iconLower.includes('zaps/wands') ||
    nameLower.includes('tinh linh') ||
    [
      'ấn tiên linh',
      'ấn hỏa ngục',
      'ấn hoa linh',
      'ấn mặt trăng',
      'ấn thần rừng',
      'ấn gai đen',
    ].includes(nameLower)
  );
}

async function printDryRunDiff(
  nextEntities: StaticEntity[],
  ddVersion: string,
  patchLabel: string
): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    console.log(
      `[Live Static Sync] --dry-run (offline: missing SUPABASE_URL or ANON_KEY): patch_label=${patchLabel}, ddragon_version=${ddVersion}`
    );
    return;
  }

  const anon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const existing: Array<{
    id: string;
    entity_type: EntityType;
    name?: string;
    icon_url?: string;
    cost?: number;
  }> = [];

  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await anon
      .from('static_entities')
      .select('id, entity_type, name, icon_url, cost')
      .eq('set_id', ACTIVE_SET_ID)
      .order('id', { ascending: true })
      .range(offset, offset + 999);
    if (error) {
      console.warn(`[Live Static Sync] --dry-run DB read skipped: ${error.message}`);
      console.log(`[Live Static Sync] patch_label=${patchLabel} ddragon_version=${ddVersion}`);
      return;
    }
    if (!data || data.length === 0) break;
    existing.push(
      ...(data as Array<{
        id: string;
        entity_type: EntityType;
        name?: string;
        icon_url?: string;
        cost?: number;
      }>)
    );
    if (data.length < 1000) break;
  }

  const existingById = new Map(existing.map((r) => [r.id, r]));
  const cleanIdSet = new Set(nextEntities.map((e) => e.id));
  const entityTypes: EntityType[] = ['champion', 'trait', 'item', 'augment'];

  console.log(`[Live Static Sync] Dry-run DB Diff vs ${ACTIVE_SET_ID} (read-only via anon key):`);
  console.log(`  patch_label=${patchLabel}, ddragon_version=${ddVersion}`);
  for (const type of entityTypes) {
    const prevRows = existing.filter((r) => r.entity_type === type);
    const nextRows = nextEntities.filter((r) => r.entity_type === type);
    let added = 0;
    let updated = 0;
    let iconChanged = 0;
    for (const row of nextRows) {
      const prev = existingById.get(row.id);
      if (!prev) {
        added++;
      } else {
        const iconDiff = (prev.icon_url || '') !== (row.icon_url || '');
        const metaDiff = (prev.name || '') !== (row.name || '') || (prev.cost ?? 0) !== (row.cost ?? 0);
        if (iconDiff) iconChanged++;
        if (iconDiff || metaDiff) updated++;
      }
    }
    const stale = prevRows.filter(
      (r) => !cleanIdSet.has(r.id) || isSet18LeftoverRow(r, cleanIdSet)
    ).length;
    console.log(
      `  - ${type.padEnd(8)} : db=${prevRows.length} -> next=${nextRows.length} | add=${added}, update=${updated}, icon_changed=${iconChanged}, purge=${stale}`
    );
  }
  console.log('[Live Static Sync] Dry-run verification completed (0 DB writes).');
}

async function main(): Promise<void> {
  const equipmentOnly = process.argv.includes('--equipment-only');
  const generateOnly = process.argv.includes('--generate-only');
  const isDryRun = process.argv.includes('--dry-run');
  const setNum = SET_NUM;
  const isSet19 = setNum === '19';

  console.log(`[Live Static Sync] ====================================================`);
  console.log(`[Live Static Sync] Active Set: ${ACTIVE_SET_ID} (Set ${setNum}, Patch: ${DETECTED_PATCH})`);
  console.log(`[Live Static Sync] ====================================================`);

  if (isSet19 && (SET19_CATALOG_PATCH_SUMMARY.manualCount > 0 || SET19_GROUND_TRUTH_PATCH_SUMMARY.manualCount > 0)) {
    // Detection reports these for human review. Merged releases still sync their resolved fields.
    console.warn(
      `Unresolved manual patch changes: catalog=${SET19_CATALOG_PATCH_SUMMARY.unresolvedManualIds.join(',')} gt=${SET19_GROUND_TRUTH_PATCH_SUMMARY.unresolvedManualIds.join(',')}`
    );
  }

  let ddVersion = existingDDragonMap.version;
  if (isSet19) {
    try {
      const report = await buildDDragonSet19Map(buildSet19DDragonSeed());
      ddVersion = report.map.version;
      if (report.unmatchedChampions.length > 0) {
        throw new Error(`Data Dragon unmatched champions: ${report.unmatchedChampions.join(', ')}`);
      }
      if (!isDryRun) {
        const wrote = writeDDragonSet19MapFile(report.map);
        console.log(
          `[Live Static Sync] Data Dragon v${ddVersion}: champions=94/94, costDiffs=${report.costDiffs.length}, traitsUnmatched=${report.unmatchedTraits.length}, fileUpdated=${wrote}`
        );
      } else {
        console.log(
          `[Live Static Sync] Data Dragon v${ddVersion} verified: champions=94/94, costDiffs=${report.costDiffs.length}`
        );
      }
    } catch (err) {
      if (!isDryRun) throw err;
      console.warn(
        `[Live Static Sync] Data Dragon live fetch skipped in --dry-run (${err instanceof Error ? err.message : String(err)}); using committed v${ddVersion}.`
      );
    }
  }

  if (generateOnly) {
    console.log(`[Live Static Sync] --generate-only finished (patch_label=${DETECTED_PATCH}, ddragon_version=${ddVersion}).`);
    return;
  }

  const hasSupabaseCreds = !isDryRun && Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  );

  let hasNameEnColumn = false;
  if (hasSupabaseCreds) {
    hasNameEnColumn = await runDiagnosticProbe();
  } else if (!isDryRun) {
    console.log('[Live Static Sync] No service-role credentials found — running dry-run verification.');
  }

  const entityMap = new Map<string, StaticEntity>();
  let viRoot: CDragonRoot = {};
  let enRoot: CDragonRoot = {};
  let viChampions: CDragonChampion[] = [];
  let enChampions: CDragonChampion[] = [];
  let viTraits: CDragonTrait[] = [];
  let enTraits: CDragonTrait[] = [];
  let viSetData: CDragonSetData | undefined;
  let enSetData: CDragonSetData | undefined;
  let hasLiveSetData = false;

  if (!isSet19) {
    viRoot = await fetchJsonWithRetry(CDRAGON_VI_VN_URL, CDRAGON_FALLBACK_VI_URL, 'vi_vn.json');
    enRoot = await fetchJsonWithRetry(CDRAGON_EN_US_URL, CDRAGON_FALLBACK_EN_URL, 'en_us.json');

    console.log('[Live Static Sync] Downloaded both vi_vn.json and en_us.json payloads.');

    const targetMutator = `tftset${setNum}`;
    viSetData =
      viRoot.setData?.find((s) => s.mutator?.toLowerCase() === targetMutator) ||
      viRoot.setData?.find((s) => s.number === Number(setNum) && !s.mutator?.includes('_'));
    enSetData =
      enRoot.setData?.find((s) => s.mutator?.toLowerCase() === targetMutator) ||
      enRoot.setData?.find((s) => s.number === Number(setNum) && !s.mutator?.includes('_'));

    viChampions = viRoot.sets?.[setNum]?.champions || viSetData?.champions || [];
    enChampions = enRoot.sets?.[setNum]?.champions || enSetData?.champions || [];
    viTraits = viRoot.sets?.[setNum]?.traits || viSetData?.traits || [];
    enTraits = enRoot.sets?.[setNum]?.traits || enSetData?.traits || [];
    hasLiveSetData = viChampions.length > 0 && viTraits.length > 0;

    if (!hasLiveSetData) {
      throw new Error(`[Live Static Sync] Empty champions/traits for set ${ACTIVE_SET_ID}`);
    }
  }

  if (isSet19) {
    for (const ent of buildSet19StaticEntities(hasNameEnColumn)) {
      entityMap.set(ent.id, ent);
    }
  } else {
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

  // ── A. Process Traits (`entity_type: 'trait'`) ─────────────────────────────
  const traitByNormSuffix = new Map<string, { vi: string; en: string }>();
  const gtTraitById = new Map(SET19_TRAITS.map((tr) => [tr.id.toLowerCase(), tr]));

  for (const trait of viTraits) {
    const id = trait.apiName?.trim();
    if (!id || !trait.name) continue;
    const enTrait = enTraitMap.get(id);
    const gtTrait = isSet19 ? gtTraitById.get(id.toLowerCase()) : undefined;
    const nameVi = trait.name.trim();
    const nameEn = enTrait?.name?.trim() || gtTrait?.nameEn || nameVi;

    const suffix = id
      .toLowerCase()
      .replace(/^da_18_|^da_|^tft\d+_|18$/g, '')
      .replace(/[^a-z0-9]/g, '');
    if (suffix) traitByNormSuffix.set(suffix, { vi: nameVi, en: nameEn });

    const { descVi, descEn, breakpoints, traitEffects } = interpolateTraitPayload(trait, enTrait);
    const finalDescVi = descVi || gtTrait?.descriptionVi || '';
    const finalDescEn = descEn || gtTrait?.descriptionEn || finalDescVi;
    const finalBreakpoints = breakpoints.length > 0 ? breakpoints : gtTrait?.breakpoints || [];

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
        descriptionVi: finalDescVi,
        descriptionEn: finalDescEn,
        breakpoints: finalBreakpoints.length > 0 ? finalBreakpoints : undefined,
        traitEffects: traitEffects.length > 0 ? traitEffects : undefined,
      },
      mechanics: {
        type: 'standard',
        name_en: nameEn,
        desc_vi: finalDescVi,
        desc_en: finalDescEn,
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  if (isSet19) {
    let retainedTraits = 0;
    for (const tr of SET19_TRAITS) {
      if (entityMap.has(tr.id)) continue;
      retainedTraits++;
      const suffix = tr.id.toLowerCase().replace(/^tft19_/, '').replace(/[^a-z0-9]/g, '');
      if (suffix) traitByNormSuffix.set(suffix, { vi: tr.name, en: tr.nameEn });

      entityMap.set(tr.id, {
        id: tr.id,
        set_id: ACTIVE_SET_ID,
        entity_type: 'trait',
        name: tr.name,
        ...(hasNameEnColumn ? { name_en: tr.nameEn } : {}),
        icon_url: tr.iconUrl,
        cost: 0,
        traits: [tr.name],
        stats: {
          descriptionVi: tr.descriptionVi,
          descriptionEn: tr.descriptionEn,
          breakpoints: tr.breakpoints,
        },
        mechanics: {
          type: 'standard',
          name_en: tr.nameEn,
          desc_vi: tr.descriptionVi,
          desc_en: tr.descriptionEn,
        },
        updated_at: new Date().toISOString(),
      });
    }
    if (retainedTraits > 0 && viTraits.length > 0) {
      console.log(`[CDragon Sync] Retained ${retainedTraits} missing Set 19 traits from set19-ground-truth.ts.`);
    }
  }

  // ── B. Process Playable Champions (`entity_type: 'champion'`) ──────────────
  const gtChampById = new Map<string, Set19ChampionDef>();
  const gtChampByName = new Map<string, Set19ChampionDef>();
  for (const c of SET19_CHAMPIONS) {
    gtChampById.set(c.id.toLowerCase(), c);
    gtChampByName.set(c.nameEn.toLowerCase(), c);
  }

  for (const champ of viChampions) {
    const isBenchOnly = isSet19 && champ.cost >= 1 && champ.cost <= 5 &&
      (isSet19BenchOnlyUnit(champ.apiName) || isSet19BenchOnlyUnit(champ.name));
    if (!isPlayableSetChampion(champ, setNum) && !isBenchOnly) continue;

    const id = champ.apiName.trim();
    if (entityMap.has(id)) continue;

    const enChamp = enChampMap.get(id);
    const gtChamp = isSet19
      ? gtChampById.get(id.toLowerCase()) || gtChampByName.get((enChamp?.name || champ.name).trim().toLowerCase())
      : undefined;

    const nameVi = champ.name.trim();
    const nameEn = enChamp?.name?.trim() || gtChamp?.nameEn || nameVi;

    // Prefer `tileIcon` or `squareIcon` for authentic Set 19 portraits, falling back to `icon`
    const rawIcon =
      (champ.tileIcon && !champ.tileIcon.startsWith('{') ? champ.tileIcon : undefined) ||
      (champ.squareIcon && !champ.squareIcon.startsWith('{') ? champ.squareIcon : undefined) ||
      champ.icon;
    const iconUrl = sanitizeIconUrl(rawIcon);

    const baseHp = champ.stats?.hp ?? 650;
    const baseAd = champ.stats?.attackDamage ?? 50;
    const ability = buildStructuredAbility(champ, enChamp, iconUrl);
    const baseMechanic = resolveChampionMechanic(champ, ACTIVE_SET_ID, gtChamp);
    if (isBenchOnly) baseMechanic.bench_only = true;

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
        traits_en: enChamp?.traits?.map((t) => t.trim()) || gtChamp?.traitsEn || champ.traits.map((t) => t.trim()),
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  if (isSet19) {
    let retainedChamps = 0;
    for (const u of SET19_CHAMPIONS) {
      if (entityMap.has(u.id)) continue;
      retainedChamps++;
      const syntheticChamp: CDragonChampion = {
        apiName: u.id,
        name: u.name,
        cost: u.cost,
        traits: u.traits,
      };
      const baseMechanic = resolveChampionMechanic(syntheticChamp, ACTIVE_SET_ID, u);
      const st = u.stats;
      const ab = u.ability
        ? { ...u.ability, icon_url: u.ability.icon_url || u.icon }
        : undefined;
      const baseHp = st?.hp ?? 1000;
      const baseAd = st?.attackDamage ?? 50;

      entityMap.set(u.id, {
        id: u.id,
        set_id: ACTIVE_SET_ID,
        entity_type: 'champion',
        name: u.name,
        ...(hasNameEnColumn ? { name_en: u.nameEn } : {}),
        icon_url: u.icon,
        cost: u.cost,
        traits: u.traits,
        stats: {
          hp: baseHp,
          armor: st?.armor ?? 40,
          magicResist: st?.magicResist ?? 40,
          attackDamage: baseAd,
          attackSpeed: st?.attackSpeed ?? 0.75,
          range: st?.range ?? u.range ?? 1,
          initialMana: st?.initialMana ?? 0,
          maxMana: st?.maxMana ?? 80,
          ...(st?.critChance !== undefined ? { critChance: st.critChance } : {}),
          ...(st?.critMultiplier !== undefined
            ? { critMultiplier: st.critMultiplier }
            : {}),
          hpByStar: st?.hpByStar ?? [
            baseHp,
            Math.round(baseHp * 1.8),
            Math.round(baseHp * 3.24),
          ],
          adByStar: st?.adByStar ?? [
            baseAd,
            Math.round(baseAd * 1.5),
            Math.round(baseAd * 2.25),
          ],
          ...(ab ? { ability: ab } : {}),
          ...(ab?.description ? { descriptionVi: ab.description } : {}),
          ...(ab?.description_en || ab?.description
            ? { descriptionEn: ab.description_en || ab.description }
            : {}),
        },
        mechanics: {
          ...baseMechanic,
          name_en: u.nameEn,
          traits_en: u.traitsEn,
          ...(ab?.name_en || ab?.name
            ? { ability_name_en: ab.name_en || ab.name }
            : {}),
          ...(ab?.description ? { desc_vi: ab.description } : {}),
          ...(ab?.description_en || ab?.description
            ? { desc_en: ab.description_en || ab.description }
            : {}),
        },
        updated_at: new Date().toISOString(),
      });
    }
    if (retainedChamps > 0) {
      console.log(
        `[CDragon Sync] Populated ${retainedChamps} Set 19 champions with verified PBE stats & bilingual abilities from set19-ground-truth.ts.`
      );
    }
  }

  // ── C. Process Active Set Items (`entity_type: 'item'`) ────────────────────
  const activeSetItemIds =
    viSetData?.items && viSetData.items.length > 0
      ? Array.from(new Set([
          ...viSetData.items,
          ...(isSet19 ? (viRoot.items || [])
            .filter((it) => it.apiName && isSet19SpecialItem(it.apiName, it.name, enItemMap.get(it.apiName)?.name))
            .map((it) => it.apiName) : []),
        ]))
      : isSet19
      ? Array.from(
          new Set<string>([
            ...SET19_CANONICAL_COMPONENTS,
            ...SET19_CANONICAL_CRAFTABLE_AND_TACTICIAN,
            ...SET19_CANONICAL_ARTIFACTS,
            ...SET19_CANONICAL_SUPPORT_ITEMS,
            ...(viRoot.items || [])
              .filter(
                (it) =>
                  it.apiName &&
                  (/^TFT5_Item_.*Radiant$/i.test(it.apiName) ||
                    /^TFT19_Item_/i.test(it.apiName) ||
                    isSet19SpecialItem(it.apiName, it.name, enItemMap.get(it.apiName)?.name))
              )
              .map((it) => it.apiName),
          ])
        )
      : [];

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
      (id.includes('Consumable') && !isSet19SpecialItem(id, viItem.name, enItem?.name)) ||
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
      id.includes('_Augment_') ||
      (isSet19 && (/^DA_/i.test(id) || /^TFT18_/i.test(id) || /Storyweaver/i.test(id)))
    ) {
      continue;
    }

    let category: ItemCategory | null = null;

    if (setNum === '18') {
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
    } else if (isSet19) {
      if (/prismatic.?crownguard/i.test(`${id} ${enItem?.name || ''}`) || /Vương Miện Hoàng Gia Lăng Kính/i.test(viItem.name)) {
        category = 'radiant';
      } else if (isSet19SpecialItem(id, viItem.name, enItem?.name)) {
        category = 'special';
      } else if (SET19_CANONICAL_COMPONENTS.has(id) || tags.includes('component')) {
        category = 'component';
      } else if (tags.includes('{ebcd1bac}') || (id.startsWith('TFT19_') && id.includes('Emblem'))) {
        category = 'emblem';
      } else if (
        SET19_CANONICAL_ARTIFACTS.has(id) ||
        tags.includes('{44ace175}') ||
        id.startsWith('TFT19_Item_Artifact_')
      ) {
        category = 'artifact';
      } else if (
        /^TFT5_Item_.*Radiant$/i.test(id) ||
        tags.includes('{6ef5c598}')
      ) {
        if (/Potion|Radiantize|Chest/i.test(id)) continue;
        category = 'radiant';
      } else if (
        SET19_CANONICAL_SUPPORT_ITEMS.has(id) ||
        tags.includes('{27557a09}')
      ) {
        category = 'support';
      } else if (
        SET19_CANONICAL_CRAFTABLE_AND_TACTICIAN.has(id) ||
        comp.length === 2
      ) {
        category = 'craftable';
      }
    } else {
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

    if (category === 'emblem' && !descVi) {
      const embTraitSlug = id
        .toLowerCase()
        .replace(/^da_18_emblem|^tft\d+_item_|emblemitem$|emblem$/g, '')
        .replace(/[^a-z0-9]/g, '');
      const matchedTrait = traitByNormSuffix.get(embTraitSlug);
      const trVi = matchedTrait?.vi || nameVi.replace(/^Ấn\s+/i, '').trim();
      const trEn = matchedTrait?.en || nameEn.replace(/\s*Emblem$/i, '').trim();
      descVi = `Người mang nhận thêm Tộc/Hệ ${trVi}.`;
      descEn = `The holder gains the ${trEn} trait.`;
    }

    let statBonuses = extractStatBonusesVi(sourceEffects);

    // Patch Set 19 reworked core items (`Crownguard`, `RabadonsDeathcap`, `BlueBuff`)
    const reworked = isSet19 ? SET19_REWORKED_ITEMS[id] : undefined;
    if (reworked) {
      descVi = reworked.descriptionVi;
      descEn = reworked.descriptionEn;
      if (reworked.statBonusesVi.length > 0) {
        statBonuses = reworked.statBonusesVi;
      }
    }

    const topHolders =
      isSet19 && category !== 'component'
        ? computeSet19ItemTopHolders(id, {
            category,
            nameVi: reworked ? reworked.nameVi : nameVi,
            nameEn: reworked ? reworked.nameEn : nameEn,
            descVi,
          })
        : [];

    const rawIconUrl = sanitizeIconUrl(viItem.icon);
    const embVis = isSet19 && category === 'emblem' ? getSet19EmblemVisual(id, nameVi) : null;
    const isProxyEmblem = isSet19 && category === 'emblem' && (!viItem.icon || isProxySet18EmblemUrl(rawIconUrl));
    const finalIconUrl = isProxyEmblem && embVis ? embVis.traitIconUrl : rawIconUrl;

    const itemStats = {
      descriptionVi: descVi,
      descriptionEn: descEn,
      statBonuses: statBonuses.length > 0 ? statBonuses : undefined,
      ...(topHolders.length > 0 ? { top_relations: topHolders } : {}),
    } as Partial<ChampionStats>;

    const itemMechanics = {
      type: 'standard',
      name_en: reworked ? reworked.nameEn : nameEn,
      desc_vi: descVi,
      desc_en: descEn,
      category,
      composition,
      associated_traits: (viItem.associatedTraits || []).filter((t) => !t.startsWith('{')),
      ...(isProxyEmblem && embVis
        ? {
            is_composite_emblem: true,
            trait_id: embVis.traitId,
            trait_icon_url: embVis.traitIconUrl,
            base_component_id: embVis.baseComponentId,
            accent_type: embVis.accentType,
          }
        : {}),
      ...(topHolders.length > 0 ? { top_relations: topHolders } : {}),
    } as unknown as ChampionMechanic;

    const entity: StaticEntity = {
      id,
      set_id: ACTIVE_SET_ID,
      entity_type: 'item',
      name: reworked ? reworked.nameVi : nameVi,
      ...(hasNameEnColumn ? { name_en: reworked ? reworked.nameEn : nameEn } : {}),
      icon_url: finalIconUrl,
      cost: 0,
      traits: (viItem.associatedTraits || []).filter((t) => !t.startsWith('{')),
      stats: itemStats,
      mechanics: itemMechanics,
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  // Ensure ALL 16 Set 19 Emblems (`SET19_EMBLEMS`) are populated with authentic Set 19 Trait icons
  // (never Set 18 spatula PNGs) and deterministic Top 3 Champion Holders (`top_relations`).
  if (isSet19) {
    let seededEmblemCount = 0;
    for (const emb of SET19_EMBLEMS) {
      if (entityMap.has(emb.id)) continue;
      seededEmblemCount++;
      const topHolders = computeSet19ItemTopHolders(emb.id, {
        category: 'emblem',
        traitId: emb.traitId,
        nameVi: emb.name,
        nameEn: emb.nameEn,
        descVi: emb.descriptionVi,
      });
      entityMap.set(emb.id, {
        id: emb.id,
        set_id: ACTIVE_SET_ID,
        entity_type: 'item',
        name: emb.name,
        ...(hasNameEnColumn ? { name_en: emb.nameEn } : {}),
        icon_url: emb.traitIconUrl,
        cost: 0,
        traits: [emb.traitVi],
        stats: {
          descriptionVi: emb.descriptionVi,
          descriptionEn: emb.descriptionEn,
          top_relations: topHolders,
        } as Partial<ChampionStats>,
        mechanics: {
          type: 'standard',
          name_en: emb.nameEn,
          desc_vi: emb.descriptionVi,
          desc_en: emb.descriptionEn,
          category: 'emblem',
          composition: emb.composition,
          associated_traits: [emb.traitId],
          is_composite_emblem: emb.isCompositeEmblem,
          trait_id: emb.traitId,
          trait_icon_url: emb.traitIconUrl,
          base_component_id: emb.baseComponentId,
          accent_type: emb.accentType,
          top_relations: topHolders,
        } as unknown as ChampionMechanic,
        updated_at: new Date().toISOString(),
      });
    }
    if (seededEmblemCount > 0) {
      console.log(`[CDragon Sync] Seeded ${seededEmblemCount} Set 19 craftable Emblems with Set 19 Trait icons & top_relations.`);
    }
  }

  // ── D. Process Active Set Augments (`entity_type: 'augment'`) ──────────────
  const activeAugmentIds: string[] = (
    viSetData?.augments && viSetData.augments.length > 0
      ? viSetData.augments
      : isSet19
      ? (viRoot.items || [])
          .filter(
            (it) =>
              it.apiName &&
              /^TFT(?:10|19)?_Augment_/i.test(it.apiName) &&
              !it.apiName.endsWith('HR') &&
              !it.apiName.endsWith('_HR') &&
              !/_Set\d+$/i.test(it.apiName) &&
              !/_PAIRS$/i.test(it.apiName) &&
              !/Consumable|SkipOption|GlamourItemTier|Dummy|Debug|_Item$/i.test(it.apiName) &&
              !(it.icon || '').toLowerCase().includes('missing') &&
              !(it.icon || '').toLowerCase().includes('unusableslot') &&
              !(it.icon || '').toLowerCase().includes('set18_mechanicicon')
          )
          .map((it) => it.apiName)
      : []
  ).sort((a, b) => getAugmentIdPriority(b) - getAugmentIdPriority(a) || a.localeCompare(b));

  // Collect Set 18 native `DA_*` augment Vietnamese names (Set 18 only)
  const daAugmentViNames = new Set<string>();
  if (!isSet19) {
    for (const rawId of activeAugmentIds) {
      if (!rawId.startsWith('DA_')) continue;
      const it = viItemMap.get(rawId);
      if (it?.name && it.name !== 'null') {
        const cleanDaName = interpolateCDragonText(it.name, it.effects, 'vi').toLowerCase();
        if (cleanDaName) daAugmentViNames.add(cleanDaName);
      }
    }
  }

  const gtAugByName = new Map(SET19_AUGMENTS.map((a) => [a.name.toLowerCase(), a]));
  const gtAugByEnName = new Map(SET19_AUGMENTS.map((a) => [a.nameEn.toLowerCase(), a]));
  const seenNormalizedApi = new Set<string>();
  const seenNameEnTier = new Set<string>();

  for (const rawId of activeAugmentIds) {
    const id = rawId.trim();
    if (id.endsWith('HR') || id.endsWith('_HR')) continue;
    if (isSet19 && (/^DA_/i.test(id) || /^TFT18_/i.test(id) || /_Set\d+$/i.test(id) || /_PAIRS$/i.test(id))) {
      continue;
    }

    const viAug = viItemMap.get(id);
    if (!viAug || !viAug.name || viAug.name === 'null') continue;

    const nameVi = interpolateCDragonText(viAug.name, viAug.effects, 'vi');
    if (!nameVi || nameVi.toLowerCase().startsWith('tft_')) continue;
    if (!isSet19 && !id.startsWith('DA_') && daAugmentViNames.has(nameVi.toLowerCase())) {
      continue;
    }

    const enAug = enItemMap.get(id);
    const nameEn = interpolateCDragonText(enAug?.name || viAug.name, viAug.effects, 'en') || nameVi;

    const descVi = interpolateCDragonText(viAug.desc, viAug.effects, 'vi') || nameVi;
    const descEn = interpolateCDragonText(enAug?.desc ?? viAug.desc, viAug.effects, 'en') || descVi || nameEn;

    const stageTags: string[] = [];
    for (const tg of viAug.tags || []) {
      const decoded = AUGMENT_TAG_DECODE[tg.toLowerCase()];
      if (decoded && !stageTags.includes(decoded)) {
        stageTags.push(decoded);
      }
    }

    const rarity: 'silver' | 'gold' | 'prismatic' | undefined = stageTags.includes('prismatic')
      ? 'prismatic'
      : stageTags.includes('gold')
      ? 'gold'
      : stageTags.includes('silver')
      ? 'silver'
      : undefined;

    const gtMatch = isSet19
      ? gtAugByEnName.get(nameEn.toLowerCase()) ?? gtAugByName.get(nameVi.toLowerCase())
      : undefined;
    if (isSet19 && !gtMatch && !rarity && !descVi) continue;

    // Deduplicate Set 19 evergreen augments on normalized `(apiName)` and `(name_en + tier)`
    // while preserving genuinely distinct EN augments (`Blank Slate` vs `Firesale`, `Spellblades` vs `Spellsword`).
    if (isSet19) {
      const normApi = normalizeAugmentApiName(id);
      const enTierKey = `${nameEn.trim().toLowerCase()}::${(rarity || '').toLowerCase()}`;
      if (seenNormalizedApi.has(normApi) || seenNameEnTier.has(enTierKey)) {
        continue;
      }
      seenNormalizedApi.add(normApi);
      seenNameEnTier.add(enTierKey);
    }

    const isPrismaticQuest = Boolean(
      gtMatch?.isPrismaticQuest || /^TFT19_Augment_.*PrismaticTour$/i.test(id)
    );
    const isHeroAugment = Boolean(
      gtMatch?.isHeroAugment || SET19_HERO_AUGMENT_IDS.has(id.toLowerCase())
    );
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
        ...(rarity ? { rarity } : {}),
        ...(isPrismaticQuest ? { is_prismatic_quest: true, isPrismaticQuest: true } : {}),
        ...(isHeroAugment ? { is_hero_augment: true, isHeroAugment: true } : {}),
        stage_tags: stageTags.length > 0 ? stageTags : undefined,
        associated_traits: assocTraits.length > 0 ? assocTraits : undefined,
      },
      updated_at: new Date().toISOString(),
    };

    entityMap.set(id, entity);
  }

  // Merge verified Set 19 Prismatic Quests, 6 Hero Augments & key Set 19 Augments,
  // evicting any colliding evergreen rows (`TFT_Augment_TheBaronsLair` vs `TFT19_Augment_HangOBaRon`).
  if (isSet19) {
    for (const aug of SET19_AUGMENTS) {
      const augNormApi = normalizeAugmentApiName(aug.id);
      const augNameEnLower = aug.nameEn.trim().toLowerCase();
      const augNameViLower = aug.name.trim().toLowerCase();

      for (const [existingId, existingEnt] of Array.from(entityMap.entries())) {
        if (existingEnt.entity_type !== 'augment' || existingId === aug.id) continue;
        const exNormApi = normalizeAugmentApiName(existingId);
        const exNameEn = (existingEnt.mechanics?.name_en || existingEnt.name_en || '').trim().toLowerCase();
        const exNameVi = (existingEnt.name || '').trim().toLowerCase();
        const exTier = (existingEnt.mechanics?.rarity || '').trim().toLowerCase();

        if (
          exNormApi === augNormApi ||
          (exNameEn === augNameEnLower && (!exTier || exTier === aug.tier)) ||
          (exNameVi === augNameViLower && exNameEn === augNameEnLower)
        ) {
          entityMap.delete(existingId);
        }
      }

      if (entityMap.has(aug.id)) continue;
      entityMap.set(aug.id, {
        id: aug.id,
        set_id: ACTIVE_SET_ID,
        entity_type: 'augment',
        name: aug.name,
        ...(hasNameEnColumn ? { name_en: aug.nameEn } : {}),
        icon_url: aug.iconUrl,
        cost: 0,
        traits: [],
        stats: {
          descriptionVi: aug.descriptionVi,
          descriptionEn: aug.descriptionEn,
        },
        mechanics: {
          type: 'standard',
          name_en: aug.nameEn,
          desc_vi: aug.descriptionVi,
          desc_en: aug.descriptionEn,
          rarity: aug.tier,
          stage_tags: [aug.tier],
          ...(aug.isPrismaticQuest ? { is_prismatic_quest: true, isPrismaticQuest: true } : {}),
          ...(aug.isHeroAugment ? { is_hero_augment: true, isHeroAugment: true } : {}),
        },
        updated_at: new Date().toISOString(),
      });
    }
  }
  } // end legacy (non-Set-19) CommunityDragon path

  // ── E. Zero-Leak Pre-Flight Check & Dry-Run Diff ─────────────────────────
  const deduplicatedEntities = Array.from(entityMap.values());

  const leakDiagnostics: string[] = [];

  const seenChampAbilityDescs = new Map<string, string>();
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
    if (/Hộ Thể Tiên Phong|Tuyệt Kỹ Xạ Kích|Bùng Nổ Bí Thuật/i.test(serialized)) {
      leakDiagnostics.push(`[Fabricated AI Template] ${ent.entity_type}:${ent.id}`);
    }
    if (/\.(tex|dds)(\?|"|$)/i.test(ent.icon_url)) {
      leakDiagnostics.push(`[Broken .tex/.dds] ${ent.entity_type}:${ent.id} -> ${ent.icon_url}`);
    }
    if (isSet19 && isProxySet18EmblemUrl(ent.icon_url)) {
      leakDiagnostics.push(`[Set 18 Emblem Proxy Leak] ${ent.entity_type}:${ent.id} -> ${ent.icon_url}`);
    }
    if (isSet19 && ent.entity_type === 'champion') {
      const ab = ent.stats?.ability as ChampionAbility | undefined;
      if (!ab || !ab.name || !ab.description) {
        leakDiagnostics.push(`[Missing Champion Ability] ${ent.id}`);
      } else {
        const keyDesc = (ab.description_en || ab.description).trim().toLowerCase();
        const prevId = seenChampAbilityDescs.get(keyDesc);
        if (prevId && prevId !== ent.id) {
          leakDiagnostics.push(`[Duplicate Champion Ability] ${ent.id} duplicates ${prevId}`);
        } else {
          seenChampAbilityDescs.set(keyDesc, ent.id);
        }
      }
      if (!ent.stats?.hp || ent.stats.hp <= 0) {
        leakDiagnostics.push(`[Missing Champion HP] ${ent.id}`);
      }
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
    special: 0,
  };
  for (const it of itemsList) {
    const cat = it.mechanics.category;
    if (cat) itemByCategory[cat]++;
  }

  console.log(`[Live Static Sync] Verified ${deduplicatedEntities.length} clean entities (0 leaked @...@/{...} tokens, 0 .tex/.dds URLs):`);
  console.log(`  - Champions : ${champsCount}`);
  console.log(`  - Traits    : ${traitsCount}`);
  console.log(`  - Items     : ${itemsList.length} (component=${itemByCategory.component}, craftable=${itemByCategory.craftable}, emblem=${itemByCategory.emblem}, artifact=${itemByCategory.artifact}, radiant=${itemByCategory.radiant}, support=${itemByCategory.support}, special=${itemByCategory.special})`);
  console.log(`  - Augments  : ${augsCount}`);

  if (isDryRun || !hasSupabaseCreds) {
    await printDryRunDiff(deduplicatedEntities, ddVersion, DETECTED_PATCH);
    return;
  }

  // ── F. Upsert Clean Catalog & Purge Stale Garbage Rows ─────────────────────
  const admin = getSupabaseAdmin();
  const rowsToPublish = equipmentOnly ? itemsList : deduplicatedEntities;
  const batches = chunkArray(rowsToPublish, BATCH_SIZE);
  let upsertedCount = 0;

  console.log(`[Live Static Sync] Upserting ${batches.length} batches (${BATCH_SIZE} rows/batch)...`);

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
        console.warn(`[Live Static Sync] Batch ${i + 1}/${batches.length} retry ${attempt}/${MAX_RETRIES} (HTTP ${status}): ${error.message}`);
        await new Promise((res) => setTimeout(res, attempt * 1000));
      } else {
        throw new Error(`Batch ${i + 1} failed after ${MAX_RETRIES} attempts: ${error.message}`);
      }
    }

    upsertedCount += batch.length;
    console.log(`[Live Static Sync] Batch ${i + 1}/${batches.length} upserted (${upsertedCount}/${rowsToPublish.length}).`);
  }

  if (equipmentOnly) {
    const expected = new Map(itemsList.map((item) => [item.id, item]));
    const { data, error } = await admin.from('static_entities')
      .select('id,icon_url').eq('set_id', ACTIVE_SET_ID).eq('entity_type', 'item')
      .in('id', [...expected.keys()]);
    if (error || data?.length !== expected.size || data.some((item) => item.icon_url !== expected.get(item.id)?.icon_url)) {
      throw new Error(`Equipment verification failed: ${error?.message ?? 'IDs or artwork differ from publication'}`);
    }
    console.log(`[Equipment] Verified ${data.length} published rows.`);
    return;
  }

  // Paginate through all existing rows for ACTIVE_SET_ID and purge stale garbage + Set 18 leftovers
  const cleanIdSet = new Set<string>(deduplicatedEntities.map((e) => e.id));
  const existingRows: Array<{ id: string; name?: string; icon_url?: string }> = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await admin
      .from('static_entities')
      .select('id, name, icon_url')
      .eq('set_id', ACTIVE_SET_ID)
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Failed scanning existing static_entities for stale cleanup: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const row of data as Array<{ id: string; name?: string; icon_url?: string }>) {
      if (row.id) existingRows.push(row);
    }

    if (data.length < pageSize) break;
    offset += pageSize;
  }

  const set18PurgeIds = existingRows
    .filter((r) => isSet18LeftoverRow(r, cleanIdSet))
    .map((r) => r.id);
  const staleIds = Array.from(
    new Set([
      ...existingRows.filter((r) => !cleanIdSet.has(r.id)).map((r) => r.id),
      ...set18PurgeIds,
    ])
  );

  if (staleIds.length > 0) {
    console.log(
      `[Live Static Sync] Purging ${staleIds.length} stale/Set 18 leftover static_entities rows for ${ACTIVE_SET_ID} (Set 18 flagged: ${set18PurgeIds.length})...`
    );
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
    console.log(`[Live Static Sync] Purged ${staleIds.length} stale/Set 18 rows cleanly.`);
  } else {
    console.log('[Live Static Sync] 0 stale or Set 18 leftover rows found in static_entities.');
  }

  const { count: finalCount } = await admin
    .from('static_entities')
    .select('id', { count: 'exact', head: true })
    .eq('set_id', ACTIVE_SET_ID);

  console.log(`[Live Static Sync] COMPLETE: ${finalCount ?? upsertedCount} clean rows live in public.static_entities for ${ACTIVE_SET_ID}.`);

  const nowIso = new Date().toISOString();
  await upsertSystemSyncStatus({
    job_name: 'live_static_sync',
    active_set_id: ACTIVE_SET_ID,
    detected_patch: DETECTED_PATCH,
    status: 'ok',
    last_success_at: nowIso,
    last_run_at: nowIso,
    summary: {
      ddragon_version: ddVersion,
      patch_label: DETECTED_PATCH,
      applied_changes: SET19_CATALOG_PATCH_SUMMARY.appliedCount,
      already_applied_changes: SET19_CATALOG_PATCH_SUMMARY.alreadyAppliedCount,
      manual_changes: SET19_CATALOG_PATCH_SUMMARY.manualCount,
      display_only_changes: SET19_CATALOG_PATCH_SUMMARY.displayOnlyCount,
      champions: champsCount,
      items: itemsList.length,
      traits: traitsCount,
      augments: augsCount,
    },
  });
}

main().catch(async (err) => {
  console.error('[Live Static Sync Fatal Error]', err);
  const hasSupabaseCreds = !process.argv.includes('--dry-run') && !process.argv.includes('--equipment-only') && !process.argv.includes('--generate-only') && Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  );
  if (hasSupabaseCreds) {
    try {
      await upsertSystemSyncStatus({
        job_name: 'live_static_sync',
        active_set_id: ACTIVE_SET_ID,
        detected_patch: DETECTED_PATCH,
        status: 'error',
        last_run_at: new Date().toISOString(),
        summary: {
          error: err instanceof Error ? err.message : String(err),
        },
      });
    } catch {
      // Best-effort status reporting only
    }
  }
  process.exit(1);
});
