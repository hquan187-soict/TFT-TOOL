async function test() {
  const urls = [
    "https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png",
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/876.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/lillia/hud/lillia_circle.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft13_baron/skins/base/images/tft13_baron_splash_tile_0.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft13_mel/skins/base/images/tft13_mel_splash_tile_0.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft13_smeech/skins/base/images/tft13_smeech_splash_tile_0.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft18_kobuko/skins/base/images/tft18_kobuko_splash_tile_2.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_tile_0.png",
    "https://raw.communitydragon.org/latest/game/assets/characters/tft18_annie/skins/base/images/tft18_annie_splash_tile_0.png",
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/1.png"
  ];
  for (const u of urls) {
    try {
      const res = await fetch(u, { method: "HEAD" });
      console.log(res.status, u.split('/').pop());
    } catch (e) {
      console.log("ERR", u, e.message);
    }
  }
}
test();
