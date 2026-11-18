import React from 'react';

export default function BuilderLoading() {
  return (
    <div className="space-y-4 animate-pulse select-none">
      {/* Page Title Header Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1.5">
          <div className="h-5 w-44 bg-[var(--bg-slot)] rounded" />
          <div className="h-3.5 w-72 bg-[var(--bg-slot)] rounded" />
        </div>
        <div className="h-6 w-36 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
      </div>

      {/* Top Workspace Controls */}
      <div className="flex items-center justify-between gap-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3">
        <div className="h-8 w-48 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
          <div className="h-8 w-28 bg-[var(--accent-subtle)] rounded border border-[var(--border-strong)]" />
        </div>
      </div>

      {/* Board & Sidebar Skeleton Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-6 min-h-[380px] flex items-center justify-center">
          <div className="space-y-3 w-full max-w-2xl">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex justify-center gap-3">
                {[1, 2, 3, 4, 5, 6, 7].map((col) => (
                  <div
                    key={col}
                    className="w-12 h-14 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
          <div className="h-4 w-28 bg-[var(--bg-slot)] rounded" />
          {[1, 2, 3, 4, 5, 6].map((t) => (
            <div
              key={t}
              className="h-10 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
