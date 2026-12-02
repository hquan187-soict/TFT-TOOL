import assert from 'node:assert/strict';
import { findFlexBoards, flexTransferItems, inspectFlexBoard } from '../src/lib/flex/solver';
import { makeFlexCatalog } from '../src/lib/flex/catalog';
import { encodeFlexBoard } from '../src/lib/flex/board-link';
import { resolveProducerTrait } from '../src/lib/adapters/set-mechanic';
import { calculateSet19BoardTraits } from '../src/components/builder/builder-utils';
import { decodeBoardState, encodeBoardState } from '../src/lib/builder-codec';

const catalog = makeFlexCatalog();
const id = (name: string) => {
  const champion = catalog.champions.find((entry) => entry.nameEn === name);
  assert.ok(champion, name);
  return champion.id;
};
const base = {
  level: 9 as const,
  goal: 'smeech' as const,
  collab: [], emblems: { count: 0 }, unlocked: [], stars: {}, include: [], exclude: [],
};
const bridge = ['Mel', 'Viego', 'Yone', 'Neeko', 'Ahri', 'Xayah', 'Lucian', 'Swain', 'Galio'].map(id);
const opening = inspectFlexBoard(catalog, base, bridge);
assert.equal(opening.traitCount, 10);
assert.equal(opening.jazz, 2);
const closing = inspectFlexBoard(catalog, base, [...bridge.filter((entry) => entry !== id('Viego')), id('Smeech')]);
assert.equal(closing.traitCount, 9);
assert.equal(closing.jazz, 3);
assert.ok(!closing.carries.includes(id('Smeech')));
assert.deepEqual(inspectFlexBoard(catalog, base, [id('Bard'), id('Kai\'Sa'), id('Aphelios')]).carries, [id('Aphelios')]);
assert.deepEqual(inspectFlexBoard(catalog, { ...base, stars: { [id('Aphelios')]: 1 } }, [id('Aphelios')]).carries, []);
assert.equal(inspectFlexBoard(catalog, base, [id('Neeko')]).traitCount, 0);
assert.equal(inspectFlexBoard(catalog, { ...base, stars: { [id('Neeko')]: 3 } }, [id('Neeko')]).traitCount, 1);
const builderUnits = bridge.map((champion_id, index) => {
  const unit = catalog.champions.find((entry) => entry.id === champion_id)!;
  return { champion_id, name: unit.name, cost: unit.cost, icon_url: unit.icon, traits: unit.traits,
    row: Math.floor(index / 7), col: index % 7, star_level: 2 as const, items: [] };
});
const counted = new Set(catalog.traits.filter((trait) => !trait.isUnique).map((trait) => trait.id));
assert.deepEqual(calculateSet19BoardTraits(builderUnits).activeTraits.flatMap((trait) => trait.traitId && counted.has(trait.traitId) ? [trait.traitId] : []).sort(),
  opening.traits.filter((trait) => trait.counted).map((trait) => trait.id).sort());
assert.deepEqual(decodeBoardState(encodeBoardState('Flex', builderUnits, { traitConfig: { collabChampionIds: [id('Mel')] } }))?.traitConfig?.collabChampionIds, [id('Mel')]);
for (const name of ['Emo', 'Tango']) {
  const trait = catalog.traits.find((entry) => entry.nameEn === name)!;
  if (!trait) continue;
  const unit = catalog.champions.find((entry) => entry.traits.includes(trait.id))!;
  assert.equal(inspectFlexBoard(catalog, base, [unit.id]).traits.find((entry) => entry.id === trait.id)?.counted, false);
}
for (const name of ['R&B', 'Heartsteel']) {
  const trait = catalog.traits.find((entry) => entry.nameEn === name)!;
  const unit = catalog.champions.find((entry) => entry.traits.includes(trait.id))!;
  assert.equal(inspectFlexBoard(catalog, base, [unit.id]).traits.find((entry) => entry.id === trait.id)?.counted, true);
}
const pool = catalog.champions.filter((unit) => unit.collabEligible).slice(0, 3).map((unit) => unit.id);
assert.equal(inspectFlexBoard(catalog, { ...base, collab: pool }, pool).traits.find((trait) => trait.id === catalog.collabId)?.count, 3);
assert.ok(!inspectFlexBoard(catalog, base, pool).traits.some((trait) => trait.id === catalog.collabId));
const kda = catalog.traits.find((trait) => trait.nameEn === 'K/DA')!;
const kdaEmblem = catalog.emblems.find((emblem) => emblem.traitId === kda.id)!;
const exactEmblems = { ...base, emblems: { count: 1, ids: [kdaEmblem.id] } };
assert.deepEqual(inspectFlexBoard(catalog, exactEmblems, [id('Neeko')]).emblems, []);
assert.equal(inspectFlexBoard(catalog, { ...exactEmblems, stars: { [id('Lucian')]: 3 } }, [id('Lucian')])
  .traits.find((trait) => trait.id === kda.id)?.count, 3);
assert.equal(inspectFlexBoard(catalog, base, [id('Baron Nashor')]).slots, 2);
assert.deepEqual(findFlexBoards(catalog, { ...base, include: catalog.akaliIds }).plans, []);
const found = findFlexBoards(catalog, base);
assert.ok(found.plans.length > 0);
assert.ok(found.plans.some(({ final }) => final.ids.includes(id('Smeech'))));
assert.ok(found.plans.some(({ final }) => !final.ids.includes(id('Smeech'))));
assert.ok(found.plans.every(({ stages, final }) => {
  const opening = stages.find((stage) => stage.kind === 'opening')?.board;
  return opening && opening.traitCount >= 9 && !opening.ids.includes(id('Smeech')) && final.carries.length > 0;
}));
assert.equal(closing.stars[id('Smeech')], 1);
const champ = (name: string) => catalog.champions.find((entry) => entry.id === id(name))!;
assert.ok(flexTransferItems(champ('Yuumi'), champ('Taliyah')).length > 0);
assert.ok(flexTransferItems(champ('Yuumi'), champ('Janna')).length > 0);
assert.ok(flexTransferItems(champ("Kai'Sa"), champ('Aphelios')).includes('DA_GuinsoosRageblade'));
assert.ok(flexTransferItems(champ('Bard'), champ('Aphelios')).includes('DA_GuinsoosRageblade'));
assert.ok(!flexTransferItems(champ('Bard'), champ('Jhin')).includes('DA_GuinsoosRageblade'));
assert.deepEqual(flexTransferItems(champ('Aphelios'), champ('Bard')), []);
const heartsteel = catalog.traits.find((trait) => trait.nameEn === 'Heartsteel')!;
const ionic = catalog.traits.find((trait) => trait.nameEn === 'Ionic Spark')!;
const rnb = catalog.traits.find((trait) => trait.nameEn === 'R&B')!;
const sona = inspectFlexBoard(catalog, { ...base, level: 10 }, [id('Sona')], heartsteel.id);
assert.equal(sona.producerTraitId, heartsteel.id);
assert.equal(sona.traitCount, 1);
assert.equal(inspectFlexBoard(catalog, base, [id('Sona')], heartsteel.id).producerTraitId, undefined);
assert.equal(inspectFlexBoard(catalog, { ...base, level: 10 }, [id('Sona')], rnb.id).producerTraitId, undefined);
const ionicSona = inspectFlexBoard(catalog, { ...base, level: 10 }, ['Sona', 'Elise', 'Lux'].map(id), ionic.id);
assert.equal(ionicSona.traits.find((trait) => trait.id === ionic.id)?.count, 3);
assert.equal(resolveProducerTrait(ionic.id)?.id, ionic.id);
assert.equal(resolveProducerTrait(ionic.name)?.id, ionic.id);
assert.equal(resolveProducerTrait(rnb.name), undefined);
const collabSona = inspectFlexBoard(catalog, { ...base, level: 10, collab: pool, emblems: exactEmblems.emblems },
  [id('Sona'), id('Neeko'), ...pool], heartsteel.id);
assert.equal(collabSona.emblems.length, 1);
const decodedFlex = decodeBoardState(encodeFlexBoard(catalog, collabSona, 'Flex Sona'));
assert.deepEqual(decodedFlex?.traitConfig, { sonaBand: heartsteel.id, collabChampionIds: pool });
assert.deepEqual(decodedFlex?.rawUnits.map((unit) => [unit.champion_id, unit.star_level, unit.items]),
  collabSona.ids.map((unit) => [unit, collabSona.stars[unit], collabSona.emblems.filter((item) => item.holder === unit).map((item) => item.id)]));

const selectedPool = ['Taric', 'Varus', 'Qiyana', 'Briar', 'Vayne', 'Miss Fortune'].map(id);
const bothGoals = { smeech: true, jazz: true };
const resources = findFlexBoards(catalog, {
  ...base, goals: bothGoals, collab: selectedPool, emblems: { count: 1, ids: [catalog.emblems[0].id] },
});
assert.equal(new Set(resources.plans.map((plan) => [plan.usesEmblems, plan.usesCollab].join('/'))).size, 4);
assert.equal(new Set(resources.plans.map((plan) => [plan.usesEmblems, plan.usesCollab, plan.final.ids.toSorted().join(',')].join('/'))).size,
  resources.plans.length);
for (const plan of resources.plans) {
  const opening = plan.stages.find((stage) => stage.kind === 'opening')?.board;
  assert.ok(opening && opening.traitCount >= 9);
  assert.ok(plan.final.jazz > 0 && plan.final.carries.length > 0);
  assert.equal(plan.usesEmblems, plan.stages.some(({ board }) => board.emblems.length > 0));
  assert.equal(plan.usesCollab, plan.stages.some(({ board }) => board.usesCollab));
}
const handoffs = findFlexBoards(catalog, { ...base, level: 8, goals: bothGoals, holder: id('Bard'), include: [id('Aphelios')] }).plans;
assert.ok(handoffs.length > 0 && handoffs.every((plan) => plan.stages[0].holder === id('Bard')));
const transfers = handoffs.flatMap((plan) => plan.stages.flatMap((stage) => stage.transfer ? [stage.transfer] : []));
assert.ok(transfers.some((transfer) => transfer.keepsHolder));
assert.ok(transfers.some((transfer) => !transfer.keepsHolder));
assert.ok(transfers.some((transfer) => transfer.to === id('Aphelios')));
const needsSona = findFlexBoards(catalog, { ...base, level: 10, goals: bothGoals, include: [id('Sona')], collab: selectedPool }).plans;
assert.ok(needsSona.length > 0 && needsSona.every((plan) =>
  plan.conditional && plan.usesCollab && plan.prerequisites.includes(id('Sona')) && plan.final.producerTraitId));
const weak = findFlexBoards(catalog, { ...base, stars: Object.fromEntries(catalog.champions.filter((unit) => unit.cost === 4 || unit.cost === 5).map((unit) => [unit.id, 1])) });
assert.equal(weak.plans.length, 0);
for (const level of [8, 9, 10] as const) {
  const start = performance.now();
  const results = findFlexBoards(catalog, { ...base, level, goals: { smeech: level === 8, jazz: true }, emblems: { count: 4 } });
  assert.ok(results.plans.length > 0);
  assert.ok(results.plans.every(({ final, stages }) =>
    final.slots === (level === 8 ? 9 : level) && final.jazz > 0
    && stages.every(({ board }) => board.emblems.length <= 4 && board.slots === board.level)
    && (level !== 8 || (stages[0].board.slots === 8 && !stages[0].board.ids.includes(catalog.smeechId)))));
  console.log(`Level ${level} with 4 optional emblems finished in ${Math.round(performance.now() - start)} ms.`);
}
console.log('Flex traits and Smeech transition passed.');
