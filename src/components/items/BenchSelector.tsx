'use client';

import React from 'react';
import { X, Trash2 } from 'lucide-react';
import { TFT_BASE_COMPONENTS, BaseComponent } from '@/lib/items';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { usePreferences } from '@/context/PreferencesContext';
import { MAX_BENCH_SLOTS } from './item-flex-utils';

export { MAX_BENCH_SLOTS };

interface BenchSelectorProps {
  bench: string[];
  onAdd: (componentId: string) => void;
  onRemove: (index: number) => void;
  onClear: () => void;
}

function ComponentButton({
  comp,
  disabled,
  onClick,
  isEn,
}: {
  comp: BaseComponent;
  disabled: boolean;
  onClick: () => void;
  isEn: boolean;
}) {
  const itemEntityId = `TFT_Item_${comp.id}`;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isEn ? `Add ${comp.name}` : `Thêm ${comp.name}`}
      className={`group flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors duration-150 select-none ${
        disabled
          ? 'border-[var(--border-subtle)] bg-[var(--bg-slot)] opacity-45 cursor-not-allowed'
          : 'border-[var(--border-subtle)] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] cursor-pointer'
      }`}
    >
      <EntityTrigger
        type="item"
        id={itemEntityId}
        focusable={false}
        ariaLabel={comp.name}
      >
        <div className="rounded-[4px] overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] transition-transform duration-150 group-hover:scale-105">
          <ItemIcon
            item={itemEntityId}
            name={comp.name}
            size={40}
            showTooltip={false}
          />
        </div>
      </EntityTrigger>
      <span className="text-[10px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] text-center leading-tight truncate w-full px-0.5 transition-colors">
        {comp.name}
      </span>
    </button>
  );
}

function BenchSlot({
  compId,
  index,
  onRemove,
  isEn,
}: {
  compId?: string;
  index: number;
  onRemove: (i: number) => void;
  isEn: boolean;
}) {
  const comp = compId ? TFT_BASE_COMPONENTS.find((c) => c.id === compId) : undefined;

  if (!comp) {
    return (
      <div
        aria-label={isEn ? `Empty bench slot ${index + 1}` : `Ô chờ trống ${index + 1}`}
        className="h-12 rounded-md border border-dashed border-[var(--border-subtle)] bg-[var(--bg-slot)] flex items-center justify-center select-none"
      >
        <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)] opacity-60">
          {index + 1}
        </span>
      </div>
    );
  }

  const itemEntityId = `TFT_Item_${comp.id}`;

  return (
    <button
      type="button"
      onClick={() => onRemove(index)}
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove(index);
      }}
      aria-label={isEn ? `Remove ${comp.name}` : `Bỏ ${comp.name}`}
      className="relative group h-12 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--tier-s)]/60 flex items-center justify-center transition-colors cursor-pointer select-none"
    >
      <EntityTrigger
        type="item"
        id={itemEntityId}
        focusable={false}
        ariaLabel={comp.name}
      >
        <div className="rounded-[4px] overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] transition-transform duration-150 group-hover:scale-105">
          <ItemIcon
            item={itemEntityId}
            name={comp.name}
            size={36}
            showTooltip={false}
          />
        </div>
      </EntityTrigger>

      <span
        aria-hidden="true"
        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-xs"
        style={{
          backgroundColor: 'var(--tier-s)',
          borderColor: 'var(--bg-surface)',
          color: '#ffffff',
        }}
      >
        <X size={9} />
      </span>
    </button>
  );
}

export function BenchSelector({
  bench,
  onAdd,
  onRemove,
  onClear,
}: BenchSelectorProps) {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const isFull = bench.length >= MAX_BENCH_SLOTS;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-4">
      {/* ── Section Label ── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-widest">
            {isEn ? '10 Base Components' : '10 Mảnh Đồ Cơ Bản'}
          </span>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {isEn
              ? 'Click a component to add (max 8 slots, duplicates allowed) · Includes Spatula & Frying Pan Emblems'
              : 'Click để thêm vào băng ghế (tối đa 8 mảnh, cho phép trùng) · Hỗ trợ Xẻng Vàng & Chảo Vàng'}
          </p>
        </div>
        <div
          className={`text-[11px] font-mono tabular-nums font-semibold px-2.5 py-0.5 rounded border ${
            isFull
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35'
              : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          }`}
        >
          {isEn
            ? `${bench.length}/${MAX_BENCH_SLOTS} pieces`
            : `${bench.length}/${MAX_BENCH_SLOTS} mảnh`}
        </div>
      </div>

      {/* ── 10 Base Component Grid (5 cols on mobile, 10 on desktop) ── */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
        {TFT_BASE_COMPONENTS.map((comp) => (
          <ComponentButton
            key={comp.id}
            comp={comp}
            disabled={isFull}
            onClick={() => onAdd(comp.id)}
            isEn={isEn}
          />
        ))}
      </div>

      {/* ── 8-Slot Bench Strip (Hàng Chờ Mảnh Đồ) ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              {isEn ? 'Component Bench (8 Slots)' : 'Băng Ghế Mảnh Đồ (8 Ô)'}
            </span>
            <span className="text-[10px] text-[var(--text-muted)] hidden sm:inline">
              {isEn
                ? 'Click or right-click a slot to remove'
                : 'Click hoặc chuột phải ô để xóa mảnh'}
            </span>
          </div>
          {bench.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--tier-s)] transition-colors cursor-pointer"
            >
              <Trash2 size={11} />
              {isEn ? 'Clear all' : 'Xóa tất cả'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 p-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md">
          {Array.from({ length: MAX_BENCH_SLOTS }, (_, idx) => (
            <BenchSlot
              key={`bench-slot-${idx}`}
              compId={bench[idx]}
              index={idx}
              onRemove={onRemove}
              isEn={isEn}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
