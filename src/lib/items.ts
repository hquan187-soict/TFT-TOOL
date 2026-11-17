/**
 * TFT Tool — Standard Items Directory & CDragon Asset Resolvers
 *
 * Maps standard completed items and components to authentic CommunityDragon URLs,
 * Vietnamese localized names, and recipe components.
 */

import { resolveItemEntity } from './adapters/item-resolver';

export interface ItemMeta {
  id: string;
  name: string;
  icon_url: string;
  recipe?: [string, string]; // [component1Name, component2Name]
  description?: string;
}

export const TFT_STANDARD_ITEMS: Record<string, ItemMeta> = {
  // AD / Physical
  infinity_edge: {
    id: 'TFT_Item_InfinityEdge',
    name: 'Vô Cực Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
    recipe: ['Kiếm B.F', 'Găng Đấu Tập'],
    description: '+35% SMCK, +35% Tỉ lệ Chí mạng. Sát thương kỹ năng có thể chí mạng.',
  },
  last_whisper: {
    id: 'TFT_Item_LastWhisper',
    name: 'Cung Xanh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
    recipe: ['Cung Gỗ', 'Găng Đấu Tập'],
    description: '+15% SMCK, +20% Tốc độ đánh, +20% Chí mạng. Đòn đánh giảm 30% Giáp mục tiêu.',
  },
  bloodthirster: {
    id: 'TFT_Item_Bloodthirster',
    name: 'Huyết Kiếm',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
    recipe: ['Kiếm B.F', 'Áo Choàng Bạc'],
    description: '+20% SMCK, +20 Kháng phép, +20% Hút máu toàn phần. Nhận lá chắn 25% Máu tối đa khi dưới 40% máu.',
  },
  giant_slayer: {
    id: 'TFT_Item_MadredsBloodrazor',
    name: 'Diệt Khổng Lồ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_madredsbloodrazor.png',
    recipe: ['Kiếm B.F', 'Cung Gỗ'],
    description: '+30% SMCK, +10% Tốc đánh, +20 SMPT. Gây thêm 25% sát thương lên kẻ địch có trên 1750 Máu.',
  },
  deathblade: {
    id: 'TFT_Item_Deathblade',
    name: 'Kiếm Tử Thần',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_deathblade.png',
    recipe: ['Kiếm B.F', 'Kiếm B.F'],
    description: '+50% SMCK, +8% Khuếch đại sát thương.',
  },
  edge_of_night: {
    id: 'TFT_Item_GuardianAngel',
    name: 'Áo Choàng Bóng Tối',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guardianangel.png',
    recipe: ['Kiếm B.F', 'Giáp Lưới'],
    description: 'Khi tụt dưới 60% Máu, giải trừ hiệu ứng bất lợi và trở nên không thể bị chọn làm mục tiêu.',
  },
  steraks_gage: {
    id: 'TFT_Item_SteraksGage',
    name: 'Móng Vuốt Sterak',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
    recipe: ['Kiếm B.F', 'Đai Khổng Lồ'],
    description: '+15% SMCK, +200 Máu. Khi dưới 60% Máu nhận thêm 35% SMCK và lá chắn lớn.',
  },

  // AP / Magic
  spear_of_shojin: {
    id: 'TFT_Item_SpearOfShojin',
    name: 'Ngọn Giáo Shojin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
    recipe: ['Kiếm B.F', 'Nước Mắt Nữ Thần'],
    description: '+20% SMCK, +20 SMPT, +15 Năng lượng. Đòn đánh hồi thêm 5 Năng lượng.',
  },
  blue_buff: {
    id: 'TFT_Item_BlueBuff',
    name: 'Bùa Xanh',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
    recipe: ['Nước Mắt Nữ Thần', 'Nước Mắt Nữ Thần'],
    description: '+30 Năng lượng khởi đầu, +15% SMCK, +15 SMPT. Giảm 10 Năng lượng tối đa của kỹ năng.',
  },
  jeweled_gauntlet: {
    id: 'TFT_Item_JeweledGauntlet',
    name: 'Găng Bảo Thạch',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
    recipe: ['Gậy Quá Khổ', 'Găng Đấu Tập'],
    description: '+35 SMPT, +35% Tỉ lệ Chí mạng. Sát thương phép có thể chí mạng.',
  },
  rabadons_deathcap: {
    id: 'TFT_Item_RabadonsDeathcap',
    name: 'Mũ Phù Thủy Rabadon',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
    recipe: ['Gậy Quá Khổ', 'Gậy Quá Khổ'],
    description: '+50 SMPT, +20% Khuếch đại sát thương phép.',
  },
  archangels_staff: {
    id: 'TFT_Item_ArchangelsStaff',
    name: 'Quyền Trượng Đại Thiên Sứ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_archangelsstaff.png',
    recipe: ['Gậy Quá Khổ', 'Nước Mắt Nữ Thần'],
    description: '+20 SMPT, +15 Năng lượng. Mỗi 5 giây nhận thêm 30 SMPT trong giao tranh.',
  },
  nashors_tooth: {
    id: 'TFT_Item_Leviathan',
    name: 'Nanh Nashor',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_leviathan.png',
    recipe: ['Cung Gỗ', 'Đai Khổng Lồ'],
    description: '+30 SMPT, +10% Tốc đánh, +150 Máu. Sau khi dùng kỹ năng nhận 40% Tốc đánh trong 5 giây.',
  },
  morellonomicon: {
    id: 'TFT_Item_Morellonomicon',
    name: 'Quỷ Thư Morello',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_morellonomicon.png',
    recipe: ['Gậy Quá Khổ', 'Đai Khổng Lồ'],
    description: '+25 SMPT, +150 Máu, +10% Tốc đánh. Kỹ năng thiêu đốt 1% Máu tối đa mỗi giây và gây Vết Thương Sâu.',
  },

  // Attack Speed / Hybrid
  guinsoos_rageblade: {
    id: 'TFT_Item_GuinsoosRageblade',
    name: 'Cuồng Đao Guinsoo',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
    recipe: ['Cung Gỗ', 'Gậy Quá Khổ'],
    description: '+10% Tốc đánh, +10 SMPT. Mỗi đòn đánh tăng 5% Tốc đánh cộng dồn vô hạn.',
  },
  hand_of_justice: {
    id: 'TFT_Item_UnstableConcoction',
    name: 'Bàn Tay Công Lý',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unstableconcoction.png',
    recipe: ['Nước Mắt Nữ Thần', 'Găng Đấu Tập'],
    description: '+15 Năng lượng, +20% Chí mạng. Nhận 15% Hút máu toàn phần hoặc +15% Sát thương.',
  },
  titans_resolve: {
    id: 'TFT_Item_TitansResolve',
    name: 'Quyền Năng Khổng Lồ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
    recipe: ['Cung Gỗ', 'Giáp Lưới'],
    description: '+10% Tốc đánh, +20 Giáp. Khi tấn công hoặc chịu sát thương nhận thêm 2% SMCK/SMPT (tối đa 25 lần).',
  },
  red_buff: {
    id: 'TFT_Item_RedBuff',
    name: 'Bùa Đỏ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_redbuff.png',
    recipe: ['Cung Gỗ', 'Đai Khổng Lồ'],
    description: '+40% Tốc đánh, +6% Khuếch đại sát thương. Đòn đánh thiêu đốt và làm giảm hồi phục máu.',
  },

  // Tank / Defense
  warmogs_armor: {
    id: 'TFT_Item_WarmogsArmor',
    name: 'Giáp Máu Warmog',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
    recipe: ['Đai Khổng Lồ', 'Đai Khổng Lồ'],
    description: '+600 Máu, +12% Máu tối đa.',
  },
  dragons_claw: {
    id: 'TFT_Item_DragonsClaw',
    name: 'Vuốt Rồng',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
    recipe: ['Áo Choàng Bạc', 'Áo Choàng Bạc'],
    description: '+75 Kháng phép. Hồi 5% Máu tối đa mỗi 2 giây.',
  },
  bramble_vest: {
    id: 'TFT_Item_BrambleVest',
    name: 'Áo Choàng Gai',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bramblevest.png',
    recipe: ['Giáp Lưới', 'Giáp Lưới'],
    description: '+70 Giáp. Giảm 8% sát thương từ đòn đánh thường, phản lại sát thương phép khi bị đánh trúng.',
  },
  gargoyle_stoneplate: {
    id: 'TFT_Item_GargoyleStoneplate',
    name: 'Thú Tượng Thạch Giáp',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
    recipe: ['Giáp Lưới', 'Áo Choàng Bạc'],
    description: '+30 Giáp, +30 Kháng phép, +100 Máu. Mỗi kẻ địch nhắm vào chủ sở hữu tăng thêm +10 Giáp & Kháng phép.',
  },
  steadfast_heart: {
    id: 'TFT_Item_SteadfastHeart',
    name: 'Trái Tim Kiên Định',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_nightharvester.png',
    recipe: ['Găng Đấu Tập', 'Giáp Lưới'],
    description: '+250 Máu, +20 Giáp, +20% Chí mạng. Giảm 8% sát thương gánh chịu (tăng lên 15% khi dưới 50% Máu).',
  },
  protectors_vow: {
    id: 'TFT_Item_FrozenHeart',
    name: 'Lời Thề Hộ Vệ',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_frozenheart.png',
    recipe: ['Giáp Lưới', 'Nước Mắt Nữ Thần'],
    description: '+20 Giáp, +30 Năng lượng. Khi dưới 40% Máu nhận lá chắn và 20 Giáp/Kháng phép cho đồng minh gần kề.',
  },
  crownguard: {
    id: 'TFT_Item_Crownguard',
    name: 'Vương Miện Hoàng Gia',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
    recipe: ['Gậy Quá Khổ', 'Giáp Lưới'],
    description: '+20 SMPT, +20 Giáp, +100 Máu. Bắt đầu giao tranh nhận lá chắn bằng 30% Máu tối đa.',
  },
  redemption: {
    id: 'TFT_Item_Redemption',
    name: 'Dây Chuyền Chuộc Tội',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/standard/redemption.png',
    recipe: ['Nước Mắt Nữ Thần', 'Đai Khổng Lồ'],
    description: '+15 Năng lượng, +150 Máu. Mỗi 5 giây hồi 15% Máu đã mất cho đồng minh trong phạm vi 1 ô.',
  },
  ionic_spark: {
    id: 'TFT_Item_IonicSpark',
    name: 'Nỏ Sét',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_ionicspark.png',
    recipe: ['Gậy Quá Khổ', 'Áo Choàng Bạc'],
    description: '+15 SMPT, +25 Kháng phép, +150 Máu. Kẻ địch trong phạm vi 2 ô bị giảm 30% Kháng phép.',
  },
  quicksilver: {
    id: 'TFT_Item_Quicksilver',
    name: 'Áo Choàng Thủy Ngân',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_quicksilver.png',
    recipe: ['Áo Choàng Bạc', 'Găng Đấu Tập'],
    description: '+30 Kháng phép, +20% Chí mạng. Miễn nhiễm khống chế trong 14 giây đầu giao tranh.',
  },
  sunfire_cape: {
    id: 'TFT_Item_SunfireCape',
    name: 'Áo Choàng Lửa',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_redbuff.png',
    recipe: ['Giáp Lưới', 'Đai Khổng Lồ'],
    description: '+20 Giáp, +150 Máu. Mỗi 2 giây thiêu đốt kẻ địch trong phạm vi 2 ô gây sát thương chuẩn.',
  },
  spectral_gauntlet: {
    id: 'TFT_Item_SpectralGauntlet',
    name: 'Giáp Vai Nguyệt Thần',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spectralgauntlet.png',
    recipe: ['Áo Choàng Bạc', 'Đai Khổng Lồ'],
    description: '+150 Máu, +20 Kháng phép. Kẻ địch trong phạm vi 2 ô chịu Phân Tách 30% Giáp.',
  },
  adaptive_helm: {
    id: 'TFT_Item_AdaptiveHelm',
    name: 'Mũ Thích Nghi',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_adaptivehelm.png',
    recipe: ['Nước Mắt Nữ Thần', 'Áo Choàng Bạc'],
    description: '+15 Năng lượng, +20 Kháng phép, +15 SMPT. Hàng trước nhận Giáp/Kháng phép, hàng sau nhận SMPT.',
  },
  hextech_gunblade: {
    id: 'TFT_Item_HextechGunblade',
    name: 'Kiếm Súng Hextech',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_hextechgunblade.png',
    recipe: ['Kiếm B.F', 'Gậy Quá Khổ'],
    description: '+10 SMCK, +10 SMPT. Nhận 22% Hút máu toàn phần và hồi máu cho đồng minh thấp máu nhất.',
  },
  guardbreaker: {
    id: 'TFT_Item_PowerGauntlet',
    name: 'Chùy Đoản Côn',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_powergauntlet.png',
    recipe: ['Găng Đấu Tập', 'Đai Khổng Lồ'],
    description: '+150 Máu, +20% Chí mạng, +10 SMPT, +10% Tốc đánh. Tấn công lá chắn giúp tăng 25% sát thương.',
  },
  thiefs_gloves: {
    id: 'TFT_Item_ThiefsGloves',
    name: 'Găng Đạo Tặc',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_thiefsgloves.png',
    recipe: ['Găng Đấu Tập', 'Găng Đấu Tập'],
    description: '+150 Máu, +20% Tỉ lệ Chí mạng. Mỗi vòng nhận 2 trang bị tạm thời ngẫu nhiên.',
  },
  runaans_hurricane: {
    id: 'TFT_Item_RunaansHurricane',
    name: 'Cuồng Cung Runaan',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_krakenslayer.png',
    recipe: ['Cung Gỗ', 'Áo Choàng Bạc'],
    description: '+20% Tốc đánh, +20 Kháng phép. Đòn đánh bắn tia phụ gây 55% SMCK lên kẻ địch kề cận.',
  },
  statikk_shiv: {
    id: 'TFT_Item_StatikkShiv',
    name: 'Dao Điện Statikk',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_artifact_stattikshiv.png',
    recipe: ['Cung Gỗ', 'Nước Mắt Nữ Thần'],
    description: '+15 Năng lượng, +15% Tốc đánh, +15 SMPT. Mỗi đòn đánh thứ 3 giật sét Phân Tách 30% Kháng phép.',
  },
  tacticians_crown: {
    id: 'TFT_Item_ForceOfNature',
    name: 'Vương Miện Chiến Thuật',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_forceofnature.png',
    recipe: ['Xẻng Vàng', 'Xẻng Vàng'],
    description: 'Tăng quy mô tối đa của đội hình thêm +1 vị trí tướng.',
  },
};

/**
 * Normalizes item inputs (can be an item ID, Vietnamese name, or raw icon URL)
 * into a safe, valid CommunityDragon URL and metadata using resolveItemEntity.
 */
export function resolveItem(itemInput: string): ItemMeta {
  if (!itemInput) {
    return {
      id: 'unknown',
      name: 'Trang Bị',
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png',
    };
  }

  const cleanInput = itemInput.trim().toLowerCase();

  // 1. Check exact dictionary match to preserve rich recipes & descriptions
  for (const [key, item] of Object.entries(TFT_STANDARD_ITEMS)) {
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

  // Cross-reference with standard dictionary for recipe info if matching
  for (const item of Object.values(TFT_STANDARD_ITEMS)) {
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
  };
}
