'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Info,
  LockOpen,
  Search,
  SquarePen,
  X,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { checkAdminSession } from '@/app/admin/actions';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { CustomSelect } from '@/components/ui/CustomSelect';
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
import { Tabs } from '@/components/ui/Tabs';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClass } from '@/components/ui/Button';
import { Cat } from '@/components/ui/StationArt';
import { CostFilter, type CostFilterValue, filterChipClass } from '@/components/ui/CostFilter';
import { TierRowBoard } from './TierRowBoard';
import { TierEntityTile } from './TierEntityTile';
import { TierCompTile } from './TierCompTile';
import { TierTelemetryTable } from './TierTelemetryTable';
import { formatCount } from '@/lib/utils';
import {
  AdminQuickTierBar,
  SelectedAdminEntity,
} from './AdminQuickTierBar';

export interface TierListClientHubProps {
  initialData: TierListHubPayload;
}

type CompModeFilter = 'all' | 'spicy' | 'unlock';

const VALID_TABS = new Set<TierListTabKey>([
  'comps',
  'units',
  'items',
  'traits',
  'augments',
]);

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

function matchesSearch(
  haystackParts: Array<string | null | undefined>,
  foldedQuery: string
): boolean {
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

function groupByTierWithUnranked<T extends { tier: TierRank | null }>(
  items: T[]
): { grouped: Record<TierRank, T[]>; unranked: T[] } {
  const grouped: Record<TierRank, T[]> = {
    S: [],
    A: [],
    B: [],
    C: [],
    D: [],
  };
  const unranked: T[] = [];
  for (const item of items) {
    if (item.tier) {
      grouped[item.tier]?.push(item);
    } else {
      unranked.push(item);
    }
  }
  return { grouped, unranked };
}

function isSpecialCompRow(comp: TierCompRow): boolean {
  return (
    comp.isSpicy ||
    comp.metaComp.tier_override === 'SPECIAL' ||
    comp.metaComp.tier_override === 'Spicy'
  );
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
    return language === 'vi'
      ? `${Math.max(1, diffMinutes)} phút trước`
      : `${Math.max(1, diffMinutes)}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return language === 'vi'
      ? `${diffHours} giờ trước`
      : `${diffHours}h ago`;
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export const TierListClientHub: React.FC<TierListClientHubProps> = ({
  initialData,
}) => {
  const { language, isMounted, t } = usePreferences();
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
  const [unitCostFilter, setUnitCostFilter] = useState<CostFilterValue>('all');
  const [unitUnlockOnly, setUnitUnlockOnly] = useState<boolean>(false);
  const [unitTraitFilter, setUnitTraitFilter] = useState<string>('all');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<
    'all' | ItemFilterCategoryKey
  >('craftable');
  const [traitTypeFilter, setTraitTypeFilter] = useState<
    'all' | TraitCategoryKey
  >('all');
  const [augmentStageFilter, setAugmentStageFilter] = useState<
    'all' | AugmentStageTag
  >('all');
  const [augmentCategoryFilter, setAugmentCategoryFilter] = useState<
    'all' | AugmentCategoryKey
  >('all');

  // Admin quick curation mode & optimistic tier overrides (UI button gated behind admin session)
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminMode, setAdminMode] = useState<boolean>(false);
  const [selectedAdminEntity, setSelectedAdminEntity] =
    useState<SelectedAdminEntity | null>(null);
  const [tierOverrides, setTierOverrides] = useState<Record<string, TierRank>>(
    {}
  );

  useEffect(() => {
    let cancelled = false;
    checkAdminSession()
      .then((ok) => {
        if (!cancelled && ok) setIsAdmin(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
    if (!isAdmin) return;
    setAdminMode((prev) => {
      if (prev) setSelectedAdminEntity(null);
      return !prev;
    });
  }, [isAdmin]);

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
      currentTier: TierRank | null
    ) => {
      setSelectedAdminEntity({ entityType, id, name, currentTier: currentTier ?? 'B' });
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
      if (compModeFilter === 'spicy' && !isSpecialCompRow(c)) return false;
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

  // Split SPECIAL / Spicy un-curated comps into dedicated SPECIAL swimlane while keeping S-D comps in S-D
  const { groupedComps, specialSwimlaneComps } = useMemo(() => {
    const standardComps: TierCompRow[] = [];
    const specialList: TierCompRow[] = [];
    for (const comp of filteredComps) {
      if (
        !comp.isCurated &&
        (comp.metaComp.tier_override === 'SPECIAL' ||
          comp.metaComp.tier_override === 'Spicy')
      ) {
        specialList.push(comp);
      } else {
        standardComps.push(comp);
      }
    }
    return {
      groupedComps: groupByTier(standardComps),
      specialSwimlaneComps: specialList,
    };
  }, [filteredComps]);

  const { grouped: groupedUnits, unranked: unrankedUnits } = useMemo(
    () => groupByTierWithUnranked(filteredUnits),
    [filteredUnits]
  );
  const { grouped: groupedItems, unranked: unrankedItems } = useMemo(
    () => groupByTierWithUnranked(filteredItems),
    [filteredItems]
  );
  const { grouped: groupedTraits, unranked: unrankedTraits } = useMemo(
    () => groupByTierWithUnranked(filteredTraits),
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
          isActiveTabLive: false,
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
        labelVi: 'Đội hình',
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
        labelVi: 'Trang bị & Ấn',
        labelEn: 'Items & emblems',
        count: effectiveItems.length,
      },
      {
        key: 'traits',
        labelVi: 'Tộc / Hệ',
        labelEn: 'Traits',
        count: effectiveTraits.length,
      },
      {
        key: 'augments',
        labelVi: 'Lõi nâng cấp',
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

  const allLabel = language === 'vi' ? 'Tất cả' : 'All';
  const isLiveCrawlerActive =
    initialData.dataSource === 'live_crawler' &&
    isActiveTabLive &&
    initialData.processedMatchesCount > 0;
  const formattedUpdated = formatHubLastUpdated(
    initialData.lastUpdated,
    language,
    isMounted
  );

  function clearFilters() {
    setSearchQuery('');
    switch (activeTab) {
      case 'comps': setCompModeFilter('all'); break;
      case 'units':
        setUnitCostFilter('all');
        setUnitUnlockOnly(false);
        setUnitTraitFilter('all');
        break;
      case 'items': setItemCategoryFilter('craftable'); break;
      case 'traits': setTraitTypeFilter('all'); break;
      case 'augments':
        setAugmentStageFilter('all');
        setAugmentCategoryFilter('all');
        break;
    }
  }

  const hasActiveSearchOrSubfilter =
    Boolean(foldedQuery) ||
    (activeTab === 'comps' && compModeFilter !== 'all') ||
    (activeTab === 'units' &&
      (unitCostFilter !== 'all' || unitUnlockOnly || unitTraitFilter !== 'all')) ||
    (activeTab === 'traits' && traitTypeFilter !== 'all') ||
    (activeTab === 'augments' &&
      (augmentStageFilter !== 'all' || augmentCategoryFilter !== 'all'));

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PageHeader
        title={language === 'vi' ? `Tier list Mùa ${initialData.setNumber}` : `Set ${initialData.setNumber} tier list`}
        meta={[
          `${language === 'vi' ? 'Bản' : 'Patch'} ${initialData.patchLabel}`,
          isLiveCrawlerActive
            ? `${formatCount(initialData.processedMatchesCount, language)} ${language === 'vi' ? 'trận rank' : 'ranked games'}`
            : language === 'vi' ? 'Xếp hạng tham khảo' : 'Reference tiers',
          !isLiveCrawlerActive && activeTab === 'comps'
            ? `${effectiveComps.length} ${language === 'vi' ? 'giáo án' : 'curated comps'}`
            : null,
          formattedUpdated && `${language === 'vi' ? 'Cập nhật' : 'Updated'} ${formattedUpdated}`,
        ].filter(Boolean).join(' · ')}
        actions={
          <>
            {isAdmin && (
              <button
                type="button"
                onClick={handleToggleAdminMode}
                aria-pressed={adminMode}
                title={language === 'vi' ? 'Bật/tắt chế độ Admin sửa bậc S–D' : 'Toggle Admin S–D tier curation'}
                className={buttonClass({ variant: adminMode ? 'secondary' : 'ghost' })}
              >
                <SquarePen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {language === 'vi' ? 'Sửa tier nhanh' : 'Quick tier edit'}
              </button>
            )}
            <Tabs
              variant="segmented"
              ariaLabel={language === 'vi' ? 'Chế độ hiển thị' : 'Display mode'}
              items={[
                { value: 'grid', label: language === 'vi' ? 'Lưới' : 'Grid' },
                { value: 'table', label: language === 'vi' ? 'Bảng số liệu' : 'Table' },
              ]}
              value={viewMode}
              onChange={handleViewChange}
            />
          </>
        }
      />

      {/* Discreet Admin Quick Curation Bar */}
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

      {/* 2. 5 Clean Underline Tabs + Streamlined Contextual Filter Strip */}
      <section
        aria-label={
          language === 'vi'
            ? 'Danh mục và bộ lọc xếp hạng'
            : 'Tier list categories and filters'
        }
        className="flex flex-col gap-3"
      >
        <Tabs
          ariaLabel={language === 'vi' ? '5 hạng mục xếp hạng' : '5 tier categories'}
          items={tabItems.map((tab) => ({
            value: tab.key,
            label: language === 'vi' ? tab.labelVi : tab.labelEn,
            meta: tab.count,
          }))}
          value={activeTab}
          onChange={handleTabChange}
          className="pb-1"
        />

        {/* Streamlined Contextual Filter Strip */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 flex-auto min-w-0 max-w-full">
              {/* Bilingual Instant Search */}
              <div className="relative flex items-center w-full sm:w-72 bg-surface border-2 border-[var(--edge)] rounded-md px-2.5 focus-within:outline focus-within:outline-2 transition-colors duration-100">
                <Search
                  className="w-3.5 h-3.5 text-on-surface-muted mr-2 shrink-0 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    language === 'vi'
                      ? 'Tìm tên VI / EN, tộc hệ...'
                      : 'Search VI / EN name, trait...'
                  }
                  aria-label={
                    language === 'vi'
                      ? 'Tìm kiếm trong xếp hạng'
                      : 'Search in tier list'
                  }
                  className="w-full bg-transparent border-0 p-0 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none pr-9"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={
                      language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'
                    }
                    className="absolute right-0 top-1/2 -translate-y-1/2 station-target rounded-sm flex items-center justify-center text-on-surface-muted hover:text-on-surface hover:bg-surface-container transition-colors duration-100"
                  >
                    <X className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Contextual Filters: ĐỘI HÌNH */}
              {activeTab === 'comps' && (
                <div
                  className="flex max-w-full flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={
                    language === 'vi'
                      ? 'Lọc chế độ đội hình'
                      : 'Comp mode filters'
                  }
                >
                  {(
                    [
                      {
                        key: 'all',
                        labelVi: 'Tất cả',
                        labelEn: 'All',
                        hasLock: false,
                      },
                      {
                        key: 'spicy',
                        labelVi: 'Bài dị',
                        labelEn: 'Spicy',
                        hasLock: false,
                      },
                      {
                        key: 'unlock',
                        labelVi: 'Mở khóa',
                        labelEn: 'Unlockables',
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
                        className={filterChipClass(active)}
                      >
                        {pill.hasLock && (
                          <LockOpen
                            className="w-3.5 h-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {language === 'vi' ? pill.labelVi : pill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Contextual Filters: TƯỚNG */}
              {activeTab === 'units' && (
                <div
                  className="flex max-w-full flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={
                    language === 'vi' ? 'Lọc tướng' : 'Filter champions'
                  }
                >
                  <CostFilter value={unitCostFilter} onChange={setUnitCostFilter} language={language} />

                  <button
                    type="button"
                    aria-pressed={unitUnlockOnly}
                    onClick={() => setUnitUnlockOnly((prev) => !prev)}
                    className={filterChipClass(unitUnlockOnly)}
                  >
                    <LockOpen
                      className="w-3.5 h-3.5 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>
                      {language === 'vi' ? 'Mở khóa' : 'Unlockables'}
                    </span>
                  </button>

                  <CustomSelect
                    options={[
                      {
                        value: 'all',
                        label:
                          language === 'vi'
                            ? 'Tộc / Hệ: Tất cả'
                            : 'Trait: All',
                      },
                      ...initialData.availableTraits.map((tr) => ({
                        value: tr.id,
                        label: language === 'en' ? tr.nameEn : tr.nameVi,
                      })),
                    ]}
                    value={unitTraitFilter}
                    onChange={setUnitTraitFilter}
                    ariaLabel={
                      language === 'vi' ? 'Lọc theo tộc hệ' : 'Filter by trait'
                    }
                    fixedWidthClass="w-44 sm:w-48"
                    triggerClassName="rounded-sm border-hairline-strong bg-surface-low"
                    size="md"
                  />
                </div>
              )}

              {/* Contextual Filters: TRANG BỊ */}
              {activeTab === 'items' && (
                <div
                  className="flex max-w-full flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={
                    language === 'vi'
                      ? 'Lọc loại trang bị'
                      : 'Filter item categories'
                  }
                >
                  {(
                    [
                      {
                        key: 'craftable',
                        labelVi: 'Trang bị ghép',
                        labelEn: 'Craftable',
                      },
                      {
                        key: 'all',
                        labelVi: 'Tất cả',
                        labelEn: 'All',
                      },
                      {
                        key: 'emblem',
                        labelVi: `Ấn Mùa ${initialData.setNumber}`,
                        labelEn: `Set ${initialData.setNumber} emblems`,
                      },
                      {
                        key: 'artifact',
                        labelVi: 'Tạo tác',
                        labelEn: 'Artifacts',
                      },
                      {
                        key: 'radiant_special',
                        labelVi: 'Ánh sáng & đặc biệt',
                        labelEn: 'Radiant & special',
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
                        className={filterChipClass(active)}
                      >
                        <span>
                          {language === 'vi' ? pill.labelVi : pill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Contextual Filters: TỘC / HỆ */}
              {activeTab === 'traits' && (
                <div
                  className="flex max-w-full flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={
                    language === 'vi'
                      ? 'Lọc nhóm tộc hệ'
                      : 'Filter trait groups'
                  }
                >
                  {(
                    [
                      {
                        key: 'all',
                        labelVi: 'Tất cả',
                        labelEn: 'All',
                      },
                      {
                        key: 'band',
                        labelVi: '14 ban nhạc',
                        labelEn: '14 bands',
                      },
                      {
                        key: 'solo',
                        labelVi: 'Nghệ sĩ solo',
                        labelEn: 'Solo artists',
                      },
                      {
                        key: 'class',
                        labelVi: '14 hệ bổ trợ',
                        labelEn: '14 classes',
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
                        className={filterChipClass(active)}
                      >
                        <span>
                          {language === 'vi' ? pill.labelVi : pill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Contextual Filters: LÕI NÂNG CẤP */}
              {activeTab === 'augments' && (
                <div className="flex max-w-full flex-wrap items-center gap-1.5">
                  <div
                    className="inline-flex items-center gap-1"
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
                          className={filterChipClass(active, 'tabular-nums')}
                        >
                          {stage === 'all' ? allLabel : stage}
                        </button>
                      );
                    })}
                  </div>

                  <span
                    className="text-on-surface-muted tabular-nums text-xs px-0.5 select-none"
                    aria-hidden="true"
                  >
                    /
                  </span>

                  <div
                    className="flex flex-wrap items-center gap-1"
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
                          labelVi: 'Tất cả',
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
                          labelVi: 'Kim cương',
                          labelEn: 'Prismatic',
                        },
                        {
                          key: 'prismatic_quest',
                          labelVi: 'Nhiệm vụ KC',
                          labelEn: 'Prismatic quest',
                        },
                        {
                          key: 'hero_augment',
                          labelVi: 'Anh hùng',
                          labelEn: 'Hero',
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
                          className={filterChipClass(active)}
                        >
                          <span>
                            {language === 'vi' ? pill.labelVi : pill.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Live Filtered Counter */}
            <span
              className="tabular-nums text-xs font-semibold text-on-surface-muted shrink-0 ml-auto"
              aria-live="polite"
            >
              {filteredCount} / {totalCount}{' '}
              {language === 'vi' ? 'mục' : 'items'}
            </span>
          </div>

          {/* Honest 1-line curated note (ZERO fake winrates) */}
          {activeTab === 'augments' && (
            <p className="flex items-center gap-1.5 text-xs text-on-surface-muted leading-snug max-w-[75ch]">
              <Info
                className="w-3.5 h-3.5 text-on-surface-subtle shrink-0"
                strokeWidth={1.75}
              />
              <span>
                {language === 'vi'
                  ? 'Riot Match-v1 không công khai tỉ lệ thắng của lõi nâng cấp; bậc S–D do admin tuyển chọn và đồng bộ với Tiện ích.'
                  : 'Riot Match-v1 omits public augment stats; S–D tiers are curated & synced directly with Quick Utilities.'}
              </span>
            </p>
          )}
        </div>
      </section>

      {/* 3. Primary Workspace: S–D (& SPECIAL) Swimlanes OR Sortable Telemetry Table */}
      {filteredCount === 0 ? (
        <div className="station-paper flex flex-col items-center gap-3 p-6 text-center">
          <Cat />
          <p role="status">{t('no_results')}</p>
          <button type="button" className={filterChipClass(false)} onClick={clearFilters}>
            {t('station_clear')}
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          {activeTab === 'comps' && (
            <TierRowBoard
              groupedItems={groupedComps}
              specialItems={specialSwimlaneComps}
              hideEmptyTiers={hasActiveSearchOrSubfilter}
              language={language}
              emptyMessageVi="Không có đội hình nào phù hợp với bộ lọc hiện tại."
              emptyMessageEn="No compositions match the active filters."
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
              trackClassName="tier-stops tier-champions"
              groupedItems={groupedUnits}
              unrankedItems={unrankedUnits}
              hideEmptyTiers={hasActiveSearchOrSubfilter}
              language={language}
              emptyMessageVi="Không có tướng nào phù hợp với bộ lọc hiện tại."
              emptyMessageEn="No units match the active filters."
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
              unrankedItems={unrankedItems}
              hideEmptyTiers={Boolean(foldedQuery)}
              language={language}
              emptyMessageVi="Không có trang bị nào phù hợp với bộ lọc hiện tại."
              emptyMessageEn="No items match the active filters."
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
                    showItemCategoryPip={itemCategoryFilter === 'all'}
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
              unrankedItems={unrankedTraits}
              hideEmptyTiers={hasActiveSearchOrSubfilter}
              language={language}
              emptyMessageVi="Không có tộc hệ nào phù hợp với bộ lọc hiện tại."
              emptyMessageEn="No traits match the active filters."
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
              hideEmptyTiers={hasActiveSearchOrSubfilter}
              language={language}
              emptyMessageVi="Không có lõi nâng cấp nào phù hợp với bộ lọc hiện tại."
              emptyMessageEn="No augments match the active filters."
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
