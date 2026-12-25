export default function BuilderLoading() {
  return (
    <div className="studio station-loading space-y-4" aria-busy="true">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="h-11 w-52 rounded-md bg-surface-container" />
        <div className="studio-actions">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-11 rounded-md bg-surface-container sm:w-32" />)}
        </div>
      </div>
      <div className="studio-grid">
        <div className="studio-picker station-paper space-y-3 p-3">
          <div className="h-32 rounded-md bg-surface-container" />
          <div className="studio-roster">
            {Array.from({ length: 30 }, (_, i) => <div key={i} className="studio-face rounded-sm bg-surface-container" />)}
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-11 rounded-md bg-surface-container" />
          <div className="studio-arena">
            <div className="studio-matrix py-5">
              {Array.from({ length: 4 }, (_, r) => (
                <div key={r} className="flex even:justify-end">
                  {Array.from({ length: 7 }, (_, c) => <span key={c} className="studio-hex unit-hex bg-surface-container" />)}
                </div>
              ))}
            </div>
          </div>
          <div className="station-paper h-32" />
        </div>
      </div>
    </div>
  );
}
