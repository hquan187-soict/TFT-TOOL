import React from 'react';

export default function HomeLoading() {
  return (
    <div className="space-y-3 animate-pulse select-none">
      {/* Compact Single-Row Page Header Strip */}
      <div className="surface-card-flat h-11 px-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-4 w-36 bg-[var(--bg-slot)] rounded" />
          <div className="hidden sm:block h-3.5 w-24 bg-[var(--bg-slot)] rounded" />
        </div>
        <div className="h-6 w-32 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]" />
      </div>

      {/* Meta Changelog Single-Row 42px Strip */}
      <div className="surface-card-flat min-h-[42px] px-3.5 py-1.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-2 w-2 rounded-full bg-[var(--bg-slot)] shrink-0" />
          <div className="h-3.5 w-24 bg-[var(--bg-slot)] rounded" />
          <div className="hidden md:flex items-center gap-1.5">
            <div className="h-6 w-28 bg-[var(--bg-slot)] rounded-[6px]" />
            <div className="h-6 w-24 bg-[var(--bg-slot)] rounded-[6px]" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block h-7 w-20 bg-[var(--bg-slot)] rounded-[6px]" />
          <div className="h-7 w-24 bg-[var(--bg-slot)] rounded-[6px]" />
        </div>
      </div>

      {/* Compact 2-Row Filter Toolbar Skeleton */}
      <div className="surface-card-flat p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-7 w-12 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]"
              />
            ))}
          </div>
          <div className="h-7 w-56 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--divider-hairline)]">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-6 w-16 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]"
              />
            ))}
          </div>
          <div className="h-6 w-32 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]" />
        </div>
      </div>

      {/* High-Density Comp Rows Matching lg:grid-cols-[212px_minmax(0,1fr)_288px] */}
      <div className="space-y-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="surface-card px-3 py-2 grid grid-cols-1 lg:grid-cols-[212px_minmax(0,1fr)_288px] items-center gap-2.5"
          >
            {/* Col 1: TierCrest + Title + Pills */}
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5 pt-0.5">
                <div className="h-4 w-36 bg-[var(--bg-slot)] rounded" />
                <div className="flex items-center gap-1">
                  <div className="h-4 w-16 bg-[var(--bg-slot)] rounded-[5px]" />
                  <div className="h-4 w-14 bg-[var(--bg-slot)] rounded-[5px]" />
                </div>
              </div>
            </div>

            {/* Col 2: Traits + 8 Portrait Slots */}
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((t) => (
                  <div
                    key={t}
                    className="h-5 w-16 bg-[var(--bg-slot)] rounded-[5px] border border-[var(--border-subtle)]"
                  />
                ))}
              </div>
              <div className="flex items-center gap-1 overflow-hidden">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((c) => (
                  <div
                    key={c}
                    className="w-[44px] h-[44px] rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0"
                  />
                ))}
              </div>
            </div>

            {/* Col 3: Micro-Actions + 4 Tabular Stat Columns */}
            <div className="flex flex-col gap-1.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--divider-hairline)] shrink-0">
              <div className="flex items-center justify-end gap-1">
                <div className="h-7 w-14 bg-[var(--bg-slot)] rounded-[8px]" />
                <div className="h-7 w-16 bg-[var(--bg-slot)] rounded-[8px]" />
                <div className="h-7 w-16 bg-[var(--bg-slot)] rounded-[8px]" />
                <div className="h-7 w-7 bg-[var(--bg-slot)] rounded-[8px]" />
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {[1, 2, 3, 4].map((col) => (
                  <div key={col} className="space-y-1">
                    <div className="h-2.5 w-10 bg-[var(--bg-slot)] rounded mx-auto" />
                    <div className="h-3.5 w-9 bg-[var(--bg-slot)] rounded mx-auto" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
