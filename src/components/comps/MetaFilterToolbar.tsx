'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowsDownUp,
  CaretDown,
  Check,
  Crown,
  Globe,
  Lightning,
  Lock,
  MagnifyingGlass,
  PushPin,
  SlidersHorizontal,
  Sparkle,
  TrendUp,
  X,
} from '@phosphor-icons/react';
import { RegionCode, SupportedLanguage } from '@/types/tft';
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
  bg?: string;
}

const TIER_OPTIONS: TierOption[] = [
  { value: 'all', labelVi: 'Tất Cả Hạng', labelEn: 'All Tiers' },
  {
    value: 'SPECIAL',
    labelVi: 'Bài Dị (Tier Special)',
    labelEn: 'Spicy (Tier Special)',
    color: '#14B8A6',
    bg: 'rgba(20, 184, 166, 0.14)',
  },
  {
    value: 'S',
    labelVi: 'Hạng S (Tối Thượng)',
    labelEn: 'Tier S (Optimal)',
    color: 'var(--tier-s)',
    bg: 'var(--tier-s-bg)',
  },
  {
    value: 'A',
    labelVi: 'Hạng A (Rất Mạnh)',
    labelEn: 'Tier A (Strong)',
    color: 'var(--tier-a)',
    bg: 'var(--tier-a-bg)',
  },
  {
    value: 'B',
    labelVi: 'Hạng B (Ổn Định)',
    labelEn: 'Tier B (Playable)',
    color: 'var(--tier-b)',
    bg: 'var(--tier-b-bg)',
  },
  {
    value: 'C',
    labelVi: 'Hạng C (Tình Huống)',
    labelEn: 'Tier C (Situational)',
    color: 'var(--tier-c)',
    bg: 'var(--tier-c-bg)',
  },
  {
    value: 'D',
    labelVi: 'Hạng D (Yếu)',
    labelEn: 'Tier D (Weak)',
    color: 'var(--tier-d)',
    bg: 'var(--tier-d-bg)',
  },
];

interface RegionOption {
  value: RegionFilter;
  labelVi: string;
  labelEn: string;
  code: string;
}

const REGION_OPTIONS: RegionOption[] = [
  { value: 'all', labelVi: 'Tất Cả Khu Vực', labelEn: 'All Regions', code: 'ALL' },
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
  { value: 'all', labelVi: 'Tất Cả Lối Chơi', labelEn: 'All Playstyles', group: 'tempo' },
  { value: 'fast8', labelVi: 'Fast 8', labelEn: 'Fast 8', group: 'tempo' },
  { value: 'fast9', labelVi: 'Fast 9 / Exodia', labelEn: 'Fast 9 / Exodia', group: 'tempo' },
  { value: 'reroll_1g', labelVi: 'Reroll 1 Vàng', labelEn: '1-Cost Reroll', group: 'reroll' },
  { value: 'reroll_2g', labelVi: 'Reroll 2 Vàng', labelEn: '2-Cost Reroll', group: 'reroll' },
  { value: 'reroll_3g', labelVi: 'Reroll 3 Vàng', labelEn: '3-Cost Reroll', group: 'reroll' },
  { value: 'hero_augment', labelVi: 'Lõi Anh Hùng', labelEn: 'Hero Augment', group: 'special' },
  { value: 'cost7', labelVi: 'Đội Hình 7 Vàng', labelEn: '7-Cost Exodia', group: 'special' },
  { value: 'unlock', labelVi: 'Mở Khóa Chuỗi', labelEn: 'Unlock Chains', group: 'special' },
];

const MODE_GROUPS: Array<{ id: ModeChoice['group']; labelVi: string; labelEn: string }> = [
  { id: 'tempo', labelVi: 'Nhịp Độ Trận Đấu', labelEn: 'Match Tempo' },
  { id: 'reroll', labelVi: 'Slow Roll', labelEn: 'Reroll' },
  { id: 'special', labelVi: 'Cơ Chế Mùa 19', labelEn: 'Set 19 Mechanics' },
];

function renderModeIcon(mode: ModeFilter): React.ReactNode {
  switch (mode) {
    case 'hero_augment':
      return <Sparkle className="w-3.5 h-3.5 shrink-0 text-amber-500" weight="fill" aria-hidden="true" />;
    case 'reroll_1g':
    case 'reroll_2g':
    case 'reroll_3g':
      return <ArrowsClockwise className="w-3.5 h-3.5 shrink-0 text-emerald-500" weight="duotone" aria-hidden="true" />;
    case 'fast8':
      return <TrendUp className="w-3.5 h-3.5 shrink-0 text-blue-500" weight="bold" aria-hidden="true" />;
    case 'fast9':
      return <Crown className="w-3.5 h-3.5 shrink-0 text-yellow-500" weight="fill" aria-hidden="true" />;
    case 'spicy':
      return <Lightning className="w-3.5 h-3.5 shrink-0 text-amber-500" weight="fill" aria-hidden="true" />;
    case 'pinned':
      return <PushPin className="w-3.5 h-3.5 shrink-0 text-sky-400" weight="fill" aria-hidden="true" />;
    case 'cost7':
      return <Sparkle className="w-3.5 h-3.5 shrink-0 text-teal-400" weight="duotone" aria-hidden="true" />;
    case 'unlock':
      return <Lock className="w-3.5 h-3.5 shrink-0 text-purple-400" weight="duotone" aria-hidden="true" />;
    case 'all':
    default:
      return <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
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

  // Popover state for 3 menus + mobile collapsible filter drawer + PBE region hint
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

  // ── Labels computation ──────────────────────────────────────────────────
  const activeTierOpt = TIER_OPTIONS.find((t) => t.value === filters.tier) ?? TIER_OPTIONS[0];
  const activeRegionOpt = REGION_OPTIONS.find((r) => r.value === filters.region) ?? REGION_OPTIONS[0];
  const activeModeOpt = MODE_OPTIONS.find((m) => m.value === filters.mode) ?? MODE_OPTIONS[0];

  const isSpicyTier = filters.tier === 'spicy' || filters.tier === 'SPECIAL';

  const tierTriggerLabel = (() => {
    if (filters.tier === 'all') return language === 'vi' ? 'Hạng: Tất Cả' : 'Tier: All';
    if (isSpicyTier) {
      return language === 'vi' ? 'Bài Dị' : 'Special';
    }
    return `${language === 'vi' ? 'Hạng' : 'Tier'} ${filters.tier}`;
  })();

  const regionTriggerLabel = (() => {
    if (isPbeCurated && filters.region === 'all') {
      return language === 'vi' ? 'Khu Vực: PBE' : 'Region: PBE';
    }
    if (filters.region === 'all') return language === 'vi' ? 'Khu Vực: Tất Cả' : 'Region: All';
    return activeRegionOpt.code;
  })();

  const modeTriggerLabel = (() => {
    if (filters.mode === 'all') return language === 'vi' ? 'Lối Chơi' : 'Playstyle';
    return language === 'vi' ? activeModeOpt.labelVi : activeModeOpt.labelEn;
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
    { value: 'avg_placement', label: language === 'vi' ? 'Hạng TB' : 'Avg Place' },
    ...(!isPbeCurated
      ? [{ value: 'pick_rate' as const, label: language === 'vi' ? 'Độ Phổ Biến' : 'Pick Rate' }]
      : []),
    { value: 'win_rate', label: language === 'vi' ? 'Tỉ Lệ Thắng' : 'Win Rate' },
    { value: 'top4_rate', label: language === 'vi' ? 'Tỉ Lệ Top 4' : 'Top 4' },
  ];

  return (
    <div
      className="w-full surface-card p-2 md:p-2.5 relative z-20"
      role="region"
      aria-label={language === 'vi' ? 'Bộ lọc đội hình meta' : 'Meta composition filters'}
    >
      <div className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2">
        {/* ── Mobile Top Compact Row (<md): Search + Filter Toggle + Sort ── */}
        <div className="flex md:hidden items-center gap-1.5 w-full">
          <div className="relative flex-1 min-w-0">
            <MagnifyingGlass
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder={
                language === 'vi'
                  ? 'Tìm tướng, bài...'
                  : 'Search unit, comp...'
              }
              aria-label={
                language === 'vi'
                  ? 'Tìm kiếm tướng, tộc hệ, trang bị hoặc đội hình'
                  : 'Search unit, trait, item or composition'
              }
              className="w-full h-9 bg-[var(--bg-slot)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45 rounded-[8px] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-colors duration-150"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className={cn(
              'h-9 px-2.5 inline-flex items-center gap-1.5 rounded-[8px] border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors',
              mobileFiltersOpen || activeDropdownCount > 0
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                : 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-subtle)]'
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />
            <span>{language === 'vi' ? 'Lọc' : 'Filter'}</span>
            {activeDropdownCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent-primary)] text-[var(--accent-gold-text)] text-[10px] font-bold tabular-nums">
                {activeDropdownCount}
              </span>
            )}
          </button>

          <CustomSelect
            options={sortOptions}
            value={filters.sort}
            onChange={(next) => updateFilter('sort', next as SortOption)}
            ariaLabel={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
            fixedWidthClass="w-[108px]"
            triggerClassName="h-9"
            size="md"
            align="right"
          />
        </div>

        {/* ── Left Cluster: Tier Dropdown + Region Dropdown + Mode/Playstyle Dropdown + Reset ── */}
        <div
          className={cn(
            'flex-wrap items-center gap-1.5 sm:gap-2',
            mobileFiltersOpen ? 'flex pt-1 border-t border-[var(--divider-hairline)] md:pt-0 md:border-t-0' : 'hidden md:flex'
          )}
        >
          {/* 1. TIER DROPDOWN */}
          <div ref={tierRef} className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown((prev) => (prev === 'tier' ? null : 'tier'))}
              aria-haspopup="menu"
              aria-expanded={openDropdown === 'tier'}
              aria-label={language === 'vi' ? `Lọc theo Hạng: ${tierTriggerLabel}` : `Filter by Tier: ${tierTriggerLabel}`}
              className={cn(
                'h-9 md:h-[32px] px-2.5 inline-flex items-center justify-between gap-1.5 rounded-[8px] border text-xs font-semibold whitespace-nowrap select-none transition-all duration-150 active:scale-[0.985]',
                hasActiveTier
                  ? isSpicyTier
                    ? 'bg-teal-500/[0.15] text-teal-600 dark:text-teal-300 border-teal-500/40 font-bold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold shadow-xs'
                  : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              )}
            >
              {isSpicyTier ? (
                <Lightning className="w-3.5 h-3.5 shrink-0 text-teal-500" weight="fill" aria-hidden="true" />
              ) : (
                hasActiveTier &&
                activeTierOpt.color && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: activeTierOpt.color }}
                    aria-hidden="true"
                  />
                )
              )}
              <span>{tierTriggerLabel}</span>
              <CaretDown
                className={cn(
                  'w-3 h-3 shrink-0 transition-transform duration-150 text-[var(--text-muted)]',
                  openDropdown === 'tier' && 'rotate-180'
                )}
                weight="bold"
                aria-hidden="true"
              />
            </button>

            {/* Tier Popover Menu (conditionally mounted so 0 focusables inside hidden DOM) */}
            {openDropdown === 'tier' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1.5 w-48 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--dropdown-bg)] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] p-0 overflow-hidden origin-top-left"
              >
                <div className="px-3.5 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {language === 'vi' ? 'Chọn Hạng Đội Hình' : 'Select Tier'}
                </div>
                <div className="py-1">
                  {TIER_OPTIONS.map((opt) => {
                    const active = filters.tier === opt.value;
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
                          'w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap text-left focus:outline-none focus-visible:bg-[var(--bg-elevated)] focus-visible:text-[var(--text-primary)]',
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          {opt.color ? (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: opt.color }}
                              aria-hidden="true"
                            />
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full bg-[var(--text-muted)] shrink-0 opacity-40" />
                          )}
                          <span className="truncate">{label}</span>
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" weight="bold" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2. REGION DROPDOWN (Soft-locked in PBE Curated mode, focusable for keyboard/touch hint) */}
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
              aria-label={language === 'vi' ? `Lọc theo Khu vực: ${regionTriggerLabel}` : `Filter by Region: ${regionTriggerLabel}`}
              className={cn(
                'h-9 md:h-[32px] px-2.5 inline-flex items-center justify-between gap-1.5 rounded-[8px] border text-xs font-semibold whitespace-nowrap select-none transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                isPbeCurated
                  ? 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-muted)] opacity-75 cursor-help hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]'
                  : hasActiveRegion
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold shadow-xs active:scale-[0.985]'
                  : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] active:scale-[0.985]'
              )}
            >
              <Globe className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" weight="duotone" />
              <span>{regionTriggerLabel}</span>
              {!isPbeCurated && (
                <CaretDown
                  className={cn(
                    'w-3 h-3 shrink-0 transition-transform duration-150 text-[var(--text-muted)]',
                    openDropdown === 'region' && 'rotate-180'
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
                className="absolute left-0 top-full mt-1.5 w-60 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--dropdown-bg)] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]"
              >
                {language === 'vi'
                  ? 'Mở khi có dữ liệu Rank chính thức (đang hiển thị Giáo án PBE).'
                  : 'Unlocks when live ranked telemetry is active (PBE Curated mode).'}
              </div>
            )}

            {/* Region Popover Menu */}
            {!isPbeCurated && openDropdown === 'region' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1.5 w-48 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--dropdown-bg)] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] p-0 overflow-hidden origin-top-left"
              >
                <div className="px-3.5 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {language === 'vi' ? 'Khu Vực Máy Chủ' : 'Server Region'}
                </div>
                <div className="py-1">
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
                          'w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap text-left focus:outline-none focus-visible:bg-[var(--bg-elevated)] focus-visible:text-[var(--text-primary)]',
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        <span className="truncate">{label}</span>
                        {active && (
                          <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" weight="bold" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. MODE & PLAYSTYLE DROPDOWN (Grouped, click-only) */}
          <div ref={modeRef} className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown((prev) => (prev === 'mode' ? null : 'mode'))}
              aria-haspopup="menu"
              aria-expanded={openDropdown === 'mode'}
              aria-label={language === 'vi' ? `Lối chơi: ${modeTriggerLabel}` : `Playstyle: ${modeTriggerLabel}`}
              className={cn(
                'h-9 md:h-[32px] px-2.5 inline-flex items-center justify-between gap-1.5 rounded-[8px] border text-xs font-semibold whitespace-nowrap select-none transition-all duration-150 active:scale-[0.985]',
                hasActiveMode
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] font-bold'
                  : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                {renderModeIcon(filters.mode)}
                <span>{modeTriggerLabel}</span>
              </span>
              <CaretDown
                className={cn(
                  'w-3 h-3 shrink-0 transition-transform duration-150',
                  hasActiveMode ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]',
                  openDropdown === 'mode' && 'rotate-180'
                )}
                weight="bold"
                aria-hidden="true"
              />
            </button>

            {/* Mode Popover Menu */}
            {openDropdown === 'mode' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1.5 w-56 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--dropdown-bg)] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] p-0 overflow-hidden origin-top-left"
              >
                <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--divider-hairline)]">
                  {MODE_GROUPS.map((group) => {
                    const groupItems = MODE_OPTIONS.filter((opt) => opt.group === group.id);
                    return (
                      <div key={group.id} className="py-1">
                        <div className="px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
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
                                'w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap text-left focus:outline-none focus-visible:bg-[var(--bg-elevated)] focus-visible:text-[var(--text-primary)]',
                                active
                                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                              )}
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                {renderModeIcon(opt.value)}
                                <span className="truncate">{label}</span>
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" weight="bold" />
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

          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleResetAll}
              className="h-9 md:h-[32px] px-2.5 inline-flex items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
              title={language === 'vi' ? 'Đặt lại tất cả bộ lọc' : 'Reset all filters'}
            >
              <ArrowCounterClockwise className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              <span>{language === 'vi' ? 'Đặt lại' : 'Reset'}</span>
            </button>
          )}

          {/* Mobile Result Count Badge inside expanded drawer */}
          <span className="md:hidden ml-auto text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
            {filteredCount}/{totalCount} {language === 'vi' ? 'bài' : 'comps'}
          </span>
        </div>

        {/* ── Desktop Right Cluster (wraps cleanly onto row 2 at 768px md, inline at >= 1024px lg) ── */}
        <div className="hidden md:flex flex-wrap lg:flex-nowrap items-center gap-2 w-full lg:w-auto lg:flex-initial justify-between lg:justify-end min-w-0">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] lg:w-[252px]">
            <MagnifyingGlass
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder={
                language === 'vi'
                  ? 'Tìm tướng, tộc/hệ, đồ, bài...'
                  : 'Search unit, trait, item, comp...'
              }
              aria-label={
                language === 'vi'
                  ? 'Tìm kiếm tướng, tộc hệ, trang bị hoặc đội hình'
                  : 'Search unit, trait, item or composition'
              }
              className="w-full h-9 md:h-[32px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45 rounded-[8px] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-colors duration-150"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            )}
          </div>

          {/* Sort Selector (CustomSelect) */}
          <CustomSelect
            options={sortOptions}
            value={filters.sort}
            onChange={(next) => updateFilter('sort', next as SortOption)}
            ariaLabel={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
            fixedWidthClass="w-[144px]"
            size="sm"
            icon={<ArrowsDownUp className="w-3 h-3" aria-hidden="true" />}
            align="right"
          />

          {/* Result Count Pill */}
          <div
            className="h-9 md:h-[32px] inline-flex items-center justify-center min-w-[82px] px-2.5 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap shrink-0"
            aria-live="polite"
          >
            <span className="text-[var(--text-primary)] font-bold">{filteredCount}</span>
            <span className="text-[var(--text-muted)] mx-0.5">/</span>
            <span>{totalCount}</span>
            <span className="ml-1 text-[var(--text-muted)]">
              {language === 'vi' ? 'bài' : 'comps'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
