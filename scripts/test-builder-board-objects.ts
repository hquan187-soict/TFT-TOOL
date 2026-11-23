import assert from 'node:assert/strict';
import { getAdjacentHexes } from '../src/lib/builder/hex-adjacency';
import { canEquipBoardItem, countsTowardTeamSlots, findFreeBoardHex, keepOneGuFengScroll, reconcileBoardObjects, requiredBoardObjects } from '../src/lib/builder/board-objects';
import { enrichSet19CompSpecialItems } from '../src/lib/data/baseline-comps';
import { SET19_BASELINE_COMPS } from '../src/lib/adapters/set19-ground-truth';
import { calculateSet19BoardTraits } from '../src/components/builder/builder-utils';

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
assert(canEquipBoardItem('bard-horn', units[1]));
assert(!canEquipBoardItem('bard-horn', units[0]));
assert(canEquipBoardItem('beast-scroll', { ...units[0], traits: ['Cổ Phong'] }));
assert(!canEquipBoardItem('heavenly-scroll', { ...units[0], traits: ['Cổ Phong'], items: ['beast-scroll'] }));
assert(!canEquipBoardItem('beast-scroll', { ...units[0], traits: ['Cổ Phong'], items: ['heavenly-scroll'] }));
assert(!canEquipBoardItem('heavenly-scroll', { ...units[0], traits: ['Rock'] }));
assert.deepEqual(keepOneGuFengScroll(['A', 'heavenly-scroll', 'beast-scroll']), ['A', 'heavenly-scroll']);

const comp = enrichSet19CompSpecialItems({
  ...SET19_BASELINE_COMPS[0],
  core_units: [
    { ...SET19_BASELINE_COMPS[0].core_units[0], champion_id: 'TFT19_Bard', name: 'Bard', bis_items: ['A', 'B', 'C'] },
    { ...SET19_BASELINE_COMPS[0].core_units[0], champion_id: 'TFT19_Xayah', name: 'Xayah', bis_items: ['A', 'B', 'C'] },
  ],
  board_positioning: [
    { champion_id: 'TFT19_Bard', row: 0, col: 0, items: ['A', 'B', 'C'] },
    { champion_id: 'TFT19_Xayah', row: 0, col: 1, items: ['A', 'B', 'C'] },
  ],
});
assert.deepEqual(comp.core_units[0].bis_items, ['A', 'B', 'bard-horn']);
assert.deepEqual(comp.core_units[1].bis_items, ['A', 'B', 'beast-scroll']);
assert.deepEqual(enrichSet19CompSpecialItems(comp).board_positioning, comp.board_positioning);
console.log('Builder board object checks passed');
