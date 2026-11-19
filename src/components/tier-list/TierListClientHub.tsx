'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

export const TierListClientHub: React.FC<TierListClientHubProps> = ({
  initialData,
}) => {
  const { language } = usePreferences();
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
    minW: string;
  }> = useMemo(
    () => [
      {
        key: 'comps',
        labelVi: 'Đội Hình',
        labelEn: 'Comps',
        count: effectiveComps.length,
        minW: 'min-w-[106px]',
      },
      {
        key: 'units',
        labelVi: 'Tướng',
        labelEn: 'Units',
        count: effectiveUnits.length,
        minW: 'min-w-[92px]',
      },
      {
        key: 'items',
        labelVi: 'Trang Bị & Ấn',
        labelEn: 'Items & Emblems',
        count: effectiveItems.length,
        minW: 'min-w-[144px]',
      },
      {
        key: 'traits',
        labelVi: 'Tộc Hệ',
        labelEn: 'Traits',
        count: effectiveTraits.length,
        minW: 'min-w-[96px]',
      },
      {
        key: 'augments',
        labelVi: 'Lõi Nâng Cấp',
        labelEn: 'Augments',
        count: effectiveAugments.length,
        minW: 'min-w-[126px]',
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

  return (
    <div className="space-y-3">
      {/* 1. Compact Single-Row Header */}
      <header className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            {language === 'vi'
              ? `Bảng Xếp Hạng Mùa ${initialData.setNumber}`
              : `Set ${initialData.setNumber} Tier List`}
          </h1>

          <span className="px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
            {initialData.patchLabel}
          </span>

          <span
            className="inline-flex items-center justify-center min-w-[92px] px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap"
            style={
              isActiveTabLive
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
            {isActiveTabLive
              ? 'Live'
              : language === 'vi'
              ? 'PBE Curated'
              : 'PBE Curated'}
          </span>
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
            className="inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors"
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

      {/* 2. Single Compact Control Strip + Contextual Sub-Filter Row */}
      <section
        className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 space-y-2"
        aria-label={
          language === 'vi'
            ? 'Điều hướng và bộ lọc bảng xếp hạng'
            : 'Tier list controls and filters'
        }
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2">
          {/* 5 Segmented Tabs */}
          <div
            role="tablist"
            aria-label={
              language === 'vi' ? 'Danh mục xếp hạng' : 'Tier list categories'
            }
            className="flex items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-1 overflow-x-auto max-w-full"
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
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors border shrink-0 ${tab.minW} ${
                    isActive
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor:
                            'color-mix(in srgb, var(--accent-primary) 40%, var(--border-strong))',
                        }
                      : undefined
                  }
                >
                  <span className="truncate">{label}</span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums shrink-0 leading-none"
                    style={
                      isActive
                        ? {
                            color: 'var(--accent-primary)',
                            backgroundColor: 'var(--accent-subtle)',
                          }
                        : {
                            color: 'var(--text-muted)',
                            backgroundColor: 'var(--bg-surface)',
                          }
                    }
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: View Switcher + Instant Search */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            {/* View Switcher */}
            <div
              role="group"
              aria-label={
                language === 'vi' ? 'Chế độ hiển thị' : 'Display mode'
              }
              className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5 shrink-0"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => handleViewChange('grid')}
                className={`inline-flex items-center justify-center gap-1.5 min-w-[94px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                className={`inline-flex items-center justify-center gap-1.5 min-w-[110px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate">
                  {language === 'vi' ? 'Bảng Số Liệu' : 'Data Table'}
                </span>
              </button>
            </div>

            {/* Instant Accent-Folded Search */}
            <div className="relative flex-1 min-w-[200px] sm:w-60 sm:flex-initial">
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
                className="w-full h-8 pl-8 pr-7 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <X className="w-3 h-3" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Contextual Sub-Filter Row per Tab */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
          {activeTab === 'comps' && (
            <div
              className="inline-flex flex-wrap items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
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
                    minW: 'min-w-[64px]',
                  },
                  {
                    key: 'spicy',
                    labelVi: 'Bài Dị',
                    labelEn: 'Spicy',
                    minW: 'min-w-[68px]',
                  },
                  {
                    key: 'unlock',
                    labelVi: '🔒 Có Tướng Mở Khóa',
                    labelEn: '🔒 Unlockable Chains',
                    minW: 'min-w-[158px]',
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
                    className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${pill.minW} ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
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

          {activeTab === 'units' && (
            <>
              {/* Cost Pills: All, 1g..5g, 7g */}
              <div
                className="inline-flex flex-wrap items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
                role="group"
                aria-label={
                  language === 'vi' ? 'Lọc giá tướng' : 'Filter by unit cost'
                }
              >
                {UNIT_COST_PILLS.map((cost) => {
                  const active = unitCostFilter === cost;
                  const is7g = cost === 7;
                  return (
                    <button
                      key={String(cost)}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setUnitCostFilter(cost)}
                      style={
                        active && is7g
                          ? {
                              color: 'var(--cost-7)',
                              backgroundColor: 'var(--cost-7-bg)',
                              borderColor:
                                'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                            }
                          : undefined
                      }
                      className={`inline-flex items-center justify-center rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap tabular-nums py-1 ${
                        cost === 'all' ? 'min-w-[56px] px-2' : 'min-w-[34px] px-1.5'
                      } ${
                        active && !is7g
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                          : !active
                          ? 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                          : ''
                      }`}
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
                className="inline-flex items-center justify-center min-w-[154px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap"
                style={
                  unitUnlockOnly
                    ? {
                        color: 'var(--accent-primary)',
                        backgroundColor: 'var(--accent-subtle)',
                        borderColor:
                          'color-mix(in srgb, var(--accent-primary) 40%, transparent)',
                      }
                    : {
                        color: 'var(--text-secondary)',
                        backgroundColor: 'var(--bg-slot)',
                        borderColor: 'var(--border-subtle)',
                      }
                }
              >
                <span className="truncate">
                  {language === 'vi'
                    ? '🔒 Chỉ Tướng Mở Khóa'
                    : '🔒 Unlockables Only'}
                </span>
              </button>

              {/* Trait Filter Dropdown */}
              <select
                value={unitTraitFilter}
                onChange={(e) => setUnitTraitFilter(e.target.value)}
                aria-label={
                  language === 'vi' ? 'Lọc theo tộc hệ' : 'Filter by trait'
                }
                className="h-7 w-44 sm:w-48 px-2.5 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] truncate"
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
              className="inline-flex flex-wrap items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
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
                    minW: 'min-w-[58px]',
                  },
                  {
                    key: 'craftable',
                    labelVi: 'Trang Bị Ghép',
                    labelEn: 'Craftable',
                    minW: 'min-w-[104px]',
                  },
                  {
                    key: 'emblem',
                    labelVi: `Ấn Tộc Hệ Mùa ${initialData.setNumber}`,
                    labelEn: `Set ${initialData.setNumber} Emblems`,
                    minW: 'min-w-[134px]',
                  },
                  {
                    key: 'artifact',
                    labelVi: 'Tạo Tác',
                    labelEn: 'Artifacts',
                    minW: 'min-w-[78px]',
                  },
                  {
                    key: 'radiant_special',
                    labelVi: 'Ánh Sáng & Đặc Biệt',
                    labelEn: 'Radiant & Special',
                    minW: 'min-w-[138px]',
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
                    className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${pill.minW} ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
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
              className="inline-flex flex-wrap items-center gap-1 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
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
                    minW: 'min-w-[58px]',
                  },
                  {
                    key: 'band',
                    labelVi: '14 Ban Nhạc',
                    labelEn: '14 Bands',
                    minW: 'min-w-[96px]',
                  },
                  {
                    key: 'solo',
                    labelVi: 'Nghệ Sĩ Solo',
                    labelEn: 'Solo Artists',
                    minW: 'min-w-[104px]',
                  },
                  {
                    key: 'class',
                    labelVi: '14 Hệ Bổ Trợ',
                    labelEn: '14 Classes',
                    minW: 'min-w-[104px]',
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
                    className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${pill.minW} ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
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
            <div className="w-full space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {/* Stage Pills */}
                <div
                  className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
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
                        className={`inline-flex items-center justify-center rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap tabular-nums py-1 ${
                          stage === 'all'
                            ? 'min-w-[56px] px-2'
                            : 'min-w-[42px] px-2'
                        } ${
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                            : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                        }`}
                      >
                        {stage === 'all' ? allLabel : stage}
                      </button>
                    );
                  })}
                </div>

                {/* Augment Type Pills */}
                <div
                  className="inline-flex flex-wrap items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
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
                        minW: 'min-w-[56px]',
                      },
                      {
                        key: 'silver',
                        labelVi: 'Bạc',
                        labelEn: 'Silver',
                        minW: 'min-w-[58px]',
                      },
                      {
                        key: 'gold',
                        labelVi: 'Vàng',
                        labelEn: 'Gold',
                        minW: 'min-w-[58px]',
                      },
                      {
                        key: 'prismatic',
                        labelVi: 'Kim Cương',
                        labelEn: 'Prismatic',
                        minW: 'min-w-[82px]',
                      },
                      {
                        key: 'prismatic_quest',
                        labelVi: 'Nhiệm Vụ Kim Cương',
                        labelEn: 'Prismatic Quest',
                        minW: 'min-w-[132px]',
                      },
                      {
                        key: 'hero_augment',
                        labelVi: 'Lõi Anh Hùng',
                        labelEn: 'Hero Augment',
                        minW: 'min-w-[104px]',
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
                        className={`inline-flex items-center justify-center px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${pill.minW} ${
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                            : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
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

              {/* Honest 1-line curated note (ZERO fake winrates) */}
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
            </div>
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
