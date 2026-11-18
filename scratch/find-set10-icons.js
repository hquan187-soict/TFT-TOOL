async function findSet10Icons() {
  const res = await fetch('https://raw.communitydragon.org/latest/cdragon/tft/en_us.json');
  const data = await res.json();
  const set10 = data.sets?.['10'] || data.setData?.find(s => s.mutator === 'TFTSet10');
  if (set10) {
    console.log('Set 10 traits:');
    for (const t of set10.traits || []) {
      console.log(t.name, t.apiName, t.icon);
    }
  } else {
    console.log('Set 10 not found in sets/setData directly, scanning all items/traits');
  }
}
findSet10Icons();
