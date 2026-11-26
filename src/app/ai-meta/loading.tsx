export default function AiMetaLoading() {
  return (
    <div className="space-y-3 animate-pulse select-none">
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-2">
        <div className="h-5 w-48 rounded bg-[var(--bg-slot)]" />
        <div className="h-5 w-24 rounded bg-[var(--bg-slot)]" />
      </div>
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2.5">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="h-14 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
          />
        ))}
      </div>
    </div>
  );
}
