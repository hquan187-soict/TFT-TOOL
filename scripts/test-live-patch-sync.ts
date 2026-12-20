/**
 * Live patch sync regression suite: official patch-notes parsing (19.1 → 19.1B → 19.1C),
 * patch application into every numeric export the UI reads, Data Dragon art coverage,
 * and display vs data patch labels. Runs offline against the committed article fixture.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseTftMatchSetAndPatch } from '../src/lib/riot/client';
import { buildPatchReleaseFile, mergePatchHistory, translateStatLabelVi } from '../src/lib/data/patches/parse-patch-notes';
import { applyPatchChanges, type ManualOverridesMap } from '../src/lib/data/patches/apply-patch-changes';
import manualOverrides from '../src/lib/data/patches/tft19-manual-overrides.json';
import releasesJson from '../src/lib/data/patches/tft19-releases.json';
import ddragon from '../src/lib/data/generated/ddragon-tft19.json';
import { officialRankArt } from '../src/lib/assets/official-art';
import {
  SET19_CHAMPIONS,
  SET19_GROUND_TRUTH_PATCH_SUMMARY,
} from '../src/lib/adapters/set19-ground-truth';
import {
  PATCHED_SET19_CATALOG_AUGMENTS,
  PATCHED_SET19_CATALOG_TRAITS,
  SET19_CATALOG_PATCH_SUMMARY,
} from '../src/lib/data/catalog/patched-catalog';
import { equipmentForSet, findSetEquipment } from '../src/lib/data/catalog/equipment';
import { getConfiguredPatch, getDisplayPatch, getPatchReleases } from '../src/lib/config/set';
import type { PatchReleaseFile } from '../src/types/tft';

const pass = (msg: string) => console.log(`✓ ${msg}`);

for (const tier of ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Diamond', 'Master', 'Grandmaster', 'Challenger', 'Provisional'] as const) {
  const key = tier === 'Provisional' ? 'UNRANKED' : (tier.toUpperCase() as Uppercase<typeof tier>);
  assert.equal(officialRankArt(key), `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-regalia/${tier}.png`);
}
pass('Official Data Dragon art for all ranked tiers and Provisional');

// 1. Release history parsed from the official article
const html = fs.readFileSync(path.join(process.cwd(), 'scripts/fixtures/tft-patch-19-1.html'), 'utf8');
const parsed = buildPatchReleaseFile([
  { html, basePatch: '19.1', sourceUrl: 'https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-1' },
]);
assert.deepEqual(parsed.file.releases.map((r) => r.label), ['19.1', '19.1B', '19.1C']);
assert.deepEqual(parsed.file.releases.map((r) => r.publishedDate), ['2026-12-01', '2026-12-02', '2026-12-08']);
assert.equal(parsed.file.currentLabel, '19.1C');
// Dec 7 shipped bug fixes only, so it folds into 19.1B instead of taking a letter.
assert.ok(parsed.file.releases[1].bugFixCount > 7, 'Dec 7 bug fixes fold into 19.1B');
assert.deepEqual(parsed.unmappedEntities, []);
const committed = releasesJson as PatchReleaseFile;
const fixture2 = buildPatchReleaseFile([{
  html: fs.readFileSync('scripts/fixtures/tft-patch-19-2.html', 'utf8'),
  basePatch: '19.2',
  sourceUrl: 'https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2',
}]);
assert.deepEqual([...parsed.unknownStatLabels, ...fixture2.unknownStatLabels], []);
assert.equal(translateStatLabelVi('Future Stat Damage'), 'Future Stat Damage');
const tokens = (value: string) => (value.match(/\d+(?:\.\d+)?%?(?:\/\d+(?:\.\d+)?%?)*|…|@[^@]+@/g) ?? []).sort();
for (const { id, ability } of SET19_CHAMPIONS) {
  assert.ok(ability?.description && ability.description_en, id);
  assert.notEqual(ability.description, ability.description_en, id);
  assert.deepEqual(tokens(ability.description), tokens(ability.description_en), id);
}
const release = fixture2.releases[0];
assert.ok(release.changes.length >= 60 && release.bugFixCount >= 30);
const mid = fixture2.releases[1];
assert.equal(mid.publishedDate, '2026-12-18');
assert.equal(mid.bugFixCount, 3);
assert.deepEqual(mid.changes.map(c => [c.entityNameEn, c.after]), [
  ['Annie', '300/350/475 AP'], ['Jax', '190/285/450 AP'],
]);
// Riot edits the existing article in reverse date order, including after New Year.
const datedUpdate = (date: string) =>
  `<div data-testid="character-change-0"><p data-testid="character-ability-title">${date}</p></div>` +
  '<div data-testid="character-change-1"><p data-testid="character-ability-title">2-COST UNITS</p>' +
  '<div data-testid="rich-text-html"><ul><li>Annie Shield: 300/350/475 AP → 300/350/470 AP</li></ul></div></div>';
const updated = fs.readFileSync('scripts/fixtures/tft-patch-19-2.html', 'utf8')
  .replace('id="MID-PATCH UPDATES">', `id="MID-PATCH UPDATES">${datedUpdate('January 2nd')}${datedUpdate('December 22nd')}`);
const future = buildPatchReleaseFile([
  { html: '<time datetime="2027-01-07"></time>', basePatch: '19.3', sourceUrl: 'next' },
  { html: updated, basePatch: '19.2', sourceUrl: 'current' },
]).file;
assert.deepEqual(future.releases.map(r => [r.label, r.publishedDate]), [
  ['19.2', '2026-12-15'], ['19.2B', '2026-12-18'], ['19.2C', '2026-12-22'],
  ['19.2D', '2027-01-02'], ['19.3', '2027-01-07'],
]);
const history = { ...fixture2.file, releases: [...parsed.releases, ...fixture2.releases] };
const merged = mergePatchHistory(history, future);
assert.equal(merged.currentLabel, '19.3');
assert.deepEqual(merged.releases.slice(0, 3), parsed.releases);
assert.throws(() => mergePatchHistory(merged, fixture2.file), /omitted/);
assert.throws(() => mergePatchHistory(history, { ...fixture2.file, releases: [release] }), /missing/);
assert.throws(() => buildPatchReleaseFile([{ html: '', basePatch: '19.3', sourceUrl: '' }]), /publication date/);
pass('Mid-patches, year rollover, archive preservation and rollback protection');

const masked = { tft_set_number: 19, game_version: 'TFT Unreal Version ?.?.?.?' };
const matchPatch = (day: string, game_version = masked.game_version) =>
  parseTftMatchSetAndPatch({ ...masked, game_version, game_datetime: Date.parse(day) }).parsedPatch;
assert.equal(matchPatch('2026-12-14'), '19.1C');
assert.equal(matchPatch('2026-12-15'), undefined);
assert.equal(matchPatch('2026-12-17'), '19.2');
assert.equal(matchPatch('2026-12-18'), undefined);
assert.equal(matchPatch('2026-12-19'), '19.2B');
assert.equal(matchPatch('2026-12-19', '19.2.0'), '19.2B');
assert.equal(matchPatch('2026-12-19', 'Version 16.24.0'), undefined);
assert.equal(parseTftMatchSetAndPatch(masked).parsedPatch, undefined);

const fixtures = [...parsed.releases, ...fixture2.releases];
assert.deepEqual(fixtures.map(r => r.label), ['19.1', '19.1B', '19.1C', '19.2', '19.2B']);
for (const [index, expected] of fixtures.entries()) {
  const actual = committed.releases[index];
  // The fetch script evaluates application status after parsing. Later fixes can increase the count.
  assert.ok(actual.bugFixCount >= expected.bugFixCount);
  assert.deepEqual({ ...actual, bugFixCount: expected.bugFixCount,
    changes: actual.changes.map((c, i) => ({ ...c, applyStatus: expected.changes[i]?.applyStatus })),
  }, expected);
}
for (const [name, stat, before, after, category, cost] of [
  ['Arcanist', '6-Piece Teamwide AP', '30%', '35%', 'trait'],
  ['Lillia', 'Heal', '305/375/575/775 AP', '330/400/600/800 AP', 'champion', 1],
  ['Varus', 'Base mana', '30/70', '30/65', 'champion'],
  ["Nashor's Tooth", 'AS', '10%', '15%', 'item'],
  ['Rapid Firecannon', 'Damage amp', '5%', '8%', 'item'],
  ['True Damage', 'B-Side: Penalty on Loss', '20%', '10%', 'trait'],
  ['Garen', 'Heal', '2400 AP', '1500 AP', 'champion'],
] as const) {
  assert.ok(release.changes.some(c => c.entityNameEn === name && c.statLabelEn === stat &&
    c.before === before && c.after === after && c.category === category && (!cost || c.unitCost === cost)), name);
}
for (const change of release.changes) {
  assert.doesNotMatch(change.entityNameEn, /^(Champions|4 Cost|Three-star [45]-costs|Crest & Crown Augments|Champion Augments|Prismatic Quests|New Augments|Augments|Gold Outputs)$/i);
  assert.doesNotMatch(JSON.stringify(change), />>/);
  if (!change.entityId) assert.equal(change.applyStatus, 'display-only');
}
pass('Both official layouts and the 19.2 change groups');

// 2. Both line formats and system rows
const all = parsed.file.releases.flatMap((r) => r.changes);
const find = (entityId: string | null, label: RegExp) =>
  all.find((c) => c.entityId === entityId && label.test(c.statLabelEn));
const illaoi = find('TFT19_Illaoi', /Base Fame Per Cast/);
assert.equal(illaoi?.before, '2');
assert.equal(illaoi?.after, '3');
const seraphine = find('TFT19_Seraphine', /3-star Ability Damage/);
assert.match(seraphine?.before ?? '', /^1240/);
assert.match(seraphine?.after ?? '', /^1160/);
assert.ok(all.some((c) => c.category === 'system' && /Collab/i.test(c.entityNameEn + c.statLabelEn)));
assert.equal(find('TFT19_Garen', /Shield Amount/)?.direction, 'nerf');
assert.equal(find('TFT19_Aphelios', /^Mana/)?.direction, 'nerf');
assert.equal(find('TFT19_Sona', /Total Mana/)?.direction, 'nerf');
pass('Nested and flat change lines, system rows, and buff/nerf direction');

// 3. Patched values reach the exports every page imports
const champ = (id: string) => {
  const c = SET19_CHAMPIONS.find((x) => x.id === id);
  assert.ok(c?.ability, id);
  return `${c.ability.description_en} ${(c.ability.scaling ?? []).map((s) => s.values).join(' | ')}`;
};
// Only assert the last published value for a stat. A later balance change supersedes the fixture.
for (const change of mid.changes) {
  const latest = committed.releases.flatMap(r => r.changes)
    .filter(row => row.entityId === change.entityId && row.statLabelEn === change.statLabelEn).at(-1);
  const ability = SET19_CHAMPIONS.find(c => c.id === change.entityId)?.ability;
  assert.ok(ability && latest);
  const values = latest.after.split(' ')[0];
  for (const text of [ability.description, ability.description_en]) {
    assert.ok(text?.includes(values), latest.id);
    assert.ok(text?.includes(`: ${values.split('/')[1]} [${values}`), latest.id);
  }
  assert.ok(ability.scaling?.some(row => row.values.replace(/ /g, '') === values), latest.id);
}
const champStat = (id: string) => SET19_CHAMPIONS.find((x) => x.id === id)?.stats;
assert.match(champ('TFT19_Seraphine'), /520\/780\/1150/);
assert.match(champ('TFT19_Ahri'), /27 \/ 40/);
assert.equal(champStat('TFT19_Sona')?.maxMana, 240);
assert.match(champ('TFT19_Yone'), /235 \/ 350/); // 19.1B 185/280 → 200/300, then 19.1C → 235/350
assert.match(champ('TFT19_Illaoi'), /gains 3 Fame/);
assert.match(champ('TFT19_Illaoi'), /\b175\b/);
assert.match(champ('TFT19_KaiSa'), /35\/53\/85/);
assert.match(champ('TFT19_Vayne'), /40%/);
assert.equal(champStat('TFT19_LeeSin')?.hp, 1300);
assert.match(champ('TFT19_LeeSin'), /200 \/ 320/);
assert.match(champ('TFT19_Smeech'), /225\/350\/4000/);
assert.match(champ('TFT19_Smeech'), /215\/330\/2600/);
assert.match(champ('TFT19_Aphelios'), /9\/14\/200/);
assert.match(champ('TFT19_NgoKhong'), /508\/608\/2108/);

const traitEffects = (id: string) =>
  JSON.stringify(PATCHED_SET19_CATALOG_TRAITS.find((t) => t.id === id)?.stats.traitEffects ?? []);
assert.match(traitEffects('TFT19_Illbeats'), /16 Decibel/);
assert.match(traitEffects('TFT19_Illbeats'), /mạnh hơn 50%/);
assert.doesNotMatch(traitEffects('TFT19_Illbeats'), /65%/);
assert.match(traitEffects('TFT19_Pentakill'), /35% SMCK/);
assert.match(traitEffects('TFT19_Pentakill'), /40% SMCK/);
assert.match(traitEffects('TFT19_KDA'), /8% less Mana/);

assert.match(findSetEquipment('TFT19', 'TFT19_Item_ProdigyEmblemItem')?.mechanics.desc_en ?? '', /each 15 Mana/);
const collector = equipmentForSet('TFT19', []).find((e) => e.id === 'DA_Artifact_GoldCollector');
assert.match(collector?.mechanics.desc_en ?? '', /25% chance/);
const lifeguard = PATCHED_SET19_CATALOG_AUGMENTS.find((a) => a.id === 'DA_Renekton19_HeroAugment');
assert.match(lifeguard?.mechanics.desc_en ?? '', /9% AD per second/);
pass('19.1B and 19.1C numbers reach champions, traits, items, and augments');

// 4. Every change is resolved, and applying twice equals applying once
for (const summary of [SET19_GROUND_TRUTH_PATCH_SUMMARY, SET19_CATALOG_PATCH_SUMMARY]) {
  assert.ok(summary.unresolvedManualIds.every(id => !id.startsWith('19.1')), summary.unresolvedManualIds.join(', '));
  assert.equal(summary.currentLabel, committed.currentLabel);
}
const once = applyPatchChanges(
  { catalogTraits: PATCHED_SET19_CATALOG_TRAITS.map((t) => structuredClone(t)) },
  committed.releases,
  manualOverrides as ManualOverridesMap
);
assert.equal(once.appliedCount, 0, 'already-patched traits must not change again');
assert.ok(once.unresolvedManualIds.every(id => !id.startsWith('19.1')));
pass('No unresolved launch changes; applying an already-patched dataset is a no-op');

// 5. Official Data Dragon art
const champions = Object.values(ddragon.champions);
assert.equal(champions.length, 94);
for (const c of SET19_CHAMPIONS) {
  const dd = ddragon.champions[c.id as keyof typeof ddragon.champions];
  assert.ok(dd, `${c.id} has Data Dragon art`);
  assert.equal(dd.cost, c.cost, `${c.id} cost`);
}
assert.ok(Object.values(ddragon.items).some((i) => i.ddId === 'DA_Bard19_UniqueItem'), "Bard's horn");
for (const emblemId of ['DA_Heartsteel19_Emblem', 'DA_Oceansong19_Emblem', 'DA_KDA19_Emblem']) {
  assert.ok(Object.values(ddragon.items).some((i) => i.ddId === emblemId), emblemId);
}
assert.match(ddragon.version, /^\d+\.\d+\.\d+$/);
pass('Data Dragon covers 94/94 champions with matching costs, emblems, and Bard\'s horn');

// 6. Display vs data patch
const previous = process.env.CURRENT_PATCH;
process.env.CURRENT_PATCH = '19.1';
assert.equal(getDisplayPatch('TFT19'), committed.currentLabel);
assert.equal(getConfiguredPatch('TFT19', '19.1C'), '19.1C');
assert.equal(getConfiguredPatch('TFT19'), '19.1');
delete process.env.CURRENT_PATCH;
assert.equal(getConfiguredPatch('TFT19'), committed.currentLabel);
if (previous !== undefined) process.env.CURRENT_PATCH = previous;
assert.deepEqual(getPatchReleases('TFT18'), []);
pass('Display patch follows releases');

console.log('Live patch sync checks passed');
