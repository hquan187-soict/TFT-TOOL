import { ChampionMechanic, Set18CharmMechanic, Set19UnlockableMechanic, SupportedLanguage } from '@/types/tft';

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
