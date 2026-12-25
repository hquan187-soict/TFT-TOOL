export default function BuildsLoading() {
  return (
    <div aria-busy="true" className="station-loading space-y-3">
      <div className="h-14 w-2/3 rounded-md bg-surface-container" />
      <div className="flex gap-2">
        {[1, 2, 3, 4].map(i => <div key={i} className="h-11 w-36 rounded-md bg-surface" />)}
      </div>
      <div className="station-paper divide-y divide-hairline overflow-hidden">
        <div className="h-11 bg-[var(--board)]" />
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="flex items-center justify-between gap-3 p-2">
            <div className="size-9 rounded-sm bg-surface-container" />
            <div className="h-5 flex-1 rounded-xs bg-surface-container" />
            <div className="h-5 w-1/3 rounded-xs bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
  );
}
