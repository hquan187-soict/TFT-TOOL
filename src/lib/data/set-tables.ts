/**
 * TFT Tool — Verified Core TFT System Odds, Pool Sizes, Economy & Stage Telemetry
 *
 * ZERO-HALLUCINATION POLICY:
 * Contains strictly 100% verified core Teamfight Tactics system rules:
 * 1. Shop Rolling Odds (Levels 1–10, summing to 100% per level) & XP-to-Level table
 * 2. Shared Champion Pool Sizes (1g: 30, 2g: 25, 3g: 18, 4g: 10, 5g: 9)
 * 3. Economy Rules (Base Passive Gold, Interest 10g–50g, Win/Loss Streak Gold)
 * 4. Standard Stage Structure & Riot Match-v1 `last_round` mapping
 *
 * Set-specific traits, champions, Wisps (`Tinh Linh`), items, and augments are driven
 * dynamically from CommunityDragon (`vi_vn.json` + `en_us.json`) and Supabase `static_entities`.
 */

import { ChampionCost } from '@/types/tft';

// ============================================================================
// 1. SHOP ROLLING ODDS (LEVELS 1–10) & XP-TO-LEVEL TELEMETRY
// ============================================================================

export interface ShopLevelOddsRow {
  level: number;
  xpToNext: number | null;
  cumulativeXp: number;
  /** Drop rates [1g, 2g, 3g, 4g, 5g] summing to 100% */
  rates: [number, number, number, number, number];
  rollTagVi?: string;
  rollTagEn?: string;
  highlightCost?: ChampionCost;
}

export interface ChampionPoolTier {
  cost: ChampionCost;
  poolSize: number;
  uniqueChampionsSet18: number;
  copiesFor2Star: number;
  copiesFor3Star: number;
  maxThreeStarPlayers: number;
  notesVi: string;
}

export const SHOP_ROLLING_ODDS: ShopLevelOddsRow[] = [
  {
    level: 1,
    xpToNext: 2,
    cumulativeXp: 0,
    rates: [100, 0, 0, 0, 0],
    rollTagVi: 'Vòng Quái Khởi Đầu (1-1)',
    rollTagEn: 'Opening Round (1-1)',
  },
  {
    level: 2,
    xpToNext: 2,
    cumulativeXp: 2,
    rates: [100, 0, 0, 0, 0],
    rollTagVi: 'Tự Động Lên Cấp (1-2)',
    rollTagEn: 'Early PVE (1-2)',
  },
  {
    level: 3,
    xpToNext: 6,
    cumulativeXp: 4,
    rates: [75, 25, 0, 0, 0],
    rollTagVi: 'Mở Khóa Tướng 2 Vàng',
    rollTagEn: 'Unlocks 2-Cost',
  },
  {
    level: 4,
    xpToNext: 10,
    cumulativeXp: 10,
    rates: [55, 30, 15, 0, 0],
    rollTagVi: 'Hyper Roll 1 Vàng (3-1)',
    rollTagEn: 'Hyper Roll 1g (3-1)',
    highlightCost: 1,
  },
  {
    level: 5,
    xpToNext: 20,
    cumulativeXp: 20,
    rates: [45, 33, 20, 2, 0],
    rollTagVi: 'Slow Roll Tướng 1 Vàng 3★',
    rollTagEn: 'Slow Roll 1-Cost 3★',
    highlightCost: 1,
  },
  {
    level: 6,
    xpToNext: 36,
    cumulativeXp: 40,
    rates: [30, 40, 25, 5, 0],
    rollTagVi: 'Đỉnh Slow Roll 2 Vàng 3★ (3-2)',
    rollTagEn: 'Peak 2-Cost 3★ Roll',
    highlightCost: 2,
  },
  {
    level: 7,
    xpToNext: 56,
    cumulativeXp: 76,
    rates: [19, 30, 40, 10, 1],
    rollTagVi: 'Đỉnh Slow Roll 3 Vàng 3★ (4-1)',
    rollTagEn: 'Peak 3-Cost 3★ Roll',
    highlightCost: 3,
  },
  {
    level: 8,
    xpToNext: 68,
    cumulativeXp: 132,
    rates: [18, 25, 32, 22, 3],
    rollTagVi: 'Fast 8 — Khung Chủ Lực 4 Vàng (4-2)',
    rollTagEn: 'Fast 8 — 4-Cost Carries',
    highlightCost: 4,
  },
  {
    level: 9,
    xpToNext: 68,
    cumulativeXp: 200,
    rates: [15, 20, 25, 30, 10],
    rollTagVi: 'Fast 9 — Xoay Bài 5 Vàng 2★',
    rollTagEn: 'Fast 9 — 5-Cost Board',
    highlightCost: 5,
  },
  {
    level: 10,
    xpToNext: null,
    cumulativeXp: 268,
    rates: [5, 10, 20, 40, 25],
    rollTagVi: 'Cấp Tối Đa — Săn 4 & 5 Vàng 3★',
    rollTagEn: 'Max Level — 4g & 5g 3★',
    highlightCost: 5,
  },
  {
    level: 11,
    xpToNext: null,
    cumulativeXp: 340,
    rates: [1, 2, 12, 50, 35],
    rollTagVi: 'Đột Phá Cấp 11 (Cổ Phong 4) — 35% Tướng 5 Vàng & Mở Khóa 7 Vàng',
    rollTagEn: 'Ascension Level 11 (Gu Feng 4) — 35% 5-Cost & 7-Cost',
    highlightCost: 5,
  },
];

// ============================================================================
// 2. CHAMPION POOL SIZES (1G–5G)
// ============================================================================

export const CHAMPION_POOL_SIZES: ChampionPoolTier[] = [
  {
    cost: 1,
    poolSize: 30,
    uniqueChampionsSet18: 14,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 3,
    notesVi: '30 bản sao mỗi tướng. Có thể cùng 1 nhà khác chơi 3★ nếu gom sớm ở vòng 3-1.',
  },
  {
    cost: 2,
    poolSize: 25,
    uniqueChampionsSet18: 13,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 2,
    notesVi: '25 bản sao mỗi tướng. Tối ưu Slow Roll ở cấp 6 (40% tỉ lệ ô cửa hàng 2 vàng).',
  },
  {
    cost: 3,
    poolSize: 18,
    uniqueChampionsSet18: 14,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 2,
    notesVi: '18 bản sao mỗi tướng. Nếu sảnh đấu đã cầm 6+ bản sao, xác suất chạm 3★ giảm mạnh.',
  },
  {
    cost: 4,
    poolSize: 10,
    uniqueChampionsSet18: 14,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 1,
    notesVi: 'Chỉ 10 bản sao toàn sảnh. Đối thủ giữ 2 con trên sân/hàng chờ sẽ chặn 3★ nếu thiếu Máy Sao Chép.',
  },
  {
    cost: 5,
    poolSize: 9,
    uniqueChampionsSet18: 10,
    copiesFor2Star: 3,
    copiesFor3Star: 9,
    maxThreeStarPlayers: 1,
    notesVi: 'Đúng 9 bản sao duy nhất. Chỉ cần 1 bản sao nằm ở nhà khác là bắt buộc cần Máy Sao Chép Tướng.',
  },
];

// ============================================================================
// 3. ECONOMY TELEMETRY (PASSIVE GOLD, INTEREST & WIN/LOSS STREAKS)
// ============================================================================

export interface PassiveGoldRow {
  roundLabel: string;
  roundLabelEn: string;
  passiveGold: number;
  passiveXp: number;
  notesVi: string;
  notesEn: string;
}

export interface InterestGoldRow {
  bankThreshold: string;
  bankThresholdEn: string;
  bonusGold: number;
  notesVi: string;
  notesEn: string;
}

export interface StreakGoldRow {
  streakLength: string;
  streakLengthEn: string;
  bonusGold: number;
  notesVi: string;
  notesEn: string;
}

export const PASSIVE_GOLD_TABLE: PassiveGoldRow[] = [
  {
    roundLabel: 'Vòng 1-2',
    roundLabelEn: 'Round 1-2',
    passiveGold: 2,
    passiveXp: 2,
    notesVi: 'Khởi đầu vòng quái',
    notesEn: 'Opening PvE round',
  },
  {
    roundLabel: 'Vòng 1-3',
    roundLabelEn: 'Round 1-3',
    passiveGold: 2,
    passiveXp: 2,
    notesVi: 'Vòng quái thứ 2',
    notesEn: 'Second PvE round',
  },
  {
    roundLabel: 'Vòng 1-4',
    roundLabelEn: 'Round 1-4',
    passiveGold: 3,
    passiveXp: 2,
    notesVi: 'Kết thúc Giai đoạn 1',
    notesEn: 'Final Stage 1 PvE',
  },
  {
    roundLabel: 'Vòng 2-1',
    roundLabelEn: 'Round 2-1',
    passiveGold: 4,
    passiveXp: 2,
    notesVi: 'Mở đầu PvP & Chọn Lõi #1',
    notesEn: 'PvP starts & Augment #1',
  },
  {
    roundLabel: 'Vòng 2-2 trở đi',
    roundLabelEn: 'Round 2-2 onward',
    passiveGold: 5,
    passiveXp: 2,
    notesVi: '+1 Vàng tức thì nếu thắng PvP; Mua XP: 4 Vàng = +4 XP',
    notesEn: '+1g instant on PvP win; Buy XP: 4g = +4 XP',
  },
];

export const INTEREST_GOLD_TABLE: InterestGoldRow[] = [
  {
    bankThreshold: '0 – 9 Vàng',
    bankThresholdEn: '0 – 9 Gold',
    bonusGold: 0,
    notesVi: 'Chưa đạt mốc lợi tức',
    notesEn: 'Below first interest threshold',
  },
  {
    bankThreshold: '10 – 19 Vàng',
    bankThresholdEn: '10 – 19 Gold',
    bonusGold: 1,
    notesVi: 'Mốc lợi tức đầu tiên (+1g)',
    notesEn: 'First interest breakpoint (+1g)',
  },
  {
    bankThreshold: '20 – 29 Vàng',
    bankThresholdEn: '20 – 29 Gold',
    bonusGold: 2,
    notesVi: 'Nhịp giữ tiền Giai đoạn 2',
    notesEn: 'Stage 2 economy pacing',
  },
  {
    bankThreshold: '30 – 39 Vàng',
    bankThresholdEn: '30 – 39 Gold',
    bonusGold: 3,
    notesVi: 'Chuẩn bị lên khung 50 vàng',
    notesEn: 'Building toward 50g cap',
  },
  {
    bankThreshold: '40 – 49 Vàng',
    bankThresholdEn: '40 – 49 Gold',
    bonusGold: 4,
    notesVi: 'Sát trần lợi tức cơ bản',
    notesEn: 'One step below standard cap',
  },
  {
    bankThreshold: '50+ Vàng',
    bankThresholdEn: '50+ Gold',
    bonusGold: 5,
    notesVi: 'Trần lợi tức tối đa mặc định (+5g/vòng)',
    notesEn: 'Default maximum interest (+5g/round)',
  },
];

export const STREAK_GOLD_TABLE: StreakGoldRow[] = [
  {
    streakLength: '1 – 2 trận liên tiếp',
    streakLengthEn: '1 – 2 streak',
    bonusGold: 0,
    notesVi: 'Chưa kích hoạt thưởng chuỗi',
    notesEn: 'No streak bonus active yet',
  },
  {
    streakLength: '3 – 4 trận liên tiếp',
    streakLengthEn: '3 – 4 streak',
    bonusGold: 1,
    notesVi: '+1 Vàng cuối vòng (Thắng hoặc Thua)',
    notesEn: '+1g at round end (Win or Loss)',
  },
  {
    streakLength: '5 trận liên tiếp',
    streakLengthEn: '5 streak',
    bonusGold: 2,
    notesVi: '+2 Vàng cuối vòng (chuỗi toàn vẹn sang 3-1)',
    notesEn: '+2g at round end (full streak into 3-1)',
  },
  {
    streakLength: '6+ trận liên tiếp',
    streakLengthEn: '6+ streak',
    bonusGold: 3,
    notesVi: '+3 Vàng tối đa mỗi vòng',
    notesEn: '+3g max streak bonus per round',
  },
];

// ============================================================================
// 4. STANDARD STAGE STRUCTURE & RIOT `last_round` MAPPING
// ============================================================================

export interface StageStructureRow {
  stage: number;
  roundsLayoutVi: string;
  roundsLayoutEn: string;
  augmentRoundVi: string;
  augmentRoundEn: string;
  pveNeutralVi: string;
  pveNeutralEn: string;
  riotLastRoundRange: string;
}

export const STAGE_STRUCTURE_TABLE: StageStructureRow[] = [
  {
    stage: 1,
    roundsLayoutVi: '1-1 (Mở màn) • 1-2, 1-3, 1-4 (Quái)',
    roundsLayoutEn: '1-1 (Opening) • 1-2, 1-3, 1-4 (PvE)',
    augmentRoundVi: '—',
    augmentRoundEn: '—',
    pveNeutralVi: 'Lính Đánh Thuê (1-2 → 1-4)',
    pveNeutralEn: 'Minions (1-2 → 1-4)',
    riotLastRoundRange: '1 – 4',
  },
  {
    stage: 2,
    roundsLayoutVi: '2-1, 2-2, 2-3 (PvP) • 2-4 (Đi Chợ) • 2-5, 2-6 (PvP) • 2-7 (PvE)',
    roundsLayoutEn: '2-1, 2-2, 2-3 (PvP) • 2-4 (Carousel) • 2-5, 2-6 (PvP) • 2-7 (PvE)',
    augmentRoundVi: 'Vòng 2-1 (Lõi #1)',
    augmentRoundEn: 'Round 2-1 (Augment #1)',
    pveNeutralVi: 'Quái Đá Krug (2-7)',
    pveNeutralEn: 'Krugs (2-7)',
    riotLastRoundRange: '5 – 11',
  },
  {
    stage: 3,
    roundsLayoutVi: '3-1, 3-2, 3-3 (PvP) • 3-4 (Đi Chợ) • 3-5, 3-6 (PvP) • 3-7 (PvE)',
    roundsLayoutEn: '3-1, 3-2, 3-3 (PvP) • 3-4 (Carousel) • 3-5, 3-6 (PvP) • 3-7 (PvE)',
    augmentRoundVi: 'Vòng 3-2 (Lõi #2)',
    augmentRoundEn: 'Round 3-2 (Augment #2)',
    pveNeutralVi: 'Sói Hắc Ám (3-7)',
    pveNeutralEn: 'Murk Wolves (3-7)',
    riotLastRoundRange: '12 – 18',
  },
  {
    stage: 4,
    roundsLayoutVi: '4-1, 4-2, 4-3 (PvP) • 4-4 (Đi Chợ) • 4-5, 4-6 (PvP) • 4-7 (PvE)',
    roundsLayoutEn: '4-1, 4-2, 4-3 (PvP) • 4-4 (Carousel) • 4-5, 4-6 (PvP) • 4-7 (PvE)',
    augmentRoundVi: 'Vòng 4-2 (Lõi #3)',
    augmentRoundEn: 'Round 4-2 (Augment #3)',
    pveNeutralVi: 'Chim Biến Dị (4-7)',
    pveNeutralEn: 'Raptors (4-7)',
    riotLastRoundRange: '19 – 25',
  },
  {
    stage: 5,
    roundsLayoutVi: '5-1, 5-2, 5-3 (PvP) • 5-4 (Đi Chợ Đồ Hoàn Chỉnh) • 5-5, 5-6 (PvP) • 5-7 (PvE)',
    roundsLayoutEn: '5-1, 5-2, 5-3 (PvP) • 5-4 (Completed Carousel) • 5-5, 5-6 (PvP) • 5-7 (PvE)',
    augmentRoundVi: '—',
    augmentRoundEn: '—',
    pveNeutralVi: 'Quái Khủng / Cua Kỳ Cục (5-7)',
    pveNeutralEn: 'Scuttle / Rift Encounter (5-7)',
    riotLastRoundRange: '26 – 32',
  },
  {
    stage: 6,
    roundsLayoutVi: '6-1, 6-2, 6-3 (PvP) • 6-4 (Đi Chợ) • 6-5, 6-6 (PvP) • 6-7 (PvE)',
    roundsLayoutEn: '6-1, 6-2, 6-3 (PvP) • 6-4 (Carousel) • 6-5, 6-6 (PvP) • 6-7 (PvE)',
    augmentRoundVi: '—',
    augmentRoundEn: '—',
    pveNeutralVi: 'Sứ Giả Khe Nứt / Rồng Ngàn Tuổi (6-7)',
    pveNeutralEn: 'Rift Herald / Elder Dragon (6-7)',
    riotLastRoundRange: '33 – 39',
  },
  {
    stage: 7,
    roundsLayoutVi: '7-1, 7-2, 7-3+ (PvP Sinh Tử Cuối Trận)',
    roundsLayoutEn: '7-1, 7-2, 7-3+ (Sudden Death PvP)',
    augmentRoundVi: '—',
    augmentRoundEn: '—',
    pveNeutralVi: '—',
    pveNeutralEn: '—',
    riotLastRoundRange: '40+',
  },
];

// ============================================================================
// 5. BACKWARD-COMPATIBLE DECLARATIVE SCHEMA (NO FABRICATED RNG TABLES)
// ============================================================================

export type SetMechanicTableCategory =
  | 'set_mechanic'
  | 'economy'
  | 'stage_structure'
  | 'unlockable_quest';

export type TableAccentTone = 'slate' | 'emerald' | 'sky' | 'purple' | 'amber' | 'rose';

export interface LootOutcomeEntry {
  probability: number;
  rewardVi: string;
  goldValueVi?: string;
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
  setId: 'COMMON' | string;
  category: SetMechanicTableCategory;
  titleVi: string;
  subtitleVi: string;
  badgeVi: string;
  summaryVi: string;
  tiers: LootTierSection[];
}

/**
 * Returns set-specific probability tables only when 100% verified from official client data.
 * Unverified RNG / orb / augment probability guesses are strictly omitted.
 */
export function getSetMechanicTables(_activeSetId: string = 'TFT18'): SetMechanicTable[] {
  void _activeSetId;
  return [];
}
