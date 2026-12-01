'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Copy, Lock, Pin } from 'lucide-react';
import { ChampionCost, SupportedLanguage } from '@/types/tft';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { TierCompRow } from '@/lib/tier-list/tier-data';
import { cn, getCostBorderColor } from '@/lib/utils';

export interface TierCompTileProps {
  comp: TierCompRow;
  language: SupportedLanguage;
  adminMode?: boolean;
  isSelectedForAdmin?: boolean;
  onAdminSelect?: () => void;
  className?: string;
}

interface MiniUnitAvatarProps {
  championId: string;
  name: string;
  cost: ChampionCost;
  iconUrl: string;
  isLocked?: boolean;
}

const MiniUnitAvatar: React.FC<MiniUnitAvatarProps> = ({
  championId,
  name,
  cost,
  iconUrl,
  isLocked = false,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [iconUrl]);

  const isCost7 = cost === 7;
  const initials = name.trim().slice(0, 2).toUpperCase() || '--';

  return (
    <EntityTrigger
      type="unit"
      id={championId}
      focusable={false}
      ariaLabel={`${name} (${cost}g)`}
    >
      <div className="relative w-8 h-8 shrink-0">
        <div
          className={cn(
            'w-full h-full rounded-sm overflow-hidden bg-surface-lowest flex items-center justify-center border-2',
            isCost7 && 'cost-7-prismatic'
          )}
          style={isCost7 ? undefined : { borderColor: getCostBorderColor(cost) }}
        >
          {!imgError && iconUrl ? (
            <Image
              src={iconUrl}
              alt={name}
              width={32}
              height={32}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="font-mono text-[10px] font-bold text-on-surface-muted leading-none select-none">
              {initials}
            </span>
          )}
        </div>

        {isLocked && (
          <span
            className="absolute -top-1 -left-1 z-10 w-3.5 h-3.5 rounded-sm bg-surface-lowest border border-hairline-strong text-secondary flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <Lock className="w-2 h-2" strokeWidth={2.25} />
          </span>
        )}
      </div>
    </EntityTrigger>
  );
};

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to textarea fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export const TierCompTile: React.FC<TierCompTileProps> = ({
  comp,
  language,
  adminMode = false,
  isSelectedForAdmin = false,
  onAdminSelect,
  className,
}) => {
  const isEn = language === 'en';
  const displayName = isEn ? comp.nameEn : comp.nameVi;
  const unlockChainTag = isEn ? comp.unlockChainTagEn : comp.unlockChainTagVi;
  const isSpecialComp =
    comp.isSpicy ||
    comp.metaComp.tier_override === 'SPECIAL' ||
    comp.metaComp.tier_override === 'Spicy';

  const { togglePinComp, isPinned } = usePinnedComps();
  const compSignature = comp.metaComp.comp_signature || comp.id;
  const pinned = isPinned(compSignature) || isPinned(comp.id);

  const [copied, setCopied] = useState(false);
  const [limitReached, setLimitReached] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const limitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (limitTimerRef.current) clearTimeout(limitTimerRef.current);
    };
  }, []);

  const prioritizedUnits = useMemo(() => {
    return [...comp.coreUnits]
      .map((unit, idx) => ({
        unit,
        idx,
        priority: unit.isCarry ? 0 : unit.isMainTank ? 1 : 2,
      }))
      .sort(
        (a, b) =>
          a.priority - b.priority || b.unit.cost - a.unit.cost || a.idx - b.idx
      )
      .slice(0, 7)
      .map((entry) => entry.unit);
  }, [comp.coreUnits]);

  const handleTogglePin = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const result = togglePinComp(comp.metaComp);
    if (result.limitReached) {
      setLimitReached(true);
      if (limitTimerRef.current) clearTimeout(limitTimerRef.current);
      limitTimerRef.current = setTimeout(() => {
        setLimitReached(false);
      }, 1800);
    } else {
      setLimitReached(false);
    }
  };

  const handleCopyCode = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!comp.teamPlannerCode) return;
    const ok = await copyTextSafe(comp.teamPlannerCode);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1500);
    }
  };

  return (
    <article
      onClick={adminMode ? onAdminSelect : undefined}
      className={cn(
        'w-full min-w-0 rounded-sm bg-surface-container border p-3 flex flex-col gap-2.5 group relative transition-colors duration-100',
        adminMode && 'cursor-pointer',
        adminMode && isSelectedForAdmin
          ? 'border-primary bg-primary-container'
          : comp.tier === 'S'
          ? 'border-hairline-strong hover:border-primary'
          : 'border-hairline hover:border-primary',
        className
      )}
    >
      {/* Top Row: Comp Name + Optional Spicy & Unlock Count Badges */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        {adminMode ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAdminSelect?.();
            }}
            aria-pressed={isSelectedForAdmin}
            className="min-w-0 flex-1 text-left font-headline text-[15px] font-semibold leading-snug text-on-surface truncate hover:text-primary-text transition-colors duration-100"
          >
            {displayName}
          </button>
        ) : (
          <Link
            href={`/?search=${encodeURIComponent(displayName)}`}
            prefetch={true}
            className="min-w-0 flex-1 font-headline text-[15px] font-semibold leading-snug text-on-surface truncate hover:text-primary-text transition-colors duration-100"
          >
            {displayName}
          </Link>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {isSpecialComp && (
            <span className="chamfer-sm px-1.5 py-0.5 bg-tier-special text-on-tier-special font-mono text-[10px] font-bold uppercase tracking-wide leading-none">
              {isEn ? 'SPICY' : 'DỊ'}
            </span>
          )}
          {comp.unlockCount > 0 && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-surface-lowest border border-hairline-strong font-mono text-[10px] font-semibold text-secondary tabular-nums leading-none"
              title={unlockChainTag ?? undefined}
            >
              <Lock
                className="w-2.5 h-2.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{comp.unlockCount}</span>
            </span>
          )}
        </div>
      </div>

      {/* Middle Row: Up to 7 Core Units */}
      <div className="flex flex-wrap items-center gap-1.5 min-h-[32px]">
        {prioritizedUnits.map((unit, idx) => {
          const unitName = isEn ? unit.nameEn : unit.nameVi;
          return (
            <MiniUnitAvatar
              key={`${unit.championId}-${idx}`}
              championId={unit.championId}
              name={unitName}
              cost={unit.cost}
              iconUrl={unit.iconUrl}
              isLocked={unit.isLocked}
            />
          );
        })}
      </div>

      {/* Bottom Row: Telemetry Left + Quick Actions Right */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
        <div className="flex items-center gap-3 min-w-0 font-mono tabular-nums">
          <div className="min-w-[48px]">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-on-surface-subtle leading-none">
              {isEn ? 'Avg' : 'Hạng TB'}
            </span>
            <span
              className={cn(
                'block text-xs font-bold leading-tight mt-0.5',
                comp.avgPlacement <= 3.85 ? 'text-secondary' : 'text-on-surface'
              )}
            >
              #{comp.avgPlacement.toFixed(2)}
            </span>
          </div>
          <div className="min-w-[44px]">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-on-surface-subtle leading-none">
              Top 4
            </span>
            <span className="block text-xs font-semibold text-on-surface-muted leading-tight mt-0.5">
              {comp.top4Rate.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* W1 Pin & Team Planner Copy Quick-Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePin}
            aria-pressed={pinned}
            title={
              limitReached
                ? isEn
                  ? 'Max 3 pinned comps'
                  : 'Tối đa 3 bài ghim'
                : pinned
                ? isEn
                  ? 'Unpin comp'
                  : 'Bỏ ghim'
                : isEn
                ? 'Pin comp'
                : 'Ghim bài'
            }
            className={cn(
              'h-7 px-2 rounded-sm border font-label text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors duration-100',
              limitReached
                ? 'bg-error-container text-on-error-container border-error'
                : pinned
                ? 'bg-primary-container text-on-primary-container border-primary'
                : 'bg-surface-lowest text-on-surface-muted border-hairline-strong hover:text-on-surface hover:border-primary'
            )}
          >
            <Pin className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            <span>
              {limitReached
                ? isEn
                  ? 'Max 3'
                  : 'Tối đa 3'
                : pinned
                ? isEn
                  ? 'Pinned'
                  : 'Đã ghim'
                : isEn
                ? 'Pin'
                : 'Ghim'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            disabled={!comp.teamPlannerCode}
            title={
              isEn
                ? 'Copy Team Planner code'
                : 'Sao chép mã Team Planner'
            }
            className={cn(
              'chamfer-sm h-7 px-2.5 font-label text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed',
              copied
                ? 'bg-secondary text-on-secondary'
                : 'bg-primary text-on-primary hover:opacity-90'
            )}
          >
            {copied ? (
              <Check className="w-3 h-3 shrink-0" strokeWidth={2} />
            ) : (
              <Copy className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            )}
            <span>
              {copied
                ? isEn
                  ? 'Copied'
                  : 'Đã chép'
                : isEn
                ? 'Copy Code'
                : 'Copy Mã'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default TierCompTile;
