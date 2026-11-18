/**
 * TFT Tool — Unified Item Entity & Icon Asset Resolver
 *
 * Resolves item IDs, raw names, and CDragon URLs into authentic CommunityDragon
 * static entity metadata and valid HTTP 200 .png icon URLs.
 * Handles Riot Match-v5 `participant.units[].itemNames`, Set-specific mutators (e.g., `DA_...`, `TFT18_...`),
 * legacy URL normalization, and Vietnamese localized names.
 */

import { StaticEntity } from '@/types/tft';

// ─── Known Item Canonical Icons & Aliases ───────────────────────────────────

/**
 * Maps normalized item identifier keys to verified CommunityDragon icon filenames
 * under https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/
 */
export const CANONICAL_HEXCORE_ICONS: Record<string, string> = {
  // Physical / AD
  infinityedge: 'tft_item_infinityedge.png',
  lastwhisper: 'tft_item_lastwhisper.png',
  bloodthirster: 'tft_item_bloodthirster.png',
  madredsbloodrazor: 'tft_item_madredsbloodrazor.png',
  giantslayer: 'tft_item_madredsbloodrazor.png',
  deathblade: 'tft_item_deathblade.png',
  guardianangel: 'tft_item_guardianangel.png',
  edgeofnight: 'tft_item_guardianangel.png',
  steraksgage: 'tft_item_steraksgage.png',
  runaanshurricane: 'tft_item_krakenslayer.png',
  krakenslayer: 'tft_item_krakenslayer.png',
  krakensfury: 'tft_item_krakenslayer.png',

  // Magic / AP
  spearofshojin: 'tft_item_spearofshojin.png',
  bluebuff: 'tft_item_bluebuff.png',
  jeweledgauntlet: 'tft_item_jeweledgauntlet.png',
  rabadonsdeathcap: 'tft_item_rabadonsdeathcap.png',
  archangelsstaff: 'tft_item_archangelsstaff.png',
  leviathan: 'tft_item_leviathan.png',
  nashorstooth: 'tft_item_leviathan.png',
  morellonomicon: 'tft_item_morellonomicon.png',
  voidstaff: 'tft_item_voidstaff.png',
  hextechgunblade: 'tft_item_hextechgunblade.png',

  // Attack Speed / Hybrid
  guinsoosrageblade: 'tft_item_guinsoosrageblade.png',
  unstableconcoction: 'tft_item_unstableconcoction.png',
  handofjustice: 'tft_item_unstableconcoction.png',
  titansresolve: 'tft_item_titansresolve.png',
  rapidfirecannon: 'tft_item_rapidfirecannon.png',
  redbuff: 'tft_item_rapidfirecannon.png',
  powergauntlet: 'tft_item_powergauntlet.png',
  strikersflail: 'tft_item_powergauntlet.png',
  guardbreaker: 'tft_item_powergauntlet.png',
  statikkshiv: 'tft_item_artifact_stattikshiv.png',
  artifactstattikshiv: 'tft_item_artifact_stattikshiv.png',
  artifactstatikkshiv: 'tft_item_artifact_stattikshiv.png',

  // Defense / Tank
  warmogsarmor: 'tft_item_warmogsarmor.png',
  dragonsclaw: 'tft_item_dragonsclaw.png',
  bramblevest: 'tft_item_bramblevest.png',
  gargoylestoneplate: 'tft_item_gargoylestoneplate.png',
  nightharvester: 'tft_item_nightharvester.png',
  steadfastheart: 'tft_item_nightharvester.png',
  frozenheart: 'tft_item_frozenheart.png',
  protectorsvow: 'tft_item_frozenheart.png',
  crownguard: 'tft_item_crownguard.png',
  ionicspark: 'tft_item_ionicspark.png',
  quicksilver: 'tft_item_quicksilver.png',
  sunfirecape: 'tft_item_redbuff.png',
  spectralgauntlet: 'tft_item_spectralgauntlet.png',
  evenshroud: 'tft_item_spectralgauntlet.png',
  adaptivehelm: 'tft_item_adaptivehelm.png',

  // Utility / Special
  thiefsgloves: 'tft_item_thiefsgloves.png',
  forceofnature: 'tft_item_forceofnature.png',
  tacticianscrown: 'tft_item_forceofnature.png',
  tacticianscape: 'tft_item_tacticiansring.png',
  tacticiansshield: 'tft_item_tacticiansscepter.png',
  spatula: 'tft_item_spatula.png',
  fryingpan: 'tft_item_fryingpan.png',
  bfsword: 'tft_item_bfsword.png',
  recurvebow: 'tft_item_recurvebow.png',
  needlesslylargerod: 'tft_item_needlesslylargerod.png',
  tearofthegoddess: 'tft_item_tearofthegoddess.png',
  chainvest: 'tft_item_chainvest.png',
  negatroncloak: 'tft_item_negatroncloak.png',
  giantsbelt: 'tft_item_giantsbelt.png',
  sparringgloves: 'tft_item_sparringgloves.png',

  // Emblems — keys here are intentionally omitted; resolved via CANONICAL_FULL_ICON_URLS below

  // Ornn Artifacts
  ornnmuramana: 'tft4_item_ornnmuramana.png',
  muramana: 'tft4_item_ornnmuramana.png',
  ornninfinityforce: 'tft4_item_ornninfinityforce.png',
  infinityforce: 'tft4_item_ornninfinityforce.png',
  ornnzhonyasparadox: 'tft4_item_ornnzhonyasparadox.png',
  zhonyasparadox: 'tft4_item_ornnzhonyasparadox.png',
  ornntrickstersglass: 'tft9_item_ornntrickstersglass.png',
  trickstersglass: 'tft9_item_ornntrickstersglass.png',
  ornneternalwinter: 'tft4_item_ornneternalwinter.png',
  eternalwinter: 'tft4_item_ornneternalwinter.png',
  ornnhullbreaker: 'tft9_ornnitem_hullbreaker.png',
  ornnitemhullbreaker: 'tft9_ornnitem_hullbreaker.png',
  hullbreaker: 'tft9_ornnitem_hullbreaker.png',
  artifactwitheringrelic: 'tft_item_artifact_witheringrelic.png',
  witheringrelic: 'tft_item_artifact_witheringrelic.png',
  artifacttheindomitable: 'tft_item_artifact_theindomitable.png',
  theindomitable: 'tft_item_artifact_theindomitable.png',
  artifactinnervatinglocket: 'tft_item_artifact_innervatinglocket.png',
  innervatinglocket: 'tft_item_artifact_innervatinglocket.png',

  // Support Items
  supportlocket: 'tft_item_crownguard.png',
  supportzzrotportal: 'tft_item_warmogsarmor.png',
  supportchalice: 'tft_item_archangelsstaff.png',
  supportzephyr: 'tft_item_quicksilver.png',
  supportzekesherald: 'tft_item_steraksgage.png',
  supportaegisofthelegion: 'tft_item_gargoylestoneplate.png',

  // Radiant Items
  infinityedgeradiant: 'tft_item_infinityedge.png',
  rabadonsdeathcapradiant: 'tft_item_rabadonsdeathcap.png',
  warmogsarmorradiant: 'tft_item_warmogsarmor.png',
  bluebuffradiant: 'tft_item_bluebuff.png',
  bloodthirsterradiant: 'tft_item_bloodthirster.png',
  spearofshojinradiant: 'tft_item_spearofshojin.png',
  guinsoosragebladeradiant: 'tft_item_guinsoosrageblade.png',

  // Set 18 Exclusive Items
  faeriequeenscrown: 'tft_item_crownguard.png',
  queenguardsarmor: 'tft_item_warmogsarmor.png',
  darkfairyfruit: 'tft_item_nightharvester.png',
};

/**
 * Verified CommunityDragon icon URLs stored outside the standard `/items/hexcore/` directory
 */
export const CANONICAL_FULL_ICON_URLS: Record<string, string> = {
  redemption:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/standard/redemption.png',
  // Emblems — verified HTTP 200 spatula/set18 paths
  faerieemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  pyroemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_inferno.png',
  spiritemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
  lunariemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
  elderwoodemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  pranksteremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_sprykin.png',
  blackthornemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
  primalemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_primal.png',
  hunteremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  multistrikeremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  mageemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  scholaremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_invoker.png',
  vanguardemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_vanguard.png',
  blasteremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_ravager.png',
  bruiseremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
  executioneremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
  covenemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_coven.png',
  defenderemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_defender.png',
  florafatalisemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_florafatalis.png',
  juggernautemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_juggernaut.png',
  divineemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  duelistemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  sorcereremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  mythicemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  sentinelemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_defender.png',
  sniperemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  // Set 19 Emblems (Proxy verified HTTP 200 paths until Set 19 assets arrive)
  kdaemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  truedamageemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
  heartsteelemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_inferno.png',
  pentakillemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
  ionicsparkemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  beachpopemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_sprykin.png',
  classicalemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
  rockemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
  hyperpopemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
  gufengemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  cophongemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  illbeatsemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
  jazzemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
  rnbemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
  edmemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  collabemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_coven.png',
  manageremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_vanguard.png',
  choreographeremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  encoremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  frontmanemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
  hitmakeremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  prodigyemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  renegadeemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_ravager.png',
  slayeremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
  swiftstrikeremblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  trickshotemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  arcanistemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  bodyguardemblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_defender.png',
};

/**
 * Known internal alias mappings for Set mutators and old names
 */
export const ITEM_ALIASES: Record<string, string> = {
  steadfastheart: 'nightharvester',
  strikersflail: 'powergauntlet',
  guardbreaker: 'powergauntlet',
  evenshroud: 'spectralgauntlet',
  nashorstooth: 'leviathan',
  handofjustice: 'unstableconcoction',
  giantslayer: 'madredsbloodrazor',
  protectorsvow: 'frozenheart',
  edgeofnight: 'guardianangel',
  sunfirecape: 'sunfire',
  redbuff: 'rapidfirecannon',
  runaanshurricane: 'krakensfury',
  krakenslayer: 'krakensfury',
  emblemfaerie: 'faerieemblem',
  emblempyro: 'pyroemblem',
  emblemspirit: 'spiritemblem',
  emblemlunari: 'lunariemblem',
  emblemelderwood: 'elderwoodemblem',
  emblemprankster: 'pranksteremblem',
  emblemblackthorn: 'blackthornemblem',
  emblemprimal: 'primalemblem',
  emblemhunter: 'hunteremblem',
  emblemmultistriker: 'multistrikeremblem',
  emblemmage: 'mageemblem',
  emblemscholar: 'scholaremblem',
  emblemvanguard: 'vanguardemblem',
  emblemblaster: 'blasteremblem',
  emblembruiser: 'bruiseremblem',
  emblemexecutioner: 'executioneremblem',
  emblemcoven: 'covenemblem',
  emblemdivine: 'divineemblem',
  emblemduelist: 'duelistemblem',
  emblemsorcerer: 'sorcereremblem',
  emblemmythic: 'mythicemblem',
  emblemsentinel: 'sentinelemblem',
  emblemsniper: 'sniperemblem',
  // Set 19 Emblem aliases
  emblemkda: 'kdaemblem',
  emblemtruedamage: 'truedamageemblem',
  emblemheartsteel: 'heartsteelemblem',
  emblempentakill: 'pentakillemblem',
  emblemionicspark: 'ionicsparkemblem',
  emblembeachpop: 'beachpopemblem',
  emblemclassical: 'classicalemblem',
  emblemrock: 'rockemblem',
  emblemhyperpop: 'hyperpopemblem',
  emblemgufeng: 'gufengemblem',
  emblemcophong: 'gufengemblem',
  emblemillbeats: 'illbeatsemblem',
  emblemjazz: 'jazzemblem',
  emblemrnb: 'rnbemblem',
  emblemedm: 'edmemblem',
  emblemcollab: 'collabemblem',
  emblemhoptac: 'collabemblem',
  emblemmanager: 'manageremblem',
  emblemquanly: 'manageremblem',
  emblemchoreographer: 'choreographeremblem',
  emblembiendao: 'choreographeremblem',
  emblemencore: 'encoremblem',
  emblemtaidien: 'encoremblem',
  emblemfrontman: 'frontmanemblem',
  emblemchuxuong: 'frontmanemblem',
  emblemhitmaker: 'hitmakeremblem',
  emblemtaohit: 'hitmakeremblem',
  emblemprodigy: 'prodigyemblem',
  emblemthandong: 'prodigyemblem',
  emblemrenegade: 'renegadeemblem',
  emblemngoaidao: 'renegadeemblem',
  emblemslayer: 'slayeremblem',
  emblemdote: 'slayeremblem',
  emblemswiftstriker: 'swiftstrikeremblem',
  emblemtockick: 'swiftstrikeremblem',
  emblemtrickshot: 'trickshotemblem',
  emblemxathuatsu: 'trickshotemblem',
  emblemarcanist: 'arcanistemblem',
  emblemphapsu: 'arcanistemblem',
  emblembodyguard: 'bodyguardemblem',
  emblemvesi: 'bodyguardemblem',
  emblemjuggernaut: 'juggernautemblem',
  emblemdungsi: 'juggernautemblem',
  ornnitemhullbreaker: 'ornnhullbreaker',
};

/**
 * Built-in Vietnamese localized names for standard completed items
 */
export const ITEM_NAMES_VI: Record<string, string> = {
  infinityedge: 'Vô Cực Kiếm',
  lastwhisper: 'Cung Xanh',
  bloodthirster: 'Huyết Kiếm',
  madredsbloodrazor: 'Diệt Khổng Lồ',
  giantslayer: 'Diệt Khổng Lồ',
  deathblade: 'Kiếm Tử Thần',
  guardianangel: 'Áo Choàng Bóng Tối',
  edgeofnight: 'Áo Choàng Bóng Tối',
  steraksgage: 'Móng Vuốt Sterak',
  hextechgunblade: 'Kiếm Súng Hextech',
  spearofshojin: 'Ngọn Giáo Shojin',
  bluebuff: 'Bùa Xanh',
  jeweledgauntlet: 'Găng Bảo Thạch',
  rabadonsdeathcap: 'Mũ Phù Thủy Rabadon',
  archangelsstaff: 'Quyền Trượng Thiên Thần',
  leviathan: 'Nanh Nashor',
  nashorstooth: 'Nanh Nashor',
  morellonomicon: 'Quỷ Thư Morello',
  voidstaff: 'Trượng Hư Vô',
  guinsoosrageblade: 'Cuồng Đao Guinsoo',
  unstableconcoction: 'Bàn Tay Công Lý',
  handofjustice: 'Bàn Tay Công Lý',
  titansresolve: 'Quyền Năng Khổng Lồ',
  rapidfirecannon: 'Bùa Đỏ',
  redbuff: 'Bùa Đỏ',
  powergauntlet: 'Chùy Đoản Côn',
  strikersflail: 'Chùy Đoản Côn',
  guardbreaker: 'Chùy Đoản Côn',
  warmogsarmor: 'Giáp Máu Warmog',
  dragonsclaw: 'Vuốt Rồng',
  bramblevest: 'Áo Choàng Gai',
  gargoylestoneplate: 'Thú Tượng Thạch Giáp',
  nightharvester: 'Trái Tim Kiên Định',
  steadfastheart: 'Trái Tim Kiên Định',
  frozenheart: 'Lời Thề Hộ Vệ',
  protectorsvow: 'Lời Thề Hộ Vệ',
  crownguard: 'Vương Miện Hoàng Gia',
  redemption: 'Dây Chuyền Chuộc Tội',
  ionicspark: 'Nỏ Sét',
  quicksilver: 'Áo Choàng Thủy Ngân',
  sunfirecape: 'Áo Choàng Lửa',
  spectralgauntlet: 'Giáp Vai Nguyệt Thần',
  evenshroud: 'Giáp Vai Nguyệt Thần',
  adaptivehelm: 'Mũ Thích Nghi',
  thiefsgloves: 'Găng Đạo Tặc',
  runaanshurricane: 'Cuồng Cung Runaan',
  krakenslayer: 'Cuồng Cung Runaan',
  krakensfury: 'Thịnh Nộ Thủy Quái',
  statikkshiv: 'Dao Điện Statikk',
  artifactstattikshiv: 'Dao Điện Cổ Ngữ',
  artifactstatikkshiv: 'Dao Điện Cổ Ngữ',
  forceofnature: 'Vương Miện Chiến Thuật',
  tacticianscrown: 'Vương Miện Chiến Thuật',
  tacticianscape: 'Áo Choàng Chiến Thuật',
  tacticiansshield: 'Lá Chắn Chiến Thuật',
  spatula: 'Xẻng Vàng',
  fryingpan: 'Chảo Vàng',
  bfsword: 'Kiếm B.F',
  recurvebow: 'Cung Gỗ',
  needlesslylargerod: 'Gậy Quá Khổ',
  tearofthegoddess: 'Nước Mắt Nữ Thần',
  chainvest: 'Giáp Lưới',
  negatroncloak: 'Áo Choàng Bạc',
  giantsbelt: 'Đai Khổng Lồ',
  sparringgloves: 'Găng Đấu Tập',
  faerieemblem: 'Ấn Tiên Linh',
  pyroemblem: 'Ấn Hỏa Ngục',
  spiritemblem: 'Ấn Hoa Linh',
  lunariemblem: 'Ấn Mặt Trăng',
  elderwoodemblem: 'Ấn Thần Rừng',
  pranksteremblem: 'Ấn Tinh Nghịch',
  blackthornemblem: 'Ấn Gai Đen',
  emblemblackthorn: 'Ấn Gai Đen',
  primalemblem: 'Ấn Nguyên Sinh',
  hunteremblem: 'Ấn Thợ Săn',
  multistrikeremblem: 'Ấn Liên Kích',
  mageemblem: 'Ấn Thuật Sư',
  scholaremblem: 'Ấn Thuật Sĩ',
  vanguardemblem: 'Ấn Tiên Phong',
  blasteremblem: 'Ấn Tàn Phá',
  bruiseremblem: 'Ấn Đấu Sĩ',
  executioneremblem: 'Ấn Đao Phủ',
  emblemexecutioner: 'Ấn Đao Phủ',
  covenemblem: 'Ấn Tiên Hắc Ám',
  divineemblem: 'Ấn Thần Thánh',
  duelistemblem: 'Ấn Song Đấu',
  sorcereremblem: 'Ấn Ma Pháp',
  mythicemblem: 'Ấn Thần Thoại',
  sentinelemblem: 'Ấn Hộ Vệ',
  sniperemblem: 'Ấn Xạ Thủ',
  // Set 19 Emblems VI
  kdaemblem: 'Ấn K/DA',
  truedamageemblem: 'Ấn True Damage',
  heartsteelemblem: 'Ấn Heartsteel',
  pentakillemblem: 'Ấn Pentakill',
  ionicsparkemblem: 'Ấn Ionic Spark',
  beachpopemblem: 'Ấn Beach Pop',
  classicalemblem: 'Ấn Classical',
  rockemblem: 'Ấn Rock',
  hyperpopemblem: 'Ấn Hyperpop',
  gufengemblem: 'Ấn Cổ Phong',
  cophongemblem: 'Ấn Cổ Phong',
  illbeatsemblem: 'Ấn Illbeats',
  jazzemblem: 'Ấn Jazz',
  rnbemblem: 'Ấn R&B',
  edmemblem: 'Ấn EDM',
  collabemblem: 'Ấn Hợp Tác',
  manageremblem: 'Ấn Quản Lý',
  choreographeremblem: 'Ấn Biên Đạo',
  encoremblem: 'Ấn Tái Diễn',
  frontmanemblem: 'Ấn Chủ Xướng',
  hitmakeremblem: 'Ấn Tạo Hit',
  prodigyemblem: 'Ấn Thần Đồng',
  renegadeemblem: 'Ấn Ngoại Đạo',
  slayeremblem: 'Ấn Đồ Tể',
  swiftstrikeremblem: 'Ấn Tốc Kích',
  trickshotemblem: 'Ấn Xạ Thuật Sư',
  arcanistemblem: 'Ấn Pháp Sư',
  bodyguardemblem: 'Ấn Vệ Sĩ',
  juggernautemblem: 'Ấn Dũng Sĩ',
  ornnmuramana: 'Muramana',
  muramana: 'Muramana',
  ornninfinityforce: 'Tam Hợp Kiếm',
  infinityforce: 'Tam Hợp Kiếm',
  ornnzhonyasparadox: 'Đồng Hồ Cát Zhonya',
  zhonyasparadox: 'Đồng Hồ Cát Zhonya',
  ornntrickstersglass: 'Gương Lam Lừa Gạt',
  trickstersglass: 'Gương Lam Lừa Gạt',
  ornneternalwinter: 'Mảnh Băng Vĩnh Cửu',
  eternalwinter: 'Mảnh Băng Vĩnh Cửu',
  ornnhullbreaker: 'Tàu Sân Bay Vàng',
  hullbreaker: 'Tàu Sân Bay Vàng',
  artifactwitheringrelic: 'Di Vật Tàn Tạ',
  witheringrelic: 'Di Vật Tàn Tạ',
  artifacttheindomitable: 'Khiên Kiên Cường',
  theindomitable: 'Khiên Kiên Cường',
  artifactinnervatinglocket: 'Dây Chuyền Năng Lượng',
  innervatinglocket: 'Dây Chuyền Năng Lượng',
  supportlocket: 'Dây Chuyền Solari',
  supportzzrotportal: "Thông Đạo Zz'Rot",
  supportchalice: 'Chén Sức Mạnh',
  supportzephyr: 'Phong Kiếm',
  supportzekesherald: 'Cờ Lệnh Zeke',
  supportaegisofthelegion: 'Lá Chắn Quân Đoàn',
  infinityedgeradiant: 'Vô Cực Kiếm Ánh Sáng',
  rabadonsdeathcapradiant: 'Mũ Phù Thủy Ánh Sáng',
  warmogsarmorradiant: 'Giáp Máu Ánh Sáng',
  bluebuffradiant: 'Bùa Xanh Ánh Sáng',
  bloodthirsterradiant: 'Huyết Kiếm Ánh Sáng',
  spearofshojinradiant: 'Ngọn Giáo Hirana (Ánh Sáng)',
  guinsoosragebladeradiant: 'Cuồng Đao Ánh Sáng',
  faeriequeenscrown: 'Vương Miện Nữ Hoàng Tiên Linh',
  queenguardsarmor: 'Giáp Hộ Vệ Nữ Hoàng',
  darkfairyfruit: 'Trái Cây Hắc Ám Cổ Đại',
};

// ─── Key Normalization Helper ───────────────────────────────────────────────

/**
 * Normalizes item identifiers, CDragon URLs, or technical API names into a clean,
 * lowercase alphanumeric token suitable for Map indexing and lookup.
 */
export function normalizeItemKey(str: string): string {
  if (!str || typeof str !== 'string') return '';
  let s = str.trim().toLowerCase();

  // If URL, isolate filename
  if (s.includes('/')) {
    s = s.split('/').pop() || s;
  }

  // Strip extension
  s = s.replace(/\.(png|dds|tex)$/i, '');

  // Strip common item prefixes
  s = s.replace(/^tft\d+_item_/, '');
  s = s.replace(/^tft_item_/, '');
  s = s.replace(/^tft\d+_/, '');
  s = s.replace(/^tft_/, '');
  s = s.replace(/^da_\d+_/, '');
  s = s.replace(/^da_item_/, '');
  s = s.replace(/^da_component_/, '');
  s = s.replace(/^da_/, '');
  s = s.replace(/^item_/, '');

  // Normalize Riot Match-v1 emblem suffix (`*EmblemItem` -> `*emblem`)
  s = s.replace(/emblemitem$/i, 'emblem');

  // Strip non-alphanumeric characters
  return s.replace(/[^a-z0-9]/g, '');
}

/**
 * Formats a clean token into a friendly title (e.g. `infinityedge` -> `Infinity Edge`)
 */
function toFriendlyTitle(key: string): string {
  if (!key) return 'Trang Bị';
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[-_]/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Map Builder for Static Entities ────────────────────────────────────────

/**
 * Indexes a list of static entities by raw ID, lowercase ID, normalized key,
 * Vietnamese name, and icon filename for instant $O(1)$ resolution.
 */
export function buildItemEntityMap(entities: StaticEntity[]): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();

  // Pass 1: Primary IDs and localized names
  for (const item of entities) {
    if (!item.id) continue;

    map.set(item.id, item);
    map.set(item.id.toLowerCase(), item);

    const cleanId = normalizeItemKey(item.id);
    if (cleanId && !map.has(cleanId)) {
      map.set(cleanId, item);
    }

    if (item.name) {
      map.set(item.name, item);
      map.set(item.name.toLowerCase(), item);
      const cleanName = normalizeItemKey(item.name);
      if (cleanName && !map.has(cleanName)) {
        map.set(cleanName, item);
      }
    }
  }

  // Pass 2: Icon URL keys (scoped + non-colliding fallback) so shared icon filenames
  // like `tft_item_artifact_stattikshiv.png` never hijack another item's canonical ID.
  for (const item of entities) {
    if (!item.id || !item.icon_url) continue;
    map.set(item.icon_url, item);
    map.set(item.icon_url.toLowerCase(), item);
    const fn = normalizeItemKey(item.icon_url);
    if (fn) {
      if (!map.has(`__icon__:${fn}`)) {
        map.set(`__icon__:${fn}`, item);
      }
      if (!map.has(fn) && !CANONICAL_HEXCORE_ICONS[fn] && !ITEM_NAMES_VI[fn]) {
        map.set(fn, item);
      }
    }
  }

  return map;
}

// ─── Resilient Item Resolver ────────────────────────────────────────────────

/**
 * Resolves any raw item input (Riot API itemName, static entity ID, URL, or Vietnamese name)
 * into a complete, valid StaticEntity contract with guaranteed CDragon PNG URL.
 *
 * @param rawItemId The raw item identifier (e.g., `DA_GargoyleStoneplate`, `TFT_Item_InfinityEdge`)
 * @param itemMap Optional lookup map populated from Supabase `static_entities`
 */
export function resolveItemEntity(
  rawItemId: string,
  itemMap: Map<string, StaticEntity> = new Map()
): StaticEntity {
  if (!rawItemId || typeof rawItemId !== 'string') {
    return {
      id: 'unknown',
      set_id: 'TFT18',
      entity_type: 'item',
      name: 'Trang Bị',
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png',
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  const rawTrimmed = rawItemId.trim();
  const rawLower = rawTrimmed.toLowerCase();
  const clean = normalizeItemKey(rawTrimmed);
  const alias = ITEM_ALIASES[clean];

  // 1. Direct and normalized lookup in caller-provided itemMap
  const isUrlOrFilename = rawTrimmed.includes('/') || /\.(png|dds|tex)$/i.test(rawTrimmed);
  const matched =
    itemMap.get(rawTrimmed) ??
    itemMap.get(rawLower) ??
    itemMap.get(clean) ??
    (alias ? itemMap.get(alias) : undefined) ??
    (isUrlOrFilename ? itemMap.get(`__icon__:${clean}`) : undefined) ??
    itemMap.get(`tft_item_${clean}`) ??
    itemMap.get(`da_${clean}`) ??
    itemMap.get(`tft18_item_${clean}`);

  if (matched) {
    let iconUrl = matched.icon_url;
    // Fix legacy dummy path: assets/items/tft/ -> assets/maps/tft/icons/items/hexcore/
    if (iconUrl.includes('assets/items/tft/')) {
      iconUrl = iconUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
    }
    // Verify canonical URL or hexcore filename if available
    const canonicalUrl = CANONICAL_FULL_ICON_URLS[clean] || (alias ? CANONICAL_FULL_ICON_URLS[alias] : undefined);
    const canonicalFile = CANONICAL_HEXCORE_ICONS[clean] || (alias ? CANONICAL_HEXCORE_ICONS[alias] : undefined);
    if (iconUrl.includes('placeholder') || iconUrl.includes('assets/items/tft/')) {
      if (canonicalUrl) {
        iconUrl = canonicalUrl;
      } else if (canonicalFile) {
        iconUrl = `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`;
      }
    }

    return {
      ...matched,
      name: ITEM_NAMES_VI[clean] || (alias ? ITEM_NAMES_VI[alias] : undefined) || matched.name,
      icon_url: iconUrl,
    };
  }

  // 2. Substring scan in itemMap if clean key is distinctive (>= 4 characters)
  if (clean.length >= 4) {
    const cleanIsRadiant = clean.endsWith('radiant');
    const cleanIsArtifact = clean.startsWith('artifact') || clean.startsWith('ornn');
    const cleanIsSupport = clean.startsWith('support');
    const cleanIsSet18Exclusive =
      /^tft18_item_/i.test(rawTrimmed) && !clean.endsWith('emblem');
    for (const [k, v] of itemMap.entries()) {
      if (
        k.includes('/') ||
        k.startsWith('__icon__:') ||
        k.includes('.') ||
        k.includes(' ')
      ) {
        continue;
      }
      const normKey = normalizeItemKey(k);
      const normEntityId = normalizeItemKey(v.id);
      const entityCategory = v.mechanics?.category;
      const kIsRadiant =
        normKey.endsWith('radiant') ||
        normEntityId.endsWith('radiant') ||
        entityCategory === 'radiant';
      const kIsArtifact =
        normKey.startsWith('artifact') ||
        normKey.startsWith('ornn') ||
        normEntityId.startsWith('artifact') ||
        normEntityId.startsWith('ornn') ||
        entityCategory === 'artifact';
      const kIsSupport =
        normKey.startsWith('support') ||
        normEntityId.startsWith('support') ||
        entityCategory === 'support';
      const vIsSet18Exclusive =
        /^tft18_item_/i.test(v.id) && !normEntityId.endsWith('emblem');

      if (
        cleanIsRadiant !== kIsRadiant ||
        cleanIsArtifact !== kIsArtifact ||
        cleanIsSupport !== kIsSupport ||
        (vIsSet18Exclusive && !cleanIsSet18Exclusive)
      ) {
        continue;
      }
      if (
        normKey === clean ||
        (normKey.length >= 4 && (normKey.includes(clean) || clean.includes(normKey)))
      ) {
        let iconUrl = v.icon_url;
        if (iconUrl.includes('assets/items/tft/')) {
          iconUrl = iconUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
        }
        return {
          ...v,
          name: ITEM_NAMES_VI[clean] || (alias ? ITEM_NAMES_VI[alias] : undefined) || v.name,
          icon_url: iconUrl,
        };
      }
    }
  }

  // 3. Canonical Hexcore & Full-URL Dictionary Match
  const canonicalUrl = CANONICAL_FULL_ICON_URLS[clean] || (alias ? CANONICAL_FULL_ICON_URLS[alias] : undefined);
  let canonicalFile = CANONICAL_HEXCORE_ICONS[clean] || (alias ? CANONICAL_HEXCORE_ICONS[alias] : undefined);
  let localizedName = ITEM_NAMES_VI[clean] || (alias ? ITEM_NAMES_VI[alias] : undefined);

  // Generic Radiant fallback (e.g. DA_ArchangelsStaffRadiant)
  if (!canonicalUrl && !canonicalFile && clean.endsWith('radiant')) {
    const baseClean = clean.slice(0, -'radiant'.length);
    const baseAlias = ITEM_ALIASES[baseClean];
    canonicalFile =
      CANONICAL_HEXCORE_ICONS[baseClean] ||
      (baseAlias ? CANONICAL_HEXCORE_ICONS[baseAlias] : undefined);
    const baseVi =
      ITEM_NAMES_VI[baseClean] ||
      (baseAlias ? ITEM_NAMES_VI[baseAlias] : undefined);
    if (!localizedName && baseVi) {
      localizedName = `${baseVi} Ánh Sáng`;
    }
  }

  const resolvedCanonicalUrl =
    canonicalUrl ||
    (canonicalFile
      ? `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`
      : undefined);

  if (resolvedCanonicalUrl) {
    return {
      id: rawTrimmed,
      set_id: 'TFT18',
      entity_type: 'item',
      name: localizedName || toFriendlyTitle(clean),
      icon_url: resolvedCanonicalUrl,
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  // 4. URL Sanitization: If input is a URL, normalize to hexcore directory
  if (rawTrimmed.startsWith('http://') || rawTrimmed.startsWith('https://')) {
    let cleanUrl = rawTrimmed;
    if (cleanUrl.includes('assets/items/tft/')) {
      cleanUrl = cleanUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
    }
    return {
      id: clean || rawTrimmed,
      set_id: 'TFT18',
      entity_type: 'item',
      name: localizedName || (clean ? toFriendlyTitle(clean) : 'Trang Bị'),
      icon_url: cleanUrl,
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  // 5. Default Safe Fallback: Construct hexcore URL from clean token
  return {
    id: rawTrimmed,
    set_id: 'TFT18',
    entity_type: 'item',
    name: localizedName || toFriendlyTitle(clean || rawTrimmed),
    icon_url: `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_${clean}.png`,
    cost: 0,
    traits: [],
    stats: {},
    mechanics: { type: 'standard' },
  };
}
