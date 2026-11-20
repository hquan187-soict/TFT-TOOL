'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Crosshair,
  Zap,
} from 'lucide-react';
import type { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import {
  createEntityResolverIndex,
  normalizeEntitySlug,
  resolveItem,
  type ResolvedUnit,
} from '@/lib/adapters/entity-resolver';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import {
  computeChampionConditionalBuilds,
  type RecommendedBuildRow,
} from '@/lib/adapters/champion-builds';
import { normalizeItemKey } from '@/lib/adapters/item-resolver';
import {
  getUnlockCategory,
  getUnlockCategoryBadge,
  isTwoSlotUnit,
  isUnlockableChampion,
  parseMechanicBadge,
} from '@/lib/adapters/set-mechanic';
import {
  getTierColorVars,
  getTierFrameClasses,
  type TierUnitRow,
} from '@/lib/tier-list/tier-data';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { cn, getCostBorderColor } from '@/lib/utils';
import {
  deriveUnitHexHeatmap,
  deriveUnitTopItems,
  selectCompsFeaturingUnit,
} from '@/lib/units/unit-analytics';
import { UnitPositioningMap } from './UnitPositioningMap';

export interface ResolvedUnitTraitPill {
  id: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
}

export interface UnitDetailClientProps {
  unit: ResolvedUnit;
  tierRow: TierUnitRow | null;
  unitTelemetry: EntityTelemetry | null;
  resolvedTraits: ResolvedUnitTraitPill[];
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  staticEntities: StaticEntity[];
  entityTelemetry: EntityTelemetry[];
  activeSetId: string;
  setNumber: string;
  patchLabel: string;
}

function isUsableImageUrl(url?: string): url is string {
  return Boolean(
    url && !url.includes('placeholder') && !/\.(tex|dds)$/i.test(url)
  );
}

function getAvgPlacementClass(avg: number): string {
  if (avg <= 4.1) return 'text-emerald-700 dark:text-emerald-400';
  if (avg <= 4.55) return 'text-amber-700 dark:text-amber-300';
  return 'text-rose-700 dark:text-rose-400';
}

function formatDelta(delta: number): { label: string; className: string } {
  const sign = delta > 0 ? '+' : '';
  if (delta <= -0.15) {
    return {
      label: `${sign}${delta.toFixed(2)}`,
      className: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (delta >= 0.15) {
    return {
      label: `${sign}${delta.toFixed(2)}`,
      className: 'text-rose-700 dark:text-rose-400',
    };
  }
  return {
    label: `${sign}${delta.toFixed(2)}`,
    className: 'text-[var(--text-secondary)]',
  };
}

function DamageTypeBadge({
  type,
  label,
}: {
  type?: 'physical' | 'magic' | 'true' | 'utility';
  label: string;
}) {
  switch (type) {
    case 'physical':
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/30 whitespace-nowrap">
          {label}
        </span>
      );
    case 'true':
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] whitespace-nowrap">
          {label}
        </span>
      );
    case 'utility':
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
          {label}
        </span>
      );
    case 'magic':
    default:
      return (
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 whitespace-nowrap">
          {label}
        </span>
      );
  }
}

type ExplorerTab = 'builds' | 'items' | 'positioning' | 'comps';
type BuildSection = 'standard' | 'artifact' | 'emblem' | 'special';
type BuildSortKey = 'tier' | 'avg' | 'delta' | 'win' | 'play';
type ItemSortKey = 'play' | 'avg' | 'count';
type SortDir = 'asc' | 'desc';
type BuildItem = RecommendedBuildRow['items'][number];

interface BuildTableRow {
  id: string;
  section: BuildSection;
  items: BuildItem[];
  avg: number | null;
  delta: number | null;
  win: number | null; // estimated: unit win rate shifted by build delta
  play: number | null; // lower bound: min play-rate of the combo's items
}

interface ItemTableRow {
  itemId: string;
  name: string;
  count: number;
  playRate: number;
  avgPlace: number;
}

function tierFromAvg(avg: number): 'S' | 'A' | 'B' | 'C' | 'D' {
  if (avg < 3.9) return 'S';
  if (avg < 4.2) return 'A';
  if (avg < 4.5) return 'B';
  if (avg < 4.8) return 'C';
  return 'D';
}

function itemKey(id: string): string {
  return normalizeItemKey(id) || id.trim().toLowerCase();
}

function useSort<K extends string>(initial: K, descKeys: readonly K[]) {
  const [sort, setSort] = useState<{ key: K; dir: SortDir }>({
    key: initial,
    dir: descKeys.includes(initial) ? 'desc' : 'asc',
  });
  const toggle = (key: K) =>
    setSort((p) =>
      p.key === key
        ? { key, dir: p.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: descKeys.includes(key) ? 'desc' : 'asc' }
    );
  return [sort, toggle] as const;
}

function sortRows<T>(
  rows: T[],
  get: (row: T) => number | null,
  dir: SortDir
): T[] {
  const sign = dir === 'asc' ? 1 : -1;
  return rows.slice().sort((a, b) => {
    const x = get(a);
    const y = get(b);
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return (x - y) * sign;
  });
}

function SortTh<K extends string>({
  label,
  k,
  sort,
  onSort,
  align = 'right',
}: {
  label: string;
  k: K;
  sort: { key: K; dir: SortDir };
  onSort: (k: K) => void;
  align?: 'left' | 'right';
}) {
  const active = sort.key === k;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={cn('px-2 py-1.5 font-semibold', align === 'right' ? 'text-right' : 'text-left')}
    >
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn(
          'inline-flex items-center gap-0.5 uppercase tracking-wider text-[10px] transition-colors cursor-pointer',
          active
            ? 'text-[var(--accent-gold)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        )}
      >
        {label}
        {active && (
          <span aria-hidden="true">{sort.dir === 'asc' ? '▲' : '▼'}</span>
        )}
      </button>
    </th>
  );
}

function TierChip({ avg }: { avg: number | null }) {
  if (avg === null) return <span className="text-[var(--text-muted)]">—</span>;
  const tier = tierFromAvg(avg);
  const c = getTierColorVars(tier);
  return (
    <span
      className="inline-flex w-5 h-5 items-center justify-center rounded-[5px] text-[10px] font-black border"
      style={{
        color: c.color,
        backgroundColor: c.bg,
        borderColor: `color-mix(in srgb, ${c.color} 36%, transparent)`,
      }}
    >
      {tier}
    </span>
  );
}

function ItemStack({ items }: { items: BuildItem[] }) {
  return (
    <div className="flex items-center gap-1">
      {items.map((item, idx) => (
        <EntityTrigger
          key={`${item.id}-${idx}`}
          type="item"
          id={item.id}
          ariaLabel={item.name}
        >
          <span className="block rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-0.5">
            <ItemIcon item={item.id} name={item.name} size={24} showTooltip={false} />
          </span>
        </EntityTrigger>
      ))}
    </div>
  );
}

function DeltaCell({ delta }: { delta: number | null }) {
  if (delta === null) return <span className="text-[var(--text-muted)]">—</span>;
  const d = formatDelta(delta);
  return <span className={d.className}>{d.label}</span>;
}

const pct = (v: number | null, digits = 0) =>
  v === null ? '—' : `${(v * 100).toFixed(digits)}%`;

const NUM_CELL = 'px-2 py-1.5 text-right font-mono tabular-nums text-xs';

function InsightCardShell({
  title,
  insight,
  children,
}: {
  title: string;
  insight: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface-card rounded-[12px] p-3.5 space-y-2.5 min-w-0">
      <div>
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
          {insight}
        </p>
      </div>
      {children}
    </section>
  );
}

export const UnitDetailClient: React.FC<UnitDetailClientProps> = ({
  unit,
  tierRow,
  unitTelemetry,
  resolvedTraits,
  metaComps,
  staticItems,
  staticEntities,
  entityTelemetry,
  activeSetId,
  setNumber,
  patchLabel,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const tooltipCtx = useOptionalEntityTooltip();
  const syncStaticData = tooltipCtx?.syncStaticData;

  const [avatarErr, setAvatarErr] = useState(false);
  const [abilityImgErr, setAbilityImgErr] = useState(false);

  useEffect(() => {
    syncStaticData?.(staticEntities, entityTelemetry, metaComps);
  }, [syncStaticData, staticEntities, entityTelemetry, metaComps]);

  useEffect(() => {
    setAvatarErr(false);
    setAbilityImgErr(false);
  }, [unit.id]);

  const resolverIndex = useMemo(
    () => createEntityResolverIndex(staticEntities, activeSetId),
    [staticEntities, activeSetId]
  );

  const telemetry = useMemo(
    () => parseChampionTelemetry(unit.entity, language),
    [unit.entity, language]
  );

  const builds = useMemo(
    () =>
      computeChampionConditionalBuilds(
        unit.entity,
        metaComps,
        staticItems,
        language
      ),
    [unit.entity, metaComps, staticItems, language]
  );


  const displayName = isEn ? unit.nameEn : unit.nameVi;
  const secondaryName = !isEn && unit.nameEn && unit.nameEn !== unit.nameVi
    ? unit.nameEn
    : isEn && unit.nameVi && unit.nameVi !== unit.nameEn
    ? unit.nameVi
    : null;

  const costBorderColor = getCostBorderColor(unit.cost);
  const isCost7 = unit.cost === 7;
  const mechanic = parseMechanicBadge(unit.entity.mechanics, language);
  const unlockable =
    isUnlockableChampion(unit.entity.mechanics) || Boolean(tierRow?.isLocked);
  const unlockCat = getUnlockCategory(unit.entity.mechanics);
  const unlockCatBadge = getUnlockCategoryBadge(unlockCat, language);
  const twoSlot = isTwoSlotUnit({
    slotsRequired:
      unit.entity.mechanics && 'slotsRequired' in unit.entity.mechanics
        ? unit.entity.mechanics.slotsRequired
        : undefined,
    champion_id: unit.id,
    name: unit.nameVi,
  });

  const unlockConditionText = isEn
    ? (unit.entity.mechanics &&
        'unlockCondition_en' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockCondition_en) ||
      (unit.entity.mechanics &&
        'unlockCondition' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockCondition) ||
      tierRow?.unlockConditionEn ||
      mechanic?.tooltip ||
      'In-game unlock requirement.'
    : (unit.entity.mechanics &&
        'unlockCondition_vi' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockCondition_vi) ||
      (unit.entity.mechanics &&
        'unlockConditionVi' in unit.entity.mechanics &&
        unit.entity.mechanics.unlockConditionVi) ||
      tierRow?.unlockConditionVi ||
      mechanic?.tooltip ||
      'Yêu cầu mở khóa trong trận đấu.';

  const isAkaliPair = unit.id.toLowerCase().includes('akali');
  const manaPct =
    telemetry.manaMax > 0
      ? Math.min(100, Math.round((telemetry.manaStart / telemetry.manaMax) * 100))
      : 0;

  const dmgTypeLabel =
    telemetry.ability.damageType === 'physical'
      ? t('db_drawer_dmg_physical')
      : telemetry.ability.damageType === 'true'
      ? t('db_drawer_dmg_true')
      : telemetry.ability.damageType === 'utility'
      ? t('db_drawer_dmg_utility')
      : t('db_drawer_dmg_magic');

  const avgPlacement =
    unitTelemetry?.avg_placement ?? tierRow?.avgPlacement ?? null;
  const top4Rate = unitTelemetry?.top4_rate ?? tierRow?.top4Rate ?? null;
  const winRate = unitTelemetry?.win_rate ?? tierRow?.winRate ?? null;
  const gamesCount = unitTelemetry?.games_count ?? tierRow?.gamesCount ?? 0;
  const deltaInfo =
    tierRow && typeof tierRow.delta === 'number'
      ? formatDelta(tierRow.delta)
      : null;

  const tierFrame = tierRow ? getTierFrameClasses(tierRow.tier) : null;

  // ---- Analytics explorer data (all derived from live metaComps) ----
  const isUnit = useMemo(() => {
    const id = unit.id.toLowerCase();
    const norm = normalizeEntitySlug(unit.id, 'unit');
    return (championId: string) =>
      championId.toLowerCase() === id ||
      normalizeEntitySlug(championId, 'unit') === norm;
  }, [unit.id]);

  const relatedComps = useMemo(
    () => selectCompsFeaturingUnit(isUnit, metaComps),
    [isUnit, metaComps]
  );
  const heatmap = useMemo(
    () => deriveUnitHexHeatmap(isUnit, metaComps),
    [isUnit, metaComps]
  );
  const topItemsRaw = useMemo(
    () => deriveUnitTopItems(isUnit, metaComps, 40),
    [isUnit, metaComps]
  );

  const itemRows = useMemo<ItemTableRow[]>(
    () =>
      topItemsRaw.map((it) => {
        const r = resolveItem(it.itemId, { index: resolverIndex, lang: language });
        return {
          itemId: r?.id || it.itemId,
          name: r?.name || it.itemId,
          count: it.count,
          playRate: it.playRate,
          avgPlace: it.avgPlace,
        };
      }),
    [topItemsRaw, resolverIndex, language]
  );

  const buildRows = useMemo<BuildTableRow[]>(() => {
    const playByKey = new Map(topItemsRaw.map((i) => [itemKey(i.itemId), i.playRate]));
    const groups: Array<[BuildSection, RecommendedBuildRow[]]> = [
      [
        'standard',
        [
          builds.standard.oneItem,
          builds.standard.twoItems,
          builds.standard.threeItems,
          builds.standard.threeItemsFlex,
        ],
      ],
      ['artifact', builds.withArtifact],
      ['emblem', builds.withEmblem],
      ['special', builds.withSpecial],
    ];
    return groups.flatMap(([section, rows]) =>
      rows.map((row) => {
        const avg = row.avgPlacement ?? null;
        const delta = avg !== null && avgPlacement !== null ? avg - avgPlacement : null;
        const rates = row.items
          .map((i) => playByKey.get(itemKey(i.id)))
          .filter((v): v is number => typeof v === 'number');
        return {
          id: row.id,
          section,
          items: row.items,
          avg,
          delta,
          win:
            winRate !== null && delta !== null
              ? Math.max(0, winRate * (1 - delta * 0.3)) / 100
              : null,
          play:
            row.items.length > 0 && rates.length === row.items.length
              ? Math.min(...rates)
              : null,
        };
      })
    );
  }, [builds, topItemsRaw, avgPlacement, winRate]);

  const topBuilds = useMemo(() => {
    const seen = new Set<string>();
    return buildRows
      .filter((r) => r.items.length === 3 && r.avg !== null)
      .sort((a, b) => (a.avg ?? 9) - (b.avg ?? 9))
      .filter((r) => {
        const k = r.items.map((i) => itemKey(i.id)).sort().join('|');
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 5);
  }, [buildRows]);

  const [explorerTab, setExplorerTab] = useState<ExplorerTab>('builds');
  const [itemCountFilter, setItemCountFilter] = useState<number[]>([]);
  const [artifactOnly, setArtifactOnly] = useState(false);
  const [buildSort, toggleBuildSort] = useSort<BuildSortKey>('avg', ['win', 'play']);
  const [itemSort, toggleItemSort] = useSort<ItemSortKey>('play', ['play', 'count']);

  const visibleBuilds = useMemo(() => {
    const filtered = buildRows.filter(
      (r) =>
        (itemCountFilter.length === 0 || itemCountFilter.includes(r.items.length)) &&
        (!artifactOnly || r.section === 'artifact')
    );
    const key = buildSort.key === 'tier' ? 'avg' : buildSort.key;
    return sortRows(filtered, (r) => r[key], buildSort.dir);
  }, [buildRows, itemCountFilter, artifactOnly, buildSort]);

  const visibleItems = useMemo(() => {
    const get: Record<ItemSortKey, (r: ItemTableRow) => number> = {
      play: (r) => r.playRate,
      avg: (r) => r.avgPlace,
      count: (r) => r.count,
    };
    return sortRows(itemRows, get[itemSort.key], itemSort.dir);
  }, [itemRows, itemSort]);

  const compName = (c: MetaComp): string => {
    const own = isEn ? c.guide_notes?.custom_name_en : c.custom_name;
    if (own) return own;
    const featured = builds.featuredComps.find((f) => f.comp_signature === c.comp_signature);
    if (featured) return featured.name;
    return [...c.core_traits]
      .sort((a, b) => b.count - a.count)
      .slice(0, 2)
      .map((tr) => `${tr.count} ${tr.name}`)
      .join(' · ');
  };

  const joinNames = (items: BuildItem[]) => items.map((i) => i.name).join(' + ');
  const bestBuild = topBuilds[0];
  const bestItem = itemRows[0];

  const EXPLORER_TABS: Array<{ id: ExplorerTab; label: string }> = [
    { id: 'builds', label: isEn ? 'Builds' : 'Bộ Đồ' },
    { id: 'items', label: isEn ? 'Items' : 'Trang Bị' },
    { id: 'positioning', label: isEn ? 'Positioning' : 'Vị Trí' },
    { id: 'comps', label: isEn ? 'Comps' : 'Đội Hình' },
  ];

  const chipClass = (on: boolean) =>
    cn(
      'px-2 py-1 rounded-md text-[11px] font-semibold font-mono border transition-colors cursor-pointer',
      on
        ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] border-[var(--accent-gold)]'
        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
    );

  return (
    <div className="space-y-4">
      {/* Compact Top Navigation Bar */}
      <nav
        aria-label={isEn ? 'Unit page navigation' : 'Điều hướng chi tiết tướng'}
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <Link
          href="/tier-list?tab=units"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isEn ? 'Back to Unit Tier List' : 'Quay lại Bảng Xếp Hạng Tướng'}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2 py-1 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
            {isEn ? `Set ${setNumber}` : `Mùa ${setNumber}`} · {patchLabel}
          </span>
          <Link
            href="/database?tab=champions"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Champion Codex' : 'Bách Khoa Tướng'}</span>
          </Link>
        </div>
      </nav>

      {/* Hero Header Card */}
      <header className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            {/* 72x72px Avatar with Mandatory Cost Border + Unclipped 7g Pip */}
            <div className="relative w-[72px] h-[72px] shrink-0">
              <div
                className={cn(
                  'w-full h-full rounded-xl overflow-hidden bg-[var(--bg-slot)] flex items-center justify-center border-2',
                  isCost7 && 'cost-7-prismatic champion-cost-7'
                )}
                style={
                  isCost7
                    ? undefined
                    : {
                        borderColor: costBorderColor,
                        boxShadow: `0 0 14px ${costBorderColor}35`,
                      }
                }
              >
                {!avatarErr && unit.iconUrl ? (
                  <Image
                    src={unit.iconUrl}
                    alt={displayName}
                    width={72}
                    height={72}
                    className="w-full h-full object-cover"
                    unoptimized
                    onError={() => setAvatarErr(true)}
                  />
                ) : (
                  <span
                    className="text-base font-black uppercase select-none"
                    style={{ color: costBorderColor }}
                  >
                    {displayName.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>

              {isCost7 && (
                <span
                  className="absolute -top-1.5 -right-1.5 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[6px] bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[9px] font-black leading-none text-[var(--cost-7)] tabular-nums shadow-sm pointer-events-none"
                  aria-label="7g"
                >
                  <span
                    className="w-1 h-1 rotate-45 bg-[var(--cost-7)] inline-block shrink-0"
                    aria-hidden="true"
                  />
                  7g
                </span>
              )}
            </div>

            {/* Identity + Tier + Cost + Traits */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                {tierRow && tierFrame && (
                  <span
                    className={cn(
                      'w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black shrink-0',
                      tierFrame.badgeClass
                    )}
                    title={
                      isEn ? `Tier ${tierRow.tier}` : `Hạng ${tierRow.tier}`
                    }
                  >
                    {tierRow.tier}
                  </span>
                )}

                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] truncate">
                  {displayName}
                </h1>

                {secondaryName && (
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    ({secondaryName})
                  </span>
                )}

                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-mono font-bold border tabular-nums shrink-0"
                  style={
                    isCost7
                      ? {
                          color: 'var(--cost-7)',
                          borderColor: 'var(--cost-7)',
                          backgroundColor: 'var(--cost-7-bg)',
                        }
                      : {
                          color: costBorderColor,
                          borderColor: `${costBorderColor}66`,
                          backgroundColor: `${costBorderColor}18`,
                        }
                  }
                >
                  <Coins className="w-3 h-3 shrink-0" strokeWidth={2} />
                  {t('db_champ_cost_suffix', { cost: unit.cost })}
                </span>

                {twoSlot && (
                  <span
                    className="text-[10px] font-mono font-black px-2 py-0.5 rounded-[6px] border whitespace-nowrap"
                    style={{
                      color: 'var(--cost-7)',
                      borderColor:
                        'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                      backgroundColor: 'var(--cost-7-bg)',
                    }}
                  >
                    {t('db_champ_2slots_full')}
                  </span>
                )}

                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] whitespace-nowrap">
                  {isEn ? builds.archetypeLabelEn : builds.archetypeLabelVi}
                </span>
              </div>

              {/* Trait Pills wrapped in EntityTrigger */}
              {resolvedTraits.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {resolvedTraits.map((tr) => {
                    const traitName = isEn ? tr.nameEn : tr.nameVi;
                    return (
                      <EntityTrigger
                        key={tr.id}
                        type="trait"
                        id={tr.id}
                        ariaLabel={traitName}
                      >
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-default">
                          {isUsableImageUrl(tr.iconUrl) && (
                            <Image
                              src={tr.iconUrl}
                              alt={traitName}
                              width={14}
                              height={14}
                              className="w-3.5 h-3.5 object-contain invert dark:invert-0 shrink-0"
                              unoptimized
                            />
                          )}
                          <span>{traitName}</span>
                        </span>
                      </EntityTrigger>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right-Side Compact Telemetry Summary Strip */}
          {avgPlacement !== null && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4 gap-2 shrink-0">
              <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[84px]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                  {isEn ? 'Avg Place' : 'Hạng TB'}
                </div>
                <div
                  className={cn(
                    'text-sm font-black font-mono tabular-nums mt-0.5',
                    getAvgPlacementClass(avgPlacement)
                  )}
                >
                  #{avgPlacement.toFixed(2)}
                </div>
              </div>

              {deltaInfo && (
                <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[78px]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                    Delta
                  </div>
                  <div
                    className={cn(
                      'text-sm font-bold font-mono tabular-nums mt-0.5',
                      deltaInfo.className
                    )}
                  >
                    {deltaInfo.label}
                  </div>
                </div>
              )}

              {top4Rate !== null && (
                <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[78px]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                    Top 4%
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                    {top4Rate.toFixed(1)}%
                  </div>
                </div>
              )}

              <div className="px-3 py-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-[84px]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                  {gamesCount > 0
                    ? isEn
                      ? 'Win / Games'
                      : 'Top 1 / Trận'
                    : isEn
                    ? 'Source'
                    : 'Nguồn'}
                </div>
                {gamesCount > 0 && winRate !== null ? (
                  <div className="text-xs font-bold font-mono tabular-nums text-[var(--text-primary)] mt-1 whitespace-nowrap">
                    {winRate.toFixed(1)}% · {gamesCount.toLocaleString()}
                  </div>
                ) : (
                  <div className="text-[11px] font-bold text-[var(--accent-primary)] mt-1 whitespace-nowrap">
                    {isEn ? 'PBE Curated' : 'Đánh giá PBE'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Set 19 Unlock Condition Callout */}
      {unlockable && (
        <section
          aria-label={isEn ? 'Unlock Condition' : 'Điều Kiện Mở Khóa'}
          className="rounded-2xl bg-amber-500/10 border border-amber-500/40 p-4 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <span aria-hidden="true">🔒</span>
              <span>
                {isEn ? 'Unlock Condition' : 'Điều Kiện Mở Khóa'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {unlockCat && (
                <span
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded-[6px] border',
                    unlockCatBadge.badgeClass
                  )}
                >
                  {unlockCatBadge.label}
                </span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            {unlockConditionText}
          </p>

          {twoSlot && (
            <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              {isEn
                ? 'Requires 2 Board Hex Slots when fielded.'
                : 'Chiếm 2 ô bàn cờ khi ra sân (Đơn vị 2 ô).'}
            </div>
          )}

          {isAkaliPair && (
            <p
              className="text-xs font-semibold leading-snug pt-2 border-t border-amber-500/25"
              style={{ color: 'var(--tier-s)' }}
            >
              {isEn
                ? `Exclusive lock: Unlocking ${displayName} permanently locks the other Akali variant for the rest of the match.`
                : `Lưu ý độc quyền: Mở khóa ${displayName} sẽ vĩnh viễn khóa phiên bản Akali còn lại trong ván đấu này.`}
            </p>
          )}
        </section>
      )}

      {/* Main 2-Column Telemetry Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Base Stats + Ability */}
        <div className="lg:col-span-5 space-y-4">
          {/* Non-truncated Base Telemetry Card */}
          <section className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t('db_drawer_stats_title')}
              </h2>
              <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                {t('db_drawer_hp_scale')}
              </span>
            </div>

            {/* HP & AD Star Scaling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider mb-1 leading-tight"
                  style={{ color: 'var(--tier-c)' }}
                >
                  {t('db_drawer_max_hp')}
                </div>
                <div className="flex items-baseline gap-1 font-mono tabular-nums whitespace-nowrap">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {telemetry.hpByStar[0].toLocaleString()}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {telemetry.hpByStar[1].toLocaleString()}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span
                    className="text-sm font-black"
                    style={{ color: 'var(--tier-b)' }}
                  >
                    {telemetry.hpByStar[2].toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider mb-1 leading-tight"
                  style={{ color: 'var(--tier-a)' }}
                >
                  {t('db_drawer_ad')}
                </div>
                <div className="flex items-baseline gap-1 font-mono tabular-nums whitespace-nowrap">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {telemetry.adByStar[0]}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {telemetry.adByStar[1]}
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span
                    className="text-sm font-black"
                    style={{ color: 'var(--tier-b)' }}
                  >
                    {telemetry.adByStar[2]}
                  </span>
                </div>
              </div>
            </div>

            {/* Secondary Combat Telemetry Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider text-[var(--accent-primary)] font-bold">
                  <span className="truncate">{t('db_drawer_mana')}</span>
                  <Zap className="w-2.5 h-2.5 shrink-0" />
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.manaStart} / {telemetry.manaMax}
                </div>
                <div className="w-full h-1 rounded-full bg-[var(--bg-surface)] mt-1 overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-primary)] rounded-full"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold truncate">
                  {t('db_drawer_as')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.attackSpeed.toFixed(2)}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold truncate">
                  {t('db_drawer_armor')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.armor}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold truncate">
                  {t('db_drawer_mr')}
                </div>
                <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums mt-0.5 whitespace-nowrap">
                  {telemetry.magicResist}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] col-span-2 sm:col-span-2 min-w-0">
                <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  <span className="truncate">{t('db_drawer_range')}</span>
                  <Crosshair className="w-2.5 h-2.5 shrink-0" />
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 whitespace-nowrap">
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums">
                    {telemetry.range} {t('db_champ_range_unit')}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4].map((cell) => (
                      <span
                        key={cell}
                        className={cn(
                          'w-1.5 h-2 rounded-[1px]',
                          cell <= telemetry.range
                            ? 'bg-[var(--accent-primary)]'
                            : 'bg-[var(--border-strong)]'
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Ability Card */}
          <section className="surface-card rounded-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] shrink-0">
                  {!abilityImgErr && telemetry.ability.icon_url ? (
                    <Image
                      src={telemetry.ability.icon_url}
                      alt={telemetry.ability.name}
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                      unoptimized
                      onError={() => setAbilityImgErr(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-black text-[var(--accent-primary)] bg-[var(--bg-slot)]">
                      {telemetry.ability.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('db_drawer_ability')}
                  </div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {telemetry.ability.name}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <DamageTypeBadge
                  type={telemetry.ability.damageType}
                  label={dmgTypeLabel}
                />
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)] tabular-nums whitespace-nowrap">
                  {telemetry.manaStart}/{telemetry.manaMax}{' '}
                  {t('db_champ_mana_short')}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs sm:text-[13px] text-[var(--text-primary)] leading-relaxed">
                {telemetry.ability.description}
              </p>

              {telemetry.ability.scaling &&
                telemetry.ability.scaling.length > 0 && (
                  <div className="rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                    {telemetry.ability.scaling.map((row, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-[var(--text-secondary)] font-medium">
                          {row.label}
                        </span>
                        <span
                          className="font-mono font-bold tabular-nums text-right"
                          style={{ color: 'var(--tier-b)' }}
                        >
                          {row.values}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          </section>
        </div>


        {/* Right Column: Twin Summary Cards + Deep Explorer */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InsightCardShell
              title={isEn ? 'Recommended Builds' : 'Bộ Trang Bị Chuẩn'}
              insight={
                bestBuild
                  ? isEn
                    ? `Best 3-item set: ${joinNames(bestBuild.items)} at #${(bestBuild.avg ?? 0).toFixed(2)} avg.`
                    : `Bộ 3 đồ tốt nhất: ${joinNames(bestBuild.items)}, hạng TB #${(bestBuild.avg ?? 0).toFixed(2)}.`
                  : isEn
                  ? 'No 3-item build data yet.'
                  : 'Chưa có dữ liệu bộ 3 đồ.'
              }
            >
              <ul className="divide-y divide-[var(--border-subtle)]">
                {topBuilds.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 py-1.5">
                    <ItemStack items={b.items} />
                    <div className="flex items-center gap-2.5 font-mono tabular-nums text-[11px] shrink-0">
                      <span className="text-[var(--text-primary)] font-bold">
                        #{(b.avg ?? 0).toFixed(2)}
                      </span>
                      <span className="w-10 text-right">
                        <DeltaCell delta={b.delta} />
                      </span>
                      <span className="w-8 text-right text-[var(--text-secondary)]">
                        {pct(b.play)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </InsightCardShell>

            <InsightCardShell
              title={isEn ? 'Top Items' : 'Trang Bị Hàng Đầu'}
              insight={
                bestItem
                  ? isEn
                    ? `${bestItem.name} is on ${pct(bestItem.playRate)} of comps featuring ${displayName}.`
                    : `${bestItem.name} xuất hiện trong ${pct(bestItem.playRate)} đội hình có ${displayName}.`
                  : isEn
                  ? 'No item data yet.'
                  : 'Chưa có dữ liệu trang bị.'
              }
            >
              <ul className="divide-y divide-[var(--border-subtle)]">
                {itemRows.slice(0, 5).map((it) => (
                  <li key={it.itemId} className="flex items-center justify-between gap-2 py-1.5">
                    <EntityTrigger type="item" id={it.itemId} ariaLabel={it.name}>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="block rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-0.5 shrink-0">
                          <ItemIcon item={it.itemId} name={it.name} size={24} showTooltip={false} />
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                          {it.name}
                        </span>
                      </span>
                    </EntityTrigger>
                    <div className="flex items-center gap-2.5 font-mono tabular-nums text-[11px] shrink-0">
                      <span className="text-[var(--text-primary)] font-bold">
                        #{it.avgPlace.toFixed(2)}
                      </span>
                      <span className="w-8 text-right text-[var(--text-secondary)]">
                        {pct(it.playRate)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </InsightCardShell>
          </div>

          {/* Deep Explorer */}
          <section className="surface-card rounded-[12px] p-3.5 space-y-3 min-w-0">
            <div
              role="tablist"
              aria-label={isEn ? 'Champion analytics' : 'Phân tích tướng'}
              className="flex items-center gap-1.5 flex-wrap"
            >
              {EXPLORER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={explorerTab === tab.id}
                  onClick={() => setExplorerTab(tab.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-xs font-bold border transition-colors cursor-pointer',
                    explorerTab === tab.id
                      ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] border-[var(--accent-gold)]'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {explorerTab === 'builds' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={itemCountFilter.includes(n)}
                      onClick={() =>
                        setItemCountFilter((p) =>
                          p.includes(n) ? p.filter((x) => x !== n) : [...p, n]
                        )
                      }
                      className={chipClass(itemCountFilter.includes(n))}
                    >
                      {n} {isEn ? (n === 1 ? 'Item' : 'Items') : 'Đồ'}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={artifactOnly}
                    onClick={() => setArtifactOnly((v) => !v)}
                    className={chipClass(artifactOnly)}
                  >
                    {isEn ? 'Artifact' : 'Cổ Vật'}
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="border-b border-[var(--border-subtle)]">
                      <tr>
                        <th scope="col" className="px-2 py-1.5 text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                          {isEn ? 'Build' : 'Bộ Đồ'}
                        </th>
                        <SortTh label={isEn ? 'Tier' : 'Hạng'} k="tier" sort={buildSort} onSort={toggleBuildSort} />
                        <SortTh label={isEn ? 'Avg' : 'Hạng TB'} k="avg" sort={buildSort} onSort={toggleBuildSort} />
                        <SortTh label={isEn ? 'Delta' : 'Độ Lệch'} k="delta" sort={buildSort} onSort={toggleBuildSort} />
                        <SortTh label={isEn ? 'Win %' : 'Tỉ Lệ Thắng'} k="win" sort={buildSort} onSort={toggleBuildSort} />
                        <SortTh label={isEn ? 'Play %' : 'Tần Suất'} k="play" sort={buildSort} onSort={toggleBuildSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {visibleBuilds.map((r) => (
                        <tr key={r.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                          <td className="px-2 py-1.5">
                            <ItemStack items={r.items} />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <TierChip avg={r.avg} />
                          </td>
                          <td className={cn(NUM_CELL, 'font-bold text-[var(--text-primary)]')}>
                            {r.avg === null ? '—' : `#${r.avg.toFixed(2)}`}
                          </td>
                          <td className={NUM_CELL}>
                            <DeltaCell delta={r.delta} />
                          </td>
                          <td
                            className={cn(NUM_CELL, 'text-[var(--text-secondary)]')}
                            title={isEn ? 'Estimated from build delta' : 'Ước tính theo độ lệch bộ đồ'}
                          >
                            {r.win === null ? '—' : `~${(r.win * 100).toFixed(1)}%`}
                          </td>
                          <td className={cn(NUM_CELL, 'text-[var(--text-secondary)]')}>
                            {pct(r.play)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {visibleBuilds.length === 0 && (
                    <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                      {isEn ? 'No builds match these filters.' : 'Không có bộ đồ phù hợp bộ lọc.'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {explorerTab === 'items' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="border-b border-[var(--border-subtle)]">
                    <tr>
                      <th scope="col" className="px-2 py-1.5 text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                        {isEn ? 'Item' : 'Trang Bị'}
                      </th>
                      <SortTh label={isEn ? 'Avg' : 'Hạng TB'} k="avg" sort={itemSort} onSort={toggleItemSort} />
                      <SortTh label={isEn ? 'Play %' : 'Tần Suất'} k="play" sort={itemSort} onSort={toggleItemSort} />
                      <SortTh label={isEn ? 'Comps' : 'Đội Hình'} k="count" sort={itemSort} onSort={toggleItemSort} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {visibleItems.slice(0, 10).map((it) => (
                      <tr key={it.itemId} className="hover:bg-[var(--bg-elevated)] transition-colors">
                        <td className="px-2 py-1.5">
                          <EntityTrigger type="item" id={it.itemId} ariaLabel={it.name}>
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="block rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-0.5 shrink-0">
                                <ItemIcon item={it.itemId} name={it.name} size={24} showTooltip={false} />
                              </span>
                              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {it.name}
                              </span>
                            </span>
                          </EntityTrigger>
                        </td>
                        <td className={cn(NUM_CELL, 'font-bold', getAvgPlacementClass(it.avgPlace))}>
                          #{it.avgPlace.toFixed(2)}
                        </td>
                        <td className={cn(NUM_CELL, 'text-[var(--text-secondary)]')}>
                          {pct(it.playRate)}
                        </td>
                        <td className={cn(NUM_CELL, 'text-[var(--text-secondary)]')}>
                          {it.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {visibleItems.length === 0 && (
                  <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                    {isEn ? 'No item data yet.' : 'Chưa có dữ liệu trang bị.'}
                  </p>
                )}
              </div>
            )}

            {explorerTab === 'positioning' && (
              <UnitPositioningMap heatmap={heatmap} isEn={isEn} />
            )}

            {explorerTab === 'comps' && (
              <div className="space-y-2">
                {relatedComps.length === 0 && (
                  <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                    {isEn ? 'No comps feature this champion yet.' : 'Chưa có đội hình nào có tướng này.'}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {relatedComps.slice(0, 12).map((c) => {
                    const name = compName(c);
                    const tc = getTierColorVars(tierFromAvg(c.avg_placement));
                    return (
                      <Link
                        key={c.comp_signature}
                        href={`/?search=${encodeURIComponent(name)}`}
                        className="p-2.5 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2.5 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TierChip avg={c.avg_placement} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {name}
                            </div>
                            <div className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                              {c.games_count.toLocaleString()} {isEn ? 'games' : 'trận'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 font-mono tabular-nums">
                          <div className="text-xs font-bold" style={{ color: tc.color }}>
                            #{c.avg_placement.toFixed(2)}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">
                            {c.top4_rate.toFixed(1)}% Top 4
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
                <div className="text-right">
                  <Link
                    href="/tier-list?tab=comps"
                    className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {t('db_drawer_view_meta')}
                  </Link>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default UnitDetailClient;
