async function main() {
  const url = 'https://raw.communitydragon.org/latest/cdragon/tft/en_us.json';
  console.log('Fetching en_us.json...');
  const res = await fetch(url);
  const data = await res.json();

  const set18 = data.setData?.find((s: any) => s.number === 18 || s.mutator?.includes('18'));
  console.log('Set 18 mutator:', set18?.mutator);

  const items = data.items || [];
  const emblems = items.filter((it: any) => {
    const name = it.name || '';
    const apiName = it.apiName || '';
    return (name.includes('Emblem') || apiName.includes('Emblem')) && (apiName.includes('18') || apiName.includes('DA_'));
  });

  console.log(`Found ${emblems.length} Set 18/DA emblems:`);
  for (const e of emblems) {
    console.log({
      apiName: e.apiName,
      name: e.name,
      icon: e.icon,
      composition: e.composition
    });
  }
}

main();
