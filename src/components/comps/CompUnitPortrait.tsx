'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ChampionCost, CompUnit, SupportedLanguage } from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
import {
  EntityResolverIndex,
  ResolvedItem,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { EntityTrigger } from '@/components/ui/EntityTrigger';

export interface CompUnitPortraitProps {
  unit: CompUnit;
  index: EntityResolverIndex;
  language: SupportedLanguage;
  resolveByIconUrl?: (url: string) => ResolvedItem | null;
}

/**
 * Gracefully shortens long composite champion names for compact 54px-58px portrait columns
 * while keeping recognizable labels like `Akali K/DA` intact.
 */
export function formatCompactUnitName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';

  if (/^akali\s+k\/da$/i.test(trimmed)) return 'Akali K/DA';
  if (/^akali\s+true\s+damage$/i.test(trimmed)) return 'Akali TD';
  if (/^baron\s+nashor$/i.test(trimmed)) return 'Baron';
  if (/^aurelion\s+sol$/i.test(trimmed)) return 'A. Sol';

  if (trimmed.length <= 11) {
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  if (lower === 'miss fortune') return 'MF';
  if (lower === 'twisted fate') return 'T. Fate';
  if (lower === 'nunu & willump') return 'Nunu';
  if (lower === 'renata glasc') return 'Renata';

  const tdShortened = trimmed.replace(/\bTrue Damage\b/i, 'TD');
  if (tdShortened.length <= 11) return tdShortened;

  const ampersandIdx = tdShortened.indexOf(' & ');
  if (ampersandIdx > 0) {
    return tdShortened.slice(0, ampersandIdx).trim();
  }

  return tdShortened;
}

export const CompUnitPortrait: React.FC<CompUnitPortraitProps> = ({
  unit,
  index,
  language,
  resolveByIconUrl,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const resolvedUnit = useMemo(
    () =>
      resolveUnit(unit.champion_id, { index, lang: language }) ??
      (unit.name ? resolveUnit(unit.name, { index, lang: language }) : null),
    [unit.champion_id, unit.name, index, language]
  );

  const canonicalId = resolvedUnit?.id ?? unit.champion_id;
  const displayName = resolvedUnit?.name ?? unit.name;
  const compactName = useMemo(
    () => formatCompactUnitName(displayName),
    [displayName]
  );
  const cost: ChampionCost = resolvedUnit?.cost ?? unit.cost ?? 1;
  const iconUrl = resolvedUnit?.iconUrl || unit.icon_url;
  const borderColor = getCostBorderColor(cost);
  const isCost7 = cost === 7;

  const isLocked =
    unit.is_locked ||
    Boolean(
      resolvedUnit?.entity?.mechanics &&
        'isLocked' in resolvedUnit.entity.mechanics &&
        resolvedUnit.entity.mechanics.isLocked
    );
  const slotsRequired =
    unit.slots_required ||
    (resolvedUnit?.entity?.mechanics &&
    'slotsRequired' in resolvedUnit.entity.mechanics &&
    typeof resolvedUnit.entity.mechanics.slotsRequired === 'number'
      ? resolvedUnit.entity.mechanics.slotsRequired
      : 1);

  const dockedItems = useMemo(() => {
    return (unit.bis_items ?? []).slice(0, 3).map((raw) => {
      const resolved =
        resolveItem(raw, { index, lang: language }) ??
        resolveByIconUrl?.(raw) ??
        null;
      return {
        id: resolved?.id ?? raw,
        name: resolved?.name ?? raw,
        iconUrl: resolved?.iconUrl || (raw.startsWith('http') ? raw : ''),
      };
    });
  }, [unit.bis_items, index, language, resolveByIconUrl]);

  return (
    <div className="w-[54px] xl:w-[58px] flex flex-col items-center shrink-0 select-none">
      {/* Dedicated 12px Star Micro-Header Above Portrait (Aligned Baseline Across Row) */}
      <div className="h-3 mb-0.5 flex items-center justify-center">
        {unit.star_level === 4 && (
          <span
            className="text-[9px] font-black leading-none tracking-[-0.05em] text-cyan-400 whitespace-nowrap"
            aria-label={language === 'en' ? '4-star unit' : 'Tướng 4 sao'}
          >
            ★★★★
          </span>
        )}
        {unit.star_level === 3 && (
          <span
            className="text-[9px] font-black leading-none tracking-[-0.04em] text-[#eab308] whitespace-nowrap"
            aria-label={language === 'en' ? '3-star unit' : 'Tướng 3 sao'}
          >
            ★★★
          </span>
        )}
      </div>

      {/* Relative Portrait + Outside Crest Badges + Docked Sibling Items */}
      <div className="relative">
        <EntityTrigger
          type="unit"
          id={canonicalId}
          ariaLabel={`${displayName} (${cost}g)`}
          className="block"
        >
          <div
            className={cn(
              'relative w-[44px] h-[44px] xl:w-[48px] xl:h-[48px] rounded-[8px] overflow-hidden bg-[var(--bg-slot)] champion-cost-border transition-transform duration-150 hover:scale-105',
              isCost7 && 'cost-7-prismatic',
              unit.is_carry &&
                'ring-[1.5px] ring-[#F5C451]/85 ring-offset-1 ring-offset-[var(--bg-surface)]'
            )}
            style={{
              border: isCost7
                ? '2px solid var(--cost-7)'
                : `2px solid ${borderColor}`,
            }}
          >
            {!imgErr && iconUrl ? (
              <Image
                src={iconUrl}
                alt={displayName}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-bold text-[var(--text-primary)]">
                {displayName.slice(0, 3)}
              </div>
            )}
          </div>
        </EntityTrigger>

        {/* Bespoke 14x14px SVG Unlockable Lock Crest (Outside overflow-hidden, top-right) */}
        {isLocked && (
          <span
            className="pointer-events-none absolute -top-1 -right-1 z-20 w-[14px] h-[14px] rounded-full bg-[#111318]/85 border border-[#F5C451]/40 flex items-center justify-center shadow-xs"
            title={
              language === 'en'
                ? 'Unlockable unit — requires in-game unlock condition'
                : 'Tướng yêu cầu điều kiện mở khóa trong trận'
            }
            aria-label={language === 'en' ? 'Unlockable unit' : 'Tướng mở khóa'}
          >
            <svg
              viewBox="0 0 14 14"
              fill="none"
              className="w-[10px] h-[10px]"
              aria-hidden="true"
            >
              <rect
                x="3.25"
                y="6.25"
                width="7.5"
                height="5.25"
                rx="1.25"
                stroke="#F5C451"
                strokeWidth="1.25"
              />
              <path
                d="M4.75 6.25V4.5a2.25 2.25 0 0 1 4.5 0v1.75"
                stroke="#F5C451"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <circle cx="7" cy="8.85" r="0.75" fill="#F5C451" />
            </svg>
          </span>
        )}

        {/* 2-Slot Unit Badge (Outside overflow-hidden, top-left) */}
        {slotsRequired === 2 && (
          <span
            className="pointer-events-none absolute -top-1 -left-1 z-20 px-1 py-[1px] rounded-[4px] bg-teal-500/95 text-neutral-950 border border-[#111318]/75 font-black text-[7px] leading-tight uppercase tracking-tighter shadow-xs"
            title={
              language === 'en'
                ? '2-slot board unit'
                : 'Tướng chiếm 2 ô bàn cờ'
            }
          >
            2Ô
          </span>
        )}

        {/* Up to 3 16x16px BiS Item Icons Overlapping Bottom 4px Rim (Siblings for 0ms Tooltip Swap) */}
        {dockedItems.length > 0 && (
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-[1px] z-20">
            {dockedItems.map((it, idx) => (
              <EntityTrigger
                key={`${it.id}-${idx}`}
                type="item"
                id={it.id}
                ariaLabel={it.name}
              >
                <span className="w-4 h-4 rounded-[3px] overflow-hidden bg-[var(--bg-slot)] border border-[#111318] ring-1 ring-[#111318]/80 flex items-center justify-center shadow-xs">
                  {it.iconUrl ? (
                    <Image
                      src={it.iconUrl}
                      alt={it.name}
                      width={16}
                      height={16}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="text-[7px] font-bold text-[var(--text-secondary)]">
                      {it.name.slice(0, 1)}
                    </span>
                  )}
                </span>
              </EntityTrigger>
            ))}
          </div>
        )}
      </div>

      {/* Clean Compact Unit Name (Locked Width -> Zero Layout Shift) */}
      <span
        className="mt-2 w-full text-[11px] leading-tight font-medium text-[var(--text-secondary)] truncate text-center"
        title={displayName}
      >
        {compactName}
      </span>
    </div>
  );
};

export const UnitPortraitSlot = CompUnitPortrait;
export default CompUnitPortrait;
