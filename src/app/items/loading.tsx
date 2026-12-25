export default function ItemsLoading() {
  return (
    <div aria-busy="true" className="item-workshop space-y-4 station-loading">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="h-12 w-56 rounded-md bg-surface-container" />
        <div className="h-11 w-64 rounded-md bg-surface-container" />
      </div>
      <div className="station-paper space-y-3 p-3">
        <div className="h-8 w-40 rounded-sm bg-surface-container" />
        <div className="bench-slots grid grid-cols-4 gap-2 rounded-md bg-[var(--route-tint)] p-2.5">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-14 rounded-sm bg-surface" />)}
        </div>
        <div className="h-12 w-52 rounded-sm bg-surface-container" />
        <div className="bench-parts grid grid-cols-5 gap-1.5">
          {Array.from({ length: 10 }, (_, i) => <div key={i} className="h-20 rounded-sm bg-surface-container" />)}
        </div>
      </div>
      <div className="workshop-results">
        <section className="station-paper h-48" />
        <div className="station-paper h-48" />
      </div>
    </div>
  );
}
