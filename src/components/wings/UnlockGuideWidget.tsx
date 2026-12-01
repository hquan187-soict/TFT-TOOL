'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { getCostBorderColor } from '@/lib/utils';
import { usePreferences } from '@/context/PreferencesContext';
import { Lock, MagnifyingGlass } from '@phosphor-icons/react';
import { EntityTrigger } from '@/components/ui/EntityTrigger';

export const UnlockGuideWidget: React.FC = () => {
  const { language } = usePreferences();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'flexible' | 'capstone' | 'chase'>('all');

  const lockedChampions = useMemo(
    () => SET19_CHAMPIONS.filter((c) => c.isLocked),
    []
  );

  const filteredChampions = useMemo(() => {
    return lockedChampions.filter((champ) => {
      if (selectedCategory !== 'all' && champ.unlockCategory !== selectedCategory) {
        return false;
      }
      if (search.trim()) {
        const query = search.toLowerCase().trim();
        const matchName =
          champ.name.toLowerCase().includes(query) ||
          champ.nameEn.toLowerCase().includes(query);
        const matchCond =
          (champ.unlockCondition_vi && champ.unlockCondition_vi.toLowerCase().includes(query)) ||
          (champ.unlockCondition_en && champ.unlockCondition_en.toLowerCase().includes(query));
        if (!matchName && !matchCond) return false;
      }
      return true;
    });
  }, [lockedChampions, selectedCategory, search]);

  const categoryLabels = {
    all: language === 'vi' ? 'Tất cả' : 'All',
    flexible: 'Flex',
    capstone: language === 'vi' ? 'Mốc' : 'Cap',
    chase: language === 'vi' ? '7 Vàng' : '7g',
  };

  return (
    <section
      aria-label={language === 'vi' ? 'Sổ Tay Mở Khóa Mùa 19' : 'Set 19 Unlock Guide'}
      className="flex flex-col gap-2"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" weight="fill" />
          <div role="presentation" className="text-[11px] font-bold text-[var(--text-primary)] tracking-tight truncate">
            {language === 'vi' ? 'Sổ Tay Mở Khóa' : 'Unlock Guide'}
          </div>
        </div>
        <span className="text-[10.5px] font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
          {filteredChampions.length}/{lockedChampions.length}
        </span>
      </div>

      {/* Search Input */}
      <div className="relative">
        <MagnifyingGlass className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={language === 'vi' ? 'Tìm tướng hoặc điều kiện...' : 'Search unit or condition...'}
          aria-label={language === 'vi' ? 'Tìm tướng hoặc điều kiện mở khóa' : 'Search unlock unit or condition'}
          className="w-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-amber-500/50 rounded-md pl-7 pr-2 py-1.5 text-xs font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none transition-colors"
        />
      </div>

      {/* Category Pills */}
      <div className="grid grid-cols-4 gap-1">
        {(['all', 'flexible', 'capstone', 'chase'] as const).map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`py-1 px-1 rounded text-[10px] font-bold leading-tight whitespace-nowrap border transition-colors ${
                isActive
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/50'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              {categoryLabels[cat]}
            </button>
          );
        })}
      </div>

      {/* Scrollable Champions List (1-Layer Anti-Carditis hairline list) */}
      <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--divider-hairline)] pr-0.5 scrollbar-thin">
        {filteredChampions.map((champ) => {
          const borderColor = getCostBorderColor(champ.cost);
          const isCost7 = champ.cost === 7;
          const displayName = language === 'vi' ? champ.name : champ.nameEn;
          const conditionText =
            language === 'vi'
              ? champ.unlockCondition_vi || champ.unlockCondition_en
              : champ.unlockCondition_en || champ.unlockCondition_vi;

          return (
            <EntityTrigger
              key={champ.id}
              type="unit"
              id={champ.id}
              ariaLabel={`${displayName} (${champ.cost}g)`}
              className="block w-full"
            >
              <div
                className={`py-2 px-1.5 rounded-md transition-colors hover:bg-[var(--bg-slot)] ${
                  isCost7 ? 'bg-teal-500/[0.06]' : ''
                }`}
              >
                <div className="flex items-start gap-2">
                  {/* Avatar with Cost Border */}
                  <div
                    className={`relative w-8 h-8 rounded-md overflow-hidden bg-[var(--bg-page)] shrink-0 champion-cost-border ${
                      isCost7 ? 'border-[var(--cost-7)]' : ''
                    }`}
                    style={{
                      border: `2px solid ${isCost7 ? 'var(--cost-7)' : borderColor}`,
                    }}
                  >
                    <Image
                      src={getSet19UnitArt(champ.id) ?? champ.icon}
                      alt={displayName}
                      width={32}
                      height={32}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                    <div
                      className="absolute top-0 right-0 w-3 h-3 rounded-bl bg-amber-500/95 flex items-center justify-center text-neutral-950"
                      aria-hidden="true"
                    >
                      <Lock className="w-2 h-2" weight="fill" />
                    </div>
                  </div>

                  {/* Champion Info & Condition */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-[11px] font-bold text-[var(--text-primary)] truncate">
                        {displayName}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {champ.slotsRequired === 2 && (
                          <span className="text-[11px] font-black uppercase px-1 py-[1px] rounded bg-teal-500/20 text-teal-600 dark:text-teal-300 border border-teal-500/30 leading-none">
                            2 Ô
                          </span>
                        )}
                        <span
                          className="text-[10px] font-extrabold tabular-nums px-1 py-[1px] rounded leading-none"
                          style={{
                            color: borderColor,
                            backgroundColor: `${borderColor}15`,
                          }}
                        >
                          {champ.cost}g
                        </span>
                      </div>
                    </div>

                    <p className="text-[10.5px] text-[var(--text-secondary)] leading-snug line-clamp-3">
                      {conditionText}
                    </p>
                  </div>
                </div>
              </div>
            </EntityTrigger>
          );
        })}
      </div>
    </section>
  );
};
