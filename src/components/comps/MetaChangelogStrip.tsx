'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import { SupportedLanguage, TierRating } from '@/types/tft';

function normalizeShiftCrestTier(
  tier: TierRating
): Exclude<TierRating, 'Spicy'> | 'SPECIAL' {
  return tier === 'Spicy' ? 'SPECIAL' : tier;
}

function formatShiftTierLabel(tier: TierRating, isEn: boolean): string {
  if (tier === 'Spicy') {
    return isEn ? 'Spicy' : 'Bài Dị';
  }
  return tier;
}
import {
  MetaBalanceChange,
  MetaChangelogRelease,
  MetaTierShift,
} from '@/data/meta-changelog';
import {
  EntityResolverIndex,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { cn } from '@/lib/utils';

export interface MetaChangelogStripProps {
  changelog: MetaChangelogRelease;
  resolverIndex: EntityResolverIndex;
  language: SupportedLanguage;
  activeShiftSignature?: string | null;
  onSelectCompName?: (compName: string) => void;
  onSelectShift?: (shift: MetaTierShift) => void;
}

/** Mini custom inline SVG directional shift chevron (zero emoji) */
const ShiftArrowBadge: React.FC<{ direction: 'up' | 'down' }> = ({
  direction,
}) => {
  const isUp = direction === 'up';
  const color = isUp ? 'var(--tier-c)' : 'var(--tier-s)';
  const bg = isUp ? 'var(--tier-c-bg)' : 'var(--tier-s-bg)';
  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 rounded-[4px] shrink-0"
      style={{ backgroundColor: bg, color }}
      aria-hidden="true"
    >
      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
        {isUp ? (
          <path
            d="M2.5 7.5L6 3.5L9.5 7.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M2.5 4.5L6 8.5L9.5 4.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </span>
  );
};

/** Mini custom inline SVG balance pill (Buff / Nerf / Adjust) */
const BalanceTagBadge: React.FC<{
  type: MetaBalanceChange['changeType'];
  isEn: boolean;
}> = ({ type, isEn }) => {
  const spec =
    type === 'buff'
      ? {
          label: isEn ? 'BUFF' : 'TĂNG',
          color: 'var(--tier-c)',
          bg: 'var(--tier-c-bg)',
        }
      : type === 'nerf'
      ? {
          label: isEn ? 'NERF' : 'GIẢM',
          color: 'var(--tier-s)',
          bg: 'var(--tier-s-bg)',
        }
      : {
          label: isEn ? 'REWORK' : 'ĐỔI',
          color: 'var(--accent-primary)',
          bg: 'var(--accent-subtle)',
        };

  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[11px] font-bold uppercase tracking-wider shrink-0 tabular-nums leading-none"
      style={{ backgroundColor: spec.bg, color: spec.color }}
    >
      {spec.label}
    </span>
  );
};

interface EntityMiniThumbProps {
  change: MetaBalanceChange;
  index: EntityResolverIndex;
  lang: SupportedLanguage;
}

const BalanceEntityChip: React.FC<EntityMiniThumbProps> = ({
  change,
  index,
  lang,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const resolved = useMemo(() => {
    if (change.entityType === 'champion') {
      const u = resolveUnit(change.entityId, { index, lang });
      return {
        id: u?.id ?? change.entityId,
        name: u?.name ?? (lang === 'en' ? change.nameEn : change.nameVi),
        iconUrl: u?.iconUrl ?? '',
        triggerType: 'unit' as const,
      };
    }
    if (change.entityType === 'item') {
      const it = resolveItem(change.entityId, { index, lang });
      return {
        id: it?.id ?? change.entityId,
        name: it?.name ?? (lang === 'en' ? change.nameEn : change.nameVi),
        iconUrl: it?.iconUrl ?? '',
        triggerType: 'item' as const,
      };
    }
    const tr = resolveTrait(change.entityId, { index, lang });
    return {
      id: tr?.id ?? change.entityId,
      name: tr?.name ?? (lang === 'en' ? change.nameEn : change.nameVi),
      iconUrl: tr?.iconUrl ?? '',
      triggerType: 'trait' as const,
    };
  }, [change, index, lang]);

  return (
    <EntityTrigger
      type={resolved.triggerType}
      id={resolved.id}
      ariaLabel={resolved.name}
    >
      <span className="inline-flex items-center gap-1.5 pr-1.5 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] transition-colors">
        <span className="w-6 h-6 rounded-[6px] overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
          {change.entityType === 'trait' ? (
            <TraitIcon
              iconUrl={resolved.iconUrl}
              name={resolved.name}
              size={24}
              variant="bare"
              tone="adaptive"
            />
          ) : !imgErr && resolved.iconUrl ? (
            <Image
              src={resolved.iconUrl}
              alt={resolved.name}
              width={24}
              height={24}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setImgErr(true)}
            />
          ) : (
            <span className="text-[9px] font-bold text-[var(--text-secondary)]">
              {resolved.name.slice(0, 2)}
            </span>
          )}
        </span>
        <span className="text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
          {resolved.name}
        </span>
      </span>
    </EntityTrigger>
  );
};

export const MetaChangelogStrip: React.FC<MetaChangelogStripProps> = ({
  changelog,
  resolverIndex,
  language,
  activeShiftSignature = null,
  onSelectCompName,
  onSelectShift,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isEn = language === 'en';

  const previewShifts = changelog.tierShifts.slice(0, 2);
  const previewChanges = changelog.balanceChanges.slice(0, 2);

  const handleShiftSelect = (shift: MetaChangelogRelease['tierShifts'][number]) => {
    if (onSelectShift) {
      onSelectShift(shift);
      return;
    }
    const shortTitle = (isEn ? shift.nameEn : shift.nameVi).split('&')[0].trim();
    onSelectCompName?.(shortTitle);
  };

  return (
    <section
      aria-label={isEn ? 'Meta Changelog' : 'Biến Động Meta'}
      className="surface-card-flat overflow-hidden"
    >
      {/* Collapsed Header Bar (~42px, single-row, zero bloat) */}
      <div className="min-h-[42px] px-3.5 py-1.5 flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
          {/* Static Accent Dot + Title */}
          <div className="inline-flex items-center gap-2 shrink-0">
            <span
              className="inline-flex rounded-full h-2 w-2 bg-[var(--accent-primary)] shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              <span className="sm:hidden">{isEn ? 'Shifts' : 'Meta'}</span>
              <span className="hidden sm:inline">{isEn ? 'Meta Shifts' : 'Biến động Meta'}</span>
            </span>
          </div>

          <span
            className="inline-block h-3.5 w-px bg-[var(--divider-hairline)] shrink-0"
            aria-hidden="true"
          />

          {/* Scannable Inline Shift Pills (show lead shift on mobile + full strip on md+) */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden pr-1">
            {previewShifts.map((shift, idx) => {
              const shortTitle = (isEn ? shift.nameEn : shift.nameVi).split('&')[0].trim();
              const isActive = activeShiftSignature === shift.compSignature;
              return (
                <button
                  key={shift.compSignature}
                  type="button"
                  onClick={() => handleShiftSelect(shift)}
                  aria-pressed={isActive}
                  className={cn(
                    idx === 0 ? 'inline-flex min-w-0 max-w-full' : 'hidden md:inline-flex',
                    'items-center gap-1 sm:gap-1.5 min-h-[36px] sm:min-h-0 px-2 py-0.5 rounded-[6px] border text-[11px] transition-colors shrink-0 sm:shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/45',
                    isActive
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:bg-[var(--accent-subtle)] hover:border-[var(--accent-border)]'
                  )}
                  title={
                    isActive
                      ? isEn
                        ? 'Click again to clear filter'
                        : 'Bấm lần nữa để hủy lọc'
                      : isEn
                      ? shift.reasonEn
                      : shift.reasonVi
                  }
                >
                  <ShiftArrowBadge direction={shift.direction} />
                  <span
                    className={cn(
                      'font-semibold truncate',
                      idx === 0 ? 'max-w-[116px] sm:max-w-[130px]' : 'max-w-[130px]',
                      isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
                    )}
                  >
                    {shortTitle}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0',
                      isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                    )}
                  >
                    {formatShiftTierLabel(shift.fromTier, isEn)}→{formatShiftTierLabel(shift.toTier, isEn)}
                  </span>
                </button>
              );
            })}

            {previewChanges.map((chg) => {
              const unitOrItem =
                chg.entityType === 'champion'
                  ? resolveUnit(chg.entityId, { index: resolverIndex, lang: language })
                  : chg.entityType === 'item'
                  ? resolveItem(chg.entityId, { index: resolverIndex, lang: language })
                  : null;
              const triggerType = chg.entityType === 'champion' ? 'unit' : chg.entityType;
              const label = unitOrItem?.name ?? (isEn ? chg.nameEn : chg.nameVi);
              return (
                <EntityTrigger
                  key={chg.id}
                  type={triggerType}
                  id={unitOrItem?.id ?? chg.entityId}
                  ariaLabel={label}
                >
                  <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-transparent border border-dashed border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] transition-colors shrink-0 cursor-help">
                    <BalanceTagBadge type={chg.changeType} isEn={isEn} />
                    <span className="font-medium text-[var(--text-secondary)] truncate max-w-[90px]">
                      {label}
                    </span>
                  </span>
                </EntityTrigger>
              );
            })}
          </div>
        </div>

        {/* AI Meta Link + Toggle Button */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/ai-meta"
            prefetch={true}
            className="hidden sm:inline-flex items-center gap-1 h-7 px-2 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
            title={isEn ? 'Open AI Meta Insights (LightGBM)' : 'Mở phân tích AI Meta (LightGBM)'}
          >
            <Sparkles className="w-3 h-3 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <span>AI Meta</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex items-center gap-1 min-h-[36px] h-9 sm:min-h-0 sm:h-7 px-2.5 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--accent-primary)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="sm:hidden">
              {isOpen
                ? isEn
                  ? 'Hide'
                  : 'Ẩn'
                : isEn
                ? 'Details'
                : 'Chi tiết'}
            </span>
            <span className="hidden sm:inline">
              {isOpen
                ? isEn
                  ? 'Collapse'
                  : 'Thu gọn'
                : isEn
                ? 'View details'
                : 'Xem chi tiết'}
            </span>
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 transition-transform duration-150',
                isOpen && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Expanded 2-Column Editorial Drawer (1-Layer Anti-Carditis Rule) */}
      {isOpen && (
        <div className="border-t border-[var(--divider-hairline)] grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Tier Shifts */}
          <div className="lg:col-span-6 p-3.5 sm:px-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {isEn ? 'Composition Tier Shifts' : 'Thay đổi hạng đội hình'}
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {changelog.dateIso}
              </span>
            </div>

            <div className="divide-y divide-[var(--divider-hairline)]">
              {changelog.tierShifts.map((shift) => {
                const displayName = isEn ? shift.nameEn : shift.nameVi;
                const reason = isEn ? shift.reasonEn : shift.reasonVi;
                const isActive = activeShiftSignature === shift.compSignature;
                return (
                  <div
                    key={shift.compSignature}
                    className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleShiftSelect(shift)}
                        className={cn(
                          'text-xs font-semibold transition-colors text-left truncate block max-w-full cursor-pointer',
                          isActive
                            ? 'text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/50 underline-offset-2'
                            : 'text-[var(--text-primary)] hover:text-[var(--accent-primary)]'
                        )}
                      >
                        {displayName}
                      </button>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                        {reason}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 shrink-0 pt-0.5">
                      <TierCrest tier={normalizeShiftCrestTier(shift.fromTier)} size="xs" />
                      <ChevronRight
                        className="w-3 h-3 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      <TierCrest tier={normalizeShiftCrestTier(shift.toTier)} size="xs" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Notable Buff / Nerf (Hairline separated) */}
          <div className="lg:col-span-6 p-3.5 sm:px-4 border-t lg:border-t-0 lg:border-l border-[var(--divider-hairline)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {isEn ? 'Notable Buffs & Nerfs' : 'Buff / Nerf đáng chú ý'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/ai-meta"
                  prefetch={true}
                  className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--accent-primary)]"
                >
                  <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>AI Meta</span>
                </Link>
                <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">
                  {isEn ? 'Hover or tap icon for details' : 'Rê chuột / chạm xem chỉ số'}
                </span>
              </div>
            </div>

            <div className="divide-y divide-[var(--divider-hairline)]">
              {changelog.balanceChanges.map((chg) => (
                <div
                  key={chg.id}
                  className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2.5"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                    <BalanceEntityChip
                      change={chg}
                      index={resolverIndex}
                      lang={language}
                    />
                    <span className="sm:hidden">
                      <BalanceTagBadge type={chg.changeType} isEn={isEn} />
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)] leading-snug line-clamp-2 sm:truncate sm:flex-1">
                    {isEn ? chg.summaryEn : chg.summaryVi}
                  </span>
                  <span className="hidden sm:inline-flex shrink-0">
                    <BalanceTagBadge type={chg.changeType} isEn={isEn} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default MetaChangelogStrip;
