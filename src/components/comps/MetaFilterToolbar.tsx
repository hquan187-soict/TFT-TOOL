'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Check,
  ChevronDown,
  Crown,
  Diamond,
  Lock,
  Pin,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import { RegionCode } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { cn } from '@/lib/utils';

export type TierFilter = 'all' | 'spicy' | 'SPECIAL' | 'S' | 'A' | 'B' | 'C' | 'D';
export type RegionFilter = 'all' | RegionCode;
export type ModeFilter =
  | 'all'
  | 'hero_augment'
  | 'reroll_1g'
  | 'reroll_2g'
  | 'reroll_3g'
  | 'fast8'
  | 'fast9'
  | 'cost7'
  | 'unlock'
  | 'spicy'
  | 'pinned';
export type SortOption = 'tier_list' | 'avg_placement' | 'pick_rate' | 'win_rate' | 'top4_rate';

export interface MetaFilterState {
  tier: TierFilter;
  region: RegionFilter;
  mode: ModeFilter;
  sort: SortOption;
  search: string;
}

export interface MetaFilterToolbarProps {
  filters: MetaFilterState;
  totalCount: number;
  filteredCount: number;
  onChange: (next: MetaFilterState) => void;
  dataSource?: 'live_crawler' | 'pbe_curated';
  hasDailyTierList?: boolean;
}

interface TierOption {
  value: TierFilter;
  labelVi: string;
  labelEn: string;
  color?: string;
}

const TIER_OPTIONS: TierOption[] = [
  { value: 'all', labelVi: 'Hạng: Tất cả', labelEn: 'Tier: All' },
  {
    value: 'SPECIAL',
    labelVi: 'Peak · Bài dị',
    labelEn: 'Peak · Off-meta',
    color: 'var(--tier-special)',
  },
  {
    value: 'S',
    labelVi: 'Hạng S (Tối thượng)',
    labelEn: 'Tier S (Optimal)',
    color: 'var(--tier-s)',
  },
  {
    value: 'A',
    labelVi: 'Hạng A (Rất mạnh)',
    labelEn: 'Tier A (Strong)',
    color: 'var(--tier-a)',
  },
  {
    value: 'B',
    labelVi: 'Hạng B (Ổn định)',
    labelEn: 'Tier B (Playable)',
    color: 'var(--tier-b)',
  },
  {
    value: 'C',
    labelVi: 'Hạng C (Tình huống)',
    labelEn: 'Tier C (Situational)',
    color: 'var(--tier-c)',
  },
  {
    value: 'D',
    labelVi: 'Hạng D (Yếu)',
    labelEn: 'Tier D (Weak)',
    color: 'var(--tier-d)',
  },
];

interface RegionOption {
  value: RegionFilter;
  labelVi: string;
  labelEn: string;
  code: string;
}

const REGION_OPTIONS: RegionOption[] = [
  { value: 'all', labelVi: 'Tất cả máy chủ', labelEn: 'All Regions', code: 'ALL' },
  { value: 'vn2', labelVi: 'Việt Nam (VN2)', labelEn: 'Vietnam (VN2)', code: 'VN2' },
  { value: 'kr', labelVi: 'Hàn Quốc (KR)', labelEn: 'Korea (KR)', code: 'KR' },
  { value: 'na1', labelVi: 'Bắc Mỹ (NA1)', labelEn: 'North America (NA1)', code: 'NA1' },
  { value: 'euw1', labelVi: 'Tây Âu (EUW1)', labelEn: 'Europe West (EUW1)', code: 'EUW1' },
];

interface ModeChoice {
  value: ModeFilter;
  labelVi: string;
  labelEn: string;
  group: 'tempo' | 'reroll' | 'special';
}

const MODE_OPTIONS: ModeChoice[] = [
  { value: 'all', labelVi: 'Lối chơi: Tất cả', labelEn: 'Playstyle: All', group: 'tempo' },
  { value: 'fast8', labelVi: 'Fast 8', labelEn: 'Fast 8', group: 'tempo' },
  { value: 'fast9', labelVi: 'Fast 9 / Exodia', labelEn: 'Fast 9 / Exodia', group: 'tempo' },
  { value: 'reroll_1g', labelVi: 'Reroll 1 Vàng', labelEn: '1-Cost Reroll', group: 'reroll' },
  { value: 'reroll_2g', labelVi: 'Reroll 2 Vàng', labelEn: '2-Cost Reroll', group: 'reroll' },
  { value: 'reroll_3g', labelVi: 'Reroll 3 Vàng', labelEn: '3-Cost Reroll', group: 'reroll' },
  { value: 'hero_augment', labelVi: 'Lõi Anh Hùng', labelEn: 'Hero Augment', group: 'special' },
  { value: 'cost7', labelVi: 'Đội Hình 7 Vàng', labelEn: '7-Cost Exodia', group: 'special' },
  { value: 'unlock', labelVi: 'Chuỗi Mở Khóa', labelEn: 'Unlock Chains', group: 'special' },
];

const MODE_GROUPS: Array<{ id: ModeChoice['group']; labelVi: string; labelEn: string }> = [
  { id: 'tempo', labelVi: 'Nhịp độ trận đấu', labelEn: 'Match tempo' },
  { id: 'reroll', labelVi: 'Slow Roll', labelEn: 'Reroll' },
  { id: 'special', labelVi: 'Cơ chế Mùa 19', labelEn: 'Set 19 mechanics' },
];

function renderModeIcon(mode: ModeFilter): React.ReactNode {
  switch (mode) {
    case 'hero_augment':
      return <Diamond className="w-3.5 h-3.5 shrink-0 text-secondary" fill="currentColor" aria-hidden="true" />;
    case 'reroll_1g':
    case 'reroll_2g':
    case 'reroll_3g':
      return <RefreshCw className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" aria-hidden="true" />;
    case 'fast8':
      return <TrendingUp className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" aria-hidden="true" />;
    case 'fast9':
      return <Crown className="w-3.5 h-3.5 shrink-0 text-secondary" fill="currentColor" aria-hidden="true" />;
    case 'cost7':
      return <Diamond className="w-3.5 h-3.5 shrink-0 text-[var(--cost-7)]" fill="currentColor" aria-hidden="true" />;
    case 'unlock':
      return <Lock className="w-3.5 h-3.5 shrink-0 text-secondary" aria-hidden="true" />;
    default:
      return <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" aria-hidden="true" />;
  }
}

export const MetaFilterToolbar: React.FC<MetaFilterToolbarProps> = ({
  filters,
  totalCount,
  filteredCount,
  onChange,
  dataSource = 'live_crawler',
  hasDailyTierList = false,
}) => {
  const { language, t } = usePreferences();
  const isPbeCurated = dataSource === 'pbe_curated';

  const [openDropdown, setOpenDropdown] = useState<'tier' | 'region' | 'mode' | null>(null);
  const [pbeRegionHintOpen, setPbeRegionHintOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const tierRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openDropdown && !pbeRegionHintOpen) return;

    const trigger = openDropdown === 'tier' ? tierRef : openDropdown === 'mode' ? modeRef : regionRef;
    const menu = trigger.current?.querySelector<HTMLElement>('[role="menu"], [role="status"]');
    if (menu && menu.getBoundingClientRect().bottom > window.innerHeight - 72) {
      trigger.current?.closest('section')?.scrollIntoView({ block: 'start' });
    }

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (
        tierRef.current &&
        regionRef.current &&
        modeRef.current &&
        target &&
        !tierRef.current.contains(target) &&
        !regionRef.current.contains(target) &&
        !modeRef.current.contains(target)
      ) {
        setOpenDropdown(null);
        setPbeRegionHintOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        trigger.current?.querySelector('button')?.focus({ preventScroll: true });
        setOpenDropdown(null);
        setPbeRegionHintOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown, pbeRegionHintOpen]);

  const updateFilter = <K extends keyof MetaFilterState>(
    key: K,
    value: MetaFilterState[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const activeTierOpt = TIER_OPTIONS.find((t) => t.value === filters.tier) ?? TIER_OPTIONS[0];
  const activeRegionOpt = REGION_OPTIONS.find((r) => r.value === filters.region) ?? REGION_OPTIONS[0];
  const activeDropdownModeOpt = MODE_OPTIONS.find((m) => m.value === filters.mode);

  const isSpicyTier = filters.tier === 'spicy' || filters.tier === 'SPECIAL';
  const isQuickSpicy = filters.mode === 'spicy';
  const isQuickPinned = filters.mode === 'pinned';

  const tierTriggerLabel = (() => {
    if (filters.tier === 'all') return language === 'vi' ? 'Hạng: Tất cả' : 'Tier: All';
    if (isSpicyTier) return language === 'vi' ? 'Hạng: Peak · Bài dị' : 'Tier: Peak · Off-meta';
    return `${language === 'vi' ? 'Hạng' : 'Tier'} ${filters.tier}`;
  })();

  const regionTriggerLabel = (() => {
    if (isPbeCurated && filters.region === 'all') {
      return language === 'vi' ? 'Khu vực' : 'Region';
    }
    if (filters.region === 'all') return language === 'vi' ? 'Máy chủ: Tất cả' : 'Region: All';
    return activeRegionOpt.code;
  })();

  const hasDropdownPlaystyle =
    filters.mode !== 'all' && filters.mode !== 'spicy' && filters.mode !== 'pinned';

  const modeTriggerLabel = (() => {
    if (!hasDropdownPlaystyle || !activeDropdownModeOpt) {
      return language === 'vi' ? 'Lối chơi: Tất cả' : 'Playstyle: All';
    }
    return language === 'vi' ? activeDropdownModeOpt.labelVi : activeDropdownModeOpt.labelEn;
  })();

  const hasActiveTier = filters.tier !== 'all';
  const hasActiveRegion = filters.region !== 'all';
  const hasActiveMode = filters.mode !== 'all';
  const activeDropdownCount =
    (hasActiveTier ? 1 : 0) + (hasActiveRegion ? 1 : 0) + (hasActiveMode ? 1 : 0);
  const hasAnyFilter =
    hasActiveTier || hasActiveRegion || hasActiveMode || filters.search.trim().length > 0;

  const handleResetAll = () => {
    onChange({
      tier: 'all',
      region: 'all',
      mode: 'all',
      sort: filters.sort,
      search: '',
    });
    setOpenDropdown(null);
  };

  const sortOptions: { value: SortOption; label: string }[] = [
    ...(hasDailyTierList
      ? [{ value: 'tier_list' as const, label: language === 'vi' ? 'Xếp hạng ngày' : 'Daily ranking' }]
      : []),
    { value: 'avg_placement', label: language === 'vi' ? 'Xếp: Hạng TB' : 'Sort: Avg Place' },
    ...(!isPbeCurated
      ? [{ value: 'pick_rate' as const, label: language === 'vi' ? 'Xếp: Chọn%' : 'Sort: Pick%' }]
      : []),
    { value: 'top4_rate', label: language === 'vi' ? 'Xếp: Top 4%' : 'Sort: Top 4%' },
    { value: 'win_rate', label: language === 'vi' ? 'Xếp: Thắng%' : 'Sort: Win%' },
  ];

  return (
    <section
      className="meta-toolbar sticky top-[var(--header-h)] z-30 bg-page"
      aria-label={language === 'vi' ? 'Bộ lọc đội hình meta' : 'Meta composition filters'}
    >
      <div className="meta-controls">
        <label className="meta-search flex relative items-center min-w-0 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-md px-2.5 focus-within:border-[var(--text-muted)] transition-colors duration-100">
          <Search
            className="w-4 h-4 text-on-surface-muted mr-2 shrink-0"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder={
              language === 'vi'
                ? 'Tìm đội hình, tướng, tộc/hệ...'
                : 'Search comp, unit, trait...'
            }
            aria-label={
              language === 'vi'
                ? 'Tìm kiếm tướng, tộc hệ, trang bị hoặc đội hình'
                : 'Search unit, trait, item or composition'
            }
            className="min-w-0 w-full bg-transparent border-0 p-0 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none"
          />
          <span aria-hidden>{t('station_search')}</span>
          {filters.search && (
            <button
              type="button"
              onClick={() => updateFilter('search', '')}
              aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
              className="ml-1 text-on-surface-muted hover:text-on-surface transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </label>

        {/* 1. TIER DROPDOWN */}
        <div ref={tierRef} className="meta-tier relative">
          <button
            type="button"
            onClick={() => setOpenDropdown((prev) => (prev === 'tier' ? null : 'tier'))}
            aria-haspopup="menu"
            aria-expanded={openDropdown === 'tier'}
            aria-label={
              language === 'vi'
                ? `Lọc theo Hạng: ${tierTriggerLabel}`
                : `Filter by Tier: ${tierTriggerLabel}`
            }
            className={cn(
              'px-2 inline-flex items-center justify-between gap-2 rounded-md border text-label font-semibold whitespace-nowrap select-none transition-colors duration-100 cursor-pointer',
              hasActiveTier
                ? 'station-active'
                : 'bg-surface-low border-hairline-strong text-on-surface hover:bg-surface-container'
            )}
          >
            {hasActiveTier && activeTierOpt.color && (
              <span
                className="w-2 h-2 rounded-none shrink-0"
                style={{ backgroundColor: activeTierOpt.color }}
                aria-hidden="true"
              />
            )}
            <span>{tierTriggerLabel}</span>
            <ChevronDown
              className={cn(
                'w-3 h-3 shrink-0 transition-transform duration-100 text-on-surface-muted',
                openDropdown === 'tier' && 'rotate-180 text-on-surface'
              )}
              aria-hidden="true"
            />
          </button>

          {openDropdown === 'tier' && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-1 w-52 z-50 rounded-lg border border-hairline-strong bg-surface-high p-1 shadow-[var(--shadow-popover)]"
            >
              {TIER_OPTIONS.map((opt) => {
                const active =
                  filters.tier === opt.value ||
                  (opt.value === 'SPECIAL' && filters.tier === 'spicy');
                const label = language === 'vi' ? opt.labelVi : opt.labelEn;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      updateFilter('tier', opt.value);
                      setOpenDropdown(null);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-label font-semibold transition-colors duration-100 whitespace-nowrap text-left cursor-pointer',
                      active
                        ? 'bg-surface-container text-on-surface'
                        : 'text-on-surface-muted hover:bg-surface-container hover:text-on-surface'
                    )}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-none shrink-0"
                        style={{
                          backgroundColor: opt.color ?? 'var(--border-strong)',
                        }}
                        aria-hidden="true"
                      />
                      <span className="whitespace-normal">{label}</span>
                    </span>
                    {active && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-on-surface" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          aria-expanded={mobileFiltersOpen}
          className={cn(
            'meta-toggle px-2.5 inline-flex items-center gap-1.5 rounded-md border text-label font-semibold whitespace-nowrap shrink-0 transition-colors duration-100',
            mobileFiltersOpen || activeDropdownCount > 0
              ? 'station-active'
              : 'bg-surface-low border-hairline-strong text-on-surface'
          )}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{language === 'vi' ? 'Lọc' : 'Filter'}</span>
          {activeDropdownCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-xs bg-[var(--accent-solid)] text-[var(--on-accent)] tabular-nums text-caption font-semibold">
              {activeDropdownCount}
            </span>
          )}
        </button>

        <div className={cn('meta-options', mobileFiltersOpen && 'is-open')}>
          {/* 2. REGION DROPDOWN (Soft-locked in PBE Curated mode) */}
          <div
            ref={regionRef}
            className="relative"
            onBlur={(e) => {
              if (
                pbeRegionHintOpen &&
                regionRef.current &&
                !regionRef.current.contains(e.relatedTarget as Node | null)
              ) {
                setPbeRegionHintOpen(false);
              }
            }}
          >
            <button
              type="button"
              aria-disabled={isPbeCurated || undefined}
              aria-describedby={isPbeCurated ? 'pbe-region-lock-desc' : undefined}
              onClick={() => {
                if (isPbeCurated) {
                  setOpenDropdown(null);
                  setPbeRegionHintOpen((prev) => !prev);
                  return;
                }
                setOpenDropdown((prev) => (prev === 'region' ? null : 'region'));
              }}
              aria-haspopup={isPbeCurated ? undefined : 'menu'}
              aria-expanded={isPbeCurated ? pbeRegionHintOpen : openDropdown === 'region'}
              title={
                isPbeCurated
                  ? language === 'vi'
                    ? 'Lọc theo khu vực khi có dữ liệu xếp hạng của bản hiện tại.'
                    : 'Filter by region once ranked data for this patch is available.'
                  : undefined
              }
              aria-label={
                language === 'vi'
                  ? `Lọc theo Khu vực: ${regionTriggerLabel}`
                  : `Filter by Region: ${regionTriggerLabel}`
              }
              className={cn(
                'px-2 inline-flex items-center justify-between gap-1.5 rounded-md border text-label font-semibold whitespace-nowrap select-none transition-colors duration-100',
                isPbeCurated
                  ? 'bg-surface-low border-hairline text-on-surface-subtle cursor-help hover:border-hairline-strong hover:text-on-surface-muted'
                  : hasActiveRegion
                    ? 'station-active cursor-pointer'
                    : 'bg-surface-low border-hairline-strong text-on-surface hover:bg-surface-container cursor-pointer'
              )}
            >
              <span>{regionTriggerLabel}</span>
              {!isPbeCurated && (
                <ChevronDown
                  className={cn(
                    'w-3 h-3 shrink-0 transition-transform duration-100 text-on-surface-muted',
                    openDropdown === 'region' && 'rotate-180 text-on-surface'
                  )}
                  aria-hidden="true"
                />
              )}
            </button>

            {isPbeCurated && (
              <span id="pbe-region-lock-desc" className="sr-only">
                {language === 'vi'
                  ? 'Lọc theo khu vực khi có dữ liệu xếp hạng của bản hiện tại.'
                  : 'Filter by region once ranked data for this patch is available.'}
              </span>
            )}

            {isPbeCurated && pbeRegionHintOpen && (
              <div
                role="status"
                className="absolute left-0 top-full mt-1 w-60 z-50 rounded-lg border border-hairline-strong bg-surface-high px-3 py-2 text-body-sm shadow-[var(--shadow-popover)] leading-relaxed text-on-surface-muted"
              >
                {language === 'vi'
                  ? 'Lọc theo khu vực khi có dữ liệu xếp hạng của bản hiện tại.'
                  : 'Filter by region once ranked data for this patch is available.'}
              </div>
            )}

            {!isPbeCurated && openDropdown === 'region' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-48 z-50 rounded-lg border border-hairline-strong bg-surface-high p-1 shadow-[var(--shadow-popover)]"
              >
                {REGION_OPTIONS.map((opt) => {
                  const active = filters.region === opt.value;
                  const label = language === 'vi' ? opt.labelVi : opt.labelEn;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        updateFilter('region', opt.value);
                        setOpenDropdown(null);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-label font-semibold transition-colors duration-100 whitespace-nowrap text-left cursor-pointer',
                        active
                          ? 'bg-surface-container text-on-surface'
                          : 'text-on-surface-muted hover:bg-surface-container hover:text-on-surface'
                      )}
                    >
                      <span className="whitespace-normal">{label}</span>
                      {active && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-on-surface" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. PLAYSTYLE / MODE DROPDOWN */}
          <div ref={modeRef} className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown((prev) => (prev === 'mode' ? null : 'mode'))}
              aria-haspopup="menu"
              aria-expanded={openDropdown === 'mode'}
              aria-label={
                language === 'vi' ? `Lối chơi: ${modeTriggerLabel}` : `Playstyle: ${modeTriggerLabel}`
              }
              className={cn(
                'px-2 inline-flex items-center justify-between gap-2 rounded-md border text-label font-semibold whitespace-nowrap select-none transition-colors duration-100 cursor-pointer',
                hasDropdownPlaystyle
                  ? 'station-active'
                  : 'bg-surface-low border-hairline-strong text-on-surface hover:bg-surface-container'
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{modeTriggerLabel}</span>
              </span>
              <ChevronDown
                className={cn(
                  'w-3 h-3 shrink-0 transition-transform duration-100 text-on-surface-muted',
                  openDropdown === 'mode' && 'rotate-180 text-on-surface'
                )}
                aria-hidden="true"
              />
            </button>

            {openDropdown === 'mode' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-56 z-50 rounded-lg border border-hairline-strong bg-surface-high overflow-hidden shadow-[var(--shadow-popover)]"
              >
                <div className="max-h-[360px] overflow-y-auto divide-y divide-hairline">
                  {MODE_GROUPS.map((group) => {
                    const groupItems = MODE_OPTIONS.filter((opt) => opt.group === group.id);
                    return (
                      <div key={group.id} className="py-1">
                        <div className="px-3 py-1 text-caption font-semibold text-on-surface-subtle">
                          {language === 'vi' ? group.labelVi : group.labelEn}
                        </div>
                        {groupItems.map((opt) => {
                          const active = filters.mode === opt.value;
                          const label = language === 'vi' ? opt.labelVi : opt.labelEn;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="menuitemradio"
                              aria-checked={active}
                              onClick={() => {
                                updateFilter('mode', opt.value);
                                setOpenDropdown(null);
                              }}
                              className={cn(
                                'w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-label font-semibold transition-colors duration-100 whitespace-nowrap text-left cursor-pointer',
                                active
                                  ? 'bg-surface-container text-on-surface'
                                  : 'text-on-surface-muted hover:bg-surface-container hover:text-on-surface'
                              )}
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                {renderModeIcon(opt.value)}
                                <span className="whitespace-normal">{label}</span>
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 shrink-0 text-on-surface" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 4. TWO FLAT QUICK TOGGLES (Bài Dị & Đã Ghim) */}
          <button
            type="button"
            aria-pressed={isQuickSpicy}
            onClick={() => updateFilter('mode', isQuickSpicy ? 'all' : 'spicy')}
            className={cn(
              'px-2 inline-flex items-center gap-1.5 rounded-md border text-label font-semibold whitespace-nowrap transition-colors duration-100 cursor-pointer',
              isQuickSpicy
                ? 'station-active'
                : 'bg-surface-low border-hairline-strong text-on-surface-muted hover:text-on-surface hover:bg-surface-container'
            )}
          >
            <Flame size={15} aria-hidden />
            <span>{language === 'vi' ? 'Bài dị' : 'Off-meta'}</span>
          </button>

          <button
            type="button"
            aria-pressed={isQuickPinned}
            onClick={() => updateFilter('mode', isQuickPinned ? 'all' : 'pinned')}
            className={cn(
              'px-2 inline-flex items-center gap-1.5 rounded-md border text-label font-semibold whitespace-nowrap transition-colors duration-100 cursor-pointer',
              isQuickPinned
                ? 'station-active'
                : 'bg-surface-low border-hairline-strong text-on-surface-muted hover:text-on-surface hover:bg-surface-container'
            )}
          >
            <Pin
              className="w-3.5 h-3.5 shrink-0"
              fill={isQuickPinned ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>{language === 'vi' ? 'Đã ghim' : 'Pinned'}</span>
          </button>

          {/* Reset All Button */}
          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleResetAll}
              className="px-2 inline-flex items-center gap-1.5 rounded-md border border-hairline bg-transparent hover:bg-surface-container text-label font-semibold text-on-surface-muted hover:text-on-surface transition-colors duration-100 whitespace-nowrap cursor-pointer"
              title={language === 'vi' ? 'Đặt lại tất cả bộ lọc' : 'Reset all filters'}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'vi' ? 'Đặt lại' : 'Reset'}</span>
            </button>
          )}

        </div>
        <div className="meta-sort">
          <span
            className="tabular-nums text-label text-on-surface-muted whitespace-nowrap"
            aria-live="polite"
          >
            {filteredCount === totalCount
              ? `${totalCount} ${language === 'vi' ? 'đội hình' : 'comps'}`
              : `${filteredCount} / ${totalCount} ${language === 'vi' ? 'đội hình' : 'comps'}`}
          </span>

          <CustomSelect
            options={sortOptions}
            value={filters.sort}
            onChange={(next) => updateFilter('sort', next as SortOption)}
            ariaLabel={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
            fixedWidthClass="w-auto"
            triggerClassName="h-9"
            size="md"
            align="right"
          />
        </div>
      </div>
    </section>
  );
};
