'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { MetaComp } from '@/types/tft';
import { CompCard } from './CompCard';
import { MetaFilterBar, FilterState } from './MetaFilterBar';
import { SearchX, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

interface CompListClientProps {
  comps: MetaComp[];
}

const PAGE_SIZE = 10;

/** A comp is "Spicy Off-Meta" when it has low game count but excellent avg placement */
function isSpicy(comp: MetaComp): boolean {
  return comp.games_count < 600 && comp.avg_placement < 3.65;
}

export const CompListClient: React.FC<CompListClientProps> = ({ comps }) => {
  const { t, language } = usePreferences();
  const [filters, setFilters] = useState<FilterState>({
    tier: 'all',
    region: 'all',
    mode: 'all',
    search: '',
  });

  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  // Reset pagination to page 1 whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    return comps.filter((comp) => {
      // --- Tier filter ---
      if (filters.tier !== 'all') {
        const tier = comp.tier_override || (isSpicy(comp) ? 'Spicy' : 'B');
        if (tier !== filters.tier) return false;
      }

      // --- Region filter ---
      if (filters.region !== 'all') {
        if (!comp.regions_seen?.includes(filters.region)) return false;
      }

      // --- Mode filter ---
      if (filters.mode === 'spicy' && !isSpicy(comp) && comp.tier_override !== 'Spicy') return false;
      if (filters.mode === 'pinned' && !comp.is_pinned) return false;

      // --- Champion / name search ---
      if (q) {
        const nameMatch = (comp.custom_name || comp.comp_signature)
          .toLowerCase()
          .includes(q);
        const unitMatch = comp.core_units?.some((u) =>
          u.name.toLowerCase().includes(q)
        );
        const traitMatch = comp.core_traits?.some((t) =>
          t.name.toLowerCase().includes(q)
        );
        if (!nameMatch && !unitMatch && !traitMatch) return false;
      }

      return true;
    });
  }, [comps, filters]);

  // Paginated slice for blazing fast DOM performance
  const displayedComps = useMemo(() => {
    return filtered.slice(0, visibleCount);
  }, [filtered, visibleCount]);

  const hasMore = visibleCount < filtered.length;
  const isExpandedBeyondFirstPage = visibleCount > PAGE_SIZE;

  return (
    <div className="space-y-3">
      {/* ── Sleek Integrated Filter Bar ── */}
      <MetaFilterBar
        filters={filters}
        totalCount={comps.length}
        filteredCount={filtered.length}
        onChange={setFilters}
      />

      {/* ── Comp Cards Stream ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center bg-surface border border-border-subtle rounded-lg p-6 transition-colors">
          <div className="w-10 h-10 rounded-full bg-canvas border border-border-subtle flex items-center justify-center text-text-muted mb-3">
            <SearchX className="w-5 h-5" />
          </div>
          <div className="text-sm font-bold text-[var(--text-primary)]">{t('no_results')}</div>
          <div className="text-xs mt-1 text-text-muted">
            {language === 'vi'
              ? 'Thử điều chỉnh bộ lọc hoặc xóa từ khóa tìm kiếm'
              : 'Try adjusting filters or clear your search query'}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {displayedComps.map((comp) => (
            <CompCard
              key={comp.comp_signature}
              comp={comp}
              defaultExpanded={false}
              isSpicy={isSpicy(comp)}
            />
          ))}
        </div>
      )}

      {/* ── Clean Pagination & Load More Action Row ── */}
      {filtered.length > PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 pb-6 border-t border-border-subtle">
          {/* Status Counter */}
          <div className="text-xs text-text-muted font-medium flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            {language === 'vi' ? (
              <span>
                Đang hiển thị{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {Math.min(visibleCount, filtered.length)}
                </strong>{' '}
                / <strong className="text-[var(--text-primary)] font-bold">{filtered.length}</strong> đội hình
              </span>
            ) : (
              <span>
                Showing{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {Math.min(visibleCount, filtered.length)}
                </strong>{' '}
                of <strong className="text-[var(--text-primary)] font-bold">{filtered.length}</strong> comps
              </span>
            )}
          </div>

          {/* Action Buttons: Load More / Show All / Collapse */}
          <div className="flex items-center gap-2 flex-wrap">
            {hasMore && (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filtered.length))
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-surface hover:bg-[var(--bg-elevated)] border border-border-default hover:border-border-interactive text-xs font-bold text-[var(--text-primary)] transition-colors shadow-xs"
              >
                <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>
                  {t('pagination_show_more', {
                    current: Math.min(visibleCount, filtered.length),
                    total: filtered.length,
                  })}
                </span>
              </button>
            )}

            {hasMore && (
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="px-3 py-2 rounded-md bg-canvas hover:bg-[var(--bg-elevated)] border border-border-subtle text-xs font-semibold text-text-muted hover:text-[var(--text-primary)] transition-colors"
                title={language === 'vi' ? 'Hiển thị toàn bộ đội hình' : 'Show all comps'}
              >
                {t('pagination_show_all', { total: filtered.length })}
              </button>
            )}

            {isExpandedBeyondFirstPage && (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount(PAGE_SIZE);
                  window.scrollTo({ top: 120, behavior: 'smooth' });
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-canvas hover:bg-[var(--bg-elevated)] border border-border-subtle text-xs font-semibold text-text-muted hover:text-[var(--text-primary)] transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5 text-text-muted" />
                <span>{t('pagination_collapse', { count: PAGE_SIZE })}</span>
              </button>
            )}

            {!hasMore && (
              <span className="text-[11px] text-text-muted italic px-2 py-1">
                {t('pagination_all_shown', { total: filtered.length })}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
