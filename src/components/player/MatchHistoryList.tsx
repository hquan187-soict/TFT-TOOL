'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Filter, Info, RotateCcw, X } from 'lucide-react';
import { PlayerMatchDetail } from '@/lib/riot/types';
import { ChampionCost } from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePreferences } from '@/context/PreferencesContext';
import { resolveUnit } from '@/lib/adapters/entity-resolver';
import {
  getLocalizedUnitName,
  getPlayerText,
  parseActiveSetNumber,
} from './player-i18n';
import { MatchDetailCard } from './MatchDetailCard';

export type PlacementFilterMode = 'all' | 'top4' | 'top1';

export interface MatchHistoryListProps {
  matches: PlayerMatchDetail[];
  selectedChampion?: string | null;
  onSelectChampionChange?: (championKey: string | null) => void;
}

interface PlayedChampionOption {
  key: string;
  characterId: string;
  nameVi: string;
  nameEn?: string;
  displayName: string;
  cost: number;
  iconUrl: string;
  games: number;
}

function normalizeChampFilterToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/_ad$|_ap$|_base$|small$/i, '')
    .replace(/\d+$/, '');
}

function doesUnitMatchFilter(
  unit: PlayerMatchDetail['units'][number],
  filterValue: string
): boolean {
  const targetRaw = filterValue.trim().toLowerCase();
  const targetNorm = normalizeChampFilterToken(filterValue);
  if (!targetRaw) return true;

  const candidates = [unit.characterId, unit.nameVi, unit.nameEn].filter(
    (v): v is string => Boolean(v && v.trim())
  );

  for (const candidate of candidates) {
    const lower = candidate.trim().toLowerCase();
    if (lower === targetRaw) return true;
    if (targetNorm && normalizeChampFilterToken(lower) === targetNorm) return true;
  }
  return false;
}

export const MatchHistoryList: React.FC<MatchHistoryListProps> = ({
  matches,
  selectedChampion,
  onSelectChampionChange,
}) => {
  const { language, t } = usePreferences();
  const [placementFilter, setPlacementFilter] = useState<PlacementFilterMode>('all');
  const [internalChampionFilter, setInternalChampionFilter] = useState<string | null>(null);

  const activeChampionFilter =
    selectedChampion !== undefined ? selectedChampion : internalChampionFilter;

  const setChampionFilter = (next: string | null) => {
    if (onSelectChampionChange) {
      onSelectChampionChange(next);
    } else {
      setInternalChampionFilter(next);
    }
  };

  // Counts for placement pills
  const counts = useMemo(() => {
    let top4 = 0;
    let top1 = 0;
    for (const m of matches) {
      if (m.placement <= 4) top4 += 1;
      if (m.placement === 1) top1 += 1;
    }
    return {
      all: matches.length,
      top4,
      top1,
    };
  }, [matches]);

  // Unique played champions across recent matches
  const playedChampions = useMemo<PlayedChampionOption[]>(() => {
    const map = new Map<string, PlayedChampionOption>();

    for (const match of matches) {
      const seenInMatch = new Set<string>();
      for (const unit of match.units || []) {
        const key = normalizeChampFilterToken(
          unit.nameEn || unit.nameVi || unit.characterId
        );
        if (!key || seenInMatch.has(key)) continue;
        seenInMatch.add(key);

        const existing = map.get(key);
        if (existing) {
          existing.games += 1;
        } else {
          map.set(key, {
            key,
            characterId: unit.characterId,
            nameVi: unit.nameVi,
            nameEn: unit.nameEn,
            displayName: getLocalizedUnitName(unit, language),
            cost: unit.cost || 1,
            iconUrl: unit.iconUrl,
            games: 1,
          });
        }
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.games - a.games ||
        b.cost - a.cost ||
        a.displayName.localeCompare(b.displayName)
    );
  }, [matches, language]);

  // Resolve matching dropdown value if `selectedChampion` came from PlayerFavoritesCard
  const selectedChampionOption = useMemo(() => {
    if (!activeChampionFilter) return null;
    const normTarget = normalizeChampFilterToken(activeChampionFilter);
    const rawLower = activeChampionFilter.trim().toLowerCase();
    return (
      playedChampions.find(
        (c) =>
          c.key === normTarget ||
          c.characterId.toLowerCase() === rawLower ||
          c.nameVi.toLowerCase() === rawLower ||
          (c.nameEn && c.nameEn.toLowerCase() === rawLower)
      ) ?? null
    );
  }, [activeChampionFilter, playedChampions]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (placementFilter === 'top4' && m.placement > 4) return false;
      if (placementFilter === 'top1' && m.placement !== 1) return false;
      if (activeChampionFilter && activeChampionFilter.trim()) {
        const hasChamp = (m.units || []).some((u) =>
          doesUnitMatchFilter(u, activeChampionFilter)
        );
        if (!hasChamp) return false;
      }
      return true;
    });
  }, [matches, placementFilter, activeChampionFilter]);

  const hasActiveFilter = placementFilter !== 'all' || Boolean(activeChampionFilter);

  // Detect live-server set vs active app preview set (set-agnostic)
  const setMismatchContext = useMemo(() => {
    const activeSetNumber = parseActiveSetNumber();
    if (!activeSetNumber || matches.length === 0) return null;

    const distinctSets = Array.from(
      new Set(
        matches
          .map((m) => m.tftSetNumber)
          .filter(
            (n): n is number =>
              typeof n === 'number' && Number.isFinite(n) && n > 0
          )
      )
    ).sort((a, b) => b - a);

    const mismatchedSets = distinctSets.filter((s) => s !== activeSetNumber);
    if (mismatchedSets.length === 0) return null;

    const liveSets = mismatchedSets
      .map((s) => (language === 'en' ? `Set ${s}` : `Mùa ${s}`))
      .join(', ');

    return {
      activeSet: activeSetNumber,
      liveSets,
    };
  }, [matches, language]);

  const handleResetFilters = () => {
    setPlacementFilter('all');
    setChampionFilter(null);
  };

  if (matches.length === 0) {
    return (
      <section
        id="match-history-section"
        aria-label={getPlayerText(language, 'mh_aria_empty')}
        className="w-full p-8 text-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-muted)] text-xs"
      >
        {getPlayerText(language, 'mh_empty_matches')}
      </section>
    );
  }

  const activeChampionLabel = activeChampionFilter
    ? selectedChampionOption?.displayName ||
      resolveUnit(activeChampionFilter, { lang: language })?.name ||
      activeChampionFilter
    : '';

  return (
    <section
      id="match-history-section"
      aria-label={getPlayerText(language, 'mh_aria')}
      className="w-full space-y-3"
    >
      {/* Section Header + Filter Bar */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3.5 py-2.5 flex flex-col gap-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider tabular-nums">
              {getPlayerText(language, 'mh_title', {
                filtered: filteredMatches.length,
                total: matches.length,
              })}
            </h2>
            {activeChampionFilter && (
              <button
                type="button"
                onClick={() => setChampionFilter(null)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-85 transition-opacity"
                title={getPlayerText(language, 'mh_clear_champ_title')}
              >
                <span>
                  {getPlayerText(language, 'mh_champ_chip', {
                    name: activeChampionLabel,
                  })}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Placement Pills + Champion Dropdown */}
          <div className="flex items-center gap-2 flex-wrap">
            <div
              role="group"
              aria-label={getPlayerText(language, 'mh_placement_filter_aria')}
              className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            >
              {(
                [
                  { id: 'all', label: t('filter_all'), count: counts.all },
                  { id: 'top4', label: 'Top 4', count: counts.top4 },
                  { id: 'top1', label: 'Top 1', count: counts.top1 },
                ] as const
              ).map((pill) => {
                const active = placementFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPlacementFilter(pill.id)}
                    className={cn(
                      'px-2.5 py-1 rounded text-[11px] font-semibold transition-colors tabular-nums whitespace-nowrap',
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-strong)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    )}
                  >
                    {pill.label}{' '}
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      ({pill.count})
                    </span>
                  </button>
                );
              })}
            </div>

            {playedChampions.length > 0 && (
              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 pointer-events-none" />
                <select
                  aria-label={getPlayerText(language, 'mh_champ_filter_aria')}
                  value={selectedChampionOption?.key || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setChampionFilter(val || null);
                  }}
                  className="h-7 pl-7 pr-6 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[11px] font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
                >
                  <option value="">
                    {getPlayerText(language, 'mh_all_champions', {
                      count: playedChampions.length,
                    })}
                  </option>
                  {playedChampions.map((champ) => (
                    <option key={champ.key} value={champ.key}>
                      {getPlayerText(language, 'mh_champ_option', {
                        name: champ.displayName,
                        games: champ.games,
                      })}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Contextual Set Notice when Live Riot Matches differ from Active App Preview Set */}
        {setMismatchContext && (
          <div
            role="note"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] leading-snug"
          >
            <Info className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span>
              {getPlayerText(language, 'mh_set_mismatch_notice', {
                liveSets: setMismatchContext.liveSets,
                activeSet: setMismatchContext.activeSet,
              })}
            </span>
          </div>
        )}

        {/* Quick Champion Chips Row (Top 8 most played in sample) */}
        {playedChampions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider shrink-0 mr-0.5">
              {getPlayerText(language, 'mh_frequent')}
            </span>
            {playedChampions.slice(0, 8).map((champ) => {
              const isSelected = selectedChampionOption?.key === champ.key;
              const borderColor = getCostBorderColor(champ.cost as ChampionCost);

              return (
                <button
                  key={champ.key}
                  type="button"
                  onClick={() =>
                    setChampionFilter(isSelected ? null : champ.key)
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-md border text-[11px] transition-colors shrink-0',
                    isSelected
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <EntityTrigger
                    type="unit"
                    id={champ.characterId || champ.nameVi}
                    focusable={false}
                  >
                    <span
                      className="w-4 h-4 rounded-[3px] overflow-hidden bg-[var(--bg-page)] inline-flex items-center justify-center shrink-0"
                      style={{ border: `1.5px solid ${borderColor}` }}
                    >
                      {champ.iconUrl && !champ.iconUrl.includes('placeholder') ? (
                        <Image
                          src={champ.iconUrl}
                          alt={champ.displayName}
                          width={16}
                          height={16}
                          className="w-full h-full object-cover scale-110"
                          unoptimized
                        />
                      ) : (
                        <span className="text-[8px] font-bold">
                          {champ.displayName.slice(0, 1)}
                        </span>
                      )}
                    </span>
                  </EntityTrigger>
                  <span className="truncate max-w-[78px]">{champ.displayName}</span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                    {champ.games}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Match List or Empty-Filter Reset State */}
      {filteredMatches.length === 0 ? (
        <div className="p-8 text-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            {getPlayerText(language, 'mh_no_matching_filter')}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{getPlayerText(language, 'mh_reset_filters')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredMatches.map((match) => (
            <MatchDetailCard key={match.matchId} match={match} />
          ))}
        </div>
      )}
    </section>
  );
};
