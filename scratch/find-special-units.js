async function searchAssets() {
  const targets = ['baron', 'smeech', 'kobuko', 'tibbers', 'alune', 'lillia'];
  const candidates = [
    // Baron
    'https://raw.communitydragon.org/latest/game/assets/characters/tft_baron/skins/base/images/tft_baron_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft9_baron/skins/base/images/tft9_baron_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft9_baron/skins/base/images/tft9_baron_square.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/tft/champions/tft9_baron_square.png',
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/assets/characters/tft9_baron/hud/tft9_baron_circle.png',
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/profile-icons/5460.png', // Baron profile icon
    // Smeech
    'https://raw.communitydragon.org/latest/game/assets/characters/tft13_smeech/skins/base/images/tft13_smeech_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft13_smeech/hud/tft13_smeech_circle.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft13_smeech/skins/base/tft13_smeech_splash_tile_0.png',
    // Kobuko
    'https://raw.communitydragon.org/latest/game/assets/characters/tft11_kobuko/skins/base/images/tft11_kobuko_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft18_kobuko/skins/base/images/tft18_kobuko_splash_tile_2.png',
    // Tibbers
    'https://raw.communitydragon.org/latest/game/assets/characters/tft_tibbers/skins/base/images/tft_tibbers_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft2_tibbers/skins/base/images/tft2_tibbers_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tibbers/skins/base/images/tibbers_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/annie/skins/base/images/annie_splash_tile_0.png',
    // Alune
    'https://raw.communitydragon.org/latest/game/assets/characters/tft11_alune/skins/base/images/tft11_alune_splash_tile_0.png',
    'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png',
  ];
  for (const u of candidates) {
    const res = await fetch(u, { method: 'HEAD' });
    console.log(res.status, u);
  }
}
searchAssets();
