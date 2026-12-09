import fs from 'node:fs';
import path from 'node:path';
import * as teamPlanner from '../src/lib/adapters/team-planner-code';
import {
  encodeTeamPlannerCode,
  decodeTeamPlannerCode,
  isOfficialSetTeamPlannerSupported,
  resolveChampionPlannerCode,
  SET18_TEAM_PLANNER_CHAMPIONS,
} from '../src/lib/adapters/team-planner-code';
import calibration from '../src/lib/data/catalog/tft19-team-planner-calibration.json';
import tft19TeamPlanner from '../src/lib/data/catalog/tft19-team-planner.json';
import ddragon from '../src/lib/data/generated/ddragon-tft19.json';

function runAssertions() {
  console.log('--- Starting Task 10 Automated Verification ---');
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

  // 1. Verify Set 18 Team Planner Champion Mapping (65 entities)
  assert(SET18_TEAM_PLANNER_CHAMPIONS.length === 65, 'Set 18 contains 65 official team planner champions');

  // Test resolution
  const ezCode = resolveChampionPlannerCode('DA_18_Ezreal');
  assert(ezCode === 1023, `DA_18_Ezreal resolves to code 1023 (got ${ezCode})`);

  const hecCode = resolveChampionPlannerCode('DA_18_Hecarim');
  assert(hecCode === 1027, `DA_18_Hecarim resolves to code 1027 (got ${hecCode})`);

  const settCode = resolveChampionPlannerCode('sett');
  assert(settCode === 1066, `Case-insensitive name "sett" resolves to code 1066 (got ${settCode})`);

  const ahriCode = resolveChampionPlannerCode('TFT18_Ahri', 'Ahri');
  assert(ahriCode === 1001, `TFT18_Ahri resolves to code 1001 (got ${ahriCode})`);

  // 2. Verify encodeTeamPlannerCode
  const sampleUnits = [
    { champion_id: 'DA_18_Ezreal', name: 'Ezreal' },
    { champion_id: 'DA_18_Hecarim', name: 'Hecarim' },
    { champion_id: 'DA_18_Sett', name: 'Sett' },
    { champion_id: 'DA_18_Ahri', name: 'Ahri' },
  ];

  const code = encodeTeamPlannerCode(sampleUnits, 'TFTSet18');
  console.log('Generated Team Planner Code:', code);

  assert(code.startsWith('02'), 'Code starts with version prefix "02"');
  assert(code.endsWith('TFTSet18'), 'Code ends with set identifier "TFTSet18"');
  assert(code.length === 40, `Code total length is 40 characters (got ${code.length})`);

  // Ezreal (1023) in hex is 3ff
  assert(code.slice(2, 5) === '3ff', `First slot is Ezreal (3ff) (got ${code.slice(2, 5)})`);
  // Hecarim (1027) in hex is 403
  assert(code.slice(5, 8) === '403', `Second slot is Hecarim (403) (got ${code.slice(5, 8)})`);
  // Sett (1066) in hex is 42a
  assert(code.slice(8, 11) === '42a', `Third slot is Sett (42a) (got ${code.slice(8, 11)})`);
  // Ahri (1001) in hex is 3e9
  assert(code.slice(11, 14) === '3e9', `Fourth slot is Ahri (3e9) (got ${code.slice(11, 14)})`);

  // The game only accepts exactly 10 slots, so slots 5-10 must be '000'.
  const remainingSlots = code.slice(14, -'TFTSet18'.length);
  assert(remainingSlots === '000'.repeat(6), 'Remaining 6 slots are padded with 000');

  // 3. Verify decodeTeamPlannerCode
  const decoded = decodeTeamPlannerCode(code);
  assert(decoded.version === '02', 'Decoded version is "02"');
  assert(decoded.setId === 'TFTSet18', 'Decoded set ID is "TFTSet18"');
  assert(decoded.championCodes.length === 4, `Decoded 4 champion codes (got ${decoded.championCodes.length})`);
  assert(decoded.champions.length === 4, `Decoded 4 champion records (got ${decoded.champions.length})`);
  assert(decoded.champions[0]?.display_name === 'Ezreal', 'First decoded champ is Ezreal');
  assert(decoded.champions[1]?.display_name === 'Hecarim', 'Second decoded champ is Hecarim');
  assert(decoded.champions[2]?.display_name === 'Sett', 'Third decoded champ is Sett');
  assert(decoded.champions[3]?.display_name === 'Ahri', 'Fourth decoded champ is Ahri');
  const unpaddedCode = code.replace(/(000)+TFTSet18$/, 'TFTSet18');
  assert(decodeTeamPlannerCode(unpaddedCode).champions.length === 4, 'Unpadded Set 18 codes still decode');

  // Set 19 mappings and code order are checked against the supplied tactics.tools fixtures.
  const suffix = tft19TeamPlanner.suffix;
  const catalog = new Map(Object.entries(tft19TeamPlanner.codes));
  const roster = Object.entries(ddragon.champions);
  assert(roster.length === 94 && catalog.size === 94 && roster.every(([id, { ddId }]) => {
    const expected = catalog.get(id);
    return expected !== undefined && expected > 0 && expected <= 0xfff &&
      resolveChampionPlannerCode(id, undefined, 'TFT19') === expected &&
      resolveChampionPlannerCode(ddId, undefined, 'TFT19') === expected;
  }), 'All 94 Set 19 repo IDs and Data Dragon IDs resolve to the catalog codes');
  assert(new Set(catalog.values()).size === 94, 'All 94 Set 19 catalog codes are unique');
  assert(!('SET19_TEAM_PLANNER_CHAMPIONS' in teamPlanner), 'The invented Set 19 table is no longer exported');
  assert(isOfficialSetTeamPlannerSupported('TFTSet18') && isOfficialSetTeamPlannerSupported('TFT19') &&
    !isOfficialSetTeamPlannerSupported('TFT20'), 'Official support is limited to Sets 18 and 19');
  assert(resolveChampionPlannerCode('DA_KaiSa19', undefined, 'TFT19') === catalog.get('TFT19_KaiSa') &&
    resolveChampionPlannerCode('', 'Akali K/DA', 'TFT19') === catalog.get('TFT19_AkaliKDA') &&
    resolveChampionPlannerCode('', 'Akali True Damage', 'TFT19') === catalog.get('TFT19_AkaliTD') &&
    resolveChampionPlannerCode('', "K'Sante", 'TFT19') === catalog.get('TFT19_KSante'),
  'Set 19 preserves case-insensitive Data Dragon IDs, folded names, and distinct Akali forms');

  assert(calibration.filter((entry) => 'verified_in_game' in entry).length === 2,
    'Both in-game verified Set 19 fixtures are present');
  for (const [index, entry] of calibration.entries()) {
    const decodedFixture = decodeTeamPlannerCode(entry.code);
    assert(decodedFixture.setId === suffix &&
      JSON.stringify(decodedFixture.champions.map((champion) => champion.character_id)) === JSON.stringify(entry.units),
    `Set 19 fixture ${index + 1} decodes to the expected champions in order`);

    // tactics.tools comp-page codes omit padding; the game needs exactly 10 slots.
    const encoded = encodeTeamPlannerCode(entry.units.map((champion_id) => ({ champion_id })), 'TFT19');
    const expected = entry.code.replace(/(000)*TFTSet19$/, '') + '000'.repeat(10 - entry.units.length) + suffix;
    assert(encoded === expected && encoded.length === 32 + suffix.length,
      `Set 19 fixture ${index + 1} encodes to exactly 10 slots`);
    if ('verified_in_game' in entry) {
      assert(encoded === entry.code, `In-game verified fixture ${index + 1} encodes byte for byte`);
    }
  }

  assert(encodeTeamPlannerCode([{ champion_id: 'TFT19_Ahri' }, { champion_id: 'unknown' }], 'TFT19') === '',
    'An unresolved unit makes the entire comp unavailable');
  assert(encodeTeamPlannerCode([{ champion_id: 'TFT19_Ahri' }, { champion_id: 'DA_18_Ezreal' }], 'TFT19') === '',
    'Set 19 encoding does not use Set 18 champion codes');
  assert(encodeTeamPlannerCode([], 'TFT19') === '', 'An empty board has no code to copy');

  // 4. Verify CompCard.tsx implementation
  const compCardSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/comps/CompCard.tsx'), 'utf-8');
  assert(compCardSrc.includes('encodeTeamPlannerCode'), 'CompCard imports encodeTeamPlannerCode');
  assert(compCardSrc.includes('defaultExpanded = false'), 'CompCard defaultExpanded is false');
  assert(compCardSrc.includes('handleCopyTeamPlanner'), 'CompCard includes handleCopyTeamPlanner');
  assert(compCardSrc.includes('CompUnitPortrait'), 'CompCard renders CompUnitPortrait avatars');
  assert(compCardSrc.includes('topTraits'), 'CompCard renders compact Trait Strip directly above champions');
  assert(compCardSrc.includes('copiedCodeToast'), 'CompCard renders copy toast notification');

  // 5. Verify CompListClient.tsx implementation
  const compListSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/comps/CompListClient.tsx'), 'utf-8');
  assert(compListSrc.includes('const PAGE_SIZE = 10'), 'CompListClient sets PAGE_SIZE = 10');
  assert(compListSrc.includes('defaultExpanded={false}'), 'CompListClient passes defaultExpanded={false} strictly');
  assert(compListSrc.includes('displayedComps'), 'CompListClient slices displayedComps for pagination');
  assert(compListSrc.includes('pagination_show_more'), 'CompListClient renders "Xem thêm đội hình" button');
  assert(compListSrc.includes('pagination_collapse'), 'CompListClient renders "Thu gọn" button');
  assert(compListSrc.includes('pagination_show_all'), 'CompListClient renders "Hiển thị tất cả" button');

  console.log(`\nVerification Complete: ${passed}/${total} assertions passed.`);
}

runAssertions();
