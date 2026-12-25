export default function TierListLoading() {
  return (
    <div className="station-loading space-y-3" aria-busy="true">
      <div className="h-14 w-2/3 rounded-md bg-surface-container" />
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-11 w-28 rounded-md bg-surface" />)}
      </div>
      <div className="h-11 w-3/4 rounded-md bg-surface" />
      <div className="station-paper divide-y divide-hairline">
        {['S', 'A', 'B', 'C', 'D'].map(tier => (
          <div key={tier} className="flex gap-5 p-4">
            <div className="h-10 w-10 shrink-0 rounded-full bg-surface-container" />
            <div className="tier-stops min-w-0 flex-1">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className="flex h-20 justify-center">
                  <span className="relative h-12 w-12 rounded-sm bg-surface-container" />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
