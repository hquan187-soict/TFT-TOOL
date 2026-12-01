import React from 'react';

export default function HomeLoading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5 select-none">
      {/* Editorial Header + Slim Changelog Strip Skeleton */}
      <div className="tactical-hatch border-b border-hairline pb-4 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5">
          <div className="flex items-baseline gap-2.5">
            <div className="h-8 w-64 bg-surface-low border border-hairline rounded-sm" />
            <div className="h-5 w-24 bg-surface-container border border-hairline rounded-sm" />
          </div>
          <div className="h-4 w-56 bg-surface-low border border-hairline rounded-sm" />
        </div>

        <div className="min-h-[38px] px-3 py-1.5 bg-surface-low border border-hairline rounded-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-4 w-24 bg-surface-lowest rounded-sm" />
            <div className="hidden sm:block h-6 w-36 bg-surface-lowest border border-hairline rounded-sm" />
            <div className="hidden md:block h-6 w-36 bg-surface-lowest border border-hairline rounded-sm" />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="hidden sm:block h-7 w-20 bg-surface-lowest border border-hairline rounded-sm" />
            <div className="h-7 w-24 bg-surface-container border border-hairline-strong rounded-sm" />
          </div>
        </div>
      </div>

      {/* Horizontal Filter Bar Skeleton */}
      <div className="pb-3.5 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 w-60 bg-surface-lowest border border-hairline-strong rounded-sm" />
          <div className="h-9 w-32 bg-surface-low border border-hairline-strong rounded-sm" />
          <div className="h-9 w-28 bg-surface-low border border-hairline-strong rounded-sm" />
          <div className="h-9 w-32 bg-surface-low border border-hairline-strong rounded-sm" />
          <div className="hidden xl:block h-9 w-24 bg-surface-low border border-hairline-strong rounded-sm" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-4 w-28 bg-surface-low rounded-sm" />
          <div className="h-9 w-36 bg-surface-low border border-hairline-strong rounded-sm" />
        </div>
      </div>

      {/* Hairline-Separated Composition Feed Skeleton */}
      <div className="flex flex-col border-t border-hairline">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="border-b border-hairline py-3 px-3 grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)_auto] items-center gap-3"
          >
            {/* Col 1: Chamfered Tier Stamp + Title + Traits */}
            <div className="flex items-start gap-3 min-w-0">
              <div className="chamfer-sm w-10 h-10 bg-surface-container shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-36 bg-surface-low rounded-sm" />
                  <div className="h-4 w-14 bg-surface-container rounded-sm" />
                </div>
                <div className="flex items-center gap-1">
                  <div className="h-5 w-16 bg-surface-low border border-hairline rounded-sm" />
                  <div className="h-5 w-16 bg-surface-low border border-hairline rounded-sm" />
                  <div className="h-5 w-14 bg-surface-low border border-hairline rounded-sm" />
                </div>
              </div>
            </div>

            {/* Col 2: Square Cost-Framed Champion Lineup */}
            <div className="flex items-center gap-1.5 overflow-hidden">
              {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                <div
                  key={c}
                  className="w-[52px] flex flex-col items-center gap-1 shrink-0"
                >
                  <div className="w-[44px] h-[44px] bg-surface-low border border-hairline rounded-sm" />
                  <div className="h-2.5 w-10 bg-surface-low rounded-sm" />
                </div>
              ))}
            </div>

            {/* Col 3: 4 Telemetry Columns + Crisp Action Buttons */}
            <div className="flex items-center justify-between lg:justify-end gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-hairline shrink-0">
              <div className="grid grid-cols-4 gap-3 text-right">
                {[1, 2, 3, 4].map((col) => (
                  <div key={col} className="flex flex-col items-end gap-1">
                    <div className="h-2.5 w-10 bg-surface-low rounded-sm" />
                    <div className="h-4 w-11 bg-surface-container rounded-sm" />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <div className="w-8 h-8 bg-surface-low border border-hairline rounded-sm" />
                <div className="chamfer-sm w-24 h-8 bg-surface-container" />
                <div className="w-8 h-8 bg-surface-low border border-hairline rounded-sm" />
                <div className="w-8 h-8 bg-surface-low border border-hairline rounded-sm" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
