/**
 * TFT Tool — Champion Stats & Bilingual (VI/EN) Ability Parser
 *
 * Parses `static_entities.stats` into full 1★/2★/3★ combat stats and clean
 * localized ability descriptions + scaling values. Supports:
 * 1. Pre-structured `ChampionAbility` objects in `stats.ability`
 * 2. Raw CommunityDragon `ability: { name, nameEn, desc, descEn, icon, variables }` payloads
 *    (stripping HTML/XML/keyword/hash tokens and resolving `@Variable@` into 1★/2★/3★ arrays)
 * 3. Enrichment fallback via `TFT18_CODEX_CHAMPIONS` & `TFT18_ABILITY_BY_CHAMPION_KEY`
 *    for seed-only or legacy DB rows
 */

import {
  StaticEntity,
  SupportedLanguage,
  ChampionAbility,
  ChampionAbilityScaling,
  RawCDragonAbility,
  RawAbilityVariable,
} from '@/types/tft';
import {
  TFT18_ABILITY_BY_CHAMPION_KEY,
  TFT18_CHAMPION_NAME_EN_BY_ID,
  TFT18_CODEX_CHAMPIONS,
} from '@/lib/data/tft18-codex';
import { SET19_CHAMPIONS, getSet19ChampionTelemetry } from './set19-ground-truth';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';

const set19PortraitFallbacks = new Set(SET19_CHAMPIONS.map((champion) => champion.icon));

export interface ParsedChampionTelemetry {
  hpByStar: [number, number, number];
  adByStar: [number, number, number];
  manaStart: number;
  manaMax: number;
  armor: number;
  magicResist: number;
  attackSpeed: number;
  range: number;
  ability: ChampionAbility;
}

const VARIABLE_LABEL_VI: Record<string, string> = {
  damage: 'Sát thương kỹ năng',
  magicdamage: 'Sát thương phép',
  physicaldamage: 'Sát thương vật lý',
  truedamage: 'Sát thương chuẩn',
  modifieddamage: 'Tổng sát thương kỹ năng',
  totaldamage: 'Tổng sát thương',
  shield: 'Giá trị Lá Chắn',
  modifiedshield: 'Lá chắn tạo thành',
  heal: 'Lượng hồi máu',
  modifiedheal: 'Máu hồi phục',
  healing: 'Hồi phục',
  duration: 'Thời gian hiệu lực (giây)',
  stunduration: 'Thời gian làm choáng (giây)',
  attackspeed: 'Tốc độ đánh nhận thêm (%)',
  percentad: 'Tỉ lệ SMCK (%)',
  adpercent: 'Tỉ lệ SMCK (%)',
  numtargets: 'Số mục tiêu tác động',
  arrows: 'Số đạn / mũi tên',
};

const VARIABLE_LABEL_EN: Record<string, string> = {
  damage: 'Ability Damage',
  magicdamage: 'Magic Damage',
  physicaldamage: 'Physical Damage',
  truedamage: 'True Damage',
  modifieddamage: 'Total Ability Damage',
  totaldamage: 'Total Damage',
  shield: 'Shield',
  modifiedshield: 'Modified Shield',
  heal: 'Heal',
  modifiedheal: 'Modified Heal',
  healing: 'Healing',
  duration: 'Duration (s)',
  stunduration: 'Stun Duration (s)',
  attackspeed: 'Bonus Attack Speed (%)',
  percentad: 'AD Ratio (%)',
  adpercent: 'AD Ratio (%)',
  numtargets: 'Targets',
  arrows: 'Projectiles / Arrows',
};

const KEYWORD_EXPANSIONS_VI: Record<string, string> = {
  '{{tft_keyword_precision}}':
    'Chuẩn Xác: Kỹ năng có thể chí mạng. Nếu kỹ năng vốn đã có thể chí mạng, nhận thêm Sát Thương Chí Mạng.',
  '{{tft_keyword_wound}}': 'Vết Thương Sâu: Giảm 33% lượng hồi máu nhận được.',
  '{{tft_keyword_burn}}':
    'Thiêu Đốt: Gây sát thương chuẩn bằng 1% Máu tối đa của mục tiêu mỗi giây.',
  '{{tft_keyword_chill}}': 'Tê Tái: Giảm 20% Tốc Độ Đánh.',
};

const KEYWORD_EXPANSIONS_EN: Record<string, string> = {
  '{{tft_keyword_precision}}':
    "Precision: Abilities can critically strike. If the holder's abilities can already critically strike, gain bonus Critical Strike Damage instead.",
  '{{tft_keyword_wound}}': 'Wound: Reduces healing received by 33%.',
  '{{tft_keyword_burn}}':
    "Burn: Deals 1% of the target's max Health as true damage every second.",
  '{{tft_keyword_chill}}': 'Chill: Reduces Attack Speed by 20%.',
};

function fnv1aHash(name: string): string {
  const lower = name.trim().toLowerCase();
  let hash = 0x811c9dc5;
  for (let i = 0; i < lower.length; i++) {
    hash ^= lower.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `{${hash.toString(16).padStart(8, '0')}}`;
}

function foldUnicode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

const CODEX_SLUG_ALIASES: Record<string, string> = {
  pebbles: 'sentry',
  mamabeak: 'crimsonraptor',
  raptor: 'crimsonraptor',
  luxblackthorn: 'lux',
  luxblossom: 'lux',
  luxcoven: 'lux',
  luxelderwood: 'lux',
  luxfae: 'lux',
  luxinferno: 'lux',
  luxmoonbeam: 'lux',
  luxlunar: 'lux',
  luxprimal: 'lux',
  luxsunbeam: 'lux',
  luxsolar: 'lux',
  gnarbig: 'gnar',
  gnarsmall: 'gnar',
};

function normalizeChampionLookupKey(str: string): string {
  if (!str) return '';
  const cleaned = str
    .trim()
    .toLowerCase()
    .replace(/^da_\d+_/, '')
    .replace(/^tft\d+_/, '')
    .replace(/^da_/, '')
    .replace(/^tft_/, '')
    .replace(/(?:\d+)?_(?:ap|ad|base)$/i, '')
    .replace(/^([a-z]+)\d+_/i, '$1_')
    .replace(/small$|big$/i, '')
    .replace(/\d+$/, '');
  const folded = foldUnicode(cleaned).replace(/[^a-z0-9]/g, '');
  return CODEX_SLUG_ALIASES[folded] || folded;
}

const CODEX_CHAMPION_BY_KEY: Map<string, StaticEntity> = (() => {
  const map = new Map<string, StaticEntity>();
  const register = (key: string | undefined, champ: StaticEntity) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, champ);
  };

  for (const champ of TFT18_CODEX_CHAMPIONS) {
    register(champ.id, champ);
    register(champ.id.toLowerCase(), champ);
    register(normalizeChampionLookupKey(champ.id), champ);

    if (champ.name) {
      register(champ.name.toLowerCase(), champ);
      const foldedVi = foldUnicode(champ.name.toLowerCase()).replace(/[^a-z0-9]/g, '');
      register(foldedVi, champ);
      register(normalizeChampionLookupKey(champ.name), champ);
    }

    const enName =
      TFT18_CHAMPION_NAME_EN_BY_ID[champ.id] ||
      TFT18_CHAMPION_NAME_EN_BY_ID[champ.id.toLowerCase()];
    if (enName) {
      register(enName.toLowerCase(), champ);
      const foldedEn = foldUnicode(enName.toLowerCase()).replace(/[^a-z0-9]/g, '');
      register(foldedEn, champ);
      register(normalizeChampionLookupKey(enName), champ);
    }
  }

  return map;
})();

function findCodexChampion(champion: StaticEntity): StaticEntity | undefined {
  const candidates = [
    champion.id,
    champion.id?.toLowerCase(),
    champion.name?.toLowerCase(),
    champion.name ? foldUnicode(champion.name.toLowerCase()).replace(/[^a-z0-9]/g, '') : '',
    champion.name_en?.toLowerCase(),
    champion.mechanics?.name_en?.toLowerCase(),
    champion.id ? normalizeChampionLookupKey(champion.id) : '',
    champion.name ? normalizeChampionLookupKey(champion.name) : '',
    champion.name_en ? normalizeChampionLookupKey(champion.name_en) : '',
    champion.mechanics?.name_en
      ? normalizeChampionLookupKey(champion.mechanics.name_en)
      : '',
  ];

  for (const key of candidates) {
    if (!key) continue;
    const hit = CODEX_CHAMPION_BY_KEY.get(key);
    if (hit) {
      if (champion.set_id && champion.set_id.toUpperCase() !== hit.set_id.toUpperCase()) {
        return undefined;
      }
      return hit;
    }
  }

  return undefined;
}

function sanitizeAbilityText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw
    .replace(/\\r\\n|\\n|\\r/g, ' ')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u200b/g, '')
    .replace(/<rules>[^<]*@TFTUnitProperty[^<]*<\/rules>/gi, '')
    .replace(/%i:[^%\s]+%/gi, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/@[^@\n]+@%?/g, '');

  while (/\{[^{}\n]*\}/.test(text)) {
    text = text.replace(/\{[^{}\n]*\}/g, '');
  }

  return text
    .replace(/[{}]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\[\s*\]/g, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatStarTuple(values: number[], isPercent = false): string {
  // CommunityDragon `value` arrays are typically 7-element [0, 1★, 2★, 3★, 4★...] or 3-element [1★, 2★, 3★]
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
    return isPercent ? `${Math.round(values[0] * 100)}%` : `${Math.round(values[0] * 100) / 100}`;
  }

  const fmt = (v: number): string => {
    const scaled = isPercent && Math.abs(v) <= 5 ? v * 100 : v;
    const rounded = Number.isInteger(scaled) ? scaled : Math.round(scaled * 10) / 10;
    return isPercent ? `${rounded}%` : `${rounded}`;
  };

  if (s1 === s2 && s2 === s3) {
    return fmt(s1);
  }
  return `${fmt(s1)} / ${fmt(s2)} / ${fmt(s3)}`;
}

function cleanCDragonDesc(
  rawDesc: string,
  variables: RawAbilityVariable[] = [],
  lang: SupportedLanguage = 'vi'
): { cleanText: string; extractedScalings: ChampionAbilityScaling[] } {
  const varMap = new Map<string, number[]>();
  const extractedScalings: ChampionAbilityScaling[] = [];
  const labelDict = lang === 'en' ? VARIABLE_LABEL_EN : VARIABLE_LABEL_VI;

  for (const v of variables) {
    if (!v.name || !Array.isArray(v.value) || v.value.length === 0) continue;
    const keyLower = v.name.toLowerCase();
    varMap.set(keyLower, v.value);
    varMap.set(fnv1aHash(keyLower), v.value);

    // Skip opaque hash or formula variable names from human-readable scaling rows
    if (v.name.startsWith('{') || v.name.includes('@')) continue;

    // Check if non-zero meaningful variable
    const hasNonZero = v.value.slice(0, 4).some((n) => typeof n === 'number' && Math.abs(n) > 0.001);
    if (!hasNonZero) continue;

    const isPct = keyLower.includes('percent') || keyLower.includes('pct');
    const friendlyLabel =
      labelDict[keyLower] ||
      v.name
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (ch) => ch.toUpperCase())
        .trim();

    if (extractedScalings.length < 5) {
      extractedScalings.push({
        label: friendlyLabel,
        values: formatStarTuple(v.value, isPct),
      });
    }
  }

  const keywordDict = lang === 'en' ? KEYWORD_EXPANSIONS_EN : KEYWORD_EXPANSIONS_VI;

  let text = rawDesc
    .replace(/\\r\\n|\\n|\\r/g, ' ')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<rules>[^<]*@TFTUnitProperty[^<]*<\/rules>/gi, '')
    .replace(/%i:[^%\s]+%/gi, '')
    .replace(/\{\{([^}]+)\}\}/g, (match) => keywordDict[match.toLowerCase()] || '');

  // Replace @VarName*100@ or @VarName@ or @{hash}*100@ tokens before tag stripping
  text = text.replace(/@([^@\n]+?)@(%?)/g, (fullMatch, innerExpr: string, trailingPct: string) => {
    if (fullMatch.includes('TFTUnitProperty')) return '';
    const parsed = /^([A-Za-z0-9_{}]+)(?:\*([0-9.]+))?$/.exec(innerExpr.trim());
    if (!parsed) return '';

    const rawVarName = parsed[1];
    const multFactor = parsed[2] ? Number(parsed[2]) : undefined;
    const lower = rawVarName.toLowerCase();
    const stripped = lower.replace(/^(?:modified|tooltip|total|base)/, '');

    const arr =
      varMap.get(lower) ||
      varMap.get(fnv1aHash(lower)) ||
      (stripped ? varMap.get(stripped) || varMap.get(fnv1aHash(stripped)) : undefined);

    if (arr && arr.length > 0) {
      const isPct = multFactor === 100 || trailingPct === '%';
      return `[${formatStarTuple(arr, isPct)}]`;
    }
    return '';
  });

  while (/\{[^{}\n]*\}/.test(text)) {
    text = text.replace(/\{[^{}\n]*\}/g, '');
  }

  text = text
    .replace(/[{}]/g, '')
    .replace(/<[^>]+>/g, '');

  return {
    cleanText: sanitizeAbilityText(text),
    extractedScalings,
  };
}

function detectDamageType(desc: string): ChampionAbility['damageType'] {
  const lower = desc.toLowerCase();
  if (lower.includes('vật lý') || lower.includes('physical')) return 'physical';
  if (lower.includes('chuẩn') || lower.includes('true damage')) return 'true';
  return 'magic';
}

function isStructuredChampionAbility(
  val: ChampionAbility | RawCDragonAbility
): val is ChampionAbility {
  return 'description' in val && typeof val.description === 'string';
}

const FABRICATED_TEMPLATE_ABILITY_RE =
  /^(?:Hộ Thể Tiên Phong|Tuyệt Kỹ Xạ Kích|Bùng Nổ Bí Thuật)\s+|(?:Vanguard Aegis|Marksman Barrage|Arcane Burst)$/i;

function isFabricatedTemplateAbility(name?: string | null): boolean {
  if (!name || typeof name !== 'string') return false;
  return FABRICATED_TEMPLATE_ABILITY_RE.test(name.trim());
}

/**
 * Honest zero-hallucination fallback when neither live payload nor verified
 * ground-truth catalog contains an official ability for a champion.
 */
function buildUnavailableAbility(
  champion: StaticEntity,
  lang: SupportedLanguage = 'vi'
): ChampionAbility {
  const nameVi = 'Kỹ Năng Đang Cập Nhật (PBE)';
  const nameEn = 'PBE Ability Pending';
  const descVi =
    'Thông tin kỹ năng chính thức của tướng này chưa có trong gói dữ liệu hiện tại.';
  const descEn =
    'Official ability details for this champion are not yet available in the current data payload.';

  return {
    name: lang === 'en' ? nameEn : nameVi,
    name_en: nameEn,
    icon_url: champion.icon_url,
    damageType: 'utility',
    description: lang === 'en' ? descEn : descVi,
    description_en: descEn,
  };
}

/**
 * Parses complete base stats (including 1★/2★/3★ HP & AD) and localized
 * ability metadata from a `StaticEntity` champion record.
 */
export function parseChampionTelemetry(
  champion: StaticEntity,
  lang: SupportedLanguage = 'vi'
): ParsedChampionTelemetry {
  const s = champion.stats || {};
  const isSet19Compatible =
    (champion.set_id && champion.set_id.toUpperCase().includes('19')) ||
    /^tft19_/i.test(champion.id || '') ||
    /^da_(?:19_)?[a-z_]+19/i.test(champion.id || '');
  const set19Tel = isSet19Compatible
    ? getSet19ChampionTelemetry(champion.id) ??
      getSet19ChampionTelemetry(champion.name) ??
      getSet19ChampionTelemetry(champion.name_en || champion.mechanics?.name_en)
    : undefined;
  const set19Stats = set19Tel?.stats;

  const codex = isSet19Compatible ? undefined : findCodexChampion(champion);
  const cs = codex?.stats;

  const isLegacyPlaceholderStats = Boolean(
    set19Stats &&
      !s.ability &&
      s.armor === 35 &&
      s.magicResist === 35 &&
      s.attackSpeed === 0.75 &&
      s.initialMana === 20 &&
      s.maxMana === 80
  );

  const hasOwnHp =
    !isLegacyPlaceholderStats && typeof s.hp === 'number' && s.hp > 0;
  const hasOwnAd =
    !isLegacyPlaceholderStats &&
    typeof s.attackDamage === 'number' &&
    s.attackDamage >= 0;

  const baseHp = hasOwnHp
    ? s.hp!
    : set19Stats?.hp ??
      (cs?.hp && cs.hp > 0 ? cs.hp : 550 + (champion.cost || 1) * 120);

  const baseAd = hasOwnAd
    ? s.attackDamage!
    : set19Stats?.attackDamage ??
      (cs?.attackDamage !== undefined && cs.attackDamage >= 0
        ? cs.attackDamage
        : 45 + (champion.cost || 1) * 7);

  const hpByStar: [number, number, number] =
    !isLegacyPlaceholderStats && s.hpByStar && s.hpByStar.length === 3
      ? s.hpByStar
      : set19Stats?.hpByStar
      ? set19Stats.hpByStar
      : !hasOwnHp && cs?.hpByStar && cs.hpByStar.length === 3
      ? cs.hpByStar
      : [baseHp, Math.round(baseHp * 1.8), Math.round(baseHp * 3.24)];

  const adByStar: [number, number, number] =
    !isLegacyPlaceholderStats && s.adByStar && s.adByStar.length === 3
      ? s.adByStar
      : set19Stats?.adByStar
      ? set19Stats.adByStar
      : !hasOwnAd && cs?.adByStar && cs.adByStar.length === 3
      ? cs.adByStar
      : [baseAd, Math.round(baseAd * 1.5), Math.round(baseAd * 2.25)];

  const range =
    !isLegacyPlaceholderStats && s.range && s.range > 0
      ? s.range
      : set19Stats?.range ?? cs?.range ?? 1;
  const manaStart = !isLegacyPlaceholderStats
    ? s.initialMana ?? set19Stats?.initialMana ?? cs?.initialMana ?? 0
    : set19Stats?.initialMana ?? 0;
  const manaMax = !isLegacyPlaceholderStats
    ? s.maxMana ?? set19Stats?.maxMana ?? cs?.maxMana ?? 80
    : set19Stats?.maxMana ?? 80;
  const armor = !isLegacyPlaceholderStats
    ? s.armor ?? set19Stats?.armor ?? cs?.armor ?? (range >= 3 ? 25 : 45)
    : set19Stats?.armor ?? (range >= 3 ? 25 : 45);
  const magicResist = !isLegacyPlaceholderStats
    ? s.magicResist ??
      set19Stats?.magicResist ??
      cs?.magicResist ??
      (range >= 3 ? 25 : 45)
    : set19Stats?.magicResist ?? (range >= 3 ? 25 : 45);
  const attackSpeed =
    !isLegacyPlaceholderStats && s.attackSpeed && s.attackSpeed > 0
      ? s.attackSpeed
      : set19Stats?.attackSpeed ?? cs?.attackSpeed ?? 0.75;

  // 1. Check structured or raw ability in `champion.stats.ability`
  let resolvedAbility: ChampionAbility | null = null;

  if (s.ability) {
    if (
      isStructuredChampionAbility(s.ability) &&
      s.ability.name &&
      s.ability.description &&
      !isFabricatedTemplateAbility(s.ability.name) &&
      !isFabricatedTemplateAbility(s.ability.name_en)
    ) {
      const cleanNameVi = sanitizeAbilityText(s.ability.name) || s.ability.name.trim();
      const rawNameEn =
        s.ability.name_en || champion.mechanics?.ability_name_en || undefined;
      const cleanNameEn = rawNameEn
        ? sanitizeAbilityText(rawNameEn) || rawNameEn.trim()
        : undefined;
      const cleanDescVi = sanitizeAbilityText(s.ability.description);
      const rawDescEn =
        s.ability.description_en ||
        champion.mechanics?.desc_en ||
        s.descriptionEn ||
        undefined;
      const cleanDescEn = rawDescEn ? sanitizeAbilityText(rawDescEn) : undefined;

      resolvedAbility = {
        ...s.ability,
        name: lang === 'en' ? cleanNameEn || cleanNameVi : cleanNameVi,
        name_en: cleanNameEn,
        description: lang === 'en' ? cleanDescEn || cleanDescVi : cleanDescVi,
        description_en: cleanDescEn,
        icon_url: s.ability.icon_url || champion.icon_url,
      };
    } else if (!isStructuredChampionAbility(s.ability)) {
      const raw = s.ability as RawCDragonAbility;
      const hasViSource = Boolean(
        raw.name &&
          raw.desc &&
          !raw.name.startsWith('tft_') &&
          !isFabricatedTemplateAbility(raw.name)
      );
      const hasEnSource = Boolean(
        (raw.nameEn || raw.name) &&
          raw.descEn &&
          !(raw.nameEn || raw.name || '').startsWith('tft_') &&
          !isFabricatedTemplateAbility(raw.nameEn || raw.name)
      );

      if (hasViSource || hasEnSource) {
        const viParsed = raw.desc ? cleanCDragonDesc(raw.desc, raw.variables, 'vi') : null;
        const enParsed = raw.descEn ? cleanCDragonDesc(raw.descEn, raw.variables, 'en') : null;
        const primaryParsed =
          lang === 'en'
            ? raw.descEn
              ? enParsed
              : raw.desc
              ? cleanCDragonDesc(raw.desc, raw.variables, 'en')
              : null
            : viParsed;

        const cleanNameVi = sanitizeAbilityText(raw.name || raw.nameEn || '');
        const rawNameEn = raw.nameEn || champion.mechanics?.ability_name_en;
        const cleanNameEn = rawNameEn ? sanitizeAbilityText(rawNameEn) : undefined;
        const cleanDescVi = viParsed?.cleanText || enParsed?.cleanText || '';
        const fallbackDescEn = champion.mechanics?.desc_en || s.descriptionEn;
        const cleanDescEn =
          enParsed?.cleanText ||
          (fallbackDescEn ? sanitizeAbilityText(fallbackDescEn) : undefined);

        const damageSource =
          (lang === 'en' ? raw.descEn || raw.desc : raw.desc || raw.descEn) || '';
        const extractedScalings = primaryParsed?.extractedScalings || [];

        resolvedAbility = {
          name: lang === 'en' ? cleanNameEn || cleanNameVi : cleanNameVi,
          name_en: cleanNameEn,
          icon_url: raw.icon || champion.icon_url,
          damageType: detectDamageType(damageSource),
          description: lang === 'en' ? cleanDescEn || cleanDescVi : cleanDescVi,
          description_en: cleanDescEn,
          scaling: extractedScalings.length > 0 ? extractedScalings : undefined,
        };
      }
    }
  }

  // 2. Verified Set 19 Ground-Truth ability lookup (all 94 playable Set 19 champions)
  if (!resolvedAbility && set19Tel?.ability) {
    const ab = set19Tel.ability;
    const cleanNameVi = sanitizeAbilityText(ab.name) || ab.name.trim();
    const cleanNameEn = ab.name_en
      ? sanitizeAbilityText(ab.name_en) || ab.name_en.trim()
      : cleanNameVi;
    const cleanDescVi = sanitizeAbilityText(ab.description);
    const cleanDescEn = ab.description_en
      ? sanitizeAbilityText(ab.description_en)
      : cleanDescVi;

    resolvedAbility = {
      ...ab,
      name: lang === 'en' ? cleanNameEn || cleanNameVi : cleanNameVi,
      name_en: cleanNameEn,
      description: lang === 'en' ? cleanDescEn || cleanDescVi : cleanDescVi,
      description_en: cleanDescEn,
      icon_url: ab.icon_url || champion.icon_url,
    };
  }

  // 3. Fallback to curated Set 18 Codex (`TFT18_CODEX_CHAMPIONS` & `TFT18_ABILITY_BY_CHAMPION_KEY`)
  if (!resolvedAbility) {
    const isSet18Compatible =
      !isSet19Compatible &&
      (!champion.set_id || champion.set_id.toUpperCase() === 'TFT18');
    let catalogHit: ChampionAbility | undefined;

    if (isSet18Compatible) {
      const codexAbility =
        codex?.stats?.ability && isStructuredChampionAbility(codex.stats.ability)
          ? codex.stats.ability
          : undefined;
      const cleanKey = normalizeChampionLookupKey(champion.id);
      const cleanName = normalizeChampionLookupKey(champion.name);
      const foldedName = champion.name
        ? foldUnicode(champion.name.toLowerCase()).replace(/[^a-z0-9]/g, '')
        : '';
      const nameEnLower = (
        champion.name_en ||
        champion.mechanics?.name_en ||
        ''
      ).toLowerCase();
      const normEn = nameEnLower ? normalizeChampionLookupKey(nameEnLower) : '';

      catalogHit =
        codexAbility ||
        TFT18_ABILITY_BY_CHAMPION_KEY[champion.id.toLowerCase()] ||
        TFT18_ABILITY_BY_CHAMPION_KEY[champion.name.toLowerCase()] ||
        (foldedName ? TFT18_ABILITY_BY_CHAMPION_KEY[foldedName] : undefined) ||
        (nameEnLower ? TFT18_ABILITY_BY_CHAMPION_KEY[nameEnLower] : undefined) ||
        TFT18_ABILITY_BY_CHAMPION_KEY[cleanKey] ||
        TFT18_ABILITY_BY_CHAMPION_KEY[cleanName] ||
        (normEn ? TFT18_ABILITY_BY_CHAMPION_KEY[normEn] : undefined);
    }

    if (catalogHit) {
      const cleanNameVi = sanitizeAbilityText(catalogHit.name) || catalogHit.name.trim();
      const rawNameEn =
        catalogHit.name_en || champion.mechanics?.ability_name_en || undefined;
      const cleanNameEn = rawNameEn
        ? sanitizeAbilityText(rawNameEn) || rawNameEn.trim()
        : undefined;
      const cleanDescVi = sanitizeAbilityText(catalogHit.description);
      const rawDescEn =
        catalogHit.description_en ||
        champion.mechanics?.desc_en ||
        s.descriptionEn ||
        undefined;
      const cleanDescEn = rawDescEn ? sanitizeAbilityText(rawDescEn) : undefined;

      resolvedAbility = {
        ...catalogHit,
        name: lang === 'en' ? cleanNameEn || cleanNameVi : cleanNameVi,
        name_en: cleanNameEn,
        description: lang === 'en' ? cleanDescEn || cleanDescVi : cleanDescVi,
        description_en: cleanDescEn,
        icon_url: catalogHit.icon_url || codex?.icon_url || champion.icon_url,
      };
    } else {
      resolvedAbility = buildUnavailableAbility(champion, lang);
    }
  }

  const localPortrait = getSet19UnitArt(champion.id);
  if (localPortrait && resolvedAbility.icon_url && set19PortraitFallbacks.has(resolvedAbility.icon_url)) {
    resolvedAbility = { ...resolvedAbility, icon_url: localPortrait };
  }

  return {
    hpByStar,
    adByStar,
    manaStart,
    manaMax,
    armor,
    magicResist,
    attackSpeed,
    range,
    ability: resolvedAbility,
  };
}
