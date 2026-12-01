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
  const { language, t } = usePreferences();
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
    return playableChampions.filter((c) => isUnlockableChampion(c.mechanics))
      .length;
  }, [playableChampions]);

  // Extract all unique traits for dropdown filter
  const allTraits = useMemo(() => {
    const set = new Set<string>();
    for (const c of playableChampions) {
      for (const tr of c.traits) {
        if (tr.trim()) set.add(tr.trim());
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
          return (
            lower.includes(qRaw) || foldSearchText(lower).includes(qFolded)
          );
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
    <div className="w-full flex flex-col gap-2.5">
      {/* Header Row: Title + Trait Select + Search */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline">
        <div className="flex items-baseline gap-2">
          <h2 className="font-headline text-base font-bold text-on-surface">
            {t('builder_roster', { count: playableChampions.length })}
          </h2>
          <span className="font-mono text-[11px] text-on-surface-subtle tabular-nums">
            {filteredChampions.length}/{playableChampions.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <CustomSelect
            options={[
              { value: 'all', label: isEn ? 'All traits' : 'Tất cả tộc/hệ' },
              ...allTraits.map((trait) => ({
                value: trait,
                label: isEn ? traitNamesEn.get(trait) || trait : trait,
              })),
            ]}
            value={selectedTrait}
            onChange={setSelectedTrait}
            ariaLabel={isEn ? 'Filter by trait' : 'Lọc theo Tộc/Hệ'}
            fixedWidthClass="w-[144px]"
            size="sm"
          />

          <div className="relative w-40 sm:w-44">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-subtle pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={isEn ? 'Search champions' : 'Tìm tướng'}
              placeholder={isEn ? 'Search units...' : 'Tìm tướng...'}
              className="w-full h-[30px] pl-7 pr-2 bg-surface-lowest border border-hairline-strong rounded-sm text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Cost Filter Strip (All, 1g–7g, Unlockable) */}
      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={() => setSelectedCost(0)}
          className={`h-7 px-2.5 rounded-sm font-mono text-[11px] font-semibold transition-colors duration-100 shrink-0 border ${
            selectedCost === 0
              ? 'bg-primary-container text-primary-text border-primary'
              : 'bg-surface-low text-on-surface-muted hover:text-on-surface border-hairline hover:border-hairline-strong'
          }`}
        >
          {isEn ? 'All' : 'Tất Cả'}
        </button>

        {COSTS.map((cost) => {
          const isCost7 = cost === 7;
          const swatchColor = isCost7
            ? 'var(--cost-7)'
            : getCostBorderColor(cost);
          const isActive = selectedCost === cost;
          return (
            <button
              key={cost}
              type="button"
              onClick={() => setSelectedCost(isActive ? 0 : cost)}
              className={`h-7 px-2 rounded-sm font-mono text-[11px] font-semibold transition-colors duration-100 shrink-0 inline-flex items-center gap-1.5 tabular-nums border ${
                isActive
                  ? 'bg-primary-container text-primary-text border-primary'
                  : isCost7
                    ? 'bg-surface-low text-cost-7 border-cost-7 hover:bg-surface-container'
                    : 'bg-surface-low text-on-surface-muted hover:text-on-surface border-hairline hover:border-hairline-strong'
              }`}
            >
              <span
                className="w-2 h-2 rounded-none shrink-0"
                style={{ backgroundColor: swatchColor }}
              />
              <span>{cost}g</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setOnlyLocked((prev) => !prev)}
          aria-pressed={onlyLocked}
          className={`h-7 px-2.5 rounded-sm text-[11px] font-semibold transition-colors duration-100 shrink-0 inline-flex items-center gap-1 tabular-nums border ${
            onlyLocked
              ? 'bg-primary-container text-primary-text border-primary'
              : 'bg-surface-low text-on-surface-muted hover:text-on-surface border-hairline hover:border-hairline-strong'
          }`}
          title={isEn ? 'Show unlockable champions' : 'Lọc các tướng Mở Khóa'}
        >
          <UnlockCrestIcon size={12} />
          <span>{isEn ? 'Unlockable' : 'Mở Khóa'}</span>
          <span className="font-mono text-[10px] text-on-surface-subtle">
            ({lockedCount})
          </span>
        </button>
      </div>

      {/* Champion Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-9 lg:grid-cols-7 xl:grid-cols-9 gap-1.5 max-h-[252px] overflow-y-auto pr-1">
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
        <div className="text-center py-6 bg-surface-low border border-hairline rounded-sm text-on-surface-subtle text-xs">
          {isEn
            ? 'No champions match these filters.'
            : 'Không tìm thấy tướng nào phù hợp với bộ lọc.'}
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
  const mechSlots = (
    champion.mechanics as { slotsRequired?: number } | undefined
  )?.slotsRequired;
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
      className="group relative flex flex-col items-center cursor-pointer p-1 rounded-sm bg-surface-container hover:bg-surface-high border border-hairline hover:border-hairline-strong transition-colors duration-100 text-left"
    >
      <EntityTrigger type="unit" id={champion.id} focusable={false}>
        <div className="relative">
          <div
            className={`w-10 h-10 rounded-sm overflow-hidden bg-surface-lowest group-hover:scale-105 transition-transform duration-100 ${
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
                draggable={false}
                className="w-full h-full object-cover scale-110"
                unoptimized
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-surface-lowest font-headline text-[10px] font-bold text-on-surface">
                {champion.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          {/* Corner Lock Stamp for Unlockable Champions */}
          {locked && (
            <span
              className="absolute -top-1 -left-1 z-10 w-3.5 h-3.5 rounded-sm bg-surface-lowest border border-hairline-strong flex items-center justify-center text-primary-text"
              aria-label={isEn ? 'Unlockable champion' : 'Tướng Mở Khóa'}
            >
              <Lock className="w-2 h-2" aria-hidden="true" />
            </span>
          )}

          {/* 2-Slot Stamp (Baron Nashor) */}
          {twoSlots && (
            <span className="absolute -bottom-1 -right-1 z-10 px-1 py-px rounded-sm bg-surface-lowest border border-cost-7 font-mono text-[8px] font-bold leading-none text-cost-7 tabular-nums">
              {isEn ? '2x' : '2 Ô'}
            </span>
          )}
        </div>
      </EntityTrigger>

      <span className="text-[10px] font-medium text-on-surface-muted group-hover:text-on-surface truncate max-w-full text-center mt-1 leading-tight">
        {isEn ? champion.name_en || champion.name : champion.name}
      </span>
    </button>
  );
};
