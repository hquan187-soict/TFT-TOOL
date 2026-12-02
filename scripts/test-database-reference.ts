import { previousEquipmentName } from '../src/lib/data/catalog/equipment';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import type { StaticEntity } from '../src/types/tft';
import { matchesCatalogSearch } from '../src/components/database/catalog-search';
import { applyDatabaseReference } from '../src/lib/data/catalog/database-reference';
import { getSet19UnlockConditions, isUnlockableChampion, reconcileSet19ChampionMechanics } from '../src/lib/adapters/set-mechanic';
import { SET19_CHAMPIONS } from '../src/lib/adapters/set19-ground-truth';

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
assert.equal(jazz?.stats.traitEffects?.[0].descriptionVi, '1% Máu và 1% Khuếch Đại Sát Thương.');

const mogulsMail = reference.catalogItems.find((item) => item.name_en === "Mogul's Mail");
assert.deepEqual(mogulsMail?.stats.statBonuses, ['+300 Máu']);
assert.match(mogulsMail?.mechanics.desc_vi ?? '', /3 Máu.*35 cộng dồn.*11 giây/);
assert.equal(mogulsMail?.icon_url, '/item/DA_Artifact_MogulsMail.png');
assert.ok(existsSync(`public${mogulsMail.icon_url}`));

const destiny = reference.catalogAugments.find((augment) => augment.name_en === 'Silver Destiny');
assert.equal(destiny?.mechanics.rarity, 'silver');
assert.deepEqual(destiny?.mechanics.stage_tags, ['2-1']);
assert.deepEqual(destiny?.mechanics.augment_categories, ['other']);
assert.ok(destiny);
const latestAugment: StaticEntity = {
  ...destiny,
  updated_at: '2026-12-03T00:00:00Z',
  mechanics: { ...destiny.mechanics, desc_vi: 'Hiệu ứng cập nhật từ máy chủ.' },
};
const newer = applyDatabaseReference('TFT19', { ...payload, augments: [latestAugment] });
assert.equal(newer.catalogAugments.find(({ id }) => id === destiny.id)?.mechanics.desc_vi, latestAugment.mechanics.desc_vi);
const older = applyDatabaseReference('TFT19', {
  ...payload,
  augments: [{ ...latestAugment, updated_at: '2026-11-30T00:00:00Z' }],
});
assert.equal(older.catalogAugments.find(({ id }) => id === destiny.id)?.mechanics.desc_vi, destiny.mechanics.desc_vi);
assert.ok(reference.catalogAugments.every((augment) => augment.mechanics.desc_en));
assert.ok(reference.catalogAugments.every((augment) => augment.mechanics.desc_vi && augment.icon_url));
for (const augment of reference.catalogAugments) {
  if (augment.icon_url.startsWith('/arguments/')) assert.ok(existsSync(`public${augment.icon_url}`), augment.id);
}

const staleUnlock = { type: 'unlockable', isLocked: true, unlockCondition: 'outdated', desc_vi: 'preserved' } as const;
for (const name of ['Nasus', 'RenataGlasc', 'Galio', 'Syndra']) {
  const champion = SET19_CHAMPIONS.find((unit) => unit.id === `TFT19_${name}`);
  assert.ok(champion);
  const mechanics = reconcileSet19ChampionMechanics(champion, staleUnlock);
  assert.equal(isUnlockableChampion(mechanics), false);
  assert.equal(mechanics.desc_vi, 'preserved');
  assert.ok(!('unlockCondition' in mechanics));
}
const unlocks = getSet19UnlockConditions({
  entities: [{ ...zoe, id: 'TFT19_Mordekaiser', name: 'Mordekaiser', mechanics: staleUnlock }],
});
assert.equal(unlocks.length, 32);
assert.match(unlocks.find((unit) => unit.championId === 'TFT19_Mordekaiser')?.conditionVi ?? '', /9 cấp sao/);
assert.ok(matchesCatalogSearch('zoe, giap dai gia', mogulsMail?.name, mogulsMail?.name_en, previousEquipmentName(mogulsMail?.id ?? '')));
assert.ok(!matchesCatalogSearch('zoe, gnar', mogulsMail?.name, mogulsMail?.name_en, previousEquipmentName(mogulsMail?.id ?? '')));

console.log('Database reference and catalog search checks passed');
