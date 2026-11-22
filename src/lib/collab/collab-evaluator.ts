/**
 * TFT Tool — Set 19 Collab Pool Evaluator (4-Pillar Deterministic Scoring)
 *
 * Evaluates a pool of 3–6 random Set 19 Collab champions alongside the locked
 * Sona (7g) anchor across 4 weighted pillars:
 * - earlyTempo (30%)      — Stage 2–3 (3) Collab activation & cost curve
 * - traitOverlap (30%)    — Shared non-unique traits & breakpoint cohesion
 * - inspirationPace (20%) — Damage-instance cadence (8 hits -> Inspiration, 7 -> Copy, 15 -> Sona)
 * - metaSynergy (20%)     — Overlap with real MetaComps & optional EntityTelemetry
 *
 * STRICT MODE: No `any` allowed. 100% deterministic.
 */

import {
  EntityTelemetry,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import {
  buildTraitEntityMap,
  isHiddenOrDummyTrait,
  normalizeTraitKey,
  resolveTraitEntity,
} from '@/lib/adapters/trait-resolver';
import { isUnlockableChampion } from '@/lib/adapters/set-mechanic';
import {
  BilingualText,
  COLLAB_RULES,
  CollabCostStats,
  CollabEvaluationResult,
  CollabRecommendation,
  CollabSharedTrait,
  CollabTier,
  CollabVerdict,
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundScore(value: number): number {
  return Math.round(clamp(value, 0, 100));
}

function getChampionNameVi(champ: StaticEntity): string {
  return champ.name || champ.id;
}

function getChampionNameEn(champ: StaticEntity): string {
  return champ.name_en || champ.mechanics?.name_en || champ.name || champ.id;
}

function formatNameList(names: string[], maxItems: number = 3): string {
  const unique = Array.from(new Set(names.filter(Boolean)));
  if (unique.length === 0) return '';
  if (unique.length <= maxItems) return unique.join(', ');
  return `${unique.slice(0, maxItems).join(', ')} (+${unique.length - maxItems})`;
}

function normalizeUnitSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/[^a-z0-9]/g, '');
}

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

const FAST_CADENCE_TRAIT_TOKENS = new Set<string>([
  'swiftstriker',
  'tockick',
  'tockich',
  'hitmaker',
  'taohit',
  'trickshot',
  'xathuatsu',
  'prodigy',
  'thandong',
  'arcanist',
  'phapsu',
  'hyperpop',
  'edm',
  'choreographer',
  'biendao',
]);

const DURABLE_TANK_TRAIT_TOKENS = new Set<string>([
  'bodyguard',
  'vesi',
  'juggernaut',
  'dungsi',
  'frontman',
  'chuxuong',
  'encore',
  'taidien',
  'rnb',
  'rb',
  'country',
  'dongque',
  'recordmogul',
  'trumphathanh',
]);

function isFrontlineUnit(champ: StaticEntity): boolean {
  const range = champ.stats?.range;
  if (typeof range === 'number' && range > 0) {
    return range <= 2;
  }
  const traits = [...(champ.traits || []), ...(champ.mechanics?.traits_en || [])];
  for (const tr of traits) {
    if (FRONTLINE_TRAIT_TOKENS.has(normalizeTraitKey(tr))) {
      return true;
    }
  }
  return false;
}

function getTraitBreakpoints(traitEntity: StaticEntity | null): number[] {
  const bps = traitEntity?.stats?.breakpoints;
  if (Array.isArray(bps) && bps.length > 0) {
    return [...bps].sort((a, b) => a - b);
  }
  return [2, 4, 6];
}

function isUniqueTraitEntity(traitEntity: StaticEntity | null, rawName: string): boolean {
  if (!traitEntity) {
    const key = normalizeTraitKey(rawName);
    return key === 'producer' || key === 'nhasanxuat';
  }
  const idLower = traitEntity.id.toLowerCase();
  if (
    idLower === COLLAB_RULES.COLLAB_TRAIT_ID.toLowerCase() ||
    idLower === COLLAB_RULES.PRODUCER_TRAIT_ID.toLowerCase()
  ) {
    return true;
  }
  const bps = getTraitBreakpoints(traitEntity);
  return bps.length === 1 && bps[0] === 1;
}

export function scoreToCollabTier(score: number): CollabTier {
  if (score >= 82) return 'S';
  if (score >= 68) return 'A';
  if (score >= 52) return 'B';
  if (score >= 36) return 'C';
  return 'D';
}

function resolveVerdict(score: number): CollabVerdict {
  if (score >= 76) return 'auto_play';
  if (score >= 58) return 'flex_play';
  if (score >= 40) return 'situational';
  return 'skip';
}

interface InternalTraitEntry {
  id: string;
  name: string;
  nameEn: string;
  iconUrl?: string;
  breakpoints: number[];
  champions: StaticEntity[];
}

export function evaluateCollabPool(
  selectedChampions: StaticEntity[],
  sonaChampion: StaticEntity | null | undefined,
  allChampions: StaticEntity[],
  allTraits: StaticEntity[],
  metaComps: MetaComp[],
  telemetry: EntityTelemetry[] = []
): CollabEvaluationResult {
  // Deduplicate selected champions & exclude fixed Sona anchor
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

  const sona =
    sonaChampion ??
    allChampions.find(
      (c) => c.id.toLowerCase() === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()
    ) ??
    null;

  const traitMap = buildTraitEntityMap(allTraits);

  // Cost distribution
  const costs = pool.map((c) => Math.max(1, c.cost || 1));
  const earlyCount = costs.filter((c) => c <= 2).length;
  const midCount = costs.filter((c) => c === 3).length;
  const highCostCount = costs.filter((c) => c >= 4).length;
  const costLe3Count = earlyCount + midCount;
  const avgCost =
    costs.length > 0
      ? Number((costs.reduce((acc, v) => acc + v, 0) / costs.length).toFixed(2))
      : 0;

  const costStats: CollabCostStats = {
    avgCost,
    earlyCount,
    midCount,
    highCostCount,
  };

  if (pool.length === 0) {
    const emptySub: CollabEvaluationResult['subScores'] = {
      earlyTempo: {
        score: 0,
        weight: 0.3,
        label: { vi: 'Nhịp Đầu Trận', en: 'Early Tempo' },
        detail: {
          vi: 'Chưa có tướng Collab ngẫu nhiên được chọn.',
          en: 'No random Collab champions selected yet.',
        },
      },
      traitOverlap: {
        score: 0,
        weight: 0.3,
        label: { vi: 'Trùng Tộc Hệ', en: 'Trait Overlap' },
        detail: {
          vi: 'Cần tối thiểu 3 tướng để phân tích trùng tộc hệ.',
          en: 'Select at least 3 champions to evaluate trait overlap.',
        },
      },
      inspirationPace: {
        score: 0,
        weight: 0.2,
        label: { vi: 'Tốc Độ Cảm Hứng', en: 'Inspiration Pace' },
        detail: {
          vi: 'Chưa đủ dữ liệu nhịp sát thương.',
          en: 'Insufficient units to estimate Inspiration pace.',
        },
      },
      metaSynergy: {
        score: 0,
        weight: 0.2,
        label: { vi: 'Khớp Meta', en: 'Meta Synergy' },
        detail: {
          vi: 'Chưa có khớp đội hình Meta.',
          en: 'No Meta comp overlap computed.',
        },
      },
    };
    return {
      score: 0,
      tier: 'D',
      verdict: 'skip',
      recommendation: 'skip',
      recommendationLabel: { vi: 'Bỏ qua', en: 'Skip' },
      rationale: {
        vi: 'Hãy chọn từ 3 đến 6 tướng Collab ngẫu nhiên để đánh giá sức mạnh pool.',
        en: 'Select 3 to 6 random Collab champions to evaluate pool strength.',
      },
      subScores: emptySub,
      strengths: [],
      weaknesses: [],
      sharedTraits: [],
      costStats,
    };
  }

  // ── 1. Early Tempo (30%) ──────────────────────────────────────────────────
  const sortedCosts = [...costs].sort((a, b) => a - b);
  const cheapestThree = sortedCosts.slice(0, Math.min(3, sortedCosts.length));
  const cheapest3Avg =
    cheapestThree.reduce((acc, v) => acc + v, 0) / cheapestThree.length;

  const cheapest3Score = clamp(((4.5 - cheapest3Avg) / 3.2) * 88 + 10, 8, 98);
  const avgCostFactor = clamp(((4.6 - avgCost) / 3.0) * 85 + 12, 8, 96);
  const stage2Bonus = earlyCount >= 2 ? 6 : earlyCount === 1 ? 2 : 0;
  const missingEarlyActivatorPenalty =
    costLe3Count < 3 ? (3 - costLe3Count) * 8 : 0;
  const lockedHighCostUnits = pool.filter(
    (c) => (c.cost || 1) >= 4 && isUnlockableChampion(c.mechanics)
  );
  const lockedHighPenalty = Math.min(16, lockedHighCostUnits.length * 5);

  const earlyTempoScore = roundScore(
    0.65 * cheapest3Score +
      0.35 * avgCostFactor +
      stage2Bonus -
      missingEarlyActivatorPenalty -
      lockedHighPenalty
  );

  const cheapNamesVi = formatNameList(
    pool.filter((c) => (c.cost || 1) <= 3).map(getChampionNameVi)
  );
  const cheapNamesEn = formatNameList(
    pool.filter((c) => (c.cost || 1) <= 3).map(getChampionNameEn)
  );
  const expensiveNamesVi = formatNameList(
    pool.filter((c) => (c.cost || 1) >= 4).map(getChampionNameVi)
  );
  const expensiveNamesEn = formatNameList(
    pool.filter((c) => (c.cost || 1) >= 4).map(getChampionNameEn)
  );

  const earlyTempoDetail: BilingualText =
    costLe3Count >= 3
      ? {
          vi: `${costLe3Count}/${pool.length} tướng giá 1–3v (${cheapNamesVi}), kích (3) Hợp Tác sớm ở Stage 2–3.`,
          en: `${costLe3Count}/${pool.length} units cost 1–3g (${cheapNamesEn}), activating (3) Collab smoothly in Stage 2–3.`,
        }
      : {
          vi: `Chỉ có ${costLe3Count} tướng 1–3v (TB ${avgCost}v); pool nặng 4–5v (${expensiveNamesVi}) làm chậm mốc (3) Hợp Tác.`,
          en: `Only ${costLe3Count} unit(s) at 1–3g (avg ${avgCost}g); heavy 4–5g curve (${expensiveNamesEn}) stalls (3) Collab.`,
        };

  // ── 2. Trait Overlap (30%) ────────────────────────────────────────────────
  const traitBuckets = new Map<string, InternalTraitEntry>();
  const championConnectedCount = new Map<string, number>();

  for (const champ of pool) {
    const rawTraits = champ.traits || [];
    const seenTraitForUnit = new Set<string>();
    for (const rawTrait of rawTraits) {
      if (isHiddenOrDummyTrait(rawTrait)) continue;
      const resolved = resolveTraitEntity(rawTrait, traitMap);
      if (isUniqueTraitEntity(resolved, rawTrait)) continue;

      const traitId = resolved?.id || rawTrait;
      const key = traitId.toLowerCase();
      if (seenTraitForUnit.has(key)) continue;
      seenTraitForUnit.add(key);

      const nameVi = resolved?.name || rawTrait;
      const nameEn =
        resolved?.name_en || resolved?.mechanics?.name_en || resolved?.name || rawTrait;
      const breakpoints = getTraitBreakpoints(resolved);

      const existing = traitBuckets.get(key);
      if (existing) {
        existing.champions.push(champ);
      } else {
        traitBuckets.set(key, {
          id: traitId,
          name: nameVi,
          nameEn,
          iconUrl: resolved?.icon_url,
          breakpoints,
          champions: [champ],
        });
      }
    }
  }

  const sharedEntries = Array.from(traitBuckets.values())
    .filter((entry) => entry.champions.length >= 2)
    .sort((a, b) => {
      const aHit = a.champions.length >= a.breakpoints[0] ? 1 : 0;
      const bHit = b.champions.length >= b.breakpoints[0] ? 1 : 0;
      if (aHit !== bHit) return bHit - aHit;
      return b.champions.length - a.champions.length;
    });

  for (const entry of sharedEntries) {
    for (const champ of entry.champions) {
      championConnectedCount.set(
        champ.id,
        (championConnectedCount.get(champ.id) || 0) + 1
      );
    }
  }

  let breakpointPts = 0;
  let activeOverlapCount = 0;
  for (const entry of sharedEntries) {
    const count = entry.champions.length;
    const minBp = entry.breakpoints[0] ?? 2;
    if (count >= minBp) {
      activeOverlapCount += 1;
      // First active shared trait gives largest boost, subsequent stack diminishingly
      breakpointPts += activeOverlapCount === 1 ? 28 : activeOverlapCount === 2 ? 20 : 14;
      const secondBp = entry.breakpoints[1];
      if (typeof secondBp === 'number' && count >= secondBp) {
        breakpointPts += 10;
      }
    } else {
      // Near-breakpoint (e.g. 2/3 of a Band)
      breakpointPts += 12;
    }
  }

  const connectedUnits = pool.filter(
    (c) => (championConnectedCount.get(c.id) || 0) > 0
  ).length;
  const cohesionRatio = connectedUnits / pool.length;
  const orphanCount = pool.length - connectedUnits;
  const orphanPenalty = orphanCount >= 3 ? (orphanCount - 2) * 5 : 0;

  const traitOverlapScore = roundScore(
    12 + Math.min(54, breakpointPts) + cohesionRatio * 34 - orphanPenalty
  );

  const sharedTraits: CollabSharedTrait[] = sharedEntries.map((entry) => ({
    id: entry.id,
    name: entry.name,
    nameEn: entry.nameEn,
    count: entry.champions.length,
    championNames: entry.champions.map(getChampionNameVi),
    iconUrl: entry.iconUrl,
  }));

  const traitOverlapDetail: BilingualText =
    sharedTraits.length > 0
      ? {
          vi: `${sharedTraits.length} tộc/hệ trùng (${sharedTraits
            .slice(0, 2)
            .map((t) => `${t.name} ${t.count}`)
            .join(', ')}), ${connectedUnits}/${pool.length} tướng liên kết.`,
          en: `${sharedTraits.length} shared trait(s) (${sharedTraits
            .slice(0, 2)
            .map((t) => `${t.nameEn} ${t.count}`)
            .join(', ')}), ${connectedUnits}/${pool.length} units linked.`,
        }
      : {
          vi: 'Các tướng chưa chia sẻ tộc/hệ chung nào, dễ dư slot chết khi kẹp bài.',
          en: 'No shared non-unique traits among selected units, risking dead board slots.',
        };

  // ── 3. Inspiration Pace (20%) ─────────────────────────────────────────────
  // Every 8 damage instances dealt/taken -> 1 Inspiration; every 7 -> Copy; 15 + Lv10 -> Sona
  const frontliners = pool.filter(isFrontlineUnit);
  const backliners = pool.filter((c) => !isFrontlineUnit(c));

  const minRoleCount = Math.min(frontliners.length, backliners.length);
  const balanceScore =
    frontliners.length > 0 && backliners.length > 0
      ? clamp(58 + minRoleCount * 18, 55, 96)
      : pool.length >= 3
      ? 34
      : 28;

  let cadenceSum = 0;
  for (const champ of pool) {
    let unitCadence = 45;
    const aspd = champ.stats?.attackSpeed ?? 0.7;
    if (aspd >= 0.85) unitCadence += 22;
    else if (aspd >= 0.75) unitCadence += 14;
    else if (aspd >= 0.68) unitCadence += 6;

    const maxMana = champ.stats?.maxMana ?? 80;
    if (maxMana > 0 && maxMana <= 60) unitCadence += 18;
    else if (maxMana > 0 && maxMana <= 80) unitCadence += 10;

    const unitTraitTokens = [
      ...(champ.traits || []),
      ...(champ.mechanics?.traits_en || []),
    ].map(normalizeTraitKey);
    if (unitTraitTokens.some((t) => FAST_CADENCE_TRAIT_TOKENS.has(t))) {
      unitCadence += 16;
    }
    if (unitTraitTokens.some((t) => DURABLE_TANK_TRAIT_TOKENS.has(t))) {
      unitCadence += 14;
    }
    cadenceSum += clamp(unitCadence, 25, 100);
  }
  const avgCadenceScore = cadenceSum / pool.length;

  const uptimeScore =
    costLe3Count >= 3
      ? 92
      : costLe3Count === 2
      ? 62
      : costLe3Count === 1
      ? 35
      : 15;

  const inspirationPaceScore = roundScore(
    0.35 * balanceScore + 0.35 * avgCadenceScore + 0.30 * uptimeScore
  );

  const inspirationDetail: BilingualText = {
    vi: `${frontliners.length} tuyến trước / ${backliners.length} tuyến sau, ${costLe3Count} tướng kích sớm để gom mốc ${COLLAB_RULES.COPY_REWARD_INTERVAL} & ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng.`,
    en: `${frontliners.length} frontline / ${backliners.length} backline, ${costLe3Count} early activator(s) for ${COLLAB_RULES.COPY_REWARD_INTERVAL}-copy & ${COLLAB_RULES.SONA_UNLOCK.inspirations}-Sona pace.`,
  };

  // ── 4. Meta Synergy (20%) ─────────────────────────────────────────────────
  const poolIdSet = new Set(pool.map((c) => c.id.toLowerCase()));
  const poolSlugSet = new Set(pool.map((c) => normalizeUnitSlug(c.id)));
  const poolById = new Map<string, StaticEntity>();
  const poolBySlug = new Map<string, StaticEntity>();
  for (const c of pool) {
    poolById.set(c.id.toLowerCase(), c);
    poolBySlug.set(normalizeUnitSlug(c.id), c);
  }
  const poolTraitKeys = new Set<string>();
  for (const c of pool) {
    for (const tr of c.traits || []) {
      if (!isHiddenOrDummyTrait(tr)) {
        const res = resolveTraitEntity(tr, traitMap);
        poolTraitKeys.add((res?.id || normalizeTraitKey(tr)).toLowerCase());
      }
    }
  }

  let bestCompMatchScore = 26;
  let bestComp: MetaComp | null = null;
  let bestOverlapUnits: string[] = [];
  let bestOverlapUnitsEn: string[] = [];

  const unitMetaPresence = new Map<string, { weightSum: number; appearances: number }>();

  for (const comp of metaComps) {
    const placement = comp.avg_placement > 0 ? comp.avg_placement : 4.2;
    const compQuality = clamp((5.0 - placement) / 1.7, 0.55, 1.25);

    const matchedNames: string[] = [];
    const matchedNamesEn: string[] = [];
    let matchedCarryOrTank = 0;

    for (const cu of comp.core_units || []) {
      const cuIdLower = cu.champion_id.toLowerCase();
      const cuSlug = normalizeUnitSlug(cu.champion_id);
      const roleWeight = cu.is_carry || cu.is_main_tank ? 1.4 : 1.0;

      const prevPresence = unitMetaPresence.get(cuIdLower) || {
        weightSum: 0,
        appearances: 0,
      };
      unitMetaPresence.set(cuIdLower, {
        weightSum: prevPresence.weightSum + compQuality * roleWeight,
        appearances: prevPresence.appearances + 1,
      });

      if (poolIdSet.has(cuIdLower) || poolSlugSet.has(cuSlug)) {
        const matchedChamp = poolById.get(cuIdLower) ?? poolBySlug.get(cuSlug);
        matchedNames.push(
          matchedChamp ? getChampionNameVi(matchedChamp) : cu.name || cu.champion_id
        );
        matchedNamesEn.push(
          matchedChamp ? getChampionNameEn(matchedChamp) : cu.name || cu.champion_id
        );
        if (cu.is_carry || cu.is_main_tank) {
          matchedCarryOrTank += 1;
        }
      }
    }

    let compTraitOverlap = 0;
    for (const ct of comp.core_traits || []) {
      const res = resolveTraitEntity(ct.trait_id || ct.name, traitMap);
      const key = (res?.id || normalizeTraitKey(ct.trait_id || ct.name)).toLowerCase();
      if (poolTraitKeys.has(key)) {
        compTraitOverlap += 1;
      }
    }

    const rawCompScore =
      (matchedNames.length >= 3
        ? 86 + (matchedNames.length - 3) * 6
        : matchedNames.length === 2
        ? 70
        : matchedNames.length === 1
        ? 46 + compTraitOverlap * 7
        : 22 + compTraitOverlap * 6) +
      matchedCarryOrTank * 5;

    const weightedCompScore = clamp(rawCompScore * (0.78 + 0.22 * compQuality), 18, 98);
    if (weightedCompScore > bestCompMatchScore) {
      bestCompMatchScore = weightedCompScore;
      bestComp = comp;
      bestOverlapUnits = matchedNames;
      bestOverlapUnitsEn = matchedNamesEn;
    }
  }

  // Unit-level meta baseline (telemetry if present, otherwise derived from metaComps + cost)
  const telemetryByUnit = new Map<string, EntityTelemetry>();
  for (const row of telemetry) {
    if (row.entity_type === 'unit' && row.id) {
      telemetryByUnit.set(row.id.toLowerCase(), row);
    }
  }

  let unitQualitySum = 0;
  for (const champ of pool) {
    const tel = telemetryByUnit.get(champ.id.toLowerCase());
    if (tel) {
      const tierBonus =
        tel.tier === 'S'
          ? 92
          : tel.tier === 'A'
          ? 80
          : tel.tier === 'B'
          ? 65
          : tel.tier === 'C'
          ? 48
          : 34;
      unitQualitySum += tierBonus;
    } else {
      const presence = unitMetaPresence.get(champ.id.toLowerCase());
      if (presence && presence.appearances > 0) {
        unitQualitySum += clamp(58 + presence.weightSum * 16, 52, 92);
      } else {
        // Non-meta flex unit still contributes based on cost/utility
        const cost = champ.cost || 1;
        unitQualitySum += cost >= 4 ? 54 : cost === 3 ? 48 : 44;
      }
    }
  }
  const avgUnitMetaQuality = unitQualitySum / pool.length;

  const metaSynergyScore = roundScore(
    metaComps.length > 0
      ? 0.68 * bestCompMatchScore + 0.32 * avgUnitMetaQuality
      : avgUnitMetaQuality
  );

  const metaSynergyDetail: BilingualText =
    bestComp && bestOverlapUnits.length > 0
      ? {
          vi: `Trùng ${bestOverlapUnits.length} tướng (${formatNameList(bestOverlapUnits)}) với ${bestComp.custom_name || 'khung Meta'}.`,
          en: `Shares ${bestOverlapUnitsEn.length} unit(s) (${formatNameList(bestOverlapUnitsEn)}) with ${bestComp.guide_notes?.custom_name_en || bestComp.custom_name || 'Meta shell'}.`,
        }
      : {
          vi: 'Ít trùng lõi meta trực tiếp, cần xoay bài theo hướng khung tự dựng.',
          en: 'Limited direct meta core overlap; best played via an auto-built flex shell.',
        };

  // ── 5. Aggregate Score, Tier, Verdict & Recommendation ────────────────────
  const totalScore = roundScore(
    0.30 * earlyTempoScore +
      0.30 * traitOverlapScore +
      0.20 * inspirationPaceScore +
      0.20 * metaSynergyScore
  );

  const tier = scoreToCollabTier(totalScore);
  const verdict = resolveVerdict(totalScore);

  let recommendation: CollabRecommendation;
  let recommendationLabel: BilingualText;

  if (totalScore < 40 || tier === 'D') {
    recommendation = 'skip';
    recommendationLabel = { vi: 'Bỏ qua', en: 'Skip' };
  } else if (
    traitOverlapScore >= 70 &&
    inspirationPaceScore >= 64 &&
    pool.length >= 4 &&
    totalScore >= 70
  ) {
    recommendation = 'five_collab_vertical';
    recommendationLabel = { vi: '5 Collab Vertical', en: '5 Collab Vertical' };
  } else if (earlyTempoScore >= 60 && (metaSynergyScore >= 56 || totalScore >= 62)) {
    recommendation = 'three_collab_fast_9';
    recommendationLabel = {
      vi: '3 Collab Tempo → Fast 9/10',
      en: '3 Collab Tempo → Fast 9/10',
    };
  } else {
    recommendation = 'three_collab_econ_only';
    recommendationLabel = {
      vi: 'Chỉ kẹp 3 Collab lấy tài nguyên',
      en: 'Splash 3 Collab for Econ/Copies',
    };
  }

  // ── 6. Concrete Bilingual Strengths & Weaknesses ──────────────────────────
  const strengths: BilingualText[] = [];
  const weaknesses: BilingualText[] = [];

  // Strengths
  if (earlyTempoScore >= 62 && cheapNamesVi) {
    strengths.push({
      vi: `Đầu trận mượt với ${cheapNamesVi} (TB ${avgCost}v): dễ kích (3) Hợp Tác từ Stage 2 để tích sớm mốc ${COLLAB_RULES.COPY_REWARD_INTERVAL} Cảm Hứng nhận bản sao.`,
      en: `Smooth opener via ${cheapNamesEn} (avg ${avgCost}g): hits (3) Collab in Stage 2 to farm ${COLLAB_RULES.COPY_REWARD_INTERVAL}-Inspiration copies early.`,
    });
  }

  if (sharedTraits.length > 0) {
    const topTrait = sharedTraits[0];
    const topTraitEnNames = formatNameList(
      sharedEntries[0].champions.map(getChampionNameEn)
    );
    const secondNoteVi =
      sharedTraits.length > 1
        ? ` cùng ${sharedTraits[1].name} (${sharedTraits[1].count})`
        : '';
    const secondNoteEn =
      sharedTraits.length > 1
        ? ` plus ${sharedTraits[1].nameEn} (${sharedTraits[1].count})`
        : '';
    strengths.push({
      vi: `Liên kết tộc hệ tự nhiên qua ${topTrait.name} (${topTrait.count}: ${formatNameList(topTrait.championNames)})${secondNoteVi}, tiết kiệm ô đội hình.`,
      en: `Clean trait synergy via ${topTrait.nameEn} (${topTrait.count}: ${topTraitEnNames})${secondNoteEn}, minimizing dead board slots.`,
    });
  }

  if (frontliners.length > 0 && backliners.length > 0) {
    const flNamesVi = formatNameList(frontliners.map(getChampionNameVi), 2);
    const blNamesVi = formatNameList(backliners.map(getChampionNameVi), 2);
    const flNamesEn = formatNameList(frontliners.map(getChampionNameEn), 2);
    const blNamesEn = formatNameList(backliners.map(getChampionNameEn), 2);
    strengths.push({
      vi: `Cân bằng tuyến trước (${flNamesVi}) và tuyến sau (${blNamesVi}), kéo dài giao tranh để nổ ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} lần sát thương/Cảm Hứng liên tục.`,
      en: `Balanced frontline (${flNamesEn}) and backline (${blNamesEn}) sustains fights to farm ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES}-hit Inspiration procs reliably.`,
    });
  }

  if (bestComp && bestOverlapUnits.length >= 2) {
    strengths.push({
      vi: `Trùng ${bestOverlapUnits.length} khung tướng (${formatNameList(bestOverlapUnits)}) với bài Meta "${bestComp.custom_name || bestComp.comp_signature}" (TB hạng ${bestComp.avg_placement.toFixed(2)}).`,
      en: `Overlaps ${bestOverlapUnitsEn.length} units (${formatNameList(bestOverlapUnitsEn)}) with Meta comp "${bestComp.guide_notes?.custom_name_en || bestComp.custom_name || bestComp.comp_signature}" (Avg ${bestComp.avg_placement.toFixed(2)}).`,
    });
  }

  if (strengths.length < 2) {
    const sonaNameVi = sona ? getChampionNameVi(sona) : 'Sona';
    const sonaNameEn = sona ? getChampionNameEn(sona) : 'Sona';
    const highestCostUnit = [...pool].sort((a, b) => (b.cost || 1) - (a.cost || 1))[0];
    if (highestCostUnit) {
      strengths.push({
        vi: `Có quân bài trần lực muộn ${getChampionNameVi(highestCostUnit)} (${highestCostUnit.cost}v) để chuyển hóa sang ${sonaNameVi} 7v ở Cấp 10.`,
        en: `Provides late-cap value via ${getChampionNameEn(highestCostUnit)} (${highestCostUnit.cost}g) when transitioning toward 7g ${sonaNameEn} at Lv 10.`,
      });
    }
  }

  if (strengths.length < 2 && pool.length > 0) {
    const sampleVi = formatNameList(pool.map(getChampionNameVi), 3);
    const sampleEn = formatNameList(pool.map(getChampionNameEn), 3);
    strengths.push({
      vi: `Vẫn có thể kẹp tạm 3 tướng (${sampleVi}) để lấy +${COLLAB_RULES.BREAKPOINTS.three.bonusAdApPct}% SMCK/SMPT và phần thưởng bản sao ở mốc ${COLLAB_RULES.COPY_REWARD_INTERVAL} Cảm Hứng.`,
      en: `Can still splash 3 units (${sampleEn}) for +${COLLAB_RULES.BREAKPOINTS.three.bonusAdApPct}% AD/AP and a copy drop at ${COLLAB_RULES.COPY_REWARD_INTERVAL} Inspirations.`,
    });
  }

  // Weaknesses (explicit warning first if expensive 4-5g pool!)
  if (earlyTempoScore < 45 || costLe3Count < 3) {
    const expVi = expensiveNamesVi || formatNameList(pool.map(getChampionNameVi));
    const expEn = expensiveNamesEn || formatNameList(pool.map(getChampionNameEn));
    weaknesses.push({
      vi: `Đội hình quá đắt đỏ (${expVi}, TB ${avgCost}v): rất chậm kích mốc (3) Hợp Tác ở Stage 2–3, thọt nhịp tích 7 Cảm Hứng nhận bản sao và khó đủ ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng mở khóa Sona.`,
      en: `Heavy high-cost curve (${expEn}, avg ${avgCost}g): severely delays early (3) Collab stacking in Stage 2–3, slowing 7-Inspiration copies and Sona's ${COLLAB_RULES.SONA_UNLOCK.inspirations}-Inspiration unlock.`,
    });
  }

  if (lockedHighCostUnits.length > 0) {
    const lockedVi = formatNameList(lockedHighCostUnits.map(getChampionNameVi));
    const lockedEn = formatNameList(lockedHighCostUnits.map(getChampionNameEn));
    weaknesses.push({
      vi: `Chứa tướng phải mở khóa nhiệm vụ (${lockedVi}), không thể roll trực tiếp sớm ở cửa hàng.`,
      en: `Includes quest-locked unit(s) (${lockedEn}) that cannot appear in early shops before unlocking.`,
    });
  }

  const orphans = pool.filter((c) => (championConnectedCount.get(c.id) || 0) === 0);
  if (orphans.length >= 2) {
    const orphanVi = formatNameList(orphans.map(getChampionNameVi));
    const orphanEn = formatNameList(orphans.map(getChampionNameEn));
    weaknesses.push({
      vi: `${orphans.length} tướng lạc hệ (${orphanVi}) không trùng tộc hệ chung, dễ làm hở bài khi kẹp mốc (5) Hợp Tác.`,
      en: `${orphans.length} orphan unit(s) (${orphanEn}) share no traits with the pool, creating dead slots if pushing (5) Collab.`,
    });
  }

  if (frontliners.length === 0) {
    const allBlVi = formatNameList(pool.map(getChampionNameVi));
    const allBlEn = formatNameList(pool.map(getChampionNameEn));
    weaknesses.push({
      vi: `Thiếu hoàn toàn chống chịu tuyến trước (${allBlVi} đều đánh xa), giao tranh nổ nhanh khiến khó tích đủ 8 lần sát thương/Cảm Hứng.`,
      en: `Zero frontline tanks (${allBlEn} are all backline), causing fights to end too quickly for 8-hit Inspiration stacking.`,
    });
  } else if (backliners.length === 0) {
    const allFlVi = formatNameList(pool.map(getChampionNameVi));
    const allFlEn = formatNameList(pool.map(getChampionNameEn));
    weaknesses.push({
      vi: `Toàn bộ pool (${allFlVi}) đều cận chiến, thiếu sát thương tuyến sau trước khi có Sona 7v.`,
      en: `Entire pool (${allFlEn}) is melee-locked, lacking reliable ranged DPS until 7g Sona comes online.`,
    });
  }

  if (weaknesses.length < 2) {
    if (highCostCount === 0) {
      weaknesses.push({
        vi: `Pool ${formatNameList(pool.map(getChampionNameVi))} thiếu tướng 4–5 vàng làm chủ lực cuối trận (TB ${avgCost}v), cần xoay sang carry đắt tiền ở Stage 4.`,
        en: `Pool (${formatNameList(pool.map(getChampionNameEn))}) lacks natural 4–5g late-game carries (avg ${avgCost}g); pivot items onto a Stage 4 carry.`,
      });
    } else if (bestOverlapUnits.length <= 1) {
      weaknesses.push({
        vi: `Ít khớp trực tiếp với khung Meta phổ biến (tối đa ${bestOverlapUnits.length} tướng trùng), đòi hỏi xoay bài linh hoạt theo đồ rơi.`,
        en: `Low direct Meta comp overlap (max ${bestOverlapUnits.length} shared unit), requiring flexible item slams.`,
      });
    } else {
      weaknesses.push({
        vi: `Mở khóa Sona 7v đòi hỏi Cấp ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng, nên ưu tiên chốt Top 4 bằng mốc (3) Hợp Tác nếu máu thấp.`,
        en: `Unlocking 7g Sona requires Lv ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Inspirations; pivot out of (5) Collab if low HP.`,
      });
    }
  }

  if (weaknesses.length < 2) {
    weaknesses.push({
      vi: `Đẩy mốc (5) Hợp Tác yêu cầu giữ nhiều tướng giá thấp trên sân đến cuối trận, dễ hụt trần lực nếu không kịp lên Cấp ${COLLAB_RULES.SONA_UNLOCK.level} mở ${sona ? getChampionNameVi(sona) : 'Sona'}.`,
      en: `Pushing (5) Collab forces low-cost units onto late-game boards, risking cap loss if you miss Lv ${COLLAB_RULES.SONA_UNLOCK.level} ${sona ? getChampionNameEn(sona) : 'Sona'}.`,
    });
  }

  // Rationale summary
  const sonaName = sona ? getChampionNameVi(sona) : 'Sona';
  const sonaNameEn = sona ? getChampionNameEn(sona) : 'Sona';
  const rationale: BilingualText =
    verdict === 'auto_play'
      ? {
          vi: `Pool Hợp Tác đạt Hạng ${tier} (${totalScore}/100): nhịp đầu trận tốt, trùng tộc hệ gọn và tốc độ tích Cảm Hứng cao — lý tưởng để farm bản sao và hướng tới ${sonaName} Cấp 10.`,
          en: `Tier ${tier} (${totalScore}/100) Collab pool: strong early tempo, clean trait links, and fast Inspiration stacking — ideal to farm copies and cap around Lv 10 ${sonaNameEn}.`,
        }
      : verdict === 'flex_play'
      ? {
          vi: `Pool Hợp Tác đạt Hạng ${tier} (${totalScore}/100): đủ nền tảng kẹp (3) Hợp Tác xoay sang bài Meta hoặc giữ nhịp lên Cấp 9–10.`,
          en: `Tier ${tier} (${totalScore}/100) Collab pool: solid foundation to run (3) Collab into a Meta flex comp or fast 9/10.`,
        }
      : verdict === 'situational'
      ? {
          vi: `Pool Hợp Tác ở mức trung bình (Hạng ${tier}, ${totalScore}/100): chỉ nên kẹp tạm (3) Hợp Tác lấy kinh tế/bản sao rồi xoay sang đội hình chuẩn.`,
          en: `Situational Collab pool (Tier ${tier}, ${totalScore}/100): best used as a temporary (3) Collab econ/copy splash before pivoting.`,
        }
      : {
          vi: `Pool Hợp Tác yếu (Hạng ${tier}, ${totalScore}/100): thiếu nhịp kích (3) Hợp Tác sớm hoặc rời rạc tộc hệ — nên bỏ qua để giữ máu.`,
          en: `Weak Collab pool (Tier ${tier}, ${totalScore}/100): stalls early (3) Collab or lacks trait cohesion — recommend skipping to preserve HP.`,
        };

  return {
    score: totalScore,
    tier,
    verdict,
    recommendation,
    recommendationLabel,
    rationale,
    subScores: {
      earlyTempo: {
        score: earlyTempoScore,
        weight: 0.3,
        label: { vi: 'Nhịp Đầu Trận', en: 'Early Tempo' },
        detail: earlyTempoDetail,
      },
      traitOverlap: {
        score: traitOverlapScore,
        weight: 0.3,
        label: { vi: 'Trùng Tộc Hệ', en: 'Trait Overlap' },
        detail: traitOverlapDetail,
      },
      inspirationPace: {
        score: inspirationPaceScore,
        weight: 0.2,
        label: { vi: 'Tốc Độ Cảm Hứng', en: 'Inspiration Pace' },
        detail: inspirationDetail,
      },
      metaSynergy: {
        score: metaSynergyScore,
        weight: 0.2,
        label: { vi: 'Khớp Meta', en: 'Meta Synergy' },
        detail: metaSynergyDetail,
      },
    },
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 3),
    sharedTraits,
    costStats,
  };
}
