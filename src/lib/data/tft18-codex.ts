/**
 * TFT Tool — Set 18 Champion Abilities, Base Roster & Trait Encyclopedia Catalog
 *
 * Serves two vital purposes:
 * 1. Enriches live Supabase `static_entities` rows whenever `stats.ability` or trait
 *    `descriptionVi` / `traitEffects` are missing from older CDragon syncs.
 * 2. Provides a 100% authentic Set 18 (`TFT18`) fallback catalog when building
 *    statically or running without Supabase credentials.
 */

import {
  StaticEntity,
  ChampionAbility,
  ChampionCost,
  TraitEffectTier,
} from '@/types/tft';

export interface CodexTraitMetadata {
  id: string;
  name: string;
  category: 'origin' | 'class' | 'unique';
  icon_url: string;
  descriptionVi: string;
  breakpoints: number[];
  tierEffects: TraitEffectTier[];
  emblemKey?: string; // Key in TFT_EMBLEM_ITEMS if an Emblem exists
}

interface SeedChampionDef {
  id: string;
  name: string;
  cost: ChampionCost;
  icon_url: string;
  traits: string[];
  hp: number;
  ad: number;
  as: number;
  armor: number;
  mr: number;
  range: number;
  mana: [number, number];
  ability: ChampionAbility;
  unlockConditionVi?: string;
}

const SEED_CHAMPIONS: SeedChampionDef[] = [
  // ── 1 Vàng (1-Cost) ────────────────────────────────────────────────────────
  {
    id: 'DA_18_Xayah',
    name: 'Xayah',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_centered_8.png',
    traits: ['Thần Rừng', 'Tiên Linh', 'Thợ Săn'],
    hp: 500,
    ad: 50,
    as: 0.75,
    armor: 15,
    mr: 15,
    range: 4,
    mana: [20, 60],
    ability: {
      name: 'Bão Lông Vũ Sắc Lẹm',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
      damageType: 'physical',
      description:
        'Xayah phóng chùm lông vũ xuyên qua mục tiêu hiện tại và tối đa 2 kẻ địch phía sau, gây sát thương vật lý và thu hồi lông vũ giảm Giáp mục tiêu trong 4 giây.',
      scaling: [
        { label: 'Sát thương mỗi lông vũ (% SMCK)', values: '185% / 190% / 205%' },
        { label: 'Số lượng lông vũ phóng ra', values: '4 / 4 / 5' },
        { label: 'Giảm Giáp mục tiêu', values: '12 / 15 / 20' },
      ],
    },
  },
  {
    id: 'DA_18_Rakan',
    name: 'Rakan',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_rakan/skins/base/images/tft18_rakan_splash_centered_9.png',
    traits: ['Tiên Linh', 'Dũng Sĩ'],
    hp: 650,
    ad: 45,
    as: 0.65,
    armor: 40,
    mr: 40,
    range: 1,
    mana: [30, 80],
    ability: {
      name: 'Đôi Cánh Quyến Rũ',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
      damageType: 'magic',
      description:
        'Rakan lướt qua cụm kẻ địch đông nhất, nhận Lá Chắn theo SMPT trong 4 giây, gây sát thương phép và hồi máu cho bản thân cùng đồng minh thấp máu nhất.',
      scaling: [
        { label: 'Giá trị Lá Chắn', values: '260 / 325 / 420' },
        { label: 'Sát thương phép diện rộng', values: '140 / 210 / 315' },
        { label: 'Hồi máu đồng minh', values: '110 / 160 / 240' },
      ],
    },
  },
  {
    id: 'DA_18_Ornn',
    name: 'Ornn',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_centered_2.png',
    traits: ['Thần Rừng', 'Tiên Phong'],
    hp: 700,
    ad: 55,
    as: 0.55,
    armor: 45,
    mr: 45,
    range: 1,
    mana: [40, 90],
    ability: {
      name: 'Thổi Bễ Dung Nham',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bramblevest.png',
      damageType: 'magic',
      description:
        'Ornn phun luồng lửa cổ đại hình nón, nhận Giáp và Kháng phép cộng thêm trong 4 giây đồng thời làm kẻ địch trúng chiêu chịu trạng thái Giòn Tan.',
      scaling: [
        { label: 'Sát thương phép hình nón', values: '180 / 270 / 410' },
        { label: 'Giáp & Kháng phép nhận thêm', values: '35 / 45 / 60' },
      ],
    },
  },
  {
    id: 'DA_18_Yorick',
    name: 'Yorick',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_centered_30.png',
    traits: ['Hoa Linh', 'Dũng Sĩ'],
    hp: 680,
    ad: 58,
    as: 0.6,
    armor: 40,
    mr: 40,
    range: 1,
    mana: [25, 75],
    ability: {
      name: ' Tử Lễ Hoa Linh',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
      damageType: 'magic',
      description:
        'Yorick nện xẻng xuống mục tiêu, hồi lại lượng Máu dựa trên SMPT và triệu hồi 1 Linh Hồn Hoa Linh tấn công mục tiêu trong 5 giây.',
      scaling: [
        { label: 'Sát thương nện xẻng', values: '210 / 315 / 480' },
        { label: 'Hồi phục bản thân', values: '190 / 240 / 310' },
      ],
    },
  },
  {
    id: 'DA_Karma18',
    name: 'Karma',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_karma/skins/base/images/tft18_karma_splash_centered_70.png',
    traits: ['Hoa Linh', 'Thuật Sĩ'],
    hp: 500,
    ad: 40,
    as: 0.7,
    armor: 15,
    mr: 20,
    range: 4,
    mana: [0, 50],
    ability: {
      name: 'Nội Hỏa Linh Khiết',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
      damageType: 'magic',
      description:
        'Karma bắn quả cầu linh lực phát nổ quanh mục tiêu, gây sát thương phép và hồi nhẹ máu cho đồng minh gần mục tiêu nhất.',
      scaling: [
        { label: 'Sát thương nổ tâm điểm', values: '220 / 330 / 495' },
        { label: 'Sát thương lan kề cận', values: '100 / 150 / 225' },
      ],
    },
  },
  {
    id: 'DA_18_Camille',
    name: 'Camille',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_camille/skins/base/images/tft18_camille_splash_centered_2.png',
    traits: ['Tiên Hắc Ám', 'Liên Kích'],
    hp: 650,
    ad: 58,
    as: 0.7,
    armor: 35,
    mr: 35,
    range: 1,
    mana: [20, 60],
    ability: {
      name: 'Đá Quét Chiến Thuật',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
      damageType: 'physical',
      description:
        'Camille quét chân hình nón gây sát thương vật lý, làm chậm tốc đánh kẻ địch 20% và hồi máu dựa trên sát thương gây ra.',
      scaling: [
        { label: 'Tỉ lệ SMCK quét chân', values: '240% / 250% / 275%' },
        { label: 'Hồi máu cơ bản', values: '120 / 160 / 220' },
      ],
    },
  },
  {
    id: 'DA_18_RekSai',
    name: "Rek'Sai",
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_reksai/skins/base/images/tft18_reksai_splash_centered_17.png',
    traits: ['Gai Đen', 'Đấu Sĩ'],
    hp: 700,
    ad: 55,
    as: 0.65,
    armor: 40,
    mr: 40,
    range: 1,
    mana: [30, 75],
    ability: {
      name: 'Độn Thổ Gai Nhọn',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
      damageType: 'physical',
      description:
        "Rek'Sai trồi lên từ lòng đất hất tung mục tiêu và kẻ địch liền kề trong 1.25 giây, gây sát thương vật lý và hồi phục Máu.",
      scaling: [
        { label: 'Sát thương hất tung (% SMCK)', values: '210% / 220% / 245%' },
        { label: 'Máu hồi phục', values: '160 / 220 / 310' },
      ],
    },
  },
  {
    id: 'DA_18_Veigar',
    name: 'Veigar',
    cost: 1,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_centered_13.png',
    traits: ['Gai Đen', 'Tinh Nghịch', 'Thuật Sư'],
    hp: 500,
    ad: 40,
    as: 0.7,
    armor: 15,
    mr: 20,
    range: 4,
    mana: [20, 65],
    ability: {
      name: 'Thiên Thạch Gai Đen',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
      damageType: 'magic',
      description:
        'Nội tại nhận +1 SMPT vĩnh viễn mỗi khi hạ gục kẻ địch bằng kỹ năng. Kích hoạt giáng thiên thạch bóng tối gây sát thương phép lớn lên mục tiêu.',
      scaling: [
        { label: 'Sát thương phép đơn mục tiêu', values: '290 / 435 / 660' },
        { label: 'SMPT cộng dồn mỗi mạng hạ gục', values: '1 / 1 / 2' },
      ],
    },
  },

  // ── 2 Vàng (2-Cost) ────────────────────────────────────────────────────────
  {
    id: 'DA_18_Alistar',
    name: 'Alistar',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alistar/skins/base/images/tft18_alistar_splash_centered_40.png',
    traits: ['Thần Rừng', 'Đấu Sĩ'],
    hp: 800,
    ad: 60,
    as: 0.6,
    armor: 45,
    mr: 45,
    range: 1,
    mana: [40, 90],
    ability: {
      name: 'Nghiền Nát Rừng Già',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
      damageType: 'magic',
      description:
        'Alistar dậm mạnh xuống mặt đất làm choáng kẻ địch xung quanh 1.5 giây, gây sát thương phép và giảm 20% sát thương nhận vào trong 4 giây.',
      scaling: [
        { label: 'Sát thương phép dậm đất', values: '190 / 285 / 440' },
        { label: 'Giảm sát thương nhận vào', values: '20% / 22% / 28%' },
      ],
    },
  },
  {
    id: 'DA_18_LeBlanc',
    name: 'LeBlanc',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_leblanc/skins/base/images/tft18_leblanc_splash_centered_5.png',
    traits: ['Thần Rừng', 'Tiên Hắc Ám', 'Thuật Sư'],
    hp: 550,
    ad: 42,
    as: 0.75,
    armor: 20,
    mr: 20,
    range: 4,
    mana: [15, 65],
    ability: {
      name: 'Sợi Xích Ảo Ảnh',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
      damageType: 'magic',
      description:
        'LeBlanc phóng 2 sợi xích phép thuật trói chân 2 kẻ địch gần nhất, gây sát thương phép tức thì và phát nổ gây sát thương thêm sau 1.5 giây.',
      scaling: [
        { label: 'Sát thương mỗi sợi xích', values: '185 / 280 / 430' },
        { label: 'Sát thương phát nổ trói chân', values: '95 / 145 / 230' },
      ],
    },
  },
  {
    id: 'DA_18_Yunara',
    name: 'Yunara',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_centered_0.png',
    traits: ['Hoa Linh', 'Thuật Sư', 'Mặt Trăng'],
    hp: 580,
    ad: 45,
    as: 0.75,
    armor: 20,
    mr: 25,
    range: 4,
    mana: [20, 70],
    ability: {
      name: 'Nguyệt Hoa Luân Vũ',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_archangelsstaff.png',
      damageType: 'magic',
      description:
        'Yunara nảy ngọc linh hồn qua 3 mục tiêu gây sát thương phép và ban thêm 15% Tốc độ đánh cho 2 đồng minh Hoa Linh gần nhất.',
      scaling: [
        { label: 'Sát thương mỗi lần nảy', values: '175 / 265 / 410' },
        { label: 'Tốc đánh ban cho đồng minh', values: '15% / 20% / 30%' },
      ],
    },
  },
  {
    id: 'DA_18_Elise',
    name: 'Elise',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_elise/skins/base/images/tft18_elise_splash_centered_24.png',
    traits: ['Tiên Hắc Ám', 'Tiên Phong', 'Triệu Hồi'],
    hp: 780,
    ad: 55,
    as: 0.65,
    armor: 45,
    mr: 45,
    range: 1,
    mana: [30, 85],
    ability: {
      name: 'Nữ Hoàng Nhện Hắc Ám',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
      damageType: 'magic',
      description:
        'Elise hóa Nhện nhận thêm Máu tối đa, triệu hồi 2 Nhện Con cắn mục tiêu gây sát thương phép và hồi máu cho Elise theo mỗi đòn cắn.',
      scaling: [
        { label: 'Máu tối đa cộng thêm', values: '320 / 450 / 680' },
        { label: 'Sát thương cắn hút máu', values: '210 / 315 / 490' },
      ],
    },
  },
  {
    id: 'DA_18_Caitlyn',
    name: 'Caitlyn',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_caitlyn/skins/base/images/tft18_caitlyn_splash_centered_30.png',
    traits: ['Tiên Hắc Ám', 'Thợ Săn'],
    hp: 560,
    ad: 58,
    as: 0.75,
    armor: 20,
    mr: 20,
    range: 4,
    mana: [0, 75],
    ability: {
      name: 'Bách Phát Bách Trúng',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
      damageType: 'physical',
      description:
        'Caitlyn ngắm bắn kẻ địch xa nhất, gây lượng lớn sát thương vật lý xuyên qua các kẻ địch chắn trên đường đạn (giảm 30% sát thương sau mục tiêu đầu).',
      scaling: [
        { label: 'Sát thương viên đạn (% SMCK)', values: '360% / 375% / 410%' },
        { label: 'Sát thương phép cộng thêm', values: '60 / 90 / 145' },
      ],
    },
  },
  {
    id: 'DA_18_Warwick',
    name: 'Warwick',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_centered_35.png',
    traits: ['Gai Đen', 'Tiên Hắc Ám', 'Liên Kích'],
    hp: 760,
    ad: 60,
    as: 0.75,
    armor: 40,
    mr: 40,
    range: 1,
    mana: [0, 60],
    ability: {
      name: 'Cơn Khát Săn Mồi',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
      damageType: 'physical',
      description:
        'Warwick gầm thét tăng mạnh Tốc độ đánh trong 4 giây; mỗi đòn đánh cào xé mục tiêu gây thêm sát thương vật lý và hồi máu cho bản thân.',
      scaling: [
        { label: 'Tốc độ đánh nhận thêm', values: '55% / 65% / 85%' },
        { label: 'Hồi máu mỗi đòn đánh', values: '35 / 50 / 80' },
      ],
    },
  },
  {
    id: 'DA_18_Shen',
    name: 'Shen',
    cost: 2,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_shen/skins/base/images/tft18_shen_splash_centered_22.png',
    traits: ['Hỏa Ngục', 'Vệ Quân'],
    hp: 780,
    ad: 55,
    as: 0.65,
    armor: 45,
    mr: 45,
    range: 1,
    mana: [30, 85],
    ability: {
      name: 'Bảo Hộ Kiếm Khí',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_frozenheart.png',
      damageType: 'true',
      description:
        'Shen dựng kết giới giảm sát thương cho bản thân và đồng minh lân cận trong 3 giây, đồng thời cường hóa 3 đòn đánh tiếp theo gây sát thương chuẩn.',
      scaling: [
        { label: 'Lá chắn kết giới', values: '290 / 370 / 500' },
        { label: 'Sát thương chuẩn mỗi đòn', values: '75 / 115 / 175' },
      ],
    },
  },

  // ── 3 Vàng (3-Cost) ────────────────────────────────────────────────────────
  {
    id: 'DA_18_Hecarim',
    name: 'Hecarim',
    cost: 3,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_centered_5.png',
    traits: ['Thần Rừng', 'Tiên Phong', 'Liên Kích'],
    hp: 900,
    ad: 65,
    as: 0.7,
    armor: 50,
    mr: 50,
    range: 1,
    mana: [25, 75],
    ability: {
      name: 'Vòng Tròn Sinh Mệnh Rừng Già',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
      damageType: 'physical',
      description:
        'Hecarim xoay thương tạo hào quang trong 4 giây, gây sát thương vật lý diện rộng mỗi giây và hút sinh lực từ tất cả kẻ địch xung quanh để hồi máu.',
      scaling: [
        { label: 'Sát thương vòng xoay (% SMCK)', values: '260% / 275% / 320%' },
        { label: 'Tổng hồi máu theo SMPT', values: '340 / 430 / 680' },
      ],
    },
  },
  {
    id: 'DA_18_MasterYi_AD',
    name: 'Master Yi',
    cost: 3,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_masteryi/skins/base/images/tft18_masteryi_splash_centered_52.png',
    traits: ['Hoa Linh', 'Liên Kích', 'Đao Phủ'],
    hp: 820,
    ad: 68,
    as: 0.8,
    armor: 40,
    mr: 40,
    range: 1,
    mana: [0, 55],
    ability: {
      name: 'Tuyệt Kỹ Alpha Hoa Linh',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
      damageType: 'physical',
      description:
        'Master Yi trở nên không thể bị chỉ định, lướt chém 4 mục tiêu gần nhất gây sát thương vật lý kèm sát thương chuẩn cộng thêm trong 5 giây kế tiếp.',
      scaling: [
        { label: 'Sát thương mỗi nhát chém (% SMCK)', values: '175% / 185% / 215%' },
        { label: 'Sát thương chuẩn đòn đánh', values: '35 / 55 / 95' },
      ],
    },
  },
  {
    id: 'DA_18_Cassiopeia',
    name: 'Cassiopeia',
    cost: 3,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_cassiopeia/skins/base/images/tft18_cassiopeia_splash_centered_18.png',
    traits: ['Tiên Hắc Ám', 'Thuật Sĩ'],
    hp: 680,
    ad: 42,
    as: 0.75,
    armor: 25,
    mr: 25,
    range: 4,
    mana: [0, 35],
    ability: {
      name: 'Nanh Độc Song Sinh',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_leviathan.png',
      damageType: 'magic',
      description:
        'Cassiopeia phóng 2 luồng nanh độc cực nhanh vào mục tiêu, gây thêm 45% sát thương phép nếu mục tiêu đang chịu hiệu ứng Thiêu Đốt, Trúng Độc hoặc Cào Xé.',
      scaling: [
        { label: 'Sát thương phép cơ bản', values: '195 / 295 / 470' },
        { label: 'Sát thương cường hóa mục tiêu trúng độc', values: '285 / 430 / 680' },
      ],
    },
  },
  {
    id: 'DA_18_Azir',
    name: 'Azir',
    cost: 3,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_azir/skins/base/images/tft18_azir_splash_centered_5.png',
    traits: ['Gai Đen', 'Đao Phủ', 'Triệu Hồi'],
    hp: 700,
    ad: 45,
    as: 0.75,
    armor: 25,
    mr: 25,
    range: 4,
    mana: [20, 70],
    ability: {
      name: 'Quân Đoàn Gai Cát',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
      damageType: 'magic',
      description:
        'Azir triệu hồi Lính Gai Cát cạnh mục tiêu (tối đa 3 lính). Mỗi 3 đòn đánh của Azir ra lệnh toàn bộ Lính Cát đâm xuyên gây sát thương phép diện hẹp.',
      scaling: [
        { label: 'Sát thương đâm của mỗi Lính Cát', values: '145 / 220 / 365' },
        { label: 'Tốc đánh nội tại nhận thêm', values: '15% / 20% / 30%' },
      ],
    },
  },
  {
    id: 'DA_18_Diana',
    name: 'Diana',
    cost: 3,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_diana/skins/base/images/tft18_diana_splash_centered_27.png',
    traits: ['Mặt Trăng', 'Vệ Quân', 'Đao Phủ'],
    hp: 860,
    ad: 55,
    as: 0.75,
    armor: 45,
    mr: 45,
    range: 1,
    mana: [30, 80],
    ability: {
      name: 'Thác Bạc Trăng Khuyết',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_ionicspark.png',
      damageType: 'magic',
      description:
        'Diana tạo 3 quả cầu ánh trăng quay quanh bản thân, nhận Lá Chắn lớn và phát nổ khi va chạm kẻ địch gây sát thương phép kèm Cào Xé Kháng phép.',
      scaling: [
        { label: 'Giá trị Lá Chắn Trăng Bạc', values: '320 / 410 / 580' },
        { label: 'Sát thương mỗi quả cầu', values: '115 / 175 / 280' },
      ],
    },
  },
  {
    id: 'DA_18_Soraka',
    name: 'Soraka',
    cost: 3,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_soraka/skins/base/images/tft18_soraka_splash_centered_9.png',
    traits: ['Tiên Linh', 'Mặt Trời', 'Thuật Sĩ'],
    hp: 680,
    ad: 42,
    as: 0.7,
    armor: 25,
    mr: 30,
    range: 4,
    mana: [15, 65],
    ability: {
      name: 'Mưa Sao Băng Ban Phước',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
      damageType: 'magic',
      description:
        'Soraka gọi sao băng rơi xuống cụm kẻ địch đông nhất gây sát thương phép và hồi máu cho 2 đồng minh thấp máu nhất.',
      scaling: [
        { label: 'Sát thương sao băng diện rộng', values: '215 / 325 / 520' },
        { label: 'Hồi máu mỗi đồng minh', values: '165 / 225 / 350' },
      ],
    },
  },

  // ── 4 Vàng (4-Cost) ────────────────────────────────────────────────────────
  {
    id: 'DA_18_Ezreal',
    name: 'Ezreal',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_centered_1.png',
    traits: ['Thần Rừng', 'Tàn Phá', 'Đao Phủ'],
    hp: 800,
    ad: 70,
    as: 0.8,
    armor: 30,
    mr: 30,
    range: 4,
    mana: [15, 65],
    ability: {
      name: 'Cung Ánh Sáng Rừng Thiêng',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
      damageType: 'physical',
      description:
        'Ezreal dịch chuyển tới vị trí an toàn rồi bắn luồng cung năng lượng khổng lồ xuyên qua cụm kẻ địch đông nhất, gây sát thương vật lý lớn và kích nổ ấn chú lên mục tiêu chính.',
      scaling: [
        { label: 'Sát thương luồng cung (% SMCK)', values: '330% / 340% / 950%' },
        { label: 'Sát thương nổ ấn chú phụ (SMPT)', values: '95 / 145 / 450' },
        { label: 'Giảm sát thương sau mục tiêu đầu', values: '20% / 15% / 0%' },
      ],
    },
  },
  {
    id: 'DA_18_Sett',
    name: 'Sett',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
    traits: ['Hoa Linh', 'Đấu Sĩ', 'Dũng Sĩ'],
    hp: 1100,
    ad: 78,
    as: 0.75,
    armor: 55,
    mr: 55,
    range: 1,
    mana: [40, 100],
    ability: {
      name: 'Hủy Diệt Đấu Trường Hoa Linh',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
      damageType: 'physical',
      description:
        'Sett tóm lấy mục tiêu hiện tại lao tới trước và dậm mạnh xuống vùng đông kẻ địch nhất, gây sát thương vật lý cộng thêm % Máu tối đa của mục tiêu bị tóm trong phạm vi 2 ô.',
      scaling: [
        { label: 'Sát thương cú dậm (% SMCK)', values: '310% / 325% / 880%' },
        { label: 'Sát thương theo % Máu tối đa mục tiêu', values: '12% / 15% / 40%' },
        { label: 'Lá chắn Gan Góc nhận vào', values: '350 / 480 / 1500' },
      ],
    },
  },
  {
    id: 'DA_18_Ahri',
    name: 'Ahri',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ahri/skins/base/images/tft18_ahri_splash_centered_27.png',
    traits: ['Hoa Linh', 'Thuật Sư'],
    hp: 780,
    ad: 45,
    as: 0.8,
    armor: 30,
    mr: 30,
    range: 4,
    mana: [0, 45],
    ability: {
      name: 'Ngọc Hồ Ly Đoạt Hồn',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
      damageType: 'magic',
      description:
        'Ahri phóng Ngọc Hồ Ly xuyên qua đường thẳng gây sát thương phép đi và sát thương chuẩn khi thu về. Mỗi lần tung chiêu thứ 3 phóng thêm 3 luồng Lửa Hồ Ly truy kích.',
      scaling: [
        { label: 'Sát thương phép lượt đi', values: '215 / 325 / 920' },
        { label: 'Sát thương chuẩn lượt thu về', values: '125 / 190 / 580' },
        { label: 'Sát thương mỗi Lửa Hồ Ly (lần 3)', values: '90 / 135 / 410' },
      ],
    },
  },
  {
    id: 'DA_18_Morgana',
    name: 'Morgana',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_centered_26.png',
    traits: ['Tiên Hắc Ám', 'Thuật Sĩ'],
    hp: 850,
    ad: 48,
    as: 0.75,
    armor: 35,
    mr: 40,
    range: 4,
    mana: [30, 90],
    ability: {
      name: 'Vùng Đất Tàn Phai Hắc Ám',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_morellonomicon.png',
      damageType: 'magic',
      description:
        'Morgana triệu hồi cơn bão gai hắc ám rộng 3 ô dưới cụm kẻ địch đông nhất trong 4 giây, rút máu theo thời gian, tạo Lá Chắn cho Morgana và làm choáng kẻ địch còn dưới 25% Máu.',
      scaling: [
        { label: 'Tổng sát thương phép diện rộng', values: '480 / 720 / 2150' },
        { label: 'Tỉ lệ chuyển hóa Lá Chắn', values: '25% / 30% / 65%' },
        { label: 'Thời gian choáng ngưỡng tử', values: '1.5s / 1.75s / 4.0s' },
      ],
    },
  },
  {
    id: 'DA_18_Malphite',
    name: 'Malphite',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_centered_27.png',
    traits: ['Gai Đen', 'Tiên Phong', 'Cự Thạch'],
    hp: 1150,
    ad: 70,
    as: 0.6,
    armor: 65,
    mr: 60,
    range: 1,
    mana: [50, 110],
    ability: {
      name: 'Không Thể Cản Phá',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
      damageType: 'magic',
      description:
        'Malphite húc thẳng vào cụm kẻ địch dày đặc nhất, hất tung toàn bộ mục tiêu trong 1.75 giây, gây sát thương phép cộng dồn theo tổng Giáp hiện tại và nhận Lá Chắn đá tảng.',
      scaling: [
        { label: 'Sát thương theo % Giáp + SMPT', values: '260 / 390 / 1250' },
        { label: 'Lá chắn Đá Tảng 4 giây', values: '520 / 700 / 2200' },
        { label: 'Thời gian Hất Tung diện rộng', values: '1.75s / 2.0s / 4.5s' },
      ],
    },
  },
  {
    id: 'DA_18_Lillia',
    name: 'Lillia',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_centered_1.png',
    traits: ['Tiên Linh', 'Gai Đen', 'Thuật Sĩ'],
    hp: 850,
    ad: 50,
    as: 0.8,
    armor: 35,
    mr: 35,
    range: 3,
    mana: [0, 50],
    ability: {
      name: 'Khúc Ru Rừng Thẳm',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
      damageType: 'magic',
      description:
        'Lillia lăn hạt giống mộng mị xuyên hàng địch gây sát thương phép và ru ngủ mục tiêu chính sau 2 giây; đòn đánh tiếp theo lên mục tiêu ngủ gây thêm sát thương chuẩn.',
      scaling: [
        { label: 'Sát thương phép đường lăn', values: '255 / 380 / 1120' },
        { label: 'Sát thương chuẩn đánh thức', values: '140 / 215 / 680' },
      ],
    },
  },
  {
    id: 'DA_18_Kayle',
    name: 'Kayle',
    cost: 4,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_kayle/skins/base/images/tft18_kayle_splash_centered_9.png',
    traits: ['Hỏa Ngục', 'Mặt Trời', 'Liên Kích'],
    hp: 780,
    ad: 62,
    as: 0.85,
    armor: 30,
    mr: 30,
    range: 4,
    mana: [0, 60],
    ability: {
      name: 'Thiên Kiếm Thăng Hoa',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
      damageType: 'magic',
      description:
        'Kayle thăng hoa thanh kiếm ánh sáng, mỗi đòn đánh phóng sóng lửa hình nón gây sát thương phép và kích hoạt Phán Quyết rơi kiếm xuống mục tiêu sau mỗi 5 đòn.',
      scaling: [
        { label: 'Sát thương sóng lửa mỗi đòn', values: '85 / 130 / 390' },
        { label: 'Sát thương Kiếm Phán Quyết', values: '280 / 420 / 1350' },
      ],
    },
  },

  // ── 5 Vàng (5-Cost Legendary) ──────────────────────────────────────────────
  {
    id: 'DA_Lux18_Base',
    name: 'Lux',
    cost: 5,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lux/skins/base/images/tft18_lux_splash_centered_7.png',
    traits: ['Thế Thần', 'Thuật Sư'],
    hp: 900,
    ad: 50,
    as: 0.85,
    armor: 35,
    mr: 35,
    range: 4,
    mana: [20, 70],
    ability: {
      name: 'Cầu Vồng Tối Thượng Nguyên Tố',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
      damageType: 'magic',
      description:
        'Lux tụ hội sức mạnh Thế Thần bắn tia sáng xuyên chéo toàn bộ bàn cờ trúng nhiều kẻ địch nhất, gây sát thương phép khổng lồ và hồi ngay 30 Năng lượng nếu kết liễu ít nhất 1 mục tiêu.',
      scaling: [
        { label: 'Sát thương tia sáng toàn bản đồ', values: '560 / 840 / 9999' },
        { label: 'Năng lượng hoàn trả khi kết liễu', values: '30 / 40 / 70' },
        { label: 'Khuếch đại nguyên tố Thế Thần', values: '20% / 30% / 100%' },
      ],
    },
  },
  {
    id: 'DA_Draven18',
    name: 'Draven',
    cost: 5,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_draven/skins/base/images/tft18_draven_splash_centered_5.png',
    traits: ['Săn Thưởng', 'Hỏa Ngục', 'Đao Phủ'],
    hp: 920,
    ad: 85,
    as: 0.85,
    armor: 35,
    mr: 35,
    range: 4,
    mana: [0, 50],
    ability: {
      name: 'Lốc Xoáy Rìu Tử Thần',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_deathblade.png',
      damageType: 'physical',
      description:
        'Nội tại bắt rìu tích điểm Danh Vọng rơi Vàng khi hạ gục. Kích hoạt phóng 2 lưỡi rìu khổng lồ xuyên thẳng bàn cờ bỏ qua 40% Giáp và kết liễu mục tiêu dưới 15% Máu.',
      scaling: [
        { label: 'Sát thương rìu xoay (% SMCK)', values: '390% / 415% / 2500%' },
        { label: 'Bỏ qua Giáp mục tiêu', values: '40% / 50% / 100%' },
        { label: 'Ngưỡng kết liễu Săn Thưởng', values: '15% / 18% / 99%' },
      ],
    },
  },
  {
    id: 'DA_18_Taric',
    name: 'Taric',
    cost: 5,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
    traits: ['Lục Bảo', 'Thần Rừng', 'Tiên Phong'],
    hp: 1250,
    ad: 65,
    as: 0.65,
    armor: 70,
    mr: 70,
    range: 1,
    mana: [50, 120],
    ability: {
      name: 'Vũ Trụ Rạng Ngời Lục Bảo',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
      damageType: 'utility',
      description:
        'Taric thu hút toàn bộ đạn đường bay xung quanh về phía mình trong 3.5 giây, nhận giảm 55% sát thương, tạo Lá Chắn cho toàn đội lân cận rồi phát nổ tinh thể Lục Bảo.',
      scaling: [
        { label: 'Lá chắn toàn vùng 2 ô', values: '480 / 720 / 5000' },
        { label: 'Giảm sát thương nhận vào', values: '55% / 65% / 95%' },
        { label: 'Sát thương nổ tinh thể', values: '320 / 480 / 4500' },
      ],
    },
  },
  {
    id: 'DA_18_Maokai',
    name: 'Maokai',
    cost: 5,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
    traits: ['Cổ Thụ', 'Gai Đen', 'Đấu Sĩ'],
    hp: 1300,
    ad: 75,
    as: 0.6,
    armor: 65,
    mr: 65,
    range: 1,
    mana: [45, 115],
    ability: {
      name: 'Đại Thụ Phẫn Nộ Trói Buộc',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
      damageType: 'magic',
      description:
        'Maokai phóng sóng rễ cây khổng lồ cuốn phăng 5 hàng dọc trên sân đấu, trói chân kẻ địch 2 giây, hồi phục % Máu tối đa và thả Chồi Non phát nổ làm giảm tốc đánh.',
      scaling: [
        { label: 'Sát thương sóng rễ cây', values: '340 / 510 / 4800' },
        { label: 'Hồi phục % Máu tối đa', values: '18% / 25% / 100%' },
        { label: 'Thời gian trói chân toàn sân', values: '2.0s / 2.5s / 8.0s' },
      ],
    },
  },
  {
    id: 'DA_18_Ashe',
    name: 'Ashe',
    cost: 5,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_centered_76.png',
    traits: ['Hoa Linh', 'Thợ Săn', 'Hòa Hợp'],
    hp: 880,
    ad: 78,
    as: 0.85,
    armor: 30,
    mr: 30,
    range: 4,
    mana: [20, 75],
    ability: {
      name: 'Đại Băng Tiễn Linh Hồn',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_krakenslayer.png',
      damageType: 'physical',
      description:
        'Ashe bắn Đại Băng Tiễn làm choáng mục tiêu xa nhất và đóng băng vùng 2 ô, đồng thời trong 6 giây kế tiếp mỗi đòn đánh bắn kèm mưa 6 mũi tên pha lê chia đều lên kẻ địch.',
      scaling: [
        { label: 'Sát thương Đại Băng Tiễn (% SMCK)', values: '350% / 375% / 2200%' },
        { label: 'Sát thương mỗi mũi tên pha lê', values: '55% / 60% / 300%' },
        { label: 'Thời gian choáng tâm điểm', values: '2.0s / 2.5s / 8.0s' },
      ],
    },
  },
  {
    id: 'DA_18_ElderDragon',
    name: 'Rồng Ngàn Tuổi',
    cost: 5,
    icon_url:
      'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_centered_2.png',
    traits: ['Nguyên Sinh', 'Bá Chủ', 'Tàn Phá'],
    hp: 1350,
    ad: 88,
    as: 0.75,
    armor: 60,
    mr: 60,
    range: 3,
    mana: [40, 110],
    unlockConditionVi: 'Kích hoạt mốc 4 Nguyên Sinh hoặc triệu hồi qua Bùa Huyền Thoại vòng 5+.',
    ability: {
      name: 'Hơi Thở Hủy Diệt Nguyên Sinh',
      icon_url:
        'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_redbuff.png',
      damageType: 'true',
      description:
        'Rồng Ngàn Tuổi cất cánh khè biển lửa nguyên sinh bao phủ bàn cờ gây sát thương phép + sát thương chuẩn thiêu đốt và kết liễu tức thì mọi kẻ địch tụt xuống dưới 15% Máu.',
      scaling: [
        { label: 'Sát thương biển lửa diện rộng', values: '490 / 740 / 8888' },
        { label: 'Sát thương chuẩn thiêu đốt 5s', values: '15% / 20% / 100%' },
      ],
    },
  },
];

/**
 * Converts seed definitions into full `StaticEntity` rows for Set 18 (`TFT18`)
 */
export const TFT18_CODEX_CHAMPIONS: StaticEntity[] = SEED_CHAMPIONS.map((c) => ({
  id: c.id,
  set_id: 'TFT18',
  entity_type: 'champion',
  name: c.name,
  icon_url: c.icon_url,
  cost: c.cost,
  traits: c.traits,
  stats: {
    hp: c.hp,
    attackDamage: c.ad,
    attackSpeed: c.as,
    armor: c.armor,
    magicResist: c.mr,
    range: c.range,
    initialMana: c.mana[0],
    maxMana: c.mana[1],
    hpByStar: [c.hp, Math.round(c.hp * 1.8), Math.round(c.hp * 3.24)],
    adByStar: [c.ad, Math.round(c.ad * 1.5), Math.round(c.ad * 2.25)],
    ability: c.ability,
  },
  mechanics: c.unlockConditionVi
    ? {
        type: 'unlockable',
        unlockCondition: 'Activate 4 Primal or summon via Stage 5+ Charm',
        unlockConditionVi: c.unlockConditionVi,
        isQuestReward: true,
        secretTier: 'legendary',
      }
    : {
        type: 'charm',
        charmTier: c.cost >= 4 ? 2 : 1,
        anomalyEligible: c.cost >= 3,
      },
}));

/**
 * Fast O(1) ability lookup indexed by normalized champion ID and Vietnamese name
 */
export const TFT18_ABILITY_BY_CHAMPION_KEY: Record<string, ChampionAbility> = (() => {
  const map: Record<string, ChampionAbility> = {};
  for (const c of SEED_CHAMPIONS) {
    map[c.id.toLowerCase()] = c.ability;
    map[c.name.toLowerCase()] = c.ability;
    const stripped = c.id
      .toLowerCase()
      .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
      .replace(/_ad$|_ap$|_base$|18$/i, '')
      .replace(/[^a-z0-9]/g, '');
    if (stripped) map[stripped] = c.ability;
  }
  return map;
})();

// ============================================================================
// 2. SET 18 COMPLETE TRAIT CODEX (ORIGINS, CLASSES & UNIQUE 5G TRAITS)
// ============================================================================

export const TFT18_CODEX_TRAITS: CodexTraitMetadata[] = [
  // ── Origins (Tộc) ──────────────────────────────────────────────────────────
  {
    id: 'DA_18_Elderwood',
    name: 'Thần Rừng',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_4_elderwood.png',
    descriptionVi:
      'Mỗi 2 giây trong giao tranh, tướng Thần Rừng nảy mầm trưởng thành nhận thêm Giáp, Kháng phép cùng SMCK và SMPT cộng dồn tối đa 5 lần.',
    breakpoints: [2, 4, 6, 8],
    emblemKey: 'elderwood_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+12 Giáp/KP & +3% SMCK/SMPT mỗi cộng dồn' },
      { minUnits: 4, style: 'silver', descriptionVi: '+22 Giáp/KP & +6% SMCK/SMPT mỗi cộng dồn' },
      { minUnits: 6, style: 'gold', descriptionVi: '+35 Giáp/KP & +10% SMCK/SMPT mỗi cộng dồn' },
      { minUnits: 8, style: 'prismatic', descriptionVi: '+60 Giáp/KP, +18% SMCK/SMPT & Hồi 15% Máu ở mốc tối đa' },
    ],
  },
  {
    id: 'DA_18_SpiritBlossom',
    name: 'Hoa Linh',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_11_fated.png',
    descriptionVi:
      'Kéo một tướng Hoa Linh thả lên một tướng Hoa Linh khác để kết nối Định Mệnh. Cặp đôi Định Mệnh nhận thêm Máu tối đa và lan tỏa hiệu ứng Linh Hồn cho toàn bộ tướng Hoa Linh ở mốc cao.',
    breakpoints: [2, 4, 6, 8],
    emblemKey: 'spirit_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: 'Cặp đôi Định Mệnh nhận +20% Máu & hiệu ứng riêng' },
      { minUnits: 4, style: 'silver', descriptionVi: 'Toàn bộ tướng Hoa Linh nhận 100% thưởng Định Mệnh' },
      { minUnits: 6, style: 'gold', descriptionVi: 'Toàn bộ tướng Hoa Linh nhận 185% thưởng Định Mệnh' },
      { minUnits: 8, style: 'prismatic', descriptionVi: '300% thưởng Định Mệnh & triệu hồi Đèn Lồng Hoa Linh toàn sân' },
    ],
  },
  {
    id: 'DA_18_Coven',
    name: 'Tiên Hắc Ám',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_5_coven.png',
    descriptionVi:
      'Tướng Tiên Hắc Ám đứng gần tâm nhất trở thành Thủ Lĩnh Hắc Ám, nhận thêm SMPT và hấp thụ Trái Cây Hắc Ám. Mỗi khi đồng minh Tiên Hắc Ám tung chiêu sẽ truyền Năng lượng cho Thủ Lĩnh.',
    breakpoints: [2, 4, 6],
    emblemKey: 'coven_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+25 SMPT Thủ Lĩnh, nhận Trái Hắc Ám Bậc 1 & truyền 15% Năng lượng' },
      { minUnits: 4, style: 'gold', descriptionVi: '+55 SMPT Thủ Lĩnh, nhận Trái Hắc Ám Bậc 2 & truyền 25% Năng lượng' },
      { minUnits: 6, style: 'prismatic', descriptionVi: '+95 SMPT, Trái Hắc Ám Cổ Đại Bậc 3 & ban hiệu ứng toàn đội Tiên Hắc Ám' },
    ],
  },
  {
    id: 'DA_18_Blackthorn',
    name: 'Gai Đen',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_witchcraft.png',
    descriptionVi:
      'Toàn đội nhận thêm Máu tối đa; tướng Gai Đen nhận gấp đôi lượng này và mọc gai phản lại sát thương phép kèm hiệu ứng Cào Xé mỗi khi bị tấn công.',
    breakpoints: [2, 4, 6],
    emblemKey: 'blackthorn_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+120 Máu toàn đội, phản 45 sát thương phép khi bị đánh' },
      { minUnits: 4, style: 'silver', descriptionVi: '+240 Máu toàn đội, phản 95 sát thương phép & Cào Xé 20% KP' },
      { minUnits: 6, style: 'gold', descriptionVi: '+420 Máu toàn đội, phản 175 sát thương phép & trói chân 1.25s đầu trận' },
    ],
  },
  {
    id: 'DA_18_Faerie',
    name: 'Tiên Linh',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_faerie.png',
    descriptionVi:
      'Tướng Tiên Linh nhận thêm Máu và tạo ra Vương Miện Nữ Hoàng Tiên Linh trang bị cho chủ lực để khuếch đại sát thương cực lớn.',
    breakpoints: [2, 4, 5],
    emblemKey: 'faerie_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+150 Máu & nhận Vương Miện Nữ Hoàng (+25% Khuếch đại ST)' },
      { minUnits: 4, style: 'gold', descriptionVi: '+350 Máu, Vương Miện (+40% ST) & thêm Giáp Hộ Vệ Nữ Hoàng' },
      { minUnits: 5, style: 'prismatic', descriptionVi: '+600 Máu & nâng toàn bộ trang bị Tiên Linh lên bậc Ánh Sáng' },
    ],
  },
  {
    id: 'DA_18_Pyro',
    name: 'Hỏa Ngục',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_pyro.png',
    descriptionVi:
      'Tướng Hỏa Ngục nhận Tốc độ đánh, thiêu đốt mục tiêu và thu thập Tàn Lửa mỗi khi hạ gục kẻ địch để tăng vĩnh viễn Tốc độ đánh cho cả đội.',
    breakpoints: [2, 4, 6],
    emblemKey: 'pyro_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+12% Tốc đánh & kết liễu mục tiêu dưới 8% Máu' },
      { minUnits: 4, style: 'silver', descriptionVi: '+28% Tốc đánh & kết liễu mục tiêu dưới 10% Máu' },
      { minUnits: 6, style: 'gold', descriptionVi: '+55% Tốc đánh & kết liễu mục tiêu dưới 15% Máu' },
    ],
  },
  {
    id: 'DA_18_Lunari',
    name: 'Mặt Trăng',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_3_lunar.png',
    descriptionVi:
      'Mỗi 4 giây ánh trăng chiếu rọi toàn đội, tăng Tỉ lệ Chí mạng, Sát thương Chí mạng và tạo Lá Chắn cho các tướng Mặt Trăng.',
    breakpoints: [2, 4],
    emblemKey: 'lunari_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+15% Tỉ lệ Chí mạng & +15% Sát thương Chí mạng cộng dồn' },
      { minUnits: 4, style: 'gold', descriptionVi: '+30% Chí mạng, kỹ năng có thể chí mạng & Lá chắn 300 Máu' },
    ],
  },
  {
    id: 'DA_18_Solari',
    name: 'Mặt Trời',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_5_dawnbringer.png',
    descriptionVi:
      'Bắt đầu giao tranh, tướng Mặt Trời tỏa hào quang miễn nhiễm hiệu ứng khống chế đầu tiên và hồi máu theo giây cho đồng minh cùng hàng.',
    breakpoints: [2, 4],
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: 'Kháng khống chế 6s đầu & hồi 2.5% Máu tối đa mỗi 2 giây' },
      { minUnits: 4, style: 'gold', descriptionVi: 'Kháng khống chế 12s, hồi 5% Máu & +20% Khuếch đại sát thương' },
    ],
  },
  {
    id: 'DA_18_Primal',
    name: 'Nguyên Sinh',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_7_dragon.png',
    descriptionVi:
      'Tướng Nguyên Sinh nhận Hút máu toàn phần và tích tụ Nộ Khí Cổ Đại; ở mốc tối đa mở khóa khả năng hiệu triệu sức mạnh Rồng Ngàn Tuổi.',
    breakpoints: [2, 3, 4],
    emblemKey: 'primal_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+15% Hút máu toàn phần & +15% SMCK/SMPT' },
      { minUnits: 3, style: 'silver', descriptionVi: '+22% Hút máu toàn phần & +28% SMCK/SMPT' },
      { minUnits: 4, style: 'gold', descriptionVi: '+35% Hút máu toàn phần & mở khóa uy quyền Rồng Ngàn Tuổi' },
    ],
  },
  {
    id: 'DA_18_Prankster',
    name: 'Tinh Nghịch',
    category: 'origin',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_5_hellion.png',
    descriptionVi:
      'Khi tụt xuống dưới 45% Máu, tướng Tinh Nghịch để lại Hình Nhân khiêu khích làm choáng kẻ địch kề cạnh rồi nhảy lùi về vị trí an toàn và hồi máu.',
    breakpoints: [2, 4, 6],
    emblemKey: 'prankster_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: 'Hình nhân làm choáng 1s & hồi 18% Máu tối đa' },
      { minUnits: 4, style: 'silver', descriptionVi: 'Hình nhân phát nổ gây 220 ST phép & hồi 32% Máu' },
      { minUnits: 6, style: 'gold', descriptionVi: '2 lần phân thân mỗi giao tranh & tăng 45% Tốc đánh sau khi nhảy' },
    ],
  },

  // ── Classes (Hệ) ───────────────────────────────────────────────────────────
  {
    id: 'DA_18_Vanguard',
    name: 'Tiên Phong',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_vanguard.png',
    descriptionVi:
      'Tướng Tiên Phong nhận giảm 10% sát thương khi đang có Lá Chắn. Bắt đầu giao tranh và khi còn 50% Máu, nhận Lá Chắn theo % Máu tối đa trong 10 giây.',
    breakpoints: [2, 4, 6],
    emblemKey: 'vanguard_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: 'Lá chắn bằng 18% Máu tối đa' },
      { minUnits: 4, style: 'silver', descriptionVi: 'Lá chắn bằng 32% Máu tối đa' },
      { minUnits: 6, style: 'gold', descriptionVi: 'Lá chắn bằng 50% Máu tối đa & giảm 18% sát thương khi có khiên' },
    ],
  },
  {
    id: 'DA_18_Bruiser',
    name: 'Đấu Sĩ',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_6_bruiser.png',
    descriptionVi:
      'Toàn bộ đội hình nhận +100 Máu tối đa. Các tướng Đấu Sĩ nhận thêm lượng lớn % Máu tối đa cộng thêm.',
    breakpoints: [2, 4, 6],
    emblemKey: 'bruiser_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+20% Máu tối đa cho Đấu Sĩ' },
      { minUnits: 4, style: 'silver', descriptionVi: '+45% Máu tối đa cho Đấu Sĩ' },
      { minUnits: 6, style: 'gold', descriptionVi: '+75% Máu tối đa & đòn đánh gây thêm 3% Máu thành ST vật lý' },
    ],
  },
  {
    id: 'DA_18_Juggernaut',
    name: 'Dũng Sĩ',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_9_juggernaut.png',
    descriptionVi:
      'Tướng Dũng Sĩ nhận thêm Chống Chịu (giảm sát thương), tăng vọt khi Máu còn trên 50% và hồi máu khi một Dũng Sĩ khác ngã xuống.',
    breakpoints: [2, 4, 6],
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '15% – 25% Chống Chịu' },
      { minUnits: 4, style: 'silver', descriptionVi: '22% – 35% Chống Chịu' },
      { minUnits: 6, style: 'gold', descriptionVi: '32% – 48% Chống Chịu & +15% Hút máu toàn phần' },
    ],
  },
  {
    id: 'DA_18_Bastion',
    name: 'Vệ Quân',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_9_bastion.png',
    descriptionVi:
      'Toàn đội nhận +10 Giáp và Kháng phép. Tướng Vệ Quân nhận nhiều hơn và hiệu lực tăng gấp đôi trong 10 giây đầu giao tranh.',
    breakpoints: [2, 4, 6],
    emblemKey: 'sentinel_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+20 Giáp & Kháng phép cho Vệ Quân' },
      { minUnits: 4, style: 'silver', descriptionVi: '+45 Giáp & Kháng phép cho Vệ Quân' },
      { minUnits: 6, style: 'gold', descriptionVi: '+85 Giáp & Kháng phép cho Vệ Quân' },
    ],
  },
  {
    id: 'DA_18_Mage',
    name: 'Thuật Sư',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_mage.png',
    descriptionVi:
      'Tướng Thuật Sư tung kỹ năng 2 lần liên tiếp và có tổng Sức mạnh Phép thuật được điều chỉnh theo mốc kích hoạt.',
    breakpoints: [2, 4, 6, 8],
    emblemKey: 'mage_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: 'Tung chiêu 2 lần với 75% tổng SMPT' },
      { minUnits: 4, style: 'silver', descriptionVi: 'Tung chiêu 2 lần với 95% tổng SMPT' },
      { minUnits: 6, style: 'gold', descriptionVi: 'Tung chiêu 2 lần với 115% tổng SMPT' },
      { minUnits: 8, style: 'prismatic', descriptionVi: 'Tung chiêu 2 lần với 145% tổng SMPT & hồi 20 Năng lượng' },
    ],
  },
  {
    id: 'DA_18_Scholar',
    name: 'Thuật Sĩ',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_scholar.png',
    descriptionVi:
      'Toàn đội nhận thêm Năng lượng mỗi đòn đánh; tướng Thuật Sĩ nhận thêm SMPT và hồi gấp đôi Năng lượng.',
    breakpoints: [2, 4, 5],
    emblemKey: 'scholar_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+3 Năng lượng mỗi đòn đánh & +15 SMPT' },
      { minUnits: 4, style: 'gold', descriptionVi: '+6 Năng lượng mỗi đòn đánh & +35 SMPT' },
      { minUnits: 5, style: 'prismatic', descriptionVi: '+10 Năng lượng mỗi đòn đánh, +60 SMPT & kỹ năng hồi máu đồng minh' },
    ],
  },
  {
    id: 'DA_18_Executioner',
    name: 'Đao Phủ',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_4_executioner.png',
    descriptionVi:
      'Kỹ năng của Đao Phủ có thể Chí mạng. Họ nhận thêm Tỉ lệ Chí mạng, Sát thương Chí mạng và gây thêm sát thương chí mạng lên mục tiêu thấp máu.',
    breakpoints: [2, 4, 5],
    emblemKey: 'executioner_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+18% Chí mạng & +15% ST Chí mạng' },
      { minUnits: 4, style: 'gold', descriptionVi: '+35% Chí mạng & +30% ST Chí mạng' },
      { minUnits: 5, style: 'prismatic', descriptionVi: '+55% Chí mạng, +50% ST Chí mạng & +12% Hút máu toàn phần' },
    ],
  },
  {
    id: 'DA_18_Hunter',
    name: 'Thợ Săn',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_hunter.png',
    descriptionVi:
      'Thợ Săn nhận thêm % Sức mạnh Công kích; giá trị này tăng vọt trong phần còn lại của giao tranh sau lần đầu tiên họ tham gia hạ gục.',
    breakpoints: [2, 4, 5],
    emblemKey: 'hunter_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+15% SMCK (tăng lên +35% sau hạ gục)' },
      { minUnits: 4, style: 'gold', descriptionVi: '+30% SMCK (tăng lên +65% sau hạ gục)' },
      { minUnits: 5, style: 'prismatic', descriptionVi: '+50% SMCK (tăng lên +105% sau hạ gục)' },
    ],
  },
  {
    id: 'DA_18_Multistriker',
    name: 'Liên Kích',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_multistriker.png',
    descriptionVi:
      'Đòn đánh của tướng Liên Kích có xác suất kích hoạt thêm 2 đòn đánh liên hoàn tức thì và hồi nhẹ máu.',
    breakpoints: [2, 4, 5],
    emblemKey: 'multistriker_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '30% tỉ lệ kích hoạt 2 đòn đánh phụ' },
      { minUnits: 4, style: 'gold', descriptionVi: '55% tỉ lệ kích hoạt 2 đòn đánh phụ' },
      { minUnits: 5, style: 'prismatic', descriptionVi: '80% tỉ lệ kích hoạt & hồi 3% Máu mỗi đòn' },
    ],
  },
  {
    id: 'DA_18_Blaster',
    name: 'Tàn Phá',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_12_blaster.png',
    descriptionVi:
      'Tướng Tàn Phá nhận Khuếch đại sát thương; hiệu lực tăng gấp đôi trong 3 giây ngay sau khi họ sử dụng kỹ năng.',
    breakpoints: [2, 4, 6],
    emblemKey: 'blaster_emblem',
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: '+12% Khuếch đại ST (+24% sau khi tung chiêu)' },
      { minUnits: 4, style: 'silver', descriptionVi: '+24% Khuếch đại ST (+48% sau khi tung chiêu)' },
      { minUnits: 6, style: 'gold', descriptionVi: '+40% Khuếch đại ST (+80% sau khi tung chiêu)' },
    ],
  },
  {
    id: 'DA_18_Summoner',
    name: 'Triệu Hồi',
    category: 'class',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_11_invoker.png',
    descriptionVi:
      'Các đơn vị triệu hồi của đội (Lính Cát, Nhện Con, Linh Hồn) nhận thêm Máu tối đa và Tốc độ đánh theo mốc kích hoạt.',
    breakpoints: [2, 3, 4],
    tierEffects: [
      { minUnits: 2, style: 'bronze', descriptionVi: 'Đơn vị triệu hồi nhận +20% Máu & Tốc đánh' },
      { minUnits: 3, style: 'silver', descriptionVi: 'Đơn vị triệu hồi nhận +40% Máu & Tốc đánh' },
      { minUnits: 4, style: 'gold', descriptionVi: 'Đơn vị triệu hồi nhận +75% Máu & phát nổ khi hy sinh' },
    ],
  },

  // ── Unique 5-Cost Traits (Tộc/Hệ Độc Nhất 5 Vàng) ─────────────────────────
  {
    id: 'DA_18_Avatar',
    name: 'Thế Thần',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_2_avatar.png',
    descriptionVi:
      'Độc Nhất (Lux): Thế Thần tự động cộng thêm +2 mốc đếm cho Tộc nguyên tố có nhiều tướng kích hoạt nhất trên bàn cờ của bạn.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: 'Sao chép & cộng +2 đếm vào Tộc chủ đạo cao nhất' },
    ],
  },
  {
    id: 'DA_18_BountyHunter',
    name: 'Săn Thưởng',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_11_fortune.png',
    descriptionVi:
      'Độc Nhất (Draven): Đánh dấu Truy Nã kẻ địch gây sát thương cao nhất bên đối phương; khi hạ gục mục tiêu Truy Nã sẽ rơi Hòm Vàng hoặc Mảnh Đồ.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: 'Kết liễu mục tiêu Truy Nã rơi 2–5 Vàng hoặc trang bị' },
    ],
  },
  {
    id: 'DA_18_Emerald',
    name: 'Lục Bảo',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_4_divine.png',
    descriptionVi:
      'Độc Nhất (Taric): Khi một đồng minh cạnh Taric lần đầu tụt xuống 1 Máu trong giao tranh, tinh thể Lục Bảo bảo hộ giúp họ bất tử trong 1.5 giây.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: 'Bảo hộ bất tử 1.5s cho đồng minh kề cận (1 lần/giao tranh)' },
    ],
  },
  {
    id: 'DA_18_AncientTree',
    name: 'Cổ Thụ',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_4_brawler.png',
    descriptionVi:
      'Độc Nhất (Maokai): Mỗi vòng đấu, Cổ Thụ cắm rễ tăng vĩnh viễn +35 Máu tối đa cho chính mình và tạo 1 ô Đất Màu Mỡ tăng 15% Máu cho đồng minh đứng lên.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: '+35 Máu vĩnh viễn/vòng & tạo ô Đất Màu Mỡ (+15% Máu)' },
    ],
  },
  {
    id: 'DA_18_Behemoth',
    name: 'Cự Thạch',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_11_behemoth.png',
    descriptionVi:
      'Cự Thạch nhận thêm Giáp & Kháng phép lớn và miễn nhiễm hiệu ứng Hất Tung trong 8 giây đầu giao tranh.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: '+35 Giáp/KP & miễn nhiễm Hất Tung 8 giây đầu' },
    ],
  },
  {
    id: 'DA_18_Harmony',
    name: 'Hòa Hợp',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_11_heavenly.png',
    descriptionVi:
      'Độc Nhất (Ashe): Đồng minh cùng hàng với Ashe nhận thêm +15% Tốc độ đánh; đồng minh hàng trước nhận +15 Giáp & Kháng phép.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: 'Hàng sau +15% Tốc đánh; Hàng trước +15 Giáp/KP' },
    ],
  },
  {
    id: 'DA_18_Overlord',
    name: 'Bá Chủ',
    category: 'unique',
    icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_4_theboss.png',
    descriptionVi:
      'Độc Nhất (Rồng Ngàn Tuổi): Chiếm 1 vị trí nhưng tính bằng +2 Nguyên Sinh và khiến kẻ địch xung quanh chịu Áp Chế giảm 15% sát thương gây ra.',
    breakpoints: [1],
    tierEffects: [
      { minUnits: 1, style: 'gold', descriptionVi: '+2 đếm Nguyên Sinh & giảm 15% sát thương kẻ địch lân cận' },
    ],
  },
];
