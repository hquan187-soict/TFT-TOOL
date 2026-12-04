/**
 * Pure unit tests for src/lib/comps/comp-display.ts
 */
import assert from 'node:assert/strict';
import type { MetaComp } from '../src/types/tft';
import { createEntityResolverIndex } from '../src/lib/adapters/entity-resolver';
import {
  localizePlaystyle,
  resolveAiMetaCompTitles,
  resolveCompDisplayTitle,
} from '../src/lib/comps/comp-display';

const index = createEntityResolverIndex(undefined, 'TFT19');

function makeComp(overrides: Partial<MetaComp> = {}): MetaComp {
  return {
    comp_signature: 'sig-test',
    set_id: 'TFT19',
    patch: '19.1',
    core_units: [],
    core_traits: [],
    games_count: 100,
    avg_placement: 4.0,
    top4_rate: 55,
    win_rate: 15,
    regions_seen: ['vn2'],
    board_positioning: [],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [],
    },
    ...overrides,
  };
}

// 1. AI-owned name is ignored (even when custom_name is set) and resolved cleanly without 19 / Unique Trait
{
  const aiVirtuosos = makeComp({
    custom_name: 'Virtuosos19 Vladimir19',
    core_units: [
      { champion_id: 'DA_Vladimir19', name: 'Vladimir19', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: ['TFT_Item_BlueBuff'] },
      { champion_id: 'DA_Jhin19', name: 'Jhin19', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: ['TFT_Item_InfinityEdge'] },
    ],
    core_traits: [
      { trait_id: 'DA_Virtuosos19', name: 'Virtuosos19', count: 4, style: 'silver' },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [],
      custom_name_en: 'Virtuosos19 Vladimir19',
      live: {
        source: 'ai_live',
        owned: {
          custom_name: 'hash1',
          'guide_notes.custom_name_en': 'hash2',
        },
      },
    },
  });

  const vi = resolveCompDisplayTitle(aiVirtuosos, index, 'vi');
  const en = resolveCompDisplayTitle(aiVirtuosos, index, 'en');
  assert.equal(vi, 'Cổ Điển Vladimir & Jhin');
  assert.equal(en, 'Classical Vladimir & Jhin');
  assert.equal(/[A-Za-z]19\b/.test(vi), false);
  assert.equal(/[A-Za-z]19\b/.test(en), false);
}

// 2. Unique traits are skipped in favor of real team traits; "Unique Trait" never leaks
{
  const aiSona = makeComp({
    custom_name: 'Sona19 Unique Trait Sona19',
    core_units: [
      { champion_id: 'DA_Sona19', name: 'Sona19', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: ['TFT_Item_GuinsoosRageblade'] },
      { champion_id: 'DA_Zeri19', name: 'Zeri19', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: ['TFT_Item_InfinityEdge'] },
    ],
    core_traits: [
      { trait_id: 'DA_Sona19_UniqueTrait', name: 'Sona19 Unique Trait', count: 1, style: 'gold' },
      { trait_id: 'DA_KDA19', name: 'KDA19', count: 4, style: 'bronze' },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [],
      custom_name_en: 'Sona19 Unique Trait Sona19',
      live: {
        source: 'ai_live',
        owned: {
          custom_name: 'hash1',
          'guide_notes.custom_name_en': 'hash2',
        },
      },
    },
  });

  const vi = resolveCompDisplayTitle(aiSona, index, 'vi');
  const en = resolveCompDisplayTitle(aiSona, index, 'en');
  assert.equal(vi, 'K/DA Sona & Zeri');
  assert.equal(en, 'K/DA Sona & Zeri');
  assert.equal(/unique\s*trait/i.test(vi), false);
  assert.equal(/unique\s*trait/i.test(en), false);
  assert.equal(/[A-Za-z]19\b/.test(vi), false);

  // AiMetaComp adapter produces the exact same VI and EN titles
  const aiMetaTitles = resolveAiMetaCompTitles(
    [
      { traitId: 'DA_Sona19_UniqueTrait', nameVi: 'Sona Unique Trait', nameEn: 'Sona Unique Trait', isUnique: false, numUnits: 1, style: 3 },
      { traitId: 'DA_KDA19', nameVi: 'K/DA', nameEn: 'K/DA', isUnique: false, numUnits: 4, style: 1 },
    ],
    [
      { characterId: 'DA_Sona19', nameVi: 'Sona', cost: 4, starLevel: 2, role: 'carry', bisItems: [{ itemId: 'TFT_Item_GuinsoosRageblade' }] },
      { characterId: 'DA_Zeri19', nameVi: 'Zeri', cost: 4, starLevel: 2, role: 'carry', bisItems: [{ itemId: 'TFT_Item_InfinityEdge' }] },
    ],
    index
  );
  assert.equal(aiMetaTitles.vi, vi);
  assert.equal(aiMetaTitles.en, en);
}

// 3. Garbage title without live.owned is still rejected
{
  const unownedGarbage = makeComp({
    custom_name: 'EDM19 Zeri19 & Dr Mundo19',
    core_units: [
      { champion_id: 'DA_Zeri19', name: 'Zeri19', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: ['TFT_Item_GuinsoosRageblade'] },
      { champion_id: 'DA_DrMundo19', name: 'DrMundo19', cost: 4, icon_url: '', star_level: 2, is_carry: false, bis_items: ['TFT_Item_WarmogsArmor'] },
    ],
    core_traits: [
      { trait_id: 'DA_EDM19', name: 'EDM19', count: 4, style: 'silver' },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [],
      custom_name_en: 'EDM19 Zeri19 & Dr Mundo19',
    },
  });
  const vi = resolveCompDisplayTitle(unownedGarbage, index, 'vi');
  const en = resolveCompDisplayTitle(unownedGarbage, index, 'en');
  assert.equal(/[A-Za-z]19\b/.test(vi), false, `Expected no 19 suffix in VI: ${vi}`);
  assert.equal(/[A-Za-z]19\b/.test(en), false, `Expected no 19 suffix in EN: ${en}`);
  assert.ok(vi.includes('Zeri'), vi);
}

// 4. Admin-edited name wins over generated title in both VI and EN
{
  const adminCurated = makeComp({
    custom_name: 'Giáo Án Vladimir Cổ Điển',
    core_units: [
      { champion_id: 'DA_Vladimir19', name: 'Vladimir19', cost: 4, icon_url: '', star_level: 2, is_carry: true, bis_items: [] },
    ],
    core_traits: [
      { trait_id: 'DA_Virtuosos19', name: 'Virtuosos19', count: 4, style: 'silver' },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [],
      custom_name_en: 'Classical Vlad Admin',
      live: {
        source: 'ai_live',
        owned: {},
      },
    },
  });
  assert.equal(resolveCompDisplayTitle(adminCurated, index, 'vi'), 'Giáo Án Vladimir Cổ Điển');
  assert.equal(resolveCompDisplayTitle(adminCurated, index, 'en'), 'Classical Vlad Admin');
}

// 5. Collab Group N sanitization
{
  const collabComp = makeComp({
    custom_name: 'Collab Group 1 Sona',
    guide_notes: {
      playstyle: 'Fast 9',
      vietnamese_tips: [],
      custom_name_en: 'Collab Group 2 Sona',
    },
  });
  assert.equal(resolveCompDisplayTitle(collabComp, index, 'vi'), 'Hợp Tác Sona');
  assert.equal(resolveCompDisplayTitle(collabComp, index, 'en'), 'Collab Sona');
}

// 6. Playstyle localization covers guide strings and AI keys consistently
{
  assert.equal(localizePlaystyle('Slow Roll Lvl 5', 'vi'), 'Reroll 1V');
  assert.equal(localizePlaystyle('slow_roll_1g', 'vi'), 'Reroll 1V');
  assert.equal(localizePlaystyle('Slow Roll Lvl 6', 'vi'), 'Reroll 2V');
  assert.equal(localizePlaystyle('slow_roll_2g', 'en'), 'Reroll 2g');
  assert.equal(localizePlaystyle('Slow Roll Lvl 7', 'vi'), 'Reroll 3V');
  assert.equal(localizePlaystyle('slow_roll_3g', 'en'), 'Reroll 3g');
  assert.equal(localizePlaystyle('fast_8', 'vi'), 'Fast 8');
  assert.equal(localizePlaystyle('fast_9', 'en'), 'Fast 9');
  assert.equal(localizePlaystyle('Lõi Anh Hùng', 'en'), 'Hero Augment');
}

console.log('✓ test-comp-display: all assertions passed');
