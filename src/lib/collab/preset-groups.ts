/**
 * TFT Tool — Set 19 PBE 19.1 Collab Preset Group Registry & 2-Unit Matcher
 *
 * Seeds verified PBE 19.1 Collab pools (Groups 1, 3, 12, 13, 14, 22, 24, 31, 37)
 * inside a clean 40-group registry architecture. Adding the remaining datamined
 * groups only requires appending `{ id, units, size, notes }` entries below.
 *
 * STRICT MODE: No `any` allowed.
 */

import { StaticEntity } from '@/types/tft';
import {
  BilingualText,
  isEligibleCollabCandidate,
  normalizeCollabChampionKey,
} from './types';

export interface CollabPresetGroup {
  id: number;
  units: readonly string[];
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

/**
 * 40-Preset-Group Registry (seeded with verified PBE 19.1 groups;
 * append additional datamined groups #1..#40 directly here).
 */
export const COLLAB_PRESET_GROUPS: readonly CollabPresetGroup[] = [
  {
    id: 1,
    size: 6,
    units: [
      'TFT19_Lillia',
      'TFT19_Elise',
      'TFT19_Gragas',
      'TFT19_KaiSa',
      'TFT19_Ahri',
      'TFT19_Aurora',
    ],
    notes: {
      vi: 'Khung K/DA + Ionic Spark mượt đầu trận, trần Ahri + Aurora',
      en: 'Smooth K/DA + Ionic Spark opener scaling into Ahri + Aurora',
    },
  },
  {
    id: 3,
    size: 6,
    units: [
      'TFT19_Kennen',
      'TFT19_Sett',
      'TFT19_Illaoi',
      'TFT19_Bard',
      'TFT19_Ahri',
      'TFT19_Xayah',
    ],
    notes: {
      vi: 'Pool S-Tier chuẩn PBE: 3 tướng 1–2v mở sớm + Bard/Xayah lên 10 + Ahri gánh',
      en: 'Benchmark PBE S-Tier pool: 3 early 1–2g units + Bard/Xayah econ + Ahri carry',
    },
  },
  {
    id: 12,
    size: 6,
    units: [
      'TFT19_Kayn',
      'TFT19_Ezreal',
      'TFT19_KSante',
      'TFT19_Yone',
      'TFT19_Galio',
      'TFT19_MissFortune',
    ],
    notes: {
      vi: 'Heartsteel tích chuỗi + Galio Mở Khóa giữ khung + Miss Fortune gánh AD',
      en: 'Heartsteel econ + Unlockable Galio glue + Miss Fortune AD carry',
    },
  },
  {
    id: 13,
    size: 5,
    units: [
      'TFT19_Gnar',
      'TFT19_Kayn',
      'TFT19_Karthus',
      'TFT19_Draven',
      'TFT19_Yorick',
    ],
    notes: {
      vi: 'Pentakill + Tay Dài/Sát Thủ đầu trận ổn định, xoay bài Fast 9',
      en: 'Pentakill + Trickshot/Slayer early tempo shell into Fast 9 pivot',
    },
  },
  {
    id: 14,
    size: 6,
    units: [
      'TFT19_Taric',
      'TFT19_Zoe',
      'TFT19_Renekton',
      'TFT19_Syndra',
      'TFT19_Graves',
      'TFT19_Mel',
    ],
    notes: {
      vi: 'Beach Pop + Syndra Mở Khóa kết hợp Graves/Mel Stage 4',
      en: 'Beach Pop + Unlockable Syndra into Graves/Mel Stage 4 carries',
    },
  },
  {
    id: 22,
    size: 6,
    units: [
      'TFT19_Katarina',
      'TFT19_Nasus',
      'TFT19_RenataGlasc',
      'TFT19_Jhin',
      'TFT19_Vladimir',
      'TFT19_DrMundo',
    ],
    notes: {
      vi: 'Cổ Phong kết hợp 3 tướng Mở Khóa (Nasus, Renata, Vladimir) + Jhin',
      en: 'Classical core with Unlockables (Nasus, Renata, Vladimir) + Jhin',
    },
  },
  {
    id: 24,
    size: 6,
    units: [
      'TFT19_Elise',
      'TFT19_Yunara',
      'TFT19_Lux',
      'TFT19_Tibbers',
      'TFT19_Jinx',
      'TFT19_TwistedFate',
    ],
    notes: {
      vi: 'Ionic Spark + Tibbers & Jinx Mở Khóa + Twisted Fate máy in vàng',
      en: 'Ionic Spark + Unlockable Tibbers & Jinx + Twisted Fate econ',
    },
  },
  {
    id: 31,
    size: 5,
    units: [
      'TFT19_Varus',
      'TFT19_Zoe',
      'TFT19_Gragas',
      'TFT19_Bard',
      'TFT19_Rell',
    ],
    notes: {
      vi: 'Pool 0 trùng tộc hệ — tối ưu kẹp Jazz + Smeech/Sona hoặc Nộp Thuế Sona',
      en: '0-overlap flex pool — prime Jazz + Smeech/Sona or Sona Tax line',
    },
  },
  {
    id: 37,
    size: 6,
    units: [
      'TFT19_Sett',
      'TFT19_Qiyana',
      'TFT19_Evelynn',
      'TFT19_Senna',
      'TFT19_Vayne',
      'TFT19_Rell',
    ],
    notes: {
      vi: 'True Damage + Evelynn/Vayne Mở Khóa + Rell đa dụng cuối trận',
      en: 'True Damage + Unlockable Evelynn/Vayne + Rell late-game utility',
    },
  },
];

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

/**
 * Matches PBE 19.1 preset groups whenever the user has selected 2 or more
 * champions that belong to the same group. Sorted by best match (partial
 * matches needing autofill first or highest matched count, then missing count).
 */
export function matchPresetGroups(
  selectedChampions: StaticEntity[],
  allChampions: StaticEntity[]
): CollabPresetMatch[] {
  if (selectedChampions.length < 2) return [];

  const resolver = buildChampionResolver(allChampions);
  const selectedKeys = new Set(
    selectedChampions.map((c) => normalizeCollabChampionKey(c.id))
  );
  const selectedIdsLower = new Set(
    selectedChampions.map((c) => c.id.toLowerCase())
  );

  const matches: CollabPresetMatch[] = [];

  for (const group of COLLAB_PRESET_GROUPS) {
    const resolvedIds: string[] = [];
    const groupKeys = new Set<string>();
    const groupIdsLower = new Set<string>();

    for (const rawId of group.units) {
      const found =
        resolver.get(rawId.toLowerCase()) ??
        resolver.get(normalizeCollabChampionKey(rawId));
      if (!found) continue;
      const lower = found.id.toLowerCase();
      if (groupIdsLower.has(lower)) continue;
      groupIdsLower.add(lower);
      groupKeys.add(normalizeCollabChampionKey(found.id));
      resolvedIds.push(found.id);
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

    if (matchedCount < 2) continue;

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
      return a.isExactFullMatch ? 1 : -1;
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
