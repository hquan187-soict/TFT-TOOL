import React from 'react';

export default function HomeLoading() {
  return (
    <div className="space-y-5 animate-pulse select-none">
      {/* Hero Telemetry Banner Skeleton */}
      <div className="relative overflow-hidden rounded-lg bg-[#11141D] border border-white/[0.08] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-6 w-52 bg-white/[0.08] rounded" />
              <div className="h-5 w-24 bg-white/[0.05] rounded border border-white/[0.06]" />
            </div>
            <div className="h-3.5 w-80 bg-white/[0.04] rounded" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-7 w-28 bg-white/[0.06] rounded border border-white/[0.08]" />
            <div className="h-7 w-32 bg-white/[0.06] rounded border border-white/[0.08]" />
          </div>
        </div>
      </div>

      {/* Meta Filter Bar Skeleton */}
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Tier Pills Skeleton */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <div className="h-3.5 w-10 bg-white/[0.06] rounded mr-1" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-6 w-12 bg-white/[0.05] rounded border border-white/[0.06]" />
            ))}
          </div>

          {/* Search Box Skeleton */}
          <div className="h-7 w-48 bg-white/[0.05] rounded border border-white/[0.07]" />
        </div>
      </div>

      {/* High-Density Comp Rows Skeleton (~76px height) */}
      <div className="space-y-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="w-full h-[76px] bg-[#11141D] border border-white/[0.08] rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
          >
            {/* Left: Tier Square + Title Skeleton */}
            <div className="flex items-center gap-3 min-w-[220px]">
              <div className="w-8 h-8 rounded-md bg-white/[0.06] border border-white/[0.08] shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-36 bg-white/[0.08] rounded" />
                <div className="h-3 w-24 bg-white/[0.04] rounded" />
              </div>
            </div>

            {/* Center: Champion Icons Skeleton */}
            <div className="hidden sm:flex items-center gap-1.5 flex-1 justify-center">
              {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                <div
                  key={c}
                  className="w-10 h-10 rounded-md bg-white/[0.05] border border-white/[0.08] shrink-0"
                />
              ))}
            </div>

            {/* Right: Tabular Columns Skeleton */}
            <div className="flex items-center gap-4 shrink-0">
              <div className="grid grid-cols-4 gap-3 text-center">
                {[1, 2, 3, 4].map((col) => (
                  <div key={col} className="space-y-1">
                    <div className="h-2.5 w-10 bg-white/[0.04] rounded mx-auto" />
                    <div className="h-4 w-8 bg-white/[0.08] rounded mx-auto" />
                  </div>
                ))}
              </div>
              <div className="w-5 h-5 rounded bg-white/[0.04]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
