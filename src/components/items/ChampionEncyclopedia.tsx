'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { parseMechanicBadge, isUnlockableChampion } from '@/lib/adapters/set-mechanic';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Search, X, ChevronDown } from 'lucide-react';

// ── Cost filter pill options ───────────────────────────────────────────────────

const COST_FILTERS = [
  { label: 'Tất Cả', value: 0 },
  { label: '1 Vàng', value: 1 },
  { label: '2 Vàng', value: 2 },
  { label: '3 Vàng', value: 3 },
  { label: '4 Vàng', value: 4 },
  { label: '5 Vàng', value: 5 },
  { label: '7 Vàng', value: 7 },
];

// ── Champion Card (Collapsed) ─────────────────────────────────────────────────

interface ChampionCardProps {
  champion: StaticEntity;
  bisItems: string[];
  isOpen: boolean;
  onToggle: () => void;
}

function ChampionCard({ champion, bisItems, isOpen, onToggle }: ChampionCardProps) {
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(champion.cost);
  const mechanic = parseMechanicBadge(champion.mechanics);
  const isUnlockable = isUnlockableChampion(champion.mechanics);

  const stats = champion.stats;

  return (
    <div
      className={`border rounded-md overflow-hidden transition-colors duration-150 cursor-pointer ${
        isOpen
          ? 'border-[var(--accent-primary)]/40 bg-[var(--bg-surface)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
      }`}
    >
      {/* ── Collapsed Row ── */}
      <div
        className="flex items-center gap-3 p-2.5 select-none"
        onClick={onToggle}
      >
        {/* Avatar */}
        <div
          className="relative shrink-0 rounded-md overflow-hidden bg-[var(--bg-slot)]"
          style={{
            width: 40,
            height: 40,
            border: `2px solid ${borderColor}`,
            boxShadow: `0 0 6px ${borderColor}20`,
          }}
        >
          {!imgErr && champion.icon_url ? (
            <Image
              src={champion.icon_url}
              alt={champion.name}
              width={40}
              height={40}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setImgErr(true)}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-[11px] font-bold bg-[var(--bg-slot)]"
              style={{ color: borderColor }}
            >
              {champion.name.slice(0, 2)}
            </div>
          )}
          {/* Unlockable indicator */}
          {isUnlockable && (
            <div className="absolute inset-0 flex items-end justify-center">
              <div className="w-full text-[7px] font-bold text-center bg-amber-500/90 text-neutral-950 py-0.5 uppercase tracking-tight">
                Mở Khóa
              </div>
            </div>
          )}
        </div>

        {/* Name + Traits */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
              {champion.name}
            </span>
            {/* Cost badge */}
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded tabular-nums border"
              style={{
                color: borderColor,
                borderColor: `${borderColor}50`,
                backgroundColor: `${borderColor}15`,
              }}
            >
              {champion.cost}g
            </span>
            {mechanic && mechanic.type !== 'standard' && (
              <span className={`text-[8px] font-bold px-1 py-0.5 rounded border ${mechanic.badgeClass}`}>
                {mechanic.label}
              </span>
            )}
          </div>
          {/* Trait pills */}
          {champion.traits && champion.traits.length > 0 && (
            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
              {champion.traits.slice(0, 4).map((trait) => (
                <span
                  key={trait}
                  className="text-[9px] text-[var(--text-secondary)] bg-[var(--bg-slot)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]"
                >
                  {trait}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* BiS items preview */}
        {bisItems.length > 0 && (
          <div className="flex items-center gap-1 shrink-0">
            {bisItems.slice(0, 3).map((item, i) => (
              <ItemIcon key={i} item={item} size={18} showTooltip />
            ))}
          </div>
        )}

        {/* Chevron */}
        <ChevronDown
          size={14}
          className={`shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {/* ── Expanded Detail Panel ── */}
      {isOpen && (
        <div className="border-t border-[var(--border-subtle)] p-3 bg-[var(--bg-slot)] space-y-3">
          {/* Stats grid */}
          {stats && Object.keys(stats).length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1.5 block">
                Chỉ Số Cơ Bản (1 Sao)
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {stats.hp !== undefined && (
                  <StatCell label="Máu" value={stats.hp} />
                )}
                {stats.attackDamage !== undefined && (
                  <StatCell label="SMCK" value={stats.attackDamage} />
                )}
                {stats.attackSpeed !== undefined && (
                  <StatCell label="Tốc Đánh" value={stats.attackSpeed} isDecimal />
                )}
                {stats.armor !== undefined && (
                  <StatCell label="Giáp" value={stats.armor} />
                )}
                {stats.magicResist !== undefined && (
                  <StatCell label="Kháng Phép" value={stats.magicResist} />
                )}
                {stats.range !== undefined && (
                  <StatCell label="Tầm Đánh" value={stats.range} />
                )}
                {stats.initialMana !== undefined && stats.maxMana !== undefined && (
                  <StatCell label="Năng Lượng" value={`${stats.initialMana}/${stats.maxMana}`} isString />
                )}
              </div>
            </div>
          )}

          {/* Unlockable condition */}
          {mechanic && mechanic.type === 'unlockable' && (
            <div className="border border-amber-500/25 bg-[var(--tier-a-bg)] rounded p-2">
              <span className="text-[9px] font-bold uppercase tracking-widest mb-1 block" style={{ color: 'var(--tier-a)' }}>
                Điều Kiện Mở Khóa
              </span>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {mechanic.tooltip}
              </p>
            </div>
          )}

          {/* Traits */}
          {champion.traits && champion.traits.length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1.5 block">
                Danh Hiệu
              </span>
              <div className="flex flex-wrap gap-1.5">
                {champion.traits.map((trait) => (
                  <span
                    key={trait}
                    className="text-[11px] font-semibold text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1 rounded"
                  >
                    {trait}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* BiS Items from meta_comps */}
          {bisItems.length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1.5 block">
                Trang Bị Tốt Nhất (Từ Meta)
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {bisItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <ItemIcon item={item} size={24} showTooltip />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCell({
  label,
  value,
  isDecimal = false,
  isString = false,
}: {
  label: string;
  value: number | string;
  isDecimal?: boolean;
  isString?: boolean;
}) {
  const displayValue = isDecimal && typeof value === 'number'
    ? value.toFixed(2)
    : isString
    ? value
    : typeof value === 'number'
    ? value.toLocaleString()
    : value;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-1.5 text-center">
      <div className="text-[11px] font-bold font-mono tabular-nums text-[var(--text-primary)]">
        {displayValue}
      </div>
      <div className="text-[8px] text-[var(--text-muted)] uppercase tracking-wider mt-0.5">
        {label}
      </div>
    </div>
  );
}

// ── Main Encyclopedia Component ───────────────────────────────────────────────

interface ChampionEncyclopediaProps {
  champions: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  activeSetId: string;
}

export function ChampionEncyclopedia({
  champions,
  traits,
  metaComps,
}: ChampionEncyclopediaProps) {
  const [search, setSearch] = useState('');
  const [costFilter, setCostFilter] = useState<number>(0);
  const [traitFilter, setTraitFilter] = useState<string>('');
  const [unlockableOnly, setUnlockableOnly] = useState(false);
  const [openChampion, setOpenChampion] = useState<string | null>(null);

  // Build champion → BiS items map from meta_comps
  const championBisMap = useMemo((): Map<string, string[]> => {
    const map = new Map<string, string[]>();
    for (const comp of metaComps) {
      for (const unit of comp.core_units) {
        if (!unit.is_carry || !unit.bis_items?.length) continue;
        const existing = map.get(unit.name) ?? [];
        for (const item of unit.bis_items) {
          if (!existing.includes(item)) existing.push(item);
        }
        map.set(unit.name, existing.slice(0, 6));
        // Also index by champion_id
        const existing2 = map.get(unit.champion_id) ?? [];
        for (const item of unit.bis_items) {
          if (!existing2.includes(item)) existing2.push(item);
        }
        map.set(unit.champion_id, existing2.slice(0, 6));
      }
    }
    return map;
  }, [metaComps]);

  // Unique trait names for filter dropdown
  const allTraitNames = useMemo((): string[] => {
    const traitSet = new Set<string>();
    for (const champ of champions) {
      for (const t of champ.traits ?? []) {
        traitSet.add(t);
      }
    }
    return [...traitSet].sort();
  }, [champions]);

  // Filtered champions
  const filtered = useMemo((): StaticEntity[] => {
    const q = search.toLowerCase().trim();
    return champions.filter((champ) => {
      if (costFilter > 0 && champ.cost !== costFilter) return false;
      if (traitFilter && !champ.traits?.includes(traitFilter)) return false;
      if (unlockableOnly && !isUnlockableChampion(champ.mechanics)) return false;
      if (q) {
        const nameMatch = champ.name.toLowerCase().includes(q);
        const idMatch = champ.id.toLowerCase().includes(q);
        const traitMatch = champ.traits?.some((t) => t.toLowerCase().includes(q));
        return nameMatch || idMatch || traitMatch;
      }
      return true;
    });
  }, [champions, costFilter, traitFilter, unlockableOnly, search]);

  const toggleChampion = useCallback((id: string) => {
    setOpenChampion((prev) => (prev === id ? null : id));
  }, []);

  const getBisItems = useCallback(
    (champ: StaticEntity): string[] => {
      return (
        championBisMap.get(champ.name) ??
        championBisMap.get(champ.id) ??
        []
      );
    },
    [championBisMap]
  );

  return (
    <div className="space-y-4">
      {/* ── Filter Bar ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-3">
        {/* Search */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Tìm tướng, danh hiệu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-7 pr-8 py-1.5 text-[12px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-0 transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Trait select */}
          <div className="relative">
            <select
              value={traitFilter}
              onChange={(e) => setTraitFilter(e.target.value)}
              className="appearance-none bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-2.5 pr-7 py-1.5 text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <option value="">Tất Cả Danh Hiệu</option>
              {allTraitNames.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          </div>

          {/* Unlockable toggle */}
          <button
            onClick={() => setUnlockableOnly((v) => !v)}
            className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-md border transition-colors ${
              unlockableOnly
                ? 'bg-[var(--tier-a-bg)] border-[var(--border-strong)]'
                : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
            style={unlockableOnly ? { color: 'var(--tier-a)' } : undefined}
          >
            Mở Khóa
          </button>

          {/* Result count */}
          <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums ml-auto">
            {filtered.length}/{champions.length} tướng
          </span>
        </div>

        {/* Cost filter pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {COST_FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setCostFilter(value)}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded border transition-colors ${
                costFilter === value
                  ? value === 0
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : getCostPillClass(value as ChampionCost)
                  : 'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Champion List ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Search size={28} className="text-[var(--text-muted)] opacity-50 mb-3" />
          <p className="text-sm text-[var(--text-secondary)]">Không tìm thấy tướng nào</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Thử thay đổi bộ lọc</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {filtered.map((champ) => (
            <ChampionCard
              key={champ.id}
              champion={champ}
              bisItems={getBisItems(champ)}
              isOpen={openChampion === champ.id}
              onToggle={() => toggleChampion(champ.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getCostPillClass(cost: ChampionCost): string {
  switch (cost) {
    case 1:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/40';
    case 2:
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30';
    case 3:
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
    case 4:
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30';
    case 5:
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
    case 7:
      return 'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/35';
    default:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/40';
  }
}
