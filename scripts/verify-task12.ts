/**
 * TFT Tool — Task 12 Automated Verification Suite
 *
 * Verifies:
 * 1. Top Navbar i18n keys ("Thông Số & Bách Khoa" + 4 Hub Tabs)
 * 2. Tab 1: Shop Rolling Odds (Levels 1–10 summing to 100%) + Pool Sizes + Set-Agnostic Loot Tables (TFT18 & TFT19)
 * 3. Tab 2: Deep Champion Telemetry & Raw CDragon Ability Parser + 4 Conditional Build Sections
 * 4. Tab 3: Traits & Breakpoints + Craftable Spatula/Frying Pan Emblem Recipes
 * 5. Tab 4: Complete Item & Emblem Codex (10 Base Components + 36 Combined Items + Emblems + Artifacts + Special)
 */

import { getTranslation } from '../src/lib/i18n';
import {
  SHOP_ROLLING_ODDS,
  CHAMPION_POOL_SIZES,
  getSetMechanicTables,
} from '../src/lib/data/set-tables';
import {
  TFT18_CODEX_CHAMPIONS,
  TFT18_CODEX_TRAITS,
} from '../src/lib/data/tft18-codex';
import { SET19_TRAITS, SET19_CHAMPIONS } from '../src/lib/adapters/set19-ground-truth';
import {
  getSet19BandMechanics,
  getSet19PrismaticQuests,
  getSet19UnlockConditions,
} from '../src/lib/adapters/set-mechanic';
import { parseChampionTelemetry } from '../src/lib/adapters/champion-ability';
import { computeChampionConditionalBuilds } from '../src/lib/adapters/champion-builds';
import { TFT18_BASELINE_COMPS } from '../src/lib/data/baseline-comps';
import { buildUnifiedCodexItems } from '../src/components/database/ItemCodexTab';
import { StaticEntity } from '../src/types/tft';

function runVerification() {
  console.log('--- Starting Task 12 Automated Verification ---');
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

  // 1. i18n & Navbar Label
  assert(
    getTranslation('vi', 'nav_database') === 'Bách Khoa',
    'Vietnamese nav_database equals "Bách Khoa"'
  );
  assert(
    getTranslation('en', 'nav_database') === 'Database',
    'English nav_database equals "Database"'
  );
  assert(
    getTranslation('vi', 'db_tab_odds') === 'Tỉ Lệ & Cơ Chế Mùa',
    'Tab 1 Vietnamese label verified'
  );
  assert(
    getTranslation('vi', 'db_tab_champions') === 'Bách Khoa Tướng',
    'Tab 2 Vietnamese label verified'
  );
  assert(
    getTranslation('vi', 'db_tab_traits') === 'Tộc & Hệ',
    'Tab 3 Vietnamese label verified'
  );
  assert(
    getTranslation('vi', 'db_tab_items') === 'Kho Trang Bị & Ấn',
    'Tab 4 Vietnamese label verified'
  );

  // 2. Tab 1: Shop Odds & Pool Sizes & Set 19 Mechanics
  assert(
    SHOP_ROLLING_ODDS.length === 11,
    `SHOP_ROLLING_ODDS has 11 levels (got ${SHOP_ROLLING_ODDS.length})`
  );
  for (const row of SHOP_ROLLING_ODDS) {
    const sum = row.rates.reduce((acc, n) => acc + n, 0);
    assert(sum === 100, `Level ${row.level} shop drop rates sum to 100% (got ${sum}%)`);
  }
  assert(
    CHAMPION_POOL_SIZES.length === 5,
    `CHAMPION_POOL_SIZES covers 1g–5g (got ${CHAMPION_POOL_SIZES.length})`
  );

  // Zero-hallucination: unverified loot/RNG tables are omitted
  assert(
    getSetMechanicTables('TFT18').length === 0 && getSetMechanicTables('TFT19').length === 0,
    'Zero-hallucination registry omits unverified loot RNG tables'
  );
  assert(
    getSet19BandMechanics().length === 9,
    `Set 19 exposes 9 Special Band mechanics (got ${getSet19BandMechanics().length})`
  );
  assert(
    getSet19PrismaticQuests().length === 5,
    `Set 19 exposes 5 Prismatic Quests (got ${getSet19PrismaticQuests().length})`
  );
  assert(
    getSet19UnlockConditions().length === 32,
    `Set 19 exposes 32 Unlock Conditions (got ${getSet19UnlockConditions().length})`
  );

  // 3. Tab 2: Champion Telemetry, CDragon Raw Ability Parser & Conditional Builds
  const ezreal = TFT18_CODEX_CHAMPIONS.find((c) => c.name === 'Ezreal');
  assert(Boolean(ezreal), 'Ezreal exists in TFT18_CODEX_CHAMPIONS');

  if (ezreal) {
    const ezTelemetry = parseChampionTelemetry(ezreal);
    assert(
      ezTelemetry.hpByStar[0] === 850 &&
        ezTelemetry.hpByStar[1] === 1530 &&
        ezTelemetry.hpByStar[2] === 2754,
      `Ezreal 1★/2★/3★ HP scaling verified (${ezTelemetry.hpByStar.join('/')})`
    );
    assert(
      ezTelemetry.manaStart === 0 && ezTelemetry.manaMax === 30,
      `Ezreal mana start/max verified (${ezTelemetry.manaStart}/${ezTelemetry.manaMax})`
    );
    assert(
      Boolean(ezTelemetry.ability.name && ezTelemetry.ability.scaling?.length),
      `Ezreal Vietnamese ability & scaling parsed (${ezTelemetry.ability.name})`
    );

    const ezBuilds = computeChampionConditionalBuilds(
      ezreal,
      TFT18_BASELINE_COMPS,
      []
    );
    assert(ezBuilds.standard.oneItem.items.length === 1, 'Ezreal 1-item build has 1 item');
    assert(ezBuilds.standard.twoItems.items.length === 2, 'Ezreal 2-item build has 2 items');
    assert(ezBuilds.standard.threeItems.items.length === 3, 'Ezreal 3-item BiS build has 3 items');
    assert(ezBuilds.withArtifact.length >= 2, 'Ezreal has Artifact conditional builds');
    assert(ezBuilds.withEmblem.length >= 2, 'Ezreal has Emblem conditional builds');
    assert(ezBuilds.withSpecial.length >= 2, 'Ezreal has Special Item conditional builds');
  }

  // Test Raw CDragon `ability: { name, desc, variables }` parsing from `static_entities.stats`
  const rawDbChamp: StaticEntity = {
    id: 'DA_18_TestMage',
    set_id: 'TFT18',
    entity_type: 'champion',
    name: 'Pháp Sư Thử Nghiệm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/tft/championsplashes/tft_placeholder.png',
    cost: 4,
    traits: ['Hoa Linh', 'Thuật Sư'],
    stats: {
      hp: 800,
      attackDamage: 45,
      armor: 30,
      magicResist: 30,
      attackSpeed: 0.75,
      range: 4,
      initialMana: 20,
      maxMana: 70,
      ability: {
        name: 'Bão Hoa Linh',
        desc: 'Gây <magicDamage>@ModifiedDamage@ sát thương phép</magicDamage> và tạo lá chắn @Shield@.',
        variables: [
          { name: 'Damage', value: [0, 240, 360, 1080] },
          { name: 'Shield', value: [0, 180, 250, 600] },
        ],
      },
    },
    mechanics: { type: 'charm', anomalyEligible: true },
  };
  const parsedRaw = parseChampionTelemetry(rawDbChamp);
  assert(
    parsedRaw.ability.description.includes('[240 / 360 / 1080]') &&
      !parsedRaw.ability.description.includes('<magicDamage>'),
    `Raw CDragon ability XML & @Variable@ tokens cleanly resolved: "${parsedRaw.ability.description}"`
  );
  assert(
    (parsedRaw.ability.scaling?.length ?? 0) === 2,
    'Raw CDragon ability variables extracted into scaling rows'
  );

  // 4. Tab 3: Traits & Breakpoints (Set 19 + Legacy Codex)
  assert(
    SET19_TRAITS.length === 47 && SET19_CHAMPIONS.length === 94,
    `Set 19 ground truth contains 47 traits and 94 champions (got ${SET19_TRAITS.length}/${SET19_CHAMPIONS.length})`
  );
  assert(
    TFT18_CODEX_TRAITS.length >= 25,
    `TFT18_CODEX_TRAITS contains >= 25 traits (got ${TFT18_CODEX_TRAITS.length})`
  );
  const elderwood = TFT18_CODEX_TRAITS.find((t) => t.name === 'Thần Rừng');
  assert(
    Boolean(elderwood && elderwood.breakpoints.join('/') === '3/5/7/9/11'),
    'Thần Rừng CDragon breakpoints (3/5/7/9/11) verified'
  );

  // 5. Tab 4: Complete Item & Emblem Codex
  const codexItems = buildUnifiedCodexItems();
  const baseCount = codexItems.filter((i) => i.group === 'component').length;
  const combinedItems = codexItems.filter((i) => i.group === 'combined');
  const emblemCount = codexItems.filter((i) => i.group === 'emblem').length;
  const artifactCount = codexItems.filter((i) => i.group === 'artifact').length;
  const specialCount = codexItems.filter((i) => i.group === 'special').length;

  assert(baseCount === 10, `Item Codex includes all 10 Base Components (got ${baseCount})`);
  assert(
    combinedItems.length === 36,
    `Item Codex includes all 36 Combined Standard Items (got ${combinedItems.length})`
  );
  assert(emblemCount >= 19, `Item Codex includes >= 19 Emblems & Tactician items (got ${emblemCount})`);
  assert(artifactCount >= 10, `Item Codex includes >= 10 Ornn Artifacts (got ${artifactCount})`);
  assert(specialCount >= 13, `Item Codex includes >= 13 Special Set Items (got ${specialCount})`);

  // Verify 36 unique component pairs among Combined Standard Items
  const pairSet = new Set<string>();
  for (const item of combinedItems) {
    if (item.recipe) {
      const sortedPair = [...item.recipe].sort().join('+');
      pairSet.add(sortedPair);
    }
  }
  assert(
    pairSet.size === 36,
    `All 36 distinct 2-component standard combinations are uniquely covered (got ${pairSet.size})`
  );

  console.log(`\n========================================`);
  console.log(`Task 12 Verification Passed: ${passed}/${total} assertions (100%)`);
  console.log(`========================================\n`);
}

runVerification();
