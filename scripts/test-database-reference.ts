import { previousEquipmentName } from '../src/lib/data/catalog/equipment';
import assert from 'node:assert/strict';
import type { StaticEntity } from '../src/types/tft';
import { matchesCatalogSearch } from '../src/components/database/catalog-search';
import { applyDatabaseReference } from '../src/lib/data/catalog/database-reference';

const zoe: StaticEntity = {
  id: 'TFT19_Zoe',
  set_id: 'TFT19',
  entity_type: 'champion',
  name: 'Zoe',
  icon_url: '',
  cost: 1,
  traits: [],
  stats: {},
  mechanics: { type: 'standard' },
};
const payload = { champions: [zoe], traits: [], items: [], augments: [] };
const reference = applyDatabaseReference('TFT19', payload);
const nonReference = applyDatabaseReference('TFT18', payload);

assert.equal(reference.traits.length, 49);
assert.equal(reference.catalogItems.length, 152);
assert.equal(reference.catalogAugments.length, 357);
assert.equal(nonReference.referenceVersion, undefined);
assert.deepEqual(nonReference.catalogItems, []);
assert.deepEqual(nonReference.champions[0].stats, {});

const ability = reference.champions[0].stats.ability;
assert.ok(ability && 'description' in ability);
assert.match(ability.description, /470\/705\/1200\/2000/);
assert.equal(reference.champions[0].mechanics.role, 'APCaster');

const jazz = reference.traits.find((trait) => trait.name_en === 'Jazz');
assert.equal(jazz?.stats.traitEffects?.[0].descriptionVi, '1,5% Máu và 1% Khuếch Đại Sát Thương.');

const mogulsMail = reference.catalogItems.find((item) => item.name_en === "Mogul's Mail");
assert.deepEqual(mogulsMail?.stats.statBonuses, ['+300 Máu']);
assert.match(mogulsMail?.mechanics.desc_vi ?? '', /3 Máu.*35 cộng dồn.*11 giây/);
assert.match(mogulsMail?.icon_url ?? '', /^https:\/\/ddragon\.leagueoflegends\.com\//);

const destiny = reference.catalogAugments.find((augment) => augment.name_en === 'Silver Destiny');
assert.equal(destiny?.mechanics.rarity, 'silver');
assert.deepEqual(destiny?.mechanics.stage_tags, ['2-1']);
assert.deepEqual(destiny?.mechanics.augment_categories, ['other']);
assert.ok(reference.catalogAugments.every((augment) => augment.mechanics.desc_en));
assert.ok(matchesCatalogSearch('zoe, giap dai gia', mogulsMail?.name, mogulsMail?.name_en, previousEquipmentName(mogulsMail?.id ?? '')));
assert.ok(!matchesCatalogSearch('zoe, gnar', mogulsMail?.name, mogulsMail?.name_en, previousEquipmentName(mogulsMail?.id ?? '')));

console.log('Database reference and catalog search checks passed');
