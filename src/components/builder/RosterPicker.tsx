'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { StaticEntity, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  isTwoSlotUnit,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import { isNonPlayableUnit } from '@/lib/adapters/entity-resolver';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { UnlockCrestIcon } from '@/components/ui/StatIcons';
import { Lock, Search } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

interface RosterPickerProps {
  champions: StaticEntity[];
  onSelectChampion: (champion: StaticEntity) => void;
}

const COSTS: ChampionCost[] = [1, 2, 3, 4, 5, 7];

function foldSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export const RosterPicker: React.FC<RosterPickerProps> = ({
  champions,
  onSelectChampion,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [search, setSearch] = useState('');
  const [selectedCost, setSelectedCost] = useState<number>(0); // 0 = All
  const [selectedTrait, setSelectedTrait] = useState<string>('all');
  const [onlyLocked, setOnlyLocked] = useState<boolean>(false);

  // Filter playable champions (1g–7g) and sort by cost then Vietnamese name
  const playableChampions = useMemo(() => {
    const valid = champions.filter(
      (c) =>
        c &&
        c.id &&
        !isNonPlayableUnit(c.id) &&
        c.cost >= 1 &&
        c.cost <= 7 &&
        Array.isArray(c.traits) &&
        c.traits.length > 0
    );
    return [...valid].sort((a, b) => {
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [champions]);

  // Count locked champions (36 in Set 19)
  const lockedCount = useMemo(() => {
    return playableChampions.filter((c) => isUnlockableChampion(c.mechanics)).length;
  }, [playableChampions]);

  // Extract all unique traits for dropdown filter
  const allTraits = useMemo(() => {
    const set = new Set<string>();
    for (const c of playableChampions) {
      for (const t of c.traits) {
        if (t.trim()) set.add(t.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [playableChampions]);
  const traitNamesEn = useMemo(() => {
    const names = new Map<string, string>();
    for (const champion of playableChampions) {
      champion.traits.forEach((trait, index) => {
        const translated = champion.mechanics?.traits_en?.[index];
        if (translated) names.set(trait, translated);
      });
    }
    return names;
  }, [playableChampions]);

  // Filtered roster
  const filteredChampions = useMemo(() => {
    const qRaw = search.trim().toLowerCase();
    const qFolded = foldSearchText(search.trim());

    return playableChampions.filter((c) => {
      if (selectedCost > 0 && c.cost !== selectedCost) return false;

      if (selectedTrait !== 'all' && !c.traits.includes(selectedTrait)) {
        return false;
      }

      if (onlyLocked && !isUnlockableChampion(c.mechanics)) {
        return false;
      }

      if (qRaw) {
        const nameEn = c.name_en || c.mechanics?.name_en || '';
        const traitsEn = c.mechanics?.traits_en || [];
        const haystacks = [
          c.name,
          nameEn,
          c.id,
          ...c.traits,
          ...traitsEn,
        ].filter(Boolean);

        const matched = haystacks.some((h) => {
          const lower = h.toLowerCase();
          return lower.includes(qRaw) || foldSearchText(lower).includes(qFolded);
        });
        if (!matched) return false;
      }

      return true;
    });
  }, [playableChampions, selectedCost, selectedTrait, onlyLocked, search]);

  const handleDragStart = (e: React.DragEvent, champ: StaticEntity) => {
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ type: 'roster-champion', championId: champ.id })
    );
  };

  return (
    <div className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4 space-y-3">
      {/* Top Filter Bar */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2">
        {/* Cost Filter Pills + Unlockable Toggle */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 xl:pb-0 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCost(0)}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors shrink-0 ${
              selectedCost === 0
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            {isEn ? 'All' : 'Tất Cả'}
          </button>

          {COSTS.map((cost) => {
            const isCost7 = cost === 7;
            const dotColor = isCost7 ? 'var(--cost-7)' : getCostBorderColor(cost);
            return (
              <button
                key={cost}
                type="button"
                onClick={() => setSelectedCost(cost)}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-colors shrink-0 flex items-center gap-1 tabular-nums ${
                  selectedCost === cost
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{cost}g</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setOnlyLocked((prev) => !prev)}
            aria-pressed={onlyLocked}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors shrink-0 flex items-center gap-1 tabular-nums ${
              onlyLocked
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/45'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
            }`}
            title={isEn ? 'Show unlockable champions' : 'Lọc các tướng Mở Khóa'}
          >
            <UnlockCrestIcon size={12} />
            <span>{isEn ? 'Unlockable' : 'Mở Khóa'}</span>
            <span className="text-[10px] font-mono opacity-80">({lockedCount})</span>
          </button>
        </div>

        {/* Trait Dropdown (<CustomSelect>), Search & Count */}
        <div className="flex items-center gap-2 flex-wrap">
          <CustomSelect
            options={[
              { value: 'all', label: isEn ? 'All traits' : 'Tất cả tộc/hệ' },
              ...allTraits.map((trait) => ({ value: trait, label: isEn ? traitNamesEn.get(trait) || trait : trait })),
            ]}
            value={selectedTrait}
            onChange={setSelectedTrait}
            ariaLabel={isEn ? 'Filter by trait' : 'Lọc theo Tộc/Hệ'}
            fixedWidthClass="w-[152px]"
            size="sm"
          />

          <div className="relative w-40 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isEn ? 'Search champions (VI / EN)...' : 'Tìm tướng (VI / EN)...'}
              className="w-full h-8 pl-8 pr-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
            {filteredChampions.length}/{playableChampions.length}
          </span>
        </div>
      </div>

      {/* Champion Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-8 2xl:grid-cols-9 gap-1.5 max-h-[240px] overflow-y-auto p-1 scrollbar-thin">
        {filteredChampions.map((champ) => (
          <RosterChampionTile
            key={champ.id}
            champion={champ}
            isEn={isEn}
            onSelect={() => onSelectChampion(champ)}
            onDragStart={(e) => handleDragStart(e, champ)}
          />
        ))}
      </div>

      {filteredChampions.length === 0 && (
        <div className="text-center py-6 text-[var(--text-muted)] text-xs">
          {isEn ? 'No champions match these filters.' : 'Không tìm thấy tướng nào phù hợp với bộ lọc.'}
        </div>
      )}
    </div>
  );
};

// ── Single Champion Tile ────────────────────────────────────────────────────

interface RosterChampionTileProps {
  champion: StaticEntity;
  isEn: boolean;
  onSelect: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

const RosterChampionTile: React.FC<RosterChampionTileProps> = ({
  champion,
  isEn,
  onSelect,
  onDragStart,
}) => {
  const [imgError, setImgError] = useState(false);

  const cost = champion.cost as ChampionCost;
  const isCost7 = cost === 7;
  const borderColor = isCost7 ? 'var(--cost-7)' : getCostBorderColor(cost);
  const locked = isUnlockableChampion(champion.mechanics);
  const mechSlots = (champion.mechanics as { slotsRequired?: number } | undefined)
    ?.slotsRequired;
  const twoSlots = isTwoSlotUnit({
    slotsRequired: mechSlots,
    champion_id: champion.id,
    name: champion.name,
  });

  return (
    <button
      type="button"
      draggable
      onDragStart={onDragStart}
      onClick={onSelect}
      className="group relative flex flex-col items-center cursor-pointer p-1 rounded bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)]"
    >
      <EntityTrigger type="unit" id={champion.id} focusable={false}>
        <div className="relative">
          <div
            className={`w-10 h-10 rounded overflow-hidden bg-[var(--bg-surface)] group-hover:scale-105 transition-transform champion-cost-border ${
              isCost7 ? 'champion-cost-7' : ''
            }`}
            style={{ border: `2px solid ${borderColor}` }}
          >
            {!imgError && champion.icon_url ? (
              <Image
                src={champion.icon_url}
                alt={isEn ? champion.name_en || champion.name : champion.name}
                width={40}
                height={40}
                className="w-full h-full object-cover scale-110"
                unoptimized
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black text-[var(--text-primary)]">
                {champion.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          {/* Corner Lock Badge for Unlockable Champions */}
          {locked && (
            <span
              className="absolute -top-1 -left-1 z-10 w-4 h-4 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-primary)] shadow-sm"
              aria-label={isEn ? 'Unlockable champion' : 'Tướng Mở Khóa'}
            >
              <Lock className="w-2.5 h-2.5" aria-hidden="true" />
            </span>
          )}

          {/* 2-Slot Badge (Baron Nashor) */}
          {twoSlots && (
            <span className="absolute -bottom-1 -right-1 z-10 px-1 py-[1px] rounded bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[8px] font-black leading-none text-[var(--cost-7)] shadow-sm tabular-nums">
              {isEn ? '2 Slots' : '2 Ô'}
            </span>
          )}
        </div>
      </EntityTrigger>

      <span className="text-[10px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-full text-center mt-1 leading-tight">
        {isEn ? champion.name_en || champion.name : champion.name}
      </span>
    </button>
  );
};
