'use client';

import React from 'react';
import { HexPosition } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import Image from 'next/image';

interface HexBoardProps {
  positions: HexPosition[];
  className?: string;
}

const HexUnitAvatar: React.FC<{ iconUrl?: string; championId: string }> = ({
  iconUrl,
  championId,
}) => {
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [iconUrl]);

  if (!iconUrl || imgError) {
    const label = championId
      .replace(/^TFT\d+_/, '')
      .replace(/^DA_\d+_/, '')
      .replace(/^DA_/, '')
      .slice(0, 3);
    return (
      <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-300">
        {label}
      </div>
    );
  }

  return (
    <Image
      src={iconUrl}
      alt={championId}
      width={38}
      height={38}
      className="w-full h-full object-cover rounded"
      unoptimized
      onError={() => setImgError(true)}
    />
  );
};

export const HexBoard: React.FC<HexBoardProps> = ({ positions, className = '' }) => {
  // Create 4x7 grid map
  const positionMap = new Map<string, HexPosition>();
  for (const pos of positions) {
    positionMap.set(`${pos.row}-${pos.col}`, pos);
  }

  const rows = [0, 1, 2, 3] as const;
  const cols = [0, 1, 2, 3, 4, 5, 6] as const;

  return (
    <div className={`overflow-x-auto py-2 ${className}`}>
      <div className="min-w-[340px] flex flex-col items-center gap-1.5 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
        <div className="w-full flex justify-between items-center text-[11px] text-slate-500 font-medium px-1 mb-1">
          <span>Tiền Tuyến (Hàng Đầu)</span>
          <span>28 Ô Trận Địa TFT</span>
          <span>Hậu Phương (Hàng Sau)</span>
        </div>

        {rows.map((row) => {
          // In TFT, odd rows are offset to create hexagonal nesting
          const isOffset = row % 2 === 1;

          return (
            <div
              key={row}
              className={`flex items-center gap-1.5 ${isOffset ? 'pl-4' : 'pr-4'}`}
            >
              {cols.map((col) => {
                const placedUnit = positionMap.get(`${row}-${col}`);
                const borderColor = placedUnit?.cost
                  ? getCostBorderColor(placedUnit.cost)
                  : '#1E293B';

                return (
                  <div
                    key={`${row}-${col}`}
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-all ${
                      placedUnit
                        ? 'bg-slate-900 shadow-md ring-1'
                        : 'bg-slate-900/40 border border-dashed border-slate-800/70 hover:border-slate-700'
                    }`}
                    style={{
                      borderColor: borderColor,
                    }}
                    title={
                      placedUnit
                        ? `${placedUnit.champion_id} (Hàng ${row + 1}, Cột ${col + 1})`
                        : `Ô trống (${row + 1}, ${col + 1})`
                    }
                  >
                    {placedUnit ? (
                      <div className="relative w-full h-full rounded-md overflow-hidden p-0.5">
                        <HexUnitAvatar
                          iconUrl={placedUnit.icon_url}
                          championId={placedUnit.champion_id}
                        />
                        {/* Mini items row on bottom */}
                        {placedUnit.items && placedUnit.items.length > 0 && (
                          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-0.5 bg-black/70 py-0.5">
                            {placedUnit.items.slice(0, 3).map((itemUrl, iIdx) => (
                              <div
                                key={iIdx}
                                className="w-2.5 h-2.5 rounded-sm overflow-hidden border border-slate-700 bg-slate-800"
                              >
                                <Image
                                  src={itemUrl}
                                  alt="Item"
                                  width={10}
                                  height={10}
                                  className="w-full h-full object-cover"
                                  unoptimized
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-[9px] text-slate-700 select-none">·</span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};
