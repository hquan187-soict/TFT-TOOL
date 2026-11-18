import React from 'react';

export default function HomeLoading() {
  return (
    <div className="space-y-4 animate-pulse select-none">
      {/* Compact Header Skeleton */}
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-5 w-52 bg-[var(--bg-slot)] rounded" />
            <div className="h-3.5 w-72 bg-[var(--bg-slot)] rounded" />
          </div>
          <div className="h-9 w-52 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]" />
        </div>
      </div>

      {/* Meta Filter Bar Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <div className="h-3.5 w-10 bg-[var(--bg-slot)] rounded mr-1" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-6 w-12 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]"
              />
            ))}
          </div>
          <div className="h-7 w-48 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
        </div>
      </div>

      {/* High-Density Comp Rows Skeleton */}
      <div className="space-y-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="w-full h-[76px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-[220px]">
              <div className="w-8 h-8 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-36 bg-[var(--bg-slot)] rounded" />
                <div className="h-3 w-24 bg-[var(--bg-slot)] rounded" />
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 flex-1 justify-center">
              {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                <div
                  key={c}
                  className="w-10 h-10 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0"
                />
              ))}
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="grid grid-cols-4 gap-3 text-center">
                {[1, 2, 3, 4].map((col) => (
                  <div key={col} className="space-y-1">
                    <div className="h-2.5 w-10 bg-[var(--bg-slot)] rounded mx-auto" />
                    <div className="h-4 w-8 bg-[var(--bg-slot)] rounded mx-auto" />
                  </div>
                ))}
              </div>
              <div className="w-5 h-5 rounded bg-[var(--bg-slot)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
