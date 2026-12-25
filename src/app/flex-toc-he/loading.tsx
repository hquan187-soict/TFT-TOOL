export default function FlexLoading() {
  return (
    <div className="station-loading space-y-4" aria-busy="true">
      <div className="h-12 w-48 rounded-md bg-surface-container" />
      <div className="station-paper divide-y divide-[var(--border-subtle)] px-3">
        {[5, 21, 42, 1].map(count => (
          <div key={count} className="flex flex-wrap gap-2 py-3">
            {Array.from({ length: count }, (_, i) => (
              <div key={i} className={count === 42 ? 'h-16 w-20 rounded-sm bg-surface-container'
                : count === 21 ? 'size-11 rounded-sm bg-surface-container' : 'h-11 w-24 rounded-md bg-surface-container'} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
