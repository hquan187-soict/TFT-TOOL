'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { StaticEntity, MetaComp } from '@/types/tft';
import { BenchSelector } from './BenchSelector';
import { CraftableItems } from './CraftableItems';
import { CompMatcher } from './CompMatcher';
import { ChampionEncyclopedia } from './ChampionEncyclopedia';
import {
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_BASE_COMPONENTS,
  COMPONENT_NAME_TO_ID,
  BaseComponent,
  ItemMeta,
  resolveItem,
} from '@/lib/items';
import { buildDynamicItemRecipes, normalizeItemKey } from '@/lib/adapters/item-resolver';
import { Package, BookOpen } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

export type { BaseComponent };
export const BASE_COMPONENTS: BaseComponent[] = TFT_BASE_COMPONENTS;

/**
 * Given a bench (list of component IDs with duplicates), compute all craftable
 * completed items and emblems dynamically from synced static_entities when
 * available, falling back to Set 19 canonical recipes.
 */
export function computeCraftableItems(
  benchIds: string[],
  extraItems: StaticEntity[] = []
): ItemMeta[] {
  const freqMap: Record<string, number> = {};
  for (const id of benchIds) {
    freqMap[id] = (freqMap[id] ?? 0) + 1;
  }

  const craftable: ItemMeta[] = [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();

  const compNameById = new Map<string, string>(
    TFT_BASE_COMPONENTS.map((c) => [normalizeItemKey(c.id), c.name])
  );

  if (extraItems.length > 0) {
    const matrix = buildDynamicItemRecipes(extraItems);
    const dynamicMatches = matrix.findCraftableFromBench(benchIds);
    for (const entry of dynamicMatches) {
      const idLower = entry.id.toLowerCase();
      const nameLower = entry.nameVi.toLowerCase();
      if (seenIds.has(idLower) || seenNames.has(nameLower)) continue;
      seenIds.add(idLower);
      seenNames.add(nameLower);
      const slugA = entry.componentSlugs?.[0] || normalizeItemKey(entry.components[0]);
      const slugB = entry.componentSlugs?.[1] || normalizeItemKey(entry.components[1]);
      const compAName = compNameById.get(slugA) || entry.components[0];
      const compBName = compNameById.get(slugB) || entry.components[1];
      craftable.push({
        id: entry.id,
        name: entry.nameVi,
        description: entry.descriptionVi,
        icon_url: entry.iconUrl,
        category: entry.category === 'emblem' ? 'emblem' : 'standard',
        recipe: [compAName, compBName],
      });
    }
  }

  // Fallback / supplement from canonical Set 19 TFT_STANDARD_ITEMS & TFT_EMBLEM_ITEMS
  const candidatePool: ItemMeta[] = [
    ...Object.values(TFT_STANDARD_ITEMS),
    ...Object.values(TFT_EMBLEM_ITEMS).filter((i) => Boolean(i.recipe)),
  ];

  for (const item of candidatePool) {
    if (!item.recipe) continue;

    const [comp1Name, comp2Name] = item.recipe;
    const id1 = COMPONENT_NAME_TO_ID[comp1Name];
    const id2 = COMPONENT_NAME_TO_ID[comp2Name];

    if (!id1 || !id2) continue;

    const tmpMap = { ...freqMap };
    const canBuild =
      id1 === id2
        ? (tmpMap[id1] ?? 0) >= 2
        : (tmpMap[id1] ?? 0) >= 1 && (tmpMap[id2] ?? 0) >= 1;

    const idLower = item.id.toLowerCase();
    const nameLower = item.name.toLowerCase();
    if (canBuild && !seenIds.has(idLower) && !seenNames.has(nameLower)) {
      seenIds.add(idLower);
      seenNames.add(nameLower);
      craftable.push(item);
    }
  }

  return craftable;
}

// ── Carousel Priority & Comp Matcher Interface ──────────────────────────────

export interface CarouselPriority {
  componentId: string;
  componentName: string;
  iconUrl: string;
  targetItemName: string;
  targetItemIconUrl?: string;
}

export interface CompMatchScore {
  comp: MetaComp;
  score: number;
  matchedItems: string[];
  slamItem: string | null;
  carouselPriority: CarouselPriority | null;
}

/**
 * Score how many BiS items of a comp can be built from craftable items and bench components.
 * Returns a score 0–100, which items matched, which item can be slammed immediately,
 * and which missing component to prioritize on the next Carousel.
 */
export function scoreCompMatch(
  comp: MetaComp,
  craftableItems: ItemMeta[],
  benchIds: string[] = []
): CompMatchScore {
  if (benchIds.length === 0) {
    return { comp, score: 0, matchedItems: [], slamItem: null, carouselPriority: null };
  }

  // 1. Collect all BiS items across carries and tanks
  const rawBisItems: string[] = [];
  for (const unit of comp.core_units) {
    if ((unit.is_carry || unit.is_main_tank) && unit.bis_items) {
      rawBisItems.push(...unit.bis_items);
    }
  }

  // Fallback if no carries flagged
  if (rawBisItems.length === 0) {
    for (const unit of comp.core_units) {
      if (unit.bis_items && unit.bis_items.length > 0) {
        rawBisItems.push(...unit.bis_items);
      }
    }
  }

  if (rawBisItems.length === 0) {
    return { comp, score: 0, matchedItems: [], slamItem: null, carouselPriority: null };
  }

  // Frequency map of current bench
  const benchFreq: Record<string, number> = {};
  for (const id of benchIds) {
    benchFreq[id] = (benchFreq[id] ?? 0) + 1;
  }

  // Canonical craftable index
  const craftableSet = new Set<string>();
  for (const item of craftableItems) {
    craftableSet.add(item.id.toLowerCase());
    craftableSet.add(item.name.toLowerCase());
  }

  const matched: string[] = [];
  const incompleteItems: Array<{ item: ItemMeta; missingCompId: string; missingCompName: string }> = [];

  for (const raw of rawBisItems) {
    const resolved = resolveItem(raw);
    const isCraftable =
      craftableSet.has(resolved.id.toLowerCase()) ||
      craftableSet.has(resolved.name.toLowerCase());

    if (isCraftable) {
      if (!matched.includes(resolved.name)) {
        matched.push(resolved.name);
      }
    } else if (resolved.recipe) {
      // Check if player has 1 of the 2 recipe pieces
      const [comp1Name, comp2Name] = resolved.recipe;
      const id1 = COMPONENT_NAME_TO_ID[comp1Name];
      const id2 = COMPONENT_NAME_TO_ID[comp2Name];

      if (id1 && id2) {
        const has1 = (benchFreq[id1] ?? 0) >= 1;
        const has2 = (benchFreq[id2] ?? 0) >= 1;

        if (has1 && !has2) {
          incompleteItems.push({
            item: resolved,
            missingCompId: id2,
            missingCompName: comp2Name,
          });
        } else if (has2 && !has1) {
          incompleteItems.push({
            item: resolved,
            missingCompId: id1,
            missingCompName: comp1Name,
          });
        }
      }
    }
  }

  // Slam item: first craftable item that matches a BiS item
  const slamItem = matched.length > 0 ? matched[0] : null;

  // Carousel priority: the missing piece for the first incomplete item
  let carouselPriority: CarouselPriority | null = null;
  if (incompleteItems.length > 0) {
    const candidate = incompleteItems[0];
    const compMeta = TFT_BASE_COMPONENTS.find((c) => c.id === candidate.missingCompId);
    if (compMeta) {
      carouselPriority = {
        componentId: compMeta.id,
        componentName: compMeta.name,
        iconUrl: compMeta.iconUrl,
        targetItemName: candidate.item.name,
        targetItemIconUrl: candidate.item.icon_url,
      };
    }
  }

  // Calculate score: complete matches + partial half-matches
  const baseMatchRate = (matched.length / rawBisItems.length) * 100;
  const halfMatchBonus = (incompleteItems.length / rawBisItems.length) * 40;
  const score = Math.min(100, Math.round(baseMatchRate + halfMatchBonus));

  return { comp, score, matchedItems: matched, slamItem, carouselPriority };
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
  items,
  traits,
  metaComps,
  activeSetId,
}) => {
  // Bench: array of component IDs (supports up to 10 pieces with duplicates)
  const [bench, setBench] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'flex' | 'encyclopedia'>('flex');

  const addToBench = useCallback((componentId: string) => {
    setBench((prev) => (prev.length < 10 ? [...prev, componentId] : prev));
  }, []);

  const removeFromBench = useCallback((index: number) => {
    setBench((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearBench = useCallback(() => setBench([]), []);

  // Compute craftable items & emblems from current bench
  const craftableItems = useMemo(
    () => computeCraftableItems(bench, items),
    [bench, items]
  );

  // Score and sort top 5 comps
  const topComps = useMemo((): CompMatchScore[] => {
    if (bench.length === 0) return [];
    return metaComps
      .map((comp) => scoreCompMatch(comp, craftableItems, bench))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [metaComps, craftableItems, bench]);

  const { t, language } = usePreferences();

  return (
    <div className="space-y-4">
      {/* ── Single-Row Header (py-3) ───────────────────────────────────────── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
            {language === 'vi' ? 'Xoay Bài Theo Mảnh Đồ' : 'Smart Item Flex & Crafting'}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            {language === 'vi'
              ? '10 mảnh cơ bản, công thức ghép Ấn Tộc/Hệ, tự động tìm đội hình và mảnh đi chợ tối ưu'
              : '10 base components, Emblem crafting matrix, top matched comps & carousel priority'}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md p-1 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('flex')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-colors ${
              activeTab === 'flex'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <Package size={12} />
            {t('tab_item_flex')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('encyclopedia')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-colors ${
              activeTab === 'encyclopedia'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <BookOpen size={12} />
            {t('tab_encyclopedia')}
          </button>
        </div>
      </div>

      {activeTab === 'flex' && (
        <div className="space-y-4">
          {/* ── Bench Component Selector (10 Components) ───────────────────── */}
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
