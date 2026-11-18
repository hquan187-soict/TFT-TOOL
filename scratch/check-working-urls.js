async function checkUrls() {
  const list = [
    'https://raw.communitydragon.org/latest/game/assets/characters/tft16_baronnashor/hud/tft16_baronnashor_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft14_annietibbers/hud/tft14_annietibbers_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft16_mel/hud/tft16_mel_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft14_kobuko/hud/tft14_kobuko_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft7_lillia/hud/tft7_lillia_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png',
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/876.png', // Lillia LoL icon
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/800.png', // Mel LoL icon
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/805.png', // Locke LoL icon
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/804.png', // Yunara LoL icon
    'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft18_kobuko/skins/base/images/tft18_kobuko_splash_tile_2.png',
    // What about Smeech?
    'https://raw.communitydragon.org/latest/game/assets/characters/tft13_smeech/hud/tft13_smeech_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft16_smeech/hud/tft16_smeech_square.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft_smeech/hud/tft_smeech_square.png'
  ];
  for (const u of list) {
    const res = await fetch(u, { method: 'HEAD' });
    console.log(res.status, u);
  }
}
checkUrls();
