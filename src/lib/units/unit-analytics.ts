/**
 * Pure, client-safe champion analytics derivations over live `meta_comps`.
 *
 * The existing `/units/[slug]` page already receives the full `MetaComp[]` as a
 * prop, so these helpers only AGGREGATE that data — no new fetch/loader. They are
 * decoupled from the entity-resolver: the caller supplies an `isUnit` matcher
 * (built from its own `resolveUnit` / `normalizeEntitySlug`), keeping this module
 * free of resolver/crypto imports so it stays usable in client components.
 */

import type { MetaComp } from '@/types/tft';

export type UnitMatcher = (championId: string) => boolean;

export interface UnitHexCell {
  row: 0 | 1 | 2 | 3;
  col: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  count: number; // times this unit was placed on this hex across comps
  intensity: number; // 0..1 normalized to the hottest cell (for heatmap glow)
  pickRate: number; // count / totalPlacements (0..1)
}

export interface UnitTopItem {
  itemId: string; // raw id or icon string as stored in the comp data
  count: number;
  playRate: number; // 0..1 among comps that feature this unit
  avgPlace: number; // games-weighted avg placement of comps running this item on the unit
}

export interface UnitHexHeatmap {
  cells: UnitHexCell[]; // only hexes with count > 0, sorted hottest-first
  totalPlacements: number;
  hottest: UnitHexCell | null;
}

/** Comps whose board or core lineup features the matched unit, best placement first. */
export function selectCompsFeaturingUnit(
  isUnit: UnitMatcher,
  comps: readonly MetaComp[]
): MetaComp[] {
  return comps
    .filter(
      (c) =>
        c.board_positioning.some((h) => isUnit(h.champion_id)) ||
        c.core_units.some((u) => isUnit(u.champion_id))
    )
    .slice()
    .sort((a, b) => a.avg_placement - b.avg_placement);
}

/** 28-hex placement heatmap for one unit, weighted by comp sample size. */
export function deriveUnitHexHeatmap(
  isUnit: UnitMatcher,
  comps: readonly MetaComp[]
): UnitHexHeatmap {
  // key "row-col" -> accumulated weight
  const weights = new Map<string, { row: number; col: number; count: number }>();
  let totalPlacements = 0;

  for (const comp of comps) {
    const weight = Math.max(1, comp.games_count || 1);
    for (const hex of comp.board_positioning) {
      if (!isUnit(hex.champion_id)) continue;
      if (hex.row < 0 || hex.row > 3 || hex.col < 0 || hex.col > 6) continue;
      const key = `${hex.row}-${hex.col}`;
      const cur = weights.get(key) ?? { row: hex.row, col: hex.col, count: 0 };
      cur.count += weight;
      weights.set(key, cur);
      totalPlacements += weight;
    }
  }

  let maxCount = 0;
  for (const w of weights.values()) if (w.count > maxCount) maxCount = w.count;

  const cells: UnitHexCell[] = Array.from(weights.values())
    .map((w) => ({
      row: w.row as UnitHexCell['row'],
      col: w.col as UnitHexCell['col'],
      count: w.count,
      intensity: maxCount > 0 ? w.count / maxCount : 0,
      pickRate: totalPlacements > 0 ? w.count / totalPlacements : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return { cells, totalPlacements, hottest: cells[0] ?? null };
}

/** Top items held by one unit across comps, games-weighted, highest play-rate first. */
export function deriveUnitTopItems(
  isUnit: UnitMatcher,
  comps: readonly MetaComp[],
  limit = 10
): UnitTopItem[] {
  // itemId -> { games-weighted count, games-weighted placement sum, total weight }
  const agg = new Map<
    string,
    { count: number; placementSum: number; weight: number }
  >();
  let featuringComps = 0;

  for (const comp of comps) {
    const weight = Math.max(1, comp.games_count || 1);
    const items = new Set<string>();

    for (const hex of comp.board_positioning) {
      if (isUnit(hex.champion_id)) (hex.items ?? []).forEach((i) => i && items.add(i));
    }
    for (const unit of comp.core_units) {
      if (isUnit(unit.champion_id)) (unit.bis_items ?? []).forEach((i) => i && items.add(i));
    }

    if (items.size === 0) continue;
    featuringComps += 1;

    for (const itemId of items) {
      const cur = agg.get(itemId) ?? { count: 0, placementSum: 0, weight: 0 };
      cur.count += 1;
      cur.placementSum += comp.avg_placement * weight;
      cur.weight += weight;
      agg.set(itemId, cur);
    }
  }

  return Array.from(agg.entries())
    .map(([itemId, v]) => ({
      itemId,
      count: v.count,
      playRate: featuringComps > 0 ? v.count / featuringComps : 0,
      avgPlace: v.weight > 0 ? v.placementSum / v.weight : 0,
    }))
    .sort((a, b) => b.playRate - a.playRate || a.avgPlace - b.avgPlace)
    .slice(0, limit);
}
