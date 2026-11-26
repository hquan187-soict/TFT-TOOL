'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, Package } from 'lucide-react';
import { StaticEntity, MetaComp } from '@/types/tft';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import {
  BaseComponent,
  COMPONENT_NAME_TO_ID,
  ItemMeta,
  TFT_BASE_COMPONENTS,
  TFT_EMBLEM_ITEMS,
  TFT_STANDARD_ITEMS,
  resolveItem,
} from '@/lib/items';
import {
  buildDynamicItemRecipes,
  getSet19EmblemVisual,
  normalizeItemKey,
} from '@/lib/adapters/item-resolver';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { usePreferences } from '@/context/PreferencesContext';
import { BenchSelector } from './BenchSelector';
import { CraftableItems } from './CraftableItems';
import {
  CarouselPriority,
  CompMatchScore,
  CompMatcher,
  MatchedSlamItem,
} from './CompMatcher';
import { ChampionEncyclopedia } from './ChampionEncyclopedia';
import {
  CompUnitRole,
  ItemTelemetryEntry,
  MAX_BENCH_SLOTS,
  ROLE_FLEX_ITEM_SLUGS,
  TIER_ORDER,
  UNIVERSAL_FLEX_ITEM_SLUGS,
  canonicalItemKey,
  foldDiacritics,
  getReworkedItemDef,
  inferCompUnitRole,
  lookupItemTelemetry,
} from './item-flex-utils';

export type {
  BaseComponent,
  CarouselPriority,
  CompMatchScore,
  ItemTelemetryEntry,
  MatchedSlamItem,
};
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

const SET19_TRAIT_LOOKUP = (() => {
  const map = new Map<string, { id: string; nameVi: string; nameEn: string }>();
  for (const tr of SET19_TRAITS) {
    const entry = { id: tr.id, nameVi: tr.name, nameEn: tr.nameEn };
    map.set(tr.id.toLowerCase(), entry);
    map.set(foldDiacritics(tr.name), entry);
    map.set(foldDiacritics(tr.nameEn), entry);
  }
  return map;
})();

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
  const seenCanon = new Set<string>();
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
      if (
        isSet19 &&
        (/^(?:da_18_|da_|tft18_)/i.test(idLower) ||
          SET18_EXCLUDED_EMBLEM_NAMES.has(nameLower))
      ) {
        continue;
      }
      const canon = canonicalItemKey(entry.id) || idLower;
      if (seenCanon.has(canon) || seenNames.has(nameLower)) continue;
      seenCanon.add(canon);
      seenNames.add(nameLower);
      const slugA =
        entry.componentSlugs?.[0] || normalizeItemKey(entry.components[0]);
      const slugB =
        entry.componentSlugs?.[1] || normalizeItemKey(entry.components[1]);
      const compAName = compNameById.get(slugA) || entry.components[0];
      const compBName = compNameById.get(slugB) || entry.components[1];
      const reworked =
        getReworkedItemDef(entry.id) ?? getReworkedItemDef(entry.nameVi);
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

    const canBuild =
      id1 === id2
        ? (freqMap[id1] ?? 0) >= 2
        : (freqMap[id1] ?? 0) >= 1 && (freqMap[id2] ?? 0) >= 1;

    const canon = canonicalItemKey(item.id) || item.id.toLowerCase();
    const nameLower = item.name.toLowerCase();
    if (canBuild && !seenCanon.has(canon) && !seenNames.has(nameLower)) {
      seenCanon.add(canon);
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
  const deltaA = telA && telA.delta !== null ? telA.delta : 99;
  const deltaB = telB && telB.delta !== null ? telB.delta : 99;
  return deltaA - deltaB;
}

interface BisTargetEntry {
  canonKey: string;
  resolved: ItemMeta;
  isPrimary: boolean;
  holderName: string;
  order: number;
}

interface IncompleteBisCandidate {
  item: ItemMeta;
  missingCompId: string;
  missingCompName: string;
  isPrimary: boolean;
  order: number;
}

/**
 * Score how well the current bench & craftable items fit a comp.
 * Matches ALL craftable full items & Set 19 emblems against:
 *   1. Primary Carry / Main Tank BiS items (highest weight)
 *   2. Active Comp Trait Emblems (`comp.core_traits`)
 *   3. Secondary Core Unit BiS items
 *   4. Role-Synergistic Flex Slam items (derived from Carry/Tank roles + universal slams)
 *
 * Carousel Priority strictly recommends the exact single missing component
 * needed for uncrafted BiS items (including double-component recipes like Blue Buff & Warmog's).
 */
export function scoreCompMatch(
  comp: MetaComp,
  craftableItems: ItemMeta[],
  benchIds: string[] = [],
  itemTelemetryMap?: Record<string, ItemTelemetryEntry>
): CompMatchScore {
  if (benchIds.length === 0) {
    return {
      comp,
      score: 0,
      matchedItems: [],
      slamItem: null,
      slamItems: [],
      bisMatchCount: 0,
      flexMatchCount: 0,
      allCoreBisCraftable: false,
      carouselPriority: null,
    };
  }

  // 1. Collect Primary (Carry/Tank) & Secondary BiS targets, deduplicated by canonical slug
  const bisTargets: BisTargetEntry[] = [];
  const seenBisKeys = new Set<string>();
  let orderCounter = 0;

  const flaggedPrimaryUnits = (comp.core_units || []).filter(
    (u) => (u.is_carry || u.is_main_tank) && u.bis_items && u.bis_items.length > 0
  );
  const primarySourceUnits =
    flaggedPrimaryUnits.length > 0
      ? flaggedPrimaryUnits
      : (comp.core_units || []).filter(
          (u) => u.bis_items && u.bis_items.length > 0
        );
  const primaryUnitSet = new Set(primarySourceUnits);

  const pushBisUnit = (
    unit: (typeof comp.core_units)[number],
    isPrimary: boolean
  ) => {
    for (const raw of unit.bis_items || []) {
      if (!raw) continue;
      const resolved = resolveItem(raw);
      const canonKey = canonicalItemKey(raw);
      if (!canonKey || seenBisKeys.has(canonKey)) continue;
      seenBisKeys.add(canonKey);
      bisTargets.push({
        canonKey,
        resolved,
        isPrimary,
        holderName: unit.name,
        order: orderCounter++,
      });
    }
  };

  for (const unit of primarySourceUnits) {
    pushBisUnit(unit, true);
  }
  for (const unit of comp.core_units || []) {
    if (primaryUnitSet.has(unit)) continue;
    if (unit.bis_items && unit.bis_items.length > 0) {
      pushBisUnit(unit, false);
    }
  }

  // 2. Frequency map of current bench components
  const benchFreq: Record<string, number> = {};
  for (const id of benchIds) {
    benchFreq[id] = (benchFreq[id] ?? 0) + 1;
  }

  // 3. Canonical index of ALL craftable items currently derivable from the bench
  const craftableByKey = new Map<string, ItemMeta>();
  for (const item of craftableItems) {
    const key = canonicalItemKey(item.id) || canonicalItemKey(item.name);
    if (key && !craftableByKey.has(key)) {
      craftableByKey.set(key, item);
    }
  }

  // 4. Match BiS items + derive single-missing-component Carousel candidates ONLY for uncrafted BiS
  const slamCandidates: Array<{
    item: MatchedSlamItem;
    canonKey: string;
    priority: number; // 0 = Primary BiS, 1 = Trait Emblem, 2 = Secondary BiS, 3 = Flex
    order: number;
  }> = [];
  const claimedSlamKeys = new Set<string>();
  const incompleteBis: IncompleteBisCandidate[] = [];

  let primaryBisTotal = 0;
  let primaryBisMatched = 0;
  let secondaryBisMatched = 0;
  let primaryIncompleteCount = 0;
  let emblemMatchedCount = 0;
  let flexMatchedCount = 0;

  for (const target of bisTargets) {
    if (target.isPrimary) primaryBisTotal += 1;

    const crafted = craftableByKey.get(target.canonKey);
    if (crafted) {
      if (target.isPrimary) primaryBisMatched += 1;
      else secondaryBisMatched += 1;

      if (!claimedSlamKeys.has(target.canonKey)) {
        claimedSlamKeys.add(target.canonKey);
        slamCandidates.push({
          item: {
            id: crafted.id,
            name: crafted.name || target.resolved.name,
            matchKind: 'bis',
            holderName: target.holderName,
          },
          canonKey: target.canonKey,
          priority: target.isPrimary ? 0 : 2,
          order: target.order,
        });
      }
    } else if (target.resolved.recipe) {
      const [comp1Name, comp2Name] = target.resolved.recipe;
      const id1 = COMPONENT_NAME_TO_ID[comp1Name];
      const id2 = COMPONENT_NAME_TO_ID[comp2Name];

      if (id1 && id2) {
        if (id1 === id2) {
          // Double-component recipe (e.g. Blue Buff, Warmog's, Rabadon's, Bramble, DClaw):
          // Exactly 1 piece on bench => need 1 more of the same component!
          if ((benchFreq[id1] ?? 0) === 1) {
            if (target.isPrimary) primaryIncompleteCount += 1;
            incompleteBis.push({
              item: target.resolved,
              missingCompId: id1,
              missingCompName: comp1Name,
              isPrimary: target.isPrimary,
              order: target.order,
            });
          }
        } else {
          const has1 = (benchFreq[id1] ?? 0) >= 1;
          const has2 = (benchFreq[id2] ?? 0) >= 1;
          if (has1 && !has2) {
            if (target.isPrimary) primaryIncompleteCount += 1;
            incompleteBis.push({
              item: target.resolved,
              missingCompId: id2,
              missingCompName: comp2Name,
              isPrimary: target.isPrimary,
              order: target.order,
            });
          } else if (has2 && !has1) {
            if (target.isPrimary) primaryIncompleteCount += 1;
            incompleteBis.push({
              item: target.resolved,
              missingCompId: id1,
              missingCompName: comp1Name,
              isPrimary: target.isPrimary,
              order: target.order,
            });
          }
        }
      }
    }
  }

  // 5. Match craftable Set 19 Emblems against active comp traits (`comp.core_traits`)
  const compTraitTokens = new Set<string>();
  for (const tr of comp.core_traits || []) {
    if (tr.trait_id) compTraitTokens.add(tr.trait_id.toLowerCase());
    if (tr.name) compTraitTokens.add(foldDiacritics(tr.name));
    const lookup =
      SET19_TRAIT_LOOKUP.get(tr.trait_id.toLowerCase()) ??
      SET19_TRAIT_LOOKUP.get(foldDiacritics(tr.name));
    if (lookup) {
      compTraitTokens.add(lookup.id.toLowerCase());
      compTraitTokens.add(foldDiacritics(lookup.nameVi));
      compTraitTokens.add(foldDiacritics(lookup.nameEn));
    }
  }

  for (const crafted of craftableItems) {
    const canonKey =
      canonicalItemKey(crafted.id) || canonicalItemKey(crafted.name);
    if (!canonKey || claimedSlamKeys.has(canonKey)) continue;

    const embVisual = getSet19EmblemVisual(crafted.id, crafted.name);
    if (!embVisual) continue;

    const matchesCompTrait =
      compTraitTokens.has(embVisual.traitId.toLowerCase()) ||
      compTraitTokens.has(foldDiacritics(embVisual.emblemDef.traitVi)) ||
      compTraitTokens.has(foldDiacritics(embVisual.emblemDef.traitEn));

    if (matchesCompTrait) {
      claimedSlamKeys.add(canonKey);
      emblemMatchedCount += 1;
      slamCandidates.push({
        item: {
          id: crafted.id,
          name: crafted.name,
          matchKind: 'emblem',
        },
        canonKey,
        priority: 1,
        order: orderCounter++,
      });
    }
  }

  // 6. Match remaining craftable items against Carry / Tank role-synergistic flex pools
  const roleHolders: Array<{ role: CompUnitRole; holderName: string }> = [];
  const seenRoles = new Set<CompUnitRole>();
  const roleSourceUnits =
    primarySourceUnits.length > 0 ? primarySourceUnits : comp.core_units || [];

  for (const u of roleSourceUnits) {
    const role = inferCompUnitRole(u);
    if (!seenRoles.has(role)) {
      seenRoles.add(role);
      roleHolders.push({ role, holderName: u.name });
    }
  }

  for (const crafted of craftableItems) {
    const canonKey =
      canonicalItemKey(crafted.id) || canonicalItemKey(crafted.name);
    if (!canonKey || claimedSlamKeys.has(canonKey)) continue;
    // Unmatched emblems don't count as generic flex slams
    if (crafted.category === 'emblem' && !UNIVERSAL_FLEX_ITEM_SLUGS.has(canonKey)) {
      continue;
    }

    if (UNIVERSAL_FLEX_ITEM_SLUGS.has(canonKey)) {
      claimedSlamKeys.add(canonKey);
      flexMatchedCount += 1;
      slamCandidates.push({
        item: {
          id: crafted.id,
          name: crafted.name,
          matchKind: 'flex',
        },
        canonKey,
        priority: 3,
        order: orderCounter++,
      });
      continue;
    }

    const matchingHolder = roleHolders.find((rh) =>
      ROLE_FLEX_ITEM_SLUGS[rh.role].has(canonKey)
    );
    if (matchingHolder) {
      claimedSlamKeys.add(canonKey);
      flexMatchedCount += 1;
      slamCandidates.push({
        item: {
          id: crafted.id,
          name: crafted.name,
          matchKind: 'flex',
          holderName: matchingHolder.holderName,
        },
        canonKey,
        priority: 3,
        order: orderCounter++,
      });
    }
  }

  // 7. Sort slam candidates: Primary BiS -> Matching Emblem -> Secondary BiS -> Flex,
  //    tie-broken by live/curated telemetry Tier & Delta
  slamCandidates.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const telCmp = compareTelemetryStrength(
      a.item.id,
      b.item.id,
      itemTelemetryMap
    );
    if (telCmp !== 0) return telCmp;
    return a.order - b.order;
  });

  const slamItems: MatchedSlamItem[] = slamCandidates.map((c) => c.item);
  const slamItem: string | null = slamItems[0]?.name ?? null;
  const matchedItems: string[] = slamItems.map((s) => s.name);

  // 8. Carousel priority: exact single missing component for highest-priority uncrafted BiS item
  let carouselPriority: CarouselPriority | null = null;
  if (incompleteBis.length > 0) {
    const sortedIncomplete = [...incompleteBis].sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      const telCmp = compareTelemetryStrength(
        a.item.id,
        b.item.id,
        itemTelemetryMap
      );
      if (telCmp !== 0) return telCmp;
      return a.order - b.order;
    });
    const candidate = sortedIncomplete[0];
    const compMeta = TFT_BASE_COMPONENTS.find(
      (c) => c.id === candidate.missingCompId
    );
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

  // 9. Weighted Match Score (0–100): exact BiS & Emblem matches always dominate flex-only matches
  const effectivePrimaryDenom = Math.max(1, primaryBisTotal);
  const primaryBisScore = (primaryBisMatched / effectivePrimaryDenom) * 76;
  const emblemBonus = Math.min(24, emblemMatchedCount * 18);
  const secondaryBisBonus = Math.min(18, secondaryBisMatched * 9);
  const partialBisBonus = (primaryIncompleteCount / effectivePrimaryDenom) * 26;
  const flexBonus = Math.min(20, flexMatchedCount * 7);

  const rawScore =
    primaryBisScore +
    emblemBonus +
    secondaryBisBonus +
    partialBisBonus +
    flexBonus;
  const score = Math.min(100, Math.round(rawScore));

  const bisMatchCount = primaryBisMatched + secondaryBisMatched + emblemMatchedCount;
  const allCoreBisCraftable =
    primaryBisTotal > 0 && primaryBisMatched >= primaryBisTotal;

  return {
    comp,
    score,
    matchedItems,
    slamItem,
    slamItems,
    bisMatchCount,
    flexMatchCount: flexMatchedCount,
    allCoreBisCraftable,
    carouselPriority,
  };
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
  const tooltipCtx = useOptionalEntityTooltip();

  useEffect(() => {
    if (!tooltipCtx?.syncStaticData) return;
    tooltipCtx.syncStaticData([...champions, ...traits, ...items], undefined, metaComps);
  }, [tooltipCtx, champions, traits, items, metaComps]);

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
    setBench((prev) =>
      prev.length < MAX_BENCH_SLOTS ? [...prev, componentId] : prev
    );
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

  // Score and sort top 5 comps by match score, BiS/Slam coverage, telemetry & avg_placement
  const topComps = useMemo((): CompMatchScore[] => {
    if (bench.length === 0) return [];
    return metaComps
      .map((comp) =>
        scoreCompMatch(comp, craftableItems, bench, itemTelemetryMap)
      )
      .filter((r) => r.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.bisMatchCount !== a.bisMatchCount) {
          return b.bisMatchCount - a.bisMatchCount;
        }
        const aHasSlam = a.slamItems.length > 0;
        const bHasSlam = b.slamItems.length > 0;
        if (aHasSlam !== bHasSlam) return aHasSlam ? -1 : 1;
        if (a.slamItems[0] && b.slamItems[0]) {
          const telCmp = compareTelemetryStrength(
            a.slamItems[0].id,
            b.slamItems[0].id,
            itemTelemetryMap
          );
          if (telCmp !== 0) return telCmp;
        }
        const avgDiff =
          (a.comp.avg_placement || 4.5) - (b.comp.avg_placement || 4.5);
        if (Math.abs(avgDiff) > 0.001) return avgDiff;
        return (b.comp.games_count || 0) - (a.comp.games_count || 0);
      })
      .slice(0, 5);
  }, [metaComps, craftableItems, bench, itemTelemetryMap]);

  return (
    <div className="space-y-4">
      {/* ── Single-Row Header (py-3) ───────────────────────────────────────── */}
      <div className="surface-card-flat px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

        {/* Sub-tab switcher (?tab=flex|encyclopedia) — Solid Warm Gold on active view toggle */}
        <div className="flex items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-full p-1 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleTabChange('flex')}
            aria-pressed={activeTab === 'flex'}
            className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
              activeTab === 'flex'
                ? 'btn-gold-solid'
                : 'font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Package size={12} />
            {isEn ? 'Item Flex' : 'Xoay Bài Theo Đồ'}
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('encyclopedia')}
            aria-pressed={activeTab === 'encyclopedia'}
            className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
              activeTab === 'encyclopedia'
                ? 'btn-gold-solid'
                : 'font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
