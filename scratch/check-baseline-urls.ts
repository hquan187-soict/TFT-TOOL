import { TFT18_BASELINE_COMPS } from '../src/lib/data/baseline-comps';

async function main() {
  const urls = new Set<string>();
  for (const comp of TFT18_BASELINE_COMPS) {
    for (const unit of comp.core_units) {
      if (unit.icon_url) urls.add(unit.icon_url);
      for (const item of unit.bis_items || []) {
        if (item) urls.add(item);
      }
    }
    for (const b of comp.board_positioning) {
      if (b.champion_icon) urls.add(b.champion_icon);
      for (const item of b.items || []) {
        if (item) urls.add(item);
      }
    }
  }

  console.log(`Checking ${urls.size} unique URLs in baseline-comps.ts...`);
  const failed: string[] = [];
  for (const url of urls) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.status !== 200) {
        console.error(`FAILED (${res.status}): ${url}`);
        failed.push(url);
      }
    } catch (e: any) {
      console.error(`ERR: ${url} - ${e.message}`);
      failed.push(url);
    }
  }

  if (failed.length === 0) {
    console.log('ALL URLs in baseline-comps.ts are HTTP 200 OK!');
  } else {
    console.log(`Found ${failed.length} broken URLs in baseline-comps.ts:`, failed);
  }
}

main();
