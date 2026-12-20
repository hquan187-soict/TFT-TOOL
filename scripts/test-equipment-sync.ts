import ddragon from '../src/lib/data/generated/ddragon-tft19.json';
import assert from 'node:assert/strict';
import type { BoardUnit } from '../src/types/tft';
import { canEquipBoardItem, equipBoardItem, normalizeBoardEquipment } from '../src/lib/builder/board-objects';
import { decodeBoardState, encodeBoardState } from '../src/lib/builder-codec';
import { equipmentForSet, findSetEquipment } from '../src/lib/data/catalog/equipment';
import { createEntityResolverIndex, resolveItem } from '../src/lib/adapters/entity-resolver';
import { buildDynamicItemRecipes } from '../src/lib/adapters/item-resolver';
import { readFileSync } from 'node:fs';

const item = (id: string) => findSetEquipment('TFT19', id);
assert.equal(equipmentForSet('TFT19', []).length, 152);
assert.equal(item('TFT_Item_RedBuff')?.id, 'DA_SunfireCape');
assert.equal(item('TFT_Item_RapidFireCannon')?.id, 'DA_RedBuff');
assert.equal(item('TFT_Item_StatikkShiv')?.id, 'DA_VoidStaff');
assert.equal(item('TFT_Item_Artifact_StatikkShiv')?.id, 'DA_Artifact_StatikkShiv');
assert.equal(item('TFT19_Item_HeartsteelEmblemItem')?.icon_url, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-item/DA_Heartsteel19_Emblem.png`);
assert.equal(item('bard-horn')?.icon_url, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-item/DA_Bard19_UniqueItem.png`);
assert.equal(item('beast-scroll')?.icon_url, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-item/DA_Heavenscale19_DangerousItem.png`);
assert.equal(item('TFT19_Item_GuFengEmblemItem'), undefined);
const horn = item('bard-horn');
assert(horn);
const staleHorn = { ...horn, name: 'Stale name', icon_url: '/wrong.png' };
const verifiedHorn = {
  ...staleHorn,
  mechanics: { ...horn.mechanics, catalog_source: 'active-set' as const },
  stats: { ...horn.stats, statBonuses: ['+10 Mana'] },
};
assert.equal(equipmentForSet('TFT19', [staleHorn]).find((entry) => entry.id === horn.id)?.name, horn.name);
const syncedHorn = equipmentForSet('TFT19', [verifiedHorn]).find((entry) => entry.id === horn.id);
assert.deepEqual(syncedHorn?.stats.statBonuses, ['+10 Mana']);
assert.equal(syncedHorn?.icon_url, horn.icon_url);
const entries = equipmentForSet('TFT19', []);
const artifacts = entries.filter((entry) => entry.mechanics.category === 'artifact');
assert.equal(artifacts.length, 32);
assert.equal(new Set(artifacts.map((entry) => entry.name)).size, artifacts.length);
assert.equal(new Set(entries.map((entry) => entry.icon_url)).size, entries.length);
for (const entry of entries) {
  // Official Data Dragon art, or a local PNG where Data Dragon has none.
  if (entry.icon_url.startsWith('https://ddragon.leagueoflegends.com/cdn/')) continue;
  assert.match(entry.icon_url, /^\/(item|emblem|rewards)\//, entry.id);
  assert.equal(readFileSync('public' + entry.icon_url).subarray(0, 8).toString('hex'), '89504e470d0a1a0a', entry.id);
}
const index = createEntityResolverIndex([], 'TFT19');
assert.equal(resolveItem('TFT_Item_RedBuff', { index })?.id, 'DA_SunfireCape');
assert.equal(resolveItem('TFT_Item_RapidFireCannon', { index })?.id, 'DA_RedBuff');
assert.equal(resolveItem('TFT19_Item_GuFengEmblemItem', { index }), null);
const recipes = buildDynamicItemRecipes([], { setId: 'TFT19' });
assert.equal(recipes.recipes.length, 55);
assert.equal(recipes.findByPair('RecurveBow', 'RecurveBow')?.id, 'DA_RedBuff');

const unit = (id: string, trait: string, col: number): BoardUnit => ({
  champion_id: id, name: id, row: 0, col, cost: 1, star_level: 2, items: [], icon_url: '', traits: [trait],
});
const steel = ['Kayn', 'Sett', 'Ezreal', "K'Sante", 'Alune'].map((name, col) => unit(name, 'Heartsteel', col));
const guFeng = ['Wukong', 'Xayah', 'Janna', 'LeeSin'].map((name, col) => unit(name, 'Cổ Phong', col));
const b1 = 'TFT19_Heartsteel19_Selector1';
const b2 = 'TFT19_Heartsteel19_Selector2';
const set = 'TFT19';

const emblem = 'DA_Heartsteel19_Emblem';
assert(!canEquipBoardItem(emblem, steel[0], steel, set));
assert(canEquipBoardItem(emblem, guFeng[0], guFeng, set));
const withEmblem = equipBoardItem(guFeng, guFeng[0], emblem, set);
assert(!canEquipBoardItem('TFT19_Item_HeartsteelEmblemItem', withEmblem[0], withEmblem, set));
assert.deepEqual(normalizeBoardEquipment([{ ...steel[0], items: [emblem, 'DA_RedBuff'] }], set)[0].items, ['DA_RedBuff']);
const singer = unit('TFT19_Elise', 'Hát Chính', 0);
assert(!canEquipBoardItem('DA_Frontman19_Emblem', singer, [singer], set));
const sona = unit('TFT19_Sona', 'Producer', 0);
assert(!canEquipBoardItem(emblem, sona, [sona], set, { sonaBand: 'Heartsteel' }));

for (const gear of equipmentForSet(set, [])) {
  assert(!gear.mechanics.desc_vi || gear.mechanics.desc_en, gear.id);
}

assert(!canEquipBoardItem(b1, steel[0], steel.slice(0, 2), set));
assert(canEquipBoardItem(b1, steel[0], steel.slice(0, 3), set));
assert(!canEquipBoardItem(b2, steel[0], steel.slice(0, 4), set));
const marked = equipBoardItem(steel, steel[0], b1, set);
assert.equal(marked[0].bias, 1);
assert.deepEqual(marked[0].items, []);
assert(!canEquipBoardItem(b2, marked[0], marked, set));
assert(canEquipBoardItem(b2, marked[1], marked, set));
assert(!canEquipBoardItem(b1, marked[1], marked, set));
assert.equal(decodeBoardState(encodeBoardState('', marked))?.rawUnits[0].bias, 1);
assert.equal(normalizeBoardEquipment(steel, set, { heartsteelBias: [steel[1].champion_id] })[1].bias, 1);
const full = steel.map((entry, i) => i ? entry : { ...entry, items: ['DA_RedBuff', 'DA_BlueBuff', 'DA_SunfireCape'] });
assert.equal(equipBoardItem(full, full[0], b1, set)[0].items.length, 3);
assert.equal(normalizeBoardEquipment(marked.slice(0, 2), set)[0].bias, undefined);

assert(!canEquipBoardItem('beast-scroll', guFeng[0], guFeng.slice(0, 3), set));
assert(!canEquipBoardItem('beast-scroll', steel[0], guFeng, set));
assert(!canEquipBoardItem('beast-scroll', guFeng[0], [guFeng[0], guFeng[0], guFeng[1], guFeng[2]], set));
const equipped = equipBoardItem(guFeng, guFeng[0], 'beast-scroll', set);
assert.deepEqual(equipped[0].items, ['DA_Heavenscale19_DangerousItem']);
assert(!canEquipBoardItem('heavenly-scroll', equipped[1], equipped, set));
assert.deepEqual(normalizeBoardEquipment(equipped.slice(0, 3), set)[0].items, []);

console.log('Shared equipment and board rules passed');
