'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Info,
  LayoutGrid,
  Lock,
  Search,
  Table2,
  Unlock,
  X,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import {
  AugmentCategoryKey,
  AugmentStageTag,
  CuratedEntityType,
  ItemFilterCategoryKey,
  TierAugmentRow,
  TierCompRow,
  TierItemRow,
  TierListHubPayload,
  TierListTabKey,
  TierListViewMode,
  TierRank,
  TierTraitRow,
  TierUnitRow,
  TraitCategoryKey,
} from '@/lib/tier-list/tier-data';
import { TierRowBoard } from './TierRowBoard';
import { TierEntityTile } from './TierEntityTile';
import { TierCompTile } from './TierCompTile';
import { TierTelemetryTable } from './TierTelemetryTable';
import {
  AdminQuickTierBar,
  SelectedAdminEntity,
} from './AdminQuickTierBar';

export interface TierListClientHubProps {
  initialData: TierListHubPayload;
}

type CompModeFilter = 'all' | 'spicy' | 'unlock';
type UnitCostFilter = 'all' | 1 | 2 | 3 | 4 | 5 | 7;

const VALID_TABS = new Set<TierListTabKey>([
  'comps',
  'units',
  'items',
  'traits',
  'augments',
]);

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ACTIVE_PILL_CLASS = 'btn-gold-solid border-transparent';
const INACTIVE_PILL_CLASS =
  'rounded-full border-transparent font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[color-mix(in_srgb,var(--bg-elevated)_65%,transparent)]';

const UNIT_COST_PILLS: readonly UnitCostFilter[] = ['all', 1, 2, 3, 4, 5, 7];
const AUGMENT_STAGE_PILLS: readonly ('all' | AugmentStageTag)[] = [
  'all',
  '2-1',
  '3-2',
  '4-2',
];

function parseTabParam(raw: string | null): TierListTabKey {
  if (!raw) return 'comps';
  if (raw === 'champions') return 'units';
  return VALID_TABS.has(raw as TierListTabKey)
    ? (raw as TierListTabKey)
    : 'comps';
}

function parseViewParam(raw: string | null): TierListViewMode {
  return raw === 'table' ? 'table' : 'grid';
}

function foldForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function matchesSearch(haystackParts: Array<string | null | undefined>, foldedQuery: string): boolean {
  if (!foldedQuery) return true;
  const joined = haystackParts.filter(Boolean).join(' ');
  return foldForSearch(joined).includes(foldedQuery);
}

function makeOverrideKey(entityType: CuratedEntityType, id: string): string {
  return `${entityType}:${id}`;
}

function groupByTier<T extends { tier: TierRank }>(
  items: T[]
): Record<TierRank, T[]> {
  const groups: Record<TierRank, T[]> = {
    S: [],
    A: [],
    B: [],
    C: [],
    D: [],
  };
  for (const item of items) {
    groups[item.tier]?.push(item);
  }
  return groups;
}

function formatHubLastUpdated(
  iso: string | null,
  language: 'vi' | 'en',
  isMounted: boolean
): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return null;
  const d = new Date(parsed);
  if (!isMounted) {
    const day = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${day}/${month}`;
  }
  const diffMinutes = Math.max(0, Math.floor((Date.now() - parsed) / 60000));
  if (diffMinutes < 60) {
    return language === 'vi' ? `${Math.max(1, diffMinutes)} phút trước` : `${Math.max(1, diffMinutes)}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return language === 'vi' ? `${diffHours} giờ trước` : `${diffHours}h ago`;
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export const TierListClientHub: React.FC<TierListClientHubProps> = ({
  initialData,
}) => {
  const { language, fontScale, fontFamily, isMounted } = usePreferences();
  const tooltipCtx = useOptionalEntityTooltip();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Hydrate global 60fps tooltip context on mount / payload refresh
  useEffect(() => {
    tooltipCtx?.syncStaticData(
      initialData.staticEntities,
      initialData.entityTelemetry
    );
  }, [tooltipCtx, initialData.staticEntities, initialData.entityTelemetry]);

  // URL-synced Tab & View state with immediate local feedback
  const [activeTab, setActiveTab] = useState<TierListTabKey>(() =>
    parseTabParam(searchParams.get('tab'))
  );
  const [viewMode, setViewMode] = useState<TierListViewMode>(() =>
    parseViewParam(searchParams.get('view'))
  );

  useEffect(() => {
    setActiveTab(parseTabParam(searchParams.get('tab')));
    setViewMode(parseViewParam(searchParams.get('view')));
  }, [searchParams]);

  const updateUrlParams = useCallback(
    (nextTab: TierListTabKey, nextView: TierListViewMode) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', nextTab);
      params.set('view', nextView);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Search & per-tab sub-filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [compModeFilter, setCompModeFilter] = useState<CompModeFilter>('all');
  const [unitCostFilter, setUnitCostFilter] = useState<UnitCostFilter>('all');
  const [unitUnlockOnly, setUnitUnlockOnly] = useState<boolean>(false);
  const [unitTraitFilter, setUnitTraitFilter] = useState<string>('all');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<
    'all' | ItemFilterCategoryKey
  >('all');
  const [traitTypeFilter, setTraitTypeFilter] = useState<
    'all' | TraitCategoryKey
  >('all');
  const [augmentStageFilter, setAugmentStageFilter] = useState<
    'all' | AugmentStageTag
  >('all');
  const [augmentCategoryFilter, setAugmentCategoryFilter] = useState<
    'all' | AugmentCategoryKey
  >('all');

  // Admin quick curation mode & optimistic tier overrides
  const [adminMode, setAdminMode] = useState<boolean>(false);
  const [selectedAdminEntity, setSelectedAdminEntity] =
    useState<SelectedAdminEntity | null>(null);
  const [tierOverrides, setTierOverrides] = useState<Record<string, TierRank>>(
    {}
  );

  // Gliding 2D golden tab indicator (handles desktop single-row + mobile 2-col wrapping)
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<
    Partial<Record<TierListTabKey, HTMLButtonElement | null>>
  >({});
  const [tabIndicator, setTabIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    visible: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, visible: false });
  const [canAnimateTabIndicator, setCanAnimateTabIndicator] = useState(false);

  const measureTabIndicator = useCallback(() => {
    const activeEl = tabButtonRefs.current[activeTab];
    if (!activeEl) {
      setTabIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const rawWidth = activeEl.offsetWidth;
    const rawHeight = activeEl.offsetHeight;
    const inset = Math.min(10, Math.floor(rawWidth * 0.12));
    const nextLeft = activeEl.offsetLeft + inset;
    const nextWidth = Math.max(0, rawWidth - inset * 2);
    const nextTop = activeEl.offsetTop + rawHeight - 2.5;
    const nextVisible = nextWidth > 0 && rawHeight > 0;

    setTabIndicator((prev) => {
      if (
        prev.left === nextLeft &&
        prev.top === nextTop &&
        prev.width === nextWidth &&
        prev.height === rawHeight &&
        prev.visible === nextVisible
      ) {
        return prev;
      }
      return {
        left: nextLeft,
        top: nextTop,
        width: nextWidth,
        height: rawHeight,
        visible: nextVisible,
      };
    });
  }, [activeTab]);

  useIsomorphicLayoutEffect(() => {
    measureTabIndicator();
  }, [measureTabIndicator, language, fontScale, fontFamily]);

  useEffect(() => {
    if (!tabIndicator.visible || canAnimateTabIndicator) return;
    const rafId = requestAnimationFrame(() => {
      setCanAnimateTabIndicator(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [tabIndicator.visible, canAnimateTabIndicator]);

  useEffect(() => {
    let cancelled = false;

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (!cancelled) measureTabIndicator();
          })
        : null;

    if (observer) {
      if (tabListRef.current) observer.observe(tabListRef.current);
      VALID_TABS.forEach((tabKey) => {
        const btn = tabButtonRefs.current[tabKey];
        if (btn) observer.observe(btn);
      });
    }

    const handleResize = () => measureTabIndicator();
    window.addEventListener('resize', handleResize);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureTabIndicator();
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [measureTabIndicator]);

  const handleTabChange = useCallback(
    (nextTab: TierListTabKey) => {
      setActiveTab(nextTab);
      setSelectedAdminEntity(null);
      updateUrlParams(nextTab, viewMode);
    },
    [updateUrlParams, viewMode]
  );

  const handleViewChange = useCallback(
    (nextView: TierListViewMode) => {
      setViewMode(nextView);
      updateUrlParams(activeTab, nextView);
    },
    [activeTab, updateUrlParams]
  );

  const handleToggleAdminMode = useCallback(() => {
    setAdminMode((prev) => {
      if (prev) setSelectedAdminEntity(null);
      return !prev;
    });
  }, []);

  const handleTierUpdated = useCallback(
    (entityType: CuratedEntityType, entityId: string, newTier: TierRank) => {
      const key = makeOverrideKey(entityType, entityId);
      setTierOverrides((prev) => ({ ...prev, [key]: newTier }));
      setSelectedAdminEntity((prev) =>
        prev && prev.entityType === entityType && prev.id === entityId
          ? { ...prev, currentTier: newTier }
          : prev
      );
    },
    []
  );

  const handleAdminSelect = useCallback(
    (
      entityType: CuratedEntityType,
      id: string,
      name: string,
      currentTier: TierRank
    ) => {
      setSelectedAdminEntity({ entityType, id, name, currentTier });
    },
    []
  );

  // Apply optimistic Admin tier overrides across all 5 datasets
  const effectiveComps = useMemo<TierCompRow[]>(() => {
    return initialData.comps.map((c) => {
      const override = tierOverrides[makeOverrideKey('comp', c.id)];
      return override ? { ...c, tier: override, isCurated: true } : c;
    });
  }, [initialData.comps, tierOverrides]);

  const effectiveUnits = useMemo<TierUnitRow[]>(() => {
    return initialData.units.map((u) => {
      const override = tierOverrides[makeOverrideKey('unit', u.id)];
      return override ? { ...u, tier: override, isCurated: true } : u;
    });
  }, [initialData.units, tierOverrides]);

  const effectiveItems = useMemo<TierItemRow[]>(() => {
    return initialData.items.map((it) => {
      const override = tierOverrides[makeOverrideKey('item', it.id)];
      return override ? { ...it, tier: override, isCurated: true } : it;
    });
  }, [initialData.items, tierOverrides]);

  const effectiveTraits = useMemo<TierTraitRow[]>(() => {
    return initialData.traits.map((tr) => {
      const override = tierOverrides[makeOverrideKey('trait', tr.id)];
      return override ? { ...tr, tier: override, isCurated: true } : tr;
    });
  }, [initialData.traits, tierOverrides]);

  const effectiveAugments = useMemo<TierAugmentRow[]>(() => {
    return initialData.augments.map((aug) => {
      const override = tierOverrides[makeOverrideKey('augment', aug.id)];
      return override ? { ...aug, tier: override, isCurated: true } : aug;
    });
  }, [initialData.augments, tierOverrides]);

  const foldedQuery = useMemo(() => foldForSearch(searchQuery), [searchQuery]);

  // Selected trait metadata for accurate VI/EN/ID unit trait filtering
  const selectedTraitEntry = useMemo(() => {
    if (unitTraitFilter === 'all') return null;
    return (
      initialData.availableTraits.find((tr) => tr.id === unitTraitFilter) ?? null
    );
  }, [initialData.availableTraits, unitTraitFilter]);

  // Filtered datasets
  const filteredComps = useMemo<TierCompRow[]>(() => {
    return effectiveComps.filter((c) => {
      if (compModeFilter === 'spicy' && !c.isSpicy) return false;
      if (
        compModeFilter === 'unlock' &&
        c.unlockCount <= 0 &&
        !c.unlockChainTagVi &&
        !c.unlockChainTagEn
      ) {
        return false;
      }
      if (!foldedQuery) return true;
      const unitNames = c.coreUnits.flatMap((u) => [
        u.nameVi,
        u.nameEn,
        u.championId,
      ]);
      const traitNames = c.coreTraits.flatMap((t) => [
        t.nameVi,
        t.nameEn,
        t.traitId,
      ]);
      return matchesSearch(
        [
          c.nameVi,
          c.nameEn,
          c.playstyle,
          c.unlockChainTagVi,
          c.unlockChainTagEn,
          ...unitNames,
          ...traitNames,
        ],
        foldedQuery
      );
    });
  }, [effectiveComps, compModeFilter, foldedQuery]);

  const filteredUnits = useMemo<TierUnitRow[]>(() => {
    return effectiveUnits.filter((u) => {
      if (unitCostFilter !== 'all' && u.cost !== unitCostFilter) return false;
      if (unitUnlockOnly && !u.isLocked) return false;
      if (selectedTraitEntry) {
        const targets = new Set([
          foldForSearch(selectedTraitEntry.id),
          foldForSearch(selectedTraitEntry.nameVi),
          foldForSearch(selectedTraitEntry.nameEn),
        ]);
        const unitTraitTokens = [...u.traitsVi, ...u.traitsEn].map(foldForSearch);
        if (!unitTraitTokens.some((token) => targets.has(token))) {
          return false;
        }
      }
      if (!foldedQuery) return true;
      return matchesSearch(
        [
          u.nameVi,
          u.nameEn,
          u.id,
          u.unlockConditionVi,
          u.unlockConditionEn,
          ...u.traitsVi,
          ...u.traitsEn,
        ],
        foldedQuery
      );
    });
  }, [
    effectiveUnits,
    unitCostFilter,
    unitUnlockOnly,
    selectedTraitEntry,
    foldedQuery,
  ]);

  const filteredItems = useMemo<TierItemRow[]>(() => {
    return effectiveItems.filter((it) => {
      if (
        itemCategoryFilter !== 'all' &&
        it.filterCategory !== itemCategoryFilter
      ) {
        return false;
      }
      if (!foldedQuery) return true;
      const recipeNames = it.recipeIcons.flatMap((r) => [r.nameVi, r.nameEn]);
      return matchesSearch(
        [it.nameVi, it.nameEn, it.id, it.descVi, it.descEn, ...recipeNames],
        foldedQuery
      );
    });
  }, [effectiveItems, itemCategoryFilter, foldedQuery]);

  const filteredTraits = useMemo<TierTraitRow[]>(() => {
    return effectiveTraits.filter((tr) => {
      if (traitTypeFilter !== 'all' && tr.traitType !== traitTypeFilter) {
        return false;
      }
      if (!foldedQuery) return true;
      return matchesSearch(
        [tr.nameVi, tr.nameEn, tr.id, tr.descVi, tr.descEn],
        foldedQuery
      );
    });
  }, [effectiveTraits, traitTypeFilter, foldedQuery]);

  const filteredAugments = useMemo<TierAugmentRow[]>(() => {
    return effectiveAugments.filter((aug) => {
      if (
        augmentStageFilter !== 'all' &&
        !aug.stages.includes(augmentStageFilter)
      ) {
        return false;
      }
      if (augmentCategoryFilter !== 'all') {
        if (augmentCategoryFilter === 'prismatic_quest') {
          if (aug.category !== 'prismatic_quest' && !aug.isPrismaticQuest) {
            return false;
          }
        } else if (augmentCategoryFilter === 'hero_augment') {
          if (aug.category !== 'hero_augment' && !aug.isHeroAugment) {
            return false;
          }
        } else if (aug.category !== augmentCategoryFilter) {
          return false;
        }
      }
      if (!foldedQuery) return true;
      return matchesSearch(
        [
          aug.nameVi,
          aug.nameEn,
          aug.id,
          aug.shortEffectVi,
          aug.shortEffectEn,
          aug.notesVi,
          aug.notesEn,
        ],
        foldedQuery
      );
    });
  }, [
    effectiveAugments,
    augmentStageFilter,
    augmentCategoryFilter,
    foldedQuery,
  ]);

  // Grouped swimlanes for Grid mode
  const groupedComps = useMemo(() => groupByTier(filteredComps), [filteredComps]);
  const groupedUnits = useMemo(() => groupByTier(filteredUnits), [filteredUnits]);
  const groupedItems = useMemo(() => groupByTier(filteredItems), [filteredItems]);
  const groupedTraits = useMemo(
    () => groupByTier(filteredTraits),
    [filteredTraits]
  );
  const groupedAugments = useMemo(
    () => groupByTier(filteredAugments),
    [filteredAugments]
  );

  // Active tab counts & honest live-vs-PBE telemetry status
  const { filteredCount, totalCount, isActiveTabLive } = useMemo(() => {
    switch (activeTab) {
      case 'comps':
        return {
          filteredCount: filteredComps.length,
          totalCount: effectiveComps.length,
          isActiveTabLive: effectiveComps.some(
            (c) => c.dataSource === 'live_telemetry'
          ),
        };
      case 'units':
        return {
          filteredCount: filteredUnits.length,
          totalCount: effectiveUnits.length,
          isActiveTabLive: initialData.telemetryCoverage.hasLiveUnitTelemetry,
        };
      case 'items':
        return {
          filteredCount: filteredItems.length,
          totalCount: effectiveItems.length,
          isActiveTabLive: initialData.telemetryCoverage.hasLiveItemTelemetry,
        };
      case 'traits':
        return {
          filteredCount: filteredTraits.length,
          totalCount: effectiveTraits.length,
          isActiveTabLive: initialData.telemetryCoverage.hasLiveTraitTelemetry,
        };
      case 'augments':
        return {
          filteredCount: filteredAugments.length,
          totalCount: effectiveAugments.length,
          isActiveTabLive: false, // Riot Match-v1 omits public augment stats
        };
    }
  }, [
    activeTab,
    filteredComps.length,
    effectiveComps,
    filteredUnits.length,
    effectiveUnits.length,
    filteredItems.length,
    effectiveItems.length,
    filteredTraits.length,
    effectiveTraits.length,
    filteredAugments.length,
    effectiveAugments.length,
    initialData.telemetryCoverage,
  ]);

  const tabItems: Array<{
    key: TierListTabKey;
    labelVi: string;
    labelEn: string;
    count: number;
  }> = useMemo(
    () => [
      {
        key: 'comps',
        labelVi: 'Đội Hình',
        labelEn: 'Comps',
        count: effectiveComps.length,
      },
      {
        key: 'units',
        labelVi: 'Tướng',
        labelEn: 'Units',
        count: effectiveUnits.length,
      },
      {
        key: 'items',
        labelVi: 'Trang Bị & Ấn',
        labelEn: 'Items & Emblems',
        count: effectiveItems.length,
      },
      {
        key: 'traits',
        labelVi: 'Tộc Hệ',
        labelEn: 'Traits',
        count: effectiveTraits.length,
      },
      {
        key: 'augments',
        labelVi: 'Lõi Nâng Cấp',
        labelEn: 'Augments',
        count: effectiveAugments.length,
      },
    ],
    [
      effectiveComps.length,
      effectiveUnits.length,
      effectiveItems.length,
      effectiveTraits.length,
      effectiveAugments.length,
    ]
  );

  const allLabel = language === 'vi' ? 'Tất Cả' : 'All';
  const isLiveCrawlerActive =
    initialData.dataSource === 'live_crawler' &&
    isActiveTabLive &&
    initialData.processedMatchesCount > 0;
  const formattedUpdated = formatHubLastUpdated(
    initialData.lastUpdated,
    language,
    isMounted
  );

  return (
    <div className="space-y-3">
      {/* 1. Compact Single-Row Header */}
      <header className="surface-card px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            {language === 'vi'
              ? `Bảng Xếp Hạng Mùa ${initialData.setNumber}`
              : `Set ${initialData.setNumber} Tier List`}
          </h1>

          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
            {initialData.patchLabel}
          </span>

          <span
            className="inline-flex items-center justify-center min-w-[92px] px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold whitespace-nowrap"
            style={
              isLiveCrawlerActive
                ? {
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor:
                      'color-mix(in srgb, var(--accent-primary) 35%, transparent)',
                  }
                : {
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--bg-slot)',
                    borderColor: 'var(--border-subtle)',
                  }
            }
          >
            {isLiveCrawlerActive ? 'Live' : 'PBE Curated'}
          </span>

          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {isLiveCrawlerActive ? (
              <span className="whitespace-nowrap">
                <span className="font-semibold text-[var(--text-primary)]">
                  {initialData.processedMatchesCount.toLocaleString('en-US')}
                </span>{' '}
                {language === 'vi' ? 'trận phân tích' : 'games analyzed'}
              </span>
            ) : activeTab === 'comps' ? (
              <span className="whitespace-nowrap">
                <span className="font-semibold text-[var(--text-primary)]">
                  {effectiveComps.length}
                </span>{' '}
                {language === 'vi' ? 'giáo án tuyển chọn' : 'editorial comps'}
              </span>
            ) : null}

            {formattedUpdated && (
              <>
                {(isLiveCrawlerActive || activeTab === 'comps') && (
                  <span aria-hidden="true">·</span>
                )}
                <span className="whitespace-nowrap">
                  {language === 'vi' ? 'Cập nhật' : 'Updated'}{' '}
                  <span className="font-semibold text-[var(--text-secondary)]">
                    {formattedUpdated}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span
            className="text-xs font-mono font-semibold text-[var(--text-secondary)] tabular-nums min-w-[64px] text-right"
            aria-live="polite"
          >
            {filteredCount}/{totalCount}
          </span>

          <button
            type="button"
            onClick={handleToggleAdminMode}
            aria-pressed={adminMode}
            title={
              language === 'vi'
                ? 'Bật/tắt chế độ Admin xếp hạng'
                : 'Toggle Admin tier curation'
            }
            aria-label={
              language === 'vi'
                ? 'Bật/tắt chế độ Admin xếp hạng'
                : 'Toggle Admin tier curation'
            }
            className="inline-flex items-center justify-center w-7 h-7 rounded-[8px] border transition-all duration-150 active:scale-[0.97]"
            style={
              adminMode
                ? {
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor:
                      'color-mix(in srgb, var(--accent-primary) 45%, transparent)',
                  }
                : {
                    color: 'var(--text-muted)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }
            }
          >
            {adminMode ? (
              <Unlock className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </header>

      {/* Discreet Admin Curation Bar */}
      {adminMode && (
        <AdminQuickTierBar
          setId={initialData.activeSetId}
          language={language}
          selectedEntity={selectedAdminEntity}
          onTierUpdated={handleTierUpdated}
          onClearSelection={() => setSelectedAdminEntity(null)}
          onClose={() => {
            setAdminMode(false);
            setSelectedAdminEntity(null);
          }}
        />
      )}

      {/* 2. Strict 2-Row Control Bar: Row 1 (5 Full-Width Tabs) + Row 2 (Sub-Filters, View Switcher & Instant Search) */}
      <section
        className="surface-card p-3 space-y-2.5"
        aria-label={
          language === 'vi'
            ? 'Điều hướng và bộ lọc bảng xếp hạng'
            : 'Tier list controls and filters'
        }
      >
        {/* Row 1: Locked Full-Width 5-Tab Navigation (Zero horizontal scroll, zero clipping) */}
        <div
          ref={tabListRef}
          role="tablist"
          aria-label={
            language === 'vi' ? 'Danh mục xếp hạng' : 'Tier list categories'
          }
          className="relative grid grid-cols-2 sm:flex sm:flex-wrap md:flex-nowrap items-stretch gap-1 w-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-[10px] p-1"
        >
          {/* Gliding & Glowing Golden Active Tab Indicator */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 z-10 h-[2.5px] rounded-full bg-[var(--accent-gold)] motion-reduce:transition-none ${
              canAnimateTabIndicator
                ? 'transition-[transform,width,opacity] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                : 'transition-none'
            }`}
            style={{
              transform: `translate3d(${tabIndicator.left}px, ${tabIndicator.top}px, 0)`,
              width: `${tabIndicator.width}px`,
              opacity: tabIndicator.visible ? 1 : 0,
              boxShadow: 'var(--accent-gold-glow)',
            }}
          />

          {tabItems.map((tab, idx) => {
            const isActive = activeTab === tab.key;
            const label = language === 'vi' ? tab.labelVi : tab.labelEn;

            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabButtonRefs.current[tab.key] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(tab.key)}
                className={`relative inline-flex items-center justify-center gap-2 sm:flex-auto min-w-0 px-3 sm:px-4 py-2 rounded-[8px] text-xs font-semibold border transition-all duration-200 active:scale-[0.985] ${
                  idx === tabItems.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[color-mix(in_srgb,var(--bg-elevated)_65%,transparent)]'
                }`}
                style={
                  isActive
                    ? {
                        borderColor:
                          'color-mix(in srgb, var(--accent-gold) 45%, var(--border-strong))',
                        boxShadow:
                          'inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 0 0 1px color-mix(in srgb, var(--accent-gold) 18%, transparent), 0 4px 12px -4px color-mix(in srgb, var(--accent-gold) 24%, transparent)',
                      }
                    : undefined
                }
              >
                <span className="truncate">{label}</span>
                <span
                  className="px-1.5 py-0.5 rounded-[6px] text-[10px] font-mono tabular-nums shrink-0 leading-none border"
                  style={
                    isActive
                      ? {
                          color: 'var(--accent-primary)',
                          backgroundColor: 'var(--accent-subtle)',
                          borderColor:
                            'color-mix(in srgb, var(--accent-primary) 30%, transparent)',
                        }
                      : {
                          color: 'var(--text-muted)',
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'transparent',
                        }
                  }
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Contextual Sub-Filters (Left) + View Switcher & Instant Search (Right) */}
        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-col gap-2">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            {/* Left: Contextual Sub-Filters per Tab */}
            <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
              {activeTab === 'comps' && (
                <div
                  className="inline-flex flex-wrap items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-2xl sm:rounded-full p-0.5"
                  role="group"
                  aria-label={
                    language === 'vi' ? 'Lọc chế độ đội hình' : 'Comp mode filters'
                  }
                >
                  {(
                    [
                      {
                        key: 'all',
                        labelVi: 'Tất Cả',
                        labelEn: 'All',
                        hasLock: false,
                      },
                      {
                        key: 'spicy',
                        labelVi: 'Bài Dị',
                        labelEn: 'Spicy',
                        hasLock: false,
                      },
                      {
                        key: 'unlock',
                        labelVi: 'Có Tướng Mở Khóa',
                        labelEn: 'Unlockable Chains',
                        hasLock: true,
                      },
                    ] as const
                  ).map((pill) => {
                    const active = compModeFilter === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCompModeFilter(pill.key)}
                        style={
                          active
                            ? { boxShadow: 'var(--accent-gold-glow)' }
                            : undefined
                        }
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                          active ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS
                        }`}
                      >
                        {pill.hasLock && (
                          <Lock
                            className={`w-3 h-3 shrink-0 ${
                              active
                                ? 'text-[var(--accent-gold-text)]'
                                : 'text-[var(--tier-a)]'
                            }`}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">
                          {language === 'vi' ? pill.labelVi : pill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'units' && (
                <>
                  {/* Cost Pills: All, 1g..5g, 7g */}
                  <div
                    className="inline-flex flex-wrap items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-2xl sm:rounded-full p-0.5"
                    role="group"
                    aria-label={
                      language === 'vi' ? 'Lọc giá tướng' : 'Filter by unit cost'
                    }
                  >
                    {UNIT_COST_PILLS.map((cost) => {
                      const active = unitCostFilter === cost;
                      return (
                        <button
                          key={String(cost)}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setUnitCostFilter(cost)}
                          style={
                            active
                              ? { boxShadow: 'var(--accent-gold-glow)' }
                              : undefined
                          }
                          className={`inline-flex items-center justify-center rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap tabular-nums py-1 ${
                            cost === 'all'
                              ? 'min-w-[54px] px-2.5'
                              : 'min-w-[34px] px-2'
                          } ${active ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS}`}
                        >
                          {cost === 'all' ? allLabel : `${cost}g`}
                        </button>
                      );
                    })}
                  </div>

                  {/* Unlockables Only Toggle */}
                  <button
                    type="button"
                    aria-pressed={unitUnlockOnly}
                    onClick={() => setUnitUnlockOnly((prev) => !prev)}
                    style={
                      unitUnlockOnly
                        ? { boxShadow: 'var(--accent-gold-glow)' }
                        : undefined
                    }
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                      unitUnlockOnly
                        ? ACTIVE_PILL_CLASS
                        : 'border-[var(--border-subtle)] bg-[var(--bg-slot)] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[color-mix(in_srgb,var(--bg-elevated)_65%,transparent)]'
                    }`}
                  >
                    <Lock
                      className={`w-3 h-3 shrink-0 ${
                        unitUnlockOnly
                          ? 'text-[var(--accent-gold-text)]'
                          : 'text-[var(--tier-a)]'
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {language === 'vi' ? 'Chỉ Tướng Mở Khóa' : 'Unlockables Only'}
                    </span>
                  </button>

                  {/* Trait Filter Dropdown */}
                  <select
                    value={unitTraitFilter}
                    onChange={(e) => setUnitTraitFilter(e.target.value)}
                    aria-label={
                      language === 'vi' ? 'Lọc theo tộc hệ' : 'Filter by trait'
                    }
                    className="h-7 w-40 sm:w-44 px-3 rounded-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] truncate transition-colors"
                  >
                    <option value="all">
                      {language === 'vi' ? 'Tất cả Tộc/Hệ' : 'All Traits'}
                    </option>
                    {initialData.availableTraits.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {language === 'en' ? tr.nameEn : tr.nameVi}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {activeTab === 'items' && (
                <div
                  className="inline-flex flex-wrap items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-2xl sm:rounded-full p-0.5"
                  role="group"
                  aria-label={
                    language === 'vi' ? 'Lọc loại trang bị' : 'Filter item categories'
                  }
                >
                  {(
                    [
                      {
                        key: 'all',
                        labelVi: 'Tất Cả',
                        labelEn: 'All',
                      },
                      {
                        key: 'craftable',
                        labelVi: 'Trang Bị Ghép',
                        labelEn: 'Craftable',
                      },
                      {
                        key: 'emblem',
                        labelVi: `Ấn Tộc Hệ Mùa ${initialData.setNumber}`,
                        labelEn: `Set ${initialData.setNumber} Emblems`,
                      },
                      {
                        key: 'artifact',
                        labelVi: 'Tạo Tác',
                        labelEn: 'Artifacts',
                      },
                      {
                        key: 'radiant_special',
                        labelVi: 'Ánh Sáng & Đặc Biệt',
                        labelEn: 'Radiant & Special',
                      },
                    ] as const
                  ).map((pill) => {
                    const active = itemCategoryFilter === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setItemCategoryFilter(pill.key)}
                        style={
                          active
                            ? { boxShadow: 'var(--accent-gold-glow)' }
                            : undefined
                        }
                        className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                          active ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS
                        }`}
                      >
                        <span className="truncate">
                          {language === 'vi' ? pill.labelVi : pill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'traits' && (
                <div
                  className="inline-flex flex-wrap items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-2xl sm:rounded-full p-0.5"
                  role="group"
                  aria-label={
                    language === 'vi' ? 'Lọc nhóm tộc hệ' : 'Filter trait groups'
                  }
                >
                  {(
                    [
                      {
                        key: 'all',
                        labelVi: 'Tất Cả',
                        labelEn: 'All',
                      },
                      {
                        key: 'band',
                        labelVi: '14 Ban Nhạc',
                        labelEn: '14 Bands',
                      },
                      {
                        key: 'solo',
                        labelVi: 'Nghệ Sĩ Solo',
                        labelEn: 'Solo Artists',
                      },
                      {
                        key: 'class',
                        labelVi: '14 Hệ Bổ Trợ',
                        labelEn: '14 Classes',
                      },
                    ] as const
                  ).map((pill) => {
                    const active = traitTypeFilter === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTraitTypeFilter(pill.key)}
                        style={
                          active
                            ? { boxShadow: 'var(--accent-gold-glow)' }
                            : undefined
                        }
                        className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                          active ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS
                        }`}
                      >
                        <span className="truncate">
                          {language === 'vi' ? pill.labelVi : pill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'augments' && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Stage Pills */}
                  <div
                    className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-full p-0.5"
                    role="group"
                    aria-label={
                      language === 'vi'
                        ? 'Lọc theo vòng chọn lõi'
                        : 'Filter by augment stage'
                    }
                  >
                    {AUGMENT_STAGE_PILLS.map((stage) => {
                      const active = augmentStageFilter === stage;
                      return (
                        <button
                          key={stage}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setAugmentStageFilter(stage)}
                          style={
                            active
                              ? { boxShadow: 'var(--accent-gold-glow)' }
                              : undefined
                          }
                          className={`inline-flex items-center justify-center rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap tabular-nums py-1 ${
                            stage === 'all'
                              ? 'min-w-[54px] px-2.5'
                              : 'min-w-[42px] px-2.5'
                          } ${active ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS}`}
                        >
                          {stage === 'all' ? allLabel : stage}
                        </button>
                      );
                    })}
                  </div>

                  {/* Augment Type Pills */}
                  <div
                    className="inline-flex flex-wrap items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-2xl sm:rounded-full p-0.5"
                    role="group"
                    aria-label={
                      language === 'vi'
                        ? 'Lọc bậc và loại lõi'
                        : 'Filter by augment type'
                    }
                  >
                    {(
                      [
                        {
                          key: 'all',
                          labelVi: 'Tất Cả',
                          labelEn: 'All',
                        },
                        {
                          key: 'silver',
                          labelVi: 'Bạc',
                          labelEn: 'Silver',
                        },
                        {
                          key: 'gold',
                          labelVi: 'Vàng',
                          labelEn: 'Gold',
                        },
                        {
                          key: 'prismatic',
                          labelVi: 'Kim Cương',
                          labelEn: 'Prismatic',
                        },
                        {
                          key: 'prismatic_quest',
                          labelVi: 'Nhiệm Vụ Kim Cương',
                          labelEn: 'Prismatic Quest',
                        },
                        {
                          key: 'hero_augment',
                          labelVi: 'Lõi Anh Hùng',
                          labelEn: 'Hero Augment',
                        },
                      ] as const
                    ).map((pill) => {
                      const active = augmentCategoryFilter === pill.key;
                      return (
                        <button
                          key={pill.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setAugmentCategoryFilter(pill.key)}
                          style={
                            active
                              ? { boxShadow: 'var(--accent-gold-glow)' }
                              : undefined
                          }
                          className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                            active ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS
                          }`}
                        >
                          <span className="truncate">
                            {language === 'vi' ? pill.labelVi : pill.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: View Switcher (Lưới S-D | Bảng Số Liệu) + Instant Search */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 w-full lg:w-auto justify-between sm:justify-end">
              {/* View Switcher */}
              <div
                role="group"
                aria-label={
                  language === 'vi' ? 'Chế độ hiển thị' : 'Display mode'
                }
                className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-full p-0.5 shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => handleViewChange('grid')}
                  style={
                    viewMode === 'grid'
                      ? { boxShadow: 'var(--accent-gold-glow)' }
                      : undefined
                  }
                  className={`inline-flex items-center justify-center gap-1.5 min-w-[94px] px-3 py-1.5 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                    viewMode === 'grid' ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">
                    {language === 'vi' ? 'Lưới S-D' : 'S-D Grid'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => handleViewChange('table')}
                  style={
                    viewMode === 'table'
                      ? { boxShadow: 'var(--accent-gold-glow)' }
                      : undefined
                  }
                  className={`inline-flex items-center justify-center gap-1.5 min-w-[110px] px-3 py-1.5 rounded-full text-[11px] border transition-all duration-150 whitespace-nowrap ${
                    viewMode === 'table' ? ACTIVE_PILL_CLASS : INACTIVE_PILL_CLASS
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">
                    {language === 'vi' ? 'Bảng Số Liệu' : 'Data Table'}
                  </span>
                </button>
              </div>

              {/* Instant Accent-Folded Search */}
              <div className="relative flex-1 min-w-[180px] sm:w-56 xl:w-60 sm:flex-initial">
                <Search
                  className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    language === 'vi'
                      ? 'Tìm tên, tộc hệ, hiệu ứng...'
                      : 'Search name, trait, effect...'
                  }
                  aria-label={
                    language === 'vi' ? 'Tìm kiếm nhanh' : 'Instant search'
                  }
                  className="w-full h-8 pl-8 pr-7 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-[6px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    <X className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Honest 1-line curated note (ZERO fake winrates) */}
          {activeTab === 'augments' && (
            <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] leading-snug">
              <Info
                className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">
                {language === 'vi'
                  ? 'Riot Match-v1 không công khai tỉ lệ thắng Lõi Nâng Cấp; bậc S–D được tuyển chọn & đồng bộ trực tiếp với công cụ W3.'
                  : 'Riot Match-v1 omits public augment stats; S–D tiers are curated & synced directly with W3.'}
              </span>
            </p>
          )}
        </div>
      </section>

      {/* 3. Main Content: S-D Swimlane Grid OR Data Table */}
      {viewMode === 'grid' ? (
        <>
          {activeTab === 'comps' && (
            <TierRowBoard
              groupedItems={groupedComps}
              language={language}
              emptyMessageVi="Không có đội hình nào ở bậc này."
              emptyMessageEn="No compositions in this tier."
              trackClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start"
              renderItem={(comp) => {
                const displayName =
                  language === 'en' ? comp.nameEn : comp.nameVi;
                return (
                  <TierCompTile
                    key={comp.id}
                    comp={comp}
                    language={language}
                    adminMode={adminMode}
                    isSelectedForAdmin={
                      selectedAdminEntity?.entityType === 'comp' &&
                      selectedAdminEntity.id === comp.id
                    }
                    onAdminSelect={() =>
                      handleAdminSelect('comp', comp.id, displayName, comp.tier)
                    }
                  />
                );
              }}
            />
          )}

          {activeTab === 'units' && (
            <TierRowBoard
              groupedItems={groupedUnits}
              language={language}
              emptyMessageVi="Không có tướng nào ở bậc này."
              emptyMessageEn="No units in this tier."
              renderItem={(unit) => {
                const displayName =
                  language === 'en' ? unit.nameEn : unit.nameVi;
                return (
                  <TierEntityTile
                    key={unit.id}
                    entityType="unit"
                    item={unit}
                    language={language}
                    adminMode={adminMode}
                    isSelectedForAdmin={
                      selectedAdminEntity?.entityType === 'unit' &&
                      selectedAdminEntity.id === unit.id
                    }
                    onAdminSelect={() =>
                      handleAdminSelect('unit', unit.id, displayName, unit.tier)
                    }
                  />
                );
              }}
            />
          )}

          {activeTab === 'items' && (
            <TierRowBoard
              groupedItems={groupedItems}
              language={language}
              emptyMessageVi="Không có trang bị nào ở bậc này."
              emptyMessageEn="No items in this tier."
              renderItem={(item) => {
                const displayName =
                  language === 'en' ? item.nameEn : item.nameVi;
                return (
                  <TierEntityTile
                    key={item.id}
                    entityType="item"
                    item={item}
                    language={language}
                    adminMode={adminMode}
                    isSelectedForAdmin={
                      selectedAdminEntity?.entityType === 'item' &&
                      selectedAdminEntity.id === item.id
                    }
                    onAdminSelect={() =>
                      handleAdminSelect('item', item.id, displayName, item.tier)
                    }
                  />
                );
              }}
            />
          )}

          {activeTab === 'traits' && (
            <TierRowBoard
              groupedItems={groupedTraits}
              language={language}
              emptyMessageVi="Không có tộc hệ nào ở bậc này."
              emptyMessageEn="No traits in this tier."
              renderItem={(trait) => {
                const displayName =
                  language === 'en' ? trait.nameEn : trait.nameVi;
                return (
                  <TierEntityTile
                    key={trait.id}
                    entityType="trait"
                    item={trait}
                    language={language}
                    adminMode={adminMode}
                    isSelectedForAdmin={
                      selectedAdminEntity?.entityType === 'trait' &&
                      selectedAdminEntity.id === trait.id
                    }
                    onAdminSelect={() =>
                      handleAdminSelect(
                        'trait',
                        trait.id,
                        displayName,
                        trait.tier
                      )
                    }
                  />
                );
              }}
            />
          )}

          {activeTab === 'augments' && (
            <TierRowBoard
              groupedItems={groupedAugments}
              language={language}
              emptyMessageVi="Không có lõi nào ở bậc này."
              emptyMessageEn="No augments in this tier."
              renderItem={(aug) => {
                const displayName = language === 'en' ? aug.nameEn : aug.nameVi;
                return (
                  <TierEntityTile
                    key={aug.id}
                    entityType="augment"
                    item={aug}
                    language={language}
                    adminMode={adminMode}
                    isSelectedForAdmin={
                      selectedAdminEntity?.entityType === 'augment' &&
                      selectedAdminEntity.id === aug.id
                    }
                    onAdminSelect={() =>
                      handleAdminSelect(
                        'augment',
                        aug.id,
                        displayName,
                        aug.tier
                      )
                    }
                  />
                );
              }}
            />
          )}
        </>
      ) : (
        <TierTelemetryTable
          activeTab={activeTab}
          comps={filteredComps}
          units={filteredUnits}
          items={filteredItems}
          traits={filteredTraits}
          augments={filteredAugments}
          language={language}
          adminMode={adminMode}
          selectedEntityId={selectedAdminEntity?.id ?? null}
          onAdminSelect={handleAdminSelect}
        />
      )}
    </div>
  );
};
