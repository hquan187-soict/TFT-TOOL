import React from 'react';

export default function ItemsLoading() {
  return (
    <div className="space-y-5 animate-pulse select-none">
      {/* Tab Switcher Skeleton */}
      <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
        <div className="h-8 w-32 bg-white/[0.08] rounded-md border border-white/[0.12]" />
        <div className="h-8 w-28 bg-white/[0.04] rounded-md border border-white/[0.06]" />
      </div>

      {/* Bench Component Selector Skeleton */}
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-44 bg-white/[0.08] rounded" />
          <div className="h-4 w-20 bg-white/[0.05] rounded" />
        </div>

        {/* 9 Component Slots */}
        <div className="grid grid-cols-9 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <div
              key={i}
              className="h-12 rounded bg-white/[0.05] border border-white/[0.07] flex items-center justify-center"
            />
          ))}
        </div>
      </div>

      {/* Craftable Items Tray Skeleton */}
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-2">
        <div className="h-3.5 w-36 bg-white/[0.07] rounded" />
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="w-24 h-10 rounded bg-white/[0.05] border border-white/[0.07] shrink-0"
            />
          ))}
        </div>
      </div>

      {/* Comp Matcher Rows Skeleton */}
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 bg-[#11141D] border border-white/[0.08] rounded-lg p-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-6 rounded bg-emerald-500/10 border border-emerald-500/20" />
              <div className="space-y-1.5">
                <div className="h-4 w-32 bg-white/[0.08] rounded" />
                <div className="h-3 w-20 bg-white/[0.04] rounded" />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((u) => (
                <div
                  key={u}
                  className="w-10 h-10 rounded bg-white/[0.05] border border-white/[0.08]"
                />
              ))}
            </div>

            <div className="h-7 w-24 bg-white/[0.06] rounded border border-white/[0.08]" />
          </div>
        ))}
      </div>
    </div>
  );
}
