
import assert from 'node:assert/strict';
import { loadEnvConfig } from '@next/env';
import { createClient } from '@supabase/supabase-js';
import { ACTIVE_SET_ID, getDisplayPatch } from '../src/lib/config/set';
import { TOTALS_ID } from '../src/lib/champion-builds/merge';
import type { ChampionBuildDailyRow } from '../src/types/tft';

async function main() {
  loadEnvConfig(process.cwd());
  const set = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || ACTIVE_SET_ID;
  const patch = process.argv[2] || getDisplayPatch(set);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  assert(url && key, 'Set the public Supabase URL and anon/publishable key.');
  const client = createClient(url, key, { auth: { persistSession: false } });
  const rows: ChampionBuildDailyRow[] = [];
  const championIds = new Set<string>();
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await client.from('champion_build_daily').select('*').eq('set_id', set)
      .eq('patch_label', patch).order('stat_date').order('rank_band').order('champion_id').range(offset, offset + 99);
    if (error) throw new Error(error.message);
    rows.push(...(data as ChampionBuildDailyRow[]));
    if (data.length < 100) break;
  }
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from('static_entities').select('id').eq('set_id', set)
      .eq('entity_type', 'champion').order('id').range(offset, offset + 499);
    if (error) throw new Error(error.message);
    data.forEach(row => championIds.add(row.id));
    if (data.length < 500) break;
  }

  const units = rows.filter(row => row.champion_id !== TOTALS_ID);
  const totals = rows.filter(row => row.champion_id === TOTALS_ID);
  const ratio = units.reduce((sum, row) => sum + row.instances, 0) /
    totals.reduce((sum, row) => sum + row.instances, 0);
  const checks = [
    { name: 'Scope has data (' + set + ' ' + patch + ')', pass: units.length > 0 && totals.length > 0 },
    { name: 'Star counts sum to instances', pass: units.every(row =>
      Object.values(row.stars).reduce((sum, [n]) => sum + n, 0) === row.instances) },
    { name: 'Full build counts sum to instances', pass: units.every(row =>
      row.builds.reduce((sum, [, , n]) => sum + n, 0) === row.instances) },
    { name: 'Eight final boards per match', pass: totals.every(row => row.instances === row.matches * 8) },
    { name: 'Instances per board in [6, 10]', pass: ratio >= 6 && ratio <= 10 },
    { name: 'Champion IDs resolve', pass: units.every(row => championIds.has(row.champion_id)) },
    { name: 'No negative counts', pass: rows.every(row =>
      [row.instances, row.matches, row.sum_place, row.top4, row.top1, ...Object.values(row.stars).flat(),
        ...row.builds.flatMap(build => build.slice(2)), ...row.items.flatMap(item => item.slice(3))]
        .every(value => Number.isInteger(value) && Number(value) >= 0)) },
  ];
  console.table(checks.map(({ name, pass }) => ({ check: name, result: pass ? 'PASS' : 'FAIL' })));
  if (checks.some(check => !check.pass)) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
