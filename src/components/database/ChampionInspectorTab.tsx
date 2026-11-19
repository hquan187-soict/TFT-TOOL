'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { parseMechanicBadge, isUnlockableChampion } from '@/lib/adapters/set-mechanic';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { computeChampionConditionalBuilds } from '@/lib/adapters/champion-builds';
import { TFT18_CHAMPION_NAME_EN_BY_ID } from '@/lib/data/tft18-codex';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Search, X, ChevronDown, ArrowUpRight } from 'lucide-react';

interface ChampionInspectorTabProps {
  champions: StaticEntity[];
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  selectedChampionId: string | null;
  onSelectChampion: (championId: string | null) => void;
  initialTraitFilter?: string;
}

const COST_FILTERS: Array<{ labelVi: string; value: number }> = [
  { labelVi: 'Tất Cả', value: 0 },
  { labelVi: '1 Vàng', value: 1 },
  { labelVi: '2 Vàng', value: 2 },
  { labelVi: '3 Vàng', value: 3 },
  { labelVi: '4 Vàng', value: 4 },
  { labelVi: '5 Vàng', value: 5 },
  { labelVi: '7 Vàng', value: 7 },
];

type MechanicFilter = 'all' | 'unlockable' | 'riftbeast' | 'adaptor';

function resolveChampionNameEn(champion: StaticEntity): string | undefined {
  const fromRow = (champion as StaticEntity & { name_en?: string }).name_en;
  if (typeof fromRow === 'string' && fromRow.trim()) return fromRow.trim();
  const mech = champion.mechanics as unknown as Record<string, unknown> | undefined;
  if (typeof mech?.name_en === 'string' && mech.name_en.trim()) return mech.name_en.trim();
  if (champion.set_id?.toUpperCase().includes('19')) {
    return champion.name;
  }
  return (
    TFT18_CHAMPION_NAME_EN_BY_ID[champion.id] ||
    TFT18_CHAMPION_NAME_EN_BY_ID[champion.id.toLowerCase()]
  );
}

function ChampionGridTile({
  champion,
  previewItems,
  isSelected,
  onSelect,
}: {
  champion: StaticEntity;
  previewItems: string[];
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(champion.cost);
  const mechanic = parseMechanicBadge(champion.mechanics);
  const unlockable = isUnlockableChampion(champion.mechanics);
  const telemetry = useMemo(() => parseChampionTelemetry(champion), [champion]);
  const nameEn = resolveChampionNameEn(champion);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left p-3 rounded-lg border transition-colors duration-150 group flex flex-col justify-between gap-2.5 ${
        isSelected
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] shadow-sm'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
      }`}
    >
      {/* Top Row: Avatar + Name + Cost + Open Indicator */}
      <div className="flex items-start gap-3">
        <div
          className="relative w-12 h-12 rounded-md overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border group-hover:scale-105 transition-transform"
          style={{
            border: `2px solid ${borderColor}`,
            boxShadow: `0 0 8px ${borderColor}22`,
          }}
        >
          {!imgErr && champion.icon_url ? (
            <Image
              src={champion.icon_url}
              alt={champion.name}
              width={48}
              height={48}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setImgErr(true)}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-xs font-black bg-[var(--bg-slot)]"
              style={{ color: borderColor }}
            >
              {champion.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          {unlockable && (
            <div className="absolute bottom-0 inset-x-0 bg-amber-500/95 text-neutral-950 text-[7px] font-black text-center uppercase tracking-tight py-0.5">
              Mở Khóa
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                {champion.name}
              </span>
              {nameEn && nameEn !== champion.name && (
                <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                  ({nameEn})
                </span>
              )}
              <span
                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0"
                style={{
                  color: borderColor,
                  borderColor: `${borderColor}50`,
                  backgroundColor: `${borderColor}15`,
                }}
              >
                {champion.cost}g
              </span>
              {mechanic && mechanic.type === 'unlockable' && !unlockable && (
                <span
                  className={`text-[8px] font-bold px-1 py-0.5 rounded border shrink-0 ${mechanic.badgeClass}`}
                >
                  {mechanic.label}
                </span>
              )}
            </div>

            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-colors" />
          </div>

          {/* Traits */}
          <div className="flex items-center gap-1 flex-wrap mt-1">
            {(champion.traits || []).slice(0, 3).map((trait) => (
              <span
                key={trait}
                className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded"
              >
                {trait}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Ability Name Snippet */}
      <div className="px-2 py-1.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
            {telemetry.ability.name}
          </div>
          <p className="text-[10px] text-[var(--text-muted)] line-clamp-1">
            {telemetry.ability.description}
          </p>
        </div>
      </div>

      {/* Bottom Strip: Base Telemetry + Top 3 Items */}
      <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
          <span title="Máu 1 Sao">{telemetry.hpByStar[0]} Máu</span>
          <span>•</span>
          <span title="Năng lượng khởi đầu / tối đa" className="text-[var(--accent-primary)]">
            {telemetry.manaStart}/{telemetry.manaMax} NL
          </span>
          <span>•</span>
          <span title="Tầm đánh">{telemetry.range} ô</span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {previewItems.slice(0, 3).map((itemId, idx) => (
            <ItemIcon key={idx} item={itemId} size={18} showTooltip />
          ))}
        </div>
      </div>
    </button>
  );
}

export const ChampionInspectorTab: React.FC<ChampionInspectorTabProps> = ({
  champions,
  metaComps,
  staticItems,
  selectedChampionId,
  onSelectChampion,
  initialTraitFilter = '',
}) => {
  const [search, setSearch] = useState('');
  const [costFilter, setCostFilter] = useState<number>(0);
  const [traitFilter, setTraitFilter] = useState<string>(initialTraitFilter);
  const [mechanicFilter, setMechanicFilter] = useState<MechanicFilter>('all');

  // Sync external trait filter jumps from Tab 3
  React.useEffect(() => {
    if (initialTraitFilter !== undefined) {
      setTraitFilter(initialTraitFilter);
    }
  }, [initialTraitFilter]);

  // Playable 1–7g units sorted by cost ascending then Vietnamese name
  const playableChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => {
        if (a.cost !== b.cost) return a.cost - b.cost;
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [champions]);

  const isSet19 = useMemo(() => {
    if (playableChampions.some((c) => c.set_id?.toUpperCase().includes('19'))) return true;
    return (process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19').toUpperCase().includes('19');
  }, [playableChampions]);

  const allTraitNames = useMemo(() => {
    const set = new Set<string>();
    for (const c of playableChampions) {
      for (const t of c.traits || []) {
        if (t.trim()) set.add(t.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [playableChampions]);

  // Precompute top 3 BiS items per champion for ultra-fast card preview
  const previewItemMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of playableChampions) {
      const b = computeChampionConditionalBuilds(c, metaComps, staticItems);
      map.set(
        c.id,
        b.standard.threeItems.items.map((i) => i.id)
      );
    }
    return map;
  }, [playableChampions, metaComps, staticItems]);

  const hasAnyUnlockable = useMemo(
    () => playableChampions.some((c) => isUnlockableChampion(c.mechanics)),
    [playableChampions]
  );

  const filteredChampions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playableChampions.filter((champ) => {
      if (costFilter > 0 && champ.cost !== costFilter) return false;
      if (traitFilter && !(champ.traits || []).includes(traitFilter)) return false;

      if (mechanicFilter === 'unlockable' && !isUnlockableChampion(champ.mechanics)) {
        return false;
      }
      if (mechanicFilter === 'riftbeast' && !(champ.traits || []).includes('Quái Rừng')) {
        return false;
      }
      if (mechanicFilter === 'adaptor' && !(champ.traits || []).includes('Thích Ứng')) {
        return false;
      }

      if (q) {
        const telemetry = parseChampionTelemetry(champ);
        const nameEn = (resolveChampionNameEn(champ) || '').toLowerCase();
        const matchesName =
          champ.name.toLowerCase().includes(q) || nameEn.includes(q);
        const matchesId = champ.id.toLowerCase().includes(q);
        const matchesTrait = (champ.traits || []).some((t) =>
          t.toLowerCase().includes(q)
        );
        const matchesAbility =
          telemetry.ability.name.toLowerCase().includes(q) ||
          telemetry.ability.description.toLowerCase().includes(q);
        return matchesName || matchesId || matchesTrait || matchesAbility;
      }

      return true;
    });
  }, [playableChampions, costFilter, traitFilter, mechanicFilter, search]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setCostFilter(0);
    setTraitFilter('');
    setMechanicFilter('all');
  }, []);

  const hasActiveFilter =
    Boolean(search) ||
    costFilter > 0 ||
    Boolean(traitFilter) ||
    mechanicFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* ── Filter Control Panel ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên tướng, tộc/hệ hoặc hiệu ứng kỹ năng (vd: choáng, lá chắn, chuẩn)..."
              className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Trait Select */}
          <div className="relative shrink-0">
            <select
              value={traitFilter}
              onChange={(e) => setTraitFilter(e.target.value)}
              className="appearance-none h-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-3 pr-8 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer"
            >
              <option value="">Tất Cả Tộc / Hệ</option>
              {allTraitNames.map((tName) => (
                <option key={tName} value={tName}>
                  {tName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          </div>

          {/* Set-specific Quick Mechanic Filters */}
          <div className="flex items-center gap-1 shrink-0">
            {!isSet19 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setMechanicFilter((prev) =>
                      prev === 'riftbeast' ? 'all' : 'riftbeast'
                    )
                  }
                  className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                    mechanicFilter === 'riftbeast'
                      ? 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Quái Rừng
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMechanicFilter((prev) =>
                      prev === 'adaptor' ? 'all' : 'adaptor'
                    )
                  }
                  className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                    mechanicFilter === 'adaptor'
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Thích Ứng
                </button>
              </>
            )}
            {hasAnyUnlockable && (
              <button
                type="button"
                onClick={() =>
                  setMechanicFilter((prev) =>
                    prev === 'unlockable' ? 'all' : 'unlockable'
                  )
                }
                className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  mechanicFilter === 'unlockable'
                    ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                Mở Khóa
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Cost Pills + Counter */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {COST_FILTERS.map(({ labelVi, value }) => {
              const isSelected = costFilter === value;
              const dotColor =
                value > 0 ? getCostBorderColor(value as ChampionCost) : undefined;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCostFilter(value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                  )}
                  <span>{labelVi}</span>
                </button>
              );
            })}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2 py-1 rounded text-[11px] font-semibold text-rose-700 dark:text-rose-400 hover:underline transition-colors"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">
              Nhấp vào tướng bất kỳ để mở hồ sơ kỹ năng &amp; đồ chuẩn
            </span>
            <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
              {filteredChampions.length}/{playableChampions.length} tướng
            </span>
          </div>
        </div>
      </div>

      {/* ── Champion Grid ── */}
      {filteredChampions.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            Không tìm thấy tướng phù hợp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            Hiển thị lại toàn bộ tướng
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredChampions.map((champ) => (
            <ChampionGridTile
              key={champ.id}
              champion={champ}
              previewItems={previewItemMap.get(champ.id) || []}
              isSelected={selectedChampionId === champ.id}
              onSelect={() => onSelectChampion(champ.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
