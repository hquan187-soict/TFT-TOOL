/**
 * TFT Tool — Trait Breakpoint Definitions & Dynamic Synergy Engine
 */

import { SET19_TRAITS } from './adapters/set19-ground-truth';

export type TraitStyle = 'bronze' | 'silver' | 'gold' | 'prismatic';

export interface TraitBreakpoint {
  tiers: number[]; // e.g. [2, 4, 6, 8]
}

export const SET19_TRAIT_BREAKPOINTS: Record<string, number[]> = (() => {
  const map: Record<string, number[]> = {};
  for (const tr of SET19_TRAITS) {
    if (tr.name) map[tr.name] = tr.breakpoints;
    if (tr.nameEn) map[tr.nameEn] = tr.breakpoints;
    if (tr.id) map[tr.id] = tr.breakpoints;
    map[tr.name.toLowerCase()] = tr.breakpoints;
    map[tr.nameEn.toLowerCase()] = tr.breakpoints;
  }
  return map;
})();

export const TFT18_TRAIT_BREAKPOINTS: Record<string, number[]> = {
  // Origins & Classes
  'Thần Rừng': [2, 4, 6, 8],
  'Quái Rừng': [2, 4, 6, 8],
  'Hoa Linh': [2, 4, 6, 8],
  'Thế Thần': [3, 5, 7, 10],
  'Gai Đen': [2, 4, 6],
  'Tiên Hắc Ám': [2, 4, 6],
  'Tiên Phong': [2, 4, 6],
  'Vệ Quân': [2, 4, 6],
  'Hỏa Ngục': [2, 4, 6],
  'Đấu Sĩ': [2, 4, 6],
  'Dũng Sĩ': [2, 4, 6],
  'Thuật Sư': [2, 4, 6, 8],
  'Tàn Phá': [2, 4, 6],
  'Đao Phủ': [2, 4, 5],
  'Thợ Săn': [2, 4, 5],
  'Thuật Sĩ': [2, 4, 5],
  'Tiên Linh': [2, 4, 5],
  'Thích Ứng': [2, 4, 5],
  'Liên Kích': [2, 4, 5],
  'Triệu Hồi': [2, 3, 4],
  'Nguyên Sinh': [2, 3, 4],
  'Mặt Trăng': [2, 4],
  'Mặt Trời': [2, 4],
  'Khắc Tinh': [2],
  'Thực Vật': [2],
  // Unique 1-unit traits
  'Cổ Thụ': [1],
  'Cự Thạch': [1],
  'Lục Bảo': [1],
  'Ăn Mòn': [1],
  'Vườn Gai': [1],
  'Thụ Thần': [1],
  'Săn Thưởng': [1],
  'Bá Chủ': [1],
  'Hòa Hợp': [1],
  'Tinh Nghịch': [2, 4, 6],
};

export interface CalculatedTraitSynergy {
  traitName: string;
  count: number;
  isActive: boolean;
  activeTierIndex: number; // 0-based index in tiers array, or -1 if inactive
  activeTierCount: number; // the reached threshold, e.g. 4 in [2, 4, 6]
  nextTierCount: number | null; // the next threshold, e.g. 6 in [2, 4, 6]
  maxTierCount: number;
  tiers: number[];
  style: TraitStyle | null;
  iconUrl?: string;
}

/**
 * Calculates trait synergies given a list of placed champions on the board.
 * Strictly respects TFT rule: duplicate copies of the same champion do not double-count traits.
 */
export function calculateBoardTraits(
  champions: Array<{ champion_id: string; name: string; traits?: string[] }>,
  traitIconMap?: Map<string, string>,
  activeSetId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'
): {
  activeTraits: CalculatedTraitSynergy[];
  inactiveTraits: CalculatedTraitSynergy[];
} {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  // 1. Deduplicate by unique champion identifier
  const uniqueChampions = new Map<string, { champion_id: string; name: string; traits: string[] }>();
  for (const c of champions) {
    if (!c.champion_id) continue;
    const key = (c.name || c.champion_id).trim().toLowerCase();
    if (!uniqueChampions.has(key)) {
      uniqueChampions.set(key, {
        champion_id: c.champion_id,
        name: c.name,
        traits: c.traits || [],
      });
    }
  }

  // 2. Aggregate counts per trait
  const traitCounts = new Map<string, number>();
  for (const c of uniqueChampions.values()) {
    for (const trait of c.traits) {
      const cleanTrait = trait.trim();
      if (!cleanTrait) continue;
      traitCounts.set(cleanTrait, (traitCounts.get(cleanTrait) || 0) + 1);
    }
  }

  // 3. Evaluate each trait's breakpoint & style
  const synergies: CalculatedTraitSynergy[] = [];

  for (const [traitName, count] of traitCounts.entries()) {
    const tiers = isSet19
      ? SET19_TRAIT_BREAKPOINTS[traitName] ||
        SET19_TRAIT_BREAKPOINTS[traitName.toLowerCase()] ||
        TFT18_TRAIT_BREAKPOINTS[traitName] ||
        [2, 4, 6]
      : TFT18_TRAIT_BREAKPOINTS[traitName] || [2, 4, 6];
    const maxTierCount = tiers[tiers.length - 1];

    let activeTierIndex = -1;
    for (let i = tiers.length - 1; i >= 0; i--) {
      if (count >= tiers[i]) {
        activeTierIndex = i;
        break;
      }
    }

    const isActive = activeTierIndex >= 0;
    const activeTierCount = isActive ? tiers[activeTierIndex] : 0;
    const nextTierCount =
      activeTierIndex < tiers.length - 1 ? tiers[activeTierIndex + 1] : null;

    let style: TraitStyle | null = null;
    if (isActive) {
      if (tiers.length === 1) {
        style = 'gold'; // Unique 1-unit traits
      } else {
        const isMaxTier = activeTierIndex === tiers.length - 1;
        if (isMaxTier && tiers.length >= 3) {
          style = 'prismatic';
        } else if (activeTierIndex === 2 || (isMaxTier && tiers.length === 2)) {
          style = 'gold';
        } else if (activeTierIndex === 1) {
          style = 'silver';
        } else {
          style = 'bronze';
        }
      }
    }

    synergies.push({
      traitName,
      count,
      isActive,
      activeTierIndex,
      activeTierCount,
      nextTierCount,
      maxTierCount,
      tiers,
      style,
      iconUrl: traitIconMap?.get(traitName.toLowerCase()),
    });
  }

  // 4. Sort active traits: Prismatic > Gold > Silver > Bronze, then count descending
  const stylePriority: Record<TraitStyle, number> = {
    prismatic: 4,
    gold: 3,
    silver: 2,
    bronze: 1,
  };

  const activeTraits = synergies
    .filter((s) => s.isActive)
    .sort((a, b) => {
      const pA = a.style ? stylePriority[a.style] : 0;
      const pB = b.style ? stylePriority[b.style] : 0;
      if (pA !== pB) return pB - pA;
      return b.count - a.count;
    });

  const inactiveTraits = synergies
    .filter((s) => !s.isActive)
    .sort((a, b) => b.count - a.count);

  return { activeTraits, inactiveTraits };
}
