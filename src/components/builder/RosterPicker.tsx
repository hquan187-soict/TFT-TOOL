'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { StaticEntity, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { Search, Filter, Sparkles } from 'lucide-react';

interface RosterPickerProps {
  champions: StaticEntity[];
  onSelectChampion: (champion: StaticEntity) => void;
}

const COSTS: (ChampionCost | 0)[] = [0, 1, 2, 3, 4, 5, 7];

export const RosterPicker: React.FC<RosterPickerProps> = ({
  champions,
  onSelectChampion,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCost, setSelectedCost] = useState<number>(0); // 0 = All
  const [selectedTrait, setSelectedTrait] = useState<string>('all');

  // Filter playable champions (1g–7g)
  const playableChampions = useMemo(() => {
    return champions.filter(
      (c) => c.cost >= 1 && c.cost <= 7 && c.traits && c.traits.length > 0
    );
  }, [champions]);

  // Extract all unique traits for dropdown filter
  const allTraits = useMemo(() => {
    const set = new Set<string>();
    for (const c of playableChampions) {
      for (const t of c.traits) {
        if (t.trim()) set.add(t.trim());
      }
    }
    return Array.from(set).sort();
  }, [playableChampions]);

  // Filtered roster
  const filteredChampions = useMemo(() => {
    return playableChampions.filter((c) => {
      // Cost filter
      if (selectedCost > 0 && c.cost !== selectedCost) return false;

      // Trait filter
      if (selectedTrait !== 'all' && !c.traits.includes(selectedTrait)) return false;

      // Search filter
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchesName = c.name.toLowerCase().includes(q);
        const matchesId = c.id.toLowerCase().includes(q);
        const matchesTrait = c.traits.some((t) => t.toLowerCase().includes(q));
        if (!matchesName && !matchesId && !matchesTrait) return false;
      }

      return true;
    });
  }, [playableChampions, selectedCost, selectedTrait, search]);

  const handleDragStart = (e: React.DragEvent, champ: StaticEntity) => {
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ type: 'roster-champion', championId: champ.id })
    );
  };

  return (
    <div className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4 space-y-3">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        {/* Cost Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCost(0)}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors shrink-0 ${
              selectedCost === 0
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Tất Cả
          </button>
          {COSTS.filter((c): c is ChampionCost => c > 0).map((cost) => (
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
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getCostBorderColor(cost as ChampionCost) }}
              />
              <span>{cost} Vàng</span>
            </button>
          ))}
        </div>

        {/* Trait & Search Filters */}
        <div className="flex items-center gap-2">
          {/* Trait Dropdown */}
          <select
            value={selectedTrait}
            onChange={(e) => setSelectedTrait(e.target.value)}
            className="h-8 px-2 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer"
          >
            <option value="all">Tất cả tộc/hệ</option>
            {allTraits.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* Search Input */}
          <div className="relative w-36 sm:w-44">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tướng..."
              className="w-full h-8 pl-8 pr-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>
      </div>

      {/* Champion Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-11 gap-1.5 max-h-[220px] overflow-y-auto p-1">
        {filteredChampions.map((champ) => {
          const cost = champ.cost as ChampionCost;
          const borderColor = getCostBorderColor(cost);

          return (
            <div
              key={champ.id}
              draggable
              onDragStart={(e) => handleDragStart(e, champ)}
              onClick={() => onSelectChampion(champ)}
              className="group relative flex flex-col items-center cursor-pointer p-1 rounded bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all"
              title={`${champ.name} (${champ.cost} vàng) - [${champ.traits.join(', ')}] — Nhấp hoặc kéo để đặt`}
            >
              {/* Champion Avatar */}
              <div
                className="w-9 h-9 rounded overflow-hidden bg-[var(--bg-surface)] group-hover:scale-105 transition-transform"
                style={{ border: `2px solid ${borderColor}` }}
              >
                <Image
                  src={champ.icon_url}
                  alt={champ.name}
                  width={36}
                  height={36}
                  className="w-full h-full object-cover scale-110"
                  unoptimized
                />
              </div>

              {/* Champion Name */}
              <span className="text-[10px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-full text-center mt-0.5">
                {champ.name}
              </span>
            </div>
          );
        })}
      </div>

      {filteredChampions.length === 0 && (
        <div className="text-center py-6 text-[var(--text-muted)] text-xs">
          Không tìm thấy tướng nào phù hợp với bộ lọc.
        </div>
      )}
    </div>
  );
};
