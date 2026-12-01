export default function TierListLoading() {
  return (
    <div className="flex flex-col gap-5 select-none" aria-busy="true" aria-label="Đang tải bảng xếp hạng">
      {/* Compact Editorial Header Skeleton */}
      <div className="tactical-hatch border-b border-hairline pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="h-8 w-72 bg-surface-container border border-hairline rounded-sm" />
          <div className="flex items-center gap-2">
            <div className="h-5 w-16 bg-surface-container border border-hairline rounded-sm" />
            <div className="h-5 w-24 bg-surface-container border border-hairline rounded-sm" />
            <div className="h-4 w-36 bg-surface-low rounded-sm" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-28 bg-surface-low border border-hairline rounded-sm" />
          <div className="h-9 w-52 bg-surface-lowest border border-hairline-strong rounded-sm" />
        </div>
      </div>

      {/* 5 Underline Tabs + Contextual Filter Strip Skeleton */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-6 border-b border-hairline pb-2.5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-5 w-24 bg-surface-container rounded-sm"
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-hairline">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-9 w-60 bg-surface-lowest border border-hairline-strong rounded-sm" />
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-9 w-16 bg-surface-low border border-hairline rounded-sm"
              />
            ))}
          </div>
          <div className="h-4 w-24 bg-surface-low rounded-sm" />
        </div>
      </div>

      {/* 5 S-D Swimlane Skeletons */}
      <div className="flex flex-col border border-hairline bg-surface-low divide-y divide-hairline rounded-sm">
        {['S', 'A', 'B', 'C', 'D'].map((tier) => (
          <div
            key={tier}
            className="flex flex-col sm:flex-row items-stretch min-h-[104px]"
          >
            <div className="w-full sm:w-24 shrink-0 bg-surface-lowest border-b sm:border-b-0 sm:border-r border-hairline p-3 flex sm:flex-col items-center justify-between sm:justify-center gap-1.5">
              <div className="w-11 h-11 chamfer-tier bg-surface-container border border-hairline" />
              <div className="h-3 w-14 bg-surface-container rounded-sm" />
            </div>
            <div className="flex-1 p-3.5 flex flex-wrap gap-2.5 items-start">
              {[1, 2, 3, 4, 5, 6, 7].map((slot) => (
                <div
                  key={slot}
                  className="w-[88px] h-[88px] rounded-sm bg-surface-container border border-hairline"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
