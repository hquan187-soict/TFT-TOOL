
import type { BuildAgg, ChampionBuildTier } from '@/types/tft';

interface TierCandidate {
  key: string;
  delta: number;
  counts: BuildAgg;
}

export function computeRowTier(rows: readonly TierCandidate[], minSample = 3) {
  const result = new Map<string, ChampionBuildTier | null>(rows.map(row => [row.key, null]));
  const ordered = rows
    .filter(row => row.counts[0] >= minSample)
    .map(row => ({ key: row.key, score: row.delta + 2.25 / Math.sqrt(row.counts[0]) }))
    .sort((a, b) => a.score - b.score || a.key.localeCompare(b.key));
  ordered.forEach((row, index) => {
    const percentile = (index + 1) / ordered.length;
    const tier = percentile <= .12 ? 'S' : percentile <= .30 ? 'A' : percentile <= .60 ? 'B' : percentile <= .85 ? 'C' : 'D';
    result.set(row.key, tier);
  });
  return result;
}

export function championListTier(avg: number, games: number): ChampionBuildTier | null {
  if (games <= 0) return null;
  const smoothed = (games * avg + 8 * 4.5) / (games + 8);
  if (games >= 5 && smoothed <= 4.22) return 'S';
  if (games >= 5 && smoothed <= 4.40) return 'A';
  if (smoothed <= 4.56) return 'B';
  if (smoothed <= 4.74) return 'C';
  return 'D';
}
