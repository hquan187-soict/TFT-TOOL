/**
 * TFT Tool — Standard Items Directory & CDragon Asset Resolvers
 *
 * Maps standard completed items, craftable emblems (Spatula & Frying Pan),
 * Ornn artifacts, and special items to authentic CommunityDragon URLs,
 * Vietnamese localized names, and recipe components.
 */

import { findSetEquipment } from './data/catalog/equipment';
import { ACTIVE_SET_ID } from './config/set';
import { resolveItemEntity } from './adapters/item-resolver';
import { SET19_EMBLEMS, SET19_REWORKED_ITEMS } from './adapters/set19-ground-truth';

export interface ItemMeta {
  id: string;
  name: string;
  icon_url: string;
  recipe?: [string, string]; // [component1Name, component2Name]
  description?: string;
  statBonuses?: string[];
  category?: 'standard' | 'emblem' | 'artifact' | 'special';
}

function extractLeadingItemStats(desc?: string): string[] {
  if (!desc) return [];
  const trimmed = desc.trim();
  if (!trimmed.startsWith('+')) return [];
  const dotIdx = trimmed.indexOf('.');
  const firstSentence = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  return firstSentence
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('+'));
}

export const ITEM_EN_FALLBACK_BY_KEY: Record<string, { nameEn: string; descEn: string }> = {
  infinityedge: {
    nameEn: 'Infinity Edge',
    descEn: '+35% AD, +35% Crit Chance. Abilities can critically strike.',
  },
  lastwhisper: {
    nameEn: 'Last Whisper',
    descEn: '+15% AD, +20% AS, +20% Crit Chance. Attacks Sunder 30% Armor.',
  },
  bloodthirster: {
    nameEn: 'Bloodthirster',
    descEn: '+20% AD, +20 MR, +20% Omnivamp. Gain a 25% max Health shield below 40% Health.',
  },
  madredsbloodrazor: {
    nameEn: 'Giant Slayer',
    descEn: '+30% AD, +10% AS, +20 AP. Deal 25% bonus damage to enemies over 1750 Health.',
  },
  deathblade: {
    nameEn: 'Deathblade',
    descEn: '+50% AD, +8% Damage Amp.',
  },
  guardianangel: {
    nameEn: 'Edge of Night',
    descEn: '+10% AD, +10 AP, +15% AS, +20 Armor. At 60% Health, briefly become untargetable, shed negative effects, and heal 20% missing health.',
  },
  steraksgage: {
    nameEn: "Sterak's Gage",
    descEn: '+15% AD, +200 Health. Below 60% Health, gain 35% AD and a shield.',
  },
  spearofshojin: {
    nameEn: 'Spear of Shojin',
    descEn: '+20% AD, +20 AP, +15 Mana. Attacks restore 5 additional Mana.',
  },
  bluebuff: {
    nameEn: 'Blue Buff',
    descEn: SET19_REWORKED_ITEMS.TFT_Item_BlueBuff.descriptionEn,
  },
  jeweledgauntlet: {
    nameEn: 'Jeweled Gauntlet',
    descEn: '+35 AP, +35% Crit Chance. Abilities can critically strike.',
  },
  rabadonsdeathcap: {
    nameEn: "Rabadon's Deathcap",
    descEn: SET19_REWORKED_ITEMS.TFT_Item_RabadonsDeathcap.descriptionEn,
  },
  archangelsstaff: {
    nameEn: "Archangel's Staff",
    descEn: '+20 AP, +15 Mana. Gain 30 AP every 5 seconds in combat.',
  },
  leviathan: {
    nameEn: "Nashor's Tooth",
    descEn: '+30 AP, +10% AS, +150 Health. After casting, gain 40% Attack Speed for 5s.',
  },
  morellonomicon: {
    nameEn: 'Morellonomicon',
    descEn: '+25 AP, +150 Health, +10% AS. Abilities Burn 1% max Health/s and apply Wound.',
  },
  guinsoosrageblade: {
    nameEn: "Guinsoo's Rageblade",
    descEn: '+10% AS, +10 AP. Attacks grant 5% stacking Attack Speed indefinitely.',
  },
  unstableconcoction: {
    nameEn: 'Hand of Justice',
    descEn: '+15 Mana, +20% Crit Chance. Gain 15% Omnivamp or +15% AD/AP.',
  },
  titansresolve: {
    nameEn: "Titan's Resolve",
    descEn: '+10% AS, +20 Armor. Attacks or taking damage grant 2% AD/AP up to 25 stacks.',
  },
  rapidfirecannon: {
    nameEn: 'Red Buff',
    descEn: '+40% AS, +6% Damage Amp. Attacks Burn 1% max Health and apply 33% Wound.',
  },
  warmogsarmor: {
    nameEn: "Warmog's Armor",
    descEn: '+600 Health, +12% Max Health.',
  },
  dragonsclaw: {
    nameEn: "Dragon's Claw",
    descEn: '+75 MR. Regenerate 5% max Health every 2 seconds.',
  },
  bramblevest: {
    nameEn: 'Bramble Vest',
    descEn: '+70 Armor. Reduce attack damage taken by 8% and reflect magic damage when struck.',
  },
  gargoylestoneplate: {
    nameEn: 'Gargoyle Stoneplate',
    descEn: '+30 Armor, +30 MR, +100 Health. Gain +10 Armor & MR per enemy targeting the holder.',
  },
  nightharvester: {
    nameEn: 'Steadfast Heart',
    descEn: '+250 Health, +20 Armor, +20% Crit. Reduce damage taken by 8% (15% below 50% Health).',
  },
  frozenheart: {
    nameEn: "Protector's Vow",
    descEn: '+20 Armor, +30 Mana. Below 40% Health, gain a shield and grant 20 Armor/MR to nearby allies.',
  },
  crownguard: {
    nameEn: 'Crownguard',
    descEn: SET19_REWORKED_ITEMS.TFT_Item_Crownguard.descriptionEn,
  },
  redemption: {
    nameEn: 'Spirit Visage',
    descEn: '+300 Health. Restore 2% missing Health every second.',
  },
  ionicspark: {
    nameEn: 'Ionic Spark',
    descEn: '+15 AP, +25 MR, +150 Health. Shreds 30% MR of enemies within 2 hexes.',
  },
  quicksilver: {
    nameEn: 'Quicksilver',
    descEn: '+30 MR, +20% Crit Chance. Crowd control immunity for the first 14s of combat.',
  },
  redbuff: {
    nameEn: 'Sunfire Cape',
    descEn: '+20 Armor, +150 Health. Every 2s, Burn an enemy within 2 hexes for true damage.',
  },
  spectralgauntlet: {
    nameEn: 'Evenshroud',
    descEn: '+150 Health, +20 MR. Sunder 30% Armor of enemies within 2 hexes.',
  },
  adaptivehelm: {
    nameEn: 'Adaptive Helm',
    descEn: '+15 Mana, +20 MR, +15 AP. Frontline gains Armor/MR; backline gains AP.',
  },
  hextechgunblade: {
    nameEn: 'Hextech Gunblade',
    descEn: '+10% AD, +10 AP. Gain 22% Omnivamp and heal the lowest-Health ally.',
  },
  powergauntlet: {
    nameEn: "Striker's Flail",
    descEn: '+150 Health, +20% Crit, +10 AP, +10% AS. Hitting shielded enemies grants +25% Damage Amp.',
  },
  thiefsgloves: {
    nameEn: "Thief's Gloves",
    descEn: '+150 Health, +20% Crit Chance. Equip 2 random temporary items each round.',
  },
  runaanshurricane: {
    nameEn: "Kraken's Fury",
    descEn: '+10% AD, +10% AS, +20 MR. Attacks grant 3.5% stacking AD (max 15) and +15% AS at full stacks.',
  },
  statikkshiv: {
    nameEn: 'Void Staff',
    descEn: '+35 AP, +15% AS. Attacks and abilities Shred 30% MR for 5 seconds.',
  },
  forceofnature: {
    nameEn: "Tactician's Crown",
    descEn: '+1 Team Size. Increases your maximum team size by +1.',
  },
  tacticiansring: {
    nameEn: "Tactician's Cape",
    descEn: '+1 team size. 10% chance to drop 1 gold after each round.',
  },
  tacticiansscepter: {
    nameEn: "Tactician's Shield",
    descEn: '+1 team size. Your team gains +10% maximum Health.',
  },
  ornnmuramana: {
    nameEn: 'Manazane',
    descEn: '+15% AD, +15% AS, +15 Mana. After first cast, restore 120 Mana over 5 seconds.',
  },
  ornninfinityforce: {
    nameEn: 'Trinity Force',
    descEn: '+25% AD, +25 AP, +25% AS, +25 Armor, +25 MR, +250 Health, +25 Mana.',
  },
  ornnzhonyasparadox: {
    nameEn: "Zhonya's Paradox",
    descEn: '+45 AP, +30 Armor, +30 MR. At 40% Health, enter stasis for 3s.',
  },
  ornntrickstersglass: {
    nameEn: "Trickster's Glass",
    descEn: '+15 Armor, +15 MR, +15% AS, +15% Crit. Summon a clone with 70% max Health.',
  },
  ornneternalwinter: {
    nameEn: 'Eternal Winter',
    descEn: '+200 Health, +20 Armor, +20 MR. Attackers are Chilled by 20% AS and Frozen after 7 hits.',
  },
  ornnhullbreaker: {
    nameEn: 'Hullcrusher',
    descEn: '+30% AS, +35 Armor, +35 MR. If no adjacent allies at combat start, gain +550 Health.',
  },
  artifactstatikkshiv: {
    nameEn: 'Statikk Shiv (Artifact)',
    descEn: '+30% AS, +30 AP. Attacks launch chain lightning across 4 enemies.',
  },
  artifactwitheringrelic: {
    nameEn: 'Withering Relic',
    descEn: '+250 Health, +25 AP. Damage dealt applies Burn and Wound.',
  },
  artifacttheindomitable: {
    nameEn: 'The Indomitable',
    descEn: '+400 Health, +30 Armor, +30 MR. Crowd control immunity for the first 10 seconds.',
  },
  artifactinnervatinglocket: {
    nameEn: 'Innervating Locket',
    descEn: '+150 Health, +15 Mana. On cast, heal 2% max Health and restore Mana.',
  },
  supportlocket: {
    nameEn: 'Locket of the Iron Solari',
    descEn: '+250 Health. Combat start: Shield the holder and allies within 2 hexes for 15 seconds.',
  },
  supportzzrotportal: {
    nameEn: "Zz'Rot Portal",
    descEn: '+150 Health, +15% AS. On death, summon a Voidspawn that taunts nearby foes.',
  },
  supportchalice: {
    nameEn: 'Chalice of Power',
    descEn: '+200 Health, +20 Mana. Combat start: Grant 30 AP to the holder and 2 adjacent allies.',
  },
  supportzephyr: {
    nameEn: 'Zephyr',
    descEn: '+150 Health, +15% AS. Combat start: Banish the opposite-hex enemy for 5 seconds.',
  },
  supportzekesherald: {
    nameEn: "Zeke's Herald",
    descEn: '+150 Health, +15% AD. Grant 30% Attack Speed to the holder and 2 adjacent allies.',
  },
  supportaegisofthelegion: {
    nameEn: 'Aegis of the Legion',
    descEn: '+250 Health. Combat start: Grant 30 Armor and MR to all allies in the same row.',
  },
  infinityedgeradiant: {
    nameEn: 'Zenith Edge (Radiant)',
    descEn: '+65% AD, +75% Crit Chance. Abilities can crit and gain +10% Crit Damage.',
  },
  rabadonsdeathcapradiant: {
    nameEn: "Rabadon's Ascended Deathcap",
    descEn: '+90 AP, +50% Magic Damage Amplification.',
  },
  warmogsarmorradiant: {
    nameEn: "Warmog's Pride (Radiant)",
    descEn: '+1200 Health, +20% Max Health. Regenerate 1% max Health per second.',
  },
  bluebuffradiant: {
    nameEn: 'Blue Blessing (Radiant)',
    descEn: '+40 Mana, +30% AD, +30 AP. Reduce max Mana by 10 and gain 20% Damage Amp.',
  },
  bloodthirsterradiant: {
    nameEn: 'Blessed Bloodthirster',
    descEn: '+40% AD, +40 MR, +40% Omnivamp. Gain a 40% max Health shield.',
  },
  spearofshojinradiant: {
    nameEn: 'Spear of Hirana (Radiant)',
    descEn: '+35% AD, +35 AP, +20 Mana. Attacks restore 10 additional Mana.',
  },
  guinsoosragebladeradiant: {
    nameEn: "Guinsoo's Reckoning (Radiant)",
    descEn: '+20% AS, +20 AP. Attacks grant +10% stacking Attack Speed indefinitely.',
  },
};

export interface BaseComponent {
  id: string;
  name: string;
  iconUrl: string;
  statSummary?: string;
  description?: string;
}

// ── 10 Base Components (Standard 8 + Spatula + Frying Pan) ───────────────────

export const TFT_BASE_COMPONENTS: BaseComponent[] = [
  {
    id: 'BFSword',
    name: 'Kiếm B.F',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bfsword.png',
    statSummary: '+10% SMCK',
    description: '+10% Sức mạnh Công kích. Nguyên liệu cốt lõi cho các trang bị sát thương vật lý.',
  },
  {
    id: 'RecurveBow',
    name: 'Cung Gỗ',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_recurvebow.png',
    statSummary: '+10% Tốc Đánh',
    description: '+10% Tốc độ Đánh. Nguyên liệu cốt lõi cho các trang bị tốc đánh và xuyên giáp.',
  },
  {
    id: 'NeedlesslyLargeRod',
    name: 'Gậy Quá Khổ',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_needlesslylargerod.png',
    statSummary: '+10 SMPT',
    description: '+10 Sức mạnh Phép thuật. Nguyên liệu cốt lõi cho các trang bị pháp sư.',
  },
  {
    id: 'TearOfTheGoddess',
    name: 'Nước Mắt Nữ Thần',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tearofthegoddess.png',
    statSummary: '+15 Năng Lượng',
    description: '+15 Năng lượng khởi đầu. Giúp tướng tung kỹ năng lần đầu sớm hơn trong giao tranh.',
  },
  {
    id: 'ChainVest',
    name: 'Giáp Lưới',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_chainvest.png',
    statSummary: '+20 Giáp',
    description: '+20 Giáp. Giảm sát thương vật lý nhận vào cho tuyến chống chịu.',
  },
  {
    id: 'NegatronCloak',
    name: 'Áo Choàng Bạc',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_negatroncloak.png',
    statSummary: '+20 Kháng Phép',
    description: '+20 Kháng phép. Giảm sát thương phép thuật và hỗ trợ trang bị kháng khống chế.',
  },
  {
    id: 'GiantsBelt',
    name: 'Đai Khổng Lồ',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_giantsbelt.png',
    statSummary: '+150 Máu',
    description: '+150 Máu tối đa. Nền tảng chống chịu và trang bị gây hiệu ứng Vết Thương Sâu.',
  },
  {
    id: 'SparringGloves',
    name: 'Găng Đấu Tập',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_sparringgloves.png',
    statSummary: '+20% Chí Mạng',
    description: '+20% Tỉ lệ Chí mạng. Mở khóa khả năng chí mạng cho cả sát thương vật lý lẫn phép thuật.',
  },
  {
    id: 'Spatula',
    name: 'Xẻng Vàng',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spatula.png',
    statSummary: 'Ấn Tộc (Origin)',
    description: 'Kết hợp với 8 mảnh trang bị cơ bản để rèn Ấn Tộc hoặc ghép Vương Miện / Áo Choàng Chiến Thuật.',
  },
  {
    id: 'FryingPan',
    name: 'Chảo Vàng',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_fryingpan.png',
    statSummary: 'Ấn Hệ (Class)',
    description: 'Kết hợp với 8 mảnh trang bị cơ bản để rèn Ấn Hệ hoặc ghép Lá Chắn / Áo Choàng Chiến Thuật.',
  },
];

export const COMPONENT_NAME_TO_ID: Record<string, string> = {
  'Kiếm B.F': 'BFSword',
  'BFSword': 'BFSword',
  'Cung Gỗ': 'RecurveBow',
  'RecurveBow': 'RecurveBow',
  'Gậy Quá Khổ': 'NeedlesslyLargeRod',
  'NeedlesslyLargeRod': 'NeedlesslyLargeRod',
  'Nước Mắt Nữ Thần': 'TearOfTheGoddess',
  'Nước Mắt': 'TearOfTheGoddess',
  'TearOfTheGoddess': 'TearOfTheGoddess',
  'Giáp Lưới': 'ChainVest',
  'ChainVest': 'ChainVest',
  'Áo Choàng Bạc': 'NegatronCloak',
  'NegatronCloak': 'NegatronCloak',
  'Đai Khổng Lồ': 'GiantsBelt',
  'GiantsBelt': 'GiantsBelt',
  'Găng Đấu Tập': 'SparringGloves',
  'SparringGloves': 'SparringGloves',
  'Xẻng Vàng': 'Spatula',
  'Xẻng': 'Spatula',
  'Spatula': 'Spatula',
  'Chảo Vàng': 'FryingPan',
  'Chảo': 'FryingPan',
  'FryingPan': 'FryingPan',
};

// ── Standard Completed Items ────────────────────────────────────────────────

export const TFT_STANDARD_ITEMS: Record<string, ItemMeta> = {
  // AD / Physical
  infinity_edge: {
    id: 'TFT_Item_InfinityEdge',
    name: 'Vô Cực Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
    recipe: ['Kiếm B.F', 'Găng Đấu Tập'],
    description: '+35% SMCK, +35% Tỉ lệ Chí mạng. Sát thương kỹ năng có thể chí mạng.',
    category: 'standard',
  },
  last_whisper: {
    id: 'TFT_Item_LastWhisper',
    name: 'Cung Xanh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
    recipe: ['Cung Gỗ', 'Găng Đấu Tập'],
    description: '+15% SMCK, +20% Tốc độ đánh, +20% Chí mạng. Đòn đánh giảm 30% Giáp mục tiêu.',
    category: 'standard',
  },
  bloodthirster: {
    id: 'TFT_Item_Bloodthirster',
    name: 'Huyết Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
    recipe: ['Kiếm B.F', 'Áo Choàng Bạc'],
    description: '+20% SMCK, +20 Kháng phép, +20% Hút máu toàn phần. Nhận lá chắn 25% Máu tối đa khi dưới 40% máu.',
    category: 'standard',
  },
  giant_slayer: {
    id: 'TFT_Item_MadredsBloodrazor',
    name: 'Diệt Khổng Lồ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_madredsbloodrazor.png',
    recipe: ['Kiếm B.F', 'Cung Gỗ'],
    description: '+30% SMCK, +10% Tốc đánh, +20 SMPT. Gây thêm 25% sát thương lên kẻ địch có trên 1750 Máu.',
    category: 'standard',
  },
  deathblade: {
    id: 'TFT_Item_Deathblade',
    name: 'Kiếm Tử Thần',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_deathblade.png',
    recipe: ['Kiếm B.F', 'Kiếm B.F'],
    description: '+50% SMCK, +8% Khuếch đại sát thương.',
    category: 'standard',
  },
  edge_of_night: {
    id: 'TFT_Item_GuardianAngel',
    name: 'Áo Choàng Bóng Tối',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guardianangel.png',
    recipe: ['Kiếm B.F', 'Giáp Lưới'],
    description: '+10% SMCK, +10 SMPT, +15% Tốc Đánh, +20 Giáp. Khi còn 60% Máu, trở nên không thể bị nhắm tới trong thoáng chốc, loại bỏ mọi hiệu ứng bất lợi và hồi lại 20% Máu đã mất.',
    statBonuses: ['+10% SMCK', '+10 SMPT', '+15% Tốc Đánh', '+20 Giáp'],
    category: 'standard',
  },
  steraks_gage: {
    id: 'TFT_Item_SteraksGage',
    name: 'Móng Vuốt Sterak',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
    recipe: ['Kiếm B.F', 'Đai Khổng Lồ'],
    description: '+15% SMCK, +200 Máu. Khi dưới 60% Máu nhận thêm 35% SMCK và lá chắn lớn.',
    category: 'standard',
  },

  // AP / Magic
  spear_of_shojin: {
    id: 'TFT_Item_SpearOfShojin',
    name: 'Ngọn Giáo Shojin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
    recipe: ['Kiếm B.F', 'Nước Mắt Nữ Thần'],
    description: '+20% SMCK, +20 SMPT, +15 Năng lượng. Đòn đánh hồi thêm 5 Năng lượng.',
    category: 'standard',
  },
  blue_buff: {
    id: 'TFT_Item_BlueBuff',
    name: 'Bùa Xanh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
    recipe: ['Nước Mắt Nữ Thần', 'Nước Mắt Nữ Thần'],
    description: SET19_REWORKED_ITEMS.TFT_Item_BlueBuff.descriptionVi,
    statBonuses: SET19_REWORKED_ITEMS.TFT_Item_BlueBuff.statBonusesVi,
    category: 'standard',
  },
  jeweled_gauntlet: {
    id: 'TFT_Item_JeweledGauntlet',
    name: 'Găng Bảo Thạch',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
    recipe: ['Gậy Quá Khổ', 'Găng Đấu Tập'],
    description: '+35 SMPT, +35% Tỉ lệ Chí mạng. Sát thương phép có thể chí mạng.',
    category: 'standard',
  },
  rabadons_deathcap: {
    id: 'TFT_Item_RabadonsDeathcap',
    name: 'Mũ Phù Thủy Rabadon',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
    recipe: ['Gậy Quá Khổ', 'Gậy Quá Khổ'],
    description: SET19_REWORKED_ITEMS.TFT_Item_RabadonsDeathcap.descriptionVi,
    statBonuses: SET19_REWORKED_ITEMS.TFT_Item_RabadonsDeathcap.statBonusesVi,
    category: 'standard',
  },
  archangels_staff: {
    id: 'TFT_Item_ArchangelsStaff',
    name: 'Quyền Trượng Đại Thiên Sứ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_archangelsstaff.png',
    recipe: ['Gậy Quá Khổ', 'Nước Mắt Nữ Thần'],
    description: '+20 SMPT, +15 Năng lượng. Mỗi 5 giây nhận thêm 30 SMPT trong giao tranh.',
    category: 'standard',
  },
  nashors_tooth: {
    id: 'TFT_Item_Leviathan',
    name: 'Nanh Nashor',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_leviathan.png',
    recipe: ['Cung Gỗ', 'Đai Khổng Lồ'],
    description: '+30 SMPT, +10% Tốc đánh, +150 Máu. Sau khi dùng kỹ năng nhận 40% Tốc đánh trong 5 giây.',
    category: 'standard',
  },
  morellonomicon: {
    id: 'TFT_Item_Morellonomicon',
    name: 'Quỷ Thư Morello',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_morellonomicon.png',
    recipe: ['Gậy Quá Khổ', 'Đai Khổng Lồ'],
    description: '+25 SMPT, +150 Máu, +10% Tốc đánh. Kỹ năng thiêu đốt 1% Máu tối đa mỗi giây và gây Vết Thương Sâu.',
    category: 'standard',
  },

  // Attack Speed / Hybrid
  guinsoos_rageblade: {
    id: 'TFT_Item_GuinsoosRageblade',
    name: 'Cuồng Đao Guinsoo',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
    recipe: ['Cung Gỗ', 'Gậy Quá Khổ'],
    description: '+10% Tốc đánh, +10 SMPT. Mỗi đòn đánh tăng 5% Tốc đánh cộng dồn vô hạn.',
    category: 'standard',
  },
  hand_of_justice: {
    id: 'TFT_Item_UnstableConcoction',
    name: 'Bàn Tay Công Lý',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unstableconcoction.png',
    recipe: ['Nước Mắt Nữ Thần', 'Găng Đấu Tập'],
    description: '+15 Năng lượng, +20% Chí mạng. Nhận 15% Hút máu toàn phần hoặc +15% Sát thương.',
    category: 'standard',
  },
  titans_resolve: {
    id: 'TFT_Item_TitansResolve',
    name: 'Quyền Năng Khổng Lồ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
    recipe: ['Cung Gỗ', 'Giáp Lưới'],
    description: '+10% Tốc đánh, +20 Giáp. Khi tấn công hoặc chịu sát thương nhận thêm 2% SMCK/SMPT (tối đa 25 lần).',
    category: 'standard',
  },
  red_buff: {
    id: 'TFT_Item_RapidFireCannon',
    name: 'Bùa Đỏ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rapidfirecannon.png',
    recipe: ['Cung Gỗ', 'Cung Gỗ'],
    description: '+40% Tốc đánh, +6% Khuếch đại sát thương. Đòn đánh thiêu đốt 1% Máu tối đa và gây 33% Vết Thương Sâu.',
    category: 'standard',
  },

  // Tank / Defense
  warmogs_armor: {
    id: 'TFT_Item_WarmogsArmor',
    name: 'Giáp Máu Warmog',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
    recipe: ['Đai Khổng Lồ', 'Đai Khổng Lồ'],
    description: '+600 Máu, +12% Máu tối đa.',
    category: 'standard',
  },
  dragons_claw: {
    id: 'TFT_Item_DragonsClaw',
    name: 'Vuốt Rồng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
    recipe: ['Áo Choàng Bạc', 'Áo Choàng Bạc'],
    description: '+75 Kháng phép. Hồi 5% Máu tối đa mỗi 2 giây.',
    category: 'standard',
  },
  bramble_vest: {
    id: 'TFT_Item_BrambleVest',
    name: 'Áo Choàng Gai',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bramblevest.png',
    recipe: ['Giáp Lưới', 'Giáp Lưới'],
    description: '+70 Giáp. Giảm 8% sát thương từ đòn đánh thường, phản lại sát thương phép khi bị đánh trúng.',
    category: 'standard',
  },
  gargoyle_stoneplate: {
    id: 'TFT_Item_GargoyleStoneplate',
    name: 'Thú Tượng Thạch Giáp',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
    recipe: ['Giáp Lưới', 'Áo Choàng Bạc'],
    description: '+30 Giáp, +30 Kháng phép, +100 Máu. Mỗi kẻ địch nhắm vào chủ sở hữu tăng thêm +10 Giáp & Kháng phép.',
    category: 'standard',
  },
  steadfast_heart: {
    id: 'TFT_Item_NightHarvester',
    name: 'Trái Tim Kiên Định',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_nightharvester.png',
    recipe: ['Găng Đấu Tập', 'Giáp Lưới'],
    description: '+250 Máu, +20 Giáp, +20% Chí mạng. Giảm 8% sát thương gánh chịu (tăng lên 15% khi dưới 50% Máu).',
    category: 'standard',
  },
  protectors_vow: {
    id: 'TFT_Item_FrozenHeart',
    name: 'Lời Thề Hộ Vệ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_frozenheart.png',
    recipe: ['Giáp Lưới', 'Nước Mắt Nữ Thần'],
    description: '+20 Giáp, +30 Năng lượng. Khi dưới 40% Máu nhận lá chắn và 20 Giáp/Kháng phép cho đồng minh gần kề.',
    category: 'standard',
  },
  crownguard: {
    id: 'TFT_Item_Crownguard',
    name: 'Vương Miện Hoàng Gia',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
    recipe: ['Gậy Quá Khổ', 'Giáp Lưới'],
    description: SET19_REWORKED_ITEMS.TFT_Item_Crownguard.descriptionVi,
    statBonuses: SET19_REWORKED_ITEMS.TFT_Item_Crownguard.statBonusesVi,
    category: 'standard',
  },
  redemption: {
    id: 'TFT_Item_Redemption',
    name: 'Giáp Tâm Linh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spiritvisagerr.png',
    recipe: ['Nước Mắt Nữ Thần', 'Đai Khổng Lồ'],
    description: '+300 Máu. Hồi lại 2% Máu đã mất mỗi giây.',
    category: 'standard',
  },
  ionic_spark: {
    id: 'TFT_Item_IonicSpark',
    name: 'Nỏ Sét',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_ionicspark.png',
    recipe: ['Gậy Quá Khổ', 'Áo Choàng Bạc'],
    description: '+15 SMPT, +25 Kháng phép, +150 Máu. Kẻ địch trong phạm vi 2 ô bị giảm 30% Kháng phép.',
    category: 'standard',
  },
  quicksilver: {
    id: 'TFT_Item_Quicksilver',
    name: 'Áo Choàng Thủy Ngân',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_quicksilver.png',
    recipe: ['Áo Choàng Bạc', 'Găng Đấu Tập'],
    description: '+30 Kháng phép, +20% Chí mạng. Miễn nhiễm khống chế trong 14 giây đầu giao tranh.',
    category: 'standard',
  },
  sunfire_cape: {
    id: 'TFT_Item_RedBuff',
    name: 'Áo Choàng Lửa',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_redbuff.png',
    recipe: ['Giáp Lưới', 'Đai Khổng Lồ'],
    description: '+20 Giáp, +150 Máu. Mỗi 2 giây thiêu đốt kẻ địch trong phạm vi 2 ô gây sát thương chuẩn.',
    category: 'standard',
  },
  spectral_gauntlet: {
    id: 'TFT_Item_SpectralGauntlet',
    name: 'Giáp Vai Nguyệt Thần',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spectralgauntlet.png',
    recipe: ['Áo Choàng Bạc', 'Đai Khổng Lồ'],
    description: '+150 Máu, +20 Kháng phép. Kẻ địch trong phạm vi 2 ô chịu Phân Tách 30% Giáp.',
    category: 'standard',
  },
  adaptive_helm: {
    id: 'TFT_Item_AdaptiveHelm',
    name: 'Mũ Thích Nghi',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_adaptivehelm.png',
    recipe: ['Nước Mắt Nữ Thần', 'Áo Choàng Bạc'],
    description: '+15 Năng lượng, +20 Kháng phép, +15 SMPT. Hàng trước nhận Giáp/Kháng phép, hàng sau nhận SMPT.',
    category: 'standard',
  },
  hextech_gunblade: {
    id: 'TFT_Item_HextechGunblade',
    name: 'Kiếm Súng Hextech',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_hextechgunblade.png',
    recipe: ['Kiếm B.F', 'Gậy Quá Khổ'],
    description: '+10 SMCK, +10 SMPT. Nhận 22% Hút máu toàn phần và hồi máu cho đồng minh thấp máu nhất.',
    category: 'standard',
  },
  guardbreaker: {
    id: 'TFT_Item_PowerGauntlet',
    name: 'Chùy Đoản Côn',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_powergauntlet.png',
    recipe: ['Găng Đấu Tập', 'Đai Khổng Lồ'],
    description: '+150 Máu, +20% Chí mạng, +10 SMPT, +10% Tốc đánh. Tấn công lá chắn giúp tăng 25% sát thương.',
    category: 'standard',
  },
  thiefs_gloves: {
    id: 'TFT_Item_ThiefsGloves',
    name: 'Găng Đạo Tặc',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_thiefsgloves.png',
    recipe: ['Găng Đấu Tập', 'Găng Đấu Tập'],
    description: '+150 Máu, +20% Tỉ lệ Chí mạng. Mỗi vòng nhận 2 trang bị tạm thời ngẫu nhiên.',
    category: 'standard',
  },
  runaans_hurricane: {
    id: 'TFT_Item_RunaansHurricane',
    name: 'Thịnh Nộ Thủy Quái',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_krakenslayer.png',
    recipe: ['Cung Gỗ', 'Áo Choàng Bạc'],
    description: '+10% SMCK, +10% Tốc đánh, +20 Kháng phép. Đòn đánh cho 3.5% SMCK cộng dồn (tối đa 15 lần), sau 15 đòn nhận thêm 15% Tốc đánh.',
    category: 'standard',
  },
  statikk_shiv: {
    id: 'TFT_Item_StatikkShiv',
    name: 'Trượng Hư Vô',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_voidstaff.png',
    recipe: ['Cung Gỗ', 'Nước Mắt Nữ Thần'],
    description: '+35 SMPT, +15% Tốc đánh. Sát thương từ đòn đánh và kỹ năng Cào Xé 30% Kháng phép mục tiêu trong 5 giây.',
    category: 'standard',
  },
};

// ── Craftable Set 19 Emblems (Spatula & Frying Pan Matrix) + Tactician Items ──

const SET19_EMBLEM_MAP: Record<string, ItemMeta> = (() => {
  const rec: Record<string, ItemMeta> = {};
  for (const emb of SET19_EMBLEMS) {
    const statBonuses = extractLeadingItemStats(emb.descriptionVi);
    rec[emb.key] = {
      id: emb.id,
      name: emb.name,
      icon_url: emb.iconUrl,
      recipe: emb.recipeVi,
      description: emb.descriptionVi,
      ...(statBonuses.length > 0 ? { statBonuses } : {}),
      category: 'emblem',
    };
  }
  return rec;
})();

export const TFT_EMBLEM_ITEMS: Record<string, ItemMeta> = {
  ...SET19_EMBLEM_MAP,

  // Tactician Items (Spatula & Pan Combos)
  tacticians_crown: {
    id: 'TFT_Item_ForceOfNature',
    name: 'Vương Miện Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_forceofnature.png',
    recipe: ['Xẻng Vàng', 'Xẻng Vàng'],
    description: '+1 Quy mô đội hình. Tăng quy mô tối đa của đội hình thêm +1 vị trí tướng.',
    statBonuses: ['+1 Quy mô đội hình'],
    category: 'emblem',
  },
  tacticians_cape: {
    id: 'TFT_Item_TacticiansRing',
    name: 'Áo Choàng Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansring.png',
    recipe: ['Xẻng Vàng', 'Chảo Vàng'],
    description: '+1 quy mô đội hình. Tăng 10% cơ hội rơi 1 vàng sau mỗi vòng đấu.',
    statBonuses: ['+1 Quy mô đội hình'],
    category: 'emblem',
  },
  tacticians_shield: {
    id: 'TFT_Item_TacticiansScepter',
    name: 'Lá Chắn Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansscepter.png',
    recipe: ['Chảo Vàng', 'Chảo Vàng'],
    description: '+1 quy mô đội hình. Toàn đội nhận thêm 10% Máu tối đa.',
    statBonuses: ['+1 Quy mô đội hình'],
    category: 'emblem',
  },
};

// ── Ornn Artifact Items (Verified Set 19 Pool) ──────────────────────────────

export const TFT_ARTIFACT_ITEMS: Record<string, ItemMeta> = {
  muramana: {
    id: 'TFT4_Item_OrnnMuramana',
    name: 'Thánh Kiếm Manazane',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornnmuramana.png',
    description: '+15 SMCK, +15% Tốc đánh, +15 Năng lượng. Sau khi dùng kỹ năng lần đầu, hồi 120 Năng lượng trong 5 giây.',
    category: 'artifact',
  },
  infinity_force: {
    id: 'TFT4_Item_OrnnInfinityForce',
    name: 'Tam Luyện Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornninfinityforce.png',
    description: '+25 SMCK, +25 SMPT, +25% Tốc đánh, +25 Giáp, +25 Kháng phép, +250 Máu, +25 Năng lượng.',
    category: 'artifact',
  },
  zhonyas_paradox: {
    id: 'TFT4_Item_OrnnZhonyasParadox',
    name: 'Lưỡng Cực Zhonya',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornnzhonyasparadox.png',
    description: '+45 SMPT, +30 Giáp, +30 Kháng phép. Khi tụt xuống dưới 40% Máu, hóa vàng không thể bị chỉ định trong 3 giây.',
    category: 'artifact',
  },
  tricksters_glass: {
    id: 'TFT9_Item_OrnnTrickstersGlass',
    name: 'Gương Lừa Gạt',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft9_item_ornntrickstersglass.png',
    description: '+15 Giáp, +15 Kháng phép, +15% Tốc đánh, +15% Chí mạng. Tạo một bản sao có 70% Máu tối đa.',
    category: 'artifact',
  },
  eternal_winter: {
    id: 'TFT4_Item_OrnnEternalWinter',
    name: 'Mùa Đông Vĩnh Cửu',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornneternalwinter.png',
    description: '+200 Máu, +20 Giáp, +20 Kháng phép. Kẻ địch tấn công chủ sở hữu bị giảm 20% Tốc đánh, tích đủ 7 lần bị Đóng Băng.',
    category: 'artifact',
  },
  hullbreaker: {
    id: 'TFT9_Item_OrnnHullbreaker',
    name: 'Thần Búa Tiến Công',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/ornn_items/tft9_ornnitem_hullbreaker.png',
    description: '+30% Tốc đánh, +35 Giáp, +35 Kháng phép. Nếu bắt đầu giao tranh không có đồng minh kề cạnh nhận thêm 550 Máu.',
    category: 'artifact',
  },
  artifact_statikk: {
    id: 'TFT_Item_Artifact_StatikkShiv',
    name: 'Dao Điện Statikk',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_stattikshiv.png',
    description: '+30% Tốc đánh, +30 SMPT. Mỗi đòn đánh phóng tia sét gây sát thương phép lan ra 4 mục tiêu.',
    category: 'artifact',
  },
  withering_relic: {
    id: 'TFT_Item_Artifact_WitheringRelic',
    name: 'Di Vật Tàn Úa',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_witheringrelic.png',
    description: '+250 Máu, +25 SMPT. Sát thương gây ra áp dụng hiệu ứng thiêu đốt và làm giảm hồi phục của mục tiêu.',
    category: 'artifact',
  },
  the_indomitable: {
    id: 'TFT_Item_Artifact_TheIndomitable',
    name: 'Bất Khuất',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_theindomitable.png',
    description: '+400 Máu, +30 Giáp, +30 Kháng phép. Miễn nhiễm hiệu ứng khống chế cứng trong 10 giây đầu.',
    category: 'artifact',
  },
  innervating_locket: {
    id: 'TFT_Item_Artifact_InnervatingLocket',
    name: 'Dây Chuyền Tự Lực',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_innervatinglocket.png',
    description: '+150 Máu, +15 Năng lượng. Khi tung chiêu, hồi phục 2% Máu tối đa và hồi thêm Năng lượng cho bản thân.',
    category: 'artifact',
  },
};

// ── Special Items (Support & Radiant) ───────────────────────────────────────

export const TFT_SPECIAL_ITEMS: Record<string, ItemMeta> = {
  prismatic_crownguard: {
    id: 'prismatic-crownguard',
    name: 'Vương Miện Hoàng Gia Lăng Kính',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
    description: 'Trang bị Ánh Sáng chống chịu.',
    category: 'special',
  },
  // Support
  support_locket: {
    id: 'TFT_Item_SupportLocket',
    name: 'Dây Chuyền Solari',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
    description: '+250 Máu. Bắt đầu giao tranh: Chủ sở hữu và đồng minh trong phạm vi 2 ô nhận lá chắn lớn trong 15 giây.',
    category: 'special',
  },
  support_zzrot: {
    id: 'TFT_Item_SupportZzrotPortal',
    name: 'Thông Đạo Zz\'Rot',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
    description: '+150 Máu, +15% Tốc đánh. Khi chết, triệu hồi một Bọ Hư Không khiêu khích kẻ địch gần kề.',
    category: 'special',
  },
  support_chalice: {
    id: 'TFT_Item_SupportChalice',
    name: 'Chén Sức Mạnh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_archangelsstaff.png',
    description: '+200 Máu, +20 Năng lượng. Khi bắt đầu giao tranh, ban thêm 30 SMPT cho chủ sở hữu và 2 đồng minh bên cạnh.',
    category: 'special',
  },
  support_zephyr: {
    id: 'TFT_Item_SupportZephyr',
    name: 'Phong Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_quicksilver.png',
    description: '+150 Máu, +15% Tốc đánh. Khi bắt đầu giao tranh, tạo lốc cô lập kẻ địch đối diện trong 5 giây.',
    category: 'special',
  },
  support_zekes: {
    id: 'TFT_Item_SupportZekesHerald',
    name: 'Cờ Lệnh Zeke',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
    description: '+150 Máu, +15% SMCK. Ban thêm 30% Tốc đánh cho chủ sở hữu và 2 đồng minh bên cạnh.',
    category: 'special',
  },
  support_aegis: {
    id: 'TFT_Item_SupportAegisOfTheLegion',
    name: 'Lá Chắn Quân Đoàn',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
    description: '+250 Máu. Bắt đầu giao tranh: Ban thêm 30 Giáp và Kháng phép cho toàn bộ đồng minh cùng hàng.',
    category: 'special',
  },

  // Radiant
  radiant_ie: {
    id: 'TFT5_Item_InfinityEdgeRadiant',
    name: 'Vô Cực Kiếm Ánh Sáng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
    description: '+65% SMCK, +75% Tỉ lệ Chí mạng. Sát thương kỹ năng có thể chí mạng. Nhận thêm 10% Sát thương Chí mạng.',
    category: 'special',
  },
  radiant_deathcap: {
    id: 'TFT5_Item_RabadonsDeathcapRadiant',
    name: 'Mũ Phù Thủy Ánh Sáng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
    description: '+90 SMPT, +50% Khuếch đại sát thương phép thuật.',
    category: 'special',
  },
  radiant_warmogs: {
    id: 'TFT5_Item_WarmogsArmorRadiant',
    name: 'Giáp Máu Ánh Sáng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
    description: '+1200 Máu, +20% Máu tối đa. Hồi phục 1% Máu tối đa mỗi giây.',
    category: 'special',
  },
  radiant_blue: {
    id: 'TFT5_Item_BlueBuffRadiant',
    name: 'Bùa Xanh Ánh Sáng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
    description: '+40 Năng lượng, +30% SMCK, +30 SMPT. Giảm 10 Năng lượng tối đa và khuếch đại 20% sát thương.',
    category: 'special',
  },
  radiant_bt: {
    id: 'TFT5_Item_BloodthirsterRadiant',
    name: 'Huyết Kiếm Ánh Sáng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
    recipe: undefined,
    description: '+40% SMCK, +40 Kháng phép, +40% Hút máu toàn phần. Nhận lá chắn 40% Máu tối đa.',
    category: 'special',
  },
  radiant_shojin: {
    id: 'TFT5_Item_SpearOfShojinRadiant',
    name: 'Ngọn Giáo Hirana (Ánh Sáng)',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
    description: '+35% SMCK, +35 SMPT, +20 Năng lượng. Đòn đánh hồi thêm 10 Năng lượng.',
    category: 'special',
  },
  radiant_guinsoo: {
    id: 'TFT5_Item_GuinsoosRagebladeRadiant',
    name: 'Cuồng Đao Ánh Sáng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
    description: '+20% Tốc đánh, +20 SMPT. Mỗi đòn đánh cộng dồn +10% Tốc độ đánh không giới hạn.',
    category: 'special',
  },
};

// ── Combined Registry ───────────────────────────────────────────────────────

export const TFT_ALL_ITEMS: Record<string, ItemMeta> = {
  ...TFT_STANDARD_ITEMS,
  ...TFT_EMBLEM_ITEMS,
  ...TFT_ARTIFACT_ITEMS,
  ...TFT_SPECIAL_ITEMS,
};

/**
 * Normalizes item inputs (can be an item ID, Vietnamese name, or raw icon URL)
 * into a safe, valid CommunityDragon URL and metadata using TFT_ALL_ITEMS and resolveItemEntity.
 */
export function resolveItem(itemInput: string): ItemMeta {
  if (!itemInput) {
    return {
      id: 'unknown',
      name: 'Trang Bị',
      icon_url: '',
      category: 'standard',
    };
  }

  const catalogItem = findSetEquipment(ACTIVE_SET_ID, itemInput);
  if (catalogItem) {
    const { category, composition, desc_vi } = catalogItem.mechanics;
    return {
      id: catalogItem.id,
      name: catalogItem.name,
      icon_url: catalogItem.icon_url,
      recipe: composition?.length === 2 ? [
        findSetEquipment(ACTIVE_SET_ID, composition[0])?.name ?? composition[0],
        findSetEquipment(ACTIVE_SET_ID, composition[1])?.name ?? composition[1],
      ] : undefined,
      description: desc_vi,
      statBonuses: catalogItem.stats.statBonuses,
      category: category === 'emblem' || category === 'artifact' ? category :
        category === 'craftable' || category === 'component' ? 'standard' : 'special',
    };
  }

  const cleanInput = itemInput.trim().toLowerCase();

  // 1. Check exact dictionary match in all items
  for (const [key, item] of Object.entries(TFT_ALL_ITEMS)) {
    if (
      key === cleanInput ||
      item.id.toLowerCase() === cleanInput ||
      item.name.toLowerCase() === cleanInput
    ) {
      return item;
    }
  }

  // 2. Delegate to unified resolveItemEntity
  const resolvedEntity = resolveItemEntity(itemInput);

  // Cross-reference with all items for recipe info if matching
  for (const item of Object.values(TFT_ALL_ITEMS)) {
    if (
      item.id.toLowerCase() === resolvedEntity.id.toLowerCase() ||
      item.name.toLowerCase() === resolvedEntity.name.toLowerCase() ||
      (item.category !== 'emblem' &&
        resolvedEntity.icon_url &&
        item.icon_url.toLowerCase() === resolvedEntity.icon_url.toLowerCase())
    ) {
      return {
        ...item,
        name: resolvedEntity.name || item.name,
        icon_url: resolvedEntity.icon_url || item.icon_url,
      };
    }
  }

  return {
    id: resolvedEntity.id,
    name: resolvedEntity.name,
    icon_url: resolvedEntity.icon_url,
    description: resolvedEntity.name,
    category: 'standard',
  };
}
