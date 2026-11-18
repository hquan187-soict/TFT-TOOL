const fs = require('fs');
const code = fs.readFileSync('src/lib/items.ts', 'utf8');

const urls = Array.from(code.matchAll(/https:\/\/raw\.communitydragon\.org[^\s'",]+/g)).map(m => m[0]);
console.log('Total URLs found in items.ts:', urls.length);

async function checkAll() {
  const failed = [];
  const uniqueUrls = Array.from(new Set(urls));
  for (const u of uniqueUrls) {
    try {
      const res = await fetch(u, { method: 'HEAD' });
      if (res.status !== 200) failed.push({ url: u, status: res.status });
    } catch (e) {
      failed.push({ url: u, error: e.message });
    }
  }
  console.log('Failed URLs in items.ts:', JSON.stringify(failed, null, 2));
}
checkAll();
