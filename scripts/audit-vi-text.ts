// Run with Playwright on NODE_PATH and a running production server as argv[2].
import { createRequire } from 'node:module';
import dd from '../src/lib/data/generated/ddragon-tft19.json';
import { normalizeEntitySlug } from '../src/lib/adapters/entity-resolver';

// Playwright is an external QA tool, not an app dependency.
interface AuditPage {
  goto(url: string): Promise<{ status(): number } | null>;
  waitForTimeout(ms: number): Promise<void>;
  innerText(selector: string): Promise<string>;
}
const { chromium } = createRequire(import.meta.url)('playwright') as {
  chromium: { launch(options: { channel?: string }): Promise<{
    newPage(options: { viewport: { width: number; height: number } }): Promise<AuditPage>;
    close(): Promise<void>;
  }> };
};
const names = [dd.champions, dd.traits, dd.items, dd.augments]
  .flatMap(group => Object.values(group).map(entry => entry.nameVi))
  .concat(['Fast 9', 'Reroll', 'Top 4', 'AI', 'Collab', 'Tier list', 'Meta', 'BETA', 'Ctrl K']);
const allowed = new RegExp('(?<![\\p{L}\\d])(?:' + [...new Set(names)].filter(Boolean)
  .sort((a, b) => b.length - a.length).map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|') + ')(?![\\p{L}\\d])', 'giu');
const english = /(?<![\p{L}\d])(the|and|with|deals?|damage|gains?|heal|champions?|items?|when|after|every|your|patch|build|loading|error|no data)(?![\p{L}\d])/iu;

async function audit() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 800 } });
    const slug = normalizeEntitySlug(Object.keys(dd.champions)[0], 'unit');
    let count = 0;
    for (const path of ['/', '/tier-list', '/database', '/items', '/builds', '/rewards', '/flex-toc-he',
      '/units/' + slug, '/builds/' + slug]) {
      const response = await page.goto(new URL(path, process.argv[2] || 'http://localhost:3000').href);
      if (response?.status() !== 200) throw new Error(path + ' HTTP ' + response?.status());
      await page.waitForTimeout(800);
      const lines = (await page.innerText('body')).split(/\n/);
      const flags = lines.filter(line => english.test(line.replace(allowed, ' ')));
      count += flags.length;
      console.log(path, flags.length, [...new Set(flags)]);
    }
    console.log('Flagged lines:', count);
    if (count) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
void audit();
