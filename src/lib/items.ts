/**
 * TFT Tool — Standard Items Directory & CDragon Asset Resolvers
 *
 * Maps standard completed items, craftable emblems (Spatula & Frying Pan),
 * Ornn artifacts, and special items to authentic CommunityDragon URLs,
 * Vietnamese localized names, and recipe components.
 */

import { resolveItemEntity } from './adapters/item-resolver';

export interface ItemMeta {
  id: string;
  name: string;
  icon_url: string;
  recipe?: [string, string]; // [component1Name, component2Name]
  description?: string;
  category?: 'standard' | 'emblem' | 'artifact' | 'special';
}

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
    description: 'Khi tụt dưới 60% Máu, giải trừ hiệu ứng bất lợi và trở nên không thể bị chọn làm mục tiêu.',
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
    description: '+30 Năng lượng khởi đầu, +15% SMCK, +15 SMPT. Giảm 10 Năng lượng tối đa của kỹ năng.',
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
    description: '+50 SMPT, +20% Khuếch đại sát thương phép.',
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
    id: 'TFT_Item_RedBuff',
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
    id: 'TFT_Item_SteadfastHeart',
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
    description: '+20 SMPT, +20 Giáp, +100 Máu. Bắt đầu giao tranh nhận lá chắn bằng 30% Máu tối đa.',
    category: 'standard',
  },
  redemption: {
    id: 'TFT_Item_Redemption',
    name: 'Dây Chuyền Chuộc Tội',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/standard/redemption.png',
    recipe: ['Nước Mắt Nữ Thần', 'Đai Khổng Lồ'],
    description: '+15 Năng lượng, +150 Máu. Mỗi 5 giây hồi 15% Máu đã mất cho đồng minh trong phạm vi 1 ô.',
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
    id: 'TFT_Item_SunfireCape',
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
    name: 'Cuồng Cung Runaan',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_krakenslayer.png',
    recipe: ['Cung Gỗ', 'Áo Choàng Bạc'],
    description: '+20% Tốc đánh, +20 Kháng phép. Đòn đánh bắn tia phụ gây 55% SMCK lên kẻ địch kề cận.',
    category: 'standard',
  },
  statikk_shiv: {
    id: 'TFT_Item_StatikkShiv',
    name: 'Dao Điện Statikk',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_stattikshiv.png',
    recipe: ['Cung Gỗ', 'Nước Mắt Nữ Thần'],
    description: '+15 Năng lượng, +15% Tốc đánh, +15 SMPT. Mỗi đòn đánh thứ 3 giật sét Phân Tách 30% Kháng phép.',
    category: 'standard',
  },
};

// ── Craftable & Uncraftable Emblems (Spatula & Frying Pan Matrix) ────────────

export const TFT_EMBLEM_ITEMS: Record<string, ItemMeta> = {
  // Spatula + Components (8 Emblems)
  faerie_emblem: {
    id: 'DA_18_EmblemFae',
    name: 'Ấn Tiên Linh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
    recipe: ['Xẻng Vàng', 'Kiếm B.F'],
    description: 'Người mang nhận thêm tộc Tiên Linh.',
    category: 'emblem',
  },
  pyro_emblem: {
    id: 'DA_18_EmblemInferno',
    name: 'Ấn Hỏa Ngục',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_inferno.png',
    recipe: ['Xẻng Vàng', 'Cung Gỗ'],
    description: 'Người mang nhận thêm tộc Hỏa Ngục.',
    category: 'emblem',
  },
  spirit_emblem: {
    id: 'DA_18_EmblemBlossom',
    name: 'Ấn Hoa Linh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
    recipe: ['Xẻng Vàng', 'Gậy Quá Khổ'],
    description: 'Người mang nhận thêm tộc Hoa Linh.',
    category: 'emblem',
  },
  lunari_emblem: {
    id: 'DA_18_EmblemLunar',
    name: 'Ấn Mặt Trăng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
    recipe: ['Xẻng Vàng', 'Nước Mắt Nữ Thần'],
    description: 'Người mang nhận thêm tộc Mặt Trăng.',
    category: 'emblem',
  },
  elderwood_emblem: {
    id: 'DA_18_EmblemElderwood',
    name: 'Ấn Thần Rừng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
    recipe: ['Xẻng Vàng', 'Giáp Lưới'],
    description: 'Người mang nhận thêm tộc Thần Rừng.',
    category: 'emblem',
  },
  prankster_emblem: {
    id: 'DA_18_EmblemSprykin',
    name: 'Ấn Tinh Nghịch',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_sprykin.png',
    recipe: ['Xẻng Vàng', 'Áo Choàng Bạc'],
    description: 'Người mang nhận thêm tộc Tinh Nghịch.',
    category: 'emblem',
  },
  blackthorn_emblem: {
    id: 'DA_18_EmblemBlackthorn',
    name: 'Ấn Gai Đen',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
    recipe: ['Xẻng Vàng', 'Đai Khổng Lồ'],
    description: 'Người mang nhận thêm tộc Gai Đen.',
    category: 'emblem',
  },
  primal_emblem: {
    id: 'DA_18_EmblemPrimal',
    name: 'Ấn Nguyên Sinh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_primal.png',
    recipe: ['Xẻng Vàng', 'Găng Đấu Tập'],
    description: 'Người mang nhận thêm tộc Nguyên Sinh.',
    category: 'emblem',
  },

  // Frying Pan + Components (8 Emblems)
  hunter_emblem: {
    id: 'DA_18_EmblemHunter',
    name: 'Ấn Thợ Săn',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
    recipe: ['Chảo Vàng', 'Kiếm B.F'],
    description: 'Người mang nhận thêm hệ Thợ Săn.',
    category: 'emblem',
  },
  multistriker_emblem: {
    id: 'DA_18_EmblemRapidfire',
    name: 'Ấn Liên Kích',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
    recipe: ['Chảo Vàng', 'Cung Gỗ'],
    description: 'Người mang nhận thêm hệ Liên Kích.',
    category: 'emblem',
  },
  mage_emblem: {
    id: 'DA_18_EmblemSpellweaver',
    name: 'Ấn Thuật Sư',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
    recipe: ['Chảo Vàng', 'Gậy Quá Khổ'],
    description: 'Người mang nhận thêm hệ Thuật Sư.',
    category: 'emblem',
  },
  scholar_emblem: {
    id: 'DA_18_EmblemInvoker',
    name: 'Ấn Thuật Sĩ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_invoker.png',
    recipe: ['Chảo Vàng', 'Nước Mắt Nữ Thần'],
    description: 'Người mang nhận thêm hệ Thuật Sĩ.',
    category: 'emblem',
  },
  vanguard_emblem: {
    id: 'DA_18_EmblemVanguard',
    name: 'Ấn Tiên Phong',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_vanguard.png',
    recipe: ['Chảo Vàng', 'Giáp Lưới'],
    description: 'Người mang nhận thêm hệ Tiên Phong.',
    category: 'emblem',
  },
  blaster_emblem: {
    id: 'DA_18_EmblemSlayer',
    name: 'Ấn Tàn Phá',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_ravager.png',
    recipe: ['Chảo Vàng', 'Áo Choàng Bạc'],
    description: 'Người mang nhận thêm hệ Tàn Phá.',
    category: 'emblem',
  },
  bruiser_emblem: {
    id: 'DA_18_EmblemBrawler',
    name: 'Ấn Đấu Sĩ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
    recipe: ['Chảo Vàng', 'Đai Khổng Lồ'],
    description: 'Người mang nhận thêm hệ Đấu Sĩ.',
    category: 'emblem',
  },
  executioner_emblem: {
    id: 'DA_18_EmblemExecutioner',
    name: 'Ấn Đao Phủ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
    recipe: ['Chảo Vàng', 'Găng Đấu Tập'],
    description: 'Người mang nhận thêm hệ Đao Phủ.',
    category: 'emblem',
  },

  // Tactician Items (Spatula & Pan Combos)
  tacticians_crown: {
    id: 'TFT_Item_ForceOfNature',
    name: 'Vương Miện Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_forceofnature.png',
    recipe: ['Xẻng Vàng', 'Xẻng Vàng'],
    description: 'Tăng quy mô tối đa của đội hình thêm +1 vị trí tướng.',
    category: 'emblem',
  },
  tacticians_cape: {
    id: 'TFT_Item_TacticiansRing',
    name: 'Áo Choàng Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansring.png',
    recipe: ['Xẻng Vàng', 'Chảo Vàng'],
    description: '+1 quy mô đội hình. Tăng 10% cơ hội rơi 1 vàng sau mỗi vòng đấu.',
    category: 'emblem',
  },
  tacticians_shield: {
    id: 'TFT_Item_TacticiansScepter',
    name: 'Lá Chắn Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansscepter.png',
    recipe: ['Chảo Vàng', 'Chảo Vàng'],
    description: '+1 quy mô đội hình. Toàn đội nhận thêm 10% Máu tối đa.',
    category: 'emblem',
  },

  // Uncraftable Emblems (for Team Builder & Armory)
  coven_emblem: {
    id: 'DA_18_EmblemCoven',
    name: 'Ấn Tiên Hắc Ám',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_coven.png',
    description: 'Người mang nhận thêm tộc Tiên Hắc Ám.',
    category: 'emblem',
  },
  defender_emblem: {
    id: 'DA_18_EmblemDefender',
    name: 'Ấn Vệ Quân',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_defender.png',
    description: 'Người mang nhận thêm hệ Vệ Quân.',
    category: 'emblem',
  },
  florafatalis_emblem: {
    id: 'DA_18_EmblemFloraFatalis',
    name: 'Ấn Thực Vật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_florafatalis.png',
    description: 'Người mang nhận thêm tộc Thực Vật.',
    category: 'emblem',
  },
  juggernaut_emblem: {
    id: 'DA_18_EmblemJuggernaut',
    name: 'Ấn Dũng Sĩ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_juggernaut.png',
    description: 'Người mang nhận thêm hệ Dũng Sĩ.',
    category: 'emblem',
  },
  divine_emblem: {
    id: 'TFT18_Item_DivineEmblemItem',
    name: 'Ấn Thần Thánh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
    description: 'Người mang nhận thêm tộc Thần Thánh.',
    category: 'emblem',
  },
  duelist_emblem: {
    id: 'TFT18_Item_DuelistEmblemItem',
    name: 'Ấn Song Đấu',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
    description: 'Người mang nhận thêm hệ Song Đấu.',
    category: 'emblem',
  },
  sorcerer_emblem: {
    id: 'TFT18_Item_SorcererEmblemItem',
    name: 'Ấn Ma Pháp',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
    description: 'Người mang nhận thêm hệ Ma Pháp.',
    category: 'emblem',
  },
  mythic_emblem: {
    id: 'TFT18_Item_MythicEmblemItem',
    name: 'Ấn Thần Thoại',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
    description: 'Người mang nhận thêm tộc Thần Thoại.',
    category: 'emblem',
  },
  sentinel_emblem: {
    id: 'TFT18_Item_SentinelEmblemItem',
    name: 'Ấn Hộ Vệ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_defender.png',
    description: 'Người mang nhận thêm hệ Hộ Vệ.',
    category: 'emblem',
  },
  sniper_emblem: {
    id: 'TFT18_Item_SniperEmblemItem',
    name: 'Ấn Xạ Thủ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
    description: 'Người mang nhận thêm hệ Xạ Thủ.',
    category: 'emblem',
  },
};

// ── Ornn Artifact Items ─────────────────────────────────────────────────────

export const TFT_ARTIFACT_ITEMS: Record<string, ItemMeta> = {
  muramana: {
    id: 'TFT4_Item_OrnnMuramana',
    name: 'Muramana',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornnmuramana.png',
    description: '+15 SMCK, +15% Tốc đánh, +15 Năng lượng. Sau khi dùng kỹ năng lần đầu, hồi 120 Năng lượng trong 5 giây.',
    category: 'artifact',
  },
  infinity_force: {
    id: 'TFT4_Item_OrnnInfinityForce',
    name: 'Tam Hợp Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornninfinityforce.png',
    description: '+25 SMCK, +25 SMPT, +25% Tốc đánh, +25 Giáp, +25 Kháng phép, +250 Máu, +25 Năng lượng.',
    category: 'artifact',
  },
  zhonyas_paradox: {
    id: 'TFT4_Item_OrnnZhonyasParadox',
    name: 'Đồng Hồ Cát Zhonya',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornnzhonyasparadox.png',
    description: '+45 SMPT, +30 Giáp, +30 Kháng phép. Khi tụt xuống dưới 40% Máu, hóa vàng không thể bị chỉ định trong 3 giây.',
    category: 'artifact',
  },
  tricksters_glass: {
    id: 'TFT9_Item_OrnnTrickstersGlass',
    name: 'Gương Lam Lừa Gạt',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft9_item_ornntrickstersglass.png',
    description: '+15 Giáp, +15 Kháng phép, +15% Tốc đánh, +15% Chí mạng. Tạo một bản sao bóng tối có 70% Máu tối đa.',
    category: 'artifact',
  },
  eternal_winter: {
    id: 'TFT4_Item_OrnnEternalWinter',
    name: 'Mảnh Băng Vĩnh Cửu',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft4_item_ornneternalwinter.png',
    description: '+200 Máu, +20 Giáp, +20 Kháng phép. Kẻ địch tấn công chủ sở hữu bị giảm 20% Tốc đánh, tích đủ 7 lần bị Đóng Băng.',
    category: 'artifact',
  },
  hullbreaker: {
    id: 'TFT9_Item_OrnnHullbreaker',
    name: 'Tàu Sân Bay Vàng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft9_ornnitem_hullbreaker.png',
    description: '+30% Tốc đánh, +35 Giáp, +35 Kháng phép. Nếu bắt đầu giao tranh không có đồng minh kề cạnh nhận thêm 550 Máu.',
    category: 'artifact',
  },
  artifact_statikk: {
    id: 'TFT_Item_Artifact_StattikShiv',
    name: 'Dao Điện Cổ Ngữ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_stattikshiv.png',
    description: '+30% Tốc đánh, +30 SMPT. Mỗi đòn đánh phóng tia sét gây sát thương phép lan ra 4 mục tiêu.',
    category: 'artifact',
  },
  withering_relic: {
    id: 'TFT_Item_Artifact_WitheringRelic',
    name: 'Di Vật Tàn Tạ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_witheringrelic.png',
    description: '+250 Máu, +25 SMPT. Sát thương gây ra áp dụng hiệu ứng thiêu đốt và làm giảm hồi phục của mục tiêu.',
    category: 'artifact',
  },
  the_indomitable: {
    id: 'TFT_Item_Artifact_TheIndomitable',
    name: 'Khiên Kiên Cường',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_theindomitable.png',
    description: '+400 Máu, +30 Giáp, +30 Kháng phép. Miễn nhiễm hiệu ứng khống chế cứng trong 10 giây đầu.',
    category: 'artifact',
  },
  innervating_locket: {
    id: 'TFT_Item_Artifact_InnervatingLocket',
    name: 'Dây Chuyền Năng Lượng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_innervatinglocket.png',
    description: '+150 Máu, +15 Năng lượng. Khi tung chiêu, hồi phục 2% Máu tối đa và hồi thêm Năng lượng cho bản thân.',
    category: 'artifact',
  },
};

// ── Special Items (Support & Radiant) ───────────────────────────────────────

export const TFT_SPECIAL_ITEMS: Record<string, ItemMeta> = {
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
  // Set 18 Exclusive Items
  set18_faerie_crown: {
    id: 'TFT18_Item_FaerieQueensCrown',
    name: 'Vương Miện Nữ Hoàng Tiên Linh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
    description: 'Trang bị Tộc Tiên Linh: +30% Khuếch đại sát thương. Sau 12 lần gây sát thương nhận thêm +25% SMCK & SMPT.',
    category: 'special',
  },
  set18_faerie_armor: {
    id: 'TFT18_Item_QueenguardsArmor',
    name: 'Giáp Hộ Vệ Nữ Hoàng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
    description: 'Trang bị Tộc Tiên Linh: +250 Máu, +30% Hồi máu & Lá chắn nhận vào. Hồi máu dựa trên sát thương của Nữ Hoàng.',
    category: 'special',
  },
  set18_coven_chalice: {
    id: 'TFT18_Item_DarkFairyFruit',
    name: 'Trái Cây Hắc Ám Cổ Đại',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_nightharvester.png',
    description: 'Vật phẩm Mùa 18 (Tiên Hắc Ám): Cường hóa Thủ Lĩnh Hắc Ám thêm +25 SMPT, +15% Hút máu toàn phần và hồi 8 Năng lượng/giây.',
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
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png',
      category: 'standard',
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
      (resolvedEntity.icon_url && item.icon_url.toLowerCase() === resolvedEntity.icon_url.toLowerCase())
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
