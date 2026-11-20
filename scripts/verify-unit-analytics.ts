/* Self-check for src/lib/units/unit-analytics.ts — run: npx tsx scripts/verify-unit-analytics.ts */
import {
  deriveUnitHexHeatmap,
  deriveUnitTopItems,
  selectCompsFeaturingUnit,
} from '../src/lib/units/unit-analytics';
import type { MetaComp } from '../src/types/tft';

function makeComp(partial: Partial<MetaComp>): MetaComp {
  return {
    comp_signature: 's',
    set_id: 'TFT19',
    patch: '19.1',
    core_units: [],
    core_traits: [],
    games_count: 1,
    avg_placement: 4,
    top4_rate: 50,
    win_rate: 12,
    regions_seen: [],
    board_positioning: [],
    guide_notes: { playstyle: 'standard', vietnamese_tips: [] },
    ...partial,
  } as MetaComp;
}

const isJinx = (id: string) => id.toLowerCase().includes('jinx');
let pass = 0;
const assert = (cond: boolean, msg: string) => {
  if (!cond) throw new Error('FAIL: ' + msg);
  pass++;
};

const comps: MetaComp[] = [
  makeComp({
    games_count: 10,
    avg_placement: 2,
    board_positioning: [
      { champion_id: 'TFT19_Jinx', row: 3, col: 6, items: ['ie', 'gs'] },
      { champion_id: 'TFT19_Gnar', row: 0, col: 0, items: ['warmog'] },
    ],
    core_units: [
      { champion_id: 'TFT19_Jinx', name: 'Jinx', cost: 4, icon_url: '', star_level: 2, bis_items: ['ie', 'gs', 'lw'] },
    ],
  }),
  makeComp({
    games_count: 2,
    avg_placement: 5,
    board_positioning: [{ champion_id: 'jinx', row: 3, col: 0, items: ['ie'] }],
    core_units: [{ champion_id: 'jinx', name: 'Jinx', cost: 4, icon_url: '', star_level: 2, bis_items: ['ie'] }],
  }),
  makeComp({ board_positioning: [{ champion_id: 'TFT19_Ahri', row: 3, col: 3 }], core_units: [] }),
];

// selectCompsFeaturingUnit: 2 of 3 comps feature Jinx, sorted by placement asc
const featuring = selectCompsFeaturingUnit(isJinx, comps);
assert(featuring.length === 2, 'two comps feature jinx');
assert(featuring[0].avg_placement === 2, 'best-placement comp first');

// heatmap: hottest hex is (3,6) with weight 10 (> (3,0) weight 2)
const heat = deriveUnitHexHeatmap(isJinx, comps);
assert(heat.hottest?.row === 3 && heat.hottest?.col === 6, 'hottest hex is 3-6');
assert(heat.cells.length === 2, 'two distinct hexes');
assert(Math.abs(heat.hottest!.intensity - 1) < 1e-9, 'hottest intensity == 1');
assert(Math.abs(heat.totalPlacements - 12) < 1e-9, 'total weighted placements == 12');

// top items: 'ie' appears in both comps (playRate 1.0), ranked first
const items = deriveUnitTopItems(isJinx, comps);
assert(items[0].itemId === 'ie', 'ie is top item');
assert(Math.abs(items[0].playRate - 1) < 1e-9, 'ie playRate == 1.0');
// ie avgPlace = games-weighted (2*10 + 5*2)/12 = 2.5
assert(Math.abs(items[0].avgPlace - 2.5) < 1e-9, 'ie weighted avgPlace == 2.5');

// empty input is safe
const empty = deriveUnitHexHeatmap(isJinx, []);
assert(empty.hottest === null && empty.totalPlacements === 0, 'empty heatmap safe');

console.log(`✓ unit-analytics self-check passed (${pass} assertions)`);
