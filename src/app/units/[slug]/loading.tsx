export default function UnitLoading() {
  return (
    <div className="station-loading space-y-3" aria-busy="true">
      <div className="h-10 w-48 rounded-md bg-surface" />
      <div className="station-paper flex items-center gap-3 p-3">
        <div className="size-[72px] shrink-0 rounded-sm bg-surface-container" />
        <div className="h-12 w-1/2 rounded-md bg-surface-container" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[5fr_7fr]">
        <div className="station-paper hidden h-72 lg:block" />
        <div className="space-y-3">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map(i => <div className="h-11 w-24 rounded-md bg-surface" key={i} />)}
          </div>
          <div className="station-paper h-64" />
        </div>
      </div>
    </div>
  );
}
