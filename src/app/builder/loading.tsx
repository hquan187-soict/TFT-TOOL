import React from 'react';

export default function BuilderLoading() {
  return (
    <div className="space-y-6 animate-pulse select-none">
      {/* Page Title & Breadcrumb Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="h-6 w-44 bg-white/[0.08] rounded" />
            <div className="h-5 w-24 bg-sky-500/10 rounded border border-sky-500/20" />
          </div>
          <div className="h-3.5 w-80 bg-white/[0.04] rounded" />
        </div>
        <div className="h-4 w-48 bg-white/[0.04] rounded" />
      </div>

      {/* Top Workspace Controls */}
      <div className="flex items-center justify-between gap-2 bg-[#11141D] border border-white/[0.08] rounded-lg p-3">
        <div className="h-8 w-48 bg-white/[0.05] rounded border border-white/[0.07]" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 bg-white/[0.05] rounded border border-white/[0.07]" />
          <div className="h-8 w-28 bg-sky-500/20 rounded border border-sky-500/30" />
        </div>
      </div>

      {/* Board & Sidebar Skeleton Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 28-Hex Board Skeleton */}
        <div className="lg:col-span-3 bg-[#11141D] border border-white/[0.08] rounded-lg p-6 min-h-[380px] flex items-center justify-center">
          <div className="space-y-3 w-full max-w-2xl">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex justify-center gap-3">
                {[1, 2, 3, 4, 5, 6, 7].map((col) => (
                  <div
                    key={col}
                    className="w-12 h-14 rounded bg-white/[0.04] border border-white/[0.06]"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Traits Sidebar Skeleton */}
        <div className="lg:col-span-1 bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-3">
          <div className="h-4 w-28 bg-white/[0.08] rounded" />
          {[1, 2, 3, 4, 5, 6].map((t) => (
            <div
              key={t}
              className="h-10 rounded bg-white/[0.04] border border-white/[0.06]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
