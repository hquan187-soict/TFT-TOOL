'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, Package } from 'lucide-react';
import { StaticEntity, MetaComp } from '@/types/tft';
import {
  BaseComponent,
  COMPONENT_NAME_TO_ID,
  ItemMeta,
  TFT_BASE_COMPONENTS,
  TFT_EMBLEM_ITEMS,
  TFT_STANDARD_ITEMS,
  resolveItem,
} from '@/lib/items';
import { buildDynamicItemRecipes, normalizeItemKey } from '@/lib/adapters/item-resolver';
import { usePreferences } from '@/context/PreferencesContext';
import { BenchSelector } from './BenchSelector';
import { CraftableItems } from './CraftableItems';
import { CarouselPriority, CompMatchScore, CompMatcher } from './CompMatcher';
import { ChampionEncyclopedia } from './ChampionEncyclopedia';
import {
  ItemTelemetryEntry,
  MAX_BENCH_SLOTS,
  TIER_ORDER,
  getReworkedItemDef,
  lookupItemTelemetry,
} from './item-flex-utils';

export type { BaseComponent, CarouselPriority, CompMatchScore, ItemTelemetryEntry };
export const BASE_COMPONENTS: BaseComponent[] = TFT_BASE_COMPONENTS;

const SET18_EXCLUDED_EMBLEM_NAMES = new Set([
  'ấn hỏa ngục',
  'ấn hoa linh',
  'ấn gai đen',
  'ấn tiên linh',
  'ấn thần rừng',
  'ấn tàn phá',
  'ấn liên kích',
  'ấn vệ quân',
  'ấn thuật sư',
  'ấn thuật sĩ',
  'ấn thợ săn',
  'ấn đấu sĩ',
  'ấn đao phủ',
  'ấn mặt trăng',
  'ấn mặt trời',
]);

/**
 * Given a bench (list of component IDs with duplicates), compute all craftable
 * completed items and emblems dynamically from synced static_entities when
 * available, falling back to Set 19 canonical recipes.
 */
export function computeCraftableItems(
  benchIds: string[],
  extraItems: StaticEntity[] = [],
  activeSetId: string = 'TFT19'
): ItemMeta[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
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
    const matrix = buildDynamicItemRecipes(extraItems, { setId: activeSetId });
    const dynamicMatches = matrix.findCraftableFromBench(benchIds);
    for (const entry of dynamicMatches) {
      const idLower = entry.id.toLowerCase();
      const nameLower = entry.nameVi.toLowerCase();
      if (isSet19 && (/^(?:da_18_|da_|tft18_)/i.test(idLower) || SET18_EXCLUDED_EMBLEM_NAMES.has(nameLower))) {
        continue;
      }
      if (seenIds.has(idLower) || seenNames.has(nameLower)) continue;
      seenIds.add(idLower);
      seenNames.add(nameLower);
      const slugA = entry.componentSlugs?.[0] || normalizeItemKey(entry.components[0]);
      const slugB = entry.componentSlugs?.[1] || normalizeItemKey(entry.components[1]);
      const compAName = compNameById.get(slugA) || entry.components[0];
      const compBName = compNameById.get(slugB) || entry.components[1];
      const reworked = getReworkedItemDef(entry.id) ?? getReworkedItemDef(entry.nameVi);
      craftable.push({
        id: entry.id,
        name: entry.nameVi,
        description: reworked ? reworked.descriptionVi : entry.descriptionVi,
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

function compareTelemetryStrength(
  aIdOrName: string,
  bIdOrName: string,
  itemTelemetryMap?: Record<string, ItemTelemetryEntry>
): number {
  if (!itemTelemetryMap) return 0;
  const telA = lookupItemTelemetry(itemTelemetryMap, aIdOrName);
  const telB = lookupItemTelemetry(itemTelemetryMap, bIdOrName);
  const tierA = telA ? TIER_ORDER[telA.tier] : 9;
  const tierB = telB ? TIER_ORDER[telB.tier] : 9;
  if (tierA !== tierB) return tierA - tierB;
  const deltaA = telA ? telA.delta : 99;
  const deltaB = telB ? telB.delta : 99;
  return deltaA - deltaB;
}

/**
 * Score how many BiS items of a comp can be built from craftable items and bench components.
 * Returns a score 0–100, which items matched, which item can be slammed immediately,
 * and which missing component to prioritize on the next Carousel.
 */
export function scoreCompMatch(
  comp: MetaComp,
  craftableItems: ItemMeta[],
  benchIds: string[] = [],
  itemTelemetryMap?: Record<string, ItemTelemetryEntry>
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
  const matchedResolvedIds: Array<{ name: string; id: string }> = [];
  const incompleteItems: Array<{ item: ItemMeta; missingCompId: string; missingCompName: string }> = [];

  for (const raw of rawBisItems) {
    const resolved = resolveItem(raw);
    const isCraftable =
      craftableSet.has(resolved.id.toLowerCase()) ||
      craftableSet.has(resolved.name.toLowerCase());

    if (isCraftable) {
      if (!matched.includes(resolved.name)) {
        matched.push(resolved.name);
        matchedResolvedIds.push({ name: resolved.name, id: resolved.id });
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

  // Slam item: highest telemetry-ranked craftable BiS item (preserving first-match order on ties)
  let slamItem: string | null = null;
  if (matchedResolvedIds.length > 0) {
    const sortedSlams = itemTelemetryMap
      ? [...matchedResolvedIds].sort((a, b) =>
          compareTelemetryStrength(a.id, b.id, itemTelemetryMap)
        )
      : matchedResolvedIds;
    slamItem = sortedSlams[0].name;
  }

  // Carousel priority: missing piece for highest telemetry-ranked incomplete BiS item
  let carouselPriority: CarouselPriority | null = null;
  if (incompleteItems.length > 0) {
    const sortedIncomplete = itemTelemetryMap
      ? [...incompleteItems].sort((a, b) =>
          compareTelemetryStrength(a.item.id, b.item.id, itemTelemetryMap)
        )
      : incompleteItems;
    const candidate = sortedIncomplete[0];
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
  itemTelemetryMap?: Record<string, ItemTelemetryEntry>;
}

// ── Main Client Component ─────────────────────────────────────────────────────

export const ItemFlexClient: React.FC<ItemFlexClientProps> = ({
  champions,
  items,
  traits,
  metaComps,
  activeSetId,
  itemTelemetryMap,
}) => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { language } = usePreferences();
  const isEn = language === 'en';

  const activeTab: 'flex' | 'encyclopedia' =
    searchParams.get('tab') === 'encyclopedia' ? 'encyclopedia' : 'flex';

  const handleTabChange = useCallback(
    (tab: 'flex' | 'encyclopedia') => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', tab);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Bench: array of component IDs (supports up to 8 pieces with duplicates)
  const [bench, setBench] = useState<string[]>([]);

  const addToBench = useCallback((componentId: string) => {
    setBench((prev) => (prev.length < MAX_BENCH_SLOTS ? [...prev, componentId] : prev));
  }, []);

  const removeFromBench = useCallback((index: number) => {
    setBench((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearBench = useCallback(() => setBench([]), []);

  // Compute craftable items & emblems from current bench, ranked by telemetry Tier & delta
  const craftableItems = useMemo(() => {
    const raw = computeCraftableItems(bench, items, activeSetId);
    if (!itemTelemetryMap) return raw;
    return [...raw].sort((a, b) => {
      const cmp = compareTelemetryStrength(a.id, b.id, itemTelemetryMap);
      if (cmp !== 0) return cmp;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [bench, items, activeSetId, itemTelemetryMap]);

  // Score and sort top 5 comps by match score, telemetry & avg_placement
  const topComps = useMemo((): CompMatchScore[] => {
    if (bench.length === 0) return [];
    return metaComps
      .map((comp) => scoreCompMatch(comp, craftableItems, bench, itemTelemetryMap))
      .filter((r) => r.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.slamItem && b.slamItem) {
          const telCmp = compareTelemetryStrength(a.slamItem, b.slamItem, itemTelemetryMap);
          if (telCmp !== 0) return telCmp;
        } else if (a.slamItem && !b.slamItem) {
          return -1;
        } else if (!a.slamItem && b.slamItem) {
          return 1;
        }
        const avgDiff = (a.comp.avg_placement || 4.5) - (b.comp.avg_placement || 4.5);
        if (Math.abs(avgDiff) > 0.001) return avgDiff;
        return (b.comp.games_count || 0) - (a.comp.games_count || 0);
      })
      .slice(0, 5);
  }, [metaComps, craftableItems, bench, itemTelemetryMap]);

  return (
    <div className="space-y-4">
      {/* ── Single-Row Header (py-3) ───────────────────────────────────────── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
            {isEn ? 'Smart Item Flex & Set 19 Lookup' : 'Xoay Bài Theo Mảnh Đồ'}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            {isEn
              ? '8-slot bench, 16 Set 19 Emblems, telemetry slam ranking & 94-champion BiS finder'
              : 'Băng ghế 8 mảnh, 16 Ấn Mùa 19, xếp hạng Slam theo telemetry & tra cứu 94 tướng'}
          </p>
        </div>

        {/* Sub-tab switcher (?tab=flex|encyclopedia) */}
        <div className="flex items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md p-1 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleTabChange('flex')}
            aria-pressed={activeTab === 'flex'}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'flex'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <Package size={12} />
            {isEn ? 'Item Flex' : 'Xoay Bài Theo Đồ'}
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('encyclopedia')}
            aria-pressed={activeTab === 'encyclopedia'}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'encyclopedia'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <BookOpen size={12} />
            {isEn ? 'Champions & Items' : 'Tra Cứu Tướng & Đồ'}
          </button>
        </div>
      </div>

      {activeTab === 'flex' && (
        <div className="space-y-4">
          {/* ── Bench Component Selector (10 Components, 8-Slot Bench) ────────── */}
          <BenchSelector
            bench={bench}
            onAdd={addToBench}
            onRemove={removeFromBench}
            onClear={clearBench}
          />

          {/* ── Craftable Items + Comp Matcher ───────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <CraftableItems
              items={craftableItems}
              benchLength={bench.length}
              itemTelemetryMap={itemTelemetryMap}
            />
            <CompMatcher
              topComps={topComps}
              benchLength={bench.length}
              activeSetId={activeSetId}
              itemTelemetryMap={itemTelemetryMap}
            />
          </div>
        </div>
      )}

      {activeTab === 'encyclopedia' && (
        <ChampionEncyclopedia
          champions={champions}
          items={items}
          traits={traits}
          metaComps={metaComps}
          activeSetId={activeSetId}
        />
      )}
    </div>
  );
};
