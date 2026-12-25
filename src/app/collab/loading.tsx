export default function CollabLoading() {
  return (
    <div aria-busy="true" className="collab station-loading space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="h-16 w-64 rounded-md bg-surface-container" />
        <div className="h-11 w-80 rounded-md bg-surface-container" />
      </div>
      <div className="h-9 rounded-sm bg-surface-container" />
      <div className="collab-grid grid grid-cols-1 items-start gap-4">
        <div className="collab-picker station-paper space-y-4 p-4">
          <div className="h-20 rounded-sm bg-surface-container" />
          <div className="collab-slots">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[72px] rounded-sm bg-surface-container" />)}
          </div>
          <div className="h-24 rounded-sm bg-surface-container" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.8rem,1fr))] gap-2">
            {Array.from({ length: 15 }, (_, i) => <div key={i} className="h-16 rounded-sm bg-surface-container" />)}
          </div>
        </div>
        <div className="station-paper space-y-3 p-4">
          <div className="h-8 w-1/2 rounded-sm bg-surface-container" />
          <div className="h-16 rounded-sm bg-surface-container" />
        </div>
      </div>
    </div>
  );
}
