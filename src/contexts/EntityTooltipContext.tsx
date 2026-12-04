'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  EntityTelemetry,
  MetaComp,
  StaticEntity,
  TelemetryEntityType,
} from '@/types/tft';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
  normalizeEntitySlug,
  ResolvedItem,
  ResolvedUnit,
  resolveAugment,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { ITEM_ALIASES, normalizeItemKey } from '@/lib/adapters/item-resolver';

// ============================================================================
// 1. CONSTANTS & PUBLIC CONTRACTS
// ============================================================================

export const TOOLTIP_OPEN_DELAY_MS = 70;
export const TOOLTIP_CLOSE_DELAY_MS = 100;
export const TOOLTIP_DEFAULT_GAP = 8;
export const TOOLTIP_DEFAULT_EDGE_PADDING = 12;

export type TooltipEntityType = 'unit' | 'item' | 'trait' | 'augment' | 'info';

export interface CustomTooltipInfoPayload {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  rows: Array<{ label: string; value: string }>;
  note?: string;
}

export interface ActiveTooltipPayload {
  entityType: TooltipEntityType;
  entityId: string;
  activeCount?: number;
  recommendedItemIds?: string[];
  infoData?: CustomTooltipInfoPayload;
  anchorRect: DOMRect;
}

export interface TooltipPosition {
  top: number;
  left: number;
  placement: 'top' | 'bottom';
}

export interface ComputeTooltipPositionParams {
  anchorRect: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right' | 'width' | 'height'>;
  tooltipWidth: number;
  tooltipHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  gap?: number;
  edgePadding?: number;
}

export interface EntityTooltipContextValue {
  activeTooltip: ActiveTooltipPayload | null;
  isVisible: boolean;
  resolverIndex: EntityResolverIndex;
  telemetryMap: Map<string, EntityTelemetry>;
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  getTelemetry: (type: TooltipEntityType, id: string) => EntityTelemetry | null;
  getUnitsByTrait: (traitIdOrName: string) => ResolvedUnit[];
  resolveItemByIconUrl: (iconUrl: string) => ResolvedItem | null;
  openTooltip: (payload: ActiveTooltipPayload) => void;
  closeTooltip: () => void;
  closeImmediately: () => void;
  syncStaticData: (
    entities?: StaticEntity[],
    telemetry?: EntityTelemetry[],
    nextMetaComps?: MetaComp[]
  ) => void;
}

export interface EntityTooltipProviderProps {
  children: React.ReactNode;
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
  metaComps?: MetaComp[];
  activeSetId?: string;
}

// ============================================================================
// 2. PURE VIEWPORT COLLISION ENGINE
// ============================================================================

/**
 * Computes viewport-clamped tooltip coordinates.
 * Prefers `bottom` (`anchorRect.bottom + gap`) when it fits inside `viewportHeight - edgePadding`;
 * otherwise flips to `top` (`anchorRect.top - gap - tooltipHeight`) if `top` fits (`>= edgePadding`)
 * or has more available space than below. Clamps both axes so edge padding is >= `edgePadding` (12px).
 */
export function computeTooltipPosition({
  anchorRect,
  tooltipWidth,
  tooltipHeight,
  viewportWidth,
  viewportHeight,
  gap = TOOLTIP_DEFAULT_GAP,
  edgePadding = TOOLTIP_DEFAULT_EDGE_PADDING,
}: ComputeTooltipPositionParams): TooltipPosition {
  const bottomCandidate = anchorRect.bottom + gap;
  const topCandidate = anchorRect.top - gap - tooltipHeight;

  const bottomFits = bottomCandidate + tooltipHeight <= viewportHeight - edgePadding;
  const topFits = topCandidate >= edgePadding;

  const spaceBelow = viewportHeight - edgePadding - (anchorRect.bottom + gap);
  const spaceAbove = anchorRect.top - gap - edgePadding;

  let placement: 'top' | 'bottom';
  let rawTop: number;

  if (bottomFits) {
    placement = 'bottom';
    rawTop = bottomCandidate;
  } else if (topFits || spaceAbove > spaceBelow) {
    placement = 'top';
    rawTop = topCandidate;
  } else {
    placement = 'bottom';
    rawTop = bottomCandidate;
  }

  const maxTop = Math.max(edgePadding, viewportHeight - tooltipHeight - edgePadding);
  const top = Math.min(Math.max(rawTop, edgePadding), maxTop);

  const idealLeft = anchorRect.left + anchorRect.width / 2 - tooltipWidth / 2;
  const maxLeft = Math.max(edgePadding, viewportWidth - tooltipWidth - edgePadding);
  const left = Math.min(Math.max(idealLeft, edgePadding), maxLeft);

  return { top, left, placement };
}

// ============================================================================
// 3. PURE O(1) TELEMETRY, ITEM-ICON & TRAIT-UNIT INDEX HELPERS
// ============================================================================

function getFilenameKey(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';
  const withoutQuery = trimmed.split('?')[0] || trimmed;
  if (!withoutQuery.includes('/')) return withoutQuery;
  return withoutQuery.split('/').pop() || '';
}

/**
 * Builds an O(1) lookup map keyed by `${type}:${key}` where `key` covers
 * raw `id`, `id.toLowerCase()`, and `normalizeEntitySlug(id, type)`.
 */
export function buildTelemetryMap(
  telemetry?: EntityTelemetry[]
): Map<string, EntityTelemetry> {
  const map = new Map<string, EntityTelemetry>();
  if (!telemetry || telemetry.length === 0) return map;

  for (const row of telemetry) {
    if (!row || !row.id || !row.entity_type) continue;
    const type: TelemetryEntityType = row.entity_type;
    const rawId = row.id.trim();
    if (!rawId) continue;

    map.set(`${type}:${rawId}`, row);
    map.set(`${type}:${rawId.toLowerCase()}`, row);

    const slug = normalizeEntitySlug(rawId, type);
    if (slug) {
      map.set(`${type}:${slug}`, row);
    }

    if (type === 'item') {
      const normItem = normalizeItemKey(rawId);
      if (normItem) {
        map.set(`item:${normItem}`, row);
        const aliased = ITEM_ALIASES[normItem];
        if (aliased && !map.has(`item:${aliased}`)) {
          map.set(`item:${aliased}`, row);
        }
      }
    }
  }

  return map;
}

/**
 * O(1) lookup for Challenger telemetry (`unit` | `item` | `trait` | `augment`).
 * Returns `null` when `id` is empty or no telemetry row matches.
 */
export function lookupTelemetry(
  telemetryMap: Map<string, EntityTelemetry>,
  type: TooltipEntityType,
  id: string,
  resolverIndex?: EntityResolverIndex
): EntityTelemetry | null {
  if (type === 'info' || !id) return null;
  const trimmed = id.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const slug = normalizeEntitySlug(trimmed, type);

  const directHit =
    telemetryMap.get(`${type}:${trimmed}`) ??
    telemetryMap.get(`${type}:${lower}`) ??
    (slug ? telemetryMap.get(`${type}:${slug}`) : undefined);

  if (directHit) return directHit;

  if (type === 'item') {
    const normItem = normalizeItemKey(trimmed);
    const aliased = ITEM_ALIASES[normItem] || ITEM_ALIASES[slug];
    const itemHit =
      (normItem ? telemetryMap.get(`item:${normItem}`) : undefined) ??
      (aliased ? telemetryMap.get(`item:${aliased}`) : undefined);
    if (itemHit) return itemHit;
  }

  if (resolverIndex) {
    let canonicalId: string | undefined;
    if (type === 'unit') {
      canonicalId = resolveUnit(trimmed, { index: resolverIndex })?.id;
    } else if (type === 'item') {
      canonicalId = resolveItem(trimmed, { index: resolverIndex })?.id;
    } else if (type === 'trait') {
      canonicalId = resolveTrait(trimmed, { index: resolverIndex })?.id;
    } else if (type === 'augment') {
      canonicalId = resolveAugment(trimmed, { index: resolverIndex })?.id;
    }

    if (canonicalId) {
      const canonicalSlug = normalizeEntitySlug(canonicalId, type);
      return (
        telemetryMap.get(`${type}:${canonicalId}`) ??
        telemetryMap.get(`${type}:${canonicalId.toLowerCase()}`) ??
        (canonicalSlug ? telemetryMap.get(`${type}:${canonicalSlug}`) : undefined) ??
        null
      );
    }
  }

  return null;
}

function getItemIconPriority(item: ResolvedItem): number {
  const idLower = item.id.toLowerCase();
  switch (item.category) {
    case 'component':
      return 0;
    case 'craftable':
      if (
        idLower.startsWith('tft_item_') &&
        !idLower.includes('support') &&
        !idLower.includes('artifact') &&
        !idLower.includes('radiant')
      ) {
        return 1;
      }
      if (!/^tft\d+_item_/.test(idLower)) {
        return 2;
      }
      return 3;
    case 'emblem':
      return 4;
    case 'artifact':
      return 5;
    case 'radiant':
      return 6;
    case 'support':
      return 7;
    default:
      return 8;
  }
}

/**
 * Builds an O(1) icon-URL-to-item map so legacy `bis_items` or `pos.items`
 * storing `.png` URLs resolve cleanly without extra allocations.
 */
export function buildItemIconUrlMap(
  index: EntityResolverIndex
): Map<string, ResolvedItem> {
  const map = new Map<string, ResolvedItem>();
  const uniqueItems: ResolvedItem[] = [];
  const seenIds = new Set<string>();

  for (const item of index.items.values()) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    uniqueItems.push(item);
  }

  uniqueItems.sort((a, b) => getItemIconPriority(a) - getItemIconPriority(b));

  for (const item of uniqueItems) {
    const iconUrl = item.iconUrl?.trim();
    if (!iconUrl) continue;

    if (!map.has(iconUrl)) {
      map.set(iconUrl, item);
    }
    const lowerUrl = iconUrl.toLowerCase();
    if (!map.has(lowerUrl)) {
      map.set(lowerUrl, item);
    }

    const fileKey = getFilenameKey(iconUrl);
    if (fileKey && !map.has(fileKey)) {
      map.set(fileKey, item);
    }

    const normIcon = normalizeItemKey(iconUrl);
    if (normIcon && !map.has(normIcon)) {
      map.set(normIcon, item);
    }
  }

  return map;
}

/**
 * Resolves a legacy `.png` icon URL (or item slug) into a `ResolvedItem` in O(1).
 */
export function lookupItemByIconUrl(
  iconUrl: string,
  iconUrlMap: Map<string, ResolvedItem>,
  index: EntityResolverIndex
): ResolvedItem | null {
  if (!iconUrl || typeof iconUrl !== 'string') return null;
  const trimmed = iconUrl.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const fileKey = getFilenameKey(trimmed);
  const normIcon = normalizeItemKey(trimmed);

  const direct =
    iconUrlMap.get(trimmed) ??
    iconUrlMap.get(lower) ??
    (fileKey ? iconUrlMap.get(fileKey) : undefined) ??
    (normIcon ? iconUrlMap.get(normIcon) : undefined);

  if (direct) return direct;

  return resolveItem(trimmed, { index });
}

/**
 * Deduplicates `index.units.values()` by `unit.id` once.
 */
export function getDeduplicatedUnits(index: EntityResolverIndex): ResolvedUnit[] {
  const deduped = new Map<string, ResolvedUnit>();
  for (const unit of index.units.values()) {
    if (!deduped.has(unit.id)) {
      deduped.set(unit.id, unit);
    }
  }
  return Array.from(deduped.values());
}

/**
 * Returns deduplicated active-set units belonging to `traitIdOrName`, sorted `1g -> 5g` then name.
 */
export function findUnitsByTrait(
  dedupedUnits: ResolvedUnit[],
  index: EntityResolverIndex,
  traitIdOrName: string
): ResolvedUnit[] {
  if (!traitIdOrName || typeof traitIdOrName !== 'string') return [];
  const trimmed = traitIdOrName.trim();
  if (!trimmed) return [];

  const resolvedTrait = resolveTrait(trimmed, { index });
  const targetNames = new Set<string>([trimmed.toLowerCase()]);
  const targetSlugs = new Set<string>();

  const rawSlug = normalizeEntitySlug(trimmed, 'trait');
  if (rawSlug) targetSlugs.add(rawSlug);

  if (resolvedTrait) {
    targetNames.add(resolvedTrait.id.toLowerCase());
    targetNames.add(resolvedTrait.nameVi.toLowerCase());
    targetNames.add(resolvedTrait.nameEn.toLowerCase());
    const resolvedSlug = normalizeEntitySlug(resolvedTrait.id, 'trait');
    if (resolvedSlug) targetSlugs.add(resolvedSlug);
  }

  const matched: ResolvedUnit[] = [];

  for (const unit of dedupedUnits) {
    const unitTraitTokens = [
      ...unit.traitsVi,
      ...unit.traitsEn,
      ...(unit.entity.traits || []),
    ];

    let isMatch = false;
    for (const token of unitTraitTokens) {
      if (!token) continue;
      const tokenLower = token.trim().toLowerCase();
      if (targetNames.has(tokenLower)) {
        isMatch = true;
        break;
      }
      const tokenSlug = normalizeEntitySlug(token, 'trait');
      if (tokenSlug && targetSlugs.has(tokenSlug)) {
        isMatch = true;
        break;
      }
    }

    if (isMatch) {
      matched.push(unit);
    }
  }

  matched.sort((a, b) => {
    if (a.cost !== b.cost) return a.cost - b.cost;
    return a.nameVi.localeCompare(b.nameVi);
  });

  return matched;
}

// ============================================================================
// 4. REACT CONTEXT & PROVIDER
// ============================================================================

const EntityTooltipContext = createContext<EntityTooltipContextValue | null>(null);

function isSameEntityDataset<T extends { id: string; updated_at?: string }>(
  prev: T[],
  next: T[]
): boolean {
  if (prev === next) return true;
  if (prev.length !== next.length) return false;
  if (prev.length === 0) return true;
  const lastIdx = prev.length - 1;
  return (
    prev[0]?.id === next[0]?.id &&
    prev[lastIdx]?.id === next[lastIdx]?.id &&
    prev[0]?.updated_at === next[0]?.updated_at &&
    prev[lastIdx]?.updated_at === next[lastIdx]?.updated_at
  );
}

function isSameCompDataset(prev: MetaComp[], next: MetaComp[]): boolean {
  if (prev === next) return true;
  if (prev.length !== next.length) return false;
  if (prev.length === 0) return true;
  const lastIdx = prev.length - 1;
  return (
    prev[0]?.comp_signature === next[0]?.comp_signature &&
    prev[lastIdx]?.comp_signature === next[lastIdx]?.comp_signature &&
    prev[0]?.updated_at === next[0]?.updated_at &&
    prev[lastIdx]?.updated_at === next[lastIdx]?.updated_at
  );
}

export const EntityTooltipProvider: React.FC<EntityTooltipProviderProps> = ({
  children,
  staticEntities,
  entityTelemetry,
  metaComps,
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
}) => {
  const [entitiesState, setEntitiesState] = useState<StaticEntity[]>(
    () => staticEntities ?? []
  );
  const [telemetryState, setTelemetryState] = useState<EntityTelemetry[]>(
    () => entityTelemetry ?? []
  );
  const [metaCompsState, setMetaCompsState] = useState<MetaComp[]>(
    () => metaComps ?? []
  );

  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipPayload | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);

  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeTooltipRef = useRef<ActiveTooltipPayload | null>(null);
  const hasPageSyncedEntitiesRef = useRef(false);
  const hasPageSyncedTelemetryRef = useRef(false);
  const hasPageSyncedCompsRef = useRef(false);

  // Sync incoming shell props only when page-level sync hasn't provided richer data
  useEffect(() => {
    if (!hasPageSyncedEntitiesRef.current && staticEntities && staticEntities.length > 0) {
      setEntitiesState((prev) =>
        isSameEntityDataset(prev, staticEntities) ? prev : staticEntities
      );
    }
  }, [staticEntities]);

  useEffect(() => {
    if (!hasPageSyncedTelemetryRef.current && entityTelemetry && entityTelemetry.length > 0) {
      setTelemetryState((prev) =>
        isSameEntityDataset(prev, entityTelemetry) ? prev : entityTelemetry
      );
    }
  }, [entityTelemetry]);

  useEffect(() => {
    if (!hasPageSyncedCompsRef.current && metaComps && metaComps.length > 0) {
      setMetaCompsState((prev) =>
        isSameCompDataset(prev, metaComps) ? prev : metaComps
      );
    }
  }, [metaComps]);

  const syncStaticData = useCallback(
    (
      nextEntities?: StaticEntity[],
      nextTelemetry?: EntityTelemetry[],
      nextMetaComps?: MetaComp[]
    ) => {
      if (nextEntities && nextEntities.length > 0) {
        hasPageSyncedEntitiesRef.current = true;
        setEntitiesState((prev) =>
          isSameEntityDataset(prev, nextEntities) ? prev : nextEntities
        );
      }
      if (nextTelemetry && nextTelemetry.length > 0) {
        hasPageSyncedTelemetryRef.current = true;
        setTelemetryState((prev) =>
          isSameEntityDataset(prev, nextTelemetry) ? prev : nextTelemetry
        );
      }
      if (nextMetaComps && nextMetaComps.length > 0) {
        hasPageSyncedCompsRef.current = true;
        setMetaCompsState((prev) =>
          isSameCompDataset(prev, nextMetaComps) ? prev : nextMetaComps
        );
      }
    },
    []
  );

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openTooltip = useCallback(
    (payload: ActiveTooltipPayload) => {
      // 0ms instant swap if currently open OR during pending close grace period
      if (activeTooltipRef.current !== null || closeTimerRef.current !== null) {
        clearTimers();
        activeTooltipRef.current = payload;
        setActiveTooltip(payload);
        setIsVisible(true);
        return;
      }

      // Currently closed: cancel any stale open timer and apply 70ms open intent delay
      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        activeTooltipRef.current = payload;
        setActiveTooltip(payload);
        setIsVisible(true);
      }, TOOLTIP_OPEN_DELAY_MS);
    },
    [clearTimers]
  );

  const closeTooltip = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }

    if (activeTooltipRef.current === null) {
      return;
    }

    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      activeTooltipRef.current = null;
      setIsVisible(false);
      setActiveTooltip(null);
    }, TOOLTIP_CLOSE_DELAY_MS);
  }, []);

  const closeImmediately = useCallback(() => {
    clearTimers();
    if (activeTooltipRef.current !== null) {
      activeTooltipRef.current = null;
      setIsVisible(false);
      setActiveTooltip(null);
    }
  }, [clearTimers]);

  // Stored anchor positions are invalid after scroll or viewport resize.
  useEffect(() => {
    const handleScroll = () => {
      closeImmediately();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeImmediately();
      }
    };

    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('resize', closeImmediately);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', closeImmediately);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeImmediately]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  // Memoized O(1) indexes
  const resolverIndex = useMemo(
    () => createEntityResolverIndex(entitiesState, activeSetId),
    [entitiesState, activeSetId]
  );

  const dedupedUnits = useMemo(
    () => getDeduplicatedUnits(resolverIndex),
    [resolverIndex]
  );

  const itemIconUrlMap = useMemo(
    () => buildItemIconUrlMap(resolverIndex),
    [resolverIndex]
  );

  const telemetryMap = useMemo(
    () => buildTelemetryMap(telemetryState),
    [telemetryState]
  );

  const staticItems = useMemo(
    () => entitiesState.filter((e) => e.entity_type === 'item'),
    [entitiesState]
  );

  const getTelemetry = useCallback(
    (type: TooltipEntityType, id: string): EntityTelemetry | null =>
      lookupTelemetry(telemetryMap, type, id, resolverIndex),
    [telemetryMap, resolverIndex]
  );

  const getUnitsByTrait = useCallback(
    (traitIdOrName: string): ResolvedUnit[] =>
      findUnitsByTrait(dedupedUnits, resolverIndex, traitIdOrName),
    [dedupedUnits, resolverIndex]
  );

  const resolveItemByIconUrl = useCallback(
    (iconUrl: string): ResolvedItem | null =>
      lookupItemByIconUrl(iconUrl, itemIconUrlMap, resolverIndex),
    [itemIconUrlMap, resolverIndex]
  );

  const value = useMemo<EntityTooltipContextValue>(
    () => ({
      activeTooltip,
      isVisible,
      resolverIndex,
      telemetryMap,
      metaComps: metaCompsState,
      staticItems,
      getTelemetry,
      getUnitsByTrait,
      resolveItemByIconUrl,
      openTooltip,
      closeTooltip,
      closeImmediately,
      syncStaticData,
    }),
    [
      activeTooltip,
      isVisible,
      resolverIndex,
      telemetryMap,
      metaCompsState,
      staticItems,
      getTelemetry,
      getUnitsByTrait,
      resolveItemByIconUrl,
      openTooltip,
      closeTooltip,
      closeImmediately,
      syncStaticData,
    ]
  );

  return (
    <EntityTooltipContext.Provider value={value}>
      {children}
    </EntityTooltipContext.Provider>
  );
};

export function useEntityTooltip(): EntityTooltipContextValue {
  const context = useContext(EntityTooltipContext);
  if (!context) {
    throw new Error('useEntityTooltip must be used within an EntityTooltipProvider');
  }
  return context;
}

export function useOptionalEntityTooltip(): EntityTooltipContextValue | null {
  return useContext(EntityTooltipContext);
}
