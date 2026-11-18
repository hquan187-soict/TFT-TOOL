async function main() {
  const url = 'https://raw.communitydragon.org/latest/cdragon/tft/en_us.json';
  const res = await fetch(url);
  const data = await res.json();
  const set18 = data.setData?.find((s: any) => s.number === 18 || s.mutator?.includes('18'));
  const champs = set18?.champions || [];
  const lillia = champs.find((c: any) => c.apiName?.toLowerCase().includes('lillia') || c.name?.toLowerCase().includes('lillia'));
  console.log('Lillia in CDragon:', {
    apiName: lillia?.apiName,
    name: lillia?.name,
    icon: lillia?.icon,
    squareIcon: lillia?.squareIcon,
    tileIcon: lillia?.tileIcon,
  });
}

main();
