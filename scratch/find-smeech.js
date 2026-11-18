async function findSmeech() {
  const sets = ['13', '14', '15', '16', '17', '18'];
  for (const set of sets) {
    try {
      const res = await fetch(`https://raw.communitydragon.org/latest/cdragon/tft/en_us.json`);
      const data = await res.json();
      for (const [k, v] of Object.entries(data.sets || {})) {
        for (const c of v.champions || []) {
          if (c.name?.toLowerCase().includes('smeech') || c.apiName?.toLowerCase().includes('smeech')) {
            console.log('Found Smeech in sets:', k, c.apiName, c.tileIcon, c.squareIcon, c.icon);
          }
        }
      }
      for (const s of data.setData || []) {
        for (const c of s.champions || []) {
          if (c.name?.toLowerCase().includes('smeech') || c.apiName?.toLowerCase().includes('smeech')) {
            console.log('Found Smeech in setData:', s.mutator, c.apiName, c.tileIcon, c.squareIcon, c.icon);
          }
        }
      }
      break;
    } catch (e) {
      console.log(e);
    }
  }
}
findSmeech();
