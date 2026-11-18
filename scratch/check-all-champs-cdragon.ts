async function main() {
  const url = 'https://raw.communitydragon.org/latest/cdragon/tft/en_us.json';
  const res = await fetch(url);
  const data = await res.json();
  const set18 = data.setData?.find((s: any) => s.number === 18 || s.mutator?.includes('18'));
  const champs = set18?.champions || [];

  function sanitizeIconUrl(rawPath?: string): string {
    if (!rawPath || typeof rawPath !== 'string' || rawPath === 'None' || rawPath.startsWith('{')) {
      return 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png';
    }
    let cleanPath = rawPath.toLowerCase().trim();
    cleanPath = cleanPath.replace(/\.(dds|tex)$/i, '.png');
    cleanPath = cleanPath.replace(/^\/?lol-game-data\/assets\//i, '');
    cleanPath = cleanPath.replace(/^\//, '');
    return `https://raw.communitydragon.org/latest/game/${cleanPath}`;
  }

  const urls: { id: string; url: string }[] = [];
  for (const c of champs) {
    if (!c.traits || c.traits.length === 0) continue;
    const rawIcon =
      (c.squareIcon && !c.squareIcon.startsWith('{') ? c.squareIcon : undefined) ||
      (c.tileIcon && !c.tileIcon.startsWith('{') ? c.tileIcon : undefined) ||
      c.icon;
    urls.push({ id: c.apiName, url: sanitizeIconUrl(rawIcon) });
  }

  console.log(`Checking ${urls.length} champions...`);
  const failed: any[] = [];
  for (const item of urls) {
    try {
      const r = await fetch(item.url, { method: 'HEAD' });
      if (r.status !== 200) {
        console.log(`FAILED (${r.status}): ${item.id} -> ${item.url}`);
        failed.push(item);
      }
    } catch (e: any) {
      console.log(`ERR: ${item.id} -> ${item.url}`);
      failed.push(item);
    }
  }

  console.log(`Result: ${urls.length - failed.length}/${urls.length} champions HTTP 200 OK.`);
}

main();
