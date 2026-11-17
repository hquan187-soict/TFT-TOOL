/**
 * scripts/verify-task6.ts
 *
 * Automated verification test suite for Task 6:
 * - Player Lookup (/player): Riot Account-v1 -> TFT-Summoner-v1 -> TFT-Match-v1, rate limit shield & mapping
 * - Team Builder (/builder): URL-encoded Zero-DB codec, 28-hex board state, duplicate champion trait rule
 */

import { encodeBoardState, decodeBoardState, BuilderHexUnit } from '../src/lib/builder-codec';
import { calculateBoardTraits } from '../src/lib/traits';
import { searchPlayerAction, refreshPlayerAction } from '../src/lib/riot/actions';

async function runTests() {
  console.log('=== TASK 6 AUTOMATED VERIFICATION SUITE ===\n');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    total++;
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
    }
  }

  // ── TEST SUITE 1: Builder Codec (Zero-DB Serialization) ─────────────────
  console.log('[Suite 1: Builder Codec Zero-DB Serialization]');

  const testTitle = 'Đội Hình Thần Rừng & Hoa Linh Mùa 18';
  const testUnits: BuilderHexUnit[] = [
    {
      champion_id: 'DA_18_Ezreal',
      name: 'Ezreal',
      row: 3,
      col: 0,
      cost: 4,
      star_level: 2,
      items: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper', 'TFT_Item_Deathblade'],
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_tile_13.png',
      traits: ['Thần Rừng', 'Pháo Thủ'],
    },
    {
      champion_id: 'DA_18_Hecarim',
      name: 'Hecarim',
      row: 0,
      col: 3,
      cost: 4,
      star_level: 3,
      items: ['TFT_Item_WarmogsArmor', 'TFT_Item_BrambleVest'],
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_tile_13.png',
      traits: ['Thần Rừng', 'Tiên Phong'],
    },
    {
      champion_id: 'DA_18_Sett',
      name: 'Sett',
      row: 0,
      col: 4,
      cost: 5,
      star_level: 1,
      items: [],
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_tile_13.png',
      traits: ['Hoa Linh', 'Đấu Sĩ'],
    },
  ];

  const encodedCode = encodeBoardState(testTitle, testUnits);
  assert(
    Boolean(encodedCode && encodedCode.length > 0),
    'Board state successfully encoded to URL-safe Base64 string',
    `Code length: ${encodedCode.length}`
  );

  const decoded = decodeBoardState(encodedCode);
  assert(Boolean(decoded), 'Board state successfully decoded from Base64 code');
  assert(decoded?.title === testTitle, 'Decoded title preserves Vietnamese diacritics', decoded?.title);
  assert(decoded?.rawUnits.length === 3, 'Decoded unit count matches original (3 units)');

  const ezrealDecoded = decoded?.rawUnits.find((u) => u.champion_id === 'DA_18_Ezreal');
  assert(
    ezrealDecoded?.row === 3 && ezrealDecoded?.col === 0,
    'Ezreal hex coordinates preserved (row 3, col 0)'
  );
  assert(
    ezrealDecoded?.items.length === 3 && ezrealDecoded?.items[0] === 'TFT_Item_InfinityEdge',
    'Ezreal items preserved (3 items)'
  );

  const hecarimDecoded = decoded?.rawUnits.find((u) => u.champion_id === 'DA_18_Hecarim');
  assert(hecarimDecoded?.star_level === 3, 'Hecarim star level 3★ preserved');

  // ── TEST SUITE 2: Trait Synergy Calculation & Deduplication ─────────────
  console.log('\n[Suite 2: Trait Synergy Calculation & Duplicate Rule]');

  // Test case A: Duplicate champions (e.g. 2 Ezreals + 1 Hecarim)
  // In TFT: 2 Ezreals only count as 1 towards Thần Rừng! Total Thần Rừng = 2 (Ezreal + Hecarim)
  const boardWithDupes = [
    { champion_id: 'DA_18_Ezreal', name: 'Ezreal', traits: ['Thần Rừng', 'Pháo Thủ'] },
    { champion_id: 'DA_18_Ezreal', name: 'Ezreal', traits: ['Thần Rừng', 'Pháo Thủ'] }, // duplicate
    { champion_id: 'DA_18_Hecarim', name: 'Hecarim', traits: ['Thần Rừng', 'Tiên Phong'] },
  ];

  const { activeTraits, inactiveTraits } = calculateBoardTraits(boardWithDupes);
  const thanRungTrait = activeTraits.find((t) => t.traitName === 'Thần Rừng');

  assert(Boolean(thanRungTrait), 'Thần Rừng trait activated with 2 unique units');
  assert(
    thanRungTrait?.count === 2,
    'Duplicate champion rule enforced: 2 Ezreals + 1 Hecarim = 2 Thần Rừng (not 3)',
    `Count was: ${thanRungTrait?.count}`
  );
  assert(thanRungTrait?.style === 'bronze', 'Thần Rừng tier 2 is bronze style');

  const phaoThuTrait = inactiveTraits.find((t) => t.traitName === 'Pháo Thủ');
  assert(
    phaoThuTrait?.count === 1 && !phaoThuTrait?.isActive,
    'Pháo Thủ has count 1 and is inactive'
  );

  // ── TEST SUITE 3: Riot API Player Lookup ────────────────────────────────
  console.log('\n[Suite 3: Riot API Player Lookup (/player)]');

  // Test with live challenger player from VN2
  console.log('Testing live player lookup: Y TASK D2JP#1129 on VN2...');
  const playerRes = await searchPlayerAction('vn2', 'Y TASK D2JP#1129');

  assert(playerRes.success, 'Player search succeeded for Y TASK D2JP#1129');
  if (playerRes.success && playerRes.data) {
    const profile = playerRes.data;
    assert(
      profile.gameName === 'Y TASK D2JP' && profile.tagLine === '1129',
      'Riot ID correctly returned (Y TASK D2JP #1129)'
    );
    assert(profile.stats.totalMatches > 0, `Matches retrieved (${profile.stats.totalMatches} matches)`);
    assert(
      profile.stats.recentPlacements.length === profile.stats.totalMatches,
      'Recent placement trend populated'
    );
    assert(
      profile.stats.avgPlacement >= 1 && profile.stats.avgPlacement <= 8,
      `Avg placement computed: #${profile.stats.avgPlacement}`
    );
    assert(
      profile.stats.top4Rate >= 0 && profile.stats.top4Rate <= 100,
      `Top 4 rate computed: ${profile.stats.top4Rate}%`
    );
    assert(
      Boolean(profile.profileIconUrl && profile.profileIconUrl.includes('profileicon')),
      'Profile icon URL generated'
    );

    const firstMatch = profile.matches[0];
    assert(Boolean(firstMatch), 'Match details parsed');
    if (firstMatch) {
      assert(
        firstMatch.units.length > 0,
        `Final board units populated (${firstMatch.units.length} units with cost & stars)`
      );
      assert(
        firstMatch.placement >= 1 && firstMatch.placement <= 8,
        `Match placement valid (#${firstMatch.placement})`
      );
    }

    // Test rate-limit shield cooldown
    console.log('Testing rate-limit shield cooldown protection...');
    const refreshRes1 = await refreshPlayerAction('vn2', 'Y TASK D2JP', '1129');
    assert(
      refreshRes1.success === true,
      'First refresh succeeds and updates timestamp'
    );

    const refreshRes2 = await refreshPlayerAction('vn2', 'Y TASK D2JP', '1129');
    assert(
      refreshRes2.isCooldown === true && Boolean(refreshRes2.remainingCooldownSeconds),
      'Immediate second refresh triggers 5-minute cooldown shield',
      refreshRes2.error
    );
  }

  // Test invalid player error handling
  console.log('Testing invalid player lookup handling...');
  const invalidRes = await searchPlayerAction('vn2', 'NonExistentPlayerXYZ123456#9999');
  assert(
    !invalidRes.success && Boolean(invalidRes.error),
    'Non-existent player gracefully returns helpful Vietnamese error',
    invalidRes.error
  );

  console.log(`\n========================================`);
  console.log(`RESULTS: ${passed}/${total} assertions passed (${Math.round((passed / total) * 100)}%)`);
  console.log(`========================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
