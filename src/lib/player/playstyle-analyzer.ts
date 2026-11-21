/**
 * TFT Tool — 5-Axis Tactics.tools Playstyle Analyzer
 *
 * Computes deterministic 0–100 scores and S/A/B/C/D letter grades across up to 20 recent matches:
 * 1. `flexibility`  — Linh Hoạt (carry/trait/board diversity)
 * 2. `econTempo`    — Kinh Tế & Lên Cấp (leveling, late-round survival, high-cost cap)
 * 3. `clutchCap`    — Chốt Top 1 (1st-place win conversion & podium rate)
 * 4. `consistency`  — Ổn Định / Giữ Máu (Top 4 floor, avoiding 7th/8th, low placement variance)
 * 5. `aggression`   — Đè Máu / Sát Thương (lobby damage, eliminations, item/star tempo)
 *
 * Also outputs `#1`–`#8` placementCounts, recent placement trend, summary KPIs,
 * Top 5 Signature Champions, and Top 4 Signature Traits.
 */

import { PlayerMatchDetail } from '@/lib/riot/types';

export type PlaystyleGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export type PlaystyleAxisKey =
  | 'flexibility'
  | 'econTempo'
  | 'clutchCap'
  | 'consistency'
  | 'aggression';

export interface PlaystyleAxisScore {
  key: PlaystyleAxisKey;
  labelVi: string;
  labelEn: string;
  score: number; // 0..100 integer
  grade: PlaystyleGrade;
  descriptionVi: string;
  descriptionEn: string;
}

export interface PlacementDistributionBin {
  placement: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  count: number;
  rate: number; // 0..100 percentage
}

export interface PlaystyleSummaryStats {
  totalGames: number;
  avgPlacement: number;
  top4Count: number;
  top4Rate: number;
  winCount: number;
  winRate: number;
  avgDamage: number;
  avgLevel: number;
  avgEliminations: number;
  combatTelemetryAvailable: boolean;
  avgLastRound: number;
  avgStage: string;
  avgItemsPerGame: number;
  avgBoardValue: number;
}

export interface FavoriteUnitStat {
  characterId: string;
  nameVi: string;
  nameEn?: string;
  cost: number;
  iconUrl: string;
  games: number;
  avgPlacement: number;
  top4Rate: number;
  winRate: number;
}

export interface FavoriteTraitStat {
  traitId: string;
  nameVi: string;
  nameEn?: string;
  iconUrl?: string;
  games: number;
  avgNumUnits: number;
  avgPlacement: number;
  top4Rate: number;
}

export interface PlaystyleAnalysis {
  sampleSize: number;
  axes: PlaystyleAxisScore[];
  scores: Record<PlaystyleAxisKey, { score: number; grade: PlaystyleGrade }>;
  overallScore: number;
  overallGrade: PlaystyleGrade;
  archetypeVi: string;
  archetypeEn: string;
  placementCounts: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, number>;
  placementDistribution: PlacementDistributionBin[];
  recentTrend: number[];
  summary: PlaystyleSummaryStats;
  topUnits: FavoriteUnitStat[];
  topTraits: FavoriteTraitStat[];
}

export const MAX_PLAYSTYLE_MATCHES = 20;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundScore(value: number): number {
  return Math.round(clamp(value, 0, 100));
}

/**
 * Deterministic 0–100 score -> S/A/B/C/D letter grade mapping.
 */
export function scoreToPlaystyleGrade(score: number): PlaystyleGrade {
  if (score >= 82) return 'S';
  if (score >= 68) return 'A';
  if (score >= 52) return 'B';
  if (score >= 36) return 'C';
  return 'D';
}

function formatRoundToStageCompact(avgLastRound: number): string {
  const r = Number.isFinite(avgLastRound) ? Math.max(1, Math.round(avgLastRound)) : 1;
  if (r <= 4) return `1-${r}`;
  const zeroBased = r - 5;
  const stage = Math.floor(zeroBased / 7) + 2;
  const sub = (zeroBased % 7) + 1;
  return `${stage}-${sub}`;
}

function emptyPlacementCounts(): Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, number> {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 };
}

function buildPlacementDistribution(
  counts: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, number>,
  totalGames: number
): PlacementDistributionBin[] {
  const ranks: Array<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8> = [1, 2, 3, 4, 5, 6, 7, 8];
  return ranks.map((placement) => ({
    placement,
    count: counts[placement],
    rate:
      totalGames > 0
        ? Number(((counts[placement] / totalGames) * 100).toFixed(1))
        : 0,
  }));
}

function computeJaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function normalizeUnitKey(characterId: string, nameVi: string): string {
  const clean = characterId
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .trim();
  return clean || nameVi.toLowerCase().trim();
}

function determineArchetype(
  scores: Record<PlaystyleAxisKey, { score: number; grade: PlaystyleGrade }>,
  overallScore: number
): { archetypeVi: string; archetypeEn: string } {
  if (overallScore === 0) {
    return {
      archetypeVi: 'Chưa Đủ Dữ Liệu',
      archetypeEn: 'Insufficient Data',
    };
  }

  const ordered = (Object.entries(scores) as Array<
    [PlaystyleAxisKey, { score: number; grade: PlaystyleGrade }]
  >).sort((a, b) => b[1].score - a[1].score);

  const [topAxis, topStat] = ordered[0];
  const minScore = ordered[ordered.length - 1][1].score;

  if (topStat.score - minScore <= 10 && overallScore >= 68) {
    return {
      archetypeVi: 'Kỳ Thủ Toàn Diện',
      archetypeEn: 'All-Rounder Strategist',
    };
  }

  switch (topAxis) {
    case 'flexibility':
      return {
        archetypeVi: 'Bậc Thầy Xoay Bài',
        archetypeEn: 'Flex Maestro',
      };
    case 'econTempo':
      return {
        archetypeVi: 'Đại Gia Fast 8/9',
        archetypeEn: 'Econ & Leveling Master',
      };
    case 'clutchCap':
      return {
        archetypeVi: 'Sát Thủ Chốt Top 1',
        archetypeEn: 'Lobby Closer',
      };
    case 'consistency':
      return {
        archetypeVi: 'Chuyên Gia Leo Top 4',
        archetypeEn: 'Steady Climber',
      };
    case 'aggression':
      return {
        archetypeVi: 'Chủ Công Đè Máu',
        archetypeEn: 'Tempo Aggressor',
      };
  }
}

/**
 * Computes deterministic 5-axis Tactics.tools-style playstyle metrics across up to 20 recent matches.
 */
export function analyzePlaystyle(
  rawMatches: readonly PlayerMatchDetail[]
): PlaystyleAnalysis {
  // Exclude single-player PvE mode (queueId 1220) when PvP games are available
  const sliced = rawMatches.slice(0, MAX_PLAYSTYLE_MATCHES);
  const pvpOnly = sliced.filter((m) => m.queueId !== 1220);
  const sample = pvpOnly.length > 0 ? pvpOnly : sliced;

  const placementCounts = emptyPlacementCounts();
  const totalGames = sample.length;

  if (totalGames === 0) {
    const zeroScores: Record<PlaystyleAxisKey, { score: number; grade: PlaystyleGrade }> = {
      flexibility: { score: 0, grade: 'D' },
      econTempo: { score: 0, grade: 'D' },
      clutchCap: { score: 0, grade: 'D' },
      consistency: { score: 0, grade: 'D' },
      aggression: { score: 0, grade: 'D' },
    };
    const axes = buildAxesArray(zeroScores, true);
    return {
      sampleSize: 0,
      axes,
      scores: zeroScores,
      overallScore: 0,
      overallGrade: 'D',
      archetypeVi: 'Chưa Đủ Dữ Liệu',
      archetypeEn: 'Insufficient Data',
      placementCounts,
      placementDistribution: buildPlacementDistribution(placementCounts, 0),
      recentTrend: [],
      summary: {
        totalGames: 0,
        avgPlacement: 0,
        top4Count: 0,
        top4Rate: 0,
        winCount: 0,
        winRate: 0,
        avgDamage: 0,
        avgLevel: 0,
        avgEliminations: 0,
        combatTelemetryAvailable: true,
        avgLastRound: 0,
        avgStage: '--',
        avgItemsPerGame: 0,
        avgBoardValue: 0,
      },
      topUnits: [],
      topTraits: [],
    };
  }

  // ── Aggregate base counters ────────────────────────────────────────────────
  const placements: number[] = [];
  let sumPlacement = 0;
  let top4Count = 0;
  let top2Count = 0;
  let winCount = 0;
  let bot2Count = 0;
  let top4PlacementSum = 0;
  let sumDamage = 0;
  let sumLevel = 0;
  let sumLastRound = 0;
  let sumEliminations = 0;
  let telemetryMatchCount = 0;
  let explicitMissingTelemetryCount = 0;
  let abnormalEconCount = 0;
  let totalBoardUnits = 0;
  let highCostUnits = 0;
  let totalUnitStars = 0;
  let totalEquippedItems = 0;
  let sumBoardValue = 0;

  const distinctCarries = new Set<string>();
  const distinctPrimaryTraits = new Set<string>();
  const boardUnitSets: Array<Set<string>> = [];

  const unitAgg = new Map<
    string,
    {
      characterId: string;
      nameVi: string;
      nameEn?: string;
      cost: number;
      iconUrl: string;
      games: number;
      placementSum: number;
      top4: number;
      wins: number;
    }
  >();

  const traitAgg = new Map<
    string,
    {
      traitId: string;
      nameVi: string;
      nameEn?: string;
      iconUrl?: string;
      games: number;
      numUnitsSum: number;
      placementSum: number;
      top4: number;
    }
  >();

  for (const match of sample) {
    const placement = clamp(Math.round(match.placement || 8), 1, 8) as
      | 1
      | 2
      | 3
      | 4
      | 5
      | 6
      | 7
      | 8;

    placementCounts[placement] += 1;
    placements.push(placement);
    sumPlacement += placement;

    if (placement === 1) winCount += 1;
    if (placement <= 2) top2Count += 1;
    if (placement <= 4) {
      top4Count += 1;
      top4PlacementSum += placement;
    }
    if (placement >= 7) bot2Count += 1;

    const matchDamage = Math.max(0, match.totalDamageToPlayers || 0);
    const matchElims = Math.max(0, match.playersEliminated || 0);
    const matchHasTelemetry =
      match.hasCombatTelemetry === true || matchDamage > 0 || matchElims > 0;
    if (matchHasTelemetry) {
      telemetryMatchCount += 1;
      sumDamage += matchDamage;
      sumEliminations += matchElims;
    } else if (match.hasCombatTelemetry === false) {
      explicitMissingTelemetryCount += 1;
    }

    sumLevel += Math.max(1, match.level || 1);
    sumLastRound += Math.max(1, match.lastRound || 1);
    if (match.isAbnormalEcon) abnormalEconCount += 1;

    const boardSet = new Set<string>();
    const seenUnitsInMatch = new Set<string>();
    let matchBoardValue = 0;

    for (const u of match.units || []) {
      const unitKey = normalizeUnitKey(u.characterId || '', u.nameVi || '');
      if (!unitKey) continue;

      boardSet.add(unitKey);
      totalBoardUnits += 1;
      const unitCost = Math.max(1, u.cost || 1);
      const unitTier = clamp(Math.round(u.tier || 1), 1, 4);
      if (unitCost >= 4) highCostUnits += 1;
      totalUnitStars += unitTier;
      matchBoardValue += unitCost * Math.pow(3, Math.min(unitTier - 1, 2));

      const itemCount = u.items?.length || u.itemNames?.length || u.itemUrls?.length || 0;
      totalEquippedItems += itemCount;

      if (unitCost >= 4 || itemCount >= 2) {
        distinctCarries.add(unitKey);
      }

      if (!seenUnitsInMatch.has(unitKey)) {
        seenUnitsInMatch.add(unitKey);
        const existing = unitAgg.get(unitKey);
        if (existing) {
          existing.games += 1;
          existing.placementSum += placement;
          if (placement <= 4) existing.top4 += 1;
          if (placement === 1) existing.wins += 1;
          if (!existing.iconUrl || existing.iconUrl.includes('placeholder')) {
            existing.iconUrl = u.iconUrl;
          }
        } else {
          unitAgg.set(unitKey, {
            characterId: u.characterId,
            nameVi: u.nameVi,
            nameEn: u.nameEn,
            cost: unitCost,
            iconUrl: u.iconUrl,
            games: 1,
            placementSum: placement,
            top4: placement <= 4 ? 1 : 0,
            wins: placement === 1 ? 1 : 0,
          });
        }
      }
    }

    sumBoardValue += matchBoardValue;
    boardUnitSets.push(boardSet);

    const activeTraits = (match.traits || []).filter((t) => t.style > 0 && t.numUnits > 0);
    if (activeTraits.length > 0) {
      const sortedTraits = [...activeTraits].sort(
        (a, b) => b.style - a.style || b.numUnits - a.numUnits
      );
      distinctPrimaryTraits.add(sortedTraits[0].traitId || sortedTraits[0].nameVi);
      if (sortedTraits.length > 1 && sortedTraits[1].style >= 2) {
        distinctPrimaryTraits.add(sortedTraits[1].traitId || sortedTraits[1].nameVi);
      }
    }

    const seenTraitsInMatch = new Set<string>();
    for (const tr of activeTraits) {
      const tKey = (tr.traitId || tr.nameVi).toLowerCase();
      if (!tKey || seenTraitsInMatch.has(tKey)) continue;
      seenTraitsInMatch.add(tKey);

      const existing = traitAgg.get(tKey);
      if (existing) {
        existing.games += 1;
        existing.numUnitsSum += tr.numUnits;
        existing.placementSum += placement;
        if (placement <= 4) existing.top4 += 1;
        if (!existing.nameEn && tr.nameEn) existing.nameEn = tr.nameEn;
      } else {
        traitAgg.set(tKey, {
          traitId: tr.traitId,
          nameVi: tr.nameVi,
          nameEn: tr.nameEn,
          iconUrl: tr.iconUrl,
          games: 1,
          numUnitsSum: tr.numUnits,
          placementSum: placement,
          top4: placement <= 4 ? 1 : 0,
        });
      }
    }
  }

  // ── Summary KPIs ───────────────────────────────────────────────────────────
  const inferredMissingTelemetry =
    telemetryMatchCount === 0 &&
    sample.some((m) => m.placement <= 6 || (m.lastRound || 1) >= 20);
  const combatTelemetryAvailable =
    telemetryMatchCount > 0 ||
    (explicitMissingTelemetryCount === 0 && !inferredMissingTelemetry);

  const avgPlacement = Number((sumPlacement / totalGames).toFixed(2));
  const top4Rate = Number(((top4Count / totalGames) * 100).toFixed(1));
  const top2Rate = (top2Count / totalGames) * 100;
  const winRate = Number(((winCount / totalGames) * 100).toFixed(1));
  const bot2Rate = (bot2Count / totalGames) * 100;
  const avgDamage =
    telemetryMatchCount > 0
      ? Number((sumDamage / telemetryMatchCount).toFixed(1))
      : 0;
  const avgLevel = Number((sumLevel / totalGames).toFixed(2));
  const avgLastRoundRaw = sumLastRound / totalGames;
  const avgLastRound = Number(avgLastRoundRaw.toFixed(1));
  const avgStage = formatRoundToStageCompact(avgLastRoundRaw);
  const avgEliminations =
    telemetryMatchCount > 0
      ? Number((sumEliminations / telemetryMatchCount).toFixed(2))
      : 0;
  const avgItemsPerGameRaw = totalEquippedItems / totalGames;
  const avgItemsPerGame = Number(avgItemsPerGameRaw.toFixed(1));
  const avgBoardValueRaw = sumBoardValue / totalGames;
  const avgBoardValue = Number(avgBoardValueRaw.toFixed(1));

  // ── 1. Flexibility (Linh Hoạt) ─────────────────────────────────────────────
  // Carry diversity: ~1.5 distinct carries per game = high flexibility
  const carryRatio = distinctCarries.size / Math.max(1, totalGames * 1.45);
  const carryDiversityScore = clamp(carryRatio * 88 + 12, 10, 100);

  // Trait diversity: ~0.95 distinct primary traits per game = high flexibility
  const traitRatio = distinctPrimaryTraits.size / Math.max(1, totalGames * 0.9);
  const traitDiversityScore = clamp(traitRatio * 85 + 12, 10, 100);

  // Board pairwise dissimilarity (1 - avg Jaccard)
  let boardNoveltyScore = 50;
  if (boardUnitSets.length >= 2) {
    let jaccardSum = 0;
    let pairCount = 0;
    for (let i = 0; i < boardUnitSets.length; i++) {
      for (let j = i + 1; j < boardUnitSets.length; j++) {
        jaccardSum += computeJaccard(boardUnitSets[i], boardUnitSets[j]);
        pairCount += 1;
      }
    }
    const avgJaccard = pairCount > 0 ? jaccardSum / pairCount : 0.5;
    // avgJaccard ~ 0.12 (very flexible) -> 95; ~ 0.65 (hard-force 1 comp) -> 22
    boardNoveltyScore = clamp((1 - avgJaccard) * 105 - 5, 10, 100);
  }

  const flexibilityScore = roundScore(
    0.42 * carryDiversityScore +
      0.30 * traitDiversityScore +
      0.28 * boardNoveltyScore
  );

  // ── 2. Econ & Tempo (Kinh Tế & Lên Cấp) ────────────────────────────────────
  // Level 6.0 -> 20, Level 8.0 -> 66, Level 9.2 -> 95
  const levelScore = clamp(((avgLevel - 5.2) / 4.2) * 85 + 15, 5, 100);
  // Last round 18 -> 20, Round 28 -> 66, Round 36 -> 95
  const roundScoreVal = clamp(((avgLastRound - 14) / 23) * 85 + 15, 5, 100);
  // Share of 4g/5g/7g units on board (0% -> 15, 45%+ -> 98)
  const highCostShare = totalBoardUnits > 0 ? highCostUnits / totalBoardUnits : 0;
  const highCostScore = clamp((highCostShare / 0.48) * 85 + 12, 10, 100);
  const abnormalPenalty = (abnormalEconCount / totalGames) * 35;

  const econTempoScore = roundScore(
    0.45 * levelScore + 0.30 * roundScoreVal + 0.25 * highCostScore - abnormalPenalty
  );

  // ── 3. Clutch Cap (Chốt Top 1) ─────────────────────────────────────────────
  // WinRate: 0% -> 18, 12.5% -> 58, 28%+ -> 96
  const winRateScore = clamp((winRate / 28) * 80 + 16, 15, 100);
  // Top2Rate: 0% -> 15, 25% -> 56, 50%+ -> 96
  const top2Score = clamp((top2Rate / 50) * 82 + 14, 14, 100);
  // Avg placement among Top 4 finishes: 1.0 -> 100, 2.5 -> 58, 4.0 -> 20
  const avgTop4Place = top4Count > 0 ? top4PlacementSum / top4Count : 4.0;
  const top4ConversionScore =
    top4Count > 0 ? clamp(((4.0 - avgTop4Place) / 3.0) * 80 + 20, 20, 100) : 15;

  const clutchCapScore = roundScore(
    0.48 * winRateScore + 0.32 * top2Score + 0.20 * top4ConversionScore
  );

  // ── 4. Consistency (Ổn Định / Giữ Máu) ─────────────────────────────────────
  // Top4Rate: 0% -> 10, 50% -> 60, 80%+ -> 96
  const top4FloorScore = clamp((top4Rate / 80) * 86 + 10, 10, 100);
  // Avg placement: 8.0 -> 5, 4.5 -> 55, 1.5 -> 96
  const avgPlaceScore = clamp(((8.0 - avgPlacement) / 6.5) * 92 + 5, 5, 100);
  // Avoiding 7th/8th: 0% bot2 -> 98, 25% -> 56, 50%+ -> 14
  const avoidBot2Score = clamp(98 - bot2Rate * 1.68, 10, 100);
  // Placement variance stability
  const variance =
    placements.reduce((acc, p) => acc + (p - avgPlacement) ** 2, 0) / totalGames;
  const stdDev = Math.sqrt(variance);
  // stdDev <= 1.1 -> 92, 2.2 -> 55, >= 3.2 -> 22
  const stabilityScore = clamp(100 - (stdDev - 0.8) * 32, 18, 96);

  const consistencyScore = roundScore(
    0.36 * top4FloorScore +
      0.30 * avgPlaceScore +
      0.20 * avoidBot2Score +
      0.14 * stabilityScore
  );

  // ── 5. Aggression (Đè Máu / Sát Thương) ────────────────────────────────────
  const avgStars = totalBoardUnits > 0 ? totalUnitStars / totalBoardUnits : 1.5;
  let aggressionScore: number;

  if (combatTelemetryAvailable) {
    // Avg damage to players: lobby average ~95, strong Challenger 115–140+
    const damageScore = clamp(((avgDamage - 25) / 115) * 82 + 16, 12, 100);
    // Avg eliminations: lobby average ~0.88 KO, strong Challenger 1.5–2.2+ KO
    const elimScore = clamp((avgEliminations / 2.2) * 80 + 18, 15, 100);
    // Item density & star tempo
    const slamScore = clamp(
      (avgItemsPerGameRaw / 11) * 55 + ((avgStars - 1.2) / 1.1) * 45,
      15,
      100
    );

    aggressionScore = roundScore(
      0.50 * damageScore + 0.34 * elimScore + 0.16 * slamScore
    );
  } else {
    // Riot Unreal Engine Match-v1 (Set 18) currently returns 0 for damage/KO across all 8 players.
    // Measure lobby tempo pressure exclusively from verified non-zero telemetry:
    // item slam rate, star upgrade density, lobby outlast/survival pressure, and board gold cap.
    const itemTempo = clamp(((avgItemsPerGameRaw - 4) / 9.5) * 85 + 15, 10, 100);
    const starTempo = clamp(((avgStars - 1.25) / 0.85) * 82 + 15, 12, 100);
    const tempoSlamScore = 0.58 * itemTempo + 0.42 * starTempo;

    const outlastRatio = (8 - avgPlacement) / 7;
    const outlastScore = clamp(outlastRatio * 96 + 10, 10, 100);
    const survivalTempo = clamp(((avgLastRoundRaw - 18) / 18) * 84 + 14, 10, 100);
    const lobbyPressureScore = 0.65 * outlastScore + 0.35 * survivalTempo;

    const boardValueScore = clamp(((avgBoardValueRaw - 18) / 58) * 84 + 14, 10, 100);
    const boardPressureScore = clamp(boardValueScore - abnormalPenalty, 10, 100);

    aggressionScore = roundScore(
      0.35 * tempoSlamScore + 0.40 * lobbyPressureScore + 0.25 * boardPressureScore
    );
  }

  // ── Assemble Scores & Overall Summary ──────────────────────────────────────
  const scores: Record<PlaystyleAxisKey, { score: number; grade: PlaystyleGrade }> = {
    flexibility: {
      score: flexibilityScore,
      grade: scoreToPlaystyleGrade(flexibilityScore),
    },
    econTempo: {
      score: econTempoScore,
      grade: scoreToPlaystyleGrade(econTempoScore),
    },
    clutchCap: {
      score: clutchCapScore,
      grade: scoreToPlaystyleGrade(clutchCapScore),
    },
    consistency: {
      score: consistencyScore,
      grade: scoreToPlaystyleGrade(consistencyScore),
    },
    aggression: {
      score: aggressionScore,
      grade: scoreToPlaystyleGrade(aggressionScore),
    },
  };

  const overallScore = roundScore(
    (flexibilityScore +
      econTempoScore +
      clutchCapScore +
      consistencyScore +
      aggressionScore) /
      5
  );
  const overallGrade = scoreToPlaystyleGrade(overallScore);
  const { archetypeVi, archetypeEn } = determineArchetype(scores, overallScore);

  // ── Top 5 Signature Units & Top 4 Signature Traits ─────────────────────────
  const topUnits: FavoriteUnitStat[] = Array.from(unitAgg.values())
    .map((u) => ({
      characterId: u.characterId,
      nameVi: u.nameVi,
      nameEn: u.nameEn,
      cost: u.cost,
      iconUrl: u.iconUrl,
      games: u.games,
      avgPlacement: Number((u.placementSum / u.games).toFixed(2)),
      top4Rate: Number(((u.top4 / u.games) * 100).toFixed(1)),
      winRate: Number(((u.wins / u.games) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.games - a.games || a.avgPlacement - b.avgPlacement || b.cost - a.cost)
    .slice(0, 5);

  const topTraits: FavoriteTraitStat[] = Array.from(traitAgg.values())
    .map((tr) => ({
      traitId: tr.traitId,
      nameVi: tr.nameVi,
      nameEn: tr.nameEn,
      iconUrl: tr.iconUrl,
      games: tr.games,
      avgNumUnits: Number((tr.numUnitsSum / tr.games).toFixed(1)),
      avgPlacement: Number((tr.placementSum / tr.games).toFixed(2)),
      top4Rate: Number(((tr.top4 / tr.games) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.games - a.games || a.avgPlacement - b.avgPlacement || b.avgNumUnits - a.avgNumUnits)
    .slice(0, 4);

  return {
    sampleSize: totalGames,
    axes: buildAxesArray(scores, combatTelemetryAvailable),
    scores,
    overallScore,
    overallGrade,
    archetypeVi,
    archetypeEn,
    placementCounts,
    placementDistribution: buildPlacementDistribution(placementCounts, totalGames),
    recentTrend: placements,
    summary: {
      totalGames,
      avgPlacement,
      top4Count,
      top4Rate,
      winCount,
      winRate,
      avgDamage,
      avgLevel,
      avgEliminations,
      combatTelemetryAvailable,
      avgLastRound,
      avgStage,
      avgItemsPerGame,
      avgBoardValue,
    },
    topUnits,
    topTraits,
  };
}

function buildAxesArray(
  scores: Record<PlaystyleAxisKey, { score: number; grade: PlaystyleGrade }>,
  combatTelemetryAvailable: boolean = true
): PlaystyleAxisScore[] {
  return [
    {
      key: 'flexibility',
      labelVi: 'Linh Hoạt',
      labelEn: 'Flexibility',
      score: scores.flexibility.score,
      grade: scores.flexibility.grade,
      descriptionVi: 'Độ đa dạng chủ lực, tộc hệ và khả năng xoay bài giữa các trận.',
      descriptionEn: 'Unique carry & active trait variety across recent lobbies.',
    },
    {
      key: 'econTempo',
      labelVi: 'Kinh Tế & Lên Cấp',
      labelEn: 'Econ & Tempo',
      score: scores.econTempo.score,
      grade: scores.econTempo.grade,
      descriptionVi: 'Khả năng giữ kinh tế, lên cấp cao và hoàn thiện khung bài đắt tiền.',
      descriptionEn: 'Late-game leveling tempo, survival stage & high-cost cap.',
    },
    {
      key: 'clutchCap',
      labelVi: 'Chốt Top 1',
      labelEn: 'Clutch Cap',
      score: scores.clutchCap.score,
      grade: scores.clutchCap.grade,
      descriptionVi: 'Tỉ lệ chuyển hóa thế bài mạnh thành Top 1 và Top 2 chung cuộc.',
      descriptionEn: 'First-place win conversion and top-2 podium finishes.',
    },
    {
      key: 'consistency',
      labelVi: 'Ổn Định / Giữ Máu',
      labelEn: 'Consistency',
      score: scores.consistency.score,
      grade: scores.consistency.grade,
      descriptionVi: 'Tỉ lệ vào Top 4 ổn định và khả năng tránh rớt Top 7-8.',
      descriptionEn: 'Top-4 floor reliability, variance control & avoiding 7th/8th.',
    },
    {
      key: 'aggression',
      labelVi: 'Đè Máu / Sát Thương',
      labelEn: 'Aggression',
      score: scores.aggression.score,
      grade: scores.aggression.grade,
      descriptionVi: combatTelemetryAvailable
        ? 'Áp lực lên sảnh đấu qua sát thương gây ra, số người bị hạ và ghép đồ sớm.'
        : 'Áp lực sảnh đấu qua nhịp ghép đồ, nâng sao, sức mạnh bàn cờ và vòng sinh tồn (Riot API hiện trả 0 ST/KO).',
      descriptionEn: combatTelemetryAvailable
        ? 'Total player damage, eliminations & item/star lobby pressure.'
        : 'Lobby tempo pressure from item slams, star upgrades, board value & survival stage (Riot API omits DMG/KO).',
    },
  ];
}
