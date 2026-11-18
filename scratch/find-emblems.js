async function checkEmblems() {
  const res = await fetch('https://raw.communitydragon.org/latest/cdragon/tft/en_us.json');
  const data = await res.json();
  const emblems = [];
  for (const it of data.items || []) {
    if (it.name?.includes('Emblem') || it.apiName?.toLowerCase().includes('emblem') || it.apiName?.toLowerCase().includes('tactician')) {
      emblems.push({ apiName: it.apiName, name: it.name, icon: it.icon });
    }
  }
  console.log('Total emblem-like items:', emblems.length);
  // Look for tactician items
  for (const it of emblems) {
    if (it.name?.toLowerCase().includes('tactician') || it.name?.toLowerCase().includes('crown') || it.name?.toLowerCase().includes('cape') || it.name?.toLowerCase().includes('shield')) {
      console.log('Tactician item:', it.apiName, it.name, it.icon);
    }
  }
}
checkEmblems();
