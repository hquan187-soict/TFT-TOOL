import assert from 'node:assert/strict';
import { SET19_REWARD_POOLS, SET19_REWARD_TABLES } from '../src/lib/data/set19-reward-tables';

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

console.log('Set 19 reward table structure passed');
