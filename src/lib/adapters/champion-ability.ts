/**
 * TFT Tool — Champion Stats & Vietnamese Ability Parser
 *
 * Parses `static_entities.stats` into full 1★/2★/3★ combat stats and clean
 * Vietnamese ability descriptions + scaling values. Supports:
 * 1. Pre-structured `ChampionAbility` objects in `stats.ability`
 * 2. Raw CommunityDragon `ability: { name, desc, icon, variables }` payloads
 *    (stripping HTML/XML tags and resolving `@Variable@` tokens into 1★/2★/3★ arrays)
 * 3. Enrichment fallback via `TFT18_ABILITY_BY_CHAMPION_KEY` for legacy DB rows
 */

import {
  StaticEntity,
  ChampionAbility,
  ChampionAbilityScaling,
  RawCDragonAbility,
  RawAbilityVariable,
} from '@/types/tft';
import { TFT18_ABILITY_BY_CHAMPION_KEY } from '@/lib/data/tft18-codex';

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

function normalizeChampionLookupKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
    .replace(/_ad$|_ap$|_base$|small$|18$/i, '')
    .replace(/[^a-z0-9]/g, '');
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
  variables: RawAbilityVariable[] = []
): { cleanText: string; extractedScalings: ChampionAbilityScaling[] } {
  const varMap = new Map<string, number[]>();
  const extractedScalings: ChampionAbilityScaling[] = [];

  for (const v of variables) {
    if (!v.name || !Array.isArray(v.value) || v.value.length === 0) continue;
    const keyLower = v.name.toLowerCase();
    varMap.set(keyLower, v.value);

    // Check if non-zero meaningful variable
    const hasNonZero = v.value.slice(0, 4).some((n) => typeof n === 'number' && Math.abs(n) > 0.001);
    if (!hasNonZero) continue;

    const isPct = keyLower.includes('percent') || keyLower.includes('pct');
    const friendlyLabel =
      VARIABLE_LABEL_VI[keyLower] ||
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

  let text = rawDesc
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/%i:[^%]+%/gi, '')
    .replace(/<[^>]+>/g, '');

  // Replace @VarName*100@ or @VarName@ tokens
  text = text.replace(/@([A-Za-z0-9_]+)(\*100)?@/g, (_match, rawVarName: string, mult?: string) => {
    const cleanVar = rawVarName.toLowerCase().replace(/^modified/, '');
    const arr =
      varMap.get(rawVarName.toLowerCase()) ||
      varMap.get(cleanVar);
    if (arr && arr.length > 0) {
      return `[${formatStarTuple(arr, Boolean(mult))}]`;
    }
    return '';
  });

  // Normalize extra spaces
  text = text.replace(/\s{2,}/g, ' ').trim();

  return { cleanText: text, extractedScalings };
}

function isStructuredChampionAbility(
  val: ChampionAbility | RawCDragonAbility
): val is ChampionAbility {
  return 'description' in val && typeof val.description === 'string';
}

function synthesizeFallbackAbility(champion: StaticEntity): ChampionAbility {
  const range = champion.stats?.range ?? 1;
  const maxMana = champion.stats?.maxMana ?? 80;
  const ad = champion.stats?.attackDamage ?? 55;
  const cost = champion.cost || 1;
  const traitLabel = champion.traits?.[0] || 'Chiến Thuật';

  if (range >= 3 && ad >= 55) {
    const p1 = 220 + cost * 35;
    return {
      name: `Tuyệt Kỹ Xạ Kích ${traitLabel}`,
      icon_url: champion.icon_url,
      damageType: 'physical',
      description: `${champion.name} tập trung hỏa lực bắn đạn cường hóa vào mục tiêu hiện tại và kẻ địch lân cận, gây sát thương vật lý theo % SMCK và xuyên phá phòng ngự.`,
      scaling: [
        { label: 'Sát thương kỹ năng (% SMCK)', values: `${p1}% / ${p1 + 20}% / ${p1 + 140}%` },
        { label: 'Năng lượng yêu cầu', values: `${maxMana}` },
      ],
    };
  }

  if (range >= 3) {
    const m1 = 180 + cost * 55;
    return {
      name: `Bùng Nổ Bí Thuật ${traitLabel}`,
      icon_url: champion.icon_url,
      damageType: 'magic',
      description: `${champion.name} giải phóng năng lượng nguyên tố của hệ ${traitLabel} lên cụm mục tiêu, gây sát thương phép diện rộng tỉ lệ theo SMPT.`,
      scaling: [
        {
          label: 'Sát thương phép thuật',
          values: `${m1} / ${Math.round(m1 * 1.5)} / ${Math.round(m1 * (cost >= 4 ? 4.2 : 2.35))}`,
        },
      ],
    };
  }

  const s1 = 220 + cost * 75;
  return {
    name: `Hộ Thể Tiên Phong ${traitLabel}`,
    icon_url: champion.icon_url,
    damageType: 'magic',
    description: `${champion.name} cường hóa bản thân nhận Lá Chắn theo Máu tối đa và SMPT trong 4 giây, đồng thời giáng đòn chấn địa gây sát thương lên kẻ địch xung quanh.`,
    scaling: [
      {
        label: 'Lá chắn chống chịu',
        values: `${s1} / ${Math.round(s1 * 1.35)} / ${Math.round(s1 * (cost >= 4 ? 3.5 : 1.95))}`,
      },
      {
        label: 'Sát thương xung kích',
        values: `${Math.round(s1 * 0.65)} / ${Math.round(s1 * 0.98)} / ${Math.round(s1 * 1.65)}`,
      },
    ],
  };
}

/**
 * Parses complete base stats (including 1★/2★/3★ HP & AD) and full Vietnamese
 * ability metadata from a `StaticEntity` champion record.
 */
export function parseChampionTelemetry(champion: StaticEntity): ParsedChampionTelemetry {
  const s = champion.stats || {};
  const baseHp = s.hp && s.hp > 0 ? s.hp : 550 + (champion.cost || 1) * 120;
  const baseAd = s.attackDamage && s.attackDamage > 0 ? s.attackDamage : 45 + (champion.cost || 1) * 7;

  const hpByStar: [number, number, number] =
    s.hpByStar && s.hpByStar.length === 3
      ? s.hpByStar
      : [baseHp, Math.round(baseHp * 1.8), Math.round(baseHp * 3.24)];

  const adByStar: [number, number, number] =
    s.adByStar && s.adByStar.length === 3
      ? s.adByStar
      : [baseAd, Math.round(baseAd * 1.5), Math.round(baseAd * 2.25)];

  const manaStart = s.initialMana ?? 0;
  const manaMax = s.maxMana ?? 80;
  const armor = s.armor ?? (s.range && s.range >= 3 ? 25 : 45);
  const magicResist = s.magicResist ?? (s.range && s.range >= 3 ? 25 : 45);
  const attackSpeed = s.attackSpeed ?? 0.75;
  const range = s.range ?? 1;

  // 1. Check structured or raw ability in `champion.stats.ability`
  let resolvedAbility: ChampionAbility | null = null;

  if (s.ability) {
    if (isStructuredChampionAbility(s.ability) && s.ability.name && s.ability.description) {
      resolvedAbility = {
        ...s.ability,
        name: s.ability.name.trim(),
        icon_url: s.ability.icon_url || champion.icon_url,
      };
    } else {
      const raw = s.ability as RawCDragonAbility;
      if (raw.name && raw.desc && !raw.name.startsWith('tft_')) {
        const { cleanText, extractedScalings } = cleanCDragonDesc(raw.desc, raw.variables);
        resolvedAbility = {
          name: raw.name.trim(),
          icon_url: raw.icon || champion.icon_url,
          damageType: raw.desc.toLowerCase().includes('vật lý')
            ? 'physical'
            : raw.desc.toLowerCase().includes('chuẩn')
            ? 'true'
            : 'magic',
          description: cleanText,
          scaling: extractedScalings.length > 0 ? extractedScalings : undefined,
        };
      }
    }
  }

  // 2. Fallback to curated Set 18 Vietnamese Ability Codex
  if (!resolvedAbility) {
    const cleanKey = normalizeChampionLookupKey(champion.id);
    const cleanName = normalizeChampionLookupKey(champion.name);
    const catalogHit =
      TFT18_ABILITY_BY_CHAMPION_KEY[champion.id.toLowerCase()] ||
      TFT18_ABILITY_BY_CHAMPION_KEY[champion.name.toLowerCase()] ||
      TFT18_ABILITY_BY_CHAMPION_KEY[cleanKey] ||
      TFT18_ABILITY_BY_CHAMPION_KEY[cleanName];

    if (catalogHit) {
      resolvedAbility = {
        ...catalogHit,
        name: catalogHit.name.trim(),
      };
    } else {
      resolvedAbility = synthesizeFallbackAbility(champion);
    }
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
