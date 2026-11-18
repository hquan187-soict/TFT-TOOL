async function scanItems() {
  const res = await fetch('https://raw.communitydragon.org/latest/cdragon/tft/en_us.json');
  const data = await res.json();
  const found = {};
  const keywords = ['kda', 'truedamage', 'heartsteel', 'pentakill', 'jazz', 'hyperpop', 'edm', 'renegade', 'slayer', 'arcanist', 'bodyguard', 'juggernaut', 'swiftstriker', 'trickshot', 'beachpop', 'classical', 'rock', 'illbeats', 'gufeng', 'collab', 'manager', 'choreographer', 'encore', 'frontman', 'hitmaker', 'prodigy'];
  for (const it of data.items || []) {
    const api = (it.apiName || '').toLowerCase();
    const name = (it.name || '').toLowerCase();
    for (const kw of keywords) {
      if ((api.includes(kw) || name.includes(kw)) && (api.includes('emblem') || name.includes('emblem') || api.includes('item_'))) {
        if (!found[kw]) found[kw] = [];
        found[kw].push({ apiName: it.apiName, name: it.name, icon: it.icon });
      }
    }
  }
  for (const [kw, items] of Object.entries(found)) {
    console.log(kw, items[0]);
  }
}
scanItems();
