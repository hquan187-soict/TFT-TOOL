'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { StaticEntity, MetaComp } from '@/types/tft';
import { BenchSelector } from './BenchSelector';
import { CraftableItems } from './CraftableItems';
import { CompMatcher } from './CompMatcher';
import { ChampionEncyclopedia } from './ChampionEncyclopedia';
import { TFT_STANDARD_ITEMS, ItemMeta } from '@/lib/items';
import { Package, BookOpen } from 'lucide-react';

// ── 9 Base Components (fixed TFT pieces) ─────────────────────────────────────

export interface BaseComponent {
  id: string;
  name: string;
  iconUrl: string;
}

export const BASE_COMPONENTS: BaseComponent[] = [
  {
    id: 'BFSword',
    name: 'Kiếm B.F',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bfsword.png',
  },
  {
    id: 'RecurveBow',
    name: 'Cung Gỗ',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_recurvebow.png',
  },
  {
    id: 'NeedlesslyLargeRod',
    name: 'Gậy Quá Khổ',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_needlesslylargerod.png',
  },
  {
    id: 'TearOfTheGoddess',
    name: 'Nước Mắt',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tearofthegoddess.png',
  },
  {
    id: 'ChainVest',
    name: 'Giáp Lưới',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_chainvest.png',
  },
  {
    id: 'NegatronCloak',
    name: 'Áo Choàng Bạc',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_negatroncloak.png',
  },
  {
    id: 'GiantsBelt',
    name: 'Đai Khổng Lồ',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_giantsbelt.png',
  },
  {
    id: 'SparringGloves',
    name: 'Găng Đấu Tập',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_sparringgloves.png',
  },
  {
    id: 'Spatula',
    name: 'Xẻng/Chảo',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spatula.png',
  },
];

// ── Component-name to base component ID mapping (matches items.ts recipe names) ──

const COMPONENT_NAME_TO_ID: Record<string, string> = {
  'Kiếm B.F': 'BFSword',
  'Cung Gỗ': 'RecurveBow',
  'Gậy Quá Khổ': 'NeedlesslyLargeRod',
  'Nước Mắt Nữ Thần': 'TearOfTheGoddess',
  'Nước Mắt': 'TearOfTheGoddess',
  'Giáp Lưới': 'ChainVest',
  'Áo Choàng Bạc': 'NegatronCloak',
  'Đai Khổng Lồ': 'GiantsBelt',
  'Găng Đấu Tập': 'SparringGloves',
  'Xẻng/Chảo': 'Spatula',
  'Xẻng': 'Spatula',
  'Chảo': 'Spatula',
};

/**
 * Given a bench (list of component IDs with duplicates), compute all craftable
 * completed items from TFT_STANDARD_ITEMS using multiset matching.
 */
export function computeCraftableItems(benchIds: string[]): ItemMeta[] {
  const freqMap: Record<string, number> = {};
  for (const id of benchIds) {
    freqMap[id] = (freqMap[id] ?? 0) + 1;
  }

  const craftable: ItemMeta[] = [];

  for (const item of Object.values(TFT_STANDARD_ITEMS)) {
    if (!item.recipe) continue;

    const [comp1Name, comp2Name] = item.recipe;
    const id1 = COMPONENT_NAME_TO_ID[comp1Name];
    const id2 = COMPONENT_NAME_TO_ID[comp2Name];

    if (!id1 || !id2) continue;

    // Check if both components are available (handle same-component recipes)
    const tmpMap = { ...freqMap };
    const canBuild =
      id1 === id2
        ? (tmpMap[id1] ?? 0) >= 2
        : (tmpMap[id1] ?? 0) >= 1 && (tmpMap[id2] ?? 0) >= 1;

    if (canBuild) {
      craftable.push(item);
    }
  }

  return craftable;
}

/**
 * Score how many BiS items of a comp can be built from craftable items.
 * Returns a score 0–100 and which items matched.
 */
export interface CompMatchScore {
  comp: MetaComp;
  score: number;
  matchedItems: string[];
  slamItem: string | null;
}

export function scoreCompMatch(
  comp: MetaComp,
  craftableItems: ItemMeta[]
): CompMatchScore {
  // Collect all BiS items across all carry units
  const allBisItems: string[] = [];
  for (const unit of comp.core_units) {
    if (unit.is_carry && unit.bis_items) {
      allBisItems.push(...unit.bis_items);
    }
  }

  if (allBisItems.length === 0) {
    return { comp, score: 0, matchedItems: [], slamItem: null };
  }

  const craftableNames = craftableItems.map((i) => i.name.toLowerCase());
  const craftableIds = craftableItems.map((i) => i.id.toLowerCase());

  const matched: string[] = [];
  for (const bisItem of allBisItems) {
    const bisLower = bisItem.toLowerCase();
    if (
      craftableNames.some((n) => n === bisLower || bisLower.includes(n)) ||
      craftableIds.some((id) => id === bisLower || bisLower.includes(id))
    ) {
      matched.push(bisItem);
    }
  }

  const score = Math.round((matched.length / allBisItems.length) * 100);
  // Slam item = first matched item (highest priority BiS)
  const slamItem = matched.length > 0 ? matched[0] : null;

  return { comp, score, matchedItems: matched, slamItem };
}

// ── Props ─────────────────────────────────────────────────────────────────────

export interface ItemFlexClientProps {
  champions: StaticEntity[];
  items: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  activeSetId: string;
}

// ── Main Client Component ─────────────────────────────────────────────────────

export const ItemFlexClient: React.FC<ItemFlexClientProps> = ({
  champions,
  traits,
  metaComps,
  activeSetId,
}) => {
  // Bench: array of component IDs (supports duplicates)
  const [bench, setBench] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'flex' | 'encyclopedia'>('flex');

  const addToBench = useCallback((componentId: string) => {
    setBench((prev) => (prev.length < 9 ? [...prev, componentId] : prev));
  }, []);

  const removeFromBench = useCallback((index: number) => {
    setBench((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearBench = useCallback(() => setBench([]), []);

  // Compute craftable items from current bench
  const craftableItems = useMemo(
    () => computeCraftableItems(bench),
    [bench]
  );

  // Score and sort top 3 comps
  const topComps = useMemo((): CompMatchScore[] => {
    if (bench.length === 0) return [];
    return metaComps
      .map((comp) => scoreCompMatch(comp, craftableItems))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [metaComps, craftableItems, bench.length]);

  return (
    <div className="space-y-5">
      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Xoay Bài Theo Mảnh Đồ
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Chọn mảnh đồ trên băng ghế — hệ thống tự ghép đồ và gợi ý đội hình phù hợp
          </p>
        </div>
        {/* Tab switcher */}
        <div className="flex items-center gap-1 bg-[#11141D] border border-white/[0.08] rounded-lg p-1">
          <button
            onClick={() => setActiveTab('flex')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'flex'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Package size={12} />
            Xoay Bài
          </button>
          <button
            onClick={() => setActiveTab('encyclopedia')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'encyclopedia'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen size={12} />
            Trang Bị
          </button>
        </div>
      </div>

      {activeTab === 'flex' && (
        <div className="space-y-4">
          {/* ── Bench Component Selector ──────────────────────────────────── */}
          <BenchSelector
            bench={bench}
            onAdd={addToBench}
            onRemove={removeFromBench}
            onClear={clearBench}
          />

          {/* ── Craftable Items + Comp Matcher ───────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <CraftableItems items={craftableItems} benchLength={bench.length} />
            <CompMatcher topComps={topComps} benchLength={bench.length} />
          </div>
        </div>
      )}

      {activeTab === 'encyclopedia' && (
        <ChampionEncyclopedia
          champions={champions}
          traits={traits}
          metaComps={metaComps}
          activeSetId={activeSetId}
        />
      )}
    </div>
  );
};
