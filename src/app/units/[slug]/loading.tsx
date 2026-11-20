export default function UnitDetailLoading() {
  return (
    <div className="space-y-4 animate-pulse select-none">
      {/* Top Navigation Skeleton */}
      <div className="flex items-center justify-between gap-2">
        <div className="h-8 w-48 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
        <div className="h-8 w-40 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
      </div>

      {/* Hero Header Card Skeleton */}
      <div className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-[72px] h-[72px] rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0" />
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[var(--bg-slot)]" />
                <div className="h-6 w-40 rounded bg-[var(--bg-slot)]" />
                <div className="h-5 w-16 rounded bg-[var(--bg-slot)]" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-6 w-20 rounded-[8px] bg-[var(--bg-slot)]" />
                <div className="h-6 w-24 rounded-[8px] bg-[var(--bg-slot)]" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className="h-14 w-24 rounded-xl bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
              />
            ))}
          </div>
        </div>
      </div>

      {/* 2-Column Main Telemetry Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="surface-card rounded-2xl p-4 space-y-3">
            <div className="h-4 w-44 rounded bg-[var(--bg-slot)]" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-14 rounded-xl bg-[var(--bg-slot)]" />
              <div className="h-14 rounded-xl bg-[var(--bg-slot)]" />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[var(--bg-slot)]" />
              ))}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-[var(--bg-slot)]" />
              <div className="h-5 w-36 rounded bg-[var(--bg-slot)]" />
            </div>
            <div className="h-16 rounded-xl bg-[var(--bg-slot)]" />
            <div className="h-20 rounded-xl bg-[var(--bg-slot)]" />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="surface-card rounded-2xl p-4 space-y-2.5">
            <div className="h-4 w-36 rounded bg-[var(--bg-slot)]" />
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[var(--bg-slot)]" />
              ))}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4 space-y-3">
            <div className="h-4 w-52 rounded bg-[var(--bg-slot)]" />
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-8 w-24 rounded-[8px] bg-[var(--bg-slot)]"
                />
              ))}
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-[var(--bg-slot)]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
