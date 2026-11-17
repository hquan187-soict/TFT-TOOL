import React from 'react';

export default function PlayerLoading() {
  return (
    <div className="space-y-6 animate-pulse select-none">
      {/* Page Title & Breadcrumb Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="h-6 w-48 bg-white/[0.08] rounded" />
            <div className="h-5 w-16 bg-sky-500/10 rounded border border-sky-500/20" />
          </div>
          <div className="h-3.5 w-72 bg-white/[0.04] rounded" />
        </div>
        <div className="h-4 w-44 bg-white/[0.04] rounded" />
      </div>

      {/* Search Input Bar Skeleton */}
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="h-9 w-32 bg-white/[0.05] rounded border border-white/[0.07]" />
          <div className="h-9 flex-1 w-full bg-white/[0.05] rounded border border-white/[0.07]" />
          <div className="h-9 w-28 bg-sky-500/20 rounded border border-sky-500/30" />
        </div>
      </div>

      {/* Player Profile Telemetry Card Skeleton */}
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-white/[0.06] border border-white/[0.10]" />
            <div className="space-y-1.5">
              <div className="h-5 w-40 bg-white/[0.08] rounded" />
              <div className="h-3.5 w-24 bg-white/[0.04] rounded" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="h-12 w-20 bg-white/[0.04] rounded border border-white/[0.06]" />
            ))}
          </div>
        </div>

        {/* Placement Trend Skeleton */}
        <div className="flex items-center gap-1.5 pt-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => (
            <div
              key={p}
              className="flex-1 h-9 rounded bg-white/[0.05] border border-white/[0.07]"
            />
          ))}
        </div>
      </div>

      {/* Match History Cards Skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((m) => (
          <div
            key={m}
            className="w-full h-24 bg-[#11141D] border border-white/[0.08] rounded-lg p-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-md bg-white/[0.06] border border-white/[0.08]" />
              <div className="space-y-1.5">
                <div className="h-4 w-28 bg-white/[0.08] rounded" />
                <div className="h-3 w-36 bg-white/[0.04] rounded" />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((u) => (
                <div
                  key={u}
                  className="w-10 h-10 rounded bg-white/[0.05] border border-white/[0.07]"
                />
              ))}
            </div>

            <div className="h-10 w-24 bg-white/[0.04] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
