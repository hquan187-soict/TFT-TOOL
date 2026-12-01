'use client';

import React from 'react';
import { X, Trash2 } from 'lucide-react';
import { TFT_BASE_COMPONENTS, BaseComponent } from '@/lib/items';
import { findSetEquipment } from '@/lib/data/catalog/equipment';
import { ACTIVE_SET_ID } from '@/lib/config/set';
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
  const name = isEn ? findSetEquipment(ACTIVE_SET_ID, itemEntityId)?.name_en || comp.id : comp.name;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isEn ? `Add ${name}` : `Thêm ${name}`}
      className={`group flex min-w-0 flex-col items-center gap-1 px-0.5 py-1 sm:p-1.5 rounded-sm border transition-colors duration-150 select-none ${
        disabled
          ? 'border-transparent bg-[var(--bg-slot)] opacity-45 cursor-not-allowed'
          : 'border-[var(--border-subtle)] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)] cursor-pointer'
      }`}
    >
      <EntityTrigger
        type="item"
        id={itemEntityId}
        focusable={false}
        ariaLabel={name}
      >
        <div className="rounded-sm overflow-hidden bg-[var(--bg-surface)] transition-transform duration-150 group-hover:scale-105">
          <ItemIcon
            item={itemEntityId}
            name={name}
            size={40}
            showTooltip={false}
          />
        </div>
      </EntityTrigger>
      <span className="text-[10px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] text-center leading-tight text-balance w-full px-0.5 transition-colors">
        {name}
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
        className="h-9 rounded-sm sm:h-12 border border-dashed border-[var(--border-subtle)] bg-[var(--bg-slot)] flex items-center justify-center select-none"
      >
        <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)] opacity-60">
          {index + 1}
        </span>
      </div>
    );
  }

  const itemEntityId = `TFT_Item_${comp.id}`;
  const name = isEn ? findSetEquipment(ACTIVE_SET_ID, itemEntityId)?.name_en || comp.id : comp.name;

  return (
    <button
      type="button"
      onClick={() => onRemove(index)}
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove(index);
      }}
      aria-label={isEn ? `Remove ${name}` : `Bỏ ${name}`}
      className="relative group h-9 rounded-sm sm:h-12 border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--tier-s)]/60 flex items-center justify-center transition-colors cursor-pointer select-none"
    >
      <EntityTrigger
        type="item"
        id={itemEntityId}
        focusable={false}
        ariaLabel={name}
      >
        <div className="rounded-sm overflow-hidden bg-[var(--bg-surface)] transition-transform duration-150 group-hover:scale-105">
          <ItemIcon
            item={itemEntityId}
            name={name}
            size={36}
            showTooltip={false}
          />
        </div>
      </EntityTrigger>

      <span
        aria-hidden="true"
        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-sm border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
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
    <div className="surface-card-flat p-3 space-y-3 sm:p-4">
      {/* ── Section Label ── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-lg font-bold text-on-surface">
            {isEn ? '10 Base Components' : '10 Mảnh Đồ Cơ Bản'}
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {isEn
              ? 'Click a component to add (max 8 slots, duplicates allowed) · Includes Spatula & Frying Pan Emblems'
              : 'Click để thêm vào băng ghế (tối đa 8 mảnh, cho phép trùng) · Hỗ trợ Xẻng Vàng & Chảo Vàng'}
          </p>
        </div>
        <div
          className={`text-[11px] font-mono tabular-nums font-semibold px-2.5 py-0.5 rounded-sm ${
            isFull
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
              : 'bg-[var(--bg-slot)] text-[var(--text-secondary)]'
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
      <div className="hairline-divider pt-3.5 space-y-2">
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

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 p-1.5 bg-[var(--bg-slot)] rounded-sm">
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
