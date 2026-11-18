'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, Trash2 } from 'lucide-react';
import { TFT_BASE_COMPONENTS, BaseComponent } from '@/lib/items';

interface BenchSelectorProps {
  bench: string[];
  onAdd: (componentId: string) => void;
  onRemove: (index: number) => void;
  onClear: () => void;
}

function ComponentButton({
  comp,
  onClick,
  compact = false,
}: {
  comp: BaseComponent;
  onClick: () => void;
  compact?: boolean;
}) {
  const [imgErr, setImgErr] = useState(false);
  const size = compact ? 34 : 44;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-1 p-1 rounded-md border border-white/[0.06] bg-[#0D1017] hover:bg-[#161B26] hover:border-sky-500/40 transition-all duration-150 cursor-pointer select-none"
      title={`Thêm: ${comp.name}`}
    >
      <div
        className="rounded-[4px] overflow-hidden border border-amber-500/20 bg-slate-900 shadow-sm group-hover:border-amber-500/60 group-hover:scale-105 transition-all"
        style={{ width: size, height: size }}
      >
        {!imgErr ? (
          <Image
            src={comp.iconUrl}
            alt={comp.name}
            width={size}
            height={size}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-800 text-[10px] font-bold text-amber-400">
            {comp.name.slice(0, 1)}
          </div>
        )}
      </div>
      {!compact && (
        <span className="text-[9px] font-medium text-slate-400 group-hover:text-slate-200 text-center leading-tight truncate w-full px-0.5 transition-colors">
          {comp.name}
        </span>
      )}
    </button>
  );
}

function BenchSlot({
  compId,
  index,
  onRemove,
}: {
  compId: string;
  index: number;
  onRemove: (i: number) => void;
}) {
  const [imgErr, setImgErr] = useState(false);
  const comp = TFT_BASE_COMPONENTS.find((c) => c.id === compId);
  if (!comp) return null;

  return (
    <div className="relative group">
      <div
        className="rounded-[4px] overflow-hidden border border-amber-500/40 bg-slate-900 shadow-md transition-transform group-hover:scale-105"
        style={{ width: 40, height: 40 }}
      >
        {!imgErr ? (
          <Image
            src={comp.iconUrl}
            alt={comp.name}
            width={40}
            height={40}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-800 text-[9px] font-bold text-amber-400">
            {comp.name.slice(0, 1)}
          </div>
        )}
      </div>
      {/* Remove button */}
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 border border-rose-500/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow"
        title="Xóa mảnh"
      >
        <X size={9} className="text-white" />
      </button>
      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-50 pointer-events-none">
        <div className="bg-[#090C15] border border-slate-700/80 rounded px-2 py-0.5 text-[10px] text-slate-200 whitespace-nowrap shadow-xl">
          {comp.name}
        </div>
      </div>
    </div>
  );
}

export function BenchSelector({ bench, onAdd, onRemove, onClear }: BenchSelectorProps) {
  return (
    <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-4">
      {/* ── Section Label ── */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">
            10 Mảnh Đồ Cơ Bản
          </span>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Click để thêm vào băng ghế · Hỗ trợ Xẻng Vàng, Chảo Vàng và Ghép Ấn Tộc/Hệ
          </p>
        </div>
        <div className="text-[11px] text-slate-400 font-mono tabular-nums font-semibold px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
          {bench.length}/10 mảnh
        </div>
      </div>

      {/* ── 10 Base Component Grid (5 cols on mobile, 10 on desktop) ── */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
        {TFT_BASE_COMPONENTS.map((comp) => (
          <ComponentButton
            key={comp.id}
            comp={comp}
            onClick={() => onAdd(comp.id)}
          />
        ))}
      </div>

      {/* ── Bench Bar (Hàng Chờ Mảnh Đồ) ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Băng Ghế Mảnh Đồ
          </span>
          {bench.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 size={11} />
              Xóa tất cả
            </button>
          )}
        </div>

        <div className="min-h-[52px] flex items-center gap-2 px-3 py-2 bg-[#090B10] border border-dashed border-white/[0.10] rounded-md flex-wrap">
          {bench.length === 0 ? (
            <span className="text-[11px] text-slate-600 italic">
              Click các mảnh đồ bên trên để thêm vào băng ghế...
            </span>
          ) : (
            bench.map((compId, idx) => (
              <BenchSlot
                key={`${compId}-${idx}`}
                compId={compId}
                index={idx}
                onRemove={onRemove}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
