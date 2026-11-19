'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowsClockwise,
  ArrowsDownUp,
  CaretDown,
  Check,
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
import { cn } from '@/lib/utils';

export type TierFilter = 'all' | 'S' | 'A' | 'B' | 'C' | 'D';
export type RegionFilter = 'all' | RegionCode;
export type ModeFilter =
  | 'all'
  | 'spicy'
  | 'pinned'
  | 'fast8'
  | 'slowroll'
  | 'cost7'
  | 'unlock';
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
}

const TIER_VALUES: TierFilter[] = ['all', 'S', 'A', 'B', 'C', 'D'];

const TIER_TOKEN_MAP: Record<Exclude<TierFilter, 'all'>, { color: string; bg: string }> = {
  S: { color: 'var(--tier-s)', bg: 'var(--tier-s-bg)' },
  A: { color: 'var(--tier-a)', bg: 'var(--tier-a-bg)' },
  B: { color: 'var(--tier-b)', bg: 'var(--tier-b-bg)' },
  C: { color: 'var(--tier-c)', bg: 'var(--tier-c-bg)' },
  D: { color: 'var(--tier-d)', bg: 'var(--tier-d-bg)' },
};

const REGION_OPTIONS: { label: string; value: RegionFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'VN2', value: 'vn2' },
  { label: 'KR', value: 'kr' },
  { label: 'NA1', value: 'na1' },
  { label: 'EUW1', value: 'euw1' },
];

interface ModeChoice {
  value: ModeFilter;
  labelVi: string;
  labelEn: string;
}

const MODE_OPTIONS: ModeChoice[] = [
  { value: 'all', labelVi: 'Tất Cả', labelEn: 'All' },
  { value: 'spicy', labelVi: 'Bài Dị', labelEn: 'Spicy' },
  { value: 'pinned', labelVi: 'Đã Ghim', labelEn: 'Pinned' },
  { value: 'fast8', labelVi: 'Fast 8 / Lên 9', labelEn: 'Fast 8 / Lvl 9' },
  { value: 'slowroll', labelVi: 'Slow Roll', labelEn: 'Slow Roll' },
  { value: 'cost7', labelVi: 'Đội Hình 7 Vàng', labelEn: '7-Cost Exodia' },
  { value: 'unlock', labelVi: 'Mở Khóa Chuỗi', labelEn: 'Unlock Chains' },
];

function getModeLabel(mode: ModeFilter, language: SupportedLanguage): string {
  const found = MODE_OPTIONS.find((opt) => opt.value === mode) ?? MODE_OPTIONS[0];
  return language === 'vi' ? found.labelVi : found.labelEn;
}

function renderModeIcon(mode: ModeFilter): React.ReactNode {
  switch (mode) {
    case 'spicy':
      return <Lightning className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
    case 'pinned':
      return <PushPin className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
    case 'fast8':
      return <TrendUp className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
    case 'slowroll':
      return <ArrowsClockwise className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
    case 'cost7':
      return <Sparkle className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
    case 'unlock':
      return <Lock className="w-3.5 h-3.5 shrink-0" weight="duotone" aria-hidden="true" />;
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
}) => {
  const { language } = usePreferences();
  const [isModeOpen, setIsModeOpen] = useState(false);
  const modeMenuRef = useRef<HTMLDivElement>(null);
  const modeTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isModeOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (modeMenuRef.current && target && !modeMenuRef.current.contains(target)) {
        setIsModeOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModeOpen(false);
        modeTriggerRef.current?.focus();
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
  }, [isModeOpen]);

  const updateFilter = <K extends keyof MetaFilterState>(
    key: K,
    value: MetaFilterState[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const allLabel = language === 'vi' ? 'Tất Cả' : 'All';
  const activeModeLabel = getModeLabel(filters.mode, language);
  const hasActiveMode = filters.mode !== 'all';

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'avg_placement', label: language === 'vi' ? 'Hạng TB' : 'Avg Place' },
    { value: 'pick_rate', label: language === 'vi' ? 'Độ Phổ Biến' : 'Pick Rate' },
    { value: 'win_rate', label: language === 'vi' ? 'Tỉ Lệ Thắng' : 'Win Rate' },
    { value: 'top4_rate', label: language === 'vi' ? 'Tỉ Lệ Top 4' : 'Top 4' },
  ];

  return (
    <div
      className="w-full surface-card p-2.5 relative z-20"
      role="region"
      aria-label={language === 'vi' ? 'Bộ lọc đội hình meta' : 'Meta composition filters'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Tier Pills + Region Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Tier Pills */}
          <div
            className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-[8px] p-0.5"
            role="group"
            aria-label={language === 'vi' ? 'Lọc theo hạng' : 'Filter by tier'}
          >
            {TIER_VALUES.map((tier) => {
              const active = filters.tier === tier;
              const isAll = tier === 'all';
              const token = !isAll ? TIER_TOKEN_MAP[tier] : null;

              const activeStyle: React.CSSProperties | undefined =
                active && token
                  ? {
                      color: token.color,
                      backgroundColor: token.bg,
                      borderColor: `color-mix(in srgb, ${token.color} 38%, transparent)`,
                    }
                  : undefined;

              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => updateFilter('tier', tier)}
                  aria-pressed={active}
                  style={activeStyle}
                  className={cn(
                    'inline-flex items-center justify-center rounded-[6px] text-[11px] font-bold leading-none py-1.5 transition-all duration-150 whitespace-nowrap select-none border active:scale-[0.985]',
                    isAll ? 'min-w-[50px] px-2' : 'min-w-[26px] px-1.5 tabular-nums',
                    active
                      ? isAll
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] shadow-xs'
                        : ''
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/70'
                  )}
                >
                  {isAll ? allLabel : tier}
                </button>
              );
            })}
          </div>

          {/* Region Pills */}
          <div
            className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-[8px] p-0.5"
            role="group"
            aria-label={language === 'vi' ? 'Lọc theo khu vực' : 'Filter by region'}
          >
            {REGION_OPTIONS.map((opt) => {
              const active = filters.region === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateFilter('region', opt.value)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex items-center justify-center rounded-[6px] text-[11px] font-semibold leading-none px-2 py-1.5 transition-all duration-150 whitespace-nowrap select-none border active:scale-[0.985]',
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold shadow-xs'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/70'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Search, Sort, Mode Dropdown & Count */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 lg:flex-initial justify-end min-w-[240px]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[160px] sm:w-[185px] lg:w-[195px]">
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
              className="w-full h-[30px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] hover:shadow-[0_0_0_1px_rgba(45,212,191,0.14)] rounded-[8px] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-all duration-150"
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

          {/* Sort Selector */}
          <div className="relative inline-flex items-center shrink-0">
            <ArrowsDownUp
              className="w-3 h-3 text-[var(--text-muted)] absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value as SortOption)}
              aria-label={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
              className="h-[30px] w-[132px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:shadow-[0_0_0_1px_rgba(45,212,191,0.16)] focus:border-[var(--accent-primary)] rounded-[8px] pl-7 pr-6 text-[11px] font-semibold text-[var(--text-primary)] focus:outline-none transition-all duration-150 cursor-pointer whitespace-nowrap appearance-none"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <CaretDown
              className="pointer-events-none absolute right-2 w-2.5 h-2.5 text-[var(--text-muted)]"
              weight="bold"
              aria-hidden="true"
            />
          </div>

          {/* Mode / Playstyle Dropdown (Shifted cleanly to right side) */}
          <div ref={modeMenuRef} className="relative shrink-0">
            <button
              ref={modeTriggerRef}
              type="button"
              onClick={() => setIsModeOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isModeOpen}
              aria-label={
                language === 'vi'
                  ? `Chế độ & Lối chơi: ${activeModeLabel}`
                  : `Mode & Playstyle: ${activeModeLabel}`
              }
              className={cn(
                'h-[30px] px-2.5 inline-flex items-center justify-between gap-1.5 rounded-[8px] border text-[11px] font-semibold whitespace-nowrap select-none transition-all duration-150 active:scale-[0.985]',
                hasActiveMode
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45 font-bold shadow-[0_0_0_1px_rgba(45,212,191,0.16)]'
                  : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:shadow-[0_0_0_1px_rgba(45,212,191,0.16)]'
              )}
            >
              {hasActiveMode && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{activeModeLabel}</span>
              <CaretDown
                className={cn(
                  'w-3 h-3 shrink-0 transition-transform duration-150',
                  hasActiveMode ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]',
                  isModeOpen && 'rotate-180'
                )}
                weight="bold"
                aria-hidden="true"
              />
            </button>

            {/* Popover Menu */}
            <div
              role="menu"
              aria-hidden={!isModeOpen}
              aria-label={language === 'vi' ? 'Chọn chế độ hoặc lối chơi' : 'Select mode or playstyle'}
              className={cn(
                'absolute right-0 top-full mt-1.5 w-52 z-50 rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] tooltip-portal-surface p-1.5 origin-top-right transition-all duration-150 ease-out',
                isModeOpen
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
              )}
            >
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {language === 'vi' ? 'Chế Độ & Lối Chơi' : 'Mode & Playstyle'}
              </div>

              <div className="mt-0.5 space-y-0.5">
                {MODE_OPTIONS.map((opt) => {
                  const active = filters.mode === opt.value;
                  const label = language === 'vi' ? opt.labelVi : opt.labelEn;

                  const itemStyle: React.CSSProperties | undefined =
                    active && opt.value === 'cost7'
                      ? {
                          color: 'var(--cost-7)',
                          backgroundColor: 'var(--cost-7-bg)',
                          borderColor: 'color-mix(in srgb, var(--cost-7) 40%, transparent)',
                        }
                      : active && opt.value === 'unlock'
                      ? {
                          color: 'var(--tier-a)',
                          backgroundColor: 'var(--tier-a-bg)',
                          borderColor: 'color-mix(in srgb, var(--tier-a) 40%, transparent)',
                        }
                      : undefined;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      tabIndex={isModeOpen ? 0 : -1}
                      style={itemStyle}
                      onClick={() => {
                        updateFilter('mode', opt.value);
                        setIsModeOpen(false);
                        modeTriggerRef.current?.focus();
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[8px] border text-[11px] font-semibold transition-all duration-150 whitespace-nowrap text-left active:scale-[0.985]',
                        active
                          ? opt.value === 'cost7' || opt.value === 'unlock'
                            ? 'font-bold'
                            : 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40 font-bold'
                          : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)]'
                      )}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        {renderModeIcon(opt.value)}
                        <span className="truncate">{label}</span>
                      </span>
                      {active && (
                        <Check className="w-3 h-3 shrink-0" weight="bold" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Result Count Pill */}
          <div
            className="h-[30px] inline-flex items-center justify-center min-w-[82px] px-2.5 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap shrink-0"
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
