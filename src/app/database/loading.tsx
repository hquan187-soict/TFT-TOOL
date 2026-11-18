import React from 'react';

export default function DatabaseLoading() {
  return (
    <div className="space-y-5 animate-pulse select-none">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-2">
          <div className="h-7 w-72 bg-white/[0.08] rounded-md" />
          <div className="h-4 w-96 max-w-full bg-white/[0.05] rounded" />
        </div>
        <div className="h-7 w-44 bg-white/[0.06] rounded border border-white/[0.08]" />
      </div>

      {/* 4-Tab Bar Skeleton */}
      <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-9 w-36 rounded-md border ${
              i === 1
                ? 'bg-white/[0.09] border-white/[0.15]'
                : 'bg-white/[0.04] border-white/[0.06]'
            }`}
          />
        ))}
      </div>

      {/* Shop Odds & Pool Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-3">
          <div className="h-5 w-64 bg-white/[0.08] rounded" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
              <div
                key={row}
                className="h-8 w-full bg-white/[0.04] rounded border border-white/[0.05]"
              />
            ))}
          </div>
        </div>

        <div className="xl:col-span-4 bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-2.5">
          <div className="h-5 w-52 bg-white/[0.08] rounded" />
          {[1, 2, 3, 4, 5].map((tier) => (
            <div
              key={tier}
              className="h-16 w-full bg-white/[0.04] rounded border border-white/[0.06]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
