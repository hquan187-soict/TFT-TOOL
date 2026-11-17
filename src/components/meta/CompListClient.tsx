'use client';

import React, { useState, useMemo } from 'react';
import { MetaComp } from '@/types/tft';
import { CompCard } from './CompCard';
import { MetaFilterBar, FilterState } from './MetaFilterBar';

interface CompListClientProps {
  comps: MetaComp[];
}

/** A comp is "Spicy Off-Meta" when it has low game count but excellent avg placement */
function isSpicy(comp: MetaComp): boolean {
  return comp.games_count < 500 && comp.avg_placement < 3.6;
}

export const CompListClient: React.FC<CompListClientProps> = ({ comps }) => {
  const [filters, setFilters] = useState<FilterState>({
    tier: 'all',
    region: 'all',
    mode: 'all',
    search: '',
  });

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    return comps.filter((comp) => {
      // --- Tier filter ---
      if (filters.tier !== 'all') {
        const tier = comp.tier_override || 'B';
        if (tier !== filters.tier) return false;
      }

      // --- Region filter ---
      if (filters.region !== 'all') {
        if (!comp.regions_seen?.includes(filters.region)) return false;
      }

      // --- Mode filter ---
      if (filters.mode === 'spicy' && !isSpicy(comp)) return false;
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

  return (
    <div className="space-y-4">
      <MetaFilterBar
        filters={filters}
        totalCount={comps.length}
        filteredCount={filtered.length}
        onChange={setFilters}
      />

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-4xl mb-3">🔍</div>
          <div className="text-sm font-semibold">Không tìm thấy đội hình phù hợp</div>
          <div className="text-xs mt-1 text-slate-600">Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm</div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((comp) => (
            <CompCard
              key={comp.comp_signature}
              comp={comp}
              defaultExpanded={comp.is_pinned === true}
              isSpicy={isSpicy(comp)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
