import ddragon from '../src/lib/data/generated/ddragon-tft19.json';
import { createRequire } from 'node:module';
/**
 * scripts/test-audit-regressions.ts
 *
 * Automated regression suite locking all P0/P1 security, input validation,
 * rate-limiting, ReDoS, and telemetry data-integrity fixes.
 */

import assert from 'node:assert/strict';
import { attachReferenceGuides } from '../src/lib/meta/attach-reference-guides';
import { composeDailyTierComps, parseDailyTierListRow } from '../src/lib/meta/daily-tier-list';
import { deriveCompTier, resolveCompDisplayTitle } from '../src/components/comps/CompCard';
import { keepUneditedOwnedKeys } from '../src/lib/meta/owned-fields';
import { computeIsSpicy, formatDailyTierListDateLabel } from '../src/components/comps/CompListClient';
import type { DailyTierList, MetaComp } from '../src/types/tft';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { parseChampionTelemetry } from '../src/lib/adapters/champion-ability';
import { createEntityResolverIndex, resolveUnit } from '../src/lib/adapters/entity-resolver';
import { SET19_CHAMPIONS } from '../src/lib/adapters/set19-ground-truth';
import { getSet19UnitArt } from '../src/lib/data/set19-unit-art';
import { getConfiguredPatch, getDisplayPatch } from '../src/lib/config/set';
import { parseAndResolveTftMeta } from '../src/lib/meta/ai-meta-insights';
import { buildCompBoardCode } from '../src/lib/adapters/comp-board';
import { decodeBoardState } from '../src/lib/builder-codec';
import {
  getPublishedRankedMatchCount,
  resolveDataPatch,
  resolveLiveRankedSource,
  type SystemSyncStatusRow,
} from '../src/lib/sync/sync-status';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  verifyAdminRequest,
  verifyAdminSessionToken,
  verifySameOriginCsrf,
} from '../src/lib/security/admin-auth';
import {
  RATE_LIMIT_PRESETS,
  checkRateLimit,
  extractClientIp,
  isRateLimitBlocked,
} from '../src/lib/security/rate-limit';
import { validateRegion, validateRiotId } from '../src/lib/security/validators';
import { MAX_BUILDER_PAYLOAD_BYTES } from '../src/lib/security/validators';
import { isWithinByteLimit } from '../src/lib/security/validators';

function walkFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

async function runTests(): Promise<void> {
  console.log('--- Running Audit Regression Suite ---');
  let passed = 0;

  function pass(label: string): void {
    passed++;
    console.log(`✓ ${passed}. ${label}`);
  }

  const prevAdminSecret = process.env.ADMIN_SECRET_KEY;
  const testSecret = 'regression-suite-admin-secret-at-least-32-chars';
  process.env.ADMIN_SECRET_KEY = testSecret;

  try {
    // 1. Domain-separated Admin Session Token round-trip & tamper rejection
    const token = createAdminSessionToken(testSecret, 300);
    assert.equal(verifyAdminSessionToken(token, testSecret), true);
    assert.equal(verifyAdminSessionToken(`${token}tampered`, testSecret), false);
    assert.equal(verifyAdminSessionToken(token, 'wrong-secret-key-at-least-32-chars'), false);
    assert.equal(verifyAdminSessionToken(createAdminSessionToken(testSecret, -10), testSecret), false);
    pass('Domain-separated Admin Session Token round-trip & tamper/expiry rejection');

    // 2. verifyAdminRequest accepts HTTP-only cookie OR x-admin-key header
    const cookieReq = new NextRequest('https://tft-tool.example/api/admin/tiers', {
      method: 'POST',
      headers: {
        host: 'tft-tool.example',
        origin: 'https://tft-tool.example',
        cookie: `${ADMIN_COOKIE_NAME}=${token}`,
        'x-forwarded-for': '203.0.113.10',
      },
    });
    assert.equal(await verifyAdminRequest(cookieReq), null);

    const headerKeyReq = new NextRequest('https://tft-tool.example/api/admin/tiers', {
      method: 'POST',
      headers: {
        host: 'tft-tool.example',
        origin: 'https://tft-tool.example',
        'x-admin-key': testSecret,
        'x-forwarded-for': '203.0.113.11',
      },
    });
    assert.equal(await verifyAdminRequest(headerKeyReq), null);

    const badKeyReq = new NextRequest('https://tft-tool.example/api/admin/tiers', {
      method: 'GET',
      headers: {
        host: 'tft-tool.example',
        cookie: `${ADMIN_COOKIE_NAME}=invalid.token`,
        'x-forwarded-for': '203.0.113.12',
      },
    });
    const badRes = await verifyAdminRequest(badKeyReq);
    assert.ok(badRes !== null && badRes.status === 401);
    pass('verifyAdminRequest accepts HTTP-only cookie & x-admin-key and rejects invalid credentials');

    // 3. verifySameOriginCsrf prioritizes host over x-forwarded-host and blocks cross-origin
    const validCsrfReq = new NextRequest('https://tft-tool.example/api/admin/tiers', {
      method: 'POST',
      headers: {
        host: 'tft-tool.example',
        'x-forwarded-host': 'evil-proxy.example',
        origin: 'https://tft-tool.example',
      },
    });
    assert.equal(verifySameOriginCsrf(validCsrfReq), true);

    const spoofedForwardedHostReq = new NextRequest('https://tft-tool.example/api/admin/tiers', {
      method: 'POST',
      headers: {
        host: 'tft-tool.example',
        'x-forwarded-host': 'evil-proxy.example',
        origin: 'https://evil-proxy.example',
      },
    });
    assert.equal(verifySameOriginCsrf(spoofedForwardedHostReq), false);
    pass('verifySameOriginCsrf checks host before x-forwarded-host and blocks cross-origin');

    // 4. extractClientIp & isolated adminLockoutBuckets
    assert.equal(
      extractClientIp({
        headers: new Headers({
          'x-forwarded-for': '1.1.1.1, 2.2.2.2',
          'x-vercel-forwarded-for': '198.51.100.4, 198.51.100.9',
        }),
      }),
      '198.51.100.9'
    );
    assert.equal(
      extractClientIp({
        headers: new Headers({
          'x-forwarded-for': '192.0.2.1, 198.51.100.55',
        }),
      }),
      '198.51.100.55'
    );

    const bucketTestReq = new NextRequest('https://tft-tool.example/api/player', {
      method: 'GET',
      headers: { 'x-real-ip': '198.51.100.77' },
    });
    for (let i = 0; i < RATE_LIMIT_PRESETS.playerLookup.limit + 2; i++) {
      await checkRateLimit(bucketTestReq, RATE_LIMIT_PRESETS.playerLookup);
    }
    const adminLockAfterPublicSpam = await isRateLimitBlocked(
      bucketTestReq,
      RATE_LIMIT_PRESETS.adminAuthFail
    );
    assert.equal(adminLockAfterPublicSpam.allowed, true);
    pass('extractClientIp uses trusted rightmost hops & adminLockoutBuckets remain isolated');
  } finally {
    if (prevAdminSecret === undefined) {
      delete process.env.ADMIN_SECRET_KEY;
    } else {
      process.env.ADMIN_SECRET_KEY = prevAdminSecret;
    }
  }

  // 5. Riot ID & Region validation (Unicode + path traversal defense)
  assert.equal(validateRegion('kr'), 'kr');
  assert.equal(validateRegion('invalid_region'), null);
  assert.equal(validateRiotId('Faker', 'KR1').valid, true);
  assert.equal(validateRiotId('PlayerOne', 'VN2').valid, true);
  assert.equal(validateRiotId('Challenger', '한글').valid, true);
  assert.equal(validateRiotId('Tactician', 'Việt').valid, true);
  assert.equal(validateRiotId('Bad', '../123').valid, false);
  assert.equal(validateRiotId('Bad', 'KR?a=1').valid, false);
  assert.equal(validateRiotId('Bad/Name', 'VN2').valid, false);
  assert.equal(validateRiotId('Bad', 'KR#1').valid, false);
  pass('validateRiotId supports Unicode tags and blocks traversal/query characters');

  // 6. Builder URL token ReDoS resistance (<50ms on adversarial 50KB token)
  const builderSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/builder/BuilderClient.tsx'),
    'utf-8'
  );
  assert.ok(
    builderSrc.includes('isWithinByteLimit(clean, MAX_BUILDER_PAYLOAD_BYTES)'),
    'BuilderClient enforces byte limit before regex'
  );
  assert.ok(
    builderSrc.includes('clean.length <= 64 && /^0[12][0-9a-fA-F]{20,30}TFTSet\\d{1,3}$/i.test(clean)'),
    'BuilderClient uses bounded linear Team Planner regex'
  );

  const adversarialToken = '01' + 'a'.repeat(50_000);
  const startMs = performance.now();
  let matched = false;
  if (
    isWithinByteLimit(adversarialToken, MAX_BUILDER_PAYLOAD_BYTES) &&
    adversarialToken.length <= 64
  ) {
    matched = /^0[12][0-9a-fA-F]{20,30}TFTSet\d{1,3}$/i.test(adversarialToken);
  }
  const elapsedMs = performance.now() - startMs;
  assert.equal(matched, false);
  assert.ok(elapsedMs < 50, `Adversarial token check took ${elapsedMs.toFixed(2)}ms (<50ms required)`);
  pass(`Builder token ReDoS guard handles 50KB payload in ${elapsedMs.toFixed(2)}ms`);

  // 7. Non-live /items telemetry returns null instead of fabricated stableHash values
  const itemsPageSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/app/items/page.tsx'),
    'utf-8'
  );
  const craftableItemsSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/items/CraftableItems.tsx'),
    'utf-8'
  );
  assert.equal(itemsPageSrc.includes('stableHash'), false);
  assert.ok(itemsPageSrc.includes('let avgPlacement: number | null = null;'));
  assert.ok(itemsPageSrc.includes('let delta: number | null = null;'));
  assert.ok(craftableItemsSrc.includes('telemetry.isLive && telemetry.delta !== null'));
  pass('Items hub avoids synthetic delta/placement fabrication when live telemetry is absent');

  // 8. Zero client-side admin key persistence/reads (removeItem cleanup allowed) & dead component purge check
  const srcFiles = walkFiles(path.join(process.cwd(), 'src'), new Set(['.ts', '.tsx']));
  const forbiddenStorageAccess =
    /(?:localStorage|sessionStorage)\.(?:getItem|setItem)\(\s*['"](?:tft_admin_key|tft_tier_admin_key)['"]/i;
  for (const filePath of srcFiles) {
    const content = fs.readFileSync(filePath, 'utf-8');
    assert.equal(
      forbiddenStorageAccess.test(content),
      false,
      `Found forbidden admin secret storage read/write in ${filePath}`
    );
  }
  for (const deadRelPath of [
    'src/components/meta/CompCard.tsx',
    'src/components/meta/CompListClient.tsx',
    'src/components/meta/MetaFilterBar.tsx',
    'src/components/meta/TierListClient.tsx',
    'src/components/layout/SettingsModal.tsx',
  ]) {
    assert.equal(
      fs.existsSync(path.join(process.cwd(), deadRelPath)),
      false,
      `Dead file still exists: ${deadRelPath}`
    );
  }
  pass('Zero client-side admin key storage & legacy dead UI files purged');

  // 9. End-to-End Pipeline Integrity (Kaggle <-> GitHub Actions <-> Supabase <-> Vercel)
  const crawlMetaSrc = fs.readFileSync(path.join(process.cwd(), 'scripts/crawl-meta.ts'), 'utf-8');
  assert.equal(
    crawlMetaSrc.includes('TFT18_BASELINE_COMPS'),
    false,
    'crawl-meta.ts must not hardcode TFT18_BASELINE_COMPS in seed mode'
  );
  assert.ok(
    crawlMetaSrc.includes('getBaselineComps(ACTIVE_SET_ID)'),
    'crawl-meta.ts must use set-aware getBaselineComps(ACTIVE_SET_ID)'
  );
  assert.equal(
    crawlMetaSrc.includes('if (isSeedExplicit || isPlaceholderKey)'),
    false,
    'crawl-meta.ts must never auto-seed DB when RIOT_API_KEY is missing/placeholder'
  );

  const yaml = createRequire(import.meta.url)('js-yaml') as { load: (source: string) => unknown };
  const workflow = yaml.load(fs.readFileSync('.github/workflows/sync-live-static.yml', 'utf8')) as {
    jobs: { sync: { needs: string; if: string }; detect: { if: string; steps: Array<{ id?: string; if?: string; run?: string }> } };
  };
  assert.equal(workflow.jobs.sync.needs, 'detect');
  const trustedRepo = "github.repository_id == '1460198448'";
  for (const job of [workflow.jobs.detect, workflow.jobs.sync]) {
    assert.ok(job.if.includes(trustedRepo) && job.if.includes("github.ref == 'refs/heads/main'"));
    assert.doesNotMatch(job.if, /repository\.private/);
  }
  const steps = workflow.jobs.detect.steps;
  const merge = steps.find(step => step.run?.includes('gh pr merge'));
  assert.match(merge?.if ?? '', /steps\.gates\.outputs\.passed == 'true'/);
  assert.match(steps.find(step => step.id === 'gates')?.run ?? '', /npm run typecheck[\s\S]*npm test[\s\S]*passed=true/);
  pass('Live Static Sync checks the generated tree before merging and refreshes main');

  const aiWorkflowSrc = fs.readFileSync(
    path.join(process.cwd(), '.github/workflows/update-tft-meta.yml'),
    'utf-8'
  );
  assert.ok(
    aiWorkflowSrc.includes("format('{0}', github.event.inputs.push_to_supabase)"),
    'update-tft-meta.yml must preserve boolean false on push_to_supabase'
  );
  const meta = yaml.load(aiWorkflowSrc) as {
    jobs: Record<string, { if: string; steps: Array<{ uses?: string; with?: { path?: string } }> }>;
  };
  const train = meta.jobs['train-and-sync-meta'];
  const catalog = meta.jobs['refresh-catalog'];
  for (const job of [train, catalog]) {
    assert.ok(job.if.includes(trustedRepo + " && github.ref == 'refs/heads/main'"));
  }
  assert.match(catalog.if, /github.event_name == 'schedule' \|\| inputs.push_to_supabase/);
  assert.match(train.if, /needs.refresh-catalog.result == 'success'/);
  assert.match(train.if, /!inputs.push_to_supabase && needs.refresh-catalog.result == 'skipped'/);
  assert.match(aiWorkflowSrc, /needs: refresh-catalog/);
  assert.match(aiWorkflowSrc, /checkout@v4[\s\S]*ref: main/);
  assert.match(aiWorkflowSrc, /if: steps.published.outputs.refresh == 'true'[\s\S]*refresh-ranked-cache.ts/);
  const caches = train.steps.filter(step => step.uses?.startsWith('actions/cache/'));
  assert.deepEqual(caches.map(step => step.with?.path), ['checkpoint.gpg', 'checkpoint.gpg']);
  assert.match(aiWorkflowSrc, /cache_prefix=sealed-/);
  assert.doesNotMatch(aiWorkflowSrc, /matches_raw\.jsonl|player_tiers\.json|skipped_match_ids\.txt/);
  assert.ok(aiWorkflowSrc.includes('patch="${CONFIGURED_PATCH:-latest}"'));
  assert.doesNotMatch(aiWorkflowSrc, /outputs\.patch != 'latest'/, 'Auto mode must retain the checkpoint');
  assert.ok(
    aiWorkflowSrc.includes('actions/cache/restore@v4') &&
      aiWorkflowSrc.includes('actions/cache/save@v4'),
    'update-tft-meta.yml must use restore + always-save cache steps'
  );
  assert.ok(aiWorkflowSrc.includes("cron: '0 8,20 * * *'"));
  assert.ok(aiWorkflowSrc.includes("vars.TARGET_MATCHES || '10000'"));
  assert.ok(aiWorkflowSrc.includes("vars.CRAWL_TIME_BUDGET_MIN || '90'"));
  assert.match(aiWorkflowSrc, /runs-on: ubuntu-latest/);
  assert.match(aiWorkflowSrc, /timeout-minutes: 120/);
  assert.ok(
    aiWorkflowSrc.includes('test_meta_pipeline.py'),
    'update-tft-meta.yml must test the Meta AI helpers before publishing'
  );
  assert.equal(
    fs.existsSync(path.join(process.cwd(), '.github/workflows/crawler.yml')),
    false,
    'Legacy crawler.yml must stay deleted (Meta AI is the single ranked-data pipeline)'
  );

  const vercelJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf-8')
  ) as Record<string, unknown>;
  assert.equal(
    'functions' in vercelJson,
    false,
    'vercel.json must not contain fragile functions globs for App Router'
  );
  for (const apiRoute of [
    'src/app/api/admin/tiers/route.ts',
    'src/app/api/admin/riot-key/route.ts',
    'src/app/api/admin/sync-status/route.ts',
    'src/app/api/leaderboard/route.ts',
    'src/app/api/player/route.ts',
  ]) {
    const routeSrc = fs.readFileSync(path.join(process.cwd(), apiRoute), 'utf-8');
    assert.ok(
      routeSrc.includes('export const maxDuration = 30;'),
      `${apiRoute} must export maxDuration = 30`
    );
  }

  const aiMetaPageSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/app/ai-meta/page.tsx'),
    'utf-8'
  );
  assert.ok(
    aiMetaPageSrc.includes('initialRow={initialRow}'),
    '/ai-meta page must SSR-prime initialRow via ISR cache'
  );

  const pySrc = fs.readFileSync(
    path.join(process.cwd(), 'scripts/kaggle/train_meta_v2.py'),
    'utf-8'
  );
  const nbJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'scripts/kaggle/TFT-Meta-AI-v1.ipynb'), 'utf-8')
  ) as { cells: Array<{ cell_type: string; source: string[] }> };
  const nbConcat = nbJson.cells.map((c) => c.source.join('')).join('\n');

  for (const marker of [
    'resolve_riot_api_key',
    'admin_secrets?select=value&key=eq.riot_api_key',
    'MIN_MATCHES_TO_PUBLISH',
    'MIN_MATCHES_TO_TRAIN',
    'SEED_RANK_FLOOR',
    'CRAWLER_KEY_EXPIRED',
  ]) {
    assert.ok(pySrc.includes(marker), `train_meta_v2.py missing ${marker}`);
    assert.ok(nbConcat.includes(marker), `TFT-Meta-AI-v1.ipynb out of sync (missing ${marker})`);
  }
  pass('End-to-end Kaggle / GitHub Actions / Crawler / Vercel / AI-Meta contracts verified');

  const aiSnapshot = {
    id: 1,
    updated_at: '2026-12-02T09:06:55Z',
    data: {
      set_number: 18,
      sample_matches: 2500,
      top_champions: [{ character_id: 'TFT18_Karma', importance: 1 }],
    },
  };
  assert.equal(parseAndResolveTftMeta(aiSnapshot, [], 'TFT19'), null);
  assert.equal(parseAndResolveTftMeta(aiSnapshot, [], 'TFT18')?.units.length, 1);
  const currentSnapshot = {
    ...aiSnapshot,
    data: { set_id: 'TFT19', top_champions: [{ character_id: 'TFT19_Elise', importance: 1 }] },
  };
  assert.equal(parseAndResolveTftMeta(currentSnapshot, [], 'TFT18'), null);
  assert.equal(parseAndResolveTftMeta(currentSnapshot, [], 'TFT19')?.units[0]?.characterId, 'TFT19_Elise');
  pass('AI Meta renders published analysis only for the selected set when snapshot metadata identifies its set');

  const set19Index = createEntityResolverIndex([], 'TFT19');
  const liveIdSnapshot = parseAndResolveTftMeta({ ...aiSnapshot, data: {
    set_id: 'TFT19',
    top_champions: [{ character_id: 'DA_Smeech19', importance: 1 }],
    meta_comps: [{
      name: 'Virtuosos19 Jhin19',
      core_traits: [{ trait_id: 'DA_Virtuosos19', name_vi: 'Virtuosos19', num_units: 4 }],
      core_units: [
        { character_id: 'DA_Jhin19', role: 'carry', avg_star: 2.9, bis_items: [{ item_id: 'TFT_Item_InfinityEdge' }] },
        { character_id: 'DA_Seraphine19_Indie', avg_star: 1.2 },
      ],
    }],
  } }, [], 'TFT19');
  const liveComp = liveIdSnapshot?.metaComps[0];
  assert.ok(liveComp);
  assert.equal(liveComp.name, 'Cổ Điển Jhin');
  assert.equal(liveComp.nameEn, 'Classical Jhin');
  assert.equal(liveComp.coreTraits[0]?.traitId, 'TFT19_Classical');
  assert.deepEqual(liveComp.coreUnits.map((unit) => unit.iconUrl), [`https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-champion/DA_Jhin19.png`, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-champion/DA_Seraphine19_Indie.png`]);
  assert.equal(liveIdSnapshot?.units[0]?.iconUrl, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-champion/DA_Smeech19.png`);
  const board = decodeBoardState(buildCompBoardCode({
    board_positioning: [],
    core_units: liveComp.coreUnits.map((unit) => ({
      champion_id: unit.characterId,
      name: unit.nameVi,
      cost: unit.cost,
      icon_url: unit.iconUrl,
      star_level: unit.starLevel,
      bis_items: unit.bisItems.map((item) => item.itemId),
    })),
  }, liveComp.name, set19Index));
  assert.equal(board?.title, 'Cổ Điển Jhin');
  assert.deepEqual(board?.rawUnits.map((unit) => unit.champion_id), ['TFT19_Jhin', 'TFT19_Seraphine']);
  assert.deepEqual(board?.rawUnits.map((unit) => unit.star_level), [3, 1]);
  assert.equal(board?.rawUnits[0]?.items.length, 1);
  pass('AI Meta resolves live IDs and round-trips the displayed champion roster, stars, and items through the Builder');

  for (const kind of ['icon', 'background'] as const) {
    const paths = new Set(SET19_CHAMPIONS.map(({ id }) => {
      const asset = getSet19UnitArt(id, kind);
      assert.ok(asset, `${id} must have ${kind} art`);
      assert.ok(asset.startsWith('https://ddragon.leagueoflegends.com/cdn/'), `${id} ${kind} must be official Data Dragon art: ${asset}`);
      return asset;
    }));
    assert.equal(paths.size, SET19_CHAMPIONS.length);
  }
  const oldElise = resolveUnit('TFT19_Elise', { index: set19Index });
  assert.ok(oldElise?.entity);
  const liveIndex = createEntityResolverIndex(
    [{ ...oldElise.entity, icon_url: 'https://example.com/old-elise.png' }],
    'TFT19'
  );
  assert.equal(resolveUnit('TFT19_Elise', { index: liveIndex })?.iconUrl, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-champion/DA_Elise19.png`);
  const eliseLegacy = SET19_CHAMPIONS.find(({ id }) => id === 'TFT19_Elise');
  assert.ok(eliseLegacy?.ability);
  assert.equal(parseChampionTelemetry({
    ...oldElise.entity,
    stats: { ...oldElise.entity.stats, ability: { ...eliseLegacy.ability, icon_url: eliseLegacy.icon } },
  }).ability.icon_url, `https://ddragon.leagueoflegends.com/cdn/${ddragon.version}/img/tft-champion/DA_Elise19.png`);
  assert.equal(getSet19UnitArt('DA_18_Elise'), undefined);
  pass('Set 19 official Data Dragon champion art covers the roster and replaces stored portrait URLs');

  assert.equal(getConfiguredPatch('TFT19', ' 19.1 '), '19.1');
  assert.equal(getConfiguredPatch('TFT19', '19.2'), '19.2');
  assert.equal(getConfiguredPatch('TFT19', '19.1 PBE'), getDisplayPatch('TFT19'));
  assert.equal(getConfiguredPatch('TFT19', '18.7'), getDisplayPatch('TFT19'));
  const crawler: SystemSyncStatusRow = {
    job_name: 'riot_meta_crawler',
    active_set_id: 'TFT19',
    detected_patch: '19.1',
    status: 'ok',
    last_success_at: null,
    last_run_at: null,
    updated_at: null,
    summary: { matches_processed: 25 },
  };
  assert.equal(getPublishedRankedMatchCount(crawler, 'TFT19', '19.1'), 25);
  assert.equal(getPublishedRankedMatchCount(crawler, 'TFT19', '19.2'), 0);
  assert.equal(getPublishedRankedMatchCount(crawler, 'TFT18', '19.1'), 0);
  assert.equal(getPublishedRankedMatchCount({ ...crawler, status: 'waiting_for_live_set' }, 'TFT19', '19.1'), 0);
  assert.equal(getPublishedRankedMatchCount({ ...crawler, detected_patch: '19.1 PBE' }, 'TFT19', '19.1'), 0);
  pass('Release patch is set-scoped and ranked counts require matching published crawler data');

  const aiJob: SystemSyncStatusRow = {
    ...crawler,
    job_name: 'tft_meta_ai',
    status: 'error',
    summary: {
      matches_processed: 900,
      published_set_id: 'TFT19',
      published_patch: '19.1',
      published_at: '2026-12-04T08:20:00Z',
    },
  };
  const published = { ...aiJob, last_success_at: '2026-12-04T08:20:00Z' };
  for (const patch of ['19.2B', '19.2C', '19.2D', '19.3']) {
    const job = { ...published, detected_patch: patch, summary: { ...published.summary, published_patch: patch } };
    assert.equal(resolveDataPatch({ ...job, status: 'ok' }, 'TFT19'), patch);
    assert.equal(resolveDataPatch({ ...job, status: 'waiting_for_live_set', detected_patch: '19.4' }, 'TFT19'), patch);
  }
  assert.equal(resolveDataPatch(published, 'TFT19'), '19.1');
  assert.equal(resolveDataPatch({ ...published, status: 'ok' }, 'TFT19'), '19.1');
  assert.equal(resolveDataPatch(published, 'TFT18'), getConfiguredPatch('TFT18'));
  assert.equal(resolveDataPatch({ ...published, summary: {} }, 'TFT19'), getConfiguredPatch('TFT19'));
  // A failed AI run keeps the last published data live; the AI job wins over the legacy crawler
  assert.deepEqual(
    resolveLiveRankedSource({ tft_meta_ai: aiJob, riot_meta_crawler: crawler }, 'TFT19', '19.1'),
    {
      job: 'tft_meta_ai',
      matchCount: 900,
      lastUpdated: '2026-12-04T08:20:00Z',
      regions: [],
      seedRankFloor: null,
    }
  );
  assert.equal(
    resolveLiveRankedSource({ tft_meta_ai: aiJob, riot_meta_crawler: crawler }, 'TFT19', '19.2'),
    null
  );
  assert.equal(
    resolveLiveRankedSource({ tft_meta_ai: { ...aiJob, summary: {} }, riot_meta_crawler: crawler }, 'TFT19', '19.1')?.job,
    'riot_meta_crawler'
  );
  assert.equal(resolveLiveRankedSource(undefined, 'TFT19', '19.1'), null);
  pass('Live ranked source prefers published Meta AI data and survives failed runs');

  {
    const unit = (id: string, isCarry = false) => ({
      champion_id: id, name: id, cost: 4 as const, icon_url: '', star_level: 2 as const, bis_items: [], is_carry: isCarry,
    });
    const baseComp = {
      set_id: 'TFT19', core_traits: [], tier_override: null, custom_name: null, board_positioning: null,
      is_pinned: false, avg_placement: 4, top4_rate: 50, win_rate: 12, games_count: 0, updated_at: '',
    };
    const board = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const refComp = {
      ...baseComp, comp_signature: 'ref', patch: '19.1 PBE',
      core_units: board.map((id, i) => unit(id, i === 0)),
      guide_notes: {
        playstyle: 'Fast 8', vietnamese_tips: ['guide tip'], roll_timing: 'Roll at 8',
        reference: { source: 'TFT Academy', source_url: 'https://example.com/g' },
      },
    } as unknown as MetaComp;
    const aiComp = (sig: string, ids: string[], notes: Record<string, unknown> = {}) => ({
      ...baseComp, comp_signature: sig, patch: '19.1', games_count: 40,
      core_units: ids.map((id, i) => unit(id, i === 0)),
      guide_notes: { playstyle: 'Fast 8', vietnamese_tips: ['ai tip'], live: { source: 'ai_live', owned: { 'guide_notes.vietnamese_tips': 'x' } }, ...notes },
    }) as unknown as MetaComp;
    const [matched, adminEdited, otherCarry] = attachReferenceGuides([
      aiComp('m', ['A', 'B', 'C', 'D', 'E', 'X', 'Y']),
      aiComp('e', ['A', 'B', 'C', 'D', 'E'], { roll_timing: 'Admin roll', vietnamese_tips: ['admin tip'], live: { source: 'ai_live', owned: {} } }),
      aiComp('o', ['Z', 'B', 'C', 'D', 'E', 'F']),
    ], [refComp]);
    assert.equal(matched.guide_notes.roll_timing, 'Roll at 8');
    assert.deepEqual(matched.guide_notes.vietnamese_tips, ['guide tip']);
    assert.equal(matched.guide_notes.reference?.source, 'TFT Academy');
    assert.equal(adminEdited.guide_notes.roll_timing, 'Admin roll');
    assert.deepEqual(adminEdited.guide_notes.vietnamese_tips, ['admin tip']);
    assert.equal(otherCarry.guide_notes.roll_timing, undefined);
    pass('AI comps borrow the matching hand-curated guide without overwriting admin notes');
  }

  {
    const baseComp = (sig: string, overrides: Partial<MetaComp> = {}): MetaComp => ({
      comp_signature: sig,
      set_id: 'TFT19',
      patch: '19.1',
      core_units: [],
      core_traits: [],
      games_count: 100,
      avg_placement: 4.1,
      top4_rate: 55,
      win_rate: 14,
      regions_seen: ['vn2'],
      board_positioning: [],
      guide_notes: { playstyle: 'Fast 8', vietnamese_tips: [] },
      ...overrides,
    });

    const dbS = baseComp('s1', { custom_name: 'Admin Custom S', tier_override: 'S' });
    const peakSnap = baseComp('p1', { custom_name: 'Peak Hidden Gem', tier_override: undefined, games_count: 18, avg_placement: 3.7 });
    const list: DailyTierList = {
      set_id: 'TFT19',
      list_date: '2026-12-04',
      patch: '19.1',
      generated_at: '2026-12-04T03:00:00Z',
      entries: [
        { rank: 1, tier: 'S', comp_signature: 's1', score: 3.9, smoothed_score: 3.9 },
        { rank: 1, tier: 'A', comp_signature: 'missing_a', score: 4.3, smoothed_score: 4.3 },
        {
          rank: 1,
          tier: 'Peak',
          comp_signature: 'p1',
          score: 3.85,
          smoothed_score: 3.85,
          peak: {
            kind: 'hidden_gem',
            status: 'needs_data',
            headline_vi: 'Đội hình ẩn',
            headline_en: 'Hidden gem',
            evidence: {
              boards: 18,
              avg_placement: 3.62,
              bayes_avg_placement: 4.02,
              baseline_avg_placement: 4.5,
              delta: -0.48,
              top4_rate: 66.7,
              win_rate: 22.2,
            },
          },
          comp: peakSnap,
        },
      ],
      context: {
        generated_at: '2026-12-04T03:00:00Z',
        sample_matches: 400,
        window_days: 4,
        sample_regions: ['vn2'],
        seed_rank_floor: 'emerald',
        augments_available: false,
      },
    };

    const composed = composeDailyTierComps(list, [dbS], [dbS]);
    assert.equal(composed.length, 2, 'entry with neither DB row nor snapshot is skipped');
    assert.equal(composed[0].comp_signature, 's1');
    assert.equal(composed[0].custom_name, 'Admin Custom S');
    assert.equal(composed[0].guide_notes.live?.daily_tier, 'S');
    assert.equal(composed[1].comp_signature, 'p1');
    assert.equal(composed[1].games_count, 18);
    assert.equal(composed[1].avg_placement, 3.62);
    assert.equal(composed[1].top4_rate, 66.7);
    assert.equal(composed[1].guide_notes.live?.daily_tier, 'Peak');
    assert.equal(composed[1].guide_notes.live?.peak?.kind, 'hidden_gem');
    pass('composeDailyTierComps keeps admin edits on S/A, applies Peak evidence, preserves order, and skips missing');
  }

  {
    const mk = (overrides: Partial<MetaComp>): MetaComp => ({
      comp_signature: 't',
      set_id: 'TFT19',
      patch: '19.1',
      core_units: [],
      core_traits: [],
      games_count: 80,
      avg_placement: 4.2,
      top4_rate: 52,
      win_rate: 12,
      regions_seen: ['vn2'],
      board_positioning: [],
      guide_notes: { playstyle: 'Fast 8', vietnamese_tips: [] },
      ...overrides,
    });
    // Admin tier_override (not in live.owned) beats daily_tier
    assert.equal(
      deriveCompTier(mk({ tier_override: 'B', guide_notes: { playstyle: 'Fast 8', vietnamese_tips: [], live: { source: 'ai_live', daily_tier: 'S', owned: {} } } })),
      'B'
    );
    // AI-owned tier_override yields to daily_tier
    assert.equal(
      deriveCompTier(mk({ tier_override: 'B', guide_notes: { playstyle: 'Fast 8', vietnamese_tips: [], live: { source: 'ai_live', daily_tier: 'S', owned: { tier_override: 'abc' } } } })),
      'S'
    );
    // daily_tier Peak -> SPECIAL
    assert.equal(
      deriveCompTier(mk({ guide_notes: { playstyle: 'Fast 8', vietnamese_tips: [], live: { source: 'ai_live', daily_tier: 'Peak' } } })),
      'SPECIAL'
    );
    pass('deriveCompTier honors admin tier_override over daily_tier and maps Peak to SPECIAL');
  }

  {
    const parsed = parseDailyTierListRow({
      set_id: 'TFT19',
      list_date: '2026-12-04',
      patch: '19.1',
      generated_at: '2026-12-04T03:00:00Z',
      entries: [
        { rank: 1, tier: 'S', comp_signature: 'valid_s', score: 3.9, smoothed_score: 3.95 },
        { rank: 2, comp_signature: 'missing_tier', score: 4.0, smoothed_score: 4.0 },
        { rank: '1', tier: 'A', comp_signature: 'bad_rank', score: 4.1, smoothed_score: 4.1 },
        { rank: 1, tier: 'Peak', comp_signature: 'peak_no_info', score: 3.8, smoothed_score: 3.8 },
      ],
      context: {},
    });
    assert.ok(parsed);
    assert.equal(parsed.entries.length, 1);
    assert.equal(parsed.entries[0].comp_signature, 'valid_s');
    pass('parseDailyTierListRow drops malformed entries and rejects Peak without peak/comp');
  }

  {
    const mk = (overrides: Partial<MetaComp>): MetaComp => ({
      comp_signature: 'spicy_conflict',
      set_id: 'TFT19',
      patch: '19.1',
      core_units: [],
      core_traits: [],
      games_count: 80,
      avg_placement: 4.0,
      top4_rate: 55,
      win_rate: 14,
      regions_seen: ['vn2'],
      board_positioning: [],
      guide_notes: { playstyle: 'Fast 8', vietnamese_tips: [] },
      ...overrides,
    });
    const aiSpicyDailyS = mk({
      tier_override: 'Spicy',
      guide_notes: {
        playstyle: 'Fast 8',
        vietnamese_tips: [],
        is_spicy: true,
        live: { source: 'ai_live', daily_tier: 'S', owned: { tier_override: 'ai_fp' } },
      },
    });
    assert.equal(deriveCompTier(aiSpicyDailyS), 'S');
    assert.equal(computeIsSpicy(aiSpicyDailyS), false);

    const adminSpicyDailyS = mk({
      tier_override: 'Spicy',
      guide_notes: {
        playstyle: 'Fast 8',
        vietnamese_tips: [],
        is_spicy: true,
        live: { source: 'ai_live', daily_tier: 'S', owned: {} },
      },
    });
    assert.equal(deriveCompTier(adminSpicyDailyS), 'SPECIAL');
    assert.equal(computeIsSpicy(adminSpicyDailyS), true);
    pass('AI-owned Spicy yields to daily S/A while admin-edited Spicy stays SPECIAL');
  }

  {
    assert.equal(formatDailyTierListDateLabel('2026-12-04T20:15:00Z', 'vi'), 'Bảng xếp hạng ngày 05/12');
    assert.equal(formatDailyTierListDateLabel('2026-12-04T20:15:00Z', 'en'), 'Daily tier list 05/12');
    pass('formatDailyTierListDateLabel converts UTC timestamp to Asia/Ho_Chi_Minh date');
  }

  {
    const titleIndex = createEntityResolverIndex(undefined, 'TFT19');
    const aiNamed = {
      comp_signature: 'title-test',
      custom_name: 'Virtuosos19 Vladimir19',
      core_units: [
        { champion_id: 'DA_Vladimir19', name: 'Vladimir19', cost: 4, star_level: 2, is_carry: true, bis_items: [] },
        { champion_id: 'DA_Jhin19', name: 'Jhin19', cost: 4, star_level: 2, is_carry: false, bis_items: [] },
      ],
      core_traits: [{ trait_id: 'DA_Virtuosos19', name: 'Virtuosos19', count: 4, style: 'silver' }],
      guide_notes: {
        playstyle: 'Fast 8',
        vietnamese_tips: [],
        custom_name_en: 'Virtuosos19 Vladimir19',
        live: { source: 'ai_live', owned: { custom_name: 'x', 'guide_notes.custom_name_en': 'y' } },
      },
    } as unknown as MetaComp;
    const vi = resolveCompDisplayTitle(aiNamed, titleIndex, 'vi');
    const en = resolveCompDisplayTitle(aiNamed, titleIndex, 'en');
    assert.ok(!/19/.test(vi) && !/19/.test(en), `set digits leaked: ${vi} | ${en}`);
    assert.ok(vi.includes('Cổ Điển') && vi.includes('Vladimir'), vi);
    assert.ok(en.includes('Classical'), en);
    const adminNamed = { ...aiNamed, custom_name: 'Vlad Cổ Điển', guide_notes: { ...aiNamed.guide_notes, live: { owned: {} } } } as MetaComp;
    assert.equal(resolveCompDisplayTitle(adminNamed, titleIndex, 'vi'), 'Vlad Cổ Điển');
    pass('AI-owned raw-ID comp names fall back to resolver titles; admin names still win');
  }

  {
    const owned = { custom_name: 'a', tier_override: 'b', board_positioning: 'c', 'guide_notes.custom_name_en': 'd' };
    const before = {
      custom_name: 'AI', tier_override: null,
      board_positioning: [{ row: 1, col: 2, unit_id: 'X' }],
      guide_notes: { custom_name_en: 'AI en' },
    };
    const after = {
      ...before,
      custom_name: 'Admin',
      board_positioning: [{ unit_id: 'X', col: 2, row: 1 }],
      guide_notes: { custom_name_en: 'AI en' },
    };
    assert.deepEqual(keepUneditedOwnedKeys(owned, before, after), { tier_override: 'b', board_positioning: 'c', 'guide_notes.custom_name_en': 'd' });
    pass('keepUneditedOwnedKeys drops only fields the admin changed (key order ignored)');
  }

  console.log(`\nAudit Regression Suite PASSED: ${passed} invariants verified.`);
}

runTests().catch((err) => {
  console.error('[Audit Regression Suite FAILED]', err);
  process.exit(1);
});
