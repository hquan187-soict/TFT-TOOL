import React from 'react';

export default function ItemsLoading() {
  return (
    <div className="space-y-4 animate-pulse select-none">
      {/* Header Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-5 w-48 bg-[var(--bg-slot)] rounded" />
          <div className="h-3.5 w-72 bg-[var(--bg-slot)] rounded" />
        </div>
        <div className="h-8 w-44 bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]" />
      </div>

      {/* Bench Component Selector Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-44 bg-[var(--bg-slot)] rounded" />
          <div className="h-4 w-20 bg-[var(--bg-slot)] rounded" />
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div
              key={i}
              className="h-12 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      </div>

      {/* Craftable Items Tray Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-2">
        <div className="h-3.5 w-36 bg-[var(--bg-slot)] rounded" />
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="w-24 h-10 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0"
            />
          ))}
        </div>
      </div>

      {/* Comp Matcher Rows Skeleton */}
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-6 rounded bg-[var(--accent-subtle)] border border-[var(--border-subtle)]" />
              <div className="space-y-1.5">
                <div className="h-4 w-32 bg-[var(--bg-slot)] rounded" />
                <div className="h-3 w-20 bg-[var(--bg-slot)] rounded" />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((u) => (
                <div
                  key={u}
                  className="w-10 h-10 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                />
              ))}
            </div>

            <div className="h-7 w-24 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
