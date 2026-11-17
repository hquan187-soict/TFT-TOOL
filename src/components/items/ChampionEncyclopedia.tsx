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
      className={`border rounded-md overflow-hidden transition-all duration-150 cursor-pointer ${
        isOpen
          ? 'border-sky-500/30 bg-[#0D1017]'
          : 'border-white/[0.06] bg-[#0D1017] hover:border-white/[0.14] hover:bg-[#111520]'
      }`}
    >
      {/* ── Collapsed Row ── */}
      <div
        className="flex items-center gap-3 p-2.5 select-none"
        onClick={onToggle}
      >
        {/* Avatar */}
        <div
          className="relative shrink-0 rounded-md overflow-hidden bg-slate-900"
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
              className="w-full h-full flex items-center justify-center text-[11px] font-bold bg-slate-800"
              style={{ color: borderColor }}
            >
              {champion.name.slice(0, 2)}
            </div>
          )}
          {/* Unlockable indicator */}
          {isUnlockable && (
            <div className="absolute inset-0 flex items-end justify-center">
              <div className="w-full text-[7px] font-bold text-center bg-amber-500/90 text-slate-950 py-0.5 uppercase tracking-tight">
                Mở Khóa
              </div>
            </div>
          )}
        </div>

        {/* Name + Traits */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-semibold text-slate-100 truncate">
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
                  className="text-[9px] text-slate-500 bg-slate-800/60 px-1.5 py-0.5 rounded border border-slate-700/50"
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
          className={`shrink-0 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {/* ── Expanded Detail Panel ── */}
      {isOpen && (
        <div className="border-t border-white/[0.06] p-3 bg-[#090B10] space-y-3">
          {/* Stats grid */}
          {stats && Object.keys(stats).length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-1.5 block">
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
            <div className="border border-amber-500/20 bg-amber-500/5 rounded p-2">
              <span className="text-[9px] font-bold uppercase tracking-widest text-amber-500 mb-1 block">
                Điều Kiện Mở Khóa
              </span>
              <p className="text-[11px] text-amber-200/80 leading-relaxed">
                {mechanic.tooltip}
              </p>
            </div>
          )}

          {/* Traits */}
          {champion.traits && champion.traits.length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-1.5 block">
                Danh Hiệu
              </span>
              <div className="flex flex-wrap gap-1.5">
                {champion.traits.map((trait) => (
                  <span
                    key={trait}
                    className="text-[11px] font-semibold text-slate-300 bg-slate-800/80 border border-slate-700/60 px-2 py-1 rounded"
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
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-1.5 block">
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
    <div className="bg-[#11141D] border border-white/[0.06] rounded p-1.5 text-center">
      <div className="text-[11px] font-bold font-mono tabular-nums text-slate-100">
        {displayValue}
      </div>
      <div className="text-[8px] text-slate-500 uppercase tracking-wider mt-0.5">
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
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-3 space-y-3">
        {/* Search */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Tìm tướng, danh hiệu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#090B10] border border-white/[0.08] rounded-md pl-7 pr-8 py-1.5 text-[12px] text-slate-200 placeholder-slate-600 focus:outline-none focus:border-sky-500/40 focus:ring-0 transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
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
              className="appearance-none bg-[#090B10] border border-white/[0.08] rounded-md pl-2.5 pr-7 py-1.5 text-[11px] text-slate-300 focus:outline-none focus:border-sky-500/40 transition-colors cursor-pointer"
            >
              <option value="">Tất Cả Danh Hiệu</option>
              {allTraitNames.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          </div>

          {/* Unlockable toggle */}
          <button
            onClick={() => setUnlockableOnly((v) => !v)}
            className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-md border transition-all ${
              unlockableOnly
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-transparent text-slate-400 border-white/[0.08] hover:border-white/[0.18]'
            }`}
          >
            Mở Khóa
          </button>

          {/* Result count */}
          <span className="text-[11px] text-slate-500 font-mono tabular-nums ml-auto">
            {filtered.length}/{champions.length} tướng
          </span>
        </div>

        {/* Cost filter pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {COST_FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setCostFilter(value)}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded border transition-all ${
                costFilter === value
                  ? value === 0
                    ? 'bg-slate-600/20 text-slate-200 border-slate-500/40'
                    : getCostPillClass(value as ChampionCost)
                  : 'bg-transparent text-slate-500 border-white/[0.06] hover:border-white/[0.18] hover:text-slate-300'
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
          <Search size={28} className="text-slate-700 mb-3" />
          <p className="text-sm text-slate-500">Không tìm thấy tướng nào</p>
          <p className="text-xs text-slate-600 mt-1">Thử thay đổi bộ lọc</p>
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
      return 'bg-slate-500/15 text-slate-300 border-slate-500/40';
    case 2:
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 3:
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    case 4:
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    case 5:
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    default:
      return 'bg-slate-500/15 text-slate-300 border-slate-500/40';
  }
}
