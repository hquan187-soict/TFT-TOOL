'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowsDownUp,
  CaretDown,
  Check,
  Crown,
  Diamond,
  Globe,
  Lock,
  MagnifyingGlass,
  PushPin,
  SlidersHorizontal,
  TrendUp,
  X,
} from '@phosphor-icons/react';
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
export type SortOption = 'avg_placement' | 'pick_rate' | 'win_rate' | 'top4_rate';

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
    labelVi: 'Bài Dị (Special)',
    labelEn: 'Special / Off-Meta',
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
      return <Diamond className="w-3.5 h-3.5 shrink-0 text-secondary" weight="fill" aria-hidden="true" />;
    case 'reroll_1g':
    case 'reroll_2g':
    case 'reroll_3g':
      return <ArrowsClockwise className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" weight="bold" aria-hidden="true" />;
    case 'fast8':
      return <TrendUp className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" weight="bold" aria-hidden="true" />;
    case 'fast9':
      return <Crown className="w-3.5 h-3.5 shrink-0 text-secondary" weight="fill" aria-hidden="true" />;
    case 'cost7':
      return <Diamond className="w-3.5 h-3.5 shrink-0 text-[var(--cost-7)]" weight="fill" aria-hidden="true" />;
    case 'unlock':
      return <Lock className="w-3.5 h-3.5 shrink-0 text-secondary" weight="bold" aria-hidden="true" />;
    default:
      return <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" weight="bold" aria-hidden="true" />;
  }
}

export const MetaFilterToolbar: React.FC<MetaFilterToolbarProps> = ({
  filters,
  totalCount,
  filteredCount,
  onChange,
  dataSource = 'live_crawler',
}) => {
  const { language } = usePreferences();
  const isPbeCurated = dataSource === 'pbe_curated';

  const [openDropdown, setOpenDropdown] = useState<'tier' | 'region' | 'mode' | null>(null);
  const [pbeRegionHintOpen, setPbeRegionHintOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const tierRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openDropdown && !pbeRegionHintOpen) return;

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
    if (isSpicyTier) return language === 'vi' ? 'Hạng: Bài Dị' : 'Tier: Special';
    return `${language === 'vi' ? 'Hạng' : 'Tier'} ${filters.tier}`;
  })();

  const regionTriggerLabel = (() => {
    if (isPbeCurated && filters.region === 'all') {
      return language === 'vi' ? 'Khu vực: PBE' : 'Region: PBE';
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
    { value: 'avg_placement', label: language === 'vi' ? 'Xếp: Hạng TB' : 'Sort: Avg Place' },
    ...(!isPbeCurated
      ? [{ value: 'pick_rate' as const, label: language === 'vi' ? 'Xếp: Chọn%' : 'Sort: Pick%' }]
      : []),
    { value: 'top4_rate', label: language === 'vi' ? 'Xếp: Top 4%' : 'Sort: Top 4%' },
    { value: 'win_rate', label: language === 'vi' ? 'Xếp: Thắng%' : 'Sort: Win%' },
  ];

  return (
    <section
      className="w-full pb-3.5 border-b border-hairline relative z-20"
      aria-label={language === 'vi' ? 'Bộ lọc đội hình meta' : 'Meta composition filters'}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* ── Mobile Top Compact Row (<md): Search + Filter Toggle + Sort ── */}
        <div className="flex md:hidden items-center gap-1.5 w-full">
          <label className="relative flex items-center flex-1 min-w-0 h-9 bg-surface-lowest border border-hairline-strong rounded-sm px-2.5 focus-within:border-primary transition-colors duration-100">
            <MagnifyingGlass
              className="w-4 h-4 text-on-surface-muted mr-2 shrink-0"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder={
                language === 'vi' ? 'Tìm đội hình, tướng...' : 'Search comp, unit...'
              }
              aria-label={
                language === 'vi'
                  ? 'Tìm kiếm tướng, tộc hệ, trang bị hoặc đội hình'
                  : 'Search unit, trait, item or composition'
              }
              className="w-full bg-transparent border-0 p-0 text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                className="ml-1 text-on-surface-muted hover:text-on-surface transition-colors"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            )}
          </label>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className={cn(
              'h-9 px-2.5 inline-flex items-center gap-1.5 rounded-sm border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-100',
              mobileFiltersOpen || activeDropdownCount > 0
                ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface'
                : 'bg-surface-low border-hairline-strong text-on-surface'
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
            <span>{language === 'vi' ? 'Lọc' : 'Filter'}</span>
            {activeDropdownCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-none bg-primary text-on-primary font-mono text-[10px] font-bold tabular-nums">
                {activeDropdownCount}
              </span>
            )}
          </button>

          <CustomSelect
            options={sortOptions}
            value={filters.sort}
            onChange={(next) => updateFilter('sort', next as SortOption)}
            ariaLabel={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
            fixedWidthClass="w-[126px]"
            triggerClassName="h-9 bg-surface-low border-hairline-strong"
            size="md"
            align="right"
          />
        </div>

        {/* ── Left Cluster: Desktop Search + Tier + Region + Playstyle + Flat Quick Toggles + Reset ── */}
        <div
          className={cn(
            'flex-wrap items-center gap-2 flex-1 min-w-0',
            mobileFiltersOpen
              ? 'flex pt-2 border-t border-hairline md:pt-0 md:border-t-0'
              : 'hidden md:flex'
          )}
        >
          {/* Desktop Instant Search Input */}
          <label className="hidden md:flex relative items-center w-56 xl:w-64 h-9 bg-surface-lowest border border-hairline-strong rounded-sm px-3 focus-within:border-primary transition-colors duration-100">
            <MagnifyingGlass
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
              className="w-full bg-transparent border-0 p-0 text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                className="ml-1 text-on-surface-muted hover:text-on-surface transition-colors"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            )}
          </label>

          {/* 1. TIER DROPDOWN */}
          <div ref={tierRef} className="relative">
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
                'h-9 px-3 inline-flex items-center justify-between gap-2 rounded-sm border font-label text-xs font-semibold whitespace-nowrap select-none transition-colors duration-100 cursor-pointer',
                hasActiveTier
                  ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface'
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
              <CaretDown
                className={cn(
                  'w-3 h-3 shrink-0 transition-transform duration-100 text-on-surface-muted',
                  openDropdown === 'tier' && 'rotate-180 text-primary-text'
                )}
                weight="bold"
                aria-hidden="true"
              />
            </button>

            {openDropdown === 'tier' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-52 z-50 rounded-sm border border-hairline-strong bg-surface-high py-1"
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
                        'w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold transition-colors duration-100 whitespace-nowrap text-left cursor-pointer',
                        active
                          ? 'bg-primary-container text-on-surface'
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
                        <span className="truncate">{label}</span>
                      </span>
                      {active && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-primary-text" weight="bold" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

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
                    ? 'Mở khi có dữ liệu Rank chính thức (đang hiển thị Giáo án PBE)'
                    : 'Unlocks when live ranked telemetry is active (PBE Curated mode)'
                  : undefined
              }
              aria-label={
                language === 'vi'
                  ? `Lọc theo Khu vực: ${regionTriggerLabel}`
                  : `Filter by Region: ${regionTriggerLabel}`
              }
              className={cn(
                'h-9 px-3 inline-flex items-center justify-between gap-1.5 rounded-sm border font-mono text-xs font-semibold whitespace-nowrap select-none transition-colors duration-100',
                isPbeCurated
                  ? 'bg-surface-low border-hairline text-on-surface-subtle cursor-help hover:border-hairline-strong hover:text-on-surface-muted'
                  : hasActiveRegion
                    ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface cursor-pointer'
                    : 'bg-surface-low border-hairline-strong text-on-surface hover:bg-surface-container cursor-pointer'
              )}
            >
              <Globe className="w-3.5 h-3.5 shrink-0 text-on-surface-muted" weight="bold" aria-hidden="true" />
              <span>{regionTriggerLabel}</span>
              {!isPbeCurated && (
                <CaretDown
                  className={cn(
                    'w-3 h-3 shrink-0 transition-transform duration-100 text-on-surface-muted',
                    openDropdown === 'region' && 'rotate-180 text-primary-text'
                  )}
                  weight="bold"
                  aria-hidden="true"
                />
              )}
            </button>

            {isPbeCurated && (
              <span id="pbe-region-lock-desc" className="sr-only">
                {language === 'vi'
                  ? 'Mở khi có dữ liệu Rank chính thức (đang hiển thị Giáo án PBE).'
                  : 'Unlocks when live ranked telemetry is active (PBE Curated mode).'}
              </span>
            )}

            {isPbeCurated && pbeRegionHintOpen && (
              <div
                role="status"
                className="absolute left-0 top-full mt-1 w-60 z-50 rounded-sm border border-hairline-strong bg-surface-high px-3 py-2 text-xs leading-relaxed text-on-surface-muted"
              >
                {language === 'vi'
                  ? 'Mở khi có dữ liệu Rank chính thức (đang hiển thị Giáo án PBE).'
                  : 'Unlocks when live ranked telemetry is active (PBE Curated mode).'}
              </div>
            )}

            {!isPbeCurated && openDropdown === 'region' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-48 z-50 rounded-sm border border-hairline-strong bg-surface-high py-1"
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
                        'w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold transition-colors duration-100 whitespace-nowrap text-left cursor-pointer',
                        active
                          ? 'bg-primary-container text-on-surface'
                          : 'text-on-surface-muted hover:bg-surface-container hover:text-on-surface'
                      )}
                    >
                      <span className="truncate">{label}</span>
                      {active && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-primary-text" weight="bold" />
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
                'h-9 px-3 inline-flex items-center justify-between gap-2 rounded-sm border font-label text-xs font-semibold whitespace-nowrap select-none transition-colors duration-100 cursor-pointer',
                hasDropdownPlaystyle
                  ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface'
                  : 'bg-surface-low border-hairline-strong text-on-surface hover:bg-surface-container'
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                {renderModeIcon(hasDropdownPlaystyle ? filters.mode : 'all')}
                <span>{modeTriggerLabel}</span>
              </span>
              <CaretDown
                className={cn(
                  'w-3 h-3 shrink-0 transition-transform duration-100 text-on-surface-muted',
                  openDropdown === 'mode' && 'rotate-180 text-primary-text'
                )}
                weight="bold"
                aria-hidden="true"
              />
            </button>

            {openDropdown === 'mode' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-56 z-50 rounded-sm border border-hairline-strong bg-surface-high overflow-hidden"
              >
                <div className="max-h-[360px] overflow-y-auto divide-y divide-hairline">
                  {MODE_GROUPS.map((group) => {
                    const groupItems = MODE_OPTIONS.filter((opt) => opt.group === group.id);
                    return (
                      <div key={group.id} className="py-1">
                        <div className="px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-on-surface-subtle">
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
                                'w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold transition-colors duration-100 whitespace-nowrap text-left cursor-pointer',
                                active
                                  ? 'bg-primary-container text-on-surface'
                                  : 'text-on-surface-muted hover:bg-surface-container hover:text-on-surface'
                              )}
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                {renderModeIcon(opt.value)}
                                <span className="truncate">{label}</span>
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 shrink-0 text-primary-text" weight="bold" />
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
              'h-9 px-3 inline-flex items-center gap-1.5 rounded-sm border font-label text-xs font-semibold whitespace-nowrap transition-colors duration-100 cursor-pointer',
              isQuickSpicy
                ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface'
                : 'bg-surface-low border-hairline-strong text-on-surface-muted hover:text-on-surface hover:bg-surface-container'
            )}
          >
            <span className="w-2 h-2 bg-tier-special rounded-none shrink-0" aria-hidden="true" />
            <span>{language === 'vi' ? 'Bài Dị' : 'Off-Meta'}</span>
          </button>

          <button
            type="button"
            aria-pressed={isQuickPinned}
            onClick={() => updateFilter('mode', isQuickPinned ? 'all' : 'pinned')}
            className={cn(
              'h-9 px-3 inline-flex items-center gap-1.5 rounded-sm border font-label text-xs font-semibold whitespace-nowrap transition-colors duration-100 cursor-pointer',
              isQuickPinned
                ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface'
                : 'bg-surface-low border-hairline-strong text-on-surface-muted hover:text-on-surface hover:bg-surface-container'
            )}
          >
            <PushPin
              className="w-3.5 h-3.5 shrink-0"
              weight={isQuickPinned ? 'fill' : 'regular'}
              aria-hidden="true"
            />
            <span>{language === 'vi' ? 'Đã Ghim' : 'Pinned'}</span>
          </button>

          {/* Reset All Button */}
          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleResetAll}
              className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-sm border border-hairline bg-surface-lowest hover:bg-surface-container hover:border-primary text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors duration-100 whitespace-nowrap cursor-pointer"
              title={language === 'vi' ? 'Đặt lại tất cả bộ lọc' : 'Reset all filters'}
            >
              <ArrowCounterClockwise className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              <span>{language === 'vi' ? 'Đặt lại' : 'Reset'}</span>
            </button>
          )}

          {/* Mobile Result Count inside expanded drawer */}
          <span className="md:hidden ml-auto font-mono text-[11px] font-semibold text-on-surface-muted tabular-nums">
            {filteredCount}/{totalCount} {language === 'vi' ? 'đội hình' : 'comps'}
          </span>
        </div>

        {/* ── Desktop Right Cluster: Live Result Counter + Sort Selector ── */}
        <div className="hidden md:flex items-center justify-between lg:justify-end gap-3 shrink-0">
          <span
            className="font-mono text-xs text-on-surface-muted tabular-nums whitespace-nowrap"
            aria-live="polite"
          >
            {language === 'vi'
              ? `Hiển thị ${filteredCount} / ${totalCount} đội hình`
              : `Showing ${filteredCount} / ${totalCount} comps`}
          </span>

          <CustomSelect
            options={sortOptions}
            value={filters.sort}
            onChange={(next) => updateFilter('sort', next as SortOption)}
            ariaLabel={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
            fixedWidthClass="w-[152px]"
            triggerClassName="h-9 bg-surface-low border-hairline-strong"
            size="md"
            icon={<ArrowsDownUp className="w-3.5 h-3.5" aria-hidden="true" />}
            align="right"
          />
        </div>
      </div>
    </section>
  );
};
