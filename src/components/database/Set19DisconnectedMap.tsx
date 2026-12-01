'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Compass, RotateCcw, Unplug, X } from 'lucide-react';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import {
  DisconnectedOrbCoords,
  DisconnectedOrbSlot,
  SET19_DISCONNECTED_SLOTS,
  getDisconnectedOrbCoords,
} from '@/lib/data/set19-disconnected';
import { getCostBorderColor } from '@/lib/utils';
import { StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';

interface ResolvedOrbUnit extends DisconnectedOrbSlot {
  icon: string;
  cost: number;
  coords: DisconnectedOrbCoords;
}

function isValidPngUrl(url?: string): boolean {
  if (!url) return false;
  return /\.png(?:\?|$)/i.test(url) && !url.includes('placeholder');
}

export function Set19DisconnectedMap({
  champions,
}: {
  champions: StaticEntity[];
}) {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId]);

  const orbUnits = useMemo<ResolvedOrbUnit[]>(() => {
    const liveById = new Map<string, StaticEntity>();
    const liveByName = new Map<string, StaticEntity>();
    for (const champ of champions) {
      if (champ.set_id !== 'TFT19') continue;
      if (champ.id) liveById.set(champ.id.toLowerCase(), champ);
      if (champ.name) liveByName.set(champ.name.toLowerCase(), champ);
      if (champ.name_en) liveByName.set(champ.name_en.toLowerCase(), champ);
    }

    const fallbackById = new Map(
      SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c])
    );

    return SET19_DISCONNECTED_SLOTS.map((slot) => {
      const live =
        liveById.get(slot.id.toLowerCase()) ??
        liveByName.get(slot.name.toLowerCase());
      const fallback = fallbackById.get(slot.id.toLowerCase());
      const icon = getSet19UnitArt(slot.id) ?? (
        isValidPngUrl(live?.icon_url) ? live!.icon_url : fallback?.icon || '/rewards/1-cost.png'
      );

      return {
        ...slot,
        icon,
        cost: live?.cost ?? fallback?.cost ?? 1,
        coords: getDisconnectedOrbCoords(slot.index, SET19_DISCONNECTED_SLOTS.length, 41, 38.5, 50, 47.5),
      };
    });
  }, [champions]);

  const selectedUnit = useMemo(
    () => orbUnits.find((unit) => unit.id === selectedId) ?? null,
    [orbUnits, selectedId]
  );

  const neighborPair = useMemo(() => {
    if (!selectedUnit) return null;
    const total = orbUnits.length;
    const prev = orbUnits[(selectedUnit.index - 1 + total) % total];
    const next = orbUnits[(selectedUnit.index + 1) % total];
    return { prev, next };
  }, [orbUnits, selectedUnit]);

  const toggleSelect = (id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const oneCostBorder = getCostBorderColor(1);

  return (
    <div className="space-y-3">
      {/* ── Compact Header & Quick Champion Picker Strip ── */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] tracking-tight">
                {isEn
                  ? 'Disconnected Orb Positions — Set 19'
                  : 'Vị trí báu vật Kết Nối Gián Đoạn — Mùa 19'}
              </h2>
              <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-1.5 py-0.5 text-[10px] font-mono font-semibold tabular-nums text-[var(--accent-primary)]">
                {isEn ? 'Stage 3+' : 'Vòng 3+'}
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 py-0.5 text-[10px] font-mono font-semibold tabular-nums text-[var(--text-secondary)]">
                {isEn ? '14 × 1-cost' : '14 tướng 1 vàng'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'Click any champion below or on the arena ring to pinpoint their orb pickup spot. Hover for full unit details.'
                : 'Nhấp vào tướng bên dưới hoặc trên vòng sân để xem chính xác vị trí nhặt. Rê chuột vào tướng để xem thông số chi tiết.'}
            </p>
          </div>

          {selectedUnit && (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1 self-start sm:self-center shrink-0 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isEn ? 'Clear selection' : 'Bỏ chọn'}</span>
            </button>
          )}
        </div>

        {/* 14-unit quick selector strip (alphabetical A-Z) */}
        <div
          className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--divider-hairline)]"
          role="group"
          aria-label={isEn ? 'Select 1-cost champion' : 'Chọn tướng 1 vàng'}
        >
          {orbUnits.map((unit) => {
            const isSelected = selectedId === unit.id;
            return (
              <EntityTrigger
                key={unit.id}
                type="unit"
                id={unit.id}
                focusable={false}
                ariaLabel={`${unit.name}, 1 vàng`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleSelect(unit.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                    isSelected
                      ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Image
                    src={unit.icon}
                    alt=""
                    width={20}
                    height={20}
                    unoptimized
                    className="h-5 w-5 shrink-0 rounded-sm border object-cover"
                    style={{
                      borderColor: isSelected
                        ? 'var(--accent-primary)'
                        : oneCostBorder,
                    }}
                  />
                  <span>{unit.name}</span>
                  <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                    {unit.clock}
                  </span>
                </button>
              </EntityTrigger>
            );
          })}
        </div>
      </div>

      {/* ── Interactive Arena Orb Ring Map ── */}
      <div className="relative w-full h-[430px] sm:h-[490px] lg:h-[515px] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-slot)] select-none">
        {/* Subtle cardinal & ring geometry SVG */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full z-0"
        >
          {/* Outer faint reference ellipse */}
          <ellipse
            cx="50"
            cy="47.5"
            rx="41"
            ry="38.5"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="0.35"
            strokeDasharray="1.4 1.4"
          />

          {/* Subtle arena center diamond emblem */}
          <polygon
            points="50,30 60,47.5 50,65 40,47.5"
            fill="none"
            stroke="var(--divider-hairline)"
            strokeWidth="0.35"
          />

          {/* Cardinal crosshairs */}
          <line
            x1="50"
            y1="5"
            x2="50"
            y2="92"
            stroke="var(--divider-hairline)"
            strokeWidth="0.25"
          />
          <line
            x1="6"
            y1="47.5"
            x2="94"
            y2="47.5"
            stroke="var(--divider-hairline)"
            strokeWidth="0.25"
          />

          {/* Active pickup vector from center to selected orb */}
          {selectedUnit && (
            <line
              x1="50"
              y1="47.5"
              x2={selectedUnit.coords.xPct}
              y2={selectedUnit.coords.yPct}
              stroke="var(--accent-primary)"
              strokeWidth="0.55"
              strokeDasharray="1.2 0.8"
            />
          )}
        </svg>

        {/* Center Info / Locator Readout Box */}
        <div className="absolute left-1/2 top-[47.5%] z-20 w-[min(184px,48%)] sm:w-[270px] md:w-[296px] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2.5 sm:px-4 sm:py-3.5 text-center">
          {selectedUnit ? (
            <div className="space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Image
                  src={selectedUnit.icon}
                  alt=""
                  width={36}
                  height={36}
                  unoptimized
                  className="h-7 w-7 sm:h-9 sm:w-9 shrink-0 rounded-sm border-2 object-cover"
                  style={{ borderColor: oneCostBorder }}
                />
                <div className="text-left min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                    {selectedUnit.name}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-mono tabular-nums text-[var(--accent-primary)] font-semibold">
                    #{selectedUnit.index + 1} / 14 · 1g
                  </div>
                </div>
              </div>

              <div className="rounded border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-1 text-[11px] sm:text-xs font-semibold text-[var(--text-primary)]">
                <span className="inline-flex items-center justify-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span className="font-mono tabular-nums text-[var(--accent-primary)]">
                    {selectedUnit.clock}
                  </span>
                  <span>·</span>
                  <span>
                    {isEn ? selectedUnit.directionEn : selectedUnit.directionVi}
                  </span>
                </span>
              </div>

              {neighborPair && (
                <p className="text-[10px] sm:text-[11px] leading-snug text-[var(--text-secondary)]">
                  {isEn
                    ? `Between ${neighborPair.prev.name} & ${neighborPair.next.name}`
                    : `Nằm giữa ${neighborPair.prev.name} và ${neighborPair.next.name}`}
                </p>
              )}

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isEn ? 'Reset' : 'Xem tất cả'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1 sm:space-y-1.5">
              <div className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                <Unplug className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--accent-primary)] shrink-0" />
                <span>
                  {isEn
                    ? 'Disconnected (Stage 3+)'
                    : 'Kết Nối Gián Đoạn (Vòng 3+)'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs leading-snug text-[var(--text-secondary)]">
                {isEn
                  ? 'Gain 1 copy of every 1-cost champion.'
                  : 'Nhận 1 bản sao của mỗi tướng 1 vàng.'}
              </p>
              <p className="hidden sm:block pt-0.5 text-[11px] text-[var(--text-muted)]">
                {isEn
                  ? 'Counter-clockwise from Elise (12:00) · Click to locate'
                  : 'Ngược chiều kim đồng hồ từ Elise (12:00) · Nhấp để định vị'}
              </p>
            </div>
          )}
        </div>

        {/* 14 Champion Orb Nodes */}
        {orbUnits.map((unit) => {
          const isSelected = selectedId === unit.id;
          const isDimmed = selectedId !== null && !isSelected;

          return (
            <div
              key={unit.id}
              style={{
                left: `${unit.coords.xPct}%`,
                top: `${unit.coords.yPct}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200 ${
                isSelected ? 'z-30 scale-110' : 'z-20 hover:z-30'
              } ${isDimmed ? 'opacity-35 hover:opacity-85' : 'opacity-100'}`}
            >
              <EntityTrigger
                type="unit"
                id={unit.id}
                focusable={false}
                ariaLabel={`${unit.name}, 1 vàng`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleSelect(unit.id)}
                  className="group flex flex-col items-center gap-1 focus-visible:outline-none"
                >
                  <span
                    className={`relative block rounded-sm p-0.5 transition-shadow ${
                      isSelected
                        ? 'ring-2 ring-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                        : 'group-hover:ring-2 group-hover:ring-[var(--border-strong)]'
                    }`}
                  >
                    <Image
                      src={unit.icon}
                      alt={unit.name}
                      width={56}
                      height={56}
                      unoptimized
                      className="h-9 w-9 sm:h-12 sm:w-12 md:h-14 md:w-14 rounded-sm border-2 object-cover bg-[var(--bg-surface)]"
                      style={{
                        borderColor: isSelected
                          ? 'var(--accent-primary)'
                          : oneCostBorder,
                      }}
                    />
                    {isSelected && (
                      <span className="absolute -right-1 -top-1 rounded-sm border border-[var(--accent-border)] bg-[var(--bg-surface)] px-1 py-0.2 text-[9px] font-mono font-bold tabular-nums text-[var(--accent-primary)]">
                        {unit.clock}
                      </span>
                    )}
                  </span>

                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] sm:text-xs font-semibold leading-none whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] group-hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {unit.name}
                  </span>
                </button>
              </EntityTrigger>
            </div>
          );
        })}
      </div>

      {/* ── Concise Rule Footer ── */}
      <p className="text-[11px] leading-4 text-[var(--text-muted)]">
        {isEn
          ? 'Source: user-provided Set 19 Disconnected snapshot (updated 25 Nov 2026). All 14 standard 1-cost orbs drop in alphabetical order counter-clockwise from Elise (12:00); unlockable Kobuko is excluded.'
          : 'Nguồn: ảnh Kết Nối Gián Đoạn Mùa 19 bạn cung cấp (cập nhật 25/11/2026). Cả 14 báu vật tướng 1 vàng rơi theo thứ tự A–Z ngược chiều kim đồng hồ từ Elise (12:00), không tính Kobuko (tướng mở khóa).'}
      </p>
    </div>
  );
}
