
import type {
  BuildAgg, BuildRow, BuildSize, BuildStar, ChampionBuildDailyRow, ChampionBuildItem, ChampionFullBuild,
  ChampionSummaryRow, ItemUsageRow,
} from '@/types/tft';
import { computeRowTier } from './tier';

export const TOTALS_ID = '__totals__';
export const STARS: readonly BuildStar[] = [1, 2, 3, 4];

type StatColumns = Pick<ChampionBuildDailyRow, 'instances' | 'sum_place' | 'top4' | 'top1'>;
type ListColumns = StatColumns & Pick<ChampionBuildDailyRow, 'champion_id' | 'matches' | 'items'>;

export function countsOf(row: StatColumns): BuildAgg {
  return [row.instances, row.sum_place, row.top4, row.top1];
}

export function addCounts(a: BuildAgg, b: BuildAgg): BuildAgg {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]];
}

export function sumCounts(counts: readonly BuildAgg[]): BuildAgg {
  return counts.reduce(addCounts, [0, 0, 0, 0]);
}

export function average(counts: BuildAgg): number | null {
  return counts[0] ? counts[1] / counts[0] : null;
}

export function computeDeltas(row: BuildAgg, champion: BuildAgg): number | null {
  const avg = average(row);
  const baseline = average(champion);
  return avg === null || baseline === null ? null : avg - baseline;
}

function addTo<Key>(map: Map<Key, BuildAgg>, key: Key, counts: BuildAgg) {
  map.set(key, addCounts(map.get(key) ?? [0, 0, 0, 0], counts));
}

function mergeItems(rows: readonly ChampionBuildItem[]): ChampionBuildItem[] {
  const keys = new Map<string, [string, ChampionBuildItem[1], BuildStar]>();
  const counts = new Map<string, BuildAgg>();
  for (const [item, copy, star, ...stats] of rows) {
    const key = JSON.stringify([item, copy, star]);
    keys.set(key, [item, copy, star]);
    addTo(counts, key, stats);
  }
  return [...counts].map(([key, stats]) => [...keys.get(key)!, ...stats]);
}

export function mergeSummaries(rows: readonly ListColumns[]): ChampionSummaryRow[] {
  const groups = new Map<string, ListColumns[]>();
  for (const row of rows) {
    const group = groups.get(row.champion_id);
    if (group) group.push(row);
    else groups.set(row.champion_id, [row]);
  }
  return [...groups].map(([championId, group]) => ({
    championId,
    counts: sumCounts(group.map(countsOf)),
    matches: group.reduce((total, row) => total + row.matches, 0),
    items: mergeItems(group.flatMap(row => row.items)),
  }));
}

export interface MergedBuildRows {
  counts: BuildAgg;
  stars: Partial<Record<BuildStar, BuildAgg>>;
  builds: ChampionFullBuild[];
  items: ChampionBuildItem[];
}

export function mergeDailyRows(rows: readonly ChampionBuildDailyRow[]): MergedBuildRows {
  const data = rows.filter(row => row.champion_id !== TOTALS_ID);
  const stars: MergedBuildRows['stars'] = {};
  const builds = new Map<BuildStar, Map<string, BuildAgg>>();
  for (const row of data) {
    for (const star of STARS) {
      const counts = row.stars[star];
      if (counts) stars[star] = addCounts(stars[star] ?? [0, 0, 0, 0], counts);
    }
    for (const [star, key, ...counts] of row.builds) {
      const grouped = builds.get(star) ?? new Map<string, BuildAgg>();
      addTo(grouped, key, counts);
      builds.set(star, grouped);
    }
  }
  return {
    counts: sumCounts(data.map(countsOf)), stars,
    builds: [...builds].flatMap(([star, byKey]) =>
      [...byKey].map(([key, stats]): ChampionFullBuild => [star, key, ...stats])),
    items: mergeItems(data.flatMap(row => row.items)),
  };
}

export function expandBuildSubsets(builds: readonly ChampionFullBuild[], sizes: readonly BuildSize[]) {
  const result = new Map<string, BuildAgg>();
  for (const [, key, ...counts] of builds) {
    if (!key) continue;
    const items = key.split('|');
    const subsets = new Set<string>();
    for (let mask = 1; mask < 1 << items.length; mask++) {
      const subset = items.filter((_, i) => mask & (1 << i));
      if (sizes.some(size => size === subset.length)) subsets.add(subset.join('|'));
    }
    for (const subset of subsets) addTo(result, subset, counts);
  }
  return result;
}

export interface BuildRowFilters {
  stars: readonly BuildStar[];
  sizes: readonly BuildSize[];
  artifacts: boolean;
  items: readonly string[];
  categories: Readonly<Record<string, string>>;
}

export function applyStarFilter<T extends readonly [BuildStar, ...unknown[]]>(rows: readonly T[], stars: readonly BuildStar[]) {
  return rows.filter(([star]) => stars.includes(star));
}

export function applyArtifactToggle(ids: readonly string[], filters: BuildRowFilters) {
  return filters.artifacts || ids.every(id => filters.categories[id] !== 'artifact');
}

export function applyItemFilter(ids: readonly string[], filters: BuildRowFilters) {
  return !filters.items.length || ids.some(id =>
    filters.items.includes(id) || filters.items.includes('category:' + filters.categories[id]));
}

export function conservativeScore(row: Pick<BuildRow, 'delta' | 'counts'>): number {
  return row.delta + 2.25 / Math.sqrt(row.counts[0]);
}

export function withTiers<T extends BuildRow>(rows: T[]): T[] {
  const tiers = computeRowTier(rows);
  return rows.map(row => ({ ...row, tier: tiers.get(row.key) ?? null }));
}

function toBuildRow(key: string, itemIds: string[], counts: BuildAgg, baseline: BuildAgg): BuildRow | null {
  const avg = average(counts);
  const delta = computeDeltas(counts, baseline);
  if (avg === null || delta === null) return null;
  return { key, itemIds, counts, avg, delta, share: counts[0] / baseline[0], tier: null };
}

export function buildRows(merged: MergedBuildRows, filters: BuildRowFilters): BuildRow[] {
  const eligible = eligibleBuilds(merged, filters);
  const baseline = sumCounts(eligible.map(([, , ...counts]) => counts));
  const rows: BuildRow[] = [];
  for (const [key, counts] of expandBuildSubsets(eligible, filters.sizes)) {
    const ids = key.split('|');
    if (!applyItemFilter(ids, filters)) continue;
    const row = toBuildRow(key, ids, counts, baseline);
    if (row) rows.push(row);
  }
  return withTiers(rows);
}

function eligibleBuilds(merged: MergedBuildRows, filters: BuildRowFilters) {
  return applyStarFilter(merged.builds, filters.stars).filter(([, key]) => {
    const ids = key ? key.split('|') : [];
    return applyArtifactToggle(ids, filters) && applyItemFilter(ids, filters);
  });
}

export function toItemUsageRows(
  merged: MergedBuildRows, stars: readonly BuildStar[], filters?: BuildRowFilters, championId = '',
): ItemUsageRow[] {
  const counts = new Map<string, BuildAgg>();
  const keys = new Map<string, [string, ItemUsageRow['copy']]>();
  let baseline = sumCounts(stars.flatMap(star => merged.stars[star] ? [merged.stars[star]!] : []));
  function add(item: string, copy: ItemUsageRow['copy'], stats: BuildAgg) {
    if (filters && !applyItemFilter([item], filters)) return;
    const key = item + '|' + copy;
    keys.set(key, [item, copy]);
    addTo(counts, key, stats);
  }
  if (filters && (!filters.artifacts || filters.items.length > 0)) {
    const eligible = eligibleBuilds(merged, filters);
    baseline = sumCounts(eligible.map(([, , ...stats]) => stats));
    for (const [, key, ...stats] of eligible) {
      if (!key) continue;
      const ids = key.split('|');
      for (const item of new Set(ids)) {
        ids.filter(id => item === id).forEach((_, index) => add(item, (index + 1) as ItemUsageRow['copy'], stats));
      }
    }
  } else {
    for (const [item, copy, star, ...stats] of merged.items) {
      if (stars.includes(star)) add(item, copy, stats);
    }
  }
  const rows: ItemUsageRow[] = [];
  for (const [key, stats] of counts) {
    const [item, copy] = keys.get(key)!;
    const row = toBuildRow(key, [item], stats, baseline);
    if (row) rows.push({ ...row, championId, copy });
  }
  return withTiers(rows);
}

export function itemChampionRow(summary: ChampionSummaryRow, itemId: string): ItemUsageRow | null {
  const counts = sumCounts(summary.items
    .filter(([id, copy]) => id === itemId && copy === 1)
    .map(([, , , ...stats]) => stats));
  const row = toBuildRow(summary.championId, [itemId], counts, summary.counts);
  return row ? { ...row, championId: summary.championId, copy: 1 } : null;
}

export function popularItemIds(items: readonly ChampionBuildItem[], limit = 5): string[] {
  const totals = new Map<string, number>();
  for (const [id, copy, , count] of items) {
    if (copy === 1) totals.set(id, (totals.get(id) ?? 0) + count);
  }
  return [...totals].sort(([idA, a], [idB, b]) => b - a || idA.localeCompare(idB)).slice(0, limit).map(([id]) => id);
}
