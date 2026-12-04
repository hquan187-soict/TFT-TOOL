import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
/**
 * TFT Tool — Set 19 Collab Pool Evaluator (Exact PBE 19.1 5-Pillar 100-Point Rubric)
 *
 * Evaluates a pool of 3–6 random Set 19 Collab champions alongside the locked
 * Sona (7g) anchor across 5 exact weighted pillars (sum = 100 pts):
 * 1. earlyTempo (25 pts)     — >=3 non-unlockable 1–2g (+15), 1–2g frontline (+10), -5/unlockable in cheapest 3
 * 2. traitWeb (25 pts)       — Lv 8–10 trait efficiency, natural shared pairs, glue units, dead 1-cost penalty
 * 3. carrySynergy (20 pts)   — Strong 4–5g AD/AP carries vs 3g/tank ceiling
 * 4. econToTen (20 pts)      — Econ/XP/HP-preserving engines (Bard, TF, Xayah, Illbeats, True Damage, Heartsteel, Ionic Spark)
 * 5. unlockFriction (10 pts) — +5 for 6-unit flexible pools; penalties for Tibbers/Jinx or >=2 unlockables
 *
 * Tiers: S (85–100), A (70–84), B (55–69), C (40–54), D (<40).
 * Tactical tags: `sonaTaxRecommended`, `jazzSmeechCombo`.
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
import {
  BilingualText,
  COLLAB_RULES,
  CollabCostStats,
  CollabEvaluationResult,
  CollabRecommendation,
  CollabSharedTrait,
  CollabStage2TaxPlan,
  CollabStage2TaxUnit,
  CollabTier,
  CollabVerdict,
  isCollabUnlockable,
  normalizeCollabChampionKey,
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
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

const TANK_ONLY_SLUGS = new Set<string>([
  'elise',
  'kennen',
  'lillia',
  'sett',
  'taric',
  'gragas',
  'illaoi',
  'nasus',
  'renekton',
  'amumu',
  'braum',
  'ksante',
  'tibbers',
  'galio',
  'leona',
  'garen',
  'shyvana',
  'yorick',
  'nunuwillump',
  'drmundo',
  'rell',
  'vi',
]);

const FRONTLINE_TANK_SLUGS = TANK_ONLY_SLUGS;

const GLUE_UNIT_SLUGS = new Set<string>([
  'bard',
  'galio',
  'braum',
  'illaoi',
  'xayah',
  'drmundo',
  'rell',
  'nunuwillump',
]);

const STRONG_CARRY_SLUGS = new Set<string>([
  'ahri',
  'jhin',
  'graves',
  'jinx',
  'aurora',
  'xayah',
  'mel',
  'zeri',
  'missfortune',
  'twistedfate',
  'vladimir',
]);

const ECON_UNIT_SLUGS = new Set<string>([
  'bard',
  'twistedfate',
  'missfortune',
  'drmundo',
  'xayah',
]);

const ECON_TRAIT_TOKENS = new Set<string>([
  'illbeats',
  'truedamage',
  'heartsteel',
  'ionicspark',
]);

function isFrontlineTankUnit(champ: StaticEntity): boolean {
  return FRONTLINE_TANK_SLUGS.has(normalizeCollabChampionKey(champ.id));
}

function isFrontlineUnit(champ: StaticEntity): boolean {
  if (isFrontlineTankUnit(champ)) return true;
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

function toStage2TaxUnit(champ: StaticEntity): CollabStage2TaxUnit {
  return {
    championId: champ.id,
    name: getChampionNameVi(champ),
    nameEn: getChampionNameEn(champ),
    cost: Math.max(1, champ.cost || 1),
    iconUrl: champ.icon_url,
    isUnlockable: isCollabUnlockable(champ),
    isFrontline: isFrontlineUnit(champ),
    isFrontlineTank: isFrontlineTankUnit(champ),
  };
}

function buildStage2TaxPlan(pool: StaticEntity[]): CollabStage2TaxPlan {
  if (pool.length === 0) {
    return {
      recommendedUnits: [],
      hasUnlockedTrio: false,
      hasFrontlineTank: false,
      unlockedInTrioCount: 0,
      targetHitsPerRound: COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES,
      targetInspirations: COLLAB_RULES.SONA_UNLOCK.inspirations,
      summary: {
        vi: 'Chọn ít nhất 3 tướng để gợi ý bộ 3 Stage 2 tối ưu 20 Cảm Hứng.',
        en: 'Select at least 3 units for a Stage 2 trio recommendation.',
      },
      tankAdvice: {
        vi: 'Cần ít nhất 1 tanker tuyến đầu nhận đủ 8 lần sát thương mỗi round.',
        en: 'Requires at least 1 frontline tank to absorb 8 damage hits per round.',
      },
      unlockablesInPool: [],
    };
  }

  const sorted = [...pool].sort((a, b) => {
    const aLocked = isCollabUnlockable(a) ? 1 : 0;
    const bLocked = isCollabUnlockable(b) ? 1 : 0;
    if (aLocked !== bLocked) return aLocked - bLocked;
    const costDiff = (a.cost || 1) - (b.cost || 1);
    if (costDiff !== 0) return costDiff;
    const aTank = isFrontlineTankUnit(a) ? 0 : 1;
    const bTank = isFrontlineTankUnit(b) ? 0 : 1;
    if (aTank !== bTank) return aTank - bTank;
    const aFl = isFrontlineUnit(a) ? 0 : 1;
    const bFl = isFrontlineUnit(b) ? 0 : 1;
    if (aFl !== bFl) return aFl - bFl;
    return a.id.localeCompare(b.id);
  });

  const trio = sorted.slice(0, Math.min(3, sorted.length));
  if (trio.length === 3 && !trio.some(isFrontlineTankUnit)) {
    const rest = sorted.slice(3);
    const hasFrontline = trio.some(isFrontlineUnit);
    const swapTank = hasFrontline
      ? rest.find(
          (u) =>
            !isCollabUnlockable(u) &&
            isFrontlineTankUnit(u) &&
            (u.cost || 1) <= 3
        )
      : rest.find(
          (u) =>
            !isCollabUnlockable(u) &&
            isFrontlineTankUnit(u) &&
            (u.cost || 1) <= 3
        ) ??
        rest.find(
          (u) =>
            !isCollabUnlockable(u) &&
            isFrontlineUnit(u) &&
            (u.cost || 1) <= 3
        ) ??
        rest.find((u) => isFrontlineTankUnit(u) && (u.cost || 1) <= 3) ??
        rest.find((u) => !isCollabUnlockable(u) && isFrontlineTankUnit(u)) ??
        rest.find((u) => isFrontlineTankUnit(u));

    if (swapTank) {
      let replaceIdx = trio.length - 1;
      for (let i = trio.length - 1; i >= 0; i--) {
        if (!isFrontlineUnit(trio[i])) {
          replaceIdx = i;
          break;
        }
      }
      trio[replaceIdx] = swapTank;
    }
  }

  const recommendedUnits = trio.map(toStage2TaxUnit);
  const unlockablesInPool = pool.filter(isCollabUnlockable).map(toStage2TaxUnit);
  const unlockedInTrioCount = recommendedUnits.filter((u) => u.isUnlockable).length;
  const hasUnlockedTrio =
    recommendedUnits.length >= 3 && unlockedInTrioCount === 0;
  const hasFrontlineTank = recommendedUnits.some(
    (u) => u.isFrontlineTank || u.isFrontline
  );
  const tankNamesVi = formatNameList(
    recommendedUnits
      .filter((u) => u.isFrontlineTank || u.isFrontline)
      .map((u) => u.name)
  );
  const tankNamesEn = formatNameList(
    recommendedUnits
      .filter((u) => u.isFrontlineTank || u.isFrontline)
      .map((u) => u.nameEn)
  );
  const trioNamesVi = recommendedUnits.map((u) => u.name).join(' + ');
  const trioNamesEn = recommendedUnits.map((u) => u.nameEn).join(' + ');

  const summary: BilingualText = hasUnlockedTrio
    ? {
        vi: `Kẹp ${trioNamesVi} từ Stage 2 (0 tướng Mở Khóa) để tích nhanh ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng và lấy bản sao đầu tiên.`,
        en: `Run ${trioNamesEn} in Stage 2 (0 unlockables) to farm ${COLLAB_RULES.SONA_UNLOCK.inspirations} Inspirations fast.`,
      }
    : {
        vi: `Ưu tiên kẹp ${trioNamesVi} (${unlockedInTrioCount} tướng Mở Khóa trong 3 ô rẻ nhất — chú ý điều kiện mở sớm).`,
        en: `Prioritize ${trioNamesEn} (${unlockedInTrioCount} unlockable in cheapest 3 — plan early unlock).`,
      };

  const tankAdvice: BilingualText = hasFrontlineTank
    ? {
        vi: `Có chống chịu tuyến đầu (${tankNamesVi}) giúp nhận đủ ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} hit mỗi giao tranh để tích Cảm Hứng đều.`,
        en: `Frontline tank (${tankNamesEn}) absorbs ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} hits per round for consistent Inspiration procs.`,
      }
    : {
        vi: `Thiếu tanker tuyến đầu trong bộ 3 rẻ nhất — hãy kẹp thêm Đấu Sĩ / Vệ Sĩ giữ hàng trước để nhận đủ ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} hit/round.`,
        en: `No frontline tank in cheapest 3 — splash a Brawler/Bodyguard so the board takes ${COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES} hits/round.`,
      };

  return {
    recommendedUnits,
    hasUnlockedTrio,
    hasFrontlineTank,
    unlockedInTrioCount,
    targetHitsPerRound: COLLAB_RULES.INSPIRATION_DAMAGE_INSTANCES,
    targetInspirations: COLLAB_RULES.SONA_UNLOCK.inspirations,
    summary,
    tankAdvice,
    unlockablesInPool,
  };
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
  return SET19_TRAITS.find((trait) => trait.id.toLowerCase() === idLower)?.isUnique
    ?? traitEntity.mechanics?.trait_category === 'unique';
}

export function scoreToCollabTier(score: number): CollabTier {
  if (score >= 85) return 'S';
  if (score >= 70) return 'A';
  if (score >= 55) return 'B';
  if (score >= 40) return 'C';
  return 'D';
}

function resolveVerdict(score: number): CollabVerdict {
  if (score >= 85) return 'auto_play';
  if (score >= 70) return 'flex_play';
  if (score >= 55) return 'situational';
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
      subScores: {
        earlyTempo: {
          score: 0,
          maxScore: 25,
          label: { vi: 'Nhịp Đầu Trận', en: 'Early Tempo' },
          detail: {
            vi: 'Chưa có tướng Collab ngẫu nhiên được chọn.',
            en: 'No random Collab champions selected yet.',
          },
        },
        traitWeb: {
          score: 0,
          maxScore: 25,
          label: { vi: 'Mạng Lưới Tộc Hệ', en: 'Trait Web' },
          detail: {
            vi: 'Cần tối thiểu 3 tướng để phân tích mạng lưới tộc hệ.',
            en: 'Select at least 3 champions to evaluate trait web.',
          },
        },
        carrySynergy: {
          score: 0,
          maxScore: 20,
          label: { vi: 'Chủ Lực Gánh Đội', en: 'Carry Synergy' },
          detail: {
            vi: 'Chưa có dữ liệu chủ lực cuối trận.',
            en: 'No late-game carry data available.',
          },
        },
        econToTen: {
          score: 0,
          maxScore: 20,
          label: { vi: 'Kinh Tế Lên 10', en: 'Econ to Lv 10' },
          detail: {
            vi: 'Chưa có động cơ kinh tế / giữ máu.',
            en: 'No econ/HP-preserving engine detected.',
          },
        },
        unlockFriction: {
          score: 0,
          maxScore: 10,
          label: { vi: 'Độ Linh Hoạt & Mở Khóa', en: 'Unlock Friction' },
          detail: {
            vi: 'Chưa có dữ liệu độ khó mở khóa.',
            en: 'No unlock friction evaluated.',
          },
        },
      },
      sonaTaxRecommended: false,
      jazzSmeechCombo: false,
      strengths: [],
      weaknesses: [],
      sharedTraits: [],
      costStats,
      stage2Tax: buildStage2TaxPlan([]),
    };
  }

  const stage2Tax = buildStage2TaxPlan(pool);

  // Pre-compute econ engines so Pillar 2 can reward flex econ synergy cleanly
  const econEngineLabelsVi: string[] = [];
  const econEngineLabelsEn: string[] = [];
  const econKeysSeen = new Set<string>();

  for (const champ of pool) {
    const slug = normalizeCollabChampionKey(champ.id);
    if (ECON_UNIT_SLUGS.has(slug) && !econKeysSeen.has(`u:${slug}`)) {
      econKeysSeen.add(`u:${slug}`);
      econEngineLabelsVi.push(getChampionNameVi(champ));
      econEngineLabelsEn.push(getChampionNameEn(champ));
    }

    const traitList = [
      ...(champ.traits || []),
      ...(champ.mechanics?.traits_en || []),
    ];
    for (const tr of traitList) {
      const token = normalizeTraitKey(tr);
      if (ECON_TRAIT_TOKENS.has(token) && !econKeysSeen.has(`t:${token}`)) {
        econKeysSeen.add(`t:${token}`);
        const resolved = resolveTraitEntity(tr, traitMap);
        econEngineLabelsVi.push(resolved?.name || tr);
        econEngineLabelsEn.push(
          resolved?.name_en || resolved?.mechanics?.name_en || tr
        );
      }
    }
  }

  // ── Pillar 1: Early Tempo (max 25 pts) ────────────────────────────────────
  const earlyUnits = pool.filter((c) => (c.cost || 1) <= 2);
  const nonUnlockableEarly = earlyUnits.filter((c) => !isCollabUnlockable(c));
  const earlyFrontlineUnits = earlyUnits.filter(isFrontlineUnit);
  const unlockablesInCheapest3 = stage2Tax.recommendedUnits.filter(
    (u) => u.isUnlockable
  );

  const baseEarlyPts =
    nonUnlockableEarly.length >= 3
      ? 15
      : nonUnlockableEarly.length === 2
      ? 10
      : nonUnlockableEarly.length === 1
      ? 5
      : 0;
  const earlyTankPts =
    earlyFrontlineUnits.length >= 1
      ? 10
      : stage2Tax.hasFrontlineTank
      ? 6
      : 0;
  const unlockCheapestPenalty = unlockablesInCheapest3.length * 5;
  const earlyTempoScore = Math.round(
    clamp(baseEarlyPts + earlyTankPts - unlockCheapestPenalty, 0, 25)
  );

  const cheapNamesVi = formatNameList(nonUnlockableEarly.map(getChampionNameVi));
  const cheapNamesEn = formatNameList(nonUnlockableEarly.map(getChampionNameEn));
  const earlyTempoDetail: BilingualText =
    nonUnlockableEarly.length >= 3 && earlyFrontlineUnits.length >= 1
      ? {
          vi: `${nonUnlockableEarly.length} tướng 1–2v mở khóa sẵn (${cheapNamesVi}) cùng chống chịu tuyến trước giúp kích (3) Hợp Tác từ Stage 2.`,
          en: `${nonUnlockableEarly.length} non-unlockable 1–2g units (${cheapNamesEn}) with frontline stability activate (3) Collab in Stage 2.`,
        }
      : {
          vi: `${nonUnlockableEarly.length} tướng 1–2v mở sẵn, ${earlyFrontlineUnits.length} chống chịu 1–2v${
            unlockablesInCheapest3.length > 0
              ? ` (−${unlockCheapestPenalty}đ do ${unlockablesInCheapest3.length} tướng Mở Khóa trong nhóm rẻ nhất)`
              : ''
          }.`,
          en: `${nonUnlockableEarly.length} standard 1–2g unit(s), ${earlyFrontlineUnits.length} 1–2g frontline${
            unlockablesInCheapest3.length > 0
              ? ` (−${unlockCheapestPenalty} pts for ${unlockablesInCheapest3.length} unlockable in cheapest 3)`
              : ''
          }.`,
        };

  // ── Pillar 2: Trait Web (max 25 pts) ──────────────────────────────────────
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

  const sharedTraits: CollabSharedTrait[] = sharedEntries.map((entry) => ({
    id: entry.id,
    name: entry.name,
    nameEn: entry.nameEn,
    count: entry.champions.length,
    championNames: entry.champions.map(getChampionNameVi),
    iconUrl: entry.iconUrl,
  }));

  const glueUnitsInPool = pool.filter((c) =>
    GLUE_UNIT_SLUGS.has(normalizeCollabChampionKey(c.id))
  );
  const deadOneCosts = pool.filter((c) => {
    if ((c.cost || 1) !== 1) return false;
    const isConnected = (championConnectedCount.get(c.id) || 0) > 0;
    const isGlue = GLUE_UNIT_SLUGS.has(normalizeCollabChampionKey(c.id));
    if (isConnected || isGlue) return false;
    if (isFrontlineTankUnit(c) && (pool.length === 6 || earlyTempoScore >= 20)) {
      return false;
    }
    return true;
  });

  const sharedPairPts =
    sharedEntries.length >= 2
      ? 12
      : sharedEntries.length === 1
      ? 8
      : 0;
  const gluePts = Math.min(12, glueUnitsInPool.length * 4);
  const baseTraitEfficiency =
    sharedEntries.length > 0 || glueUnitsInPool.length > 0 ? 5 : 3;
  const flexEconSynergyBonus =
    econKeysSeen.size >= 2 && earlyTempoScore >= 20 ? 6 : 0;
  const deadOneCostPenalty =
    deadOneCosts.length >= 2 && earlyTempoScore < 15
      ? Math.min(10, deadOneCosts.length * 4)
      : 0;

  const traitWebScore = Math.round(
    clamp(
      baseTraitEfficiency +
        sharedPairPts +
        gluePts +
        flexEconSynergyBonus -
        deadOneCostPenalty,
      0,
      25
    )
  );

  const glueNamesVi = formatNameList(glueUnitsInPool.map(getChampionNameVi));
  const glueNamesEn = formatNameList(glueUnitsInPool.map(getChampionNameEn));
  const traitWebDetail: BilingualText =
    sharedTraits.length > 0
      ? {
          vi: `${sharedTraits.length} tộc/hệ trùng (${sharedTraits
            .slice(0, 2)
            .map((tr) => `${tr.name} ${tr.count}`)
            .join(', ')})${
            glueUnitsInPool.length > 0 ? ` + tướng nối (${glueNamesVi})` : ''
          }.`,
          en: `${sharedTraits.length} shared trait(s) (${sharedTraits
            .slice(0, 2)
            .map((tr) => `${tr.nameEn} ${tr.count}`)
            .join(', ')})${
            glueUnitsInPool.length > 0 ? ` + glue (${glueNamesEn})` : ''
          }.`,
        }
      : {
          vi:
            glueUnitsInPool.length > 0
              ? `Không trùng tộc/hệ trực tiếp, bù lại có tướng nối linh hoạt (${glueNamesVi}).`
              : '0 trùng tộc/hệ — dễ dư tướng 1 vàng chết slot nếu ép (5) Hợp Tác ở Lv 9–10.',
          en:
            glueUnitsInPool.length > 0
              ? `0 shared traits, partially offset by flexible glue (${glueNamesEn}).`
              : '0 shared traits — risks dead 1-cost slots at Lv 9–10.',
        };

  // ── Pillar 3: Carry Synergy (max 20 pts) ──────────────────────────────────
  const strongCarries = pool.filter((c) =>
    STRONG_CARRY_SLUGS.has(normalizeCollabChampionKey(c.id))
  );
  const highCostUnits = pool.filter((c) => (c.cost || 1) >= 4);
  const nonTankMidUnits = pool.filter(
    (c) =>
      (c.cost || 1) === 3 &&
      !TANK_ONLY_SLUGS.has(normalizeCollabChampionKey(c.id))
  );

  let carrySynergyScore = 3;
  if (strongCarries.length >= 2) {
    carrySynergyScore = 20;
  } else if (strongCarries.length === 1) {
    carrySynergyScore = 15;
  } else if (highCostUnits.length >= 1) {
    carrySynergyScore = 10;
  } else if (nonTankMidUnits.length >= 1) {
    carrySynergyScore = 6;
  } else {
    carrySynergyScore = 3;
  }
  carrySynergyScore = Math.round(clamp(carrySynergyScore, 0, 20));

  const carryNamesVi = formatNameList(strongCarries.map(getChampionNameVi));
  const carryNamesEn = formatNameList(strongCarries.map(getChampionNameEn));
  const carrySynergyDetail: BilingualText =
    strongCarries.length > 0
      ? {
          vi: `Có ${strongCarries.length} chủ lực 4–5v chuẩn (${carryNamesVi}) giữ đồ và gánh sát thương cuối trận.`,
          en: `${strongCarries.length} premier 4–5g carry (${carryNamesEn}) to hold items and scale late.`,
        }
      : highCostUnits.length > 0
      ? {
          vi: `Có tướng 4–5v hỗ trợ (${formatNameList(highCostUnits.map(getChampionNameVi))}) nhưng thiếu chủ lực gánh sát thương thuần.`,
          en: `Has 4–5g utility (${formatNameList(highCostUnits.map(getChampionNameEn))}) but lacks a pure late-game carry.`,
        }
      : {
          vi: 'Trần tướng tối đa 3 vàng hoặc thuần chống chịu — cần chuyển đồ sang carry 4–5v ngoài pool.',
          en: 'Pool caps at 3-cost or pure frontline — must pivot items to an external 4–5g carry.',
        };

  // ── Pillar 4: Econ to Lv 10 (max 20 pts) ──────────────────────────────────
  const econToTenScore = Math.round(
    clamp(4 + econKeysSeen.size * 4, 0, 20)
  );
  const econToTenDetail: BilingualText =
    econKeysSeen.size > 0
      ? {
          vi: `Kết nối ${econKeysSeen.size} động cơ kinh tế / giữ máu (${formatNameList(econEngineLabelsVi, 4)}) giúp đẩy Cấp 10 đón Sona.`,
          en: `Connects ${econKeysSeen.size} econ/HP engine(s) (${formatNameList(econEngineLabelsEn, 4)}) toward Lv 10 Sona.`,
        }
      : {
          vi: 'Không có Bard, TF, Miss Fortune, Dr. Mundo, Xayah hay Heartsteel/Illbeats/True Damage/Ionic Spark hỗ trợ lên Cấp 10.',
          en: 'No Bard, TF, Miss Fortune, Dr. Mundo, Xayah, or Heartsteel/Illbeats/True Damage/Ionic Spark econ engine.',
        };

  // ── Pillar 5: Unlock Friction (max 10 pts) ────────────────────────────────
  const unlockablesInPool = pool.filter((c) => isCollabUnlockable(c));
  const hasTibbers = pool.some(
    (c) => normalizeCollabChampionKey(c.id) === 'tibbers'
  );
  const hasJinx = pool.some(
    (c) => normalizeCollabChampionKey(c.id) === 'jinx'
  );

  let rawUnlockScore = 5;
  if (pool.length === 6) rawUnlockScore += 5;
  if (hasTibbers) rawUnlockScore -= 3;
  if (hasJinx) rawUnlockScore -= 3;
  if (unlockablesInPool.length >= 2) rawUnlockScore -= 3;

  const unlockFrictionScore = Math.round(clamp(rawUnlockScore, 0, 10));
  const unlockNamesVi = formatNameList(unlockablesInPool.map(getChampionNameVi));
  const unlockNamesEn = formatNameList(unlockablesInPool.map(getChampionNameEn));
  const unlockFrictionDetail: BilingualText =
    unlockablesInPool.length === 0
      ? {
          vi: `${pool.length === 6 ? 'Pool 6 tướng linh hoạt (+5đ), ' : ''}không có tướng Mở Khóa gây kẹt cửa hàng.`,
          en: `${pool.length === 6 ? '6-unit flexible pool (+5 pts), ' : ''}zero unlockables slowing shop tempo.`,
        }
      : {
          vi: `Có ${unlockablesInPool.length} tướng Mở Khóa (${unlockNamesVi})${
            hasTibbers || hasJinx ? ' — điều kiện mở khó (Tibbers/Jinx)' : ''
          }.`,
          en: `Contains ${unlockablesInPool.length} unlockable(s) (${unlockNamesEn})${
            hasTibbers || hasJinx ? ' — higher unlock friction (Tibbers/Jinx)' : ''
          }.`,
        };

  // ── Total Score, Tier, Verdict & Tactical Flags ───────────────────────────
  const totalScore = Math.round(
    clamp(
      earlyTempoScore +
        traitWebScore +
        carrySynergyScore +
        econToTenScore +
        unlockFrictionScore,
      0,
      100
    )
  );

  const tier = scoreToCollabTier(totalScore);
  const verdict = resolveVerdict(totalScore);

  const sonaTaxRecommended =
    tier === 'B' ||
    (tier === 'C' && earlyTempoScore >= 15 && carrySynergyScore <= 10);
  const jazzSmeechCombo = pool.length >= 3 && sharedTraits.length === 0;

  // Optional meta synergy overlap note (telemetry/metaComps context)
  const poolIdSet = new Set(pool.map((c) => c.id.toLowerCase()));
  const poolSlugSet = new Set(pool.map((c) => normalizeCollabChampionKey(c.id)));
  const poolById = new Map<string, StaticEntity>();
  const poolBySlug = new Map<string, StaticEntity>();
  for (const c of pool) {
    poolById.set(c.id.toLowerCase(), c);
    poolBySlug.set(normalizeCollabChampionKey(c.id), c);
  }
  const telemetryByUnit = new Map<string, EntityTelemetry>();
  for (const row of telemetry) {
    if (row.entity_type === 'unit' && row.id) {
      telemetryByUnit.set(row.id.toLowerCase(), row);
    }
  }

  let bestComp: MetaComp | null = null;
  let bestOverlapUnits: string[] = [];
  let bestOverlapUnitsEn: string[] = [];
  for (const comp of metaComps) {
    const matchedVi: string[] = [];
    const matchedEn: string[] = [];
    for (const cu of comp.core_units || []) {
      const cuLower = cu.champion_id.toLowerCase();
      const cuSlug = normalizeCollabChampionKey(cu.champion_id);
      if (poolIdSet.has(cuLower) || poolSlugSet.has(cuSlug)) {
        const matchedChamp = poolById.get(cuLower) ?? poolBySlug.get(cuSlug);
        matchedVi.push(
          matchedChamp ? getChampionNameVi(matchedChamp) : cu.name || cu.champion_id
        );
        matchedEn.push(
          matchedChamp ? getChampionNameEn(matchedChamp) : cu.name || cu.champion_id
        );
      }
    }
    if (matchedVi.length > bestOverlapUnits.length) {
      bestOverlapUnits = matchedVi;
      bestOverlapUnitsEn = matchedEn;
      bestComp = comp;
    }
  }

  let recommendation: CollabRecommendation;
  let recommendationLabel: BilingualText;
  if (totalScore < 40 || tier === 'D') {
    recommendation = 'skip';
    recommendationLabel = { vi: 'Bỏ qua', en: 'Skip' };
  } else if (
    traitWebScore >= 16 &&
    carrySynergyScore >= 15 &&
    pool.length >= 4 &&
    totalScore >= 75
  ) {
    recommendation = 'five_collab_vertical';
    recommendationLabel = { vi: '5 Collab Vertical', en: '5 Collab Vertical' };
  } else if (earlyTempoScore >= 15 && totalScore >= 65) {
    recommendation = 'three_collab_fast_9';
    recommendationLabel = {
      vi: '3 Collab Tempo → Fast 9/10',
      en: '3 Collab Tempo → Fast 9/10',
    };
  } else {
    recommendation = 'three_collab_econ_only';
    recommendationLabel = {
      vi: sonaTaxRecommended
        ? 'Nộp Thuế Sona → Fast 10'
        : 'Kẹp 3 Collab lấy tài nguyên',
      en: sonaTaxRecommended
        ? 'Sona Tax → Fast 10'
        : 'Splash 3 Collab for Econ/Copies',
    };
  }

  // ── Strengths & Weaknesses ────────────────────────────────────────────────
  const strengths: BilingualText[] = [];
  const weaknesses: BilingualText[] = [];
  const frontliners = pool.filter(isFrontlineUnit);
  const backliners = pool.filter((c) => !isFrontlineUnit(c));

  if (earlyTempoScore >= 18 && cheapNamesVi) {
    strengths.push({
      vi: `Đầu trận mượt với ${cheapNamesVi} (TB ${avgCost}v): kích sớm (3) Hợp Tác từ Stage 2 để ăn bản sao mỗi ${COLLAB_RULES.COPY_REWARD_INTERVAL} Cảm Hứng.`,
      en: `Smooth opener via ${cheapNamesEn} (avg ${avgCost}g): hits (3) Collab in Stage 2 to farm ${COLLAB_RULES.COPY_REWARD_INTERVAL}-Inspiration copies early.`,
    });
  }

  if (sharedTraits.length > 0) {
    const topTrait = sharedTraits[0];
    const topTraitEnNames = formatNameList(
      sharedEntries[0].champions.map(getChampionNameEn)
    );
    strengths.push({
      vi: `Mạng lưới tộc/hệ gọn qua ${topTrait.name} (${topTrait.count}: ${formatNameList(topTrait.championNames)}), tiết kiệm ô đội hình ở Cấp 8–10.`,
      en: `Clean trait web via ${topTrait.nameEn} (${topTrait.count}: ${topTraitEnNames}), saving board slots at Lv 8–10.`,
    });
  }

  if (strongCarries.length > 0) {
    strengths.push({
      vi: `Sẵn chủ lực gánh đội ${carryNamesVi} giúp giữ máu Stage 4 trước khi lên Cấp 10 mở Sona 7g.`,
      en: `Built-in 4–5g carry ceiling (${carryNamesEn}) stabilizes Stage 4 while pushing Lv 10 for 7g Sona.`,
    });
  }

  if (econKeysSeen.size >= 2) {
    strengths.push({
      vi: `Động cơ kinh tế/giữ máu mạnh (${formatNameList(econEngineLabelsVi, 3)}) tối ưu nhịp Fast 10.`,
      en: `Strong econ/HP engines (${formatNameList(econEngineLabelsEn, 3)}) accelerate Fast 10 timing.`,
    });
  }

  if (bestComp && bestOverlapUnits.length >= 2) {
    // Live ranked rows carry real results for the current patch; curated rows have no sample to cite
    const avgPlace = Number(bestComp.avg_placement);
    const hasLiveStats = Boolean(bestComp.guide_notes?.live) && bestComp.games_count > 0 && Number.isFinite(avgPlace);
    const liveVi = hasLiveStats ? ` (hạng TB ${avgPlace.toFixed(2)} qua ${bestComp.games_count} trận)` : '';
    const liveEn = hasLiveStats ? ` (avg place ${avgPlace.toFixed(2)} over ${bestComp.games_count} games)` : '';
    strengths.push({
      vi: `Trùng ${bestOverlapUnits.length} tướng (${formatNameList(bestOverlapUnits)}) với bài Meta "${bestComp.custom_name || bestComp.comp_signature}"${liveVi}.`,
      en: `Overlaps ${bestOverlapUnitsEn.length} unit(s) (${formatNameList(bestOverlapUnitsEn)}) with Meta comp "${bestComp.guide_notes?.custom_name_en || bestComp.custom_name || bestComp.comp_signature}"${liveEn}.`,
    });
  }

  if (strengths.length < 2) {
    const sTierTel = pool.filter((c) => telemetryByUnit.get(c.id.toLowerCase())?.tier === 'S');
    if (sTierTel.length > 0) {
      strengths.push({
        vi: `Sở hữu quân bài Hạng S (${formatNameList(sTierTel.map(getChampionNameVi))}) dễ xoay sang bài chuẩn.`,
        en: `Includes S-tier unit(s) (${formatNameList(sTierTel.map(getChampionNameEn))}) for smooth meta pivots.`,
      });
    } else if (frontliners.length > 0 && backliners.length > 0) {
      strengths.push({
        vi: `Cân bằng tuyến trước (${formatNameList(frontliners.map(getChampionNameVi), 2)}) và tuyến sau (${formatNameList(backliners.map(getChampionNameVi), 2)}).`,
        en: `Balanced frontline (${formatNameList(frontliners.map(getChampionNameEn), 2)}) and backline (${formatNameList(backliners.map(getChampionNameEn), 2)}).`,
      });
    }
  }

  if (earlyTempoScore < 12) {
    weaknesses.push({
      vi: `Thiếu tướng 1–2v mở khóa sẵn hoặc thiếu chống chịu đầu trận (TB ${avgCost}v), rất chậm kích mốc (3) Hợp Tác.`,
      en: `Lacks standard 1–2g units or early frontline (avg ${avgCost}g), stalling early (3) Collab activation.`,
    });
  }

  if (jazzSmeechCombo) {
    weaknesses.push({
      vi: '0 trùng tộc/hệ trong pool — không nên cố đấm ăn xôi (5) Hợp Tác; hãy tận dụng để ghép Jazz (Bard/Galio/Lucian) và kiểm tra riêng bàn mở Smeech.',
      en: '0 shared traits in pool — avoid forcing (5) Collab; leverage the spread with Jazz (Bard/Galio/Lucian) and check the Smeech unlock separately.',
    });
  }

  if (unlockablesInPool.length > 0) {
    weaknesses.push({
      vi: `Chứa ${unlockablesInPool.length} tướng Mở Khóa (${unlockNamesVi})${
        hasTibbers || hasJinx ? ' — Tibbers/Jinx đòi hỏi điều kiện mở khó hơn bình thường' : ''
      }.`,
      en: `Includes ${unlockablesInPool.length} unlockable(s) (${unlockNamesEn})${
        hasTibbers || hasJinx ? ' — Tibbers/Jinx add late unlock friction' : ''
      }.`,
    });
  }

  if (carrySynergyScore <= 10) {
    weaknesses.push({
      vi: 'Thiếu chủ lực 4–5v gánh sát thương cuối trận; nên chơi theo hướng Nộp Thuế Sona 20 Cảm Hứng rồi tháo bài.',
      en: 'Lacks a premier 4–5g carry; better played as Sona Tax (20 Inspirations) then pivoting out.',
    });
  }

  if (weaknesses.length < 2 && deadOneCosts.length >= 2) {
    weaknesses.push({
      vi: `Có ${deadOneCosts.length} tướng 1 vàng không nối được tộc/hệ ở Lv 9–10 (${formatNameList(deadOneCosts.map(getChampionNameVi))}).`,
      en: `${deadOneCosts.length} dead 1-cost slot(s) at Lv 9–10 (${formatNameList(deadOneCosts.map(getChampionNameEn))}).`,
    });
  }

  if (weaknesses.length < 2) {
    weaknesses.push({
      vi: `Mở khóa Sona 7v đòi hỏi Cấp ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Cảm Hứng — luôn giữ phương án xoay sang khung chuẩn nếu máu thấp.`,
      en: `Unlocking 7g Sona demands Lv ${COLLAB_RULES.SONA_UNLOCK.level} + ${COLLAB_RULES.SONA_UNLOCK.inspirations} Inspirations — stay ready to pivot out if low HP.`,
    });
  }

  const sonaName = sona ? getChampionNameVi(sona) : 'Sona';
  const sonaNameEn = sona ? getChampionNameEn(sona) : 'Sona';
  const rationale: BilingualText =
    tier === 'S'
      ? {
          vi: `Pool Hợp Tác đạt Hạng S (${totalScore}/100): mở bài cực mượt, kết nối mạng lưới gọn và có sẵn chủ lực/kinh tế để hướng thẳng ${sonaName} Cấp 10.`,
          en: `Tier S (${totalScore}/100) Collab pool: crisp Stage 2 opener, clean trait web, and carry/econ engines to cap around Lv 10 ${sonaNameEn}.`,
        }
      : tier === 'A'
      ? {
          vi: `Pool Hợp Tác đạt Hạng A (${totalScore}/100): đủ mạnh để đánh xoay bài (3)–(5) Hợp Tác hoặc kẹp khung Meta lên Cấp 9–10.`,
          en: `Tier A (${totalScore}/100) Collab pool: strong enough to play (3)–(5) Collab flex or bridge into a Lv 9–10 Meta board.`,
        }
      : tier === 'B'
      ? {
          vi: `Pool Hợp Tác Hạng B (${totalScore}/100): thích hợp "Nộp Thuế Sona" — kẹp 3 Hợp Tác Stage 2–3 lấy 20 Cảm Hứng + 2 mốc In Tướng rồi tháo bài đẩy Cấp 10.`,
          en: `Tier B (${totalScore}/100) Collab pool: ideal for "Sona Tax" — run 3 Collab in Stage 2–3 for 20 Inspirations + 2 cashouts, then pivot to Fast 10.`,
        }
      : tier === 'C'
      ? {
          vi: `Pool Hợp Tác Hạng C (${totalScore}/100): chỉ nên kẹp tạm 3 Hợp Tác nếu ra sớm tự nhiên, tuyệt đối không cố lên (5) Hợp Tác.`,
          en: `Tier C (${totalScore}/100) Collab pool: only splash 3 Collab on a natural opener; do not force (5) Collab.`,
        }
      : {
          vi: `Pool Hợp Tác Hạng D (${totalScore}/100): chậm nhịp, hở slot hoặc thiếu đầu ra cuối trận — nên bỏ qua để giữ máu.`,
          en: `Tier D (${totalScore}/100) Collab pool: slow curve, dead slots, or weak cap — skip to preserve HP.`,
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
        maxScore: 25,
        label: { vi: 'Nhịp Đầu Trận', en: 'Early Tempo' },
        detail: earlyTempoDetail,
      },
      traitWeb: {
        score: traitWebScore,
        maxScore: 25,
        label: { vi: 'Mạng Lưới Tộc Hệ', en: 'Trait Web' },
        detail: traitWebDetail,
      },
      carrySynergy: {
        score: carrySynergyScore,
        maxScore: 20,
        label: { vi: 'Chủ Lực Gánh Đội', en: 'Carry Synergy' },
        detail: carrySynergyDetail,
      },
      econToTen: {
        score: econToTenScore,
        maxScore: 20,
        label: { vi: 'Kinh Tế Lên 10', en: 'Econ to Lv 10' },
        detail: econToTenDetail,
      },
      unlockFriction: {
        score: unlockFrictionScore,
        maxScore: 10,
        label: { vi: 'Độ Linh Hoạt & Mở Khóa', en: 'Unlock Friction' },
        detail: unlockFrictionDetail,
      },
    },
    sonaTaxRecommended,
    jazzSmeechCombo,
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 3),
    sharedTraits,
    costStats,
    stage2Tax,
  };
}
