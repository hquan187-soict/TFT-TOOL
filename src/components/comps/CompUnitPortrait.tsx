'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Disc3, Hexagon, Music, ScrollText } from 'lucide-react';
import { ChampionCost, CompUnit, SupportedLanguage } from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
import {
  EntityResolverIndex,
  ResolvedItem,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { EntityTrigger } from '@/components/ui/EntityTrigger';

const SET19_SPECIAL_BY_ID = new Map(SET19_SPECIALS.map((s) => [s.id, s]));

type SpecialFallbackKind = 'scroll' | 'horn' | 'contract' | 'generic';

function resolveSpecialFallbackKind(rawId: string): SpecialFallbackKind {
  if (rawId === 'beast-scroll' || rawId === 'heavenly-scroll') return 'scroll';
  if (rawId === 'bard-horn') return 'horn';
  if (rawId === 'record-contract') return 'contract';
  return 'generic';
}

export interface CompUnitPortraitProps {
  unit: CompUnit;
  index: EntityResolverIndex;
  language: SupportedLanguage;
  resolveByIconUrl?: (url: string) => ResolvedItem | null;
  showAllStars?: boolean;
  showCompItemsInTooltip?: boolean;
}

/**
 * Gracefully shortens long composite champion names for compact 54px-58px portrait columns
 * while keeping recognizable labels like `Akali K/DA` intact.
 */
export function formatCompactUnitName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';

  if (/^ngộ\s+không$/i.test(trimmed)) return 'Wukong';
  if (/^dr\.\s*mundo$/i.test(trimmed)) return 'Mundo';
  if (/^tahm\s+kench$/i.test(trimmed)) return 'T. Kench';
  if (/^mordekaiser$/i.test(trimmed)) return 'Morde';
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
  showAllStars = false,
  showCompItemsInTooltip = false,
}) => {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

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
  const fallbackInitials = useMemo(() => {
    const cleaned = displayName.replace(/[^A-Za-zÀ-ỹ0-9]/g, '');
    return (cleaned || displayName).slice(0, 2).toUpperCase();
  }, [displayName]);
  const cost: ChampionCost = resolvedUnit?.cost ?? unit.cost ?? 1;
  const iconUrl = resolvedUnit?.iconUrl || unit.icon_url;

  useEffect(() => {
    setImgErr(false);
    setImgLoaded(false);
  }, [iconUrl]);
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
      const special = !resolved ? SET19_SPECIAL_BY_ID.get(raw) : undefined;
      return {
        id: resolved?.id ?? raw,
        name:
          resolved?.name ??
          (special
            ? language === 'en'
              ? special.nameEn
              : special.nameVi
            : raw),
        iconUrl: resolved?.iconUrl || (raw.startsWith('http') ? raw : ''),
        fallbackKind: resolveSpecialFallbackKind(raw),
      };
    });
  }, [unit.bis_items, index, language, resolveByIconUrl]);

  return (
    <div className="w-[52px] xl:w-[54px] flex flex-col items-center shrink-0 select-none">
      {/* Dedicated 12px Star Micro-Header Above Portrait (SVG icons -> zero sub-10px text) */}
      <div className="h-3 mb-0.5 flex items-center justify-center">
        {(showAllStars || unit.star_level >= 3) && (
          <span
            role="img"
            className={cn(
              'inline-flex items-center gap-[1px]',
              unit.star_level === 4 ? 'text-cyan-400' : unit.star_level === 3 ? 'text-[#eab308]' : 'text-on-surface-muted'
            )}
            aria-label={language === 'en' ? `${unit.star_level}-star unit` : `Tướng ${unit.star_level} sao`}
          >
            {Array.from({ length: unit.star_level }).map((_, starIdx) => (
              <svg
                key={starIdx}
                viewBox="0 0 12 12"
                fill="currentColor"
                className="w-2.5 h-2.5 shrink-0"
                aria-hidden="true"
              >
                <path d="M6 0.8L7.55 3.94L11.02 4.45L8.51 6.89L9.1 10.35L6 8.72L2.9 10.35L3.49 6.89L0.98 4.45L4.45 3.94L6 0.8Z" />
              </svg>
            ))}
          </span>
        )}
      </div>

      {/* Relative Portrait + Outside Crest Badges + Docked Sibling Items */}
      <div className="relative">
        <EntityTrigger
          type="unit"
          id={canonicalId}
          recommendedItemIds={showCompItemsInTooltip ? unit.bis_items : undefined}
          ariaLabel={`${displayName} (${cost}g)`}
          className="block"
        >
          <div
            className={cn(
              'relative w-[42px] h-[42px] xl:w-[44px] xl:h-[44px] rounded-sm overflow-hidden bg-[var(--bg-slot)] champion-cost-border transition-transform duration-100 hover:scale-[1.03]',
              isCost7 && 'cost-7-prismatic'
            )}
            style={{
              border: isCost7
                ? '2px solid var(--cost-7)'
                : `2px solid ${borderColor}`,
            }}
          >
            {(!imgLoaded || imgErr || !iconUrl) && (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center bg-[var(--bg-slot)] text-[11px] font-bold tracking-tight text-[var(--text-secondary)] select-none"
              >
                {fallbackInitials}
              </div>
            )}
            {!imgErr && iconUrl && (
              <Image
                src={iconUrl}
                alt={displayName}
                width={44}
                height={44}
                loading="eager"
                decoding="async"
                className="relative z-10 w-full h-full object-cover"
                unoptimized
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  setImgErr(true);
                  setImgLoaded(false);
                }}
              />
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
            className="pointer-events-none absolute -top-1 -left-1 z-20 px-1 py-[1px] rounded-[4px] bg-teal-500/95 text-neutral-950 border border-[#111318]/75 font-black text-[11px] leading-[12px] uppercase tracking-tighter shadow-xs"
            title={
              language === 'en'
                ? '2-slot board unit'
                : 'Tướng chiếm 2 ô bàn cờ'
            }
          >
            2Ô
          </span>
        )}

        {/* Up to 3 16x16px BiS Item Icons Overlapping Bottom 4px Rim (keyboard-focusable for desktop tooltips) */}
        {dockedItems.length > 0 && (
          <div className="pointer-events-none md:pointer-events-auto absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-[1px] z-20">
            {dockedItems.map((it, idx) => (
              <EntityTrigger
                key={`${it.id}-${idx}`}
                type="item"
                id={it.id}
                ariaLabel={it.name}
              >
                <span
                  title={it.fallbackKind === 'generic' ? it.name : undefined}
                  className="w-4 h-4 rounded-sm overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center"
                >
                  {it.iconUrl ? (
                    <Image
                      src={it.iconUrl}
                      alt={it.name}
                      width={16}
                      height={16}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : it.fallbackKind === 'scroll' ? (
                    <ScrollText className="w-2.5 h-2.5 text-amber-400" aria-hidden="true" />
                  ) : it.fallbackKind === 'horn' ? (
                    <Music className="w-2.5 h-2.5 text-[#D9A441]" aria-hidden="true" />
                  ) : it.fallbackKind === 'contract' ? (
                    <Disc3 className="w-2.5 h-2.5 text-purple-400" aria-hidden="true" />
                  ) : (
                    <Hexagon className="w-2.5 h-2.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  )}
                </span>
              </EntityTrigger>
            ))}
          </div>
        )}
      </div>

      {/* Clean Compact Unit Name (full width + subtle bottom gold bar for carries) */}
      <span
        className={cn(
          'mt-1.5 w-full text-[11px] leading-tight flex flex-col items-center min-w-0',
          unit.is_carry
            ? 'font-bold text-[var(--text-primary)]'
            : 'font-medium text-[var(--text-secondary)]'
        )}
        title={displayName}
      >
        <span className="block w-full truncate text-center">{compactName}</span>
        {unit.is_carry && (
          <span
            aria-hidden="true"
            className="w-3.5 h-[2px] rounded-full bg-[#F5C451] mt-0.5"
          />
        )}
      </span>
    </div>
  );
};

export const UnitPortraitSlot = CompUnitPortrait;
export default CompUnitPortrait;
