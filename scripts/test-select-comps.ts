/**
 * Pure unit tests for src/lib/comps/select-comps.ts
 */
import assert from 'node:assert/strict';
import type { DailyTierList, MetaComp } from '../src/types/tft';
import { createEntityResolverIndex } from '../src/lib/adapters/entity-resolver';
import { OUTDATED_MOCK_SIGNATURES, selectDisplayComps } from '../src/lib/comps/select-comps';
import { deriveDailyTierShifts } from '../src/lib/meta/daily-tier-list';

function mkComp(
  sig: string,
  overrides: Partial<MetaComp> = {}
): MetaComp {
  return {
    comp_signature: sig,
    set_id: 'TFT19',
    patch: '19.1',
    core_units: [
      { champion_id: 'TFT19_Vladimir', name: 'Vladimir', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: [] },
      { champion_id: 'TFT19_Jhin', name: 'Jhin', cost: 4, icon_url: '', star_level: 2, is_carry: false, bis_items: [] },
    ],
    core_traits: [],
    games_count: 100,
    avg_placement: 4.1,
    top4_rate: 55,
    win_rate: 14,
    regions_seen: ['vn2'],
    board_positioning: [],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [],
    },
    ...overrides,
  };
}

// 1. Deduplicates by comp_signature and filters outdated Set 13 / Set 18 mocks
{
  const ranked1 = mkComp('sig-a', { avg_placement: 3.8 });
  const rankedDup = mkComp('sig-a', { avg_placement: 4.9 });
  const ranked2 = mkComp('sig-b', { avg_placement: 4.2 });
  const outdated = mkComp(Array.from(OUTDATED_MOCK_SIGNATURES)[0]);
  const legacy18 = mkComp('tft18-old-comp');

  const res = selectDisplayComps([ranked1, rankedDup, ranked2, outdated, legacy18], {
    patchLabel: '19.1',
    matchCount: 500,
    activeSetId: 'TFT19',
  });
  assert.equal(res.hasRankedComps, true);
  assert.deepEqual(
    res.comps.map((c) => c.comp_signature),
    ['sig-a', 'sig-b']
  );
  assert.equal(res.comps[0].avg_placement, 3.8);
}

// 2. Ranked comps win over PBE reference comps when matchCount > 0 (and attach guides)
{
  const ranked = mkComp('ranked-1', {
    patch: '19.1',
    games_count: 250,
    core_units: [
      { champion_id: 'TFT19_Ahri', name: 'Ahri', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: [] },
      { champion_id: 'TFT19_Neeko', name: 'Neeko', cost: 3, icon_url: '', star_level: 2, is_carry: false, bis_items: [] },
      { champion_id: 'TFT19_Lillia', name: 'Lillia', cost: 1, icon_url: '', star_level: 2, is_carry: false, bis_items: [] },
      { champion_id: 'TFT19_Kennen', name: 'Kennen', cost: 2, icon_url: '', star_level: 2, is_carry: false, bis_items: [] },
      { champion_id: 'TFT19_Sona', name: 'Sona', cost: 4, icon_url: '', star_level: 2, is_carry: false, bis_items: [] },
    ],
  });
  const ref = mkComp('ref-1', {
    patch: '19.1 PBE',
    games_count: 0,
    core_units: ranked.core_units,
    guide_notes: {
      playstyle: 'Fast 8',
      early_game: 'Play K/DA opener',
      vietnamese_tips: ['Roll at 4-2'],
    },
  });

  const withRanked = selectDisplayComps([ref, ranked], {
    patchLabel: '19.1',
    matchCount: 250,
    activeSetId: 'TFT19',
  });
  assert.equal(withRanked.hasRankedComps, true);
  assert.deepEqual(withRanked.comps.map((c) => c.comp_signature), ['ranked-1']);
  assert.equal(withRanked.comps[0].guide_notes.early_game, 'Play K/DA opener');

  // When matchCount === 0, reference comps are used
  const noRanked = selectDisplayComps([ref, ranked], {
    patchLabel: '19.1',
    matchCount: 0,
    activeSetId: 'TFT19',
  });
  assert.equal(noRanked.hasRankedComps, false);
  assert.deepEqual(noRanked.comps.map((c) => c.comp_signature), ['ref-1']);
}

// 3. Falls back to baseline comps when neither ranked nor reference comps exist
{
  const fallback = selectDisplayComps([], {
    patchLabel: '19.1',
    matchCount: 0,
    activeSetId: 'TFT19',
  });
  assert.equal(fallback.hasRankedComps, false);
  assert.ok(fallback.comps.length > 0);
}

// 4. DailyTierList composition deduplicates and stays deterministic
{
  const ranked = mkComp('sig-s', { patch: '19.1', games_count: 300 });
  const dailyList: DailyTierList = {
    set_id: 'TFT19',
    list_date: '2026-12-04',
    patch: '19.1',
    generated_at: '2026-12-04T03:00:00Z',
    entries: [
      { rank: 1, tier: 'S', comp_signature: 'sig-s', score: 90, smoothed_score: 88, comp: ranked },
      { rank: 2, tier: 'A', comp_signature: 'sig-s', score: 80, smoothed_score: 80, comp: ranked },
    ],
    context: {
      generated_at: '2026-12-04T03:00:00Z',
      sample_matches: 300,
      window_days: 4,
      sample_regions: ['vn2'],
      seed_rank_floor: 'emerald',
      augments_available: true,
    },
  };
  const run1 = selectDisplayComps([ranked], {
    patchLabel: '19.1',
    matchCount: 300,
    dailyTierList: dailyList,
    activeSetId: 'TFT19',
  });
  const run2 = selectDisplayComps([ranked], {
    patchLabel: '19.1',
    matchCount: 300,
    dailyTierList: dailyList,
    activeSetId: 'TFT19',
  });
  assert.deepEqual(run1, run2);
  assert.equal(run1.hasDailyTierList, true);
  assert.equal(run1.comps.length, 1);
}

// 5. deriveDailyTierShifts derives up/down/unchanged shifts cleanly without invented data
{
  const index = createEntityResolverIndex([], 'TFT19');
  assert.deepEqual(deriveDailyTierShifts(null, [], index), []);

  const compUp = mkComp('shift-up');
  const compDown = mkComp('shift-down');
  const compSame = mkComp('shift-same');
  const compNew = mkComp('shift-new');
  const listWithShifts: DailyTierList = {
    set_id: 'TFT19',
    list_date: '2026-12-04',
    patch: '19.1',
    generated_at: '2026-12-04T03:00:00Z',
    entries: [
      { rank: 1, tier: 'S', prev_tier: 'A', comp_signature: 'shift-up', score: 90, smoothed_score: 90, comp: compUp },
      { rank: 2, tier: 'A', prev_tier: 'S', comp_signature: 'shift-down', score: 82, smoothed_score: 82, comp: compDown },
      { rank: 3, tier: 'S', prev_tier: 'S', comp_signature: 'shift-same', score: 89, smoothed_score: 89, comp: compSame },
      { rank: 4, tier: 'S', prev_tier: null, comp_signature: 'shift-new', score: 88, smoothed_score: 88, comp: compNew },
    ],
    context: {
      generated_at: '2026-12-04T03:00:00Z',
      sample_matches: 300,
      window_days: 4,
      sample_regions: ['vn2'],
      seed_rank_floor: 'emerald',
      augments_available: true,
    },
  };
  const shifts = deriveDailyTierShifts(listWithShifts, [compUp, compDown, compSame, compNew], index);
  assert.equal(shifts.length, 2);
  assert.equal(shifts[0].compSignature, 'shift-up');
  assert.equal(shifts[0].direction, 'up');
  assert.equal(shifts[0].fromTier, 'A');
  assert.equal(shifts[0].toTier, 'S');
  assert.equal(shifts[1].compSignature, 'shift-down');
  assert.equal(shifts[1].direction, 'down');
  assert.equal(shifts[1].fromTier, 'S');
  assert.equal(shifts[1].toTier, 'A');
}

console.log('✓ test-select-comps: all assertions passed');
