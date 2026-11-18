async function main() {
  const base = 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/';
  const hexcore = 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/';
  const files = [
    // 16 craftable
    base + 'tft18_emblem_fae.png',
    base + 'tft18_emblem_inferno.png',
    base + 'tft18_emblem_blossom.png',
    base + 'tft18_emblem_lunar.png',
    base + 'tft18_emblem_elderwood.png',
    base + 'tft18_emblem_sprykin.png',
    base + 'tft18_emblem_blackthorn.png',
    base + 'tft18_emblem_primal.png',
    base + 'tft18_emblem_hunter.png',
    base + 'tft18_emblem_rapidfire.png',
    base + 'tft18_emblem_spellweaver.png',
    base + 'tft18_emblem_invoker.png',
    base + 'tft18_emblem_vanguard.png',
    base + 'tft18_emblem_ravager.png',
    base + 'tft18_emblem_brawler.png',
    base + 'tft18_emblem_executioner.png',
    // uncraftable
    base + 'tft18_emblem_coven.png',
    base + 'tft18_emblem_defender.png',
    base + 'tft18_emblem_florafatalis.png',
    base + 'tft18_emblem_juggernaut.png',
    // tactician
    hexcore + 'tft_item_forceofnature.png',
    hexcore + 'tft_item_tacticiansring.png',
    hexcore + 'tft_item_tacticiansscepter.png',
  ];

  let failed = 0;
  for (const url of files) {
    const res = await fetch(url, { method: 'HEAD' });
    if (res.status !== 200) {
      console.error(`FAILED (${res.status}): ${url}`);
      failed++;
    } else {
      console.log(`200 OK: ${url.split('/').pop()}`);
    }
  }
  console.log(`\nResult: ${files.length - failed}/${files.length} URLs returned HTTP 200`);
}

main();
