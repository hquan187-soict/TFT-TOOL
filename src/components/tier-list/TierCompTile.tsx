'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Copy, Lock, Pin } from 'lucide-react';
import { ChampionCost, SupportedLanguage } from '@/types/tft';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { TierCompRow, getTierFrameClasses } from '@/lib/tier-list/tier-data';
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
}

const MiniUnitAvatar: React.FC<MiniUnitAvatarProps> = ({
  championId,
  name,
  cost,
  iconUrl,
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
      <div
        className={cn(
          'w-7 h-7 rounded-[6px] overflow-hidden bg-[var(--bg-slot)] shrink-0 flex items-center justify-center',
          isCost7 ? 'border-2 cost-7-prismatic' : 'border-2'
        )}
        style={isCost7 ? undefined : { borderColor: getCostBorderColor(cost) }}
      >
        {!imgError && iconUrl ? (
          <Image
            src={iconUrl}
            alt={name}
            width={28}
            height={28}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <span className="text-[9px] font-bold text-[var(--text-secondary)] leading-none select-none">
            {initials}
          </span>
        )}
      </div>
    </EntityTrigger>
  );
};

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
  const { borderVar, glowVar } = getTierFrameClasses(comp.tier);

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
      .slice(0, 6)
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
    try {
      await navigator.clipboard.writeText(comp.teamPlannerCode);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      // Clipboard API unavailable or permission denied
    }
  };

  const showActionsPersistently = pinned || copied || limitReached;

  return (
    <article
      onClick={adminMode ? onAdminSelect : undefined}
      style={
        adminMode && isSelectedForAdmin
          ? undefined
          : ({
              '--accent-border': borderVar,
              '--accent-glow': glowVar,
            } as React.CSSProperties)
      }
      className={cn(
        'w-full min-w-0 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5 flex flex-col gap-2 group relative surface-interactive',
        adminMode && 'cursor-pointer',
        adminMode &&
          isSelectedForAdmin &&
          'ring-2 ring-[var(--accent-primary)] border-[var(--accent-primary)]',
        className
      )}
    >
      {/* Top Row: Comp Name + Optional Spicy & Unlock Count Badges */}
      <div className="flex items-center gap-1.5 min-w-0">
        {adminMode ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAdminSelect?.();
            }}
            aria-pressed={isSelectedForAdmin}
            className="min-w-0 flex-1 text-left font-semibold text-xs text-[var(--text-primary)] truncate hover:text-[var(--accent-primary)] transition-colors focus-visible:outline-none"
          >
            {displayName}
          </button>
        ) : (
          <Link
            href={`/?search=${encodeURIComponent(displayName)}`}
            prefetch={true}
            className="min-w-0 flex-1 font-semibold text-xs text-[var(--text-primary)] truncate hover:text-[var(--accent-primary)] transition-colors"
          >
            {displayName}
          </Link>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {comp.isSpicy && (
            <span className="px-1.5 py-0.5 rounded-[6px] text-[9px] font-bold uppercase tracking-wide leading-none bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30">
              {isEn ? 'SPICY' : 'DỊ'}
            </span>
          )}
          {comp.unlockCount > 0 && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[9px] font-semibold tabular-nums leading-none bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              title={unlockChainTag ?? undefined}
            >
              <Lock
                className="w-2.5 h-2.5 shrink-0 text-[var(--tier-a)]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{comp.unlockCount}</span>
            </span>
          )}
        </div>
      </div>

      {/* Middle Row: Up to 6 Core Units */}
      <div className="flex items-center gap-1.5 min-h-[28px]">
        {prioritizedUnits.map((unit, idx) => {
          const unitName = isEn ? unit.nameEn : unit.nameVi;
          return (
            <MiniUnitAvatar
              key={`${unit.championId}-${idx}`}
              championId={unit.championId}
              name={unitName}
              cost={unit.cost}
              iconUrl={unit.iconUrl}
            />
          );
        })}
      </div>

      {/* Bottom Row: Telemetry Left + Quick Actions Right */}
      <div className="flex items-center justify-between gap-1.5 pt-0.5">
        <div className="flex items-center gap-2 min-w-0 tabular-nums">
          <div className="min-w-[48px]">
            <span className="block text-[9px] font-semibold uppercase tracking-wide text-[var(--text-muted)] leading-none">
              {isEn ? 'Avg' : 'Hạng TB'}
            </span>
            <span className="block text-xs font-bold text-[var(--text-primary)] leading-tight mt-0.5">
              #{comp.avgPlacement.toFixed(2)}
            </span>
          </div>
          <div className="min-w-[42px]">
            <span className="block text-[9px] font-semibold uppercase tracking-wide text-[var(--text-muted)] leading-none">
              Top 4
            </span>
            <span className="block text-xs font-semibold text-[var(--text-secondary)] leading-tight mt-0.5">
              {comp.top4Rate.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Hover Quick-Actions (Always visible when pinned or feedback active) */}
        <div
          className={cn(
            'flex items-center gap-1 shrink-0 transition-opacity duration-150',
            showActionsPersistently
              ? 'opacity-100'
              : 'sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100'
          )}
        >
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
              'h-6 px-1.5 rounded-[6px] border text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-all duration-150 active:scale-[0.97]',
              limitReached
                ? 'bg-[var(--tier-s-bg)] text-[var(--tier-s)] border-[var(--tier-s)]/40'
                : pinned
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--accent-primary)] hover:border-[var(--border-strong)]'
            )}
          >
            <Pin className="w-2.5 h-2.5 shrink-0" />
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
              'h-6 px-1.5 rounded-[6px] border text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-all duration-150 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed',
              copied
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--accent-primary)] hover:border-[var(--border-strong)]'
            )}
          >
            {copied ? (
              <Check className="w-2.5 h-2.5 shrink-0" />
            ) : (
              <Copy className="w-2.5 h-2.5 shrink-0" />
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
