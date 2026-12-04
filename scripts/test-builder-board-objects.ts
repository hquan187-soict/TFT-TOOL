import assert from 'node:assert/strict';
import { getAdjacentHexes } from '../src/lib/builder/hex-adjacency';
import { canEquipBoardItem, countsTowardTeamSlots, equipBoardItem, findFreeBoardHex, normalizeBoardEquipment, reconcileBoardObjects, requiredBoardObjects } from '../src/lib/builder/board-objects';
import { equipmentForSet } from '../src/lib/data/catalog/equipment';
import { enrichSet19CompSpecialItems } from '../src/lib/data/baseline-comps';
import { SET19_BASELINE_COMPS } from '../src/lib/adapters/set19-ground-truth';
import { calculateSet19BoardTraits, findRoleBasedBoardHex } from '../src/components/builder/builder-utils';
import type { BoardUnit, StaticEntity } from '../src/types/tft';

const units = [
  { champion_id: 'TFT19_Rakan', name: 'Rakan', row: 0, col: 0, items: ['TFT_Item_SupportZzrotPortal', 'TFT19_RockEmblem'] },
  { champion_id: 'TFT19_Bard', name: 'Bard', row: 0, col: 1, items: ['TFT_Item_SupportZzrotPortal'] },
];
const required = requiredBoardObjects(units, [
  { traitId: 'TFT19_BeachPop', traitName: 'Beach Pop', count: 5 },
  { traitId: 'TFT19_Rock', traitName: 'Rock', count: 3 },
]);
assert.deepEqual(required, ['beach_instrument', 'beach_instrument', 'rakan_clone', 'rakan_clone', 'rock_statue', 'zzrot_voidling', 'zzrot_voidling']);
const placed = reconcileBoardObjects([{ type: 'dummy_standard', row: 3, col: 6 }], units, required);
assert.equal(placed.length, 8);
assert.equal(new Set(placed.map((object) => `${object.row}-${object.col}`)).size, placed.length);
assert(placed.every((object) => !units.some((unit) => unit.row === object.row && unit.col === object.col)));
assert.equal(reconcileBoardObjects(placed, [], []).length, 1);
assert.equal(getAdjacentHexes(3, 6).length, 2);
assert.equal(getAdjacentHexes(1, 3).length, 6);
assert(countsTowardTeamSlots('beach_instrument'));
assert(!countsTowardTeamSlots('rakan_clone'));
assert(!countsTowardTeamSlots('zzrot_voidling'));
assert.deepEqual(findFreeBoardHex(units, [], { row: 0, col: 0 }), { row: 0, col: 2 });
assert.deepEqual(findFreeBoardHex([], [], { row: 3, col: 6 }), { row: 3, col: 6 });
assert.equal(findFreeBoardHex(Array.from({ length: 28 }, (_, index) => ({ row: Math.floor(index / 7), col: index % 7 })), []), null);
const rakanTraits = calculateSet19BoardTraits([{ ...units[0], star_level: 2, cost: 7, icon_url: '', traits: ['Ban Nhạc Mỹ Nam', 'Biên Đạo'], items: ['TFT19_Item_RockEmblemItem'] }]);
assert.equal(rakanTraits.inactiveTraits.find((trait) => trait.traitId === 'TFT19_Rock')?.count, 1);
assert(canEquipBoardItem('bard-horn', units[1], units, 'TFT19'));
assert(!canEquipBoardItem('bard-horn', units[0], units, 'TFT19'));

const set = 'TFT19';
const champion = (name: string, col: number, traits: string[] = []): BoardUnit => ({
  champion_id: 'TFT19_' + name, name, row: 0, col, items: [], star_level: 2 as const, cost: 1, icon_url: '', traits,
});
const holder = champion('Bard', 2);
const equipment = equipmentForSet(set, []);
for (const emblem of equipment.filter((item) => item.mechanics.category === 'emblem')) {
  const board = equipBoardItem([holder], holder, emblem.id, set);
  const { activeTraits, inactiveTraits } = calculateSet19BoardTraits(board, undefined, equipment, set);
  const trait = [...activeTraits, ...inactiveTraits].find(({ traitId }) => emblem.mechanics.associated_traits?.includes(traitId ?? ''));
  assert.equal(trait?.emblemBonusCount, 1, emblem.id);
  assert.equal(trait?.count, trait?.countingMode === 'stars' ? 2 : 1, emblem.id);
}

const beach = [champion('Taric', 0, ['Beach Pop']), champion('Zoe', 1, ['Beach Pop']), holder];
const beachObjects = (board: typeof beach) =>
  requiredBoardObjects(board, calculateSet19BoardTraits(board, undefined, equipment, set).activeTraits);
const withBeachEmblem = equipBoardItem(beach, holder, 'DA_Oceansong19_Emblem', set);
assert.deepEqual(beachObjects(beach), []);
assert.deepEqual(beachObjects(withBeachEmblem), ['beach_instrument']);
const higherBeach = [...withBeachEmblem, champion('Ashe', 3, ['Beach Pop']), champion('Renekton', 4, ['Beach Pop'])];
const beachPositions = reconcileBoardObjects([], higherBeach, beachObjects(higherBeach));
assert.equal(beachPositions.length, 2);
assert.equal(reconcileBoardObjects(beachPositions, beach, beachObjects(beach)).length, 0);

const steel = [champion('Kayn', 0, ['Heartsteel']), champion('Sett', 1, ['Heartsteel']), holder];
const withSteelEmblem = equipBoardItem(steel, holder, 'DA_Heartsteel19_Emblem', set);
const steelTrait = calculateSet19BoardTraits(withSteelEmblem, undefined, equipment, set).activeTraits
  .find((trait) => trait.traitId === 'TFT19_Heartsteel');
assert.equal(steelTrait?.activeTierCount, 3);
const withBias = equipBoardItem(withSteelEmblem, holder, 'bias1', set);
assert.equal(withBias[2].bias, 1);
assert.deepEqual(withBias[2].items, ['DA_Heartsteel19_Emblem']);
const higherSteel = [...withSteelEmblem, champion('Ezreal', 3, ['Heartsteel']), champion('Yone', 4, ['Heartsteel'])];
assert.equal(equipBoardItem(higherSteel, holder, 'bias2', set)[2].bias, 2);
const removedEmblem = withBias.map((unit, index) => index === 2 ? { ...unit, items: [] } : unit);
assert.equal(normalizeBoardEquipment(removedEmblem, set)[2].bias, undefined);

const comp = enrichSet19CompSpecialItems({
  ...SET19_BASELINE_COMPS[0],
  core_units: [
    { ...SET19_BASELINE_COMPS[0].core_units[0], champion_id: 'TFT19_Bard', name: 'Bard', bis_items: ['TFT_Item_RedBuff'] },
    { ...SET19_BASELINE_COMPS[0].core_units[0], champion_id: 'TFT19_Xayah', name: 'Xayah', bis_items: ['TFT_Item_RapidFireCannon'] },
  ],
  board_positioning: [
    { champion_id: 'TFT19_Bard', row: 0, col: 0, items: ['TFT_Item_RedBuff', 'bard-horn'] },
    { champion_id: 'TFT19_Xayah', row: 0, col: 1, items: ['TFT_Item_RapidFireCannon', 'beast-scroll'] },
  ],
});
assert.deepEqual(comp.core_units[0].bis_items, ['DA_SunfireCape', 'DA_Bard19_UniqueItem']);
assert.deepEqual(comp.core_units[1].bis_items, ['DA_RedBuff']);
assert.deepEqual(enrichSet19CompSpecialItems(comp).board_positioning, comp.board_positioning);

const mkStaticChamp = (id: string, range: number, role?: string): StaticEntity => ({
  id,
  set_id: 'TFT19',
  entity_type: 'champion',
  name: id,
  name_en: id,
  icon_url: '',
  cost: 4,
  traits: [],
  stats: { range },
  mechanics: { type: 'standard', ...(role ? { role } : {}) },
});
const tankChamp = mkStaticChamp('TFT19_Tank', 1, 'Tank');
const carryChamp = mkStaticChamp('TFT19_Carry', 4, 'Caster');
const tankHex = findRoleBasedBoardHex(tankChamp, [], []);
const carryHex = findRoleBasedBoardHex(carryChamp, [], []);
assert.ok(tankHex && tankHex.row <= 1, 'Tank defaults to front row');
assert.ok(carryHex && carryHex.row >= 2, 'Ranged carry defaults to back row');
assert.deepEqual(
  findRoleBasedBoardHex(carryChamp, [], [], { row: 1, col: 4 }),
  { row: 1, col: 4 },
  'Explicit unoccupied hex selection is preserved'
);
assert.equal(
  findRoleBasedBoardHex(carryChamp, [{ row: 0, col: 3 }], [], { row: 0, col: 3 })?.row,
  3,
  'Occupied selected hex falls back to backline for ranged carry'
);

console.log('Builder board object checks passed');
