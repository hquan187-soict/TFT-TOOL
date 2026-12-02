import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { PRODUCER_BANDS } from '@/lib/collab/types';
import {
  ChampionCost,
  ChampionMechanic,
  Set18CharmMechanic,
  Set19UnlockableMechanic,
  StaticEntity,
  SupportedLanguage,
} from '@/types/tft';
import {
  SET19_AUGMENTS,
  SET19_CHAMPIONS,
  SET19_TRAITS,
  type Set19ChampionDef,
} from './set19-ground-truth';

export function reconcileSet19ChampionMechanics(
  champion: Set19ChampionDef,
  mechanics?: ChampionMechanic | null
): ChampionMechanic {
  const {
    type: _type,
    isLocked: _isLocked,
    unlockCategory: _unlockCategory,
    unlockCondition: _unlockCondition,
    unlockConditionVi: _unlockConditionVi,
    unlockCondition_en: _unlockConditionEn,
    unlockCondition_vi: _unlockConditionViCanonical,
    isQuestReward: _isQuestReward,
    secretTier: _secretTier,
    questStepCount: _questStepCount,
    slotsRequired,
    ...metadata
  } = (mechanics ?? {}) as Partial<Set19UnlockableMechanic>;
  const base = {
    ...metadata,
    name_en: metadata.name_en || champion.nameEn,
    traits_en: metadata.traits_en?.length ? metadata.traits_en : champion.traitsEn,
  };
  if (!champion.isLocked) return { ...base, type: 'standard' };
  return {
    ...base,
    type: 'unlockable',
    isLocked: true,
    isQuestReward: true,
    unlockCategory: champion.unlockCategory,
    unlockCondition_vi: champion.unlockCondition_vi,
    unlockCondition_en: champion.unlockCondition_en,
    slotsRequired: champion.slotsRequired ?? slotsRequired,
  };
}

export interface MechanicBadgeDisplay {
  label: string;
  tooltip: string;
  badgeClass: string;
  isSpecial: boolean;
  type: 'standard' | 'charm' | 'unlockable' | 'unknown';
  category?: 'flexible' | 'capstone' | 'chase';
}

export interface UnlockCategoryDisplay {
  category: 'flexible' | 'capstone' | 'chase';
  label: string;
  badgeClass: string;
}

/**
 * Parses dynamic set mechanics JSONB from static_entities or CompUnit
 * into standardized UI badges and tooltips without breaking component abstractions.
 */
export function parseMechanicBadge(
  mechanics?: ChampionMechanic | Record<string, unknown> | null,
  lang: SupportedLanguage = 'vi'
): MechanicBadgeDisplay | null {
  if (!mechanics || typeof mechanics !== 'object') {
    return null;
  }

  const type = (mechanics as { type?: string }).type;
  const isLocked = Boolean((mechanics as { isLocked?: boolean }).isLocked);

  // Set 19: Unlockable Champions (Nhiệm Vụ Mở Khóa)
  if (type === 'unlockable' || isLocked) {
    const unlockable = mechanics as Set19UnlockableMechanic;
    const isEn = lang === 'en';
    const conditionVi =
      unlockable.unlockCondition_vi ||
      unlockable.unlockConditionVi ||
      unlockable.unlockCondition ||
      'Yêu cầu hoàn thành nhiệm vụ đặc biệt để mở khóa';
    const conditionEn =
      unlockable.unlockCondition_en ||
      unlockable.unlockCondition ||
      'Requires special quest condition to unlock in shop';

    const category = unlockable.unlockCategory || 'flexible';
    const label = isEn ? 'LOCKED' : 'MỞ KHÓA';

    return {
      label,
      tooltip: isEn ? conditionEn : conditionVi,
      badgeClass:
        category === 'chase'
          ? 'bg-teal-500/15 border-teal-500/40 text-teal-800 dark:text-teal-300'
          : category === 'capstone'
          ? 'bg-purple-500/15 border-purple-500/40 text-purple-800 dark:text-purple-300'
          : 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300',
      isSpecial: true,
      type: 'unlockable',
      category,
    };
  }

  // Set 18: Charms & Anomalies (Bùa & Dị Thường)
  if (type === 'charm') {
    const charm = mechanics as Set18CharmMechanic;
    const isAnomaly = Boolean(charm.anomalyEligible);

    return {
      label: isAnomaly ? 'DỊ THƯỜNG' : 'BÙA',
      tooltip: isAnomaly
        ? 'Tướng có khả năng đón nhận nâng cấp Dị Thường'
        : `Cấp Bùa Chú: ${charm.charmTier ?? 1}`,
      badgeClass:
        'bg-purple-500/15 border-purple-500/40 text-purple-700 dark:text-purple-300',
      isSpecial: true,
      type: 'charm',
    };
  }

  // Future sets or custom mechanics
  if (type && type !== 'standard') {
    return {
      label: type.toUpperCase(),
      tooltip: 'Cơ chế kích hoạt đặc biệt của mùa giải',
      badgeClass:
        'bg-[var(--bg-slot)] border-[var(--border-strong)] text-[var(--text-secondary)]',
      isSpecial: false,
      type: 'unknown',
    };
  }

  return null;
}

/**
 * Returns true if the champion requires a special unlock condition (Set 19+)
 */
export function isUnlockableChampion(
  mechanics?: ChampionMechanic | Record<string, unknown> | null
): boolean {
  if (!mechanics || typeof mechanics !== 'object') return false;
  const m = mechanics as { type?: string; isLocked?: boolean };
  return m.type === 'unlockable' || Boolean(m.isLocked);
}

/**
 * Returns the unlock category ('flexible' | 'capstone' | 'chase')
 */
export function getUnlockCategory(
  mechanics?: ChampionMechanic | Record<string, unknown> | null
): 'flexible' | 'capstone' | 'chase' {
  if (!mechanics || typeof mechanics !== 'object') return 'flexible';
  const cat = (mechanics as Set19UnlockableMechanic).unlockCategory;
  if (cat === 'chase' || cat === 'capstone' || cat === 'flexible') return cat;
  return 'flexible';
}

/**
 * Returns localized category badge display
 */
export function getUnlockCategoryBadge(
  category: 'flexible' | 'capstone' | 'chase' = 'flexible',
  lang: SupportedLanguage = 'vi'
): UnlockCategoryDisplay {
  const isEn = lang === 'en';
  switch (category) {
    case 'chase':
      return {
        category: 'chase',
        label: isEn ? '7-Gold Chase' : 'Săn Đuổi 7 Vàng',
        badgeClass: 'bg-teal-500/15 border-teal-500/40 text-teal-800 dark:text-teal-300',
      };
    case 'capstone':
      return {
        category: 'capstone',
        label: isEn ? 'Capstone' : 'Mốc Đỉnh Cao',
        badgeClass: 'bg-purple-500/15 border-purple-500/40 text-purple-800 dark:text-purple-300',
      };
    case 'flexible':
    default:
      return {
        category: 'flexible',
        label: isEn ? 'Flexible' : 'Linh Hoạt',
        badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300',
      };
  }
}

/**
 * Extracts localized unlock condition string
 */
export function getUnlockCondition(
  mechanics?: ChampionMechanic | Record<string, unknown> | null,
  lang: SupportedLanguage = 'vi'
): string | null {
  if (!mechanics || typeof mechanics !== 'object') return null;
  const m = mechanics as Set19UnlockableMechanic;
  if (lang === 'en') {
    return m.unlockCondition_en || m.unlockCondition || m.unlockCondition_vi || m.unlockConditionVi || null;
  }
  return m.unlockCondition_vi || m.unlockConditionVi || m.unlockCondition || m.unlockCondition_en || null;
}

/**
 * Checks if the unit requires 2 board hex slots (e.g. Baron Nashor)
 */
export function isTwoSlotUnit(
  unitOrMechanics?: { slotsRequired?: number; slots_required?: number; champion_id?: string; name?: string } | ChampionMechanic | null
): boolean {
  if (!unitOrMechanics || typeof unitOrMechanics !== 'object') return false;
  const u = unitOrMechanics as { slotsRequired?: number; slots_required?: number; champion_id?: string; name?: string };
  if (u.slotsRequired === 2 || u.slots_required === 2) return true;
  const id = (u.champion_id || u.name || '').toLowerCase();
  return id.includes('baron');
}

/** Finds the Set 19 Producer from active-set metadata instead of UI champion names. */
export function isProducerUnit(championId: string, activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'): boolean {
  return activeSetId.toUpperCase().includes('19') && SET19_CHAMPIONS.some(
    (champion) => champion.id === championId && champion.traitsEn.includes('Producer')
  );
}

export const SET19_PRODUCER_TRAITS = SET19_TRAITS.filter((trait) =>
  PRODUCER_BANDS.some((band) => band === trait.nameEn));

export function resolveProducerTrait(value?: string) {
  const key = value?.trim().toLowerCase();
  return SET19_PRODUCER_TRAITS.find((trait) =>
    [trait.id, trait.name, trait.nameEn].some((name) => name.toLowerCase() === key));
}

// ============================================================================
// SET 19 TYPED MECHANIC GETTERS (UNLOCKS, PRISMATIC QUESTS, SPECIAL BANDS)
// ============================================================================

export interface ChampionUnlockConditionInfo {
  championId: string;
  name: string;
  nameEn: string;
  cost: ChampionCost;
  iconUrl: string;
  category: 'flexible' | 'capstone' | 'chase';
  conditionVi: string;
  conditionEn: string;
  traits: string[];
  traitsEn: string[];
  slotsRequired: number;
}

export interface Set19PrismaticQuestInfo {
  id: string;
  traitId: string;
  traitName: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  questRequirementVi: string;
  questRequirementEn: string;
  rewardSummaryVi: string;
  rewardSummaryEn: string;
  iconUrl: string;
}

export type SpecialBandId =
  | 'TFT19_KDA'
  | 'TFT19_TrueDamage'
  | 'TFT19_Heartsteel'
  | 'TFT19_IonicSpark'
  | 'TFT19_GuFeng'
  | 'TFT19_Illbeats'
  | 'TFT19_Hyperpop'
  | 'TFT19_BeachPop'
  | 'TFT19_Classical';

export interface SpecialBandMilestone {
  threshold: string;
  thresholdEn?: string;
  labelVi: string;
  labelEn: string;
  rewardVi: string;
  rewardEn: string;
}

export interface Set19BandMechanicInfo {
  traitId: SpecialBandId;
  nameVi: string;
  nameEn: string;
  mechanicTitleVi: string;
  mechanicTitleEn: string;
  summaryVi: string;
  summaryEn: string;
  breakpoints: number[];
  milestones: SpecialBandMilestone[];
}

function buildEntityLookupByIdOrName(entities?: StaticEntity[]): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();
  if (!Array.isArray(entities)) return map;
  for (const ent of entities) {
    if (!ent || !ent.id) continue;
    map.set(ent.id.toLowerCase(), ent);
    if (ent.name) map.set(ent.name.trim().toLowerCase(), ent);
    const nameEn = ent.name_en || ent.mechanics?.name_en;
    if (nameEn) map.set(nameEn.trim().toLowerCase(), ent);
  }
  return map;
}

/**
 * Returns the verified Set 19 champion unlocks with live display metadata.
 */
export function getSet19UnlockConditions(options?: {
  category?: 'flexible' | 'capstone' | 'chase';
  entities?: StaticEntity[];
  lang?: SupportedLanguage;
}): ChampionUnlockConditionInfo[] {
  const dbMap = buildEntityLookupByIdOrName(options?.entities);

  const list: ChampionUnlockConditionInfo[] = SET19_CHAMPIONS.filter((u) => u.isLocked).map((u) => {
    const dbEnt = dbMap.get(u.id.toLowerCase()) ?? dbMap.get(u.nameEn.toLowerCase());
    const mech = dbEnt?.mechanics as Set19UnlockableMechanic | undefined;
    const category = u.unlockCategory || 'flexible';
    const conditionVi =
      u.unlockCondition_vi ||
      'Hoàn thành nhiệm vụ đặc biệt để mở khóa.';
    const conditionEn =
      u.unlockCondition_en ||
      'Complete special quest condition to unlock.';

    return {
      championId: dbEnt?.id || u.id,
      name: dbEnt?.name || u.name,
      nameEn: dbEnt?.name_en || dbEnt?.mechanics?.name_en || u.nameEn,
      cost: (dbEnt?.cost as ChampionCost) || u.cost,
      iconUrl: getSet19UnitArt(u.id) ?? (dbEnt?.icon_url || u.icon),
      category,
      conditionVi,
      conditionEn,
      traits: dbEnt?.traits && dbEnt.traits.length > 0 ? dbEnt.traits : u.traits,
      traitsEn: dbEnt?.mechanics?.traits_en || u.traitsEn,
      slotsRequired: u.slotsRequired ?? mech?.slotsRequired ?? 1,
    };
  });

  if (options?.category) {
    return list.filter((item) => item.category === options.category);
  }
  return list;
}

/**
 * Looks up a single Set 19 locked champion's unlock condition by ID or VI/EN name.
 */
export function getChampionUnlockInfo(
  championIdOrName: string,
  options?: { entities?: StaticEntity[] }
): ChampionUnlockConditionInfo | null {
  if (!championIdOrName || typeof championIdOrName !== 'string') return null;
  const target = championIdOrName.trim().toLowerCase();
  if (!target) return null;

  const all = getSet19UnlockConditions({ entities: options?.entities });
  return (
    all.find(
      (c) =>
        c.championId.toLowerCase() === target ||
        c.name.toLowerCase() === target ||
        c.nameEn.toLowerCase() === target
    ) ?? null
  );
}

const PRISMATIC_QUEST_META: Record<
  string,
  {
    traitId: string;
    traitName: string;
    questRequirementVi: string;
    questRequirementEn: string;
    rewardSummaryVi: string;
    rewardSummaryEn: string;
  }
> = {
  TFT19_Augment_KDAPrismaticTour: {
    traitId: 'TFT19_KDA',
    traitName: 'K/DA',
    questRequirementVi: 'Tích lũy tổng 21★ sao của các tướng K/DA trên sân qua các vòng đấu.',
    questRequirementEn: 'Reach 21 total star levels across K/DA champions on board.',
    rewardSummaryVi: 'Mở khóa ca khúc GIRLS — toàn bộ tướng K/DA thăng hoa lên 4★!',
    rewardSummaryEn: 'Unlocks GIRLS track — all K/DA champions ascend to 4★!',
  },
  TFT19_Augment_PentakillPrismaticTour: {
    traitId: 'TFT19_Pentakill',
    traitName: 'Pentakill',
    questRequirementVi: 'Đạt mốc Pentakill và hoàn thành chuỗi hạ gục kẻ địch trong giao tranh.',
    questRequirementEn: 'Reach Pentakill breakpoints and complete combat takedown quest.',
    rewardSummaryVi: 'Kích hoạt Pentakill Kim Cương (9): Khuếch đại sát thương cực đại + Ma Quỷ Quần Đảo.',
    rewardSummaryEn: 'Activates Prismatic Pentakill (9): Massive damage amp & Shadow Isles Ghoul.',
  },
  TFT19_Augment_HeartsteelPrismaticTour: {
    traitId: 'TFT19_Heartsteel',
    traitName: 'Heartsteel',
    questRequirementVi: 'Nhân 3 lượng Trái Tim thu thập được và đạt mốc Heartsteel 10.',
    questRequirementEn: 'Triple Hearts earned and reach Heartsteel 10.',
    rewardSummaryVi: 'Nổ hũ Kim Cương liên hoàn với trang bị Ánh Sáng, Vương Miện và vàng khổng lồ.',
    rewardSummaryEn: 'Continuous Prismatic cashouts granting Radiant items, Tactician crowns & gold.',
  },
  TFT19_Augment_IonicSparkPrismaticTour: {
    traitId: 'TFT19_IonicSpark',
    traitName: 'Ionic Spark',
    questRequirementVi: 'Tăng tốc độ cổ vũ của Fan lên gấp 4 lần để đạt mốc Ionic Spark 10.',
    questRequirementEn: '4x Fan cheer velocity to complete Ionic Spark 10 Prismatic Quest.',
    rewardSummaryVi: 'Fan tặng quà Kim Cương liên tục và khuếch đại SMPT/SMCK toàn đội hình.',
    rewardSummaryEn: 'Continuous Prismatic fan gifts & massive team AP/AD amplification.',
  },
  TFT19_Augment_TrueDamagePrismaticTour: {
    traitId: 'TFT19_TrueDamage',
    traitName: 'True Damage',
    questRequirementVi: 'Hoàn thành nhiệm vụ tích điểm Bling qua Mặt A/B trên đĩa vinyl.',
    questRequirementEn: 'Complete Bling accumulation quest via Vinyl A/B-Side flips.',
    rewardSummaryVi: 'Kích hoạt True Damage Kim Cương: Mọi đòn đánh & kỹ năng gây 100% sát thương chuẩn.',
    rewardSummaryEn: 'Prismatic True Damage: All attacks and abilities deal 100% true damage.',
  },
};

/**
 * Returns all 5 Set 19 Prismatic Quest Augments (`K/DA`, `Pentakill`, `Heartsteel`,
 * `Ionic Spark`, `True Damage Prismatic Tour`), enriched with live `static_entities`.
 */
export function getSet19PrismaticQuests(options?: {
  entities?: StaticEntity[];
}): Set19PrismaticQuestInfo[] {
  const dbMap = buildEntityLookupByIdOrName(options?.entities);

  return SET19_AUGMENTS.filter((a) => a.isPrismaticQuest).map((aug) => {
    const dbEnt = dbMap.get(aug.id.toLowerCase()) ?? dbMap.get(aug.name.toLowerCase());
    const meta = PRISMATIC_QUEST_META[aug.id];
    const nameVi = dbEnt?.name || aug.name;
    const nameEn = dbEnt?.name_en || dbEnt?.mechanics?.name_en || aug.nameEn;
    const descriptionVi =
      dbEnt?.mechanics?.desc_vi || dbEnt?.stats?.descriptionVi || aug.descriptionVi;
    const descriptionEn =
      dbEnt?.mechanics?.desc_en || dbEnt?.stats?.descriptionEn || aug.descriptionEn;

    return {
      id: dbEnt?.id || aug.id,
      traitId: meta?.traitId || 'TFT19_Trait',
      traitName: meta?.traitName || aug.nameEn.replace(/\s*Prismatic Tour$/i, ''),
      nameVi,
      nameEn,
      descriptionVi,
      descriptionEn,
      questRequirementVi: meta?.questRequirementVi || descriptionVi,
      questRequirementEn: meta?.questRequirementEn || descriptionEn,
      rewardSummaryVi: meta?.rewardSummaryVi || descriptionVi,
      rewardSummaryEn: meta?.rewardSummaryEn || descriptionEn,
      iconUrl: dbEnt?.icon_url || aug.iconUrl,
    };
  });
}

const SET19_BAND_MECHANICS: Set19BandMechanicInfo[] = [
  {
    traitId: 'TFT19_KDA',
    nameVi: 'K/DA',
    nameEn: 'K/DA',
    mechanicTitleVi: '7 Ca Khúc Theo Tổng Cấp Sao (★)',
    mechanicTitleEn: '7 Hit Songs by Total Star Levels',
    summaryVi:
      'Đếm tổng số sao (★) của các tướng K/DA trên sân để mở khóa lần lượt 7 ca khúc tăng chỉ số và thăng hoa.',
    summaryEn:
      'Counts total star levels of fielded K/DA champions to unlock 7 escalating hit songs.',
    breakpoints: [3, 5, 7, 10, 13, 15, 21],
    milestones: [
      { threshold: '3★', labelVi: 'POP/STARS', labelEn: 'POP/STARS', rewardVi: 'Khởi động hào quang K/DA (+12% Máu & SMPT/SMCK).', rewardEn: 'Initial K/DA aura (+12% Health, AP & AD).' },
      { threshold: '5★', labelVi: 'DRUM GO DUM', labelEn: 'DRUM GO DUM', rewardVi: 'Tăng nhịp điệu tốc độ đánh & chỉ số hào quang.', rewardEn: 'Boosts Attack Speed & aura stats.' },
      { threshold: '7★', labelVi: 'VILLAIN', labelEn: 'VILLAIN', rewardVi: 'Gia tăng sát thương kỹ năng & khuếch đại.', rewardEn: 'Increases spell damage and amplification.' },
      { threshold: '10★', labelVi: "I'LL SHOW YOU", labelEn: "I'LL SHOW YOU", rewardVi: 'Bùng nổ chỉ số giao tranh toàn đội hình.', rewardEn: 'Major teamwide combat stat surge.' },
      { threshold: '13★', labelVi: 'WATCH ME', labelEn: 'WATCH ME', rewardVi: 'Tướng K/DA nhận thêm hồi năng lượng & sát thương.', rewardEn: 'Bonus mana regen & damage for K/DA units.' },
      { threshold: '15★', labelVi: 'FIRESTARTER', labelEn: 'FIRESTARTER', rewardVi: 'Tăng 80% chỉ số K/DA tối đa ở mốc thường.', rewardEn: 'Peak standard K/DA stat amplification (+80%).' },
      { threshold: '21★', labelVi: 'GIRLS (4★)', labelEn: 'GIRLS (4★)', rewardVi: 'Nhiệm vụ Kim Cương: Toàn bộ tướng K/DA thăng hoa lên 4★!', rewardEn: 'Prismatic Quest: All K/DA units ascend to 4★!' },
    ],
  },
  {
    traitId: 'TFT19_TrueDamage',
    nameVi: 'True Damage',
    nameEn: 'True Damage',
    mechanicTitleVi: 'Lật Đĩa Vinyl Mặt A / Mặt B Bling',
    mechanicTitleEn: 'Vinyl A-Side / B-Side Bling Flip',
    summaryVi:
      'Gây thêm sát thương chuẩn và tùy chọn lật đĩa Vinyl giữa Mặt A (thưởng vàng khi thắng) hoặc Mặt B (tích Bling nổ hũ chuỗi thua).',
    summaryEn:
      'Deals bonus true damage and flips vinyl between A-Side (Win Bling) and B-Side (Loss-streak cashout Bling).',
    breakpoints: [3, 5, 7],
    milestones: [
      { threshold: 'Mặt A', thresholdEn: 'A-Side', labelVi: 'Win Bling', labelEn: 'Win Bling', rewardVi: 'Thưởng vàng và trang bị tức thì khi giành chiến thắng giao tranh.', rewardEn: 'Grants bonus gold & loot immediately on combat wins.' },
      { threshold: 'Mặt B', thresholdEn: 'B-Side', labelVi: 'Loss Bling', labelEn: 'Loss Bling', rewardVi: 'Tích lũy điểm Bling qua chuỗi thua để nổ hũ quà cực lớn khi thắng lại.', rewardEn: 'Stacks Bling on losses for massive cashouts upon winning.' },
      { threshold: '3/5/7', labelVi: 'Sát Thương Chuẩn', labelEn: 'True Damage Bonus', rewardVi: 'Cộng thêm sát thương chuẩn và mở khóa Akali TD (khóa Akali K/DA).', rewardEn: 'Scaling bonus true damage & unlocks Akali TD.' },
    ],
  },
  {
    traitId: 'TFT19_Heartsteel',
    nameVi: 'Heartsteel',
    nameEn: 'Heartsteel',
    mechanicTitleVi: 'Chọn Bias & Tích Lũy Trái Tim',
    mechanicTitleEn: 'Bias Selection & Heart Cashouts',
    summaryVi:
      'Tích lũy Trái Tim sau mỗi vòng đấu; chọn thành viên Bias nhận chỉ số nhân đôi và mở hòm báu vật mỗi 4 giao tranh.',
    summaryEn:
      'Gains Hearts each round; designate Bias champions for bonus stats and cash out treasure chests.',
    breakpoints: [1, 3, 5, 7, 10],
    milestones: [
      { threshold: '3', labelVi: '1 Bias', labelEn: '1 Bias', rewardVi: 'Chọn 1 tướng Heartsteel làm Bias nhận thêm Máu & Tốc Đánh.', rewardEn: 'Select 1 Heartsteel Bias for bonus Health & Attack Speed.' },
      { threshold: '5', labelVi: '2 Biases', labelEn: '2 Biases', rewardVi: 'Chọn tối đa 2 Bias và nhân hệ số Trái Tim nhận được.', rewardEn: 'Select 2 Biases with boosted Heart multiplier.' },
      { threshold: '7 / 10', labelVi: 'Siêu Nổ Hũ', labelEn: 'Hyper-Cashout', rewardVi: 'Mốc 7 tăng mạnh Trái Tim; mốc 10 Kim Cương nổ hũ mỗi vòng.', rewardEn: '7 multiplies Hearts; 10 Prismatic triggers massive cashouts.' },
    ],
  },
  {
    traitId: 'TFT19_IonicSpark',
    nameVi: 'Ionic Spark',
    nameEn: 'Ionic Spark',
    mechanicTitleVi: 'Quà Tặng & Lượt Cổ Vũ Của Fan',
    mechanicTitleEn: 'Fan Gifts & Cheers Per Cast',
    summaryVi:
      'Fan reo hò mỗi khi tướng Ionic Spark tung chiêu, cộng dồn AP/AD và trao tặng quà bất ngờ; đạt 250 lượt cổ vũ mở khóa Gwen.',
    summaryEn:
      'Fans cheer every spell cast, stacking AP/AD and dropping fan gifts; 250 cheers unlocks Gwen.',
    breakpoints: [3, 5, 7, 10],
    milestones: [
      { threshold: '3 / 5', labelVi: 'Quà Fan Cơ Bản', labelEn: 'Fan Gifts', rewardVi: 'Fan cổ vũ mỗi lần tung chiêu tăng AP/AD và rơi vàng/tướng.', rewardEn: 'Cheers grant stacking AP/AD and periodic gold/champion gifts.' },
      { threshold: '250 Cheers', labelVi: 'Mở Khóa Gwen', labelEn: 'Unlock Gwen', rewardVi: 'Đạt tổng 250 lượt cổ vũ để mở khóa Gwen 5 Vàng.', rewardEn: 'Reach 250 total Fan cheers to unlock 5-cost Gwen.' },
      { threshold: '7 / 10', labelVi: 'Đại Tiệc Fan', labelEn: 'Super Fan Surge', rewardVi: 'Tăng mạnh tỉ lệ rơi trang bị hoàn chỉnh và tốc độ cổ vũ x4 ở mốc 10.', rewardEn: 'High-tier loot drops and 4x cheer speed at Prismatic 10.' },
    ],
  },
  {
    traitId: 'TFT19_GuFeng',
    nameVi: 'Cổ Phong (Gu Feng)',
    nameEn: 'Gu Feng',
    mechanicTitleVi: 'Tăng Chỉ Số Theo Cấp & Cuộn Chú Cấp 11',
    mechanicTitleEn: 'Level Scaling & Level 11 Ancient Scrolls',
    summaryVi:
      'Ban tặng SMCK/SMPT theo cấp độ Linh Thú hiện tại. Ở mốc 4, trao Cuộn Chú Cổ Phong mở khóa lộ trình đột phá Cấp 11!',
    summaryEn:
      'Grants AD & AP scaling with player level. At 4, awards Ancient Scrolls unlocking Level 11!',
    breakpoints: [2, 3, 4],
    milestones: [
      { threshold: '2 / 3', labelVi: 'Tăng Tiến Theo Cấp', labelEn: 'Level Scaling', rewardVi: 'Toàn đội nhận SMCK & SMPT tỉ lệ thuận với cấp độ người chơi.', rewardEn: 'Grants AD & AP per player level across the team.' },
      { threshold: '4', labelVi: 'Cuộn Chú Cấp 11', labelEn: 'Lv11 Ancient Scrolls', rewardVi: 'Nhận Cuộn Chú Cổ Phong mở giới hạn Cấp 11 cùng lượt XP miễn phí.', rewardEn: 'Grants Ancient Scrolls unlocking Level 11 cap and XP boosts.' },
    ],
  },
  {
    traitId: 'TFT19_Illbeats',
    nameVi: 'Illbeats',
    nameEn: 'Illbeats',
    mechanicTitleVi: 'Bàn Trộn Âm Thanh (Decibel Mixer)',
    mechanicTitleEn: 'Decibel Mixer Tentacles',
    summaryVi:
      'Kích hoạt Bàn Trộn Âm Thanh triệu hồi các xúc tu âm thanh đập xuống kẻ địch gây sát thương phép và hất tung.',
    summaryEn:
      'Activates the Decibel Mixer, slamming acoustic tentacles onto enemies for magic damage and knock-up.',
    breakpoints: [2, 3, 4],
    milestones: [
      { threshold: '2', labelVi: '2 Xúc Tu Bass', labelEn: '2 Acoustic Tentacles', rewardVi: 'Đập theo nhịp gây sát thương phép diện rộng.', rewardEn: 'Periodic AoE magic slams across enemy frontline.' },
      { threshold: '3 / 4', labelVi: 'Quá Tải Decibel', labelEn: 'Decibel Overdrive', rewardVi: 'Tăng số lượng xúc tu, giảm kháng phép và hất tung kẻ địch.', rewardEn: 'Additional tentacles with MR shred and brief knock-ups.' },
    ],
  },
  {
    traitId: 'TFT19_Hyperpop',
    nameVi: 'Hyperpop',
    nameEn: 'Hyperpop',
    mechanicTitleVi: 'Điểm Phấn Khích (Hype) & Hòm Tiếp Tế',
    mechanicTitleEn: 'Hype Milestones & Supply Caches',
    summaryVi:
      'Tướng Hyperpop tung chiêu và hạ gục để tích điểm Hype, tăng tốc đánh toàn đội và mở hòm tiếp tế; đạt 900 Hype mở khóa Teemo.',
    summaryEn:
      'Casting and takedowns earn Hype points for team Attack Speed and supply caches; 900 Hype unlocks Teemo.',
    breakpoints: [2, 3, 4, 5],
    milestones: [
      { threshold: '2 / 3', labelVi: 'Tăng Tốc Phấn Khích', labelEn: 'Hype Speed', rewardVi: 'Mỗi lần dùng chiêu tăng Tốc Đánh cho đồng minh xung quanh.', rewardEn: 'Casts grant Attack Speed bursts to allies and earn Hype.' },
      { threshold: '900 Hype', labelVi: 'Mở Khóa Teemo', labelEn: 'Unlock Teemo', rewardVi: 'Tích đủ 900 điểm Hype để mở khóa Teemo 5 Vàng.', rewardEn: 'Accumulate 900 Hype to unlock 5-cost Teemo.' },
      { threshold: '4 / 5', labelVi: 'Hòm Tiếp Tế Cao Cấp', labelEn: 'Bonus Caches', rewardVi: 'Mở khóa hòm vàng, máy nhân bản và trang bị tại các mốc Hype.', rewardEn: 'Unlocks gold, duplicators, and item caches at Hype milestones.' },
    ],
  },
  {
    traitId: 'TFT19_BeachPop',
    nameVi: 'Beach Pop',
    nameEn: 'Beach Pop',
    mechanicTitleVi: 'Ô Nhạc Cụ Bãi Biển (Instrument Hexes)',
    mechanicTitleEn: 'Instrument Hexes',
    summaryVi:
      'Tạo các Ô Nhạc Cụ trên sân ban Tốc Đánh, Năng Lượng và sóng hồi máu; đặt đủ mỗi bậc giá tướng lên ô để mở khóa Taliyah.',
    summaryEn:
      'Creates Instrument Hexes granting Attack Speed, Mana, and healing waves; fielding each cost tier on hexes unlocks Taliyah.',
    breakpoints: [3, 5, 7],
    milestones: [
      { threshold: '3 / 5', labelVi: 'Ô Nhạc Cụ', labelEn: 'Instrument Hexes', rewardVi: 'Tướng đứng trên ô nhận Tốc Đánh và phát sóng hồi máu đồng minh.', rewardEn: 'Hexed champions gain Attack Speed and trigger rhythmic healing.' },
      { threshold: 'Đa Bậc Giá', thresholdEn: 'All Tiers', labelVi: 'Mở Khóa Taliyah', labelEn: 'Unlock Taliyah', rewardVi: 'Đặt mỗi bậc giá tướng (1g–4g) lên Ô Nhạc Cụ để mở khóa Taliyah 5 Vàng.', rewardEn: 'Start combat with every cost tier on Instrument Hexes to unlock Taliyah.' },
      { threshold: '7', labelVi: 'Đại Nhạc Hội Bãi Biển', labelEn: 'Beach Festival', rewardVi: 'Nhân đôi hiệu ứng Ô Nhạc Cụ và hồi năng lượng liên tục.', rewardEn: 'Doubles Instrument Hex bonuses and continuous mana waves.' },
    ],
  },
  {
    traitId: 'TFT19_Classical',
    nameVi: 'Classical',
    nameEn: 'Classical',
    mechanicTitleVi: 'Thu Hút & Chiêu Mộ (Captivate)',
    mechanicTitleEn: 'Captivate & Temporary Recruitment',
    summaryVi:
      'Tấu bản giao hưởng làm kẻ địch bị Thu Hút giảm sát thương gây ra; ở mốc 6, chiêu mộ tạm thời kẻ địch bị Thu Hút đủ lâu (mở khóa Thresh).',
    summaryEn:
      'Captivated enemies deal reduced damage; at 6, recruits enemies captivated long enough (unlocks Thresh).',
    breakpoints: [2, 4, 6],
    milestones: [
      { threshold: '2 / 4', labelVi: 'Mê Hoặc', labelEn: 'Captivate', rewardVi: 'Kẻ địch bị Thu Hút chịu giảm sát thương và tăng Khuếch Đại Sát Thương cho phe ta.', rewardEn: 'Captivated enemies deal reduced damage while team gains Damage Amp.' },
      { threshold: 'Thu Hút Lâu', thresholdEn: 'Max Duration', labelVi: 'Mở Khóa Thresh', labelEn: 'Unlock Thresh', rewardVi: 'Duy trì hiệu ứng Thu Hút đủ thời gian cộng dồn để mở khóa Thresh 5 Vàng.', rewardEn: 'Accumulate Captivate duration to unlock 5-cost Thresh.' },
      { threshold: '6', labelVi: 'Chiêu Mộ Giao Hưởng', labelEn: 'Captive Recruit', rewardVi: 'Kẻ địch bị Thu Hút đủ lâu sẽ tạm thời chuyển sang chiến đấu cho phe bạn!', rewardEn: 'Enemies captivated long enough temporarily fight for your team!' },
    ],
  },
];

/**
 * Returns all 9 Set 19 Special Band Mechanics & Rewards (`K/DA`, `True Damage`, `Heartsteel`,
 * `Ionic Spark`, `Gu Feng`, `Illbeats`, `Hyperpop`, `Beach Pop`, `Classical`).
 */
export function getSet19BandMechanics(): Set19BandMechanicInfo[] {
  return SET19_BAND_MECHANICS;
}

/**
 * Resolves a single Set 19 Special Band Mechanic by trait ID (`TFT19_KDA`) or VI/EN trait name (`Cổ Phong`, `Gu Feng`).
 */
export function getSet19BandMechanic(traitIdOrName: string): Set19BandMechanicInfo | null {
  if (!traitIdOrName || typeof traitIdOrName !== 'string') return null;
  const target = traitIdOrName.trim().toLowerCase();
  if (!target) return null;

  const normalized = target.replace(/^tft\d+_/, '').replace(/[^a-z0-9]/g, '');
  const matchedTrait = SET19_TRAITS.find(
    (tr) =>
      tr.id.toLowerCase() === target ||
      tr.name.toLowerCase() === target ||
      tr.nameEn.toLowerCase() === target
  );

  return (
    SET19_BAND_MECHANICS.find(
      (b) =>
        b.traitId.toLowerCase() === target ||
        (matchedTrait && b.traitId === matchedTrait.id) ||
        b.nameVi.toLowerCase() === target ||
        b.nameEn.toLowerCase() === target ||
        b.traitId.toLowerCase().replace(/^tft19_/, '') === normalized ||
        b.nameEn.toLowerCase().replace(/[^a-z0-9]/g, '') === normalized
    ) ?? null
  );
}
