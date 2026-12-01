/**
 * TFT Tool — Dynamic Meta Comps Matcher for Set 19 Collab Pools (R4)
 *
 * Matches a selected or preset Collab pool against live/baseline `meta_comps`,
 * evaluates Sona (Lv 10) unlock viability (explicit `guide_notes` + automatic
 * fallback heuristics), scores compatibility (0..100 -> Tier S..D), classifies
 * play mode ("Khung Collab trực tiếp" vs "Nộp thuế 3 Collab → Xoay bài Fast 10"),
 * and derives Producer Band hints.
 *
 * STRICT MODE: No `any` allowed. 100% deterministic.
 */

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { MetaComp, StaticEntity } from '@/types/tft';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import {
  buildTraitEntityMap,
  isHiddenOrDummyTrait,
  normalizeTraitKey,
  resolveTraitEntity,
  TRAIT_KEY_ALIASES,
} from '@/lib/adapters/trait-resolver';
import {
  COLLAB_RULES,
  ProducerBand,
  normalizeCollabChampionKey,
} from '@/lib/collab/types';

export type CollabMatchTier = 'S' | 'A' | 'B' | 'C' | 'D';

export type CollabPlayMode = 'direct_collab_frame' | 'sona_tax_fast_10';

export interface CollabMetaMatchOptions {
  championsLookup?: ReadonlyArray<StaticEntity> | ReadonlyMap<string, StaticEntity>;
  traitsLookup?: ReadonlyArray<StaticEntity> | ReadonlyMap<string, StaticEntity>;
  prioritizeSonaUnlock?: boolean; // default true
  maxRecommended?: number;
}

export interface CollabMetaMatchResult {
  comp: MetaComp;
  score: number; // 0..100
  tier: CollabMatchTier;
  matchedUnitIds: string[];
  matchedUnitNames: string[];
  matchedUnitNamesEn: string[];
  matchedTraitIds: string[];
  priorityTraitHits: string[];
  hasSonaInComp: boolean;
  isLowSonaViability: boolean;
  lowSonaReasonVi: string | null;
  lowSonaReasonEn: string | null;
  playMode: CollabPlayMode;
  playModeLabel: { vi: string; en: string };
  producerBandHint?: ProducerBand;
  scoreBreakdown: {
    unitOverlap: number;
    traitSynergy: number;
    sonaViability: number;
    metaStrength: number;
  };
}

export interface CollabMetaMatchPartition {
  recommended: CollabMetaMatchResult[];
  collapsedLowSona: CollabMetaMatchResult[];
  allSorted: CollabMetaMatchResult[];
  prioritizeSonaUnlock: boolean;
}

const PRIORITY_SYNERGY_TRAITS = new Set<string>([
  'jazz',
  'gufeng',
  'truedamage',
  'manager',
  '8bit',
  'ionicspark',
  'heartsteel',
  'kda',
  'pentakill',
]);

const ECON_TRAIT_KEYS = new Set<string>([
  'gufeng',
  'truedamage',
  'heartsteel',
  'ionicspark',
  '8bit',
  'manager',
  'jazz',
]);

const ECON_UNIT_SLUGS = new Set<string>([
  'bard',
  'twistedfate',
  'xayah',
  'missfortune',
  'drmundo',
]);

const PRODUCER_KEY_TO_BAND: ReadonlyArray<{ key: string; band: ProducerBand }> = [
  { key: 'kda', band: 'K/DA' },
  { key: 'heartsteel', band: 'Heartsteel' },
  { key: 'pentakill', band: 'Pentakill' },
  { key: 'truedamage', band: 'True Damage' },
  { key: 'ionicspark', band: 'Ionic Spark' },
];

const IGNORED_TRAIT_KEYS = new Set<string>([
  'collab',
  'hoptac',
  'producer',
  'nhasanxuat',
]);

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildDefaultChampionMap(): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();
  for (const c of SET19_CHAMPIONS) {
    const entity: StaticEntity = {
      id: c.id,
      set_id: 'TFT19',
      entity_type: 'champion',
      name: c.name,
      name_en: c.nameEn,
      icon_url: getSet19UnitArt(c.id) ?? c.icon,
      cost: c.cost,
      traits: c.traits,
      stats: { range: c.range },
      mechanics: {
        type: c.isLocked ? 'unlockable' : 'standard',
        name_en: c.nameEn,
        traits_en: c.traitsEn,
        isLocked: c.isLocked,
        unlockCategory: c.unlockCategory,
        slotsRequired: c.slotsRequired,
      },
    };
    map.set(c.id.toLowerCase(), entity);
    map.set(normalizeCollabChampionKey(c.id), entity);
    map.set(normalizeCollabChampionKey(c.name), entity);
    map.set(normalizeCollabChampionKey(c.nameEn), entity);
  }
  return map;
}

let cachedDefaultChampMap: Map<string, StaticEntity> | null = null;

function getChampionLookupMap(
  lookup?: ReadonlyArray<StaticEntity> | ReadonlyMap<string, StaticEntity>
): Map<string, StaticEntity> {
  if (!cachedDefaultChampMap) {
    cachedDefaultChampMap = buildDefaultChampionMap();
  }
  if (!lookup) return cachedDefaultChampMap;

  const map = new Map<string, StaticEntity>(cachedDefaultChampMap);
  const entries =
    lookup instanceof Map
      ? Array.from(lookup.values())
      : Array.from(lookup as ReadonlyArray<StaticEntity>);

  for (const champ of entries) {
    if (!champ || !champ.id) continue;
    map.set(champ.id.toLowerCase(), champ);
    map.set(normalizeCollabChampionKey(champ.id), champ);
    if (champ.name) map.set(normalizeCollabChampionKey(champ.name), champ);
    const nameEn = champ.name_en || champ.mechanics?.name_en;
    if (nameEn) map.set(normalizeCollabChampionKey(nameEn), champ);
  }
  return map;
}

function getTraitLookupMap(
  lookup?: ReadonlyArray<StaticEntity> | ReadonlyMap<string, StaticEntity>
): Map<string, StaticEntity> {
  if (!lookup) {
    return buildTraitEntityMap([], 'TFT19');
  }
  if (Array.isArray(lookup)) {
    return buildTraitEntityMap(Array.from(lookup), 'TFT19');
  }
  return new Map(lookup as ReadonlyMap<string, StaticEntity>);
}

export function canonicalCollabTraitKey(
  raw: string,
  traitMap: Map<string, StaticEntity>
): string {
  if (!raw || typeof raw !== 'string') return '';
  const res = resolveTraitEntity(raw, traitMap);
  const base = res ? normalizeTraitKey(res.id) : normalizeTraitKey(raw);
  return TRAIT_KEY_ALIASES[base] ?? base;
}

const LOW_SONA_CATEGORIES = new Set<string>([
  'reroll_1g',
  'reroll_2g',
  'reroll_3g',
  'hero_augment',
]);

export function evaluateCompSonaViability(comp: MetaComp): {
  isLowSonaViability: boolean;
  lowSonaReasonVi: string | null;
  lowSonaReasonEn: string | null;
} {
  const notes = comp.guide_notes;
  const category = (notes?.category || '').trim().toLowerCase();
  const playstyle = (notes?.playstyle || '').trim();
  const explicitNote = (notes?.sona_collab_note || '').trim();

  if (notes?.sona_unlock_viable === false || notes?.sona_collab_tier === 'D') {
    const fallbackVi =
      category === 'hero_augment'
        ? 'Lõi Anh Hùng roll giữ nhịp sớm, rất khó tích đủ vàng lên Cấp 10 mở khóa Sona.'
        : 'Đội hình Reroll tốn nhiều vàng ở Cấp 5–7, xác suất lên Cấp 10 mở khóa Sona rất thấp.';
    const fallbackEn =
      category === 'hero_augment'
        ? 'Hero Augment line invests early gold, making Lv 10 Sona unlock very unlikely.'
        : 'Reroll line spends gold at Lv 5–7, leaving very low odds to reach Lv 10 Sona.';

    return {
      isLowSonaViability: true,
      lowSonaReasonVi: explicitNote || fallbackVi,
      lowSonaReasonEn: fallbackEn,
    };
  }

  if (notes?.sona_unlock_viable === true) {
    return {
      isLowSonaViability: false,
      lowSonaReasonVi: null,
      lowSonaReasonEn: null,
    };
  }

  // Fallback automatic heuristic when `sona_unlock_viable` is undefined
  const catHit = LOW_SONA_CATEGORIES.has(category);
  const playstyleHit = /reroll|slow\s*roll|hyper\s*roll|hero/i.test(playstyle);
  const lowThreeStarCount = (comp.core_units || []).filter(
    (u) => (u.cost || 1) <= 2 && u.star_level === 3
  ).length;
  const threeStarLowHit = lowThreeStarCount >= 2;

  if (catHit || playstyleHit || threeStarLowHit) {
    let reasonVi: string;
    let reasonEn: string;
    if (category === 'hero_augment' || /hero/i.test(playstyle)) {
      reasonVi =
        'Lõi Anh Hùng (Hero Augment) cần roll sớm tối ưu tướng chủ lực, khó đẩy Cấp 10 mở khóa Sona.';
      reasonEn =
        'Hero Augment comp rolls early for carry upgrades, making Lv 10 Sona unlikely.';
    } else if (threeStarLowHit) {
      reasonVi = `Đội hình đánh ${lowThreeStarCount} tướng 1–2 vàng 3★ tốn nhiều vàng roll sớm, xác suất lên Cấp 10 mở Sona thấp.`;
      reasonEn = `Runs ${lowThreeStarCount} 3-star 1–2g units, draining gold needed to push Lv 10 for Sona.`;
    } else {
      reasonVi = `Lối chơi ${playstyle || category} roll sâu ở cấp thấp, khó lên Cấp 10 mở khóa Sona.`;
      reasonEn = `${playstyle || category} playstyle rolls early, leaving low Lv 10 Sona odds.`;
    }
    return {
      isLowSonaViability: true,
      lowSonaReasonVi: explicitNote || reasonVi,
      lowSonaReasonEn: reasonEn,
    };
  }

  return {
    isLowSonaViability: false,
    lowSonaReasonVi: null,
    lowSonaReasonEn: null,
  };
}

function detectProducerBandHint(
  comp: MetaComp,
  champMap: Map<string, StaticEntity>,
  traitMap: Map<string, StaticEntity>
): ProducerBand | undefined {
  const traitCounts = new Map<ProducerBand, number>();

  for (const ct of comp.core_traits || []) {
    const key = canonicalCollabTraitKey(ct.trait_id || ct.name, traitMap);
    const matched = PRODUCER_KEY_TO_BAND.find((entry) => entry.key === key);
    if (matched) {
      traitCounts.set(
        matched.band,
        Math.max(traitCounts.get(matched.band) ?? 0, ct.count || 1)
      );
    }
  }

  if (traitCounts.size > 0) {
    let bestBand: ProducerBand | undefined;
    let bestCount = -1;
    for (const [band, count] of traitCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestBand = band;
      }
    }
    return bestBand;
  }

  // Fallback: inspect core_units' traits when core_traits omits secondary band traits
  const unitCounts = new Map<ProducerBand, number>();
  for (const cu of comp.core_units || []) {
    const ent =
      champMap.get(cu.champion_id.toLowerCase()) ??
      champMap.get(normalizeCollabChampionKey(cu.champion_id));
    if (!ent) continue;
    for (const tr of ent.traits || []) {
      const key = canonicalCollabTraitKey(tr, traitMap);
      const matched = PRODUCER_KEY_TO_BAND.find((entry) => entry.key === key);
      if (matched) {
        unitCounts.set(matched.band, (unitCounts.get(matched.band) ?? 0) + 1);
      }
    }
  }

  let bestUnitBand: ProducerBand | undefined;
  let bestUnitCount = 0;
  for (const [band, count] of unitCounts.entries()) {
    if (count > bestUnitCount) {
      bestUnitCount = count;
      bestUnitBand = band;
    }
  }
  return bestUnitBand;
}

function scoreToTier(score: number): CollabMatchTier {
  if (score >= 75) return 'S';
  if (score >= 58) return 'A';
  if (score >= 42) return 'B';
  if (score >= 26) return 'C';
  return 'D';
}

export function matchCollabToMetaComps(
  selectedOrGroupUnits: ReadonlyArray<StaticEntity | string>,
  metaComps: ReadonlyArray<MetaComp>,
  options: CollabMetaMatchOptions = {}
): CollabMetaMatchPartition {
  const prioritizeSonaUnlock = options.prioritizeSonaUnlock ?? true;
  const champMap = getChampionLookupMap(options.championsLookup);
  const traitMap = getTraitLookupMap(options.traitsLookup);

  // Resolve unique Collab pool units (excluding Sona 7g)
  const poolUnits: StaticEntity[] = [];
  const poolIdSet = new Set<string>();
  const poolSlugSet = new Set<string>();
  const sonaLower = COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase();

  for (const item of selectedOrGroupUnits) {
    const rawId = typeof item === 'string' ? item : item?.id;
    if (!rawId) continue;
    const resolved =
      champMap.get(rawId.toLowerCase()) ??
      champMap.get(normalizeCollabChampionKey(rawId)) ??
      (typeof item === 'object' ? item : undefined);
    if (!resolved || !resolved.id) continue;
    const idLower = resolved.id.toLowerCase();
    const slug = normalizeCollabChampionKey(resolved.id);
    if (idLower === sonaLower || slug === 'sona') continue;
    if (poolIdSet.has(idLower)) continue;
    poolIdSet.add(idLower);
    poolSlugSet.add(slug);
    poolUnits.push(resolved);
  }

  if (poolUnits.length === 0 || metaComps.length === 0) {
    return {
      recommended: [],
      collapsedLowSona: [],
      allSorted: [],
      prioritizeSonaUnlock,
    };
  }

  // Collect canonical trait keys present in the selected Collab pool
  const poolTraitKeys = new Set<string>();
  for (const unit of poolUnits) {
    const traits = [...(unit.traits || []), ...(unit.mechanics?.traits_en || [])];
    for (const tr of traits) {
      const resolved = resolveTraitEntity(tr, traitMap);
      if (!resolved && isHiddenOrDummyTrait(tr)) continue;
      const key = canonicalCollabTraitKey(tr, traitMap);
      if (!key || IGNORED_TRAIT_KEYS.has(key)) continue;
      poolTraitKeys.add(key);
    }
  }

  const allMatches: CollabMetaMatchResult[] = [];

  for (const comp of metaComps) {
    const coreUnits = comp.core_units || [];
    if (coreUnits.length === 0) continue;

    // 1. Unit overlap (excluding Sona) + check if Sona is in comp
    const matchedUnitIds: string[] = [];
    const matchedUnitNames: string[] = [];
    const matchedUnitNamesEn: string[] = [];
    const seenMatchedLower = new Set<string>();
    let rawUnitOverlap = 0;
    let hasSonaInComp = false;

    for (const cu of coreUnits) {
      const cuLower = cu.champion_id.toLowerCase();
      const cuSlug = normalizeCollabChampionKey(cu.champion_id);
      if (cuLower === sonaLower || cuSlug === 'sona') {
        hasSonaInComp = true;
        continue;
      }

      if (poolIdSet.has(cuLower) || poolSlugSet.has(cuSlug)) {
        const entity =
          champMap.get(cuLower) ??
          champMap.get(cuSlug) ??
          poolUnits.find((u) => normalizeCollabChampionKey(u.id) === cuSlug);
        const canonicalId = entity?.id || cu.champion_id;
        const canonicalLower = canonicalId.toLowerCase();
        if (seenMatchedLower.has(canonicalLower)) continue;
        seenMatchedLower.add(canonicalLower);

        matchedUnitIds.push(canonicalId);
        matchedUnitNames.push(entity?.name || cu.name || canonicalId);
        matchedUnitNamesEn.push(
          entity?.name_en || entity?.mechanics?.name_en || cu.name || canonicalId
        );

        const cost = cu.cost || entity?.cost || 1;
        if (cost >= 5) rawUnitOverlap += 16;
        else if (cost === 4) rawUnitOverlap += 13;
        else if (cost === 3) rawUnitOverlap += 9;
        else rawUnitOverlap += 6;

        if (cu.is_carry || cu.is_main_tank) {
          rawUnitOverlap += 3;
        }
      }
    }

    if (hasSonaInComp) {
      rawUnitOverlap += 8;
    }
    const unitOverlap = Math.round(clamp(rawUnitOverlap, 0, 45));

    // 2. Trait synergy
    const matchedTraitIds: string[] = [];
    const priorityTraitHits: string[] = [];
    const seenCompTraitKeys = new Set<string>();
    const compTraitKeys = new Set<string>();
    let rawTraitSynergy = 0;

    for (const ct of comp.core_traits || []) {
      const rawTrait = ct.trait_id || ct.name;
      if (!rawTrait) continue;
      const key = canonicalCollabTraitKey(rawTrait, traitMap);
      if (!key || IGNORED_TRAIT_KEYS.has(key) || seenCompTraitKeys.has(key)) {
        continue;
      }
      seenCompTraitKeys.add(key);
      compTraitKeys.add(key);

      if (poolTraitKeys.has(key)) {
        const resolved = resolveTraitEntity(rawTrait, traitMap);
        matchedTraitIds.push(resolved?.id || ct.trait_id || rawTrait);
        if (PRIORITY_SYNERGY_TRAITS.has(key)) {
          priorityTraitHits.push(key);
          rawTraitSynergy += 7;
        } else {
          rawTraitSynergy += 4;
        }
      }
    }
    const traitSynergy = Math.round(clamp(rawTraitSynergy, 0, 25));

    // Filter out completely unrelated comps
    if (matchedUnitIds.length === 0 && matchedTraitIds.length < 2) {
      continue;
    }

    // 3. Sona Lv 10 Viability
    const viability = evaluateCompSonaViability(comp);
    let rawSonaViability = 0;
    if (!viability.isLowSonaViability) {
      const category = (comp.guide_notes?.category || '').trim().toLowerCase();
      const playstyle = (comp.guide_notes?.playstyle || '').trim();
      if (
        category === 'exodia_9_10' ||
        category === 'exodia_fast9_10' ||
        hasSonaInComp
      ) {
        rawSonaViability = 16;
      } else if (
        category === 'fast_8' ||
        /fast\s*8|fast\s*9|fast\s*10|lv\s*10|lên\s*11|lên\s*9/i.test(playstyle)
      ) {
        rawSonaViability = 12;
      } else if (comp.guide_notes?.sona_unlock_viable === true) {
        rawSonaViability = 8;
      } else {
        rawSonaViability = 6;
      }

      const hasEconTrait = Array.from(compTraitKeys).some((k) =>
        ECON_TRAIT_KEYS.has(k)
      );
      const hasEconUnit = coreUnits.some((cu) =>
        ECON_UNIT_SLUGS.has(normalizeCollabChampionKey(cu.champion_id))
      );
      if (hasEconTrait || hasEconUnit) {
        rawSonaViability += 4;
      } else if (
        comp.guide_notes?.sona_collab_tier === 'S' ||
        comp.guide_notes?.sona_collab_tier === 'A'
      ) {
        rawSonaViability += 2;
      }
    }
    const sonaViability = Math.round(clamp(rawSonaViability, 0, 20));

    // 4. Meta Strength (0..10)
    const avgPlacement =
      typeof comp.avg_placement === 'number' && comp.avg_placement > 0
        ? comp.avg_placement
        : 4.2;
    let rawMetaStrength = clamp(Math.round((4.8 - avgPlacement) * 6), 0, 8);
    if (comp.tier_override === 'S') rawMetaStrength += 2;
    else if (comp.tier_override === 'A') rawMetaStrength += 1;
    const metaStrength = Math.round(clamp(rawMetaStrength, 0, 10));

    const score = Math.round(
      clamp(unitOverlap + traitSynergy + sonaViability + metaStrength, 0, 100)
    );

    let tier = scoreToTier(score);
    if (viability.isLowSonaViability && prioritizeSonaUnlock) {
      if (comp.guide_notes?.sona_collab_tier === 'D') {
        tier = 'D';
      } else if (tier === 'S' || tier === 'A' || tier === 'B') {
        tier = 'C';
      }
    }

    const playMode: CollabPlayMode =
      matchedUnitIds.length >= 2 ? 'direct_collab_frame' : 'sona_tax_fast_10';
    const playModeLabel =
      playMode === 'direct_collab_frame'
        ? { vi: 'Khung Collab trực tiếp', en: 'Direct Collab Frame' }
        : {
            vi: 'Nộp thuế 3 Collab → Xoay bài Fast 10',
            en: 'Sona Tax 3 Collab → Fast 10',
          };

    const producerBandHint = detectProducerBandHint(comp, champMap, traitMap);

    allMatches.push({
      comp,
      score,
      tier,
      matchedUnitIds,
      matchedUnitNames,
      matchedUnitNamesEn,
      matchedTraitIds,
      priorityTraitHits,
      hasSonaInComp,
      isLowSonaViability: viability.isLowSonaViability,
      lowSonaReasonVi: viability.lowSonaReasonVi,
      lowSonaReasonEn: viability.lowSonaReasonEn,
      playMode,
      playModeLabel,
      producerBandHint,
      scoreBreakdown: {
        unitOverlap,
        traitSynergy,
        sonaViability,
        metaStrength,
      },
    });
  }

  allMatches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.matchedUnitIds.length !== a.matchedUnitIds.length) {
      return b.matchedUnitIds.length - a.matchedUnitIds.length;
    }
    return (a.comp.avg_placement ?? 4.5) - (b.comp.avg_placement ?? 4.5);
  });

  const recommendedRaw = prioritizeSonaUnlock
    ? allMatches.filter((m) => !m.isLowSonaViability)
    : allMatches;

  const recommended =
    typeof options.maxRecommended === 'number'
      ? recommendedRaw.slice(0, Math.max(0, options.maxRecommended))
      : recommendedRaw;

  const collapsedLowSona = prioritizeSonaUnlock
    ? allMatches.filter((m) => m.isLowSonaViability)
    : [];

  return {
    recommended,
    collapsedLowSona,
    allSorted: allMatches,
    prioritizeSonaUnlock,
  };
}
