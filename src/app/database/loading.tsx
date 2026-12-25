export default function DatabaseLoading() {
  return (
    <div aria-busy="true" className="station-loading space-y-3">
      <div className="h-14 w-2/3 rounded-md bg-surface-container" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-11 w-28 shrink-0 rounded-md bg-surface" />)}
      </div>
      <div className="h-28 rounded-md bg-surface-container" />
      <div className="catalog-roster station-paper grid overflow-hidden">
        {Array.from({ length: 20 }, (_, i) => (
          <div key={i} className="flex h-20 items-center gap-3 bg-surface p-3">
            <div className="size-12 rounded-sm bg-surface-container" />
            <div className="h-8 w-1/2 rounded-sm bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
  );
}
