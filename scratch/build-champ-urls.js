async function testAll94() {
  const summaryRes = await fetch('https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-summary.json');
  const summary = await summaryRes.json();
  const lolMap = {};
  for (const c of summary) {
    if (c.id > 0) {
      lolMap[c.name.toLowerCase().replace(/[^a-z0-9]/g, '')] = `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/${c.id}.png`;
    }
  }

  // 94 champions list
  const list = [
    // 1g (15)
    'Elise', 'Gnar', 'Katarina', 'Kayn', 'Kennen', 'Kobuko', 'Lillia', 'Neeko', 'Olaf', 'Sett', 'Taric', 'Varus', 'Yunara', 'Ziggs', 'Zoe',
    // 2g (18)
    'Annie', 'Ashe', 'Camille', 'Ezreal', 'Gragas', 'Illaoi', 'Jax', 'Karthus', 'Lucian', 'Lulu', 'Lux', 'Nasus', 'Qiyana', 'Renata Glasc', 'Renekton', 'Samira', 'Seraphine', 'Tristana',
    // 3g (16)
    'Amumu', 'Bard', 'Braum', 'Briar', 'Draven', 'Ekko', 'Evelynn', 'Galio', "Kai'Sa", "K'Sante", 'Malzahar', 'Senna', 'Swain', 'Syndra', 'Tibbers', 'Viego',
    // 4g (22)
    'Ahri', 'Alistar', 'Alune', 'Aurora', 'Garen', 'Graves', 'Jhin', 'Jinx', 'Kayle', 'Leona', 'Locke', 'Mel', 'Ngộ Không', 'Shyvana', 'Thresh', 'Vayne', 'Xayah', 'Yasuo', 'Yone', 'Yorick', 'Yuumi', 'Zac',
    // 5g (19)
    'Akali K/DA', 'Akali True Damage', 'Aphelios', 'Dr. Mundo', 'Gwen', 'Janna', 'Lee Sin', 'Miss Fortune', 'Mordekaiser', 'Nidalee', 'Nunu & Willump', 'Pyke', 'Rell', 'Taliyah', 'Teemo', 'Twisted Fate', 'Vi', 'Vladimir', 'Zeri',
    // 7g (4)
    'Baron Nashor', 'Rakan', 'Smeech', 'Sona'
  ];

  const specialUrls = {
    'baronnashor': 'https://raw.communitydragon.org/latest/game/assets/characters/tft16_baronnashor/hud/tft16_baronnashor_square.png',
    'smeech': 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_gremlin/hud/tft13_gremlin_square.png',
    'tibbers': 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_annietibbers/hud/tft14_annietibbers_square.png',
    'kobuko': 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_kobuko/hud/tft14_kobuko_square.png',
    'alune': 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png',
    'ngokhong': 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/62.png',
    'wukong': 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/62.png',
    'akalikda': 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png',
    'akalitruedamage': 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/84.png',
    'lillia': 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png',
    'renataglasc': 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/888.png',
    'nunuwillump': 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/20.png',
    'drmundo': 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/36.png'
  };

  const missing = [];
  const resolved = {};

  for (const name of list) {
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    let url = specialUrls[key] || lolMap[key];
    if (!url) {
      if (key === 'nunowillump' || key === 'nunu') url = lolMap['nunu'];
      if (key === 'drmundo') url = lolMap['drmundo'] || lolMap['drmundo'];
    }
    if (url) {
      resolved[name] = url;
    } else {
      missing.push(name);
    }
  }

  console.log('Resolved:', Object.keys(resolved).length, '/ 94');
  console.log('Missing:', missing);

  // Test all resolved URLs
  let okCount = 0;
  for (const [name, url] of Object.entries(resolved)) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.status === 200) {
        okCount++;
      } else {
        console.log('FAIL:', name, res.status, url);
      }
    } catch (e) {
      console.log('ERR:', name, e.message);
    }
  }
  console.log('Total 200 OK:', okCount, '/', Object.keys(resolved).length);
}
testAll94();
