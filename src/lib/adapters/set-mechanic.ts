import { ChampionMechanic, Set18CharmMechanic, Set19UnlockableMechanic } from '@/types/tft';

export interface MechanicBadgeDisplay {
  label: string;
  tooltip: string;
  badgeClass: string;
  isSpecial: boolean;
  type: 'standard' | 'charm' | 'unlockable' | 'unknown';
}

/**
 * Parses dynamic set mechanics JSONB from static_entities or CompUnit
 * into standardized UI badges and tooltips without breaking component abstractions.
 */
export function parseMechanicBadge(
  mechanics?: ChampionMechanic | Record<string, unknown> | null
): MechanicBadgeDisplay | null {
  if (!mechanics || typeof mechanics !== 'object') {
    return null;
  }

  const type = (mechanics as { type?: string }).type;

  // Set 19: Unlockable Champions (Nhiệm Vụ Mở Khóa)
  if (type === 'unlockable') {
    const unlockable = mechanics as Set19UnlockableMechanic;
    const tooltipText =
      unlockable.unlockConditionVi ||
      unlockable.unlockCondition ||
      'Yêu cầu hoàn thành nhiệm vụ đặc biệt để mở khóa';

    return {
      label: 'MỞ KHÓA',
      tooltip: tooltipText,
      badgeClass:
        'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/60 text-amber-300',
      isSpecial: true,
      type: 'unlockable',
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
        'bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border-purple-500/60 text-purple-300',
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
        'bg-slate-800/80 border-slate-600 text-slate-300',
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
  return (mechanics as { type?: string }).type === 'unlockable';
}
