
import assert from 'node:assert/strict';
import type { BuildAgg, ChampionBuildDailyRow } from '../src/types/tft';
import { buildRows, computeDeltas, expandBuildSubsets, mergeDailyRows, toItemUsageRows } from '../src/lib/champion-builds/merge';
import { bandsForRank, startDateForDays } from '../src/lib/champion-builds/labels';
import { championListTier, computeRowTier } from '../src/lib/champion-builds/tier';
import parity from './fixtures/champion-builds/tier-parity.json';

const day: ChampionBuildDailyRow = {
  set_id: 'TFT19', stat_date: '2026-12-09', base_patch: '19.1', patch_label: '19.1C',
  rank_band: 'diamond', champion_id: 'unit', matches: 2, instances: 4,
  sum_place: 16, top4: 3, top1: 1, stars: { 2: [3, 10, 3, 1], 3: [1, 6, 0, 0] },
  items: [['A', 1, 2, 2, 5, 2, 1], ['A', 2, 2, 1, 4, 1, 0]],
  builds: [[2, 'A|B|C', 1, 1, 1, 1], [2, 'A|A|C', 1, 4, 1, 0], [2, '', 1, 5, 1, 0], [3, 'C', 1, 6, 0, 0]],
  updated_at: '2026-12-09T10:00:00Z',
};

const doubled: ChampionBuildDailyRow = {
  ...day, matches: 4, instances: 8, sum_place: 32, top4: 6, top1: 2,
  stars: { 2: [6, 20, 6, 2], 3: [2, 12, 0, 0] },
  items: [['A', 1, 2, 4, 10, 4, 2], ['A', 2, 2, 2, 8, 2, 0]],
  builds: [[2, 'A|B|C', 2, 2, 2, 2], [2, 'A|A|C', 2, 8, 2, 0], [2, '', 2, 10, 2, 0], [3, 'C', 2, 12, 0, 0]],
};
assert.deepEqual(mergeDailyRows([day, { ...day, stat_date: '2026-12-08' }]), mergeDailyRows([doubled]));
const subsets = expandBuildSubsets(day.builds, [1, 2, 3]);
assert.deepEqual(subsets.get('A'), [2, 5, 2, 1]);
assert.deepEqual(subsets.get('A|C'), [2, 5, 2, 1]);
assert.deepEqual(subsets.get('A|A'), [1, 4, 1, 0]);
assert.equal(subsets.size, 9);
assert.equal(computeDeltas([2, 6, 1, 1], [4, 16, 2, 1]), -1);
assert.equal(computeDeltas([2, 10, 1, 1], [4, 16, 2, 1]), 1);
const merged = mergeDailyRows([day]);
const categories = { A: 'completed', B: 'artifact', C: 'radiant' };
assert.deepEqual(buildRows(merged, { stars: [2], sizes: [3], artifacts: false, items: [], categories }).map(row => row.key), ['A|A|C']);
assert.deepEqual(buildRows(merged, { stars: [2], sizes: [3], artifacts: true, items: ['category:artifact'], categories }).map(row => row.key), ['A|B|C']);
const copy = toItemUsageRows(merged, [2]).find(row => row.copy === 2);
assert.equal(copy?.share, 1 / 3);
assert.equal(copy?.delta, 4 - 10 / 3);
assert.deepEqual(bandsForRank('diamond_plus', 'emerald_plus'), ['master_plus', 'diamond']);
assert.deepEqual(bandsForRank('emerald_plus', 'emerald_plus'), ['master_plus', 'diamond', 'emerald', 'unknown']);
assert.equal(startDateForDays('2026-01-01', 3), '2025-12-30');
assert.equal(startDateForDays('2026-12-09', 'all'), undefined);
const tiers = computeRowTier(Array.from({length: 100}, (_, i) => ({ key: String(i), counts: [20, 0, 0, 0] as BuildAgg, delta: i })).concat(
  [{ key: 'small', counts: [2, 0, 0, 0], delta: -10 }]
));
for (const [key, tier] of [['11', 'S'], ['12', 'A'], ['29', 'A'], ['30', 'B'], ['59', 'B'], ['60', 'C'], ['84', 'C'], ['85', 'D'], ['small', null]]) {
  assert.equal(tiers.get(String(key)), tier);
}
for (const { avg, n, tier } of parity) assert.equal(championListTier(avg, n), tier);
console.log('Champion Builds assertions passed');
