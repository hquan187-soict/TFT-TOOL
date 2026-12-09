'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Lock,
  Pin,
} from 'lucide-react';
import type { ChampionCost, SupportedLanguage } from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { normalizeEntitySlug } from '@/lib/adapters/entity-resolver';
import { getSet19EmblemVisual } from '@/lib/adapters/item-resolver';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { DeltaBadge } from '@/components/tier-list/DeltaBadge';
import { iconButtonClass } from '@/components/ui/Button';
import { avgPlacementTone } from '@/components/ui/StatCell';
import { localizePlaystyle } from '@/lib/comps/comp-display';
import { getTranslation } from '@/lib/i18n';
import {
  CuratedEntityType,
  TierAugmentRow,
  TierCompRow,
  TierItemRow,
  TierListTabKey,
  TierMiniIcon,
  TierRank,
  TierTraitRow,
  TierUnitRow,
  tierRankOrder,
} from '@/lib/tier-list/tier-data';

export interface TierTelemetryTableProps {
  activeTab: TierListTabKey;
  comps: TierCompRow[];
  units: TierUnitRow[];
  items: TierItemRow[];
  traits: TierTraitRow[];
  augments: TierAugmentRow[];
  language: SupportedLanguage;
  adminMode?: boolean;
  selectedEntityId?: string | null;
  onAdminSelect?: (
    entityType: CuratedEntityType,
    id: string,
    name: string,
    currentTier: TierRank | null
  ) => void;
}

type SortDir = 'asc' | 'desc';

type AnySortKey =
  | 'tier'
  | 'name'
  | 'coreUnits'
  | 'avgPlacement'
  | 'delta'
  | 'top4Rate'
  | 'winRate'
  | 'actions'
  | 'topBisItems'
  | 'category'
  | 'topHolders'
  | 'stage'
  | 'effect';

interface ColumnDef {
  key: AnySortKey;
  labelVi: string;
  labelEn: string;
  widthClass: string;
  align?: 'left' | 'center' | 'right';
  defaultDir: SortDir;
}

const TAB_COLUMNS: Record<TierListTabKey, readonly ColumnDef[]> = {
  comps: [
    { key: 'tier', labelVi: 'Hạng', labelEn: 'Tier', widthClass: 'w-14', align: 'center', defaultDir: 'asc' },
    { key: 'name', labelVi: 'Đội hình', labelEn: 'Comp', widthClass: 'min-w-[180px]', align: 'left', defaultDir: 'asc' },
    { key: 'coreUnits', labelVi: 'Tướng chủ lực', labelEn: 'Core units', widthClass: 'w-[228px]', align: 'left', defaultDir: 'desc' },
    { key: 'avgPlacement', labelVi: 'Hạng TB', labelEn: 'Avg place', widthClass: 'w-[88px]', align: 'right', defaultDir: 'asc' },
    { key: 'top4Rate', labelVi: 'Top 4', labelEn: 'Top 4', widthClass: 'w-[82px]', align: 'right', defaultDir: 'desc' },
    { key: 'winRate', labelVi: 'Thắng', labelEn: 'Win', widthClass: 'w-[82px]', align: 'right', defaultDir: 'desc' },
    { key: 'actions', labelVi: 'Thao tác', labelEn: 'Actions', widthClass: 'w-[152px]', align: 'right', defaultDir: 'desc' },
  ],
  units: [
    { key: 'tier', labelVi: 'Hạng', labelEn: 'Tier', widthClass: 'w-14', align: 'center', defaultDir: 'asc' },
    { key: 'name', labelVi: 'Tướng', labelEn: 'Unit', widthClass: 'min-w-[200px]', align: 'left', defaultDir: 'asc' },
    { key: 'avgPlacement', labelVi: 'Hạng TB', labelEn: 'Avg place', widthClass: 'w-[92px]', align: 'right', defaultDir: 'asc' },
    { key: 'delta', labelVi: 'Delta', labelEn: 'Delta', widthClass: 'w-[84px]', align: 'right', defaultDir: 'asc' },
    { key: 'top4Rate', labelVi: 'Top 4', labelEn: 'Top 4', widthClass: 'w-[84px]', align: 'right', defaultDir: 'desc' },
    { key: 'winRate', labelVi: 'Thắng', labelEn: 'Win', widthClass: 'w-[84px]', align: 'right', defaultDir: 'desc' },
    { key: 'topBisItems', labelVi: 'Top 3 BiS', labelEn: 'Top 3 BiS', widthClass: 'w-[116px]', align: 'left', defaultDir: 'desc' },
  ],
  items: [
    { key: 'tier', labelVi: 'Hạng', labelEn: 'Tier', widthClass: 'w-14', align: 'center', defaultDir: 'asc' },
    { key: 'name', labelVi: 'Trang bị', labelEn: 'Item', widthClass: 'min-w-[200px]', align: 'left', defaultDir: 'asc' },
    { key: 'category', labelVi: 'Phân loại', labelEn: 'Category', widthClass: 'w-[136px]', align: 'left', defaultDir: 'asc' },
    { key: 'avgPlacement', labelVi: 'Hạng TB', labelEn: 'Avg place', widthClass: 'w-[92px]', align: 'right', defaultDir: 'asc' },
    { key: 'delta', labelVi: 'Delta', labelEn: 'Delta', widthClass: 'w-[84px]', align: 'right', defaultDir: 'asc' },
    { key: 'topHolders', labelVi: 'Tướng phù hợp', labelEn: 'Top holders', widthClass: 'w-[156px]', align: 'left', defaultDir: 'desc' },
  ],
  traits: [
    { key: 'tier', labelVi: 'Hạng', labelEn: 'Tier', widthClass: 'w-14', align: 'center', defaultDir: 'asc' },
    { key: 'name', labelVi: 'Tộc / Hệ', labelEn: 'Trait', widthClass: 'min-w-[220px]', align: 'left', defaultDir: 'asc' },
    { key: 'avgPlacement', labelVi: 'Hạng TB', labelEn: 'Avg place', widthClass: 'w-[96px]', align: 'right', defaultDir: 'asc' },
    { key: 'delta', labelVi: 'Delta', labelEn: 'Delta', widthClass: 'w-[88px]', align: 'right', defaultDir: 'asc' },
    { key: 'top4Rate', labelVi: 'Top 4', labelEn: 'Top 4', widthClass: 'w-[92px]', align: 'right', defaultDir: 'desc' },
  ],
  augments: [
    { key: 'tier', labelVi: 'Hạng', labelEn: 'Tier', widthClass: 'w-14', align: 'center', defaultDir: 'asc' },
    { key: 'name', labelVi: 'Lõi nâng cấp', labelEn: 'Augment', widthClass: 'w-[240px]', align: 'left', defaultDir: 'asc' },
    { key: 'category', labelVi: 'Loại lõi', labelEn: 'Type', widthClass: 'w-[136px]', align: 'left', defaultDir: 'asc' },
    { key: 'stage', labelVi: 'Vòng', labelEn: 'Stage', widthClass: 'w-[116px]', align: 'left', defaultDir: 'asc' },
    { key: 'effect', labelVi: 'Hiệu ứng', labelEn: 'Effect', widthClass: 'min-w-[220px]', align: 'left', defaultDir: 'asc' },
  ],
};

function getLocalizedName(
  item: { nameVi: string; nameEn: string },
  language: SupportedLanguage
): string {
  return language === 'en' ? item.nameEn || item.nameVi : item.nameVi || item.nameEn;
}

function getSecondaryName(
  item: { nameVi: string; nameEn: string },
  language: SupportedLanguage
): string | null {
  const primary = getLocalizedName(item, language);
  const secondary =
    language === 'en' ? item.nameVi || item.nameEn : item.nameEn || item.nameVi;
  if (!secondary || secondary.trim().toLowerCase() === primary.trim().toLowerCase()) {
    return null;
  }
  return secondary;
}

function compareText(a: string, b: string, language: SupportedLanguage): number {
  return a.localeCompare(b, language === 'vi' ? 'vi' : 'en', { sensitivity: 'base' });
}

function compareMiniIconLists(
  a: TierMiniIcon[],
  b: TierMiniIcon[],
  language: SupportedLanguage
): number {
  if (a.length !== b.length) return a.length - b.length;
  const aFirst = a[0] ? getLocalizedName(a[0], language) : '';
  const bFirst = b[0] ? getLocalizedName(b[0], language) : '';
  return compareText(aFirst, bFirst, language);
}

function compareNullableMetric(
  a: number | null,
  b: number | null,
  dir: SortDir
): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return dir === 'asc' ? a - b : b - a;
}

function compareNullableTier(
  a: TierRank | null,
  b: TierRank | null,
  dir: SortDir
): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const diff = tierRankOrder(a) - tierRankOrder(b);
  return dir === 'asc' ? diff : -diff;
}

function sortRowsWithTieBreaker<T extends { tier: TierRank | null; nameVi: string; nameEn: string }>(
  rows: T[],
  language: SupportedLanguage,
  dir: SortDir,
  directedCompare: (a: T, b: T, dir: SortDir) => number
): T[] {
  return [...rows].sort((a, b) => {
    const primary = directedCompare(a, b, dir);
    if (primary !== 0) return primary;
    const tierTie = tierRankOrder(a.tier) - tierRankOrder(b.tier);
    if (tierTie !== 0) return tierTie;
    return compareText(
      getLocalizedName(a, language),
      getLocalizedName(b, language),
      language
    );
  });
}

function getMonogram(text: string): string {
  const cleaned = text.trim();
  if (!cleaned) return 'TF';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function isRenderableSrc(src?: string | null): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

const PLACEMENT_TONE_CLASS = { good: 'text-delta-good', bad: 'text-delta-bad', neutral: 'text-on-surface' } as const;
const NO_DATA = <span className="font-normal text-on-surface-subtle">—</span>;

function getCostTagStyle(cost: number): React.CSSProperties {
  if (cost === 7) {
    return {
      color: 'var(--cost-7)',
      backgroundColor: 'var(--cost-7-bg)',
      borderColor: 'var(--cost-7)',
    };
  }
  const color = getCostBorderColor(cost);
  return {
    color,
    backgroundColor: 'var(--bg-slot)',
    borderColor: color,
  };
}

function getItemCategoryMeta(
  category: TierItemRow['filterCategory'],
  language: SupportedLanguage
): { label: string; className: string } {
  switch (category) {
    case 'emblem':
      return {
        label: language === 'en' ? 'Emblem' : 'Ấn tộc hệ',
        className: 'bg-surface-lowest text-on-surface border-hairline-strong',
      };
    case 'artifact':
      return {
        label: language === 'en' ? 'Artifact' : 'Tạo tác',
        className: 'bg-surface-lowest text-on-surface border-hairline-strong',
      };
    case 'radiant_special':
      return {
        label: language === 'en' ? 'Radiant & special' : 'Ánh sáng & ĐB',
        className: 'bg-surface-lowest text-on-surface-muted border-hairline-strong',
      };
    case 'craftable':
    default:
      return {
        label: language === 'en' ? 'Craftable' : 'Trang bị ghép',
        className: 'bg-surface-lowest text-on-surface-muted border-hairline',
      };
  }
}

function getTraitTypeMeta(
  traitType: TierTraitRow['traitType'],
  language: SupportedLanguage
): { label: string; className: string } {
  switch (traitType) {
    case 'band':
      return {
        label: language === 'en' ? 'Band' : 'Ban nhạc',
        className: 'bg-surface-lowest text-on-surface border-hairline-strong',
      };
    case 'solo':
      return {
        label: language === 'en' ? 'Solo' : 'Nghệ sĩ solo',
        className: 'bg-surface-lowest text-on-surface-muted border-hairline-strong',
      };
    case 'class':
    default:
      return {
        label: language === 'en' ? 'Class' : 'Hệ bổ trợ',
        className: 'bg-surface-lowest text-on-surface-muted border-hairline',
      };
  }
}

function getAugmentCategoryMeta(
  category: TierAugmentRow['category'],
  language: SupportedLanguage
): {
  label: string;
  badgeClass: string;
  iconBorderClass: string;
  sortOrder: number;
} {
  switch (category) {
    case 'prismatic_quest':
      return {
        label: language === 'en' ? 'Prismatic quest' : 'Nhiệm vụ KC',
        badgeClass: 'bg-surface-lowest text-on-surface border-trait-prismatic',
        iconBorderClass: 'border-2 border-trait-prismatic',
        sortOrder: 0,
      };
    case 'hero_augment':
      return {
        label: language === 'en' ? 'Hero augment' : 'Lõi anh hùng',
        badgeClass: 'bg-secondary-container text-on-secondary-container border-tier-a',
        iconBorderClass: 'border-2 border-tier-a',
        sortOrder: 1,
      };
    case 'prismatic':
      return {
        label: language === 'en' ? 'Prismatic' : 'Kim cương',
        badgeClass: 'bg-surface-lowest text-cost-7 border-cost-7',
        iconBorderClass: 'border-2 border-trait-prismatic',
        sortOrder: 2,
      };
    case 'gold':
      return {
        label: language === 'en' ? 'Gold' : 'Vàng',
        badgeClass: 'bg-secondary-container text-secondary border-secondary',
        iconBorderClass: 'border-2 border-secondary',
        sortOrder: 3,
      };
    case 'silver':
    default:
      return {
        label: language === 'en' ? 'Silver' : 'Bạc',
        badgeClass: 'bg-surface-lowest text-on-surface-muted border-hairline-strong',
        iconBorderClass: 'border-2 border-trait-silver',
        sortOrder: 4,
      };
  }
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to textarea fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

// ============================================================================
// SHARED ATOMIC CELLS
// ============================================================================

interface FallbackThumbProps {
  src: string;
  alt: string;
  size: number;
  monogramText: string;
  className?: string;
  imgClassName?: string;
}

const FallbackThumb: React.FC<FallbackThumbProps> = ({
  src,
  alt,
  size,
  monogramText,
  className,
  imgClassName,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const canRender = isRenderableSrc(src) && failedSrc !== src;

  if (!canRender) {
    return (
      <span
        className={cn(
          'w-full h-full flex items-center justify-center bg-surface-lowest font-headline text-caption font-bold text-on-surface-muted select-none leading-none',
          className
        )}
        aria-hidden="true"
      >
        {getMonogram(monogramText)}
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      className={cn('w-full h-full object-cover', imgClassName)}
      onError={() => setFailedSrc(src)}
    />
  );
};

// `real` is false when no ranked games back the row: its figures are absent, so show "—".
const PlacementCell: React.FC<{ avgPlacement: number | null; real: boolean }> = ({ avgPlacement, real }) => (
  <td className="px-2.5 py-2.5 align-middle text-right tabular-nums text-body-sm font-semibold whitespace-nowrap">
    {real && avgPlacement !== null ? (
      <span className={PLACEMENT_TONE_CLASS[avgPlacementTone(avgPlacement)]}>
        {avgPlacement.toFixed(2)}
      </span>
    ) : (
      NO_DATA
    )}
  </td>
);

const DeltaCell: React.FC<{ delta: number | null; real: boolean }> = ({ delta, real }) => (
  <td className="px-2.5 py-2.5 align-middle text-right whitespace-nowrap">
    <div className="flex justify-end">
      {real && delta !== null ? <DeltaBadge delta={delta} size="sm" /> : NO_DATA}
    </div>
  </td>
);

const RateCell: React.FC<{ value: number | null; real: boolean; muted?: boolean }> = ({ value, real, muted }) => (
  <td
    className={cn(
      'px-2.5 py-2.5 align-middle text-right tabular-nums text-body-sm font-semibold whitespace-nowrap',
      muted ? 'text-on-surface-muted' : 'text-on-surface'
    )}
  >
    {real && value !== null ? `${value.toFixed(1)}%` : NO_DATA}
  </td>
);

interface ChampionCostAvatarProps {
  src: string;
  name: string;
  cost: ChampionCost | number;
  pixelSize: number;
  sizeClass: string;
  isLocked?: boolean;
  isCarry?: boolean;
}

const ChampionCostAvatar: React.FC<ChampionCostAvatarProps> = ({
  src,
  name,
  cost,
  pixelSize,
  sizeClass,
  isLocked,
  isCarry,
}) => {
  const isCost7 = cost === 7;
  const borderColor = getCostBorderColor(cost);

  return (
    <div className={cn('relative shrink-0', sizeClass)}>
      <div
        className={cn(
          'w-full h-full rounded-sm overflow-hidden bg-surface-lowest border-2',
          isCost7 && 'cost-7-prismatic'
        )}
        style={isCost7 ? undefined : { borderColor }}
      >
        <FallbackThumb src={src} alt={name} size={pixelSize} monogramText={name} />
      </div>
      {isLocked && (
        <span
          className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-sm bg-surface-lowest border border-hairline-strong text-on-surface-muted flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <Lock className="w-2 h-2" strokeWidth={2.25} />
        </span>
      )}
      {isCarry && !isLocked && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-none bg-[var(--text-primary)] border border-surface-lowest pointer-events-none"
          aria-hidden="true"
        />
      )}
    </div>
  );
};

interface SortableThProps {
  column: ColumnDef;
  language: SupportedLanguage;
  activeSortKey: AnySortKey;
  activeSortDir: SortDir;
  onSort: (key: AnySortKey, defaultDir: SortDir) => void;
}

const SortableTh: React.FC<SortableThProps> = ({
  column,
  language,
  activeSortKey,
  activeSortDir,
  onSort,
}) => {
  const isActive = activeSortKey === column.key;
  const label = language === 'en' ? column.labelEn : column.labelVi;

  return (
    <th
      scope="col"
      aria-sort={
        isActive ? (activeSortDir === 'asc' ? 'ascending' : 'descending') : 'none'
      }
      className={cn(
        'bg-surface-low px-2.5 py-2.5 text-label font-semibold text-on-surface-muted select-none whitespace-nowrap',
        column.align === 'right' && 'text-right',
        column.align === 'center' && 'text-center',
        column.widthClass
      )}
    >
      <button
        type="button"
        onClick={() => onSort(column.key, column.defaultDir)}
        className={cn(
          'inline-flex items-center gap-1 rounded-sm py-0.5 transition-colors duration-100 hover:text-on-surface',
          column.align === 'right' && 'ml-auto flex-row-reverse',
          column.align === 'center' && 'mx-auto',
          isActive && 'text-on-surface'
        )}
      >
        <span>{label}</span>
        {isActive ? (
          activeSortDir === 'asc' ? (
            <ArrowUp className="w-3 h-3 shrink-0 text-on-surface" />
          ) : (
            <ArrowDown className="w-3 h-3 shrink-0 text-on-surface" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 shrink-0 text-on-surface-subtle opacity-60" />
        )}
      </button>
    </th>
  );
};

// ============================================================================
// MAIN TELEMETRY TABLE
// ============================================================================

export const TierTelemetryTable: React.FC<TierTelemetryTableProps> = ({
  activeTab,
  comps,
  units,
  items,
  traits,
  augments,
  language,
  adminMode = false,
  selectedEntityId = null,
  onAdminSelect,
}) => {
  const { isPinned, togglePinComp } = usePinnedComps();

  const [sortState, setSortState] = useState<{
    tab: TierListTabKey;
    key: AnySortKey;
    dir: SortDir;
  }>({
    tab: activeTab,
    key: 'tier',
    dir: 'asc',
  });

  const [copiedCompId, setCopiedCompId] = useState<string | null>(null);
  const [pinLimitCompId, setPinLimitCompId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (pinTimerRef.current) clearTimeout(pinTimerRef.current);
    };
  }, []);

  const activeSort = useMemo(
    () =>
      sortState.tab === activeTab
        ? sortState
        : { tab: activeTab, key: 'tier' as AnySortKey, dir: 'asc' as SortDir },
    [sortState, activeTab]
  );

  const handleSort = (key: AnySortKey, defaultDir: SortDir) => {
    setSortState((prev) => {
      if (prev.tab === activeTab && prev.key === key) {
        return {
          tab: activeTab,
          key,
          dir: prev.dir === 'asc' ? 'desc' : 'asc',
        };
      }
      return { tab: activeTab, key, dir: defaultDir };
    });
  };

  const handleCopyCode = async (
    e: React.MouseEvent<HTMLButtonElement>,
    compId: string,
    code: string
  ) => {
    e.stopPropagation();
    if (!code) return;
    const ok = await copyTextSafe(code);
    if (ok) {
      setCopiedCompId(compId);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCompId(null), 1500);
    }
  };

  const handleTogglePin = (
    e: React.MouseEvent<HTMLButtonElement>,
    row: TierCompRow
  ) => {
    e.stopPropagation();
    const res = togglePinComp(row.metaComp);
    if (res.limitReached) {
      setPinLimitCompId(row.id);
      if (pinTimerRef.current) clearTimeout(pinTimerRef.current);
      pinTimerRef.current = setTimeout(() => setPinLimitCompId(null), 1800);
    }
  };

  // ── Sorted Data Memoization ────────────────────────────────────────────────

  const sortedComps = useMemo(() => {
    if (activeTab !== 'comps') return [];
    return sortRowsWithTieBreaker(comps, language, activeSort.dir, (a, b, dir) => {
      const factor = dir === 'asc' ? 1 : -1;
      switch (activeSort.key) {
        case 'tier':
          return compareNullableTier(a.tier, b.tier, dir) || compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'name':
          return factor * compareText(getLocalizedName(a, language), getLocalizedName(b, language), language);
        case 'coreUnits':
          return factor * (a.coreUnits.length - b.coreUnits.length || a.unlockCount - b.unlockCount);
        case 'avgPlacement':
          return factor * (a.avgPlacement - b.avgPlacement);
        case 'top4Rate':
          return factor * (a.top4Rate - b.top4Rate);
        case 'winRate':
          return factor * (a.winRate - b.winRate);
        case 'actions': {
          const aPin = isPinned(a.metaComp.comp_signature) || isPinned(a.id) ? 1 : 0;
          const bPin = isPinned(b.metaComp.comp_signature) || isPinned(b.id) ? 1 : 0;
          return factor * (aPin - bPin);
        }
        default:
          return 0;
      }
    });
  }, [activeTab, comps, activeSort, language, isPinned]);

  const sortedUnits = useMemo(() => {
    if (activeTab !== 'units') return [];
    return sortRowsWithTieBreaker(units, language, activeSort.dir, (a, b, dir) => {
      const factor = dir === 'asc' ? 1 : -1;
      switch (activeSort.key) {
        case 'tier':
          return compareNullableTier(a.tier, b.tier, dir) || compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'name':
          return factor * compareText(getLocalizedName(a, language), getLocalizedName(b, language), language);
        case 'avgPlacement':
          return compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'delta':
          return compareNullableMetric(a.delta, b.delta, dir);
        case 'top4Rate':
          return compareNullableMetric(a.top4Rate, b.top4Rate, dir);
        case 'winRate':
          return compareNullableMetric(a.winRate, b.winRate, dir);
        case 'topBisItems':
          return factor * compareMiniIconLists(a.topBisItems, b.topBisItems, language);
        default:
          return 0;
      }
    });
  }, [activeTab, units, activeSort, language]);

  const sortedItems = useMemo(() => {
    if (activeTab !== 'items') return [];
    return sortRowsWithTieBreaker(items, language, activeSort.dir, (a, b, dir) => {
      const factor = dir === 'asc' ? 1 : -1;
      switch (activeSort.key) {
        case 'tier':
          return compareNullableTier(a.tier, b.tier, dir) || compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'name':
          return factor * compareText(getLocalizedName(a, language), getLocalizedName(b, language), language);
        case 'category':
          return (
            factor *
            compareText(
              getItemCategoryMeta(a.filterCategory, language).label,
              getItemCategoryMeta(b.filterCategory, language).label,
              language
            )
          );
        case 'avgPlacement':
          return compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'delta':
          return compareNullableMetric(a.delta, b.delta, dir);
        case 'topHolders':
          return factor * compareMiniIconLists(a.topHolders, b.topHolders, language);
        default:
          return 0;
      }
    });
  }, [activeTab, items, activeSort, language]);

  const sortedTraits = useMemo(() => {
    if (activeTab !== 'traits') return [];
    return sortRowsWithTieBreaker(traits, language, activeSort.dir, (a, b, dir) => {
      const factor = dir === 'asc' ? 1 : -1;
      switch (activeSort.key) {
        case 'tier':
          return compareNullableTier(a.tier, b.tier, dir) || compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'name':
          return factor * compareText(getLocalizedName(a, language), getLocalizedName(b, language), language);
        case 'avgPlacement':
          return compareNullableMetric(a.avgPlacement, b.avgPlacement, dir);
        case 'delta':
          return compareNullableMetric(a.delta, b.delta, dir);
        case 'top4Rate':
          return compareNullableMetric(a.top4Rate, b.top4Rate, dir);
        default:
          return 0;
      }
    });
  }, [activeTab, traits, activeSort, language]);

  const sortedAugments = useMemo(() => {
    if (activeTab !== 'augments') return [];
    return sortRowsWithTieBreaker(augments, language, activeSort.dir, (a, b, dir) => {
      const factor = dir === 'asc' ? 1 : -1;
      switch (activeSort.key) {
        case 'tier':
          return compareNullableTier(a.tier, b.tier, dir);
        case 'name':
          return factor * compareText(getLocalizedName(a, language), getLocalizedName(b, language), language);
        case 'category':
          return (
            factor *
            (getAugmentCategoryMeta(a.category, language).sortOrder -
              getAugmentCategoryMeta(b.category, language).sortOrder)
          );
        case 'stage':
          return factor * compareText(a.stages.join(','), b.stages.join(','), language);
        case 'effect': {
          const aEff = language === 'en' ? a.shortEffectEn || a.shortEffectVi : a.shortEffectVi || a.shortEffectEn;
          const bEff = language === 'en' ? b.shortEffectEn || b.shortEffectVi : b.shortEffectVi || b.shortEffectEn;
          return factor * compareText(aEff, bEff, language);
        }
        default:
          return 0;
      }
    });
  }, [activeTab, augments, activeSort, language]);

  const getRowInteractiveProps = (
    entityType: CuratedEntityType,
    id: string,
    name: string,
    tier: TierRank | null
  ) => {
    const isSelected = adminMode && selectedEntityId === id;
    return {
      onClick: adminMode
        ? () => onAdminSelect?.(entityType, id, name, tier)
        : undefined,
      onKeyDown: adminMode
        ? (e: React.KeyboardEvent<HTMLTableRowElement>) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onAdminSelect?.(entityType, id, name, tier);
            }
          }
        : undefined,
      tabIndex: adminMode ? 0 : undefined,
      'aria-selected': adminMode ? isSelected : undefined,
      className: cn(
        'transition-colors duration-100 motion-reduce:transition-none',
        adminMode && 'cursor-pointer',
        isSelected ? 'bg-[var(--bg-elevated)] outline outline-2 -outline-offset-2 outline-[var(--text-primary)]' : 'hover:bg-surface-low'
      ),
    };
  };

  const activeColumns = TAB_COLUMNS[activeTab];

  const renderEmptyRow = () => (
    <tr>
      <td
        colSpan={activeColumns.length}
        className="px-4 py-12 text-center text-xs font-medium text-on-surface-muted"
      >
        {language === 'en'
          ? 'No entries match the active filters.'
          : 'Không có dữ liệu phù hợp với bộ lọc hiện tại.'}
      </td>
    </tr>
  );

  return (
    <section
      aria-label={
        language === 'en' ? 'Ranked Telemetry Table' : 'Bảng số liệu xếp hạng'
      }
      className="border border-hairline rounded-sm bg-hud-surface overflow-x-auto lg:overflow-visible"
    >
      <table className="w-full border-collapse text-left">
        <thead className="lg:sticky lg:top-14 z-20 bg-surface-low border-b border-hairline">
          <tr>
            {activeColumns.map((col) => (
              <SortableTh
                key={col.key}
                column={col}
                language={language}
                activeSortKey={activeSort.key}
                activeSortDir={activeSort.dir}
                onSort={handleSort}
              />
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-hairline">
          {activeTab === 'comps' &&
            (sortedComps.length === 0
              ? renderEmptyRow()
              : sortedComps.map((row) => {
                  const compName = getLocalizedName(row, language);
                  const chainTag =
                    language === 'en'
                      ? row.unlockChainTagEn || row.unlockChainTagVi
                      : row.unlockChainTagVi || row.unlockChainTagEn;
                  const pinned =
                    isPinned(row.metaComp.comp_signature) || isPinned(row.id);
                  const canCopy = Boolean(row.teamPlannerCode);
                  const copyLabel = getTranslation(language, canCopy ? 'copy_team_planner' : 'team_planner_code_unavailable');
                  const isCopied = canCopy && copiedCompId === row.id;
                  const isPinLimit = pinLimitCompId === row.id;
                  const isSpecialComp =
                    row.isSpicy ||
                    row.metaComp.tier_override === 'SPECIAL' ||
                    row.metaComp.tier_override === 'Spicy';

                  return (
                    <tr
                      key={row.id}
                      {...getRowInteractiveProps('comp', row.id, compName, row.tier)}
                    >
                      <td className="px-2.5 py-2.5 text-center align-middle">
                        <TierCrest
                          tier={
                            !row.isCurated &&
                            (row.metaComp.tier_override === 'SPECIAL' ||
                              row.metaComp.tier_override === 'Spicy')
                              ? 'SPECIAL'
                              : row.tier
                          }
                          size="sm"
                          isCurated={row.isCurated}
                        />
                      </td>

                      <td className="px-2.5 py-2.5 align-middle max-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {adminMode ? (
                            <span
                              className="font-headline text-base font-semibold text-on-surface truncate"
                              title={compName}
                            >
                              {compName}
                            </span>
                          ) : (
                            <Link
                              href={`/?comp=${encodeURIComponent(row.id)}`}
                              prefetch={true}
                              className="font-headline text-base font-semibold text-on-surface hover:underline underline-offset-4 truncate"
                              title={compName}
                            >
                              {compName}
                            </Link>
                          )}
                          {isSpecialComp && (
                            <span className="rounded-md px-1.5 py-0.5 border border-hairline-strong text-caption font-semibold text-on-surface-muted leading-none shrink-0 whitespace-nowrap">
                              {language === 'en' ? 'Off-meta' : 'Bài dị'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 mt-1 min-w-0">
                          <span className="tabular-nums text-caption text-on-surface-muted truncate">
                            {localizePlaystyle(row.playstyle, language)}
                          </span>
                          {(chainTag || row.unlockCount > 0) && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-surface-lowest border border-hairline text-caption font-semibold text-on-surface-muted truncate max-w-[190px] leading-none"
                              title={chainTag || undefined}
                            >
                              <Lock className="w-2.5 h-2.5 shrink-0" strokeWidth={2} />
                              <span className="truncate">
                                {chainTag ||
                                  (language === 'en'
                                    ? `${row.unlockCount} unlocks`
                                    : `${row.unlockCount} mở khóa`)}
                              </span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-2.5 py-2.5 align-middle">
                        <div className="flex items-center gap-1">
                          {row.coreUnits.slice(0, 7).map((unit, idx) => {
                            const unitName = getLocalizedName(unit, language);
                            return (
                              <EntityTrigger
                                key={`${unit.championId}-${idx}`}
                                type="unit"
                                id={unit.championId}
                                focusable={!adminMode}
                              >
                                <ChampionCostAvatar
                                  src={unit.iconUrl}
                                  name={unitName}
                                  cost={unit.cost}
                                  pixelSize={28}
                                  sizeClass="w-7 h-7"
                                  isLocked={unit.isLocked}
                                  isCarry={unit.isCarry}
                                />
                              </EntityTrigger>
                            );
                          })}
                        </div>
                      </td>

                      <PlacementCell avgPlacement={row.avgPlacement} real={row.gamesCount > 0} />
                      <RateCell value={row.top4Rate} real={row.gamesCount > 0} />
                      <RateCell value={row.winRate} real={row.gamesCount > 0} muted />

                      <td className="px-2.5 py-2.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleTogglePin(e, row)}
                            aria-pressed={pinned}
                            aria-label={pinned ? (language === 'en' ? 'Unpin comp' : 'Bỏ ghim') : (language === 'en' ? 'Pin comp' : 'Ghim đội hình')}
                            title={
                              isPinLimit
                                ? language === 'en' ? 'Max 3 pinned comps' : 'Tối đa 3 bài ghim'
                                : pinned
                                ? language === 'en' ? 'Unpin comp' : 'Bỏ ghim'
                                : language === 'en' ? 'Pin comp' : 'Ghim đội hình'
                            }
                            className={iconButtonClass(isPinLimit ? 'text-[var(--delta-bad)]' : undefined)}
                          >
                            <Pin className="h-4 w-4" strokeWidth={1.75} fill={pinned ? 'currentColor' : 'none'} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            disabled={!canCopy}
                            onClick={(e) => handleCopyCode(e, row.id, row.teamPlannerCode)}
                            aria-label={copyLabel}
                            title={isCopied ? (language === 'en' ? 'Copied' : 'Đã chép') : copyLabel}
                            className={iconButtonClass('disabled:opacity-40 disabled:cursor-not-allowed')}
                          >
                            {isCopied ? (
                              <Check className="h-4 w-4 text-[var(--delta-good)]" strokeWidth={1.75} aria-hidden="true" />
                            ) : (
                              <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }))}

          {activeTab === 'units' &&
            (sortedUnits.length === 0
              ? renderEmptyRow()
              : sortedUnits.map((row) => {
                  const unitName = getLocalizedName(row, language);
                  const unlockCond =
                    language === 'en'
                      ? row.unlockConditionEn || row.unlockConditionVi
                      : row.unlockConditionVi || row.unlockConditionEn;
                  const traitList =
                    language === 'en' ? row.traitsEn : row.traitsVi;
                  const unitSlug =
                    normalizeEntitySlug(row.id, 'unit') ||
                    encodeURIComponent(row.id);

                  return (
                    <tr
                      key={row.id}
                      {...getRowInteractiveProps('unit', row.id, unitName, row.tier)}
                    >
                      <td className="px-2.5 py-2.5 text-center align-middle">
                        {row.tier ? (
                          <TierCrest tier={row.tier} size="sm" isCurated={row.isCurated} />
                        ) : (
                          NO_DATA
                        )}
                      </td>

                      <td className="px-2.5 py-2.5 align-middle max-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityTrigger
                            type="unit"
                            id={row.id}
                            focusable={!adminMode}
                          >
                            <ChampionCostAvatar
                              src={row.iconUrl}
                              name={unitName}
                              cost={row.cost}
                              pixelSize={36}
                              sizeClass="w-9 h-9"
                              isLocked={row.isLocked}
                            />
                          </EntityTrigger>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {adminMode ? (
                                <span
                                  className="font-headline text-base font-semibold text-on-surface truncate"
                                  title={unitName}
                                >
                                  {unitName}
                                </span>
                              ) : (
                                <Link
                                  href={`/units/${unitSlug}`}
                                  prefetch={true}
                                  className="font-headline text-base font-semibold text-on-surface hover:underline underline-offset-4 truncate"
                                  title={unitName}
                                >
                                  {unitName}
                                </Link>
                              )}
                              <span
                                className="px-1.5 py-0.5 rounded-sm border tabular-nums text-caption font-bold leading-none shrink-0"
                                style={getCostTagStyle(row.cost)}
                              >
                                {language === 'en' ? `${row.cost}g` : `${row.cost}V`}
                              </span>
                              {row.isLocked && (
                                <span
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm border border-hairline-strong bg-surface-lowest tabular-nums text-caption font-semibold text-on-surface-muted leading-none shrink-0"
                                  title={
                                    unlockCond ||
                                    (language === 'en'
                                      ? 'Unlockable unit'
                                      : 'Tướng mở khóa')
                                  }
                                >
                                  <Lock className="w-2.5 h-2.5 shrink-0" strokeWidth={2} />
                                  <span>
                                    {language === 'en' ? 'Unlock' : 'Mở khóa'}
                                  </span>
                                </span>
                              )}
                              {row.slotsRequired > 1 && (
                                <span className="px-1.5 py-0.5 rounded-sm border border-cost-7 bg-surface-lowest tabular-nums text-caption font-bold text-cost-7 leading-none shrink-0">
                                  {language === 'en'
                                    ? `${row.slotsRequired}x`
                                    : `${row.slotsRequired}Ô`}
                                </span>
                              )}
                            </div>

                            {traitList.length > 0 && (
                              <div className="tabular-nums text-caption text-on-surface-muted truncate mt-0.5">
                                {traitList.join(' / ')}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <PlacementCell avgPlacement={row.avgPlacement} real={row.gamesCount > 0} />
                      <DeltaCell delta={row.delta} real={row.gamesCount > 0} />
                      <RateCell value={row.top4Rate} real={row.gamesCount > 0} />
                      <RateCell value={row.winRate} real={row.gamesCount > 0} muted />

                      <td className="px-2.5 py-2.5 align-middle">
                        {row.topBisItems.length === 0 ? (
                          <span className="text-xs text-on-surface-subtle tabular-nums">
                            —
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {row.topBisItems.slice(0, 3).map((bis, idx) => {
                              const bisName = getLocalizedName(bis, language);
                              return (
                                <EntityTrigger
                                  key={`${bis.id}-${idx}`}
                                  type="item"
                                  id={bis.id}
                                  focusable={!adminMode}
                                >
                                  <div
                                    className="w-6 h-6 rounded-sm overflow-hidden bg-surface-lowest border border-hairline-strong shrink-0"
                                    title={bisName}
                                  >
                                    <FallbackThumb
                                      src={bis.iconUrl}
                                      alt={bisName}
                                      size={24}
                                      monogramText={bisName}
                                    />
                                  </div>
                                </EntityTrigger>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                }))}

          {activeTab === 'items' &&
            (sortedItems.length === 0
              ? renderEmptyRow()
              : sortedItems.map((row) => {
                  const itemName = getLocalizedName(row, language);
                  const catMeta = getItemCategoryMeta(row.filterCategory, language);

                  return (
                    <tr
                      key={row.id}
                      {...getRowInteractiveProps('item', row.id, itemName, row.tier)}
                    >
                      <td className="px-2.5 py-2.5 text-center align-middle">
                        {row.tier ? (
                          <TierCrest tier={row.tier} size="sm" isCurated={row.isCurated} />
                        ) : (
                          NO_DATA
                        )}
                      </td>

                      <td className="px-2.5 py-2.5 align-middle max-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityTrigger
                            type="item"
                            id={row.id}
                            focusable={!adminMode}
                          >
                            {!row.iconUrl.startsWith('/emblem/') && getSet19EmblemVisual(row.id, itemName) ? (
                              <EmblemCompositeIcon
                                emblemIdOrName={row.id}
                                fallbackName={itemName}
                                iconUrl={row.iconUrl}
                                size={32}
                                roundedClassName="rounded-sm"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-sm overflow-hidden bg-surface-lowest border border-hairline-strong shrink-0">
                                <FallbackThumb
                                  src={row.iconUrl}
                                  alt={itemName}
                                  size={32}
                                  monogramText={itemName}
                                />
                              </div>
                            )}
                          </EntityTrigger>

                          <div className="min-w-0 flex-1">
                            <div
                              className="font-headline text-base font-semibold text-on-surface truncate"
                              title={itemName}
                            >
                              {itemName}
                            </div>

                            {row.recipeIcons.length > 0 && (
                              <div className="flex items-center gap-1 mt-0.5">
                                {row.recipeIcons.slice(0, 2).map((comp, idx) => {
                                  const compName = getLocalizedName(comp, language);
                                  return (
                                    <React.Fragment key={`${comp.id}-${idx}`}>
                                      {idx > 0 && (
                                        <span className="tabular-nums text-caption text-on-surface-subtle leading-none">
                                          +
                                        </span>
                                      )}
                                      <EntityTrigger
                                        type="item"
                                        id={comp.id}
                                        focusable={!adminMode}
                                      >
                                        <div
                                          className="w-4 h-4 rounded-sm overflow-hidden bg-surface-lowest border border-hairline shrink-0"
                                          title={compName}
                                        >
                                          <FallbackThumb
                                            src={comp.iconUrl}
                                            alt={compName}
                                            size={16}
                                            monogramText={compName}
                                          />
                                        </div>
                                      </EntityTrigger>
                                    </React.Fragment>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-2.5 py-2.5 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-sm border tabular-nums text-caption font-semibold leading-none whitespace-nowrap',
                            catMeta.className
                          )}
                        >
                          {catMeta.label}
                        </span>
                      </td>

                      <PlacementCell avgPlacement={row.avgPlacement} real={row.gamesCount > 0} />
                      <DeltaCell delta={row.delta} real={row.gamesCount > 0} />

                      <td className="px-2.5 py-2.5 align-middle">
                        {row.topHolders.length === 0 ? (
                          <span className="text-xs text-on-surface-subtle tabular-nums">
                            —
                          </span>
                        ) : (
                          <div className="flex items-center gap-1">
                            {row.topHolders.slice(0, 5).map((holder, idx) => {
                              const holderName = getLocalizedName(holder, language);
                              return (
                                <EntityTrigger
                                  key={`${holder.id}-${idx}`}
                                  type="unit"
                                  id={holder.id}
                                  focusable={!adminMode}
                                >
                                  <ChampionCostAvatar
                                    src={holder.iconUrl}
                                    name={holderName}
                                    cost={holder.cost ?? 4}
                                    pixelSize={24}
                                    sizeClass="w-6 h-6"
                                  />
                                </EntityTrigger>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                }))}

          {activeTab === 'traits' &&
            (sortedTraits.length === 0
              ? renderEmptyRow()
              : sortedTraits.map((row) => {
                  const traitName = getLocalizedName(row, language);
                  const typeMeta = getTraitTypeMeta(row.traitType, language);

                  return (
                    <tr
                      key={row.id}
                      {...getRowInteractiveProps('trait', row.id, traitName, row.tier)}
                    >
                      <td className="px-2.5 py-2.5 text-center align-middle">
                        {row.tier ? (
                          <TierCrest tier={row.tier} size="sm" isCurated={row.isCurated} />
                        ) : (
                          NO_DATA
                        )}
                      </td>

                      <td className="px-2.5 py-2.5 align-middle max-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityTrigger
                            type="trait"
                            id={row.id}
                            focusable={!adminMode}
                          >
                            <TraitIcon
                              iconUrl={row.iconUrl}
                              name={traitName}
                              size={28}
                              variant="tile"
                              tone="adaptive"
                            />
                          </EntityTrigger>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              <span
                                className="font-headline text-base font-semibold text-on-surface truncate"
                                title={traitName}
                              >
                                {traitName}
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center px-1.5 py-0.5 rounded-sm border tabular-nums text-caption font-semibold leading-none shrink-0 whitespace-nowrap',
                                  typeMeta.className
                                )}
                              >
                                {typeMeta.label}
                              </span>
                              {row.breakpoints.length > 0 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface-lowest border border-hairline tabular-nums text-caption font-semibold text-on-surface-muted leading-none shrink-0">
                                  {row.breakpoints.join(' / ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <PlacementCell avgPlacement={row.avgPlacement} real={row.gamesCount > 0} />
                      <DeltaCell delta={row.delta} real={row.gamesCount > 0} />
                      <RateCell value={row.top4Rate} real={row.gamesCount > 0} />
                    </tr>
                  );
                }))}

          {activeTab === 'augments' &&
            (sortedAugments.length === 0
              ? renderEmptyRow()
              : sortedAugments.map((row) => {
                  const augName = getLocalizedName(row, language);
                  const secondaryName = getSecondaryName(row, language);
                  const catMeta = getAugmentCategoryMeta(row.category, language);
                  const effectText =
                    language === 'en'
                      ? row.shortEffectEn || row.shortEffectVi
                      : row.shortEffectVi || row.shortEffectEn;
                  const noteText =
                    language === 'en'
                      ? row.notesEn || row.notesVi
                      : row.notesVi || row.notesEn;

                  return (
                    <tr
                      key={row.id}
                      {...getRowInteractiveProps('augment', row.id, augName, row.tier)}
                    >
                      <td className="px-2.5 py-2.5 text-center align-middle">
                        <TierCrest tier={row.tier} size="sm" isCurated={row.isCurated} />
                      </td>

                      <td className="px-2.5 py-2.5 align-middle max-w-[260px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityTrigger
                            type="augment"
                            id={row.id}
                            focusable={!adminMode}
                          >
                            <div
                              className={cn(
                                'w-8 h-8 rounded-sm overflow-hidden bg-surface-lowest shrink-0',
                                catMeta.iconBorderClass
                              )}
                            >
                              <FallbackThumb
                                src={row.iconUrl}
                                alt={augName}
                                size={32}
                                monogramText={augName}
                              />
                            </div>
                          </EntityTrigger>

                          <div className="min-w-0 flex-1">
                            <div
                              className="font-headline text-base font-semibold text-on-surface truncate"
                              title={augName}
                            >
                              {augName}
                            </div>
                            {secondaryName && (
                              <div
                                className="tabular-nums text-caption text-on-surface-muted truncate"
                                title={secondaryName}
                              >
                                {secondaryName}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-2.5 py-2.5 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-sm border tabular-nums text-caption font-semibold leading-none whitespace-nowrap',
                            catMeta.badgeClass
                          )}
                        >
                          {catMeta.label}
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5 align-middle whitespace-nowrap">
                        {row.stages.length === 0 ? (
                          <span className="text-xs text-on-surface-subtle tabular-nums">
                            —
                          </span>
                        ) : (
                          <div className="flex items-center gap-1">
                            {row.stages.map((st) => (
                              <span
                                key={st}
                                className="px-1.5 py-0.5 rounded-sm bg-surface-lowest border border-hairline tabular-nums text-caption font-semibold text-on-surface-muted leading-none"
                              >
                                {st}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="px-2.5 py-2.5 align-middle max-w-0">
                        <p
                          className="text-xs text-on-surface-muted leading-relaxed line-clamp-2 max-w-[65ch]"
                          title={noteText ? `${effectText} — ${noteText}` : effectText}
                        >
                          {effectText || '—'}
                        </p>
                      </td>
                    </tr>
                  );
                }))}
        </tbody>
      </table>
    </section>
  );
};

export default TierTelemetryTable;
