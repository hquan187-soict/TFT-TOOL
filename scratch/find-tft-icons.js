async function findIcons() {
  // Let's search CDragon's cdragon/tft/en_us.json or latest cdragon items/champions
  const res = await fetch('https://raw.communitydragon.org/latest/cdragon/tft/en_us.json');
  const data = await res.json();
  const allChamps = [];
  for (const s of Object.values(data.sets || {})) {
    if (s.champions) allChamps.push(...s.champions);
  }
  for (const s of data.setData || []) {
    if (s.champions) allChamps.push(...s.champions);
  }
  
  const searchNames = ['baron', 'smeech', 'tibbers', 'locke', 'mel', 'kobuko', 'lillia'];
  const found = {};
  for (const c of allChamps) {
    const apiName = (c.apiName || '').toLowerCase();
    const charName = (c.characterName || '').toLowerCase();
    for (const name of searchNames) {
      if (apiName.includes(name) || charName.includes(name)) {
        if (!found[name]) found[name] = [];
        found[name].push({ apiName: c.apiName, icon: c.tileIcon || c.squareIcon || c.icon });
      }
    }
  }
  console.log('Found in TFT sets:');
  for (const [k, v] of Object.entries(found)) {
    console.log(k, v[0]);
  }
}
findIcons();
