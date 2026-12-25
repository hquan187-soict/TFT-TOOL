import React from 'react';

export default function RewardsLoading() {
  return (
    <div aria-busy="true" className="space-y-4 station-loading select-none">
      {/* Header Strip Skeleton */}
      <div className="surface-card-flat px-4 py-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="h-5 w-52 bg-[var(--bg-slot)] rounded" />
            <div className="h-3.5 w-80 max-w-full bg-[var(--bg-slot)] rounded" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-8 w-28 bg-[var(--bg-slot)] rounded-lg border border-[var(--border-subtle)]" />
            <div className="h-8 w-28 bg-[var(--bg-slot)] rounded-lg border border-[var(--border-subtle)]" />
            <div className="h-8 w-20 bg-[var(--bg-slot)] rounded-lg border border-[var(--border-subtle)]" />
          </div>
        </div>
        <div className="hairline-divider pt-2.5 flex flex-wrap items-center gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-5 w-32 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      </div>

      {/* 2-Column Workspace Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-4 items-start">
        {/* Left: Pool Picker Skeleton */}
        <div className="surface-card hairline-divide-y">
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="h-4 w-36 bg-[var(--bg-slot)] rounded" />
            <div className="h-4 w-28 bg-[var(--bg-slot)] rounded" />
          </div>
          <div className="p-4 space-y-3">
            <div className="h-14 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[1, 2, 3, 4, 5, 6].map((slot) => (
                <div
                  key={slot}
                  className="h-14 rounded-lg bg-[var(--bg-slot)] border border-dashed border-[var(--border-subtle)]"
                />
              ))}
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="h-9 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
            <div className="flex flex-wrap items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((f) => (
                <div
                  key={f}
                  className="h-7 w-11 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                />
              ))}
            </div>
            <div className="grid grid-cols-5 gap-2 pt-1">
              {Array.from({ length: 15 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: Verdict + Suggestions Skeleton */}
        <div className="space-y-4">
          <div className="surface-card hairline-divide-y">
            <div className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-[54px] h-[54px] rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
                <div className="space-y-2">
                  <div className="h-4 w-44 bg-[var(--bg-slot)] rounded" />
                  <div className="h-3.5 w-64 bg-[var(--bg-slot)] rounded" />
                </div>
              </div>
              <div className="h-9 w-20 bg-[var(--bg-slot)] rounded-lg" />
            </div>
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4].map((p) => (
                <div key={p} className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3.5 w-36 bg-[var(--bg-slot)] rounded" />
                    <div className="h-3.5 w-10 bg-[var(--bg-slot)] rounded" />
                  </div>
                  <div className="h-1.5 w-full bg-[var(--bg-slot)] rounded-full" />
                </div>
              ))}
            </div>
          </div>

          {[1, 2].map((c) => (
            <div key={c} className="surface-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-48 bg-[var(--bg-slot)] rounded" />
                <div className="h-7 w-32 bg-[var(--accent-subtle)] rounded-full" />
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((u) => (
                  <div
                    key={u}
                    className="w-10 h-10 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
