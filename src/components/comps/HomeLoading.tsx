import React from 'react';

export function CompListLoading() {
  return (
    <div className="comp-list" aria-hidden>
      {Array.from({ length: 10 }, (_, row) => (
        <article key={row} className="comp-entry">
          <div className="comp-row">
            <div className="flex h-16 items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-slot" />
              <div className="grid flex-1 gap-2">
                <div className="h-4 w-4/5 rounded-xs bg-slot" />
                <div className="h-3 w-2/3 rounded-xs bg-slot" />
                <div className="h-4 w-3/4 rounded-xs bg-slot" />
              </div>
            </div>
            <div className="comp-row__units">
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} className="comp-unit">
                  <div className="mt-[14px] aspect-square rounded-sm bg-slot" />
                  <div className="mt-0.5 h-3 rounded-xs bg-slot" />
                </div>
              ))}
            </div>
            <div className="comp-row__stats gap-3">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-9 rounded-sm bg-slot" />)}
            </div>
            <div className="comp-row__actions">
              {[1, 2, 3, 4].map(i => <div key={i} className="station-target bg-slot" />)}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function HomeLoading() {
  return (
    <div aria-busy className="meta-home station-loading select-none">
      <div className="meta-station">
        <div className="meta-scene bg-slot" />
        <div className="departures min-h-[94px]" aria-hidden />
      </div>
      <div className="meta-facts min-h-[1lh]"><div className="h-4 w-3/4 rounded-xs bg-slot" /></div>
      <div className="meta-toolbar">
        <div className="meta-controls">
          <div className="meta-search h-[calc(var(--target)+4px)] rounded-md bg-slot" />
          <div className="meta-options">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-[var(--target)] w-24 rounded-md bg-slot" />)}
          </div>
          <div className="meta-sort h-[var(--target)] rounded-md bg-slot min-w-[25%]" />
        </div>
      </div>
      <CompListLoading />
    </div>
  );
}
