/**
 * TFT Tool — Set-Agnostic Game Odds, Pool Sizes & Set Mechanic Loot Tables
 *
 * Designed with a strict, declarative schema so Set 18 mechanics (Tiên Hắc Ám / Dark Fairy
 * fruit tiers, Charms & Anomaly, Prismatic Orbs, Augment dice tables) and future Set 19
 * Unlockable / Quest Reward tables can be maintained or added in minutes without UI changes.
 */

import { ChampionCost } from '@/types/tft';

// ============================================================================
// 1. SHOP ROLLING ODDS (LEVELS 1–10) & CHAMPION POOL SIZES
// ============================================================================

export interface ShopLevelOddsRow {
  level: number;
  xpToNext: number | null;
  /** Drop rates [1g, 2g, 3g, 4g, 5g] summing to 100% */
  rates: [number, number, number, number, number];
  rollTagVi?: string;
  rollTagEn?: string;
  highlightCost?: ChampionCost;
}

export interface ChampionPoolTier {
  cost: ChampionCost;
  poolSize: number;
  uniqueChampionsApprox: number;
  copiesFor2Star: number;
  copiesFor3Star: number;
  maxThreeStarPlayers: number;
  notesVi: string;
}

export const SHOP_ROLLING_ODDS: ShopLevelOddsRow[] = [
  {
    level: 1,
    xpToNext: 2,
    rates: [100, 0, 0, 0, 0],
    rollTagVi: 'Vòng Quái Khởi Đầu',
    rollTagEn: 'Opening PVE',
  },
  {
    level: 2,
    xpToNext: 2,
    rates: [100, 0, 0, 0, 0],
    rollTagVi: 'Tự Động Lên Cấp',
    rollTagEn: 'Early PVE',
  },
  {
    level: 3,
    xpToNext: 6,
    rates: [75, 25, 0, 0, 0],
    rollTagVi: 'Mở Khóa Tướng 2 Vàng',
    rollTagEn: 'Unlocks 2-Cost',
  },
  {
    level: 4,
    xpToNext: 10,
    rates: [55, 30, 15, 0, 0],
    rollTagVi: 'Hyper Roll 1 Vàng (3-1)',
    rollTagEn: 'Hyper Roll 1g (3-1)',
    highlightCost: 1,
  },
  {
    level: 5,
    xpToNext: 20,
    rates: [45, 33, 20, 2, 0],
    rollTagVi: 'Slow Roll Tướng 1 Vàng 3★',
    rollTagEn: 'Slow Roll 1-Cost 3★',
    highlightCost: 1,
  },
  {
    level: 6,
    xpToNext: 36,
    rates: [30, 40, 25, 5, 0],
    rollTagVi: 'Đỉnh Slow Roll 2 Vàng 3★',
    rollTagEn: 'Peak 2-Cost 3★ Roll',
    highlightCost: 2,
  },
  {
    level: 7,
    xpToNext: 48,
    rates: [19, 30, 40, 10, 1],
    rollTagVi: 'Đỉnh Slow Roll 3 Vàng 3★',
    rollTagEn: 'Peak 3-Cost 3★ Roll',
    highlightCost: 3,
  },
  {
    level: 8,
    xpToNext: 76,
    rates: [18, 25, 32, 22, 3],
    rollTagVi: 'Fast 8 — Khung Chủ Lực 4 Vàng',
    rollTagEn: 'Fast 8 — 4-Cost Carries',
    highlightCost: 4,
  },
  {
    level: 9,
    xpToNext: 84,
    rates: [15, 20, 25, 30, 10],
    rollTagVi: 'Fast 9 — Xoay Bài 5 Vàng 2★',
    rollTagEn: 'Fast 9 — 5-Cost Board',
    highlightCost: 5,
  },
  {
    level: 10,
    xpToNext: null,
    rates: [5, 10, 20, 40, 25],
    rollTagVi: 'Exodia — Săn 4 & 5 Vàng 3★',
    rollTagEn: 'Exodia — 4g & 5g 3★',
    highlightCost: 5,
  },
];

export const CHAMPION_POOL_SIZES: ChampionPoolTier[] = [
  {
    cost: 1,
    poolSize: 30,
    uniqueChampionsApprox: 13,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 3,
    notesVi: 'Bể tướng dồi dào; có thể cùng 1 nhà khác chơi 3★ nếu gom sớm ở vòng 3-1.',
  },
  {
    cost: 2,
    poolSize: 25,
    uniqueChampionsApprox: 13,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 2,
    notesVi: 'Tối ưu Slow Roll ở cấp 6 (40% tỉ lệ ra tướng 2 vàng). Bị tranh >8 con nên cân nhắc lên cấp.',
  },
  {
    cost: 3,
    poolSize: 18,
    uniqueChampionsApprox: 13,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 2,
    notesVi: 'Chỉ có 18 bản sao. Nếu đối thủ đã cầm 5–6 con, tỉ lệ dát vàng giảm mạnh.',
  },
  {
    cost: 4,
    poolSize: 10,
    uniqueChampionsApprox: 12,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 1,
    notesVi: 'Chỉ 10 bản sao trong toàn sảnh! Đối thủ giữ 2 con trên hàng chờ sẽ chặn đứng 3★ nếu thiếu Máy Sao Chép.',
  },
  {
    cost: 5,
    poolSize: 9,
    uniqueChampionsApprox: 8,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 1,
    notesVi: 'Đúng 9 bản sao duy nhất. Chỉ cần 1 bản sao nằm ở nhà khác là bắt buộc phải dùng Máy Sao Chép Tướng.',
  },
];

// ============================================================================
// 2. SET-AGNOSTIC LOOT & MECHANIC TABLES SCHEMA
// ============================================================================

export type SetMechanicTableCategory =
  | 'set_mechanic'
  | 'orb_loot'
  | 'augment_loot'
  | 'unlockable_quest';

export type TableAccentTone = 'slate' | 'emerald' | 'sky' | 'purple' | 'amber' | 'rose';

export interface LootOutcomeEntry {
  /** Percentage odds (0–100) */
  probability: number;
  rewardVi: string;
  goldValueVi?: string;
  /** Optional item IDs or names rendered via ItemIcon */
  itemRefs?: string[];
  notesVi?: string;
}

export interface LootTierSection {
  id: string;
  tierLabelVi: string;
  requirementVi?: string;
  accentTone: TableAccentTone;
  totalValueVi?: string;
  outcomes: LootOutcomeEntry[];
}

export interface SetMechanicTable {
  id: string;
  /** 'COMMON' applies to every set; 'TFT18', 'TFT19', etc. scope to active set */
  setId: 'COMMON' | string;
  category: SetMechanicTableCategory;
  titleVi: string;
  subtitleVi: string;
  badgeVi: string;
  summaryVi: string;
  tiers: LootTierSection[];
}

// ============================================================================
// 3. SET 18 MECHANIC TABLES (TIÊN HẮC ÁM / BÙA CHÚ & DỊ THƯỜNG)
// ============================================================================

export const TFT18_MECHANIC_TABLES: SetMechanicTable[] = [
  {
    id: 'tft18-coven-dark-fairy-fruits',
    setId: 'TFT18',
    category: 'set_mechanic',
    titleVi: 'Tiên Hắc Ám — Bảng Cấp Bậc & Tỉ Lệ Trái Cây Hắc Ám',
    subtitleVi: 'Cơ chế ban phước Trái Cây Hắc Ám cho Thủ Lĩnh Tiên Hắc Ám theo mốc kích hoạt (2 / 4 / 6)',
    badgeVi: 'CƠ CHẾ TỘC MÙA 18',
    summaryVi:
      'Mỗi đầu vòng đấu hoặc khi đạt mốc Tiên Hắc Ám mới, Thủ Lĩnh đứng giữa 2 đồng minh Tiên Hắc Ám hấp thụ Trái Cây Hắc Ám ban chỉ số vĩnh viễn hoặc vật phẩm đặc biệt.',
    tiers: [
      {
        id: 'dark-fruit-tier-1',
        tierLabelVi: 'Bậc 1 — Trái Hắc Ám Sơ Cấp',
        requirementVi: 'Mốc 2 Tiên Hắc Ám (Vòng 2 & 3)',
        accentTone: 'purple',
        totalValueVi: '~6–8 Vàng chỉ số',
        outcomes: [
          {
            probability: 35,
            rewardVi: 'Trái Tinh Không: +20 SMPT và hồi 4 Năng lượng mỗi đòn đánh cho Thủ Lĩnh',
            goldValueVi: 'Giá trị ~1.5 mảnh đồ',
            itemRefs: ['NeedlesslyLargeRod', 'TearOfTheGoddess'],
            notesVi: 'Tối ưu nhất cho Cassiopeia hoặc Morgana cầm đồ sớm.',
          },
          {
            probability: 30,
            rewardVi: 'Trái Huyết Nguyệt: +15% Hút máu toàn phần & Lá chắn 220 Máu đầu giao tranh',
            goldValueVi: 'Giá trị ~7g',
            itemRefs: ['TFT_Item_Bloodthirster'],
            notesVi: 'Giữ chuỗi thắng mạnh cho Elise chống chịu tiền tuyến.',
          },
          {
            probability: 25,
            rewardVi: 'Trái Gai Độc: Kỹ năng gây Cào Xé 20% Kháng phép trong 4 giây',
            goldValueVi: 'Tiện ích xuyên kháng',
            itemRefs: ['TFT_Item_IonicSpark'],
            notesVi: 'Giúp tiết kiệm mảnh Áo Choàng Bạc ghép Nỏ Sét giai đoạn đầu.',
          },
          {
            probability: 10,
            rewardVi: 'Trái Lộc Hắc Ám: Rơi ngẫu nhiên 2–3 Vàng sau khi Thủ Lĩnh hạ gục 3 mục tiêu',
            goldValueVi: '+2–3 Vàng/vòng',
            notesVi: 'Nổ hũ kinh tế nhỏ đẩy nhanh tiến độ tích 50 vàng.',
          },
        ],
      },
      {
        id: 'dark-fruit-tier-2',
        tierLabelVi: 'Bậc 2 — Trái Hắc Ám Tinh Hoa',
        requirementVi: 'Mốc 4 Tiên Hắc Ám (Giữa trận)',
        accentTone: 'sky',
        totalValueVi: '~14–18 Vàng sức mạnh',
        outcomes: [
          {
            probability: 35,
            rewardVi: 'Trái Song Ảnh: Mỗi lần tung chiêu thứ 3 của Thủ Lĩnh lặp lại với 55% hiệu lực',
            goldValueVi: 'Đột biến sát thương',
            itemRefs: ['TFT_Item_BlueBuff', 'TFT_Item_SpearOfShojin'],
            notesVi: 'Kết hợp cực mạnh với Bùa Xanh trên Cassiopeia 3★ hoặc Ngọn Giáo Shojin trên Morgana.',
          },
          {
            probability: 30,
            rewardVi: 'Trái Hiến Tế: Đồng minh Tiên Hắc Ám truyền 20% Năng lượng tiêu hao cho Thủ Lĩnh',
            goldValueVi: 'Pin Năng lượng',
            itemRefs: ['TFT_Item_ArchangelsStaff'],
            notesVi: 'Rút ngắn chu kỳ xả chiêu diện rộng xuống còn 3.5 giây.',
          },
          {
            probability: 20,
            rewardVi: 'Trái Bóng Đêm: Rơi 1 Gói Trang Bị Thành Phần + +25 SMPT cho Thủ Lĩnh',
            goldValueVi: '+1 Mảnh đồ chuẩn',
            itemRefs: ['TFT_Item_JeweledGauntlet'],
            notesVi: 'Hoàn thiện ngay món đồ thứ 3 cho chủ lực tại vòng 4-1.',
          },
          {
            probability: 15,
            rewardVi: 'Trái Bất Tử: Khi lần đầu tụt dưới 35% Máu, Thủ Lĩnh miễn nhiễm sát thương 1.5 giây',
            goldValueVi: 'Bảo hiểm giao tranh',
            itemRefs: ['TFT_Item_GuardianAngel'],
            notesVi: 'Khắc chế trực tiếp Đao Phủ và Sát Thủ nhảy hàng sau.',
          },
        ],
      },
      {
        id: 'dark-fruit-tier-3',
        tierLabelVi: 'Bậc 3 — Trái Hắc Ám Cổ Đại (Tối Thượng)',
        requirementVi: 'Mốc 6 Tiên Hắc Ám (Cuối trận / Có Ấn)',
        accentTone: 'amber',
        totalValueVi: '~30+ Vàng Exodia',
        outcomes: [
          {
            probability: 40,
            rewardVi: 'Ban Vật Phẩm "Trái Cây Hắc Ám Cổ Đại" + Kết liễu kẻ địch dưới 12% Máu',
            goldValueVi: 'Trang bị Đặc Biệt',
            itemRefs: ['TFT18_Item_DarkFairyFruit', 'TFT18_Item_CovenEmblemItem'],
            notesVi: 'Cộng thêm +25 SMPT, +15% Hút máu toàn phần và 8 Năng lượng/giây.',
          },
          {
            probability: 35,
            rewardVi: 'Thăng Hoa Nữ Hoàng: Nâng cấp 1 trang bị trên Thủ Lĩnh thành Trang Bị Ánh Sáng',
            goldValueVi: '~22 Vàng giá trị',
            itemRefs: ['TFT5_Item_RabadonsDeathcapRadiant', 'TFT5_Item_BlueBuffRadiant'],
            notesVi: 'Ưu tiên đặt Găng Bảo Thạch, Mũ Phù Thủy hoặc Shojin trên Morgana.',
          },
          {
            probability: 25,
            rewardVi: 'Giao Ước Vĩnh Cửu: Toàn đội Tiên Hắc Ám nhận +35% Khuếch đại sát thương & hồi 12% Máu',
            goldValueVi: 'Buff toàn bàn',
            itemRefs: ['TFT_Item_Morellonomicon'],
            notesVi: 'Biến cả dàn phụ tá thành nguồn sát thương diện rộng không thể cản phá.',
          },
        ],
      },
    ],
  },
  {
    id: 'tft18-charms-and-anomaly',
    setId: 'TFT18',
    category: 'set_mechanic',
    titleVi: 'Bùa Chú Cửa Hàng & Dị Thường Vòng 4-6 (Mùa 18)',
    subtitleVi: 'Tỉ lệ xuất hiện Bùa Chú theo giai đoạn trận đấu và phân bổ nhóm tiến hóa Dị Thường',
    badgeVi: 'CƠ CHẾ TOÀN MÙA 18',
    summaryVi:
      'Bùa Chú xuất hiện ở ô thứ 5 của cửa hàng mỗi 2 lần đổi lại (tối đa mua 1 Bùa/vòng). Tại vòng 4-6, ô Dị Thường mở khóa tiến hóa vĩnh viễn cho 1 tướng chủ lực (1 vàng mỗi lần đổi).',
    tiers: [
      {
        id: 'charm-early-mid',
        tierLabelVi: 'Bùa Chú Giai Đoạn 2 & 3 (Giá 0–2 Vàng)',
        requirementVi: 'Vòng 2-1 → 3-6',
        accentTone: 'emerald',
        totalValueVi: '0g – 2g / Bùa',
        outcomes: [
          {
            probability: 45,
            rewardVi: 'Bùa Giao Tranh Nhẹ (Lá chắn hàng đầu, +12% Tốc đánh, Thiêu đốt đầu trận)',
            goldValueVi: '0–1 Vàng',
            notesVi: 'Chỉ mua khi đang giữ chuỗi thắng 4+ để bảo toàn lợi tức 10/20/30 vàng.',
          },
          {
            probability: 35,
            rewardVi: 'Bùa Kinh Tế & Cửa Hàng (Đổi lại 0 vàng, Tăng tỉ lệ tướng cùng Tộc, +2 XP giá 1g)',
            goldValueVi: '1–2 Vàng',
            notesVi: 'Hiệu quả cực cao khi đang Slow Roll tướng 1–2 vàng ở vòng 3-1 / 3-2.',
          },
          {
            probability: 20,
            rewardVi: 'Bùa Trang Bị Tạm Thời (Mảnh đồ ngẫu nhiên 1 vòng, Nam Châm Tháo Đồ)',
            goldValueVi: '1–2 Vàng',
            itemRefs: ['SparringGloves'],
            notesVi: 'Giúp lật kèo các vòng đối đầu căng thẳng trước vòng Đi Chợ.',
          },
        ],
      },
      {
        id: 'charm-late-stage',
        tierLabelVi: 'Bùa Chú Giai Đoạn 4 & 5+ (Giá 3–15 Vàng)',
        requirementVi: 'Vòng 4-1 trở đi',
        accentTone: 'amber',
        totalValueVi: '3g – 15g / Bùa',
        outcomes: [
          {
            probability: 50,
            rewardVi: 'Bùa Giao Tranh Cao Cấp (Kháng khống chế toàn đội, Hồi 25 Năng lượng, Choáng diện rộng)',
            goldValueVi: '3–5 Vàng',
            notesVi: 'Bắt buộc roll kiếm Bùa giao tranh ở giai đoạn còn dưới 30 Máu Linh Thú.',
          },
          {
            probability: 30,
            rewardVi: 'Bùa Tộc/Hệ & Thăng Sao (Cộng +1 mốc Tộc trong 1 vòng, Nâng cấp tướng 3g lên 2★, Găng Đạo Tặc)',
            goldValueVi: '4–6 Vàng',
            itemRefs: ['TFT_Item_ThiefsGloves'],
            notesVi: 'Có thể kích mốc Kim Cương tạm thời (ví dụ 8 Thần Rừng / 8 Hoa Linh) trong vòng quyết định.',
          },
          {
            probability: 20,
            rewardVi: 'Bùa Huyền Thoại Vòng 5+ (Triệu hồi Rồng Ngàn Tuổi, Biến 1 đồ thành Ánh Sáng, Máy Sao Chép Nhỏ)',
            goldValueVi: '8–15 Vàng',
            itemRefs: ['TFT5_Item_InfinityEdgeRadiant'],
            notesVi: 'Chỉ xuất hiện từ vòng 5-1 trở đi; sức mạnh tương đương 1 Lõi Kim Cương trong 1 giao tranh.',
          },
        ],
      },
      {
        id: 'stage-4-6-anomaly',
        tierLabelVi: 'Tiến Hóa Dị Thường Vòng 4-6 (1 Vàng / Lần Đổi)',
        requirementVi: 'Vòng 4-6 cố định',
        accentTone: 'rose',
        totalValueVi: '~18–25 Vàng chỉ số',
        outcomes: [
          {
            probability: 34,
            rewardVi: 'Nhóm Chống Chịu (Cội Nguồn Đá Tảng, Hóa Khổng Lồ +1000 Máu, Pháo Đài Bất Diệt)',
            goldValueVi: 'Tank 4g / 3g 3★',
            itemRefs: ['TFT_Item_WarmogsArmor', 'TFT_Item_GargoyleStoneplate'],
            notesVi: 'Lựa chọn ổn định nhất cho Hecarim 3★, Malphite 2★ hoặc Elise 3★ nếu carry đã đủ sát thương.',
          },
          {
            probability: 33,
            rewardVi: 'Nhóm Sát Thương Vật Lý (Ngàn Nhát Cắt, Cơn Mưa Đạn +35% SMCK, Đại Bác Tầm Xa)',
            goldValueVi: 'Carry SMCK',
            itemRefs: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper'],
            notesVi: 'Tối ưu cho Ezreal, Sett, Draven hoặc Xayah 3★.',
          },
          {
            probability: 33,
            rewardVi: 'Nhóm Phép Thuật & Năng Lượng (Không Lãng Phí Năng Lượng, Quả Cầu Lửa, Xuyên Thấu Phép)',
            goldValueVi: 'Carry SMPT',
            itemRefs: ['TFT_Item_BlueBuff', 'TFT_Item_JeweledGauntlet'],
            notesVi: 'Biến Ahri, Morgana và Lux thành cỗ máy xả chiêu liên thanh không thời gian nghỉ.',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// 4. COMMON ORB & AUGMENT LOOT TABLES (HỘP BÁU VẬT & KÌ VỌNG BẤT NGỜ)
// ============================================================================

export const COMMON_LOOT_TABLES: SetMechanicTable[] = [
  {
    id: 'common-treasure-orbs',
    setId: 'COMMON',
    category: 'orb_loot',
    titleVi: 'Hộp Báu Vật Hoàng Kim & Kim Cương (PVE Orb Drops)',
    subtitleVi: 'Tỉ lệ rơi vật phẩm chuẩn từ Hộp Vàng và Hộp Kim Cương tại vòng Quái (2-7, 3-7, 4-7)',
    badgeVi: 'BẢNG RƠI ĐỒ PVE',
    summaryVi:
      'Tổng giá trị báu vật PVE được cân bằng giữa mọi người chơi trong cùng sảnh, nhưng cấu trúc phần thưởng trong Hộp Hoàng Kim và Kim Cương quyết định hướng xoay bài ngay lập tức.',
    tiers: [
      {
        id: 'gold-orb-drops',
        tierLabelVi: 'Hộp Báu Vật Hoàng Kim (Gold Orb)',
        requirementVi: 'Vòng 2-7 / 3-7 / 4-7',
        accentTone: 'amber',
        totalValueVi: '~12–16 Vàng quy đổi',
        outcomes: [
          {
            probability: 25,
            rewardVi: '1x Xẻng Vàng hoặc Chảo Vàng + 1x Mảnh Đồ Cơ Bản + 2 Vàng',
            goldValueVi: '~15 Vàng',
            itemRefs: ['Spatula', 'FryingPan'],
            notesVi: 'Mở đường đánh mốc Tộc/Hệ dọc (8 Thần Rừng, 7 Hoa Linh, 6 Tiên Hắc Ám).',
          },
          {
            probability: 25,
            rewardVi: '1x Gói Trang Bị Tạo Tác (Ornn Anvil) hoặc Gói Đồ Hỗ Trợ',
            goldValueVi: '~16 Vàng',
            itemRefs: ['TFT4_Item_OrnnMuramana', 'TFT_Item_SupportLocket'],
            notesVi: 'Chốt hướng xây dựng đội hình xoay quanh tướng hợp Tạo Tác.',
          },
          {
            probability: 20,
            rewardVi: '2x Tướng 4 Vàng ngẫu nhiên + 4 Vàng (hoặc 3x Tướng 3 Vàng ở 2-7)',
            goldValueVi: '12 Vàng',
            notesVi: 'Có thể bán lấy mốc lợi tức 30/40/50 vàng ngay lập tức nếu lệch khung bài.',
          },
          {
            probability: 15,
            rewardVi: '1x Máy Sao Chép Tướng Cỡ Lớn + 5 Vàng + Nam Châm Tháo Đồ',
            goldValueVi: '~14 Vàng',
            notesVi: 'Giữ lại cho chủ lực 4 vàng 2★ ở vòng 4-2 hoặc tướng 5 vàng ở cấp 8.',
          },
          {
            probability: 15,
            rewardVi: '12 – 15 Vàng Tiền Mặt Trực Tiếp',
            goldValueVi: '12–15 Vàng',
            notesVi: 'Đột biến kinh tế mạnh nhất để đẩy thẳng Fast 8 ở 4-1.',
          },
        ],
      },
      {
        id: 'prismatic-orb-drops',
        tierLabelVi: 'Hộp Báu Vật Kim Cương (Prismatic Orb)',
        requirementVi: 'Sảnh Kỳ Ngộ / Vòng Quái Đặc Biệt',
        accentTone: 'sky',
        totalValueVi: '~28–36 Vàng quy đổi',
        outcomes: [
          {
            probability: 25,
            rewardVi: '1x Búa Rèn Tuyệt Tác (Nâng 1 đồ lên Ánh Sáng) + 1x Mảnh Đồ + 6 Vàng',
            goldValueVi: '~32 Vàng',
            itemRefs: ['TFT5_Item_InfinityEdgeRadiant', 'TFT5_Item_WarmogsArmorRadiant'],
            notesVi: 'Dùng lên trang bị sát thương chính của Carry 4–5 vàng để tối ưu ngưỡng kết liễu.',
          },
          {
            probability: 20,
            rewardVi: '1x Vương Miện Chiến Thuật (+1 vị trí đội hình) + 8 Vàng + Búa Rèn',
            goldValueVi: '~35 Vàng',
            itemRefs: ['TFT_Item_ForceOfNature'],
            notesVi: 'Cho phép kẹp thêm tướng 5 vàng huyền thoại mà không cần tốn 80 vàng lên cấp 10.',
          },
          {
            probability: 20,
            rewardVi: '1x Gói Trang Bị Ánh Sáng Tự Chọn (Chọn 1 trong 5 món) + 5 Vàng',
            goldValueVi: '~30 Vàng',
            itemRefs: ['TFT5_Item_RabadonsDeathcapRadiant', 'TFT5_Item_SpearOfShojinRadiant'],
            notesVi: 'Luôn ưu tiên món đồ dùng được cho nhiều khung bài nếu đang ở giai đoạn 3.',
          },
          {
            probability: 20,
            rewardVi: '1x Máy Sao Chép Tướng + 2x Tướng 5 Vàng + 10 Vàng',
            goldValueVi: '~30 Vàng',
            notesVi: 'Tạo đà lên thẳng 5 vàng 2★ ngay ở cấp 8 (Lux, Taric, Draven, Ashe).',
          },
          {
            probability: 15,
            rewardVi: '28 Vàng Tiền Mặt + 2x Nam Châm Hoàng Kim',
            goldValueVi: '28 Vàng',
            notesVi: 'Nhảy vọt thẳng lên Cấp 9 sớm 1 giai đoạn so với toàn bộ sảnh đấu.',
          },
        ],
      },
    ],
  },
  {
    id: 'common-augment-ki-vong-bat-ngo',
    setId: 'COMMON',
    category: 'augment_loot',
    titleVi: 'Bảng Lõi Công Nghệ: Kì Vọng Bất Ngờ & Gọi Gì Có Nấy',
    subtitleVi: 'Phân tích xác suất phần thưởng ngẫu nhiên của các Lõi Nâng Cấp mở hộp may rủi phổ biến',
    badgeVi: 'LÕI NGẪU NHIÊN',
    summaryVi:
      'Nắm rõ xác suất các gói phần thưởng của Kì Vọng Bất Ngờ (Unexpectedness) và Gọi Gì Có Nấy (Call to Chaos) giúp bạn chuẩn bị sẵn chỗ trống hàng chờ và phương án xoay bài linh hoạt.',
    tiers: [
      {
        id: 'augment-ki-vong-bat-ngo',
        tierLabelVi: 'Kì Vọng Bất Ngờ (Unexpectedness — Đổ Xúc Xắc 3 Giai Đoạn)',
        requirementVi: 'Tung xúc xắc tại Vòng 2, Vòng 3 và Vòng 4',
        accentTone: 'emerald',
        totalValueVi: 'Trung bình ~24–32 Vàng',
        outcomes: [
          {
            probability: 33.3,
            rewardVi: 'Mặt 1–2 Nút (An Toàn): 6–8 Vàng + 2 Tướng 2–3 Vàng + 1 Búa Rèn Ma Thuật',
            goldValueVi: '~10–12 Vàng/vòng',
            notesVi: 'Giúp làm tròn mốc lợi tức 10 vàng ở đầu trận mà không làm rối khung bài.',
          },
          {
            probability: 33.3,
            rewardVi: 'Mặt 3–4 Nút (Cân Bằng): 1x Gói Trang Bị Thành Phần + 1x Trang Bị Hoàn Chỉnh Ngẫu Nhiên',
            goldValueVi: '~16–18 Vàng/vòng',
            itemRefs: ['TFT_Item_UnstableConcoction', 'TFT_Item_TitansResolve'],
            notesVi: 'Cung cấp nhịp độ ghép đồ áp đảo ở vòng 3-2 để giữ máu.',
          },
          {
            probability: 33.4,
            rewardVi: 'Mặt 5–6 Nút (Nổ Hũ): 1x Tạo Tác Ornn / Xẻng Vàng + Máy Sao Chép Tướng + 10 Vàng',
            goldValueVi: '~24+ Vàng/vòng',
            itemRefs: ['Spatula', 'TFT4_Item_OrnnZhonyasParadox'],
            notesVi: 'Khi nổ mặt 6 ở Vòng 4, ưu tiên đẩy cấp 9 đánh khung Exodia.',
          },
        ],
      },
      {
        id: 'augment-goi-gi-co-nay',
        tierLabelVi: 'Gọi Gì Có Nấy (Call to Chaos — Lõi Kim Cương 4-2)',
        requirementVi: '8 kết quả đồng xác suất (12.5% mỗi gói)',
        accentTone: 'purple',
        totalValueVi: '~58–70 Vàng giá trị',
        outcomes: [
          {
            probability: 12.5,
            rewardVi: '66 Vàng Tiền Mặt (hoặc 70 Lượt Đổi Lại Cửa Hàng Miễn Phí)',
            goldValueVi: '66–140 Vàng',
            notesVi: 'Lên thẳng Cấp 9 ngay tại 4-2 và hoàn thiện đội hình 5 vàng 2 sao.',
          },
          {
            probability: 12.5,
            rewardVi: '5x Ấn Tộc/Hệ Ngẫu Nhiên + 1x Búa Rèn',
            goldValueVi: 'Kích mốc tối thượng',
            itemRefs: ['TFT18_Item_ElderwoodEmblemItem', 'TFT18_Item_SpiritEmblemItem'],
            notesVi: 'Xoay ngay sang Tộc có 2 Ấn trùng nhau hoặc ghép với Golem/Hình Nhân.',
          },
          {
            probability: 12.5,
            rewardVi: '1x Tướng 3 Vàng 3 Sao Ngẫu Nhiên + 10 Vàng + Nam Châm Tháo Đồ',
            goldValueVi: '27 Vàng tướng + nhịp độ',
            notesVi: 'Nếu ra Hecarim 3★, Cassiopeia 3★ hoặc Azir 3★, chuyển đồ sang gánh đội ngay.',
          },
          {
            probability: 12.5,
            rewardVi: '3x Găng Đạo Tặc Hoàn Chỉnh (hoặc 3x Tạo Tác Đồng Bộ)',
            goldValueVi: '6 mảnh Găng / 3 Tạo Tác',
            itemRefs: ['TFT_Item_ThiefsGloves', 'TFT9_Item_OrnnHullbreaker'],
            notesVi: 'Trang bị cho dàn đấu sĩ / tướng 4–5 vàng phụ để áp đảo tổng giá trị đồ trên bàn.',
          },
          {
            probability: 25.0,
            rewardVi: '1x Trang Bị Ánh Sáng + 1x Tạo Tác Ornn + 1x Hoàn Chỉnh + Nam Châm (hoặc 3x Đồ Xạ Thủ)',
            goldValueVi: '~55 Vàng trang bị',
            itemRefs: ['TFT5_Item_BlueBuffRadiant', 'TFT4_Item_OrnnInfinityForce'],
            notesVi: 'Tối ưu cực đại cho bài 2 Carry (ví dụ Sett + Ahri hoặc Ezreal + Hecarim).',
          },
          {
            probability: 25.0,
            rewardVi: '40 XP Kinh Nghiệm Ngay Lập Tức + 22 Vàng (hoặc Lá Chắn Chiến Thuật + Tướng 5g)',
            goldValueVi: '~62 Vàng kinh tế',
            itemRefs: ['TFT_Item_TacticiansShield'],
            notesVi: 'Đẩy thẳng vượt mốc cấp 8 lên cấp 9 với lượng máu bảo toàn nguyên vẹn.',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// 5. SET 19 READY-TO-EXTEND TEMPLATE (NHIỆM VỤ MỞ KHÓA & BẢNG BÁU VẬT MÙA 19)
// ============================================================================

/**
 * Set 19 schema slot: When `NEXT_PUBLIC_ACTIVE_SET_ID=TFT19`, add new Set 19
 * Unlockable Quest & Secret Reward tables directly into this array.
 */
export const TFT19_MECHANIC_TABLES: SetMechanicTable[] = [
  {
    id: 'tft19-unlockable-quests',
    setId: 'TFT19',
    category: 'unlockable_quest',
    titleVi: 'Nhiệm Vụ Mở Khóa Tướng Huyền Bí (Mùa 19)',
    subtitleVi: 'Điều kiện kích hoạt nhiệm vụ ẩn và tỉ lệ phần thưởng Hòm Mở Khóa',
    badgeVi: 'CƠ CHẾ MÙA 19',
    summaryVi:
      'Hoàn thành chuỗi điều kiện Tộc/Hệ trên sân đấu để mở khóa tướng Độc Quyền vào cửa hàng và nhận Hòm Chiến Lợi Phẩm tương ứng.',
    tiers: [
      {
        id: 'tft19-quest-exclusive',
        tierLabelVi: 'Nhiệm Vụ Mở Khóa Bậc Huyền Thoại',
        requirementVi: 'Kích hoạt mốc Tộc tối đa & đạt Cấp 8',
        accentTone: 'amber',
        totalValueVi: 'Mở khóa Tướng Độc Quyền',
        outcomes: [
          {
            probability: 100,
            rewardVi: 'Xuất hiện trực tiếp 1 bản sao Tướng Mở Khóa trong Cửa Hàng kế tiếp + Hòm Trang Bị Chuẩn',
            goldValueVi: 'Đảm bảo 100%',
            notesVi: 'Cấu trúc bảng sẵn sàng mở rộng cho toàn bộ cơ chế Mùa 19.',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// 6. REGISTRY RESOLVER BY ACTIVE SET ID
// ============================================================================

const SET_TABLES_BY_SET_ID: Record<string, SetMechanicTable[]> = {
  TFT18: TFT18_MECHANIC_TABLES,
  TFT19: TFT19_MECHANIC_TABLES,
};

/**
 * Returns all mechanic & loot tables relevant to the active set:
 * Set-specific mechanic tables first, followed by universal Orb & Augment tables.
 */
export function getSetMechanicTables(activeSetId: string = 'TFT18'): SetMechanicTable[] {
  const normalized = activeSetId.toUpperCase().startsWith('TFT')
    ? `TFT${activeSetId.replace(/\D/g, '') || '18'}`
    : 'TFT18';

  const setSpecific = SET_TABLES_BY_SET_ID[normalized] ?? TFT18_MECHANIC_TABLES;
  return [...setSpecific, ...COMMON_LOOT_TABLES];
}
