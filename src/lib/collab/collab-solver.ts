/**
 * TFT Tool — Set 19 Collab Hybrid Comp Solver & /builder URL Generator
 *
 * Produces up to 4 ranked playable compositions for a selected Set 19 Collab pool:
 * - Up to 2 `matched_meta` ("Meta Flex") real MetaComps with 1–2 unit flex swaps to hit (3) Collab
 * - 2 `auto_built` boards:
 *   1) Tempo 3 Collab Shell (Lv 8)
 *   2) Cap 5 Collab + Sona (Lv 9–10, Producer Band + Sona 7g anchor)
 *
 * Respects unique champion trait counting, Baron Nashor 2-slot capacity,
 * non-overlapping 28-hex positioning, and builder-codec.ts `/builder?board=` URLs.
 *
 * STRICT MODE: No `any` allowed. 100% deterministic.
 */

import {
  ChampionCost,
  CompTraitInfo,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import { BuilderHexUnit, encodeBoardState } from '@/lib/builder-codec';
import { resolveItem } from '@/lib/items';
import {
  buildTraitEntityMap,
  isHiddenOrDummyTrait,
  normalizeTraitKey,
  resolveTraitEntity,
} from '@/lib/adapters/trait-resolver';
import {
  getUnlockCategory,
  isTwoSlotUnit,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import {
  BilingualText,
  COLLAB_RULES,
  CollabActiveTrait,
  CollabCompSuggestion,
  CollabEvaluationResult,
  CollabSuggestedUnit,
  PRODUCER_BANDS,
  ProducerBand,
} from './types';

const FRONTLINE_SLOTS: ReadonlyArray<{ row: 0 | 1; col: 0 | 1 | 2 | 3 | 4 | 5 | 6 }> = [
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

const BACKLINE_SLOTS: ReadonlyArray<{ row: 2 | 3; col: 0 | 1 | 2 | 3 | 4 | 5 | 6 }> = [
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

const FRONTLINE_TRAIT_TOKENS = new Set<string>([
  'bodyguard',
  'vesi',
  'juggernaut',
  'dungsi',
  'frontman',
  'chuxuong',
  'slayer',
  'dote',
  'renegade',
  'ngoaidao',
  'onemonsterband',
  'doctauquaivat',
  'boyband',
  'bannhacmynam',
  'country',
  'dongque',
  'synthwave',
  'emo',
  'camxuc',
  'beatmaster',
  'bacthaytiettau',
  'recordmogul',
  'trumphathanh',
  'disco',
]);

const BAND_TRAIT_TOKENS = new Set<string>([
  'kda',
  'truedamage',
  'heartsteel',
  'pentakill',
  'ionicspark',
  'beachpop',
  'classical',
  'rock',
  'hyperpop',
  'gufeng',
  'cophong',
  'illbeats',
  'jazz',
  'rnb',
  'edm',
]);

const STYLE_PRIORITY: Record<CompTraitInfo['style'], number> = {
  prismatic: 4,
  gold: 3,
  silver: 2,
  bronze: 1,
};

const SONA_DEFAULT_ITEMS: readonly string[] = [
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_adaptivehelm.png',
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
];

const JAZZ_GLUE_SLUGS = new Set<string>(['bard', 'galio', 'lucian', 'smeech']);

const PRODUCER_BAND_TOKENS: ReadonlyArray<{ band: ProducerBand; token: string }> = [
  { band: 'K/DA', token: 'kda' },
  { band: 'Heartsteel', token: 'heartsteel' },
  { band: 'Pentakill', token: 'pentakill' },
  { band: 'True Damage', token: 'truedamage' },
  { band: 'Ionic Spark', token: 'ionicspark' },
];

function recommendProducerBand(
  activeTraits: CollabActiveTrait[],
  boardUnits: CollabSuggestedUnit[]
): ProducerBand {
  const counts = new Map<ProducerBand, number>();
  for (const band of PRODUCER_BANDS) {
    counts.set(band, 0);
  }

  for (const unit of boardUnits) {
    if (unit.isSona) continue;
    const allTokens = [...(unit.traits || []), ...(unit.traitsEn || [])].map(
      normalizeTraitKey
    );
    for (const entry of PRODUCER_BAND_TOKENS) {
      if (allTokens.includes(entry.token)) {
        counts.set(entry.band, (counts.get(entry.band) || 0) + 2);
      }
    }
  }

  for (const tr of activeTraits) {
    const token = normalizeTraitKey(tr.name_en || tr.name);
    for (const entry of PRODUCER_BAND_TOKENS) {
      if (token === entry.token) {
        const bonus = tr.style === 'gold' || tr.style === 'prismatic' ? 6 : 3;
        counts.set(entry.band, (counts.get(entry.band) || 0) + tr.count + bonus);
      }
    }
  }

  let bestBand: ProducerBand = PRODUCER_BANDS[0];
  let bestScore = -1;
  for (const band of PRODUCER_BANDS) {
    const score = counts.get(band) || 0;
    if (score > bestScore) {
      bestScore = score;
      bestBand = band;
    }
  }
  return bestBand;
}

function getChampionNameVi(c: StaticEntity): string {
  return c.name || c.id;
}

function getChampionNameEn(c: StaticEntity): string {
  return c.name_en || c.mechanics?.name_en || c.name || c.id;
}

function getChampionTraitsEn(
  c: StaticEntity,
  traitMap: Map<string, StaticEntity>
): string[] {
  if (Array.isArray(c.mechanics?.traits_en) && c.mechanics.traits_en.length > 0) {
    return c.mechanics.traits_en;
  }
  return (c.traits || []).map((tr) => {
    const resolved = resolveTraitEntity(tr, traitMap);
    return resolved?.name_en || resolved?.mechanics?.name_en || tr;
  });
}

function getSlotsRequired(c: StaticEntity): number {
  const mech = c.mechanics as { slotsRequired?: number } | undefined;
  if (typeof mech?.slotsRequired === 'number' && mech.slotsRequired >= 1) {
    return mech.slotsRequired;
  }
  return isTwoSlotUnit({ champion_id: c.id, name: c.name }) ? 2 : 1;
}

function isFrontlineEntity(c: StaticEntity): boolean {
  const range = c.stats?.range;
  if (typeof range === 'number' && range > 0) {
    return range <= 2;
  }
  const traits = [...(c.traits || []), ...(c.mechanics?.traits_en || [])];
  for (const tr of traits) {
    if (FRONTLINE_TRAIT_TOKENS.has(normalizeTraitKey(tr))) {
      return true;
    }
  }
  return false;
}

function clampCost(cost: number): ChampionCost {
  const rounded = Math.round(cost);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  if (rounded === 5) return 5;
  if (rounded === 6) return 6;
  return 7;
}

function normalizeUnitSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/[^a-z0-9]/g, '');
}

function buildFallbackSona(): StaticEntity {
  return {
    id: COLLAB_RULES.SONA_CHAMPION_ID,
    set_id: 'TFT19',
    entity_type: 'champion',
    name: 'Sona',
    name_en: 'Sona',
    icon_url:
      'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/37.png',
    cost: 7,
    traits: ['Nhà Sản Xuất', 'Hợp Tác'],
    stats: {
      range: 10,
      attackSpeed: 0.8,
      initialMana: 0,
      maxMana: 220,
    },
    mechanics: {
      type: 'unlockable',
      name_en: 'Sona',
      traits_en: ['Producer', 'Collab'],
      isLocked: true,
      unlockCategory: 'chase',
      unlockCondition_vi:
        'Đạt Cấp 10 và kích hoạt đủ 15 lần Truyền Cảm Hứng của hệ Hợp Tác / Collab',
      unlockCondition_en:
        'Reach Level 10 and trigger 15 Collab Inspirations in player combat',
      slotsRequired: 1,
    },
  };
}

function computeBoardActiveTraits(
  units: Array<{ entity: StaticEntity; isCollab: boolean }>,
  traitMap: Map<string, StaticEntity>
): CollabActiveTrait[] {
  const uniqueUnits = new Map<string, { entity: StaticEntity; isCollab: boolean }>();
  for (const item of units) {
    if (!item.entity.id) continue;
    const key = item.entity.id.toLowerCase();
    const existing = uniqueUnits.get(key);
    if (!existing) {
      uniqueUnits.set(key, item);
    } else if (item.isCollab && !existing.isCollab) {
      uniqueUnits.set(key, item);
    }
  }

  const counts = new Map<
    string,
    {
      id: string;
      name: string;
      nameEn: string;
      iconUrl?: string;
      breakpoints: number[];
      count: number;
    }
  >();

  const addTraitCount = (rawTrait: string): void => {
    const resolved = resolveTraitEntity(rawTrait, traitMap);
    if (!resolved && isHiddenOrDummyTrait(rawTrait)) return;
    const id = resolved?.id || rawTrait;
    const key = id.toLowerCase();
    const name = resolved?.name || rawTrait;
    const nameEn =
      resolved?.name_en || resolved?.mechanics?.name_en || resolved?.name || rawTrait;
    const breakpoints =
      resolved?.stats?.breakpoints && resolved.stats.breakpoints.length > 0
        ? [...resolved.stats.breakpoints].sort((a, b) => a - b)
        : [2, 4, 6];

    const prev = counts.get(key);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(key, {
        id,
        name,
        nameEn,
        iconUrl: resolved?.icon_url,
        breakpoints,
        count: 1,
      });
    }
  };

  for (const { entity, isCollab } of uniqueUnits.values()) {
    const seenForUnit = new Set<string>();
    let hasNativeCollab = false;

    for (const tr of entity.traits || []) {
      const resolved = resolveTraitEntity(tr, traitMap);
      if (!resolved && isHiddenOrDummyTrait(tr)) continue;
      const id = (resolved?.id || tr).toLowerCase();
      if (seenForUnit.has(keyOfTrait(id, tr))) continue;
      seenForUnit.add(keyOfTrait(id, tr));
      if (
        id === COLLAB_RULES.COLLAB_TRAIT_ID.toLowerCase() ||
        normalizeTraitKey(tr) === 'collab' ||
        normalizeTraitKey(tr) === 'hoptac'
      ) {
        hasNativeCollab = true;
      }
      addTraitCount(tr);
    }

    if (isCollab && !hasNativeCollab) {
      addTraitCount(COLLAB_RULES.COLLAB_TRAIT_ID);
    }
  }

  const active: CollabActiveTrait[] = [];
  for (const entry of counts.values()) {
    let activeTierIndex = -1;
    for (let i = entry.breakpoints.length - 1; i >= 0; i--) {
      if (entry.count >= entry.breakpoints[i]) {
        activeTierIndex = i;
        break;
      }
    }
    if (activeTierIndex < 0) continue;

    let style: CompTraitInfo['style'];
    if (entry.breakpoints.length === 1) {
      style = 'gold';
    } else {
      const isMaxTier = activeTierIndex === entry.breakpoints.length - 1;
      if (isMaxTier && entry.breakpoints.length >= 3) {
        style = 'prismatic';
      } else if (
        activeTierIndex === 2 ||
        (isMaxTier && entry.breakpoints.length === 2)
      ) {
        style = 'gold';
      } else if (activeTierIndex === 1) {
        style = 'silver';
      } else {
        style = 'bronze';
      }
    }

    active.push({
      id: entry.id,
      trait_id: entry.id,
      name: entry.name,
      name_en: entry.nameEn,
      count: entry.count,
      style,
      icon_url: entry.iconUrl,
    });
  }

  return active.sort((a, b) => {
    const pA = STYLE_PRIORITY[a.style] ?? 1;
    const pB = STYLE_PRIORITY[b.style] ?? 1;
    if (pA !== pB) return pB - pA;
    return b.count - a.count;
  });
}

function keyOfTrait(resolvedIdLower: string, rawTrait: string): string {
  return resolvedIdLower || normalizeTraitKey(rawTrait);
}

function assignNonOverlappingHexes(
  boardEntries: Array<{
    entity: StaticEntity;
    isCollab: boolean;
    isSona: boolean;
    isCarry: boolean;
    isTank: boolean;
    bisItems: string[];
    starLevel: 1 | 2 | 3 | 4;
    preferredRow?: number;
    preferredCol?: number;
  }>,
  traitMap: Map<string, StaticEntity>
): CollabSuggestedUnit[] {
  const occupied = new Set<string>();
  const result: CollabSuggestedUnit[] = [];

  const claimSlot = (
    frontline: boolean,
    prefRow?: number,
    prefCol?: number
  ): { row: 0 | 1 | 2 | 3; col: 0 | 1 | 2 | 3 | 4 | 5 | 6 } => {
    if (
      typeof prefRow === 'number' &&
      typeof prefCol === 'number' &&
      prefRow >= 0 &&
      prefRow <= 3 &&
      prefCol >= 0 &&
      prefCol <= 6
    ) {
      const key = `${prefRow},${prefCol}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        return {
          row: prefRow as 0 | 1 | 2 | 3,
          col: prefCol as 0 | 1 | 2 | 3 | 4 | 5 | 6,
        };
      }
    }

    const primaryPool = frontline ? FRONTLINE_SLOTS : BACKLINE_SLOTS;
    const fallbackPool = frontline ? BACKLINE_SLOTS : FRONTLINE_SLOTS;

    for (const slot of primaryPool) {
      const key = `${slot.row},${slot.col}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        return slot;
      }
    }
    for (const slot of fallbackPool) {
      const key = `${slot.row},${slot.col}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        return slot;
      }
    }
    return { row: 0, col: 0 };
  };

  // Place preferred/frontline units first, then backline
  const ordered = [...boardEntries].sort((a, b) => {
    const aHasPref = typeof a.preferredRow === 'number' ? 1 : 0;
    const bHasPref = typeof b.preferredRow === 'number' ? 1 : 0;
    if (aHasPref !== bHasPref) return bHasPref - aHasPref;
    const aFl = a.isTank || isFrontlineEntity(a.entity) ? 1 : 0;
    const bFl = b.isTank || isFrontlineEntity(b.entity) ? 1 : 0;
    if (aFl !== bFl) return bFl - aFl;
    return (b.entity.cost || 1) - (a.entity.cost || 1);
  });

  for (const item of ordered) {
    const frontline = item.isTank || isFrontlineEntity(item.entity);
    const { row, col } = claimSlot(
      frontline,
      item.preferredRow,
      item.preferredCol
    );

    result.push({
      championId: item.entity.id,
      name: getChampionNameVi(item.entity),
      nameEn: getChampionNameEn(item.entity),
      cost: clampCost(item.entity.cost || 1),
      iconUrl: item.entity.icon_url,
      traits: item.entity.traits || [],
      traitsEn: getChampionTraitsEn(item.entity, traitMap),
      row,
      col,
      starLevel: item.starLevel,
      isCollab: item.isCollab,
      isSona: item.isSona,
      isCarry: item.isCarry,
      isTank: item.isTank,
      bisItems: item.bisItems.slice(0, 3),
      slotsRequired: getSlotsRequired(item.entity),
    });
  }

  // Sort final display order: Frontline before Backline, Collab/Sona/Carries clearly visible, higher cost first
  return result.sort((a, b) => {
    if (a.row !== b.row) return a.row - b.row;
    if (a.col !== b.col) return a.col - b.col;
    return b.cost - a.cost;
  });
}

function normalizeBuilderItemId(rawItem: string): string | null {
  const trimmed = rawItem.trim();
  if (!trimmed) return null;
  const resolved = resolveItem(trimmed);
  if (
    resolved &&
    resolved.id &&
    resolved.id !== 'unknown' &&
    resolved.id.length <= 64
  ) {
    return resolved.id;
  }
  return trimmed.length <= 64 ? trimmed : null;
}

function buildBuilderUrl(titleVi: string, units: CollabSuggestedUnit[]): string {
  const builderUnits: BuilderHexUnit[] = units.map((u) => ({
    champion_id: u.championId,
    name: u.name,
    row: u.row,
    col: u.col,
    cost: u.cost,
    star_level: u.starLevel,
    items: u.bisItems
      .slice(0, 3)
      .map(normalizeBuilderItemId)
      .filter((id): id is string => id !== null),
    icon_url: u.iconUrl,
    traits: u.traits,
  }));
  const encoded = encodeBoardState(titleVi, builderUnits);
  return `/builder?board=${encoded}`;
}

interface MetaUnitHint {
  bisItems: string[];
  carryCount: number;
  tankCount: number;
  appearances: number;
}

function buildMetaUnitHints(metaComps: MetaComp[]): Map<string, MetaUnitHint> {
  const map = new Map<string, MetaUnitHint>();
  for (const comp of metaComps) {
    for (const cu of comp.core_units || []) {
      const key = cu.champion_id.toLowerCase();
      const prev = map.get(key) || {
        bisItems: [],
        carryCount: 0,
        tankCount: 0,
        appearances: 0,
      };
      prev.appearances += 1;
      if (cu.is_carry) prev.carryCount += 1;
      if (cu.is_main_tank) prev.tankCount += 1;
      if (prev.bisItems.length === 0 && Array.isArray(cu.bis_items) && cu.bis_items.length > 0) {
        prev.bisItems = cu.bis_items.filter(Boolean).slice(0, 3);
      }
      map.set(key, prev);
    }
  }
  return map;
}

function buildMatchedMetaSuggestions(
  pool: StaticEntity[],
  sona: StaticEntity,
  champLookup: Map<string, StaticEntity>,
  traitMap: Map<string, StaticEntity>,
  metaComps: MetaComp[],
  metaHints: Map<string, MetaUnitHint>
): CollabCompSuggestion[] {
  const poolById = new Map<string, StaticEntity>();
  for (const c of pool) {
    poolById.set(c.id.toLowerCase(), c);
  }

  const poolTraitIds = new Set<string>();
  for (const c of pool) {
    for (const tr of c.traits || []) {
      if (isHiddenOrDummyTrait(tr)) continue;
      const res = resolveTraitEntity(tr, traitMap);
      poolTraitIds.add((res?.id || normalizeTraitKey(tr)).toLowerCase());
    }
  }

  interface CandidateMatch {
    comp: MetaComp;
    overlapIds: Set<string>;
    overlapEntities: StaticEntity[];
    compTraitKeys: Set<string>;
    score: number;
  }

  const candidates: CandidateMatch[] = [];

  for (const comp of metaComps) {
    const coreUnits = comp.core_units || [];
    if (coreUnits.length === 0) continue;

    const overlapIds = new Set<string>();
    const overlapEntities: StaticEntity[] = [];

    for (const cu of coreUnits) {
      const idLower = cu.champion_id.toLowerCase();
      const matched = poolById.get(idLower);
      if (matched) {
        overlapIds.add(idLower);
        overlapEntities.push(matched);
      }
    }

    const compTraitKeys = new Set<string>();
    for (const ct of comp.core_traits || []) {
      const res = resolveTraitEntity(ct.trait_id || ct.name, traitMap);
      compTraitKeys.add((res?.id || normalizeTraitKey(ct.trait_id || ct.name)).toLowerCase());
    }

    let sharedTraitCount = 0;
    for (const k of compTraitKeys) {
      if (poolTraitIds.has(k)) sharedTraitCount += 1;
    }

    // Eligible: >= 2 overlapping Collab units, OR >= 1 overlapping unit + >= 1 shared trait & replaceable slots
    const nonEssentialCount = coreUnits.filter(
      (cu) =>
        !overlapIds.has(cu.champion_id.toLowerCase()) &&
        !cu.is_carry &&
        !cu.is_main_tank &&
        cu.champion_id.toLowerCase() !== COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()
    ).length;

    const neededForThree = Math.max(0, 3 - overlapEntities.length);
    const eligible =
      overlapEntities.length >= 2 ||
      (overlapEntities.length >= 1 &&
        sharedTraitCount >= 1 &&
        nonEssentialCount >= Math.min(2, neededForThree));

    if (!eligible) continue;

    const placementBoost = (5.0 - (comp.avg_placement || 4.2)) * 10;
    const score =
      overlapEntities.length * 32 + sharedTraitCount * 10 + placementBoost;

    candidates.push({
      comp,
      overlapIds,
      overlapEntities,
      compTraitKeys,
      score,
    });
  }

  candidates.sort((a, b) => b.score - a.score);

  const suggestions: CollabCompSuggestion[] = [];

  for (const cand of candidates) {
    if (suggestions.length >= 2) break;
    const { comp, overlapIds, compTraitKeys } = cand;
    const posMap = new Map<string, { row: number; col: number; items?: string[] }>();
    for (const pos of comp.board_positioning || []) {
      posMap.set(pos.champion_id.toLowerCase(), {
        row: pos.row,
        col: pos.col,
        items: pos.items,
      });
    }

    const hasSonaInComp = comp.core_units.some(
      (cu) => cu.champion_id.toLowerCase() === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()
    );
    const targetCollabCount: 3 | 5 =
      cand.overlapEntities.length + (hasSonaInComp ? 1 : 0) >= 5 ? 5 : 3;

    // Select extra Collab units from pool if needed to reach targetCollabCount
    const extrasNeeded = Math.max(
      0,
      targetCollabCount - cand.overlapEntities.length - (hasSonaInComp ? 1 : 0)
    );

    const extraCandidates = pool
      .filter((c) => !overlapIds.has(c.id.toLowerCase()))
      .sort((a, b) => {
        const aShares = (a.traits || []).filter((tr) => {
          const res = resolveTraitEntity(tr, traitMap);
          return compTraitKeys.has((res?.id || normalizeTraitKey(tr)).toLowerCase());
        }).length;
        const bShares = (b.traits || []).filter((tr) => {
          const res = resolveTraitEntity(tr, traitMap);
          return compTraitKeys.has((res?.id || normalizeTraitKey(tr)).toLowerCase());
        }).length;
        if (aShares !== bShares) return bShares - aShares;
        return (a.cost || 1) - (b.cost || 1);
      });

    const chosenExtras = extraCandidates.slice(0, extrasNeeded);

    // Choose which non-overlapping core units to swap out (avoiding carries, main tanks, 2-slot Baron, and Sona)
    const swappable = comp.core_units
      .filter((cu) => {
        const idLower = cu.champion_id.toLowerCase();
        if (overlapIds.has(idLower)) return false;
        if (idLower === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()) return false;
        const ent = champLookup.get(idLower);
        if (ent && getSlotsRequired(ent) > 1) return false;
        return true;
      })
      .sort((a, b) => {
        const aCore = (a.is_carry ? 4 : 0) + (a.is_main_tank ? 3 : 0);
        const bCore = (b.is_carry ? 4 : 0) + (b.is_main_tank ? 3 : 0);
        if (aCore !== bCore) return aCore - bCore;
        return (a.cost || 1) - (b.cost || 1);
      });

    const swappedOutIds = new Set<string>();
    const swappedOutNames: string[] = [];
    const swappedOutNamesEn: string[] = [];
    const swappedInEntities: StaticEntity[] = [];

    let swapIdx = 0;
    for (const extra of chosenExtras) {
      const reqSlots = getSlotsRequired(extra);
      if (swapIdx + reqSlots > swappable.length) continue;
      for (let k = 0; k < reqSlots; k++) {
        const targetOut = swappable[swapIdx + k];
        const targetOutIdLower = targetOut.champion_id.toLowerCase();
        const targetOutEntity =
          champLookup.get(targetOutIdLower) ??
          champLookup.get(normalizeUnitSlug(targetOut.champion_id));
        swappedOutIds.add(targetOutIdLower);
        swappedOutNames.push(
          targetOutEntity
            ? getChampionNameVi(targetOutEntity)
            : targetOut.name || targetOut.champion_id
        );
        swappedOutNamesEn.push(
          targetOutEntity
            ? getChampionNameEn(targetOutEntity)
            : targetOut.name || targetOut.champion_id
        );
      }
      swapIdx += reqSlots;
      swappedInEntities.push(extra);
    }

    const boardEntries: Array<{
      entity: StaticEntity;
      isCollab: boolean;
      isSona: boolean;
      isCarry: boolean;
      isTank: boolean;
      bisItems: string[];
      starLevel: 1 | 2 | 3 | 4;
      preferredRow?: number;
      preferredCol?: number;
    }> = [];

    for (const cu of comp.core_units) {
      const idLower = cu.champion_id.toLowerCase();
      if (swappedOutIds.has(idLower)) continue;
      const entity =
        champLookup.get(idLower) ??
        champLookup.get(normalizeUnitSlug(cu.champion_id)) ??
        (idLower === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase() ? sona : null);
      if (!entity) continue;

      const isSona = entity.id.toLowerCase() === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase();
      const isCollab = overlapIds.has(idLower) || isSona;
      const pos = posMap.get(idLower);
      const items =
        cu.bis_items && cu.bis_items.length > 0
          ? cu.bis_items
          : pos?.items || [];

      boardEntries.push({
        entity,
        isCollab,
        isSona,
        isCarry: Boolean(cu.is_carry) || isSona,
        isTank: Boolean(cu.is_main_tank),
        bisItems: items,
        starLevel: cu.star_level || 2,
        preferredRow: pos?.row,
        preferredCol: pos?.col,
      });
    }

    for (const extra of swappedInEntities) {
      const hint = metaHints.get(extra.id.toLowerCase());
      const frontline = isFrontlineEntity(extra);
      boardEntries.push({
        entity: extra,
        isCollab: true,
        isSona: false,
        isCarry: !frontline && (extra.cost || 1) >= 4,
        isTank: frontline && (extra.cost || 1) >= 3,
        bisItems: hint?.bisItems || [],
        starLevel: (extra.cost || 1) <= 2 ? 2 : 2,
      });
    }

    const totalSlots = boardEntries.reduce(
      (sum, entry) => sum + getSlotsRequired(entry.entity),
      0
    );
    const targetLevel: 8 | 9 | 10 =
      totalSlots >= 10 ? 10 : totalSlots === 9 ? 9 : 8;

    const units = assignNonOverlappingHexes(boardEntries, traitMap);
    const activeTraits = computeBoardActiveTraits(
      boardEntries.map((b) => ({ entity: b.entity, isCollab: b.isCollab })),
      traitMap
    );

    const actualCollabOnBoard = units.filter((u) => u.isCollab).length;
    if (actualCollabOnBoard < COLLAB_RULES.BREAKPOINTS.three.count) {
      continue;
    }
    const collabCount: 3 | 5 = actualCollabOnBoard >= 5 ? 5 : 3;

    const compNameVi = comp.custom_name || comp.comp_signature;
    const compNameEn =
      comp.guide_notes?.custom_name_en || comp.custom_name || comp.comp_signature;

    const title: BilingualText = {
      vi: `Flex ${compNameVi}`,
      en: `Flex ${compNameEn}`,
    };

    const overlapNames = cand.overlapEntities.map(getChampionNameVi);
    const overlapNamesEn = cand.overlapEntities.map(getChampionNameEn);
    const swappedInVi = swappedInEntities.map(getChampionNameVi);
    const swappedInEn = swappedInEntities.map(getChampionNameEn);

    const flexSwapNote: BilingualText =
      swappedInEntities.length > 0
        ? {
            vi: `Thay ${swappedOutNames.join(', ')} bằng ${swappedInVi.join(', ')} để giữ khung lõi và kích (${collabCount}) Hợp Tác.`,
            en: `Swap out ${swappedOutNamesEn.join(', ')} for ${swappedInEn.join(', ')} to preserve core traits while activating (${collabCount}) Collab.`,
          }
        : {
            vi: `Đã có sẵn ${actualCollabOnBoard} tướng trùng khung (${overlapNames.join(', ')}) — kích (${collabCount}) Hợp Tác tự nhiên.`,
            en: `Already overlaps ${actualCollabOnBoard} core units (${overlapNamesEn.join(', ')}) — naturally activates (${collabCount}) Collab.`,
          };

    const carryUnits = units.filter((u) => u.isCarry).map((u) => u.name);
    const carryUnitsEn = units.filter((u) => u.isCarry).map((u) => u.nameEn);
    const gameplayTip: BilingualText = {
      vi:
        comp.guide_notes?.early_game ||
        `Giữ (${collabCount}) Hợp Tác từ sớm để tích Cảm Hứng nhận bản sao miễn phí, sau đó chốt đội hình ${compNameVi} ở Cấp ${targetLevel}.`,
      en: `Hold (${collabCount}) Collab through mid-game to farm free copy procs, then stabilize into ${compNameEn} at Lv ${targetLevel}.`,
    };

    const hasSonaOnBoard = units.some((u) => u.isSona);
    const producerBand =
      hasSonaOnBoard || targetLevel >= 9
        ? recommendProducerBand(activeTraits, units)
        : undefined;

    suggestions.push({
      id: `meta-flex-${comp.comp_signature}`,
      sourceType: 'matched_meta',
      badgeType: 'meta_flex',
      title,
      targetLevel,
      collabCount,
      units,
      activeTraits,
      carryUnits:
        carryUnits.length > 0
          ? carryUnits
          : units.slice(-2).map((u) => u.name),
      carryUnitsEn:
        carryUnitsEn.length > 0
          ? carryUnitsEn
          : units.slice(-2).map((u) => u.nameEn),
      overlapChampions: overlapNames,
      overlapChampionsEn: overlapNamesEn,
      flexSwapNote,
      gameplayTip,
      producerBand,
      builderUrl: buildBuilderUrl(title.vi, units),
      metaAvgPlacement: comp.avg_placement,
    });
  }

  return suggestions;
}

function greedyFillBoard(
  initialEntries: Array<{ entity: StaticEntity; isCollab: boolean; isSona: boolean }>,
  targetSlots: number,
  allChampions: StaticEntity[],
  traitMap: Map<string, StaticEntity>,
  metaHints: Map<string, MetaUnitHint>,
  mode: 'tempo_lv8' | 'cap_lv10',
  prioritizeJazzSmeech = false
): Array<{ entity: StaticEntity; isCollab: boolean; isSona: boolean }> {
  const board = [...initialEntries];
  const usedIds = new Set(board.map((b) => b.entity.id.toLowerCase()));
  let usedSlots = board.reduce((sum, b) => sum + getSlotsRequired(b.entity), 0);

  // Identify shared trait keys on the initial Collab units (and preferred Band for cap mode)
  const initialTraitCounts = new Map<string, number>();
  for (const item of board) {
    for (const tr of item.entity.traits || []) {
      if (isHiddenOrDummyTrait(tr)) continue;
      const res = resolveTraitEntity(tr, traitMap);
      const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
      initialTraitCounts.set(key, (initialTraitCounts.get(key) || 0) + 1);
    }
  }

  let anchorBandKey: string | null = null;
  if (mode === 'cap_lv10') {
    let bestBandCount = 0;
    for (const [key, count] of initialTraitCounts.entries()) {
      const norm = normalizeTraitKey(key);
      if (BAND_TRAIT_TOKENS.has(norm) && count > bestBandCount) {
        bestBandCount = count;
        anchorBandKey = key;
      }
    }
  }

  while (usedSlots < targetSlots) {
    const remainingSlots = targetSlots - usedSlots;
    const currentTraitCounts = new Map<string, number>();
    let frontlineCount = 0;
    let backlineCarryCount = 0;
    let highCostCount = 0;

    for (const item of board) {
      if (isFrontlineEntity(item.entity)) frontlineCount += 1;
      else if ((item.entity.cost || 1) >= 3) backlineCarryCount += 1;
      if ((item.entity.cost || 1) >= 4) highCostCount += 1;

      const seenForUnit = new Set<string>();
      for (const tr of item.entity.traits || []) {
        if (isHiddenOrDummyTrait(tr)) continue;
        const res = resolveTraitEntity(tr, traitMap);
        const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
        if (seenForUnit.has(key)) continue;
        seenForUnit.add(key);
        currentTraitCounts.set(key, (currentTraitCounts.get(key) || 0) + 1);
      }
    }

    let bestCandidate: StaticEntity | null = null;
    let bestScore = -Infinity;

    for (const cand of allChampions) {
      if (!cand || !cand.id) continue;
      const idLower = cand.id.toLowerCase();
      if (usedIds.has(idLower)) continue;
      if (idLower === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()) continue;

      const slotsReq = getSlotsRequired(cand);
      if (slotsReq > remainingSlots) continue;

      // In Tempo Lv 8 shell, skip 7g chase unlockables and 2-slot Baron
      const unlockCat = getUnlockCategory(cand.mechanics);
      const isLocked = isUnlockableChampion(cand.mechanics);
      if (mode === 'tempo_lv8' && ((cand.cost || 1) >= 6 || unlockCat === 'chase' || slotsReq > 1)) {
        continue;
      }

      let score = 0;
      const candTraitsSeen = new Set<string>();

      for (const tr of cand.traits || []) {
        if (isHiddenOrDummyTrait(tr)) continue;
        const res = resolveTraitEntity(tr, traitMap);
        const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
        if (candTraitsSeen.has(key)) continue;
        candTraitsSeen.add(key);

        const bps =
          res?.stats?.breakpoints && res.stats.breakpoints.length > 0
            ? [...res.stats.breakpoints].sort((a, b) => a - b)
            : [2, 4, 6];

        // Ignore unique 1-unit traits for synergy scoring unless cap mode
        if (bps.length === 1 && bps[0] === 1) {
          score += mode === 'cap_lv10' && (cand.cost || 1) >= 5 ? 6 : 1;
          continue;
        }

        const prevCount = currentTraitCounts.get(key) || 0;
        const nextCount = prevCount + 1;

        // Check if adding this unit hits a breakpoint!
        const hitNewBreakpoint = bps.some((bp) => prevCount < bp && nextCount >= bp);
        if (hitNewBreakpoint) {
          const isFirstTier = prevCount < bps[0] && nextCount >= bps[0];
          score += isFirstTier ? 34 : 24;
        } else if (prevCount > 0) {
          // Moves closer to next breakpoint
          const nextBp = bps.find((bp) => bp > nextCount);
          if (nextBp && nextBp - nextCount === 1) {
            score += 12;
          } else {
            score += 5;
          }
        }

        if (anchorBandKey && key === anchorBandKey) {
          score += 18;
        }
      }

      const candFrontline = isFrontlineEntity(cand);
      const minFrontline = mode === 'cap_lv10' ? 4 : 3;
      if (frontlineCount < minFrontline && candFrontline) {
        score += 22;
      } else if (backlineCarryCount < 2 && !candFrontline && (cand.cost || 1) >= 3) {
        score += 20;
      }

      const cost = cand.cost || 1;
      if (mode === 'tempo_lv8') {
        if (cost === 3 || cost === 4) score += 10;
        else if (cost === 2) score += 6;
        else if (cost === 5) score += highCostCount >= 2 ? -6 : 4;
        if (isLocked && cost >= 4) score -= 10;
      } else {
        // Cap Lv 10 prefers high-cap 4g/5g/7g units
        if (cost === 5) score += 16;
        else if (cost === 4) score += 13;
        else if (cost === 7) score += 10;
        else if (cost === 3) score += 5;
        else score -= 4;
      }

      const hint = metaHints.get(idLower);
      if (hint) {
        score += Math.min(10, hint.appearances * 3);
      }

      if (prioritizeJazzSmeech) {
        const candSlug = normalizeUnitSlug(cand.id);
        if (JAZZ_GLUE_SLUGS.has(candSlug)) {
          if (candSlug === 'smeech' && mode === 'cap_lv10') {
            score += 42;
          } else if (candSlug !== 'smeech') {
            score += 26;
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = cand;
      }
    }

    if (!bestCandidate) break;
    usedIds.add(bestCandidate.id.toLowerCase());
    usedSlots += getSlotsRequired(bestCandidate);
    board.push({ entity: bestCandidate, isCollab: false, isSona: false });
  }

  return board;
}

function decorateBoardUnits(
  board: Array<{ entity: StaticEntity; isCollab: boolean; isSona: boolean }>,
  traitMap: Map<string, StaticEntity>,
  metaHints: Map<string, MetaUnitHint>
): CollabSuggestedUnit[] {
  // Determine top 2 carries and top 2 tanks
  const scoredCarries = board
    .map((b) => {
      const hint = metaHints.get(b.entity.id.toLowerCase());
      const fl = isFrontlineEntity(b.entity);
      const score =
        (b.isSona ? 100 : 0) +
        (!fl ? 25 : 0) +
        (b.entity.cost || 1) * 10 +
        (hint?.carryCount || 0) * 12;
      return { id: b.entity.id.toLowerCase(), score };
    })
    .sort((a, b) => b.score - a.score);

  const carrySet = new Set(scoredCarries.slice(0, 2).map((x) => x.id));

  const scoredTanks = board
    .filter((b) => isFrontlineEntity(b.entity) && !b.isSona)
    .map((b) => {
      const hint = metaHints.get(b.entity.id.toLowerCase());
      const score = (b.entity.cost || 1) * 10 + (hint?.tankCount || 0) * 14;
      return { id: b.entity.id.toLowerCase(), score };
    })
    .sort((a, b) => b.score - a.score);

  const tankSet = new Set(scoredTanks.slice(0, 2).map((x) => x.id));

  const entries = board.map((b) => {
    const idLower = b.entity.id.toLowerCase();
    const hint = metaHints.get(idLower);
    const sonaHintItems = (hint?.bisItems || []).filter(
      (item) => !item.toLowerCase().includes('spearofshojin')
    );
    const bisItems = b.isSona
      ? sonaHintItems.length >= 3
        ? sonaHintItems
        : [...SONA_DEFAULT_ITEMS]
      : hint?.bisItems || [];

    return {
      entity: b.entity,
      isCollab: b.isCollab,
      isSona: b.isSona,
      isCarry: carrySet.has(idLower) || b.isSona,
      isTank: tankSet.has(idLower),
      bisItems,
      starLevel: 2 as const,
    };
  });

  return assignNonOverlappingHexes(entries, traitMap);
}

function buildAutoTempo3Collab(
  pool: StaticEntity[],
  allChampions: StaticEntity[],
  traitMap: Map<string, StaticEntity>,
  metaHints: Map<string, MetaUnitHint>,
  evaluation?: CollabEvaluationResult | null
): CollabCompSuggestion {
  const prioritizeJazzSmeech = Boolean(evaluation?.jazzSmeechCombo);
  const sonaTaxRecommended = Boolean(evaluation?.sonaTaxRecommended);
  // Count trait overlap inside pool to reward shared-trait early trios
  const poolTraitFreq = new Map<string, number>();
  for (const c of pool) {
    for (const tr of c.traits || []) {
      if (isHiddenOrDummyTrait(tr)) continue;
      const res = resolveTraitEntity(tr, traitMap);
      const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
      poolTraitFreq.set(key, (poolTraitFreq.get(key) || 0) + 1);
    }
  }

  const rankedPool = [...pool].sort((a, b) => {
    const scoreUnit = (u: StaticEntity): number => {
      let s = 0;
      const cost = u.cost || 1;
      if (cost <= 2) s += 30;
      else if (cost === 3) s += 20;
      else if (cost === 4) s += 8;
      else s -= 4;

      if (isUnlockableChampion(u.mechanics) && cost >= 4) s -= 10;

      for (const tr of u.traits || []) {
        if (isHiddenOrDummyTrait(tr)) continue;
        const res = resolveTraitEntity(tr, traitMap);
        const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
        const freq = poolTraitFreq.get(key) || 0;
        if (freq >= 2) s += 22;
      }
      return s;
    };
    return scoreUnit(b) - scoreUnit(a);
  });

  const coreThree = rankedPool.slice(0, Math.min(3, rankedPool.length));
  const initialBoard = coreThree.map((entity) => ({
    entity,
    isCollab: true,
    isSona: false,
  }));

  const fullBoard = greedyFillBoard(
    initialBoard,
    8,
    allChampions,
    traitMap,
    metaHints,
    'tempo_lv8',
    prioritizeJazzSmeech
  );

  const units = decorateBoardUnits(fullBoard, traitMap, metaHints);
  const activeTraits = computeBoardActiveTraits(fullBoard, traitMap);
  const carryUnits = units.filter((u) => u.isCarry).map((u) => u.name);
  const carryUnitsEn = units.filter((u) => u.isCarry).map((u) => u.nameEn);
  const coreNamesVi = coreThree.map(getChampionNameVi).join(', ');
  const coreNamesEn = coreThree.map(getChampionNameEn).join(', ');

  const title: BilingualText = sonaTaxRecommended
    ? {
        vi: 'Nộp Thuế Sona 3 Collab → Fast 10',
        en: 'Sona Tax 3 Collab → Fast 10',
      }
    : {
        vi: 'Khung Tempo 3 Collab (Cấp 8)',
        en: 'Tempo 3 Collab Shell (Lv 8)',
      };

  const tacticalNote: BilingualText | undefined = prioritizeJazzSmeech
    ? {
        vi: '0 trùng hệ: ưu tiên kẹp Jazz (Bard / Galio / Lucian) để ăn cộng hưởng mốc lẻ và chuẩn bị xoay sang Smeech + Sona.',
        en: '0 overlap: prioritize Jazz glue (Bard / Galio / Lucian) for unique-trait value before capping around Smeech + Sona.',
      }
    : sonaTaxRecommended
    ? {
        vi: 'Chiến thuật Nộp Thuế Sona: đánh 3 Collab Stage 2–3 lấy đủ 15 Cảm Hứng + 2 lần In Tướng, sau đó tháo bài lên Cấp 10 đón Sona.',
        en: 'Sona Tax plan: run 3 Collab in Stage 2–3 for 15 Inspirations + 2 cashouts, then pivot out to push Lv 10 Sona.',
      }
    : undefined;

  return {
    id: 'auto-tempo-3-collab',
    sourceType: 'auto_built',
    badgeType: 'tempo_3_collab',
    title,
    targetLevel: 8,
    collabCount: 3,
    units,
    activeTraits,
    carryUnits: carryUnits.length > 0 ? carryUnits : units.slice(-2).map((u) => u.name),
    carryUnitsEn:
      carryUnitsEn.length > 0
        ? carryUnitsEn
        : units.slice(-2).map((u) => u.nameEn),
    gameplayTip: {
      vi: `Kích sớm (3) Hợp Tác với ${coreNamesVi} để nhận +8% SMCK/SMPT và farm bản sao mỗi 7 Cảm Hứng, giữ máu đẩy Cấp 8 ổn định bàn đấu.`,
      en: `Activate early (3) Collab with ${coreNamesEn} for +8% AD/AP and 7-Inspiration copies while preserving HP to stabilize at Lv 8.`,
    },
    tacticalNote,
    builderUrl: buildBuilderUrl(title.vi, units),
  };
}

function buildAutoCap5CollabSona(
  pool: StaticEntity[],
  sona: StaticEntity,
  allChampions: StaticEntity[],
  traitMap: Map<string, StaticEntity>,
  metaHints: Map<string, MetaUnitHint>,
  evaluation?: CollabEvaluationResult | null
): CollabCompSuggestion {
  const prioritizeJazzSmeech = Boolean(evaluation?.jazzSmeechCombo);
  const sonaTaxRecommended = Boolean(evaluation?.sonaTaxRecommended);
  const poolTraitFreq = new Map<string, number>();
  for (const c of pool) {
    for (const tr of c.traits || []) {
      if (isHiddenOrDummyTrait(tr)) continue;
      const res = resolveTraitEntity(tr, traitMap);
      const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
      poolTraitFreq.set(key, (poolTraitFreq.get(key) || 0) + 1);
    }
  }

  // Pick up to 4 random Collab units + locked Sona = 5 Collab total
  const rankedForCap = [...pool].sort((a, b) => {
    const scoreUnit = (u: StaticEntity): number => {
      let s = (u.cost || 1) * 6;
      for (const tr of u.traits || []) {
        if (isHiddenOrDummyTrait(tr)) continue;
        const res = resolveTraitEntity(tr, traitMap);
        const key = (res?.id || normalizeTraitKey(tr)).toLowerCase();
        const freq = poolTraitFreq.get(key) || 0;
        if (freq >= 2) s += 24;
        if (BAND_TRAIT_TOKENS.has(normalizeTraitKey(key))) s += 8;
      }
      return s;
    };
    return scoreUnit(b) - scoreUnit(a);
  });

  const selectedFour = rankedForCap.slice(0, Math.min(4, rankedForCap.length));
  const initialBoard: Array<{ entity: StaticEntity; isCollab: boolean; isSona: boolean }> = [
    ...selectedFour.map((entity) => ({
      entity,
      isCollab: true,
      isSona: false,
    })),
    {
      entity: sona,
      isCollab: true,
      isSona: true,
    },
  ];

  const fullBoard = greedyFillBoard(
    initialBoard,
    10,
    allChampions,
    traitMap,
    metaHints,
    'cap_lv10',
    prioritizeJazzSmeech
  );

  const units = decorateBoardUnits(fullBoard, traitMap, metaHints);
  const activeTraits = computeBoardActiveTraits(fullBoard, traitMap);
  const carryUnits = units.filter((u) => u.isCarry).map((u) => u.name);
  const carryUnitsEn = units.filter((u) => u.isCarry).map((u) => u.nameEn);
  const producerBand = recommendProducerBand(activeTraits, units);

  const needEmblemNoteVi =
    selectedFour.length < 4
      ? ' (Hiện có 4 tướng Hợp Tác trên sân — cần thêm 1 Ấn Hợp Tác hoặc tướng Hợp Tác thứ 5 để đủ mốc 5).'
      : '';
  const needEmblemNoteEn =
    selectedFour.length < 4
      ? ' (Currently 4 Collab units on board — requires 1 Collab Emblem or a 5th Collab unit to hit the (5) Collab breakpoint).'
      : '';

  const title: BilingualText = prioritizeJazzSmeech
    ? {
        vi: 'Khung Cap Jazz + Smeech + Sona (Cấp 10)',
        en: 'Jazz + Smeech + Sona Cap (Lv 10)',
      }
    : {
        vi: 'Khung Cap Sona 5 Collab (Cấp 9–10)',
        en: 'Cap 5 Collab + Sona (Lv 9–10)',
      };

  const tacticalNote: BilingualText | undefined = prioritizeJazzSmeech
    ? {
        vi: 'Pool 0 trùng hệ tối ưu Jazz + Smeech (7g) + Sona (7g): kích tối đa nhiều hệ lẻ và găm Smeech/Bard giữ nhịp sát thương.',
        en: '0-overlap pool unlocks Jazz + Smeech (7g) + Sona (7g): stack unique traits alongside Bard/Galio/Smeech.',
      }
    : sonaTaxRecommended
    ? {
        vi: 'Nộp Thuế Sona → Fast 10: chỉ giữ khung 3 Collab đến đủ 15 Cảm Hứng, sau đó xoay sang Sona 7g + carry 5 vàng.',
        en: 'Sona Tax → Fast 10: keep 3 Collab only until 15 Inspirations, then pivot into 7g Sona + 5g cap.',
      }
    : undefined;

  return {
    id: 'auto-cap-5-collab-sona',
    sourceType: 'auto_built',
    badgeType: 'cap_5_collab_sona',
    title,
    targetLevel: 10,
    collabCount: 5,
    units,
    activeTraits,
    carryUnits: carryUnits.length > 0 ? carryUnits : [getChampionNameVi(sona)],
    carryUnitsEn:
      carryUnitsEn.length > 0 ? carryUnitsEn : [getChampionNameEn(sona)],
    gameplayTip: {
      vi: `Đạt Cấp ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng để mở khóa Sona 7g, kích (5) Hợp Tác (+20% SMCK/SMPT) và chọn ${producerBand} cho Nhà Sản Xuất.${needEmblemNoteVi}`,
      en: `Reach Lv ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Inspirations to unlock 7g Sona, activate (5) Collab (+20% AD/AP), and link Producer to ${producerBand}.${needEmblemNoteEn}`,
    },
    producerBand,
    tacticalNote,
    builderUrl: buildBuilderUrl(title.vi, units),
  };
}

export function suggestCollabComps(
  selectedChampions: StaticEntity[],
  sonaChampion: StaticEntity | null | undefined,
  allChampions: StaticEntity[],
  allTraits: StaticEntity[],
  metaComps: MetaComp[],
  evaluation?: CollabEvaluationResult | null
): CollabCompSuggestion[] {
  // Deduplicate & exclude Sona from random pool
  const seenIds = new Set<string>();
  const pool: StaticEntity[] = [];
  for (const champ of selectedChampions) {
    if (!champ || !champ.id) continue;
    const idLower = champ.id.toLowerCase();
    if (idLower === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()) continue;
    if (seenIds.has(idLower)) continue;
    seenIds.add(idLower);
    pool.push(champ);
    if (pool.length >= COLLAB_RULES.MAX_RANDOM_SLOTS) break;
  }

  if (pool.length === 0) return [];

  const champLookup = new Map<string, StaticEntity>();
  for (const c of allChampions) {
    if (!c || !c.id) continue;
    champLookup.set(c.id.toLowerCase(), c);
    champLookup.set(normalizeUnitSlug(c.id), c);
    if (c.name) champLookup.set(c.name.toLowerCase(), c);
  }

  const sona =
    sonaChampion ??
    champLookup.get(COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()) ??
    buildFallbackSona();

  const traitMap = buildTraitEntityMap(allTraits);
  const metaHints = buildMetaUnitHints(metaComps);

  const matchedMeta = buildMatchedMetaSuggestions(
    pool,
    sona,
    champLookup,
    traitMap,
    metaComps,
    metaHints
  );

  const autoTempo3 = buildAutoTempo3Collab(
    pool,
    allChampions,
    traitMap,
    metaHints,
    evaluation
  );
  const autoCap5 = buildAutoCap5CollabSona(
    pool,
    sona,
    allChampions,
    traitMap,
    metaHints,
    evaluation
  );

  return [...matchedMeta, autoTempo3, autoCap5].slice(0, 4);
}
