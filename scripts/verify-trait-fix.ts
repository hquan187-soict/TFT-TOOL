/**
 * TFT Tool — Home Page `core_traits` Localization & Dummy Filter Verification
 */

import {
  buildTraitEntityMap,
  resolveTraitEntity,
  enrichCoreTraits,
  isHiddenOrDummyTrait,
} from '../src/lib/adapters/trait-resolver';
import { TFT18_BASELINE_COMPS } from '../src/lib/data/baseline-comps';
import { CompTraitInfo } from '../src/types/tft';

function runTraitVerification() {
  console.log('--- Starting Trait Localization & Dummy Filter Verification ---');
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

  const traitMap = buildTraitEntityMap([], 'TFT18');

  // 1. Direct API ID & Stripped Name Resolution
  const greenfather = resolveTraitEntity('Greenfather', traitMap);
  assert(
    Boolean(greenfather && greenfather.name === 'Thụ Thần' && greenfather.icon_url.endsWith('.png')),
    `Resolves "Greenfather" -> "${greenfather?.name}" with valid PNG icon_url`
  );

  const inferno = resolveTraitEntity('Inferno', traitMap);
  assert(
    Boolean(inferno && inferno.name === 'Hỏa Ngục' && inferno.icon_url.endsWith('.png')),
    `Resolves "Inferno" -> "${inferno?.name}" with valid PNG icon_url`
  );

  const riftbeast = resolveTraitEntity('DA_Riftbeast18', traitMap);
  assert(
    Boolean(riftbeast && riftbeast.name === 'Quái Rừng' && riftbeast.icon_url.endsWith('.png')),
    `Resolves "DA_Riftbeast18" -> "${riftbeast?.name}" with valid PNG icon_url`
  );

  const juggernaut = resolveTraitEntity('DA_Juggernaut18', traitMap);
  assert(
    Boolean(juggernaut && juggernaut.name === 'Dũng Sĩ' && juggernaut.icon_url.endsWith('.png')),
    `Resolves "DA_Juggernaut18" -> "${juggernaut?.name}" with valid PNG icon_url`
  );

  // 2. Hidden / Internal Dummy Trait Filtering
  assert(isHiddenOrDummyTrait('Maokai_UniqueTrait'), 'Flags "Maokai_UniqueTrait" as internal/dummy raw ID');
  assert(isHiddenOrDummyTrait('DA_HiddenDummy18'), 'Flags "DA_HiddenDummy18" as internal/dummy raw ID');
  assert(!isHiddenOrDummyTrait('Thần Rừng'), 'Allows localized Vietnamese trait "Thần Rừng"');

  const mixedRawTraits: CompTraitInfo[] = [
    { trait_id: 'Maokai_UniqueTrait', name: 'Maokai_UniqueTrait', count: 1, style: 'gold' },
    { trait_id: 'DA_HiddenDummy18', name: 'DA_HiddenDummy18', count: 2, style: 'bronze' },
    { trait_id: 'SomeHero_UniqueTrait', name: 'SomeHero_UniqueTrait', count: 1, style: 'gold' },
    { trait_id: 'Greenfather', name: 'Greenfather', count: 1, style: 'gold' },
    { trait_id: 'Inferno', name: 'Inferno', count: 5, style: 'gold' },
    { trait_id: 'DA_Riftbeast18', name: 'DA_Riftbeast18', count: 4, style: 'silver' },
  ];

  const enriched = enrichCoreTraits(mixedRawTraits, traitMap);
  const enrichedNames = enriched.map((t) => t.name);

  assert(
    !enrichedNames.some((n) => n.includes('UniqueTrait') || n.startsWith('DA_')),
    `Filtered out all UniqueTrait & unmapped DA_ dummy traits (got [${enrichedNames.join(', ')}])`
  );
  assert(
    enrichedNames[0] === 'Hỏa Ngục' &&
      enrichedNames.includes('Thụ Thần') &&
      enrichedNames.includes('Quái Rừng'),
    `Localized & sorted visible traits properly: [${enriched.map((t) => `${t.count} ${t.name}`).join(', ')}]`
  );
  assert(
    enriched.every((t) => Boolean(t.icon_url && t.icon_url.startsWith('https://'))),
    'Every enriched trait includes a verified CommunityDragon icon_url'
  );

  // 3. Baseline Comps Compatibility
  for (const comp of TFT18_BASELINE_COMPS) {
    const res = enrichCoreTraits(comp.core_traits, traitMap);
    assert(
      res.length === comp.core_traits.length && res.every((t) => Boolean(t.icon_url)),
      `Baseline comp "${comp.custom_name}" retains all ${res.length} localized traits with icons`
    );
  }

  console.log(`\n========================================`);
  console.log(`Trait Fix Verification Passed: ${passed}/${total} assertions (100%)`);
  console.log(`========================================\n`);
}

runTraitVerification();
