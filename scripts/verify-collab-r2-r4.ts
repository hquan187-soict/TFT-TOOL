/**
 * Unit Tests for M2: Collab 40 Fixed Presets (R2), Smart Narrowing & Stage 2 Tax (R3),
 * and Dynamic `meta_comps` Matcher + Solver (R4).
 *
 * Run: npx tsx scripts/verify-collab-r2-r4.ts
 */

import assert from 'node:assert/strict';
import {
  COLLAB_ELIGIBLE_CHAMPIONS,
  COLLAB_GROUPS,
  COLLAB_UNLOCKABLE_UNIT_IDS,
  getCollabGroupById,
} from '../src/data/tft19-collab-groups';
import {
  SET19_BASELINE_COMPS,
  SET19_CHAMPIONS,
  SET19_TRAITS,
} from '../src/lib/adapters/set19-ground-truth';
import { enrichSet19CompSpecialItems } from '../src/lib/data/baseline-comps';
import {
  FLEXIBLE_COLLAB_UNLOCKABLES,
  isEligibleCollabCandidate,
  normalizeCollabChampionKey,
} from '../src/lib/collab/types';
import {
  COLLAB_PRESET_GROUPS,
  matchPresetGroups,
  narrowCollabPresetGroups,
} from '../src/lib/collab/preset-groups';
import { evaluateCollabPool } from '../src/lib/collab/collab-evaluator';
import { suggestCollabComps } from '../src/lib/collab/collab-solver';
import { matchCollabToMetaComps } from '../src/lib/collab-meta-matcher';
import { MetaComp, StaticEntity } from '../src/types/tft';

function buildStaticChampions(): StaticEntity[] {
  return SET19_CHAMPIONS.map((c) => ({
    id: c.id,
    set_id: 'TFT19',
    entity_type: 'champion',
    name: c.name,
    name_en: c.nameEn,
    icon_url: c.icon,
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
  }));
}

function buildStaticTraits(): StaticEntity[] {
  return SET19_TRAITS.map((t) => ({
    id: t.id,
    set_id: 'TFT19',
    entity_type: 'trait',
    name: t.name,
    name_en: t.nameEn,
    icon_url: t.iconUrl,
    cost: 0,
    traits: [],
    stats: {
      breakpoints: t.breakpoints,
      descriptionVi: t.descriptionVi,
      descriptionEn: t.descriptionEn,
    },
    mechanics: {
      type: 'standard',
      name_en: t.nameEn,
      desc_vi: t.descriptionVi,
      desc_en: t.descriptionEn,
    },
  }));
}

function makeSyntheticComp(overrides: Partial<MetaComp> & { comp_signature: string }): MetaComp {
  return {
    set_id: 'TFT19',
    patch: '19.1',
    core_units: [],
    core_traits: [],
    games_count: 100,
    avg_placement: 4.1,
    top4_rate: 55,
    win_rate: 15,
    regions_seen: ['vn2', 'kr'],
    board_positioning: [],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: ['Test tip'],
    },
    ...overrides,
  };
}

function runAllTests(): void {
  const champions = buildStaticChampions();
  const traits = buildStaticTraits();
  const champById = new Map(champions.map((c) => [c.id, c]));
  const sona = champById.get('TFT19_Sona')!;
  assert.ok(sona, 'SET19_CHAMPIONS must include TFT19_Sona');

  // ── 1. R2 Data Integrity ──────────────────────────────────────────────────
  assert.equal(COLLAB_GROUPS.length, 40, 'Must have exactly 40 Collab groups');
  assert.equal(COLLAB_PRESET_GROUPS.length, 40, 'COLLAB_PRESET_GROUPS must mirror all 40 groups');

  const ids = COLLAB_GROUPS.map((g) => g.id);
  assert.equal(new Set(ids).size, 40, 'Group IDs 1..40 must be unique');
  for (let i = 1; i <= 40; i++) {
    assert.ok(getCollabGroupById(i), `Group #${i} must exist`);
  }

  const fiveUnitGroups = COLLAB_GROUPS.filter((g) => g.units.length === 5);
  const sixUnitGroups = COLLAB_GROUPS.filter((g) => g.units.length === 6);
  assert.equal(fiveUnitGroups.length, 24, 'Must have exactly 24 five-unit groups');
  assert.equal(sixUnitGroups.length, 16, 'Must have exactly 16 six-unit groups');

  assert.equal(COLLAB_ELIGIBLE_CHAMPIONS.length, 55, 'COLLAB_ELIGIBLE_CHAMPIONS must be strictly 55 units');

  const eligibleFromRoster = champions.filter(isEligibleCollabCandidate);
  assert.equal(
    eligibleFromRoster.length,
    55,
    `isEligibleCollabCandidate must yield strictly 55 units (got ${eligibleFromRoster.length})`
  );

  const bannedIds = [
    'TFT19_Sona',
    'TFT19_Kobuko',
    'TFT19_Ziggs',
    'TFT19_Neeko',
    'TFT19_Olaf',
    'TFT19_Ekko',
    'TFT19_Swain',
    'TFT19_Smeech',
    'TFT19_KaiSa',
    'TFT19_Nidalee',
  ];
  for (const banned of bannedIds) {
    assert.ok(
      !COLLAB_ELIGIBLE_CHAMPIONS.includes(banned),
      `Banned unit ${banned} must NOT be in COLLAB_ELIGIBLE_CHAMPIONS`
    );
    const ent = champById.get(banned);
    if (ent) {
      assert.equal(
        isEligibleCollabCandidate(ent),
        false,
        `isEligibleCollabCandidate must reject ${banned}`
      );
    }
  }

  for (const group of COLLAB_GROUPS) {
    for (const unitId of group.units) {
      const entity = champById.get(unitId);
      assert.ok(entity, `Unit ${unitId} in Group #${group.id} must resolve in SET19_CHAMPIONS`);
    }
    const expectedUnlockables = group.units.filter((u) =>
      FLEXIBLE_COLLAB_UNLOCKABLES.has(normalizeCollabChampionKey(u))
    );
    assert.deepEqual(
      group.unlockables,
      expectedUnlockables,
      `Group #${group.id} unlockables must match FLEXIBLE_COLLAB_UNLOCKABLES`
    );
  }

  assert.equal(COLLAB_UNLOCKABLE_UNIT_IDS.length, 9, 'Must have exact 9 unlockable IDs');
  const unlockablesIn55 = COLLAB_ELIGIBLE_CHAMPIONS.filter((id) => {
    const mech = champById.get(id)?.mechanics;
    return Boolean(mech && 'isLocked' in mech && mech.isLocked);
  });
  assert.equal(unlockablesIn55.length, 9, 'Exact 9 unlockables in the 55-unit pool');

  // ── 2. R3 Smart Narrowing & Stage 2 Tax Evaluator ─────────────────────────
  const initialNarrow = narrowCollabPresetGroups([], champions);
  assert.equal(initialNarrow.matchingGroups.length, 40);
  assert.equal(initialNarrow.validNextUnitIds.size, 55);
  assert.equal(initialNarrow.exactGroup, null);

  const kennenNarrow = narrowCollabPresetGroups(['TFT19_Kennen'], champions);
  assert.deepEqual(
    kennenNarrow.matchingGroups.map((m) => m.group.id).sort((a, b) => a - b),
    [3, 6, 10, 34, 36],
    'Picking Kennen must narrow to exact 5 groups [3, 6, 10, 34, 36]'
  );
  assert.equal(kennenNarrow.exactGroup, null);
  assert.equal(kennenNarrow.validNextUnitIds.has('tft19_ahri'), false);
  assert.equal(kennenNarrow.validNextUnitIds.has('tft19_xayah'), false);
  assert.equal(kennenNarrow.validNextUnitIds.has('tft19_bard'), true);

  const kennenBardNarrow = narrowCollabPresetGroups(
    ['TFT19_Kennen', 'TFT19_Bard'],
    champions
  );
  assert.equal(kennenBardNarrow.matchingGroups.length, 1);
  assert.ok(kennenBardNarrow.exactGroup);
  assert.equal(kennenBardNarrow.exactGroup.group.id, 3);
  assert.equal(kennenBardNarrow.exactGroup.missingCount, 4);
  assert.equal(kennenBardNarrow.exactGroup.isExactFullMatch, false);

  const lilliaKarthusMatches = matchPresetGroups(
    [champById.get('TFT19_Lillia')!, champById.get('TFT19_Karthus')!],
    champions
  );
  assert.deepEqual(
    lilliaKarthusMatches.map((m) => m.group.id).sort((a, b) => a - b),
    [4, 37]
  );

  // Evaluate Group #3 -> S Tier & Stage 2 plan
  const group3Pool = getCollabGroupById(3)!.units.map((id) => champById.get(id)!);
  const eval3 = evaluateCollabPool(group3Pool, sona, champions, traits, []);
  assert.equal(eval3.tier, 'S', `Group #3 should evaluate to Tier S (got ${eval3.tier}: ${eval3.score})`);
  assert.ok(eval3.score >= 85);
  assert.equal(eval3.stage2Tax.recommendedUnits.length, 3);
  assert.equal(eval3.stage2Tax.hasUnlockedTrio, true);
  assert.equal(eval3.stage2Tax.hasFrontlineTank, true);

  // Evaluate Group #38 -> Stage 2 trio must prioritize non-locked Kayn, Renekton, Braum over locked Renata Glasc
  const group38Pool = getCollabGroupById(38)!.units.map((id) => champById.get(id)!);
  const eval38 = evaluateCollabPool(group38Pool, sona, champions, traits, []);
  assert.deepEqual(
    eval38.stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Kayn', 'TFT19_Renekton', 'TFT19_Braum'],
    'Group #38 Stage 2 trio must skip locked Renata Glasc and pick Kayn, Renekton, Braum'
  );
  assert.equal(eval38.stage2Tax.hasUnlockedTrio, true);
  assert.equal(eval38.stage2Tax.hasFrontlineTank, true);
  assert.equal(eval38.stage2Tax.unlockablesInPool.length, 2);

  // Regression: Group #11 & #2 Stage 2 trio must keep <= 3g frontliners (Kayn / Camille) and never pull 4-5g tanks
  const group11Pool = getCollabGroupById(11)!.units.map((id) => champById.get(id)!);
  const eval11 = evaluateCollabPool(group11Pool, sona, champions, traits, []);
  assert.deepEqual(
    eval11.stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Kayn', 'TFT19_Yunara', 'TFT19_Senna'],
    'Group #11 Stage 2 trio must keep Kayn, Yunara, Senna and NOT pull 5g Nunu & Willump'
  );
  assert.ok(
    eval11.stage2Tax.recommendedUnits.every((u) => u.cost <= 3),
    'Group #11 Stage 2 trio units must all have cost <= 3'
  );
  assert.equal(eval11.stage2Tax.hasFrontlineTank, true);
  assert.equal(eval11.stage2Tax.hasUnlockedTrio, true);

  // Regression: Group #2 only has 2 unlocked <=3g units (Gnar 1g, Camille 2g) + two 4g units (Shyvana 4g, Yuumi 4g) + locked Nasus 2g,
  // so its cheapest 3 unlocked trio is Gnar, Camille, Shyvana (tank ties 4g Yuumi cleanly).
  const group2Pool = getCollabGroupById(2)!.units.map((id) => champById.get(id)!);
  const eval2 = evaluateCollabPool(group2Pool, sona, champions, traits, []);
  assert.deepEqual(
    eval2.stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Gnar', 'TFT19_Camille', 'TFT19_Shyvana'],
    'Group #2 Stage 2 trio must pick the 3 unlocked units Gnar, Camille, Shyvana'
  );
  assert.equal(eval2.stage2Tax.hasFrontlineTank, true);
  assert.equal(eval2.stage2Tax.hasUnlockedTrio, true);

  // Regression: when a <=3g unlocked unit IS available alongside a <=3g melee frontliner (Camille),
  // buildStage2TaxPlan must NOT evict the 3g unit for a 4g tank (Shyvana).
  const camilleWith3gPool = [
    champById.get('TFT19_Gnar')!,
    champById.get('TFT19_Camille')!,
    champById.get('TFT19_Senna')!,
    champById.get('TFT19_Shyvana')!,
    champById.get('TFT19_Nasus')!,
  ];
  const evalCamille3g = evaluateCollabPool(camilleWith3gPool, sona, champions, traits, []);
  assert.deepEqual(
    evalCamille3g.stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Gnar', 'TFT19_Camille', 'TFT19_Senna'],
    'Stage 2 trio must keep Gnar, Camille, Senna (all <=3g) and NOT swap Senna for 4g Shyvana'
  );
  assert.ok(evalCamille3g.stage2Tax.recommendedUnits.every((u) => u.cost <= 3));

  // Verify Stage 2 tax invariants across all 40 groups
  const group30Pool = getCollabGroupById(30)!.units.map((id) => champById.get(id)!);
  assert.deepEqual(
    evaluateCollabPool(group30Pool, sona, champions, traits, []).stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Elise', 'TFT19_Zoe', 'TFT19_Braum']
  );
  const group13Pool = getCollabGroupById(13)!.units.map((id) => champById.get(id)!);
  assert.deepEqual(
    evaluateCollabPool(group13Pool, sona, champions, traits, []).stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Varus', 'TFT19_Zoe', 'TFT19_Nasus']
  );
  const group39Pool = getCollabGroupById(39)!.units.map((id) => champById.get(id)!);
  assert.deepEqual(
    evaluateCollabPool(group39Pool, sona, champions, traits, []).stage2Tax.recommendedUnits.map((u) => u.championId),
    ['TFT19_Zoe', 'TFT19_Illaoi', 'TFT19_Camille']
  );
  const group31Eval = evaluateCollabPool(
    getCollabGroupById(31)!.units.map((id) => champById.get(id)!),
    sona,
    champions,
    traits,
    []
  );
  assert.equal(group31Eval.tier, 'S', `Group #31 should evaluate to Tier S (got ${group31Eval.tier}: ${group31Eval.score})`);
  for (const grp of COLLAB_GROUPS) {
    const grpPool = grp.units.map((id) => champById.get(id)!);
    const grpEval = evaluateCollabPool(grpPool, sona, champions, traits, []);
    assert.equal(grpEval.stage2Tax.recommendedUnits.length, 3, `Group #${grp.id} must recommend 3 Stage 2 units`);
    if (grp.id !== 2) {
      assert.ok(
        grpEval.stage2Tax.recommendedUnits.every((u) => u.cost <= 3),
        `Group #${grp.id} Stage 2 trio must consist only of <= 3g units`
      );
    }
  }

  // ── 3. R4 Dynamic meta_comps Matcher & Sona Lv10 Heuristic ────────────────
  const baselineComps = SET19_BASELINE_COMPS.map((c) =>
    enrichSet19CompSpecialItems(c, champions)
  );
  const baselinePartition = matchCollabToMetaComps(group3Pool, baselineComps, {
    championsLookup: champions,
    traitsLookup: traits,
    prioritizeSonaUnlock: true,
  });

  const collapsedSigs = new Set(
    baselinePartition.collapsedLowSona.map((m) => m.comp.comp_signature)
  );
  assert.ok(
    baselinePartition.collapsedLowSona.length > 0,
    'Baseline Reroll comps must collapse into collapsedLowSona via fallback heuristic'
  );
  for (const m of baselinePartition.collapsedLowSona) {
    assert.equal(m.isLowSonaViability, true);
    assert.ok(
      m.lowSonaReasonVi && m.lowSonaReasonVi.length > 10,
      'Low Sona comp must provide a Vietnamese reason'
    );
  }
  assert.ok(
    !collapsedSigs.has('tft19-gu-feng-level-11-sona-7g'),
    'Lv 11 Sona comp must remain in recommended'
  );

  // Test explicit flags + Bard Jazz reroll_3g exception + fallback variants + EightBit alias
  const syntheticComps: MetaComp[] = [
    makeSyntheticComp({
      comp_signature: 'syn-exodia-sona-tf',
      custom_name: 'Exodia TF Bard Sona',
      avg_placement: 3.4,
      tier_override: 'S',
      core_units: [
        { champion_id: 'TFT19_TwistedFate', name: 'Twisted Fate', cost: 5, star_level: 2, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
        { champion_id: 'TFT19_Bard', name: 'Bard', cost: 3, star_level: 2, is_carry: false, is_main_tank: false, bis_items: [], icon_url: '' },
        { champion_id: 'TFT19_Sona', name: 'Sona', cost: 7, star_level: 2, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
      ],
      core_traits: [
        { trait_id: 'TFT19_Jazz', name: 'Jazz', count: 3, style: 'gold' },
        { trait_id: 'TFT19_Heartsteel', name: 'Heartsteel', count: 3, style: 'silver' },
      ],
      guide_notes: {
        playstyle: 'Fast 9 / Lên 11',
        category: 'exodia_9_10',
        sona_unlock_viable: true,
        sona_collab_tier: 'S',
        vietnamese_tips: [],
      },
    }),
    makeSyntheticComp({
      comp_signature: 'syn-fast8-eightbit-mf',
      custom_name: '8-Bit Heartsteel Fast 8',
      avg_placement: 4.1,
      core_units: [
        { champion_id: 'TFT19_MissFortune', name: 'Miss Fortune', cost: 4, star_level: 2, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
      ],
      core_traits: [
        { trait_id: 'TFT19_EightBit', name: '8-Bit', count: 4, style: 'gold' },
        { trait_id: 'TFT19_KDA', name: 'K/DA', count: 3, style: 'silver' },
      ],
      guide_notes: {
        playstyle: 'Fast 8',
        category: 'fast_8',
        sona_unlock_viable: true,
        vietnamese_tips: [],
      },
    }),
    makeSyntheticComp({
      comp_signature: 'syn-bard-jazz-exception',
      custom_name: 'Bard Galio Jazz Reroll',
      avg_placement: 4.2,
      core_units: [
        { champion_id: 'TFT19_Bard', name: 'Bard', cost: 3, star_level: 3, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
        { champion_id: 'TFT19_Kennen', name: 'Kennen', cost: 1, star_level: 2, is_carry: false, is_main_tank: true, bis_items: [], icon_url: '' },
      ],
      core_traits: [{ trait_id: 'TFT19_Jazz', name: 'Jazz', count: 3, style: 'gold' }],
      guide_notes: {
        playstyle: 'Slow Roll 7 -> Fast 9',
        category: 'reroll_3g',
        sona_unlock_viable: true,
        sona_collab_tier: 'C',
        vietnamese_tips: [],
      },
    }),
    makeSyntheticComp({
      comp_signature: 'syn-explicit-low-sona',
      custom_name: 'Explicit D Tier Reroll',
      core_units: [
        { champion_id: 'TFT19_Kennen', name: 'Kennen', cost: 1, star_level: 3, is_carry: false, is_main_tank: true, bis_items: [], icon_url: '' },
      ],
      core_traits: [{ trait_id: 'TFT19_IonicSpark', name: 'Ionic Spark', count: 3, style: 'bronze' }],
      guide_notes: {
        playstyle: 'Slow Roll Lvl 5',
        category: 'reroll_1g',
        sona_unlock_viable: false,
        sona_collab_tier: 'D',
        sona_collab_note: 'Bài reroll 1 vàng kẹt Lv 5, không đủ vàng lên 10.',
        vietnamese_tips: [],
      },
    }),
    makeSyntheticComp({
      comp_signature: 'syn-fallback-hero-augment',
      custom_name: 'Kennen Hero Augment',
      core_units: [
        { champion_id: 'TFT19_Kennen', name: 'Kennen', cost: 1, star_level: 3, is_carry: true, is_main_tank: true, bis_items: [], icon_url: '' },
      ],
      core_traits: [{ trait_id: 'TFT19_IonicSpark', name: 'Ionic Spark', count: 3, style: 'bronze' }],
      guide_notes: {
        playstyle: 'Hero Augment',
        category: 'hero_augment',
        vietnamese_tips: [],
      },
    }),
    makeSyntheticComp({
      comp_signature: 'syn-fallback-two-3star-low',
      custom_name: 'Double 1-2g 3-Star Line',
      core_units: [
        { champion_id: 'TFT19_Kennen', name: 'Kennen', cost: 1, star_level: 3, is_carry: false, is_main_tank: true, bis_items: [], icon_url: '' },
        { champion_id: 'TFT19_Sett', name: 'Sett', cost: 1, star_level: 3, is_carry: false, is_main_tank: true, bis_items: [], icon_url: '' },
      ],
      core_traits: [{ trait_id: 'TFT19_Frontman', name: 'Chủ Xướng', count: 2, style: 'bronze' }],
      guide_notes: {
        playstyle: 'Standard 4 Tiền', // Intentionally non-reroll label to verify 2x 3-star low-cost fallback!
        vietnamese_tips: [],
      },
    }),
  ];

  // Test Group #3 against syntheticComps with prioritizeSonaUnlock = true
  const synOn = matchCollabToMetaComps(group3Pool, syntheticComps, {
    championsLookup: champions,
    traitsLookup: traits,
    prioritizeSonaUnlock: true,
  });

  assert.equal(synOn.recommended[0].comp.comp_signature, 'syn-exodia-sona-tf');
  assert.equal(synOn.recommended[0].tier, 'S');
  assert.equal(synOn.recommended[0].playMode, 'direct_collab_frame');
  assert.equal(synOn.recommended[0].playModeLabel.vi, 'Khung Collab trực tiếp');
  assert.equal(synOn.recommended[0].producerBandHint, 'Heartsteel');

  assert.ok(
    synOn.recommended.some((m) => m.comp.comp_signature === 'syn-bard-jazz-exception'),
    'Explicit sona_unlock_viable: true on reroll_3g must stay in recommended'
  );

  const collapsedIds = synOn.collapsedLowSona.map((m) => m.comp.comp_signature);
  assert.ok(collapsedIds.includes('syn-explicit-low-sona'));
  assert.ok(collapsedIds.includes('syn-fallback-hero-augment'));
  assert.ok(collapsedIds.includes('syn-fallback-two-3star-low'));

  // Toggle OFF -> collapsedLowSona must be empty and all comps appear in recommended
  const synOff = matchCollabToMetaComps(group3Pool, syntheticComps, {
    championsLookup: champions,
    traitsLookup: traits,
    prioritizeSonaUnlock: false,
  });
  assert.equal(synOff.collapsedLowSona.length, 0);
  assert.ok(synOff.recommended.some((m) => m.comp.comp_signature === 'syn-explicit-low-sona'));

  // Test Group #31 (contains MissFortune 8-Bit) matching TFT19_EightBit alias & 1-unit Sona Tax mode
  const group31Pool = getCollabGroupById(31)!.units.map((id) => champById.get(id)!);
  const syn31 = matchCollabToMetaComps(group31Pool, syntheticComps, {
    championsLookup: champions,
    traitsLookup: traits,
    prioritizeSonaUnlock: true,
  });
  const eightBitMatch = syn31.recommended.find(
    (m) => m.comp.comp_signature === 'syn-fast8-eightbit-mf'
  );
  assert.ok(eightBitMatch, 'Group #31 (Miss Fortune) must match TFT19_EightBit comp');
  assert.ok(
    eightBitMatch.priorityTraitHits.includes('8bit'),
    'TFT19_EightBit must canonicalize to 8bit priority trait hit'
  );
  assert.equal(eightBitMatch.playMode, 'sona_tax_fast_10');
  assert.equal(
    eightBitMatch.playModeLabel.vi,
    'Nộp thuế 3 Collab → Xoay bài Fast 10'
  );
  assert.equal(eightBitMatch.producerBandHint, 'K/DA');

  // Test suggestCollabComps backward compatibility & no Reroll leakage
  const solverResults = suggestCollabComps(
    group3Pool,
    sona,
    champions,
    traits,
    syntheticComps,
    eval3
  );
  assert.ok(solverResults.length >= 2);
  for (const s of solverResults) {
    assert.ok(s.builderUrl.startsWith('/builder?board='));
    if (s.sourceType === 'matched_meta') {
      assert.notEqual(s.isLowSonaViability, true, 'Solver matched_meta must exclude low-Sona reroll comps');
    }
  }

  // Regression: raw TFT19_EightBit / TFT19_GuFeng on synthetic StaticEntity.traits must still match via resolveTraitEntity
  const rawTraitPoolUnit: StaticEntity = {
    ...champById.get('TFT19_Vayne')!,
    id: 'TFT19_SyntheticRawTraitA',
    name: 'Synthetic Raw A',
    traits: ['TFT19_EightBit'],
    mechanics: {
      type: 'standard',
      name_en: 'Synthetic Raw A',
      traits_en: ['TFT19_EightBit'],
    },
  };
  const rawTraitMatches = matchCollabToMetaComps(
    [rawTraitPoolUnit],
    [
      makeSyntheticComp({
        comp_signature: 'syn-raw-eightbit-trait-test',
        custom_name: '8-Bit Trait Test',
        core_units: [
          { champion_id: 'TFT19_Kaisa', name: "Kai'Sa", cost: 4, star_level: 2, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
        ],
        core_traits: [
          { trait_id: 'TFT19_8Bit', name: '8-Bit', count: 4, style: 'gold' },
          { trait_id: 'TFT19_Jazz', name: 'Jazz', count: 2, style: 'bronze' },
        ],
        guide_notes: { playstyle: 'Fast 8', category: 'fast_8', sona_unlock_viable: true, vietnamese_tips: [] },
      }),
    ],
    {
      championsLookup: champions,
      traitsLookup: traits,
      prioritizeSonaUnlock: true,
    }
  );
  const rawTraitUnitWith2Traits: StaticEntity = {
    ...champById.get('TFT19_Vayne')!,
    id: 'TFT19_SyntheticRawTraitB',
    name: 'Synthetic Raw B',
    traits: ['TFT19_EightBit', 'TFT19_GuFeng'],
    mechanics: {
      type: 'standard',
      name_en: 'Synthetic Raw B',
      traits_en: ['TFT19_EightBit', 'TFT19_GuFeng'],
    },
  };
  const rawTraitMatches2 = matchCollabToMetaComps(
    [rawTraitUnitWith2Traits],
    [
      makeSyntheticComp({
        comp_signature: 'syn-raw-eightbit-gufeng',
        custom_name: '8-Bit + Cổ Phong Test',
        core_units: [
          { champion_id: 'TFT19_Ahri', name: 'Ahri', cost: 4, star_level: 2, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
        ],
        core_traits: [
          { trait_id: 'TFT19_8Bit', name: '8-Bit', count: 4, style: 'gold' },
          { trait_id: 'TFT19_GuFeng', name: 'Cổ Phong', count: 3, style: 'silver' },
        ],
        guide_notes: { playstyle: 'Fast 8', category: 'fast_8', sona_unlock_viable: true, vietnamese_tips: [] },
      }),
    ],
    {
      championsLookup: champions,
      traitsLookup: traits,
      prioritizeSonaUnlock: true,
    }
  );
  assert.equal(rawTraitMatches2.recommended.length, 1, 'Raw TFT19_EightBit & TFT19_GuFeng on StaticEntity.traits must match');
  assert.ok(rawTraitMatches2.recommended[0].priorityTraitHits.includes('8bit'));
  assert.ok(rawTraitMatches2.recommended[0].priorityTraitHits.includes('gufeng'));
  assert.equal(rawTraitMatches.recommended.length, 0, 'Single raw trait overlap without unit overlap stays filtered by >=2 trait threshold');

  // Regression: Sona Shojin stripping in buildMatchedMetaSuggestions (via suggestCollabComps)
  const shojinComp = makeSyntheticComp({
    comp_signature: 'syn-sona-shojin-check',
    custom_name: 'Exodia Sona Shojin Check',
    avg_placement: 3.3,
    tier_override: 'S',
    core_units: [
      { champion_id: 'TFT19_TwistedFate', name: 'Twisted Fate', cost: 5, star_level: 2, is_carry: true, is_main_tank: false, bis_items: [], icon_url: '' },
      { champion_id: 'TFT19_Bard', name: 'Bard', cost: 3, star_level: 2, is_carry: false, is_main_tank: false, bis_items: [], icon_url: '' },
      { champion_id: 'TFT19_Kennen', name: 'Kennen', cost: 1, star_level: 2, is_carry: false, is_main_tank: true, bis_items: [], icon_url: '' },
      {
        champion_id: 'TFT19_Sona',
        name: 'Sona',
        cost: 7,
        star_level: 2,
        is_carry: true,
        is_main_tank: false,
        bis_items: ['TFT_Item_SpearOfShojin', 'TFT_Item_GuinsoosRageblade', 'TFT_Item_JeweledGauntlet'],
        icon_url: '',
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_Jazz', name: 'Jazz', count: 3, style: 'gold' },
    ],
    guide_notes: {
      playstyle: 'Fast 10',
      category: 'exodia_9_10',
      sona_unlock_viable: true,
      sona_collab_tier: 'S',
      vietnamese_tips: [],
    },
  });
  const shojinSolverResults = suggestCollabComps(
    group3Pool,
    sona,
    champions,
    traits,
    [shojinComp],
    eval3
  );
  const matchedMetaSonaBoard = shojinSolverResults.find(
    (s) => s.id === 'meta-flex-syn-sona-shojin-check'
  );
  assert.ok(matchedMetaSonaBoard, 'Expected matched_meta suggestion for syn-sona-shojin-check');
  const sonaBoardUnit = matchedMetaSonaBoard.units.find((u) => u.isSona);
  assert.ok(sonaBoardUnit, 'Expected Sona unit in matched_meta board');
  assert.equal(
    sonaBoardUnit.bisItems.some((item) => item.toLowerCase().includes('spearofshojin')),
    false,
    'Sona in matched_meta must NEVER carry Spear of Shojin'
  );
  assert.deepEqual(sonaBoardUnit.bisItems, [
    'TFT_Item_GuinsoosRageblade',
    'TFT_Item_JeweledGauntlet',
  ]);

  console.log('ALL M2 COLLAB R2-R4 TESTS PASSED (40 groups, 55 units, Smart Narrowing, Stage 2 Tax, Meta Matcher & Solver)');
}

runAllTests();
