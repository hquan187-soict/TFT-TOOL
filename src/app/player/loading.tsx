import React from 'react';

export default function PlayerLoading() {
  return (
    <div aria-busy="true" className="space-y-4 station-loading select-none">
      {/* Header Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1.5">
          <div className="h-5 w-48 bg-[var(--bg-slot)] rounded" />
          <div className="h-3.5 w-72 max-w-full bg-[var(--bg-slot)] rounded" />
        </div>
        <div className="h-6 w-36 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
      </div>

      {/* Search Input Bar Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="h-9 w-32 bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
          <div className="h-9 flex-1 w-full bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]" />
          <div className="h-9 w-28 bg-[var(--bg-elevated)] rounded border border-[var(--border-strong)]" />
        </div>
      </div>

      {/* Player Profile Telemetry Card Skeleton */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
            <div className="space-y-1.5">
              <div className="h-5 w-40 bg-[var(--bg-slot)] rounded" />
              <div className="h-3.5 w-24 bg-[var(--bg-slot)] rounded" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className="h-12 w-full bg-[var(--bg-slot)] rounded border border-[var(--border-subtle)]"
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pt-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => (
            <div
              key={p}
              className="flex-1 h-9 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      </div>

      {/* Match History Cards Skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((m) => (
          <div
            key={m}
            className="w-full h-24 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]" />
              <div className="space-y-1.5">
                <div className="h-4 w-28 bg-[var(--bg-slot)] rounded" />
                <div className="h-3 w-36 bg-[var(--bg-slot)] rounded" />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((u) => (
                <div
                  key={u}
                  className="w-10 h-10 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                />
              ))}
            </div>

            <div className="h-10 w-24 bg-[var(--bg-slot)] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
