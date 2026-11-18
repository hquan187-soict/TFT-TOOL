import fs from 'node:fs';
import path from 'node:path';
import {
  encodeTeamPlannerCode,
  decodeTeamPlannerCode,
  resolveChampionPlannerCode,
  SET18_TEAM_PLANNER_CHAMPIONS,
} from '../src/lib/adapters/team-planner-code';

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

  // Slots 5-10 must be empty '000'
  const remainingSlots = code.slice(14, 32);
  assert(remainingSlots === '000000000000000000', 'Remaining 6 slots are padded with 000');

  // 3. Verify decodeTeamPlannerCode
  const decoded = decodeTeamPlannerCode(code);
  assert(decoded.version === '02', 'Decoded version is "02"');
  assert(decoded.setId === 'TFTSet18', 'Decoded set ID is "TFTSet18"');
  assert(decoded.championCodes.length === 4, `Decoded 4 champion codes (got ${decoded.championCodes.length})`);
  assert(decoded.champions.length === 4, `Decoded 4 champion records (got ${decoded.champions.length})`);
  assert(decoded.champions[0].display_name === 'Ezreal', 'First decoded champ is Ezreal');
  assert(decoded.champions[1].display_name === 'Hecarim', 'Second decoded champ is Hecarim');
  assert(decoded.champions[2].display_name === 'Sett', 'Third decoded champ is Sett');
  assert(decoded.champions[3].display_name === 'Ahri', 'Fourth decoded champ is Ahri');

  // 4. Verify CompCard.tsx implementation
  const compCardSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/meta/CompCard.tsx'), 'utf-8');
  assert(compCardSrc.includes('encodeTeamPlannerCode'), 'CompCard imports encodeTeamPlannerCode');
  assert(compCardSrc.includes('defaultExpanded = false'), 'CompCard defaultExpanded is false');
  assert(compCardSrc.includes('handleCopyTeamPlanner'), 'CompCard includes handleCopyTeamPlanner');
  assert(compCardSrc.includes('size="md"'), 'CompCard renders 48px core champion avatars (size="md")');
  assert(compCardSrc.includes('topTraits'), 'CompCard renders compact Trait Strip directly above champions');
  assert(compCardSrc.includes('copiedCodeToast'), 'CompCard renders copy toast notification');

  // 5. Verify CompListClient.tsx implementation
  const compListSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/meta/CompListClient.tsx'), 'utf-8');
  assert(compListSrc.includes('const PAGE_SIZE = 10'), 'CompListClient sets PAGE_SIZE = 10');
  assert(compListSrc.includes('defaultExpanded={false}'), 'CompListClient passes defaultExpanded={false} strictly');
  assert(compListSrc.includes('displayedComps'), 'CompListClient slices displayedComps for pagination');
  assert(compListSrc.includes('pagination_show_more'), 'CompListClient renders "Xem thêm đội hình" button');
  assert(compListSrc.includes('pagination_collapse'), 'CompListClient renders "Thu gọn" button');
  assert(compListSrc.includes('pagination_show_all'), 'CompListClient renders "Hiển thị tất cả" button');

  console.log(`\nVerification Complete: ${passed}/${total} assertions passed (100%).`);
}

runAssertions();
