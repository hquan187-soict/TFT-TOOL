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
  LayoutGrid,
  LockOpen,
  Search,
  SquarePen,
  Table2,
  Unlock,
  X,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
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
import { cn } from '@/lib/utils';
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

const ACTIVE_CHIP_CLASS =
  'bg-primary-container border-primary text-on-primary-container';
const INACTIVE_CHIP_CLASS =
  'bg-surface-low border-hairline-strong text-on-surface-muted hover:text-on-surface hover:bg-surface-container';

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
  const { language, isMounted } = usePreferences();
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

  // Admin quick curation mode & optimistic tier overrides
  const [adminMode, setAdminMode] = useState<boolean>(false);
  const [selectedAdminEntity, setSelectedAdminEntity] =
    useState<SelectedAdminEntity | null>(null);
  const [tierOverrides, setTierOverrides] = useState<Record<string, TierRank>>(
    {}
  );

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
        labelVi: 'Tộc / Hệ',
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

  const hasActiveSearchOrSubfilter =
    Boolean(foldedQuery) ||
    (activeTab === 'comps' && compModeFilter !== 'all') ||
    (activeTab === 'units' &&
      (unitCostFilter !== 'all' || unitUnlockOnly || unitTraitFilter !== 'all')) ||
    (activeTab === 'traits' && traitTypeFilter !== 'all') ||
    (activeTab === 'augments' &&
      (augmentStageFilter !== 'all' || augmentCategoryFilter !== 'all'));

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Compact Editorial Header (h1 FIRST — zero eyebrow kicker above h1) */}
      <header className="tactical-hatch border-b border-hairline pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <h1 className="font-headline text-[26px] sm:text-[32px] lg:text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-on-surface">
            {language === 'vi'
              ? `Trung Tâm Xếp Hạng Mùa ${initialData.setNumber}`
              : `Set ${initialData.setNumber} Tier List Hub`}
          </h1>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-on-surface-muted tabular-nums">
            <span className="text-secondary font-bold">
              SET.{initialData.setNumber}
            </span>
            <span className="text-hairline-strong" aria-hidden="true">
              /
            </span>
            <span className="px-1.5 py-0.5 rounded-sm bg-surface-container border border-hairline text-on-surface font-semibold">
              PATCH {initialData.patchLabel}
            </span>
            <span className="text-hairline-strong" aria-hidden="true">
              /
            </span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-sm border font-semibold',
                isLiveCrawlerActive
                  ? 'bg-primary-container border-primary text-on-primary-container'
                  : 'bg-surface-lowest border-hairline text-on-surface-muted'
              )}
            >
              {isLiveCrawlerActive ? (language === 'vi' ? 'DỮ LIỆU XẾP HẠNG' : 'RANKED DATA')
                : (language === 'vi' ? 'XẾP HẠNG THAM KHẢO' : 'REFERENCE TIERS')}
            </span>

            {isLiveCrawlerActive ? (
              <>
                <span className="text-hairline-strong" aria-hidden="true">
                  ·
                </span>
                <span>
                  <span className="text-on-surface font-semibold">
                    {initialData.processedMatchesCount.toLocaleString('en-US')}
                  </span>{' '}
                  {language === 'vi' ? 'trận phân tích' : 'games analyzed'}
                </span>
              </>
            ) : activeTab === 'comps' ? (
              <>
                <span className="text-hairline-strong" aria-hidden="true">
                  ·
                </span>
                <span>
                  <span className="text-on-surface font-semibold">
                    {effectiveComps.length}
                  </span>{' '}
                  {language === 'vi' ? 'giáo án tuyển chọn' : 'curated comps'}
                </span>
              </>
            ) : null}

            {formattedUpdated && (
              <>
                <span className="text-hairline-strong" aria-hidden="true">
                  ·
                </span>
                <span>
                  {language === 'vi' ? 'Cập nhật' : 'Updated'}{' '}
                  <span className="text-on-surface font-semibold">
                    {formattedUpdated}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Controls: Subtle Admin Toggle + Sharp 2-Segment View Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleAdminMode}
            aria-pressed={adminMode}
            title={
              language === 'vi'
                ? 'Bật/tắt chế độ Admin sửa bậc S–D'
                : 'Toggle Admin S–D tier curation'
            }
            className={cn(
              'h-9 px-3 inline-flex items-center gap-1.5 rounded-sm border font-label text-xs font-semibold transition-colors duration-100 whitespace-nowrap',
              adminMode
                ? 'bg-primary-container border-primary text-on-primary-container'
                : 'bg-surface-low border-hairline text-on-surface-muted hover:text-on-surface hover:border-hairline-strong'
            )}
          >
            {adminMode ? (
              <Unlock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            ) : (
              <SquarePen className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            )}
            <span>
              {language === 'vi' ? 'Sửa Tier Nhanh' : 'Quick Tier Edit'}
            </span>
          </button>

          <div
            role="group"
            aria-label={
              language === 'vi' ? 'Chế độ hiển thị' : 'Display mode'
            }
            className="inline-flex border border-hairline-strong bg-surface-lowest rounded-sm p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => handleViewChange('grid')}
              className={cn(
                'h-8 px-3 inline-flex items-center gap-1.5 rounded-sm font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap',
                viewMode === 'grid'
                  ? 'bg-primary text-on-primary'
                  : 'bg-transparent text-on-surface-muted hover:text-on-surface'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{language === 'vi' ? 'Lưới S–D' : 'S–D Grid'}</span>
            </button>

            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => handleViewChange('table')}
              className={cn(
                'h-8 px-3 inline-flex items-center gap-1.5 rounded-sm font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap',
                viewMode === 'table'
                  ? 'bg-primary text-on-primary'
                  : 'bg-transparent text-on-surface-muted hover:text-on-surface'
              )}
            >
              <Table2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{language === 'vi' ? 'Bảng Số Liệu' : 'Data Table'}</span>
            </button>
          </div>
        </div>
      </header>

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
        {/* 5 Clean Underline Tabs */}
        <div
          role="tablist"
          aria-label={
            language === 'vi' ? '5 hạng mục xếp hạng' : '5 tier categories'
          }
          className="flex items-center border-b border-hairline gap-5 sm:gap-7 overflow-x-auto scrollbar-none"
        >
          {tabItems.map((tab) => {
            const isActive = activeTab === tab.key;
            const label = language === 'vi' ? tab.labelVi : tab.labelEn;

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(tab.key)}
                className={cn(
                  'pb-2.5 border-b-2 font-label text-[13px] sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors duration-100',
                  isActive
                    ? 'border-primary text-on-surface'
                    : 'border-transparent text-on-surface-muted hover:text-on-surface'
                )}
              >
                <span>{label}</span>
                <span
                  className={cn(
                    'font-mono text-[11px] tabular-nums',
                    isActive ? 'text-secondary font-bold' : 'text-on-surface-subtle'
                  )}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Streamlined Contextual Filter Strip */}
        <div className="flex flex-col gap-2 pb-3 border-b border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
              {/* Bilingual Instant Search */}
              <div className="relative flex items-center w-full sm:w-60 h-9 bg-surface-lowest border border-hairline-strong rounded-sm px-2.5 focus-within:border-primary transition-colors duration-100">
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
                  className="w-full bg-transparent border-0 p-0 text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none pr-6"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={
                      language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-sm flex items-center justify-center text-on-surface-muted hover:text-on-surface hover:bg-surface-container transition-colors duration-100"
                  >
                    <X className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Contextual Filters: ĐỘI HÌNH */}
              {activeTab === 'comps' && (
                <div
                  className="flex flex-wrap items-center gap-1.5"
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
                        labelVi: 'Bài Dị',
                        labelEn: 'Spicy',
                        hasLock: false,
                      },
                      {
                        key: 'unlock',
                        labelVi: 'Mở Khóa',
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
                        className={cn(
                          'h-9 px-3 rounded-sm border font-label text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-100 whitespace-nowrap',
                          active ? ACTIVE_CHIP_CLASS : INACTIVE_CHIP_CLASS
                        )}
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
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={
                    language === 'vi' ? 'Lọc tướng' : 'Filter champions'
                  }
                >
                  {UNIT_COST_PILLS.map((cost) => {
                    const active = unitCostFilter === cost;
                    const isCost7 = cost === 7;
                    return (
                      <button
                        key={String(cost)}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setUnitCostFilter(cost)}
                        className={cn(
                          'h-9 rounded-sm border font-mono text-xs font-semibold tabular-nums inline-flex items-center justify-center transition-colors duration-100 whitespace-nowrap',
                          cost === 'all' ? 'px-3' : 'px-2.5 min-w-[38px]',
                          active
                            ? ACTIVE_CHIP_CLASS
                            : isCost7
                            ? 'bg-surface-low border-cost-7 text-cost-7 hover:bg-surface-container'
                            : INACTIVE_CHIP_CLASS
                        )}
                      >
                        {cost === 'all'
                          ? allLabel
                          : language === 'vi'
                          ? `${cost}V`
                          : `${cost}g`}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    aria-pressed={unitUnlockOnly}
                    onClick={() => setUnitUnlockOnly((prev) => !prev)}
                    className={cn(
                      'h-9 px-3 rounded-sm border font-label text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-100 whitespace-nowrap',
                      unitUnlockOnly ? ACTIVE_CHIP_CLASS : INACTIVE_CHIP_CLASS
                    )}
                  >
                    <LockOpen
                      className="w-3.5 h-3.5 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>
                      {language === 'vi' ? 'Mở Khóa' : 'Unlockables'}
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
                  className="flex flex-wrap items-center gap-1.5"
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
                        labelVi: 'Trang Bị Ghép',
                        labelEn: 'Craftable',
                      },
                      {
                        key: 'all',
                        labelVi: 'Tất Cả',
                        labelEn: 'All',
                      },
                      {
                        key: 'emblem',
                        labelVi: `Ấn Mùa ${initialData.setNumber}`,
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
                        className={cn(
                          'h-9 px-3 rounded-sm border font-label text-xs font-semibold inline-flex items-center justify-center transition-colors duration-100 whitespace-nowrap',
                          active ? ACTIVE_CHIP_CLASS : INACTIVE_CHIP_CLASS
                        )}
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
                  className="flex flex-wrap items-center gap-1.5"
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
                        className={cn(
                          'h-9 px-3 rounded-sm border font-label text-xs font-semibold inline-flex items-center justify-center transition-colors duration-100 whitespace-nowrap',
                          active ? ACTIVE_CHIP_CLASS : INACTIVE_CHIP_CLASS
                        )}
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
                <div className="flex flex-wrap items-center gap-1.5">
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
                          className={cn(
                            'h-9 px-2.5 rounded-sm border font-mono text-xs font-semibold tabular-nums inline-flex items-center justify-center transition-colors duration-100 whitespace-nowrap',
                            active ? ACTIVE_CHIP_CLASS : INACTIVE_CHIP_CLASS
                          )}
                        >
                          {stage === 'all' ? allLabel : stage}
                        </button>
                      );
                    })}
                  </div>

                  <span
                    className="text-hairline-strong font-mono text-xs px-0.5 select-none"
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
                          labelVi: 'Nhiệm Vụ KC',
                          labelEn: 'Prismatic Quest',
                        },
                        {
                          key: 'hero_augment',
                          labelVi: 'Anh Hùng',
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
                          className={cn(
                            'h-9 px-3 rounded-sm border font-label text-xs font-semibold inline-flex items-center justify-center transition-colors duration-100 whitespace-nowrap',
                            active ? ACTIVE_CHIP_CLASS : INACTIVE_CHIP_CLASS
                          )}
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
              className="font-mono text-xs font-semibold text-on-surface-muted tabular-nums shrink-0 ml-auto"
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
                className="w-3.5 h-3.5 text-primary-text shrink-0"
                strokeWidth={1.75}
              />
              <span>
                {language === 'vi'
                  ? 'Riot Match-v1 không công khai tỉ lệ thắng Lõi Nâng Cấp; bậc S–D được tuyển chọn & đồng bộ trực tiếp với Tiện Ích Nhanh.'
                  : 'Riot Match-v1 omits public augment stats; S–D tiers are curated & synced directly with Quick Utilities.'}
              </span>
            </p>
          )}
        </div>
      </section>

      {/* 3. Primary Workspace: S–D (& SPECIAL) Swimlanes OR Sortable Telemetry Table */}
      {viewMode === 'grid' ? (
        <>
          {activeTab === 'comps' && (
            <TierRowBoard
              groupedItems={groupedComps}
              specialItems={specialSwimlaneComps}
              hideEmptyTiers={hasActiveSearchOrSubfilter}
              language={language}
              emptyMessageVi="Không có đội hình nào phù hợp với bộ lọc hiện tại."
              emptyMessageEn="No compositions match the active filters."
              trackClassName="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 content-start"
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
