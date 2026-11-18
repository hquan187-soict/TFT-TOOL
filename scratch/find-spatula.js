async function findSpatulaEmblems() {
  const res = await fetch('https://raw.communitydragon.org/latest/cdragon/tft/en_us.json');
  const data = await res.json();
  const set = new Set();
  for (const it of data.items || []) {
    if (it.icon && it.icon.includes('spatula')) {
      const png = it.icon.replace(/\.tex$/, '.png');
      set.add(png);
    }
  }
  console.log('Total unique spatula items in CDragon:', set.size);
  const sample = Array.from(set).slice(0, 30);
  for (const s of sample) {
    console.log(s);
  }
}
findSpatulaEmblems();
