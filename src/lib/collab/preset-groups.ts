/**
 * TFT Tool — Set 19 PBE Collab 40 Preset Group Registry & Smart Narrowing
 *
 * Derives all 40 verified Set 19 PBE Collab presets directly from
 * `src/data/tft19-collab-groups.ts` and provides real-time >=1-unit Smart Narrowing.
 *
 * STRICT MODE: No `any` allowed.
 */

import { StaticEntity } from '@/types/tft';
import { COLLAB_GROUPS } from '@/data/tft19-collab-groups';
import {
  BilingualText,
  isEligibleCollabCandidate,
  normalizeCollabChampionKey,
} from './types';

export interface CollabPresetGroup {
  id: number;
  units: readonly string[];
  unlockables: readonly string[];
  size: 5 | 6;
  notes?: BilingualText;
}

export interface CollabPresetMatch {
  group: CollabPresetGroup;
  matchedCount: number;
  resolvedIds: string[];
  missingCount: number;
  isExactFullMatch: boolean;
}

export interface CollabNarrowingResult {
  matchingGroups: CollabPresetMatch[];
  validNextUnitIds: Set<string>;
  exactGroup: CollabPresetMatch | null;
}

const GROUP_NOTES_BY_ID: Partial<Record<number, BilingualText>> = {
  3: {
    vi: 'Pool S-Tier chuẩn PBE: Kennen + Sett giữ Stage 2 + Bard/TF lên 10 + Karthus/Evelynn',
    en: 'Benchmark PBE S-Tier pool: Kennen + Sett Stage 2 opener + Bard/TF Lv 10 econ',
  },
  14: {
    vi: 'Khung Ionic Spark / True Damage mượt đầu trận, trần Ezreal + Jinx',
    en: 'Smooth Ionic Spark / True Damage opener scaling into Ezreal + Jinx',
  },
  31: {
    vi: 'Taric + Varus + Vayne/Miss Fortune dễ xoay bài Fast 9/10',
    en: 'Taric + Varus + Vayne/Miss Fortune flex line into Fast 9/10',
  },
  38: {
    vi: 'Nộp thuế Stage 2 bằng Kayn + Renekton + Braum (tránh Renata/Evelynn bị khóa), lên 10 bằng Dr. Mundo',
    en: 'Stage 2 Sona Tax with Kayn + Renekton + Braum (avoid locked Renata/Evelynn), Dr. Mundo Lv 10 econ',
  },
};

/**
 * All 40 fixed Set 19 Collab preset groups derived from the single source of truth.
 */
export const COLLAB_PRESET_GROUPS: readonly CollabPresetGroup[] = COLLAB_GROUPS.map(
  (g) => ({
    id: g.id,
    units: g.units,
    unlockables: g.unlockables,
    size: g.units.length === 6 ? 6 : 5,
    notes: GROUP_NOTES_BY_ID[g.id],
  })
);

function buildChampionResolver(allChampions: StaticEntity[]): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();
  for (const champ of allChampions) {
    if (!champ || !champ.id) continue;
    if (!isEligibleCollabCandidate(champ)) continue;
    map.set(champ.id.toLowerCase(), champ);
    map.set(normalizeCollabChampionKey(champ.id), champ);
    if (champ.name) map.set(normalizeCollabChampionKey(champ.name), champ);
    const nameEn = champ.name_en || champ.mechanics?.name_en;
    if (nameEn) map.set(normalizeCollabChampionKey(nameEn), champ);
  }
  return map;
}

function evaluateGroupMatches(
  selectedInputs: ReadonlyArray<StaticEntity | string>,
  allChampions: StaticEntity[],
  minSelected: number
): CollabPresetMatch[] {
  if (selectedInputs.length < minSelected) return [];

  const resolver = buildChampionResolver(allChampions);
  const hasFullRoster = resolver.size > 0;

  const selectedKeys = new Set<string>();
  const selectedIdsLower = new Set<string>();
  for (const item of selectedInputs) {
    const rawId = typeof item === 'string' ? item : item?.id;
    if (!rawId) continue;
    const resolved = resolver.get(rawId.toLowerCase()) ?? resolver.get(normalizeCollabChampionKey(rawId));
    const canonical = resolved?.id ?? rawId;
    selectedIdsLower.add(canonical.toLowerCase());
    selectedKeys.add(normalizeCollabChampionKey(canonical));
  }

  if (selectedIdsLower.size < minSelected) return [];

  const matches: CollabPresetMatch[] = [];

  for (const group of COLLAB_PRESET_GROUPS) {
    const resolvedIds: string[] = [];
    const groupKeys = new Set<string>();
    const groupIdsLower = new Set<string>();

    for (const rawId of group.units) {
      const found = hasFullRoster
        ? resolver.get(rawId.toLowerCase()) ?? resolver.get(normalizeCollabChampionKey(rawId))
        : undefined;
      const canonicalId = found?.id ?? rawId;
      const lower = canonicalId.toLowerCase();
      if (groupIdsLower.has(lower)) continue;
      groupIdsLower.add(lower);
      groupKeys.add(normalizeCollabChampionKey(canonicalId));
      resolvedIds.push(canonicalId);
    }

    if (resolvedIds.length < group.size) continue;

    let allSelectedInGroup = true;
    for (const selId of selectedIdsLower) {
      const selKey = normalizeCollabChampionKey(selId);
      if (!groupIdsLower.has(selId) && !groupKeys.has(selKey)) {
        allSelectedInGroup = false;
        break;
      }
    }
    if (!allSelectedInGroup) continue;

    let matchedCount = 0;
    for (const selKey of selectedKeys) {
      if (groupKeys.has(selKey)) matchedCount += 1;
    }

    if (matchedCount < minSelected) continue;

    const missingCount = Math.max(0, resolvedIds.length - matchedCount);
    matches.push({
      group,
      matchedCount,
      resolvedIds,
      missingCount,
      isExactFullMatch: missingCount === 0,
    });
  }

  return matches.sort((a, b) => {
    if (a.isExactFullMatch !== b.isExactFullMatch) {
      return a.isExactFullMatch ? -1 : 1;
    }
    if (b.matchedCount !== a.matchedCount) {
      return b.matchedCount - a.matchedCount;
    }
    if (a.missingCount !== b.missingCount) {
      return a.missingCount - b.missingCount;
    }
    return a.group.id - b.group.id;
  });
}

/**
 * Matches PBE Set 19 preset groups whenever the user has selected `minSelected`
 * or more champions (default 1) that belong to the same group.
 */
export function matchPresetGroups(
  selectedChampions: StaticEntity[],
  allChampions: StaticEntity[],
  minSelected: number = 1
): CollabPresetMatch[] {
  return evaluateGroupMatches(selectedChampions, allChampions, minSelected);
}

/**
 * Real-time Smart Narrowing across all 40 Collab groups (supports 0, 1, or more selected units).
 * Returns matching groups, the lowercase ID set of valid next units, and `exactGroup` when narrowed to 1.
 */
export function narrowCollabPresetGroups(
  selectedIds: ReadonlyArray<StaticEntity | string>,
  allChampions: StaticEntity[] = []
): CollabNarrowingResult {
  const matchingGroups = evaluateGroupMatches(selectedIds, allChampions, 0);
  const validNextUnitIds = new Set<string>();
  for (const match of matchingGroups) {
    for (const id of match.resolvedIds) {
      validNextUnitIds.add(id.toLowerCase());
    }
  }
  return {
    matchingGroups,
    validNextUnitIds,
    exactGroup: matchingGroups.length === 1 ? matchingGroups[0] : null,
  };
}
