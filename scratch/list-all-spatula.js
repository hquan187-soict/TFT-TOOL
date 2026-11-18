async function listAllSpatula() {
  const res = await fetch('https://raw.communitydragon.org/latest/cdragon/tft/en_us.json');
  const data = await res.json();
  const map = {};
  for (const it of data.items || []) {
    if (it.icon && it.icon.includes('spatula')) {
      const png = 'https://raw.communitydragon.org/latest/game/' + it.icon.toLowerCase().replace(/\.tex$/, '.png');
      map[it.name] = { apiName: it.apiName, url: png };
    }
  }
  console.log('Total named spatula items:', Object.keys(map).length);
  for (const [k, v] of Object.entries(map)) {
    if (k.toLowerCase().includes('emblem')) {
      console.log(k, '=>', v.url);
    }
  }
}
listAllSpatula();
