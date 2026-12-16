import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { getOfficialArtMeta, officialArt, officialItemByName } from '../src/lib/assets/official-art';
import ddragon from '../src/lib/data/generated/ddragon-tft19.json';
import { SET19_AUGMENT_REWARDS } from '../src/lib/data/set19-augment-rewards';
import { BASE_SET19_REWARD_TABLES, REWARD_ASSETS, SET19_REWARD_POOLS, SET19_REWARD_TABLES } from '../src/lib/data/set19-reward-tables';
import type { ManualOverridesMap } from '../src/lib/data/patches/apply-patch-changes';
import manualOverridesJson from '../src/lib/data/patches/tft19-manual-overrides.json';
import releases from '../src/lib/data/patches/tft19-releases.json';
import type { PatchReleaseFile } from '../src/types/tft';

const twistedFate = SET19_REWARD_TABLES.find((table) => table.id === 'twisted-fate')!;
assert.deepEqual(twistedFate.groups.find((group) => group.titleVi === '4 lá cùng giá')?.rows.map((row) => row.rewards), [
  ['Tướng 4 vàng', 'Tướng 3 vàng'],
  ['6 vàng'],
  ['Trang bị mảnh thành phần ngẫu nhiên'],
]);
assert.deepEqual(twistedFate.groups.find(group => group.titleVi === '5 lá cùng giá')?.rows.map(row => row.rewards), [
  ['Gói Trang Bị Hoàn Chỉnh', '12 vàng'],
  ['Gói Trang Bị Thành Phần', '1 Twisted Fate', '12 vàng'],
  ['Rương Trang Bị May Mắn', '10 vàng'],
]);
assert.deepEqual(
  twistedFate.groups.filter((group) => !/^[45] lá cùng giá$/.test(group.titleVi)),
  BASE_SET19_REWARD_TABLES.find((table) => table.id === 'twisted-fate')!.groups.filter((group) => !/^[45] lá cùng giá$/.test(group.titleVi)),
);

assert.deepEqual(SET19_REWARD_TABLES.map((table) => table.id), [
  'twisted-fate', 'hyperpop', 'true-damage', 'ionic-spark', 'seraphine', 'miss-fortune',
]);
assert.deepEqual(SET19_REWARD_TABLES.map((table) => table.groups.reduce((count, group) => count + group.rows.length, 0)), [29, 21, 42, 2, 13, 8]);

for (const [label, pool] of Object.entries(SET19_REWARD_POOLS)) {
  assert(pool.members.length > 0 && pool.members.length <= pool.total, `${label}: invalid pool size`);
  assert(pool.members.every((member) => member.name && (!member.copies || member.copies > 0)), `${label}: invalid member`);
}

for (const table of SET19_REWARD_TABLES) {
  for (const group of table.groups) {
    assert(group.rows.every((row) => row.rewards.length > 0 && row.rewards.every(Boolean)), `${table.id}: empty reward`);
    assert(group.rows.every((row) => Boolean(row.label) !== Boolean(row.chance)), `${table.id}: expected milestone or chance`);
  }
}

for (const augment of SET19_AUGMENT_REWARDS.filter((entry) => entry.live !== false)) {
  assert(augment.ddIds.length > 0, `${augment.id}: missing Data Dragon IDs`);
  for (const id of augment.ddIds) {
    const meta = getOfficialArtMeta('augment', id);
    assert(meta?.descEn && meta.descVi, `${id}: missing a localized Data Dragon description`);
    assert.equal(meta.ddId, id);
  }
}

const REWARD_SOURCE_IDS = new Set([
  'TFT19_TwistedFate', 'TFT19_Seraphine', 'TFT19_MissFortune',
  'TFT19_Hyperpop', 'TFT19_TrueDamage', 'TFT19_IonicSpark',
  ...SET19_AUGMENT_REWARDS.flatMap((augment) => augment.ddIds),
]);
const manualOverrides: ManualOverridesMap = manualOverridesJson as ManualOverridesMap;
const uncovered = (releases as PatchReleaseFile).releases.flatMap((release) => release.changes).filter((change) => {
  if (!change.entityId || !REWARD_SOURCE_IDS.has(change.entityId)) return false;
  if (!/reward|loot|cashout|hype|drop|orb|chest/i.test(change.statLabelEn)) return false;
  const override = manualOverrides[change.id];
  const ops = Array.isArray(override) ? override : override ? [override] : [];
  return !ops.some((op) => op.target === 'rewardTable' ||
    (op.rewardReviewed?.trim() && !/[\r\n]/.test(op.rewardReviewed)));
});
assert.deepEqual(uncovered.map((change) => change.id), [], 'Review each listed patch change and update its reward table or add rewardReviewed.');

const officialRewardLabels = [
  'Rương Trang Bị May Mắn', 'Ấn Beach Pop', 'Búa Rèn', 'Eternal Pact', '4 Kiếm B.F.',
  'Vương Miện Chiến Thuật', 'Hellfire Hatchet', 'Máy Sao Chép Tướng Tí Hon',
  'Máy Sao Chép Tướng Cỡ Nhỏ', 'Nam Châm Ma Thuật', 'Ấn True Damage', 'Xẻng Vàng',
  'Chảo Vàng', 'Rương Trang Bị Ánh Sáng May Mắn', 'Bàn Tay Công Lý', 'Móng Vuốt Sterak Ánh Sáng',
  'Áo Choàng Thủy Ngân', 'Vô Cực Kiếm Ánh Sáng', 'Găng Đấu Sĩ', 'Bùa Thăng Hoa',
  'Nam Châm Hoàng Kim', 'Bàn Tay Công Lý Ánh Sáng', 'Áo Choàng Bóng Tối Ánh Sáng',
  'Bùa Xanh Ánh Sáng', 'Energetic Charm', 'Passion Charm', 'Joyous Charm', 'Fearless Charm',
  'Găng Đạo Tặc', 'Ngọn Giáo Shojin Ánh Sáng', 'Kiếm Tử Thần Ánh Sáng', 'Nâng Cấp Tuyệt Phẩm',
  'Áo Choàng Chiến Thuật', 'Găng Đạo Tặc Ánh Sáng', 'Vô Cực Lực', 'Nghịch Lý Zhonya',
  'The Indomitable', 'Máy Sao Chép Tướng', 'Vô Cực Kiếm', 'Găng Bảo Thạch', 'Chùy Phản Kích',
  'Rương Trang Bị May Mắn Ánh Sáng', 'Salvager',
];
for (const label of officialRewardLabels) {
  const item = officialItemByName(label.replace(/^\d+\s+/, ''));
  assert(item, `${label}: missing official item`);
  assert.equal(item.url, officialArt('item', item.ddId));
  assert(item.url.startsWith(`https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-item/`));
}
assert.equal(officialItemByName(' NAM CHAM MA-THUAT! ')?.nameEn, 'Item Remover');
assert.equal(officialItemByName('Nam Châm Hoàng Kim')?.nameEn, 'Golden Item Remover');

for (const [pattern, asset] of REWARD_ASSETS) {
  assert(existsSync(`public/rewards/${asset}.png`), `Missing local reward art: ${asset}`);
  for (const item of Object.values(ddragon.items)) {
    assert(!pattern.test(item.nameVi) && !pattern.test(item.nameEn), `${asset} duplicates Data Dragon item ${item.ddId}`);
  }
}

for (const pool of Object.values(SET19_REWARD_POOLS).filter((entry) => entry.kind === 'emblem')) {
  for (const member of pool.members) {
    assert(officialItemByName(`${member.name} Emblem`)?.url, `Missing official emblem for ${member.name}`);
  }
}

console.log('Set 19 reward tables, patch review coverage, and official assets passed');
