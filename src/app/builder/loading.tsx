import React from 'react';

export default function BuilderLoading() {
  return (
    <div className="w-full flex flex-col gap-4 select-none" aria-busy="true">
      {/* Top Tactical Command Bar Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="h-6 w-36 bg-surface-container rounded-sm" />
          <span className="hidden sm:block h-5 w-px bg-hairline" />
          <div className="h-9 w-56 bg-surface-lowest border border-hairline-strong rounded-sm" />
          <div className="h-9 w-36 bg-surface-container border border-hairline-strong rounded-sm" />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="h-9 w-28 bg-surface-low border border-hairline-strong rounded-sm" />
          <div className="chamfer-sm h-9 w-32 bg-primary-container" />
          <div className="h-9 w-28 bg-surface-low border border-hairline-strong rounded-sm" />
          <div className="h-9 w-24 bg-surface-low border border-hairline rounded-sm" />
        </div>
      </div>

      {/* Main Formation Workspace Skeleton (Left Synergy Rail + Center 28-Hex Board) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-4 border-b border-hairline">
        <aside className="lg:col-span-3 flex flex-col gap-2.5 lg:pr-4 lg:border-r lg:border-hairline">
          <div className="h-4 w-36 bg-surface-container rounded-sm" />
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-10 bg-surface-container border border-hairline rounded-sm px-2.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <div className="hex-cell w-5 h-6 bg-surface-high" />
                <div className="h-3.5 w-20 bg-surface-high rounded-sm" />
              </div>
              <div className="h-3 w-12 bg-surface-low rounded-sm" />
            </div>
          ))}
        </aside>

        <div className="lg:col-span-9 flex flex-col gap-2.5">
          <div className="h-10 bg-surface-low border border-hairline rounded-sm px-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="h-6 w-20 bg-surface-container rounded-sm" />
              <div className="h-6 w-20 bg-surface-container rounded-sm" />
              <div className="h-6 w-20 bg-surface-container rounded-sm" />
            </div>
            <div className="h-6 w-24 bg-surface-container rounded-sm" />
          </div>

          <div className="reticle-frame bg-surface-low border border-hairline px-3 py-4 flex flex-col items-center justify-center gap-1.5 min-h-[290px]">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex items-center gap-1.5"
                style={{
                  paddingLeft: row % 2 === 1 ? '28px' : '0px',
                  paddingRight: row % 2 === 1 ? '0px' : '28px',
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((col) => (
                  <div
                    key={col}
                    className="hex-cell w-[52px] h-[60px] bg-surface-container"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Docked Bottom Armory Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-hairline">
            <div className="h-5 w-40 bg-surface-container rounded-sm" />
            <div className="flex items-center gap-1.5">
              <div className="h-7 w-36 bg-surface-lowest border border-hairline rounded-sm" />
              <div className="h-7 w-28 bg-surface-lowest border border-hairline rounded-sm" />
            </div>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
            {Array.from({ length: 16 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 bg-surface-container border border-hairline rounded-sm"
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-2.5 lg:pl-5 lg:border-l lg:border-hairline">
          <div className="flex items-center justify-between pb-2 border-b border-hairline">
            <div className="h-5 w-32 bg-surface-container rounded-sm" />
            <div className="h-7 w-36 bg-surface-lowest border border-hairline rounded-sm" />
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="h-12 bg-surface-container border border-hairline rounded-sm"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
