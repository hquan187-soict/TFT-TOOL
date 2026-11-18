async function getChampIds() {
  const res = await fetch('https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-summary.json');
  const data = await res.json();
  const map = {};
  for (const c of data) {
    if (c.id > 0) {
      map[c.name.toLowerCase()] = { id: c.id, squarePortraitPath: c.squarePortraitPath };
    }
  }
  console.log('Total champions in champion-summary:', Object.keys(map).length);
  // Check specific champions
  const check = ['baron', 'mel', 'locke', 'smeech', 'kobuko', 'tibbers', 'alune', 'yunara', 'lillia', 'annie', 'ziggs', 'zoe', 'xayah', 'rakan', 'sona'];
  for (const name of check) {
    console.log(name, map[name]);
  }
}
getChampIds();
