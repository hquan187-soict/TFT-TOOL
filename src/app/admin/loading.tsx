export default function AdminLoading() {
  return (
    <div className="space-y-4 animate-pulse select-none">
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-5 w-56 rounded bg-[var(--bg-slot)]" />
          <div className="h-3.5 w-72 max-w-full rounded bg-[var(--bg-slot)]" />
        </div>
        <div className="h-6 w-24 rounded bg-[var(--bg-slot)]" />
      </div>
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
        <div className="h-9 w-full rounded-md bg-[var(--bg-slot)]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-24 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
