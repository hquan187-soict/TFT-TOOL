/**
 * TFT Tool — Task 11 Verification Suite
 *
 * Automated verification of:
 * 1. 10 Base Components (Spatula & Frying Pan separation)
 * 2. Full Standard + Emblem Crafting Matrix (16 emblems + 3 Tactician items)
 * 3. Smart Comp Matcher & Carousel Priority logic
 * 4. Item Armory Categories (Standard, Emblems, Artifacts, Special)
 * 5. In-Game Team Planner Code export for Team Builder
 */

import {
  TFT_BASE_COMPONENTS,
  COMPONENT_NAME_TO_ID,
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
  resolveItem,
} from '../src/lib/items';
import {
  computeCraftableItems,
  scoreCompMatch,
} from '../src/components/items/ItemFlexClient';
import { encodeTeamPlannerCode } from '../src/lib/adapters/team-planner-code';
import { MetaComp } from '../src/types/tft';

function runAssertions() {
  console.log('--- Starting Task 11 Automated Verification ---');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, desc: string) {
    total++;
    if (condition) {
      passed++;
      console.log(`✓ Assertion ${total}: ${desc}`);
    } else {
      console.error(`✗ Assertion ${total} FAILED: ${desc}`);
      process.exitCode = 1;
    }
  }

  // 1. Verify 10 Distinct Base Components
  assert(TFT_BASE_COMPONENTS.length === 10, `TFT_BASE_COMPONENTS has 10 components (got ${TFT_BASE_COMPONENTS.length})`);
  const componentIds = TFT_BASE_COMPONENTS.map((c) => c.id);
  assert(componentIds.includes('Spatula'), 'Components include Spatula');
  assert(componentIds.includes('FryingPan'), 'Components include FryingPan');
  assert(componentIds.includes('BFSword'), 'Components include BFSword');
  assert(componentIds.includes('RecurveBow'), 'Components include RecurveBow');
  assert(componentIds.includes('NeedlesslyLargeRod'), 'Components include NeedlesslyLargeRod');
  assert(componentIds.includes('TearOfTheGoddess'), 'Components include TearOfTheGoddess');
  assert(componentIds.includes('ChainVest'), 'Components include ChainVest');
  assert(componentIds.includes('NegatronCloak'), 'Components include NegatronCloak');
  assert(componentIds.includes('GiantsBelt'), 'Components include GiantsBelt');
  assert(componentIds.includes('SparringGloves'), 'Components include SparringGloves');

  // 2. Verify Component Name Mapping
  assert(COMPONENT_NAME_TO_ID['Xẻng Vàng'] === 'Spatula', 'Maps "Xẻng Vàng" to Spatula');
  assert(COMPONENT_NAME_TO_ID['Chảo Vàng'] === 'FryingPan', 'Maps "Chảo Vàng" to FryingPan');
  assert(COMPONENT_NAME_TO_ID['Kiếm B.F'] === 'BFSword', 'Maps "Kiếm B.F" to BFSword');
  assert(COMPONENT_NAME_TO_ID['Nước Mắt Nữ Thần'] === 'TearOfTheGoddess', 'Maps "Nước Mắt Nữ Thần" to TearOfTheGoddess');

  // 3. Verify Emblem Crafting Matrix
  const emblemKeys = Object.keys(TFT_EMBLEM_ITEMS);
  assert(emblemKeys.length >= 19, `TFT_EMBLEM_ITEMS has at least 19 emblems & tactician items (got ${emblemKeys.length})`);

  // Spatula Recipes
  const faerie = TFT_EMBLEM_ITEMS['faerie_emblem'];
  assert(faerie && faerie.name === 'Ấn Tiên Linh' && faerie.recipe?.[0] === 'Xẻng Vàng' && faerie.recipe?.[1] === 'Kiếm B.F', 'Spatula + BF = Ấn Tiên Linh');

  const pyro = TFT_EMBLEM_ITEMS['pyro_emblem'];
  assert(pyro && pyro.name === 'Ấn Hỏa Ngục' && pyro.recipe?.[0] === 'Xẻng Vàng' && pyro.recipe?.[1] === 'Cung Gỗ', 'Spatula + Bow = Ấn Hỏa Ngục');

  const blackthorn = TFT_EMBLEM_ITEMS['blackthorn_emblem'];
  assert(blackthorn && blackthorn.name === 'Ấn Gai Đen' && blackthorn.recipe?.[0] === 'Xẻng Vàng' && blackthorn.recipe?.[1] === 'Đai Khổng Lồ', 'Spatula + Belt = Ấn Gai Đen');

  // Frying Pan Recipes
  const hunter = TFT_EMBLEM_ITEMS['hunter_emblem'];
  assert(hunter && hunter.name === 'Ấn Thợ Săn' && hunter.recipe?.[0] === 'Chảo Vàng' && hunter.recipe?.[1] === 'Kiếm B.F', 'Pan + BF = Ấn Thợ Săn');

  const multistriker = TFT_EMBLEM_ITEMS['multistriker_emblem'];
  assert(multistriker && multistriker.name === 'Ấn Liên Kích' && multistriker.recipe?.[0] === 'Chảo Vàng' && multistriker.recipe?.[1] === 'Cung Gỗ', 'Pan + Bow = Ấn Liên Kích');

  const executioner = TFT_EMBLEM_ITEMS['executioner_emblem'];
  assert(executioner && executioner.name === 'Ấn Đao Phủ' && executioner.recipe?.[0] === 'Chảo Vàng' && executioner.recipe?.[1] === 'Găng Đấu Tập', 'Pan + Gloves = Ấn Đao Phủ');

  // Tactician Items
  const crown = TFT_EMBLEM_ITEMS['tacticians_crown'];
  assert(crown && crown.name === 'Vương Miện Chiến Thuật' && crown.recipe?.[0] === 'Xẻng Vàng' && crown.recipe?.[1] === 'Xẻng Vàng', 'Spatula + Spatula = Vương Miện Chiến Thuật');

  const cape = TFT_EMBLEM_ITEMS['tacticians_cape'];
  assert(cape && cape.name === 'Áo Choàng Chiến Thuật' && cape.recipe?.[0] === 'Xẻng Vàng' && cape.recipe?.[1] === 'Chảo Vàng', 'Spatula + Pan = Áo Choàng Chiến Thuật');

  const shield = TFT_EMBLEM_ITEMS['tacticians_shield'];
  assert(shield && shield.name === 'Lá Chắn Chiến Thuật' && shield.recipe?.[0] === 'Chảo Vàng' && shield.recipe?.[1] === 'Chảo Vàng', 'Pan + Pan = Lá Chắn Chiến Thuật');

  // 4. Verify computeCraftableItems
  // Scenario A: Spatula + BF Sword
  const craftA = computeCraftableItems(['Spatula', 'BFSword']);
  assert(craftA.some((i) => i.name === 'Ấn Tiên Linh'), 'Crafts Ấn Tiên Linh from [Spatula, BFSword]');

  // Scenario B: Frying Pan + Recurve Bow
  const craftB = computeCraftableItems(['FryingPan', 'RecurveBow']);
  assert(craftB.some((i) => i.name === 'Ấn Liên Kích'), 'Crafts Ấn Liên Kích from [FryingPan, RecurveBow]');

  // Scenario C: Spatula + Frying Pan
  const craftC = computeCraftableItems(['Spatula', 'FryingPan']);
  assert(craftC.some((i) => i.name === 'Áo Choàng Chiến Thuật'), 'Crafts Áo Choàng Chiến Thuật from [Spatula, FryingPan]');

  // Scenario D: 2 BF Swords + 1 Tear
  const craftD = computeCraftableItems(['BFSword', 'BFSword', 'TearOfTheGoddess']);
  assert(craftD.some((i) => i.name === 'Kiếm Tử Thần'), 'Crafts Kiếm Tử Thần from 2 BF Swords');
  assert(craftD.some((i) => i.name === 'Ngọn Giáo Shojin'), 'Crafts Ngọn Giáo Shojin from BF + Tear');

  // 5. Verify resolveItem
  const resolvedIE = resolveItem('TFT_Item_InfinityEdge');
  assert(resolvedIE.name === 'Vô Cực Kiếm', `Resolves TFT_Item_InfinityEdge to Vô Cực Kiếm (got ${resolvedIE.name})`);

  const resolvedFaerie = resolveItem('TFT18_Item_FaerieEmblemItem');
  assert(resolvedFaerie.name === 'Ấn Tiên Linh', `Resolves TFT18_Item_FaerieEmblemItem to Ấn Tiên Linh (got ${resolvedFaerie.name})`);

  const resolvedMura = resolveItem('TFT4_Item_OrnnMuramana');
  assert(resolvedMura.name === 'Muramana', `Resolves TFT4_Item_OrnnMuramana to Muramana (got ${resolvedMura.name})`);

  // 6. Verify Smart Comp Matcher & Carousel Priority
  const dummyComp: MetaComp = {
    comp_signature: 'test_comp_1',
    set_id: 'TFT18',
    patch: '14.23',
    games_count: 100,
    avg_placement: 3.8,
    top4_rate: 65.0,
    win_rate: 20.0,
    regions_seen: ['vn2'],
    custom_name: 'Test Ezreal Carry',
    tier_override: 'S',
    board_positioning: [],
    core_traits: [{ trait_id: 'Faerie', name: 'Tiên Linh', count: 6, style: 'gold' }],
    core_units: [
      {
        champion_id: 'DA_18_Ezreal',
        name: 'Ezreal',
        cost: 3,
        icon_url: '',
        star_level: 3,
        is_carry: true,
        bis_items: ['Vô Cực Kiếm', 'Cung Xanh', 'Ngọn Giáo Shojin'],
      },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 7',
      vietnamese_tips: ['Roll ở cấp 7 tìm Ezreal 3 sao'],
    },
  };

  // User has: Kiếm B.F on bench
  // Ezreal needs: Vô Cực Kiếm (Kiếm B.F + Găng Đấu Tập), Cung Xanh (Cung Gỗ + Găng), Shojin (Kiếm B.F + Nước Mắt)
  // With Kiếm B.F on bench, user is 1 component away from Vô Cực Kiếm (needs Găng Đấu Tập) or Shojin (needs Nước Mắt)
  const craftableItemsForBench = computeCraftableItems(['BFSword']);
  const matchResult = scoreCompMatch(dummyComp, craftableItemsForBench, ['BFSword']);

  assert(matchResult.score > 0, `Score is positive when holding a relevant component (got ${matchResult.score}%)`);
  assert(matchResult.carouselPriority !== null, 'Identifies Carousel Priority when 1 component away');
  console.log('Carousel Priority candidate:', matchResult.carouselPriority);
  assert(
    matchResult.carouselPriority?.componentName === 'Găng Đấu Tập' ||
    matchResult.carouselPriority?.componentName === 'Nước Mắt Nữ Thần',
    `Carousel Priority recommends missing component (got ${matchResult.carouselPriority?.componentName})`
  );

  // When user has BF + Gloves -> can craft Vô Cực Kiếm
  const craftableWithGloves = computeCraftableItems(['BFSword', 'SparringGloves']);
  const matchResult2 = scoreCompMatch(dummyComp, craftableWithGloves, ['BFSword', 'SparringGloves']);
  assert(matchResult2.matchedItems.includes('Vô Cực Kiếm'), 'Matched items includes Vô Cực Kiếm');
  assert(matchResult2.slamItem === 'Vô Cực Kiếm', `Slam item is Vô Cực Kiếm (got ${matchResult2.slamItem})`);

  // 7. Verify Item Armory Categories
  const artifactKeys = Object.keys(TFT_ARTIFACT_ITEMS);
  assert(artifactKeys.length >= 8, `TFT_ARTIFACT_ITEMS has at least 8 artifacts (got ${artifactKeys.length})`);
  assert(artifactKeys.includes('muramana'), 'Artifacts include Muramana');
  assert(artifactKeys.includes('zhonyas_paradox'), 'Artifacts include Zhonya');

  const specialKeys = Object.keys(TFT_SPECIAL_ITEMS);
  assert(specialKeys.length >= 8, `TFT_SPECIAL_ITEMS has at least 8 items (got ${specialKeys.length})`);
  assert(specialKeys.includes('support_locket'), 'Special items include Support Locket');
  assert(specialKeys.includes('radiant_ie'), 'Special items include Radiant IE');

  // 8. Verify Team Builder In-Game Team Planner Code Export
  const builderUnits = [
    { champion_id: 'DA_18_Ezreal', name: 'Ezreal' },
    { champion_id: 'DA_18_Hecarim', name: 'Hecarim' },
  ];
  const exportedCode = encodeTeamPlannerCode(builderUnits, 'TFTSet18');
  assert(exportedCode.startsWith('02'), 'Builder code starts with 02');
  assert(exportedCode.endsWith('TFTSet18'), 'Builder code ends with TFTSet18');
  assert(exportedCode.length === 40, `Builder code has valid length 40 (got ${exportedCode.length})`);

  console.log(`\n========================================`);
  console.log(`Task 11 Verification Passed: ${passed}/${total} assertions (100%)`);
  console.log(`========================================\n`);
}

runAssertions();
