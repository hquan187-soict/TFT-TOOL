import React from 'react';

export default function DatabaseLoading() {
  return (
    <div className="space-y-4 animate-pulse select-none">
      {/* Header Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-64 bg-[var(--bg-slot)] rounded" />
          <div className="h-3.5 w-80 max-w-full bg-[var(--bg-slot)] rounded" />
        </div>
        <div className="h-7 w-40 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
      </div>

      {/* 4-Tab Bar Skeleton */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-8 w-36 rounded-md border ${
              i === 1
                ? 'bg-[var(--accent-subtle)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-slot)] border-[var(--border-subtle)]'
            }`}
          />
        ))}
      </div>

      {/* Shop Odds & Pool Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
          <div className="h-5 w-64 bg-[var(--bg-slot)] rounded" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
              <div
                key={row}
                className="h-8 w-full bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]"
              />
            ))}
          </div>
        </div>

        <div className="xl:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-2.5">
          <div className="h-5 w-52 bg-[var(--bg-slot)] rounded" />
          {[1, 2, 3, 4, 5].map((tier) => (
            <div
              key={tier}
              className="h-16 w-full bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
