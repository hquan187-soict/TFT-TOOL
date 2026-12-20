import fs from 'node:fs';
import path from 'node:path';
import type { StaticEntity } from '../src/types/tft';
import {
  buildPatchReleaseFile,
  mergePatchHistory,
  type ParsedPatchArticleResult,
} from '../src/lib/data/patches/parse-patch-notes';
import {
  applyPatchChanges,
  type ManualOverridesMap,
  type PatchableCatalogChampion,
  type PatchableCatalogTrait,
} from '../src/lib/data/patches/apply-patch-changes';
import manualOverridesJson from '../src/lib/data/patches/tft19-manual-overrides.json';
import refChampions from '../src/lib/data/catalog/tft19-pbe-11-18-champions.json';
import refTraits from '../src/lib/data/catalog/tft19-pbe-11-18-traits.json';
import refItems from '../src/lib/data/catalog/tft19-pbe-11-18-items.json';
import refAugments from '../src/lib/data/catalog/tft19-pbe-11-18-augments.json';
import { BASE_SET19_REWARD_TABLES } from '../src/lib/data/set19-reward-tables';

const NEWS_INDEX_URL = 'https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/';
const BASE_ORIGIN = 'https://teamfighttactics.leagueoflegends.com';
const OUTPUT_PATH = path.join(process.cwd(), 'src/lib/data/patches/tft19-releases.json');
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return await res.text();
}

async function discoverSetArticles(setNum = '19'): Promise<Array<{ patchNum: number; url: string }>> {
  const indexHtml = await fetchText(NEWS_INDEX_URL);
  const re = new RegExp(
    `/en-us/news/game-updates/teamfight-tactics-patch-${setNum}-(\\d+)[^"'<\\s]*`,
    'gi'
  );
  const byNum = new Map<number, string>();
  for (const m of indexHtml.matchAll(re)) {
    const patchNum = Number(m[1]);
    if (!Number.isSafeInteger(patchNum)) continue;
    const rawHref = m[0].replace(/\/$/, '');
    if (!byNum.has(patchNum)) {
      byNum.set(patchNum, `${BASE_ORIGIN}${rawHref}`);
    }
  }
  if (!byNum.size) throw new Error(`No Riot articles discovered for set ${setNum}`);
  return Array.from(byNum.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([patchNum, url]) => ({ patchNum, url }));
}

async function main(): Promise<void> {
  const checkMode = process.argv.includes('--check');
  const offlineMode = process.argv.includes('--offline');
  const setNum = (process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19').replace(/\D/g, '') || '19';

  const articles: Array<{ html: string; basePatch: string; sourceUrl: string }> = [];

  if (offlineMode) {
    for (const num of [1, 2]) {
      articles.push({
        html: fs.readFileSync(`scripts/fixtures/tft-patch-${setNum}-${num}.html`, 'utf8'),
        basePatch: `${setNum}.${num}`,
        sourceUrl: `${BASE_ORIGIN}/en-us/news/game-updates/teamfight-tactics-patch-${setNum}-${num}`,
      });
    }
  } else {
    const discovered = await discoverSetArticles(setNum);
    console.log(
      `[Patch Fetch] Discovered ${discovered.length} article(s) for Set ${setNum}: ` +
        discovered.map((d) => `${setNum}.${d.patchNum}`).join(', ')
    );
    for (const art of discovered) {
      const html = await fetchText(art.url);
      articles.push({
        html,
        basePatch: `${setNum}.${art.patchNum}`,
        sourceUrl: art.url,
      });
    }
  }

  const parsed: ParsedPatchArticleResult & { file: ReturnType<typeof buildPatchReleaseFile>['file'] } =
    buildPatchReleaseFile(articles);

  if (!offlineMode && fs.existsSync(OUTPUT_PATH)) {
    parsed.file = mergePatchHistory(JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8')), parsed.file);
    parsed.releases = parsed.file.releases;
  }

  if (parsed.unmappedEntities.length > 0) {
    console.error('[Patch Fetch] Unmapped non-system entity names found:');
    for (const name of parsed.unmappedEntities) {
      console.error(`  - ${name}`);
    }
  }

  if (parsed.unknownStatLabels.length > 0) {
    console.warn('[Patch Fetch] Unknown stat labels (add to STAT_DICT_VI in parse-patch-notes.ts):');
    for (const lbl of parsed.unknownStatLabels) {
      console.warn(`  - ${lbl}`);
    }
  }

  // Evaluate applyStatus against base Set 19 catalog + reward tables
  const applied = applyPatchChanges(
    {
      catalogChampions: refChampions as PatchableCatalogChampion[],
      catalogTraits: refTraits as PatchableCatalogTrait[],
      catalogItems: refItems as StaticEntity[],
      catalogAugments: refAugments as StaticEntity[],
      rewardTables: BASE_SET19_REWARD_TABLES.map((t) => ({ ...t })),
    },
    parsed.file.releases,
    manualOverridesJson as ManualOverridesMap
  );

  for (const rel of parsed.file.releases) {
    for (const ch of rel.changes) {
      ch.applyStatus = applied.statuses[ch.id] ?? ch.applyStatus;
    }
  }

  console.log(
    `[Patch Fetch] Releases: ${parsed.file.releases.map((r) => `${r.label} (${r.changes.length} changes, ${r.bugFixCount} fixes)`).join(' | ')}`
  );
  console.log(
    `[Patch Fetch] Apply summary: currentLabel=${parsed.file.currentLabel}, ` +
      `applied=${applied.appliedCount}, already-applied=${applied.alreadyAppliedCount}, ` +
      `manual=${applied.manualCount}, display-only=${applied.displayOnlyCount}`
  );
  if (applied.unresolvedManualIds.length > 0) {
    console.warn('[Patch Fetch] Unresolved manual changes:', applied.unresolvedManualIds);
  }

  const report = {
    unmappedEntities: parsed.unmappedEntities,
    unknownStatLabels: parsed.unknownStatLabels,
    unresolvedManualIds: applied.unresolvedManualIds,
  };
  fs.writeFileSync('.patch-sync-report.json', JSON.stringify(report, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) {
    for (const [key, values] of Object.entries(report)) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${key}: ${values.join(', ') || 'none'}\n`);
    }
  }
  for (const rel of parsed.releases) {
    if (rel.label === rel.basePatch && Number(rel.label.split('.')[1]) >= 2 && !rel.changes.length) {
      throw new Error(`Riot layout probably changed; parser found no changes in ${rel.sourceUrl}`);
    }
    const missing = rel.changes.filter(c => !c.entityId && parsed.unmappedEntities.includes(c.entityNameEn));
    if (missing.length > rel.changes.length * 0.2) {
      throw new Error(`${rel.label}: over 20% unmapped changes (${missing.length}/${rel.changes.length})`);
    }
  }

  const nextJson = `${JSON.stringify(parsed.file, null, 2)}\n`;
  const prevJson = fs.existsSync(OUTPUT_PATH) ? fs.readFileSync(OUTPUT_PATH, 'utf8').replace(/\r\n/g, '\n') : '';

  if (checkMode) {
    if (nextJson !== prevJson) {
      console.error(`[Patch Fetch] --check FAILED: ${OUTPUT_PATH} is out of date.`);
      process.exit(1);
    }
    console.log(`[Patch Fetch] --check OK: ${OUTPUT_PATH} is up to date.`);
    return;
  }

  if (nextJson === prevJson) {
    console.log(`[Patch Fetch] No changes in ${OUTPUT_PATH}.`);
  } else {
    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, nextJson, 'utf8');
    console.log(`[Patch Fetch] Wrote ${OUTPUT_PATH}.`);
  }
}

main().catch((err) => {
  console.error('[Patch Fetch Fatal]', err);
  process.exit(1);
});
