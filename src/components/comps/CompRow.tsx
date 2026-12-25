'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { normalizeTierCrestTier } from '@/components/ui/TierCrest';
import { TraitBadge, type TraitBadgeTraitInput } from '@/components/ui/TraitBadge';
import { StatCell, type StatTone } from '@/components/ui/StatCell';
import { iconButtonClass } from '@/components/ui/Button';

export interface CompRowStat {
  label: string;
  /** `null` renders "—" (no real data). */
  value: string | null;
  tone?: StatTone;
}

export interface CompRowProps {
  tier: string;
  title: string;
  /** Short facts after the title, e.g. playstyle and data source. */
  meta: string[];
  /** Optional status chip after the meta (pinned, off-meta…). */
  badge?: React.ReactNode;
  traits: TraitBadgeTraitInput[];
  /** Portraits, already rendered (they need the caller's resolver). */
  units: React.ReactNode;
  stats: CompRowStat[];
  /** Explains the figures, e.g. why they are missing. */
  statsTitle?: string;
  actions: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  panelId: string;
  language: 'vi' | 'en';
  children?: React.ReactNode;
}

const TIER_KEY = { S: 's', A: 'a', B: 'b', C: 'c', D: 'd', SPECIAL: 'special' } as const;

export function CompRow({
  tier,
  title,
  meta,
  badge,
  traits,
  units,
  stats,
  statsTitle,
  actions,
  expanded,
  onToggle,
  panelId,
  language,
  children,
}: CompRowProps) {
  const normalized = normalizeTierCrestTier(tier);
  const key = TIER_KEY[normalized];
  const tierLabel = normalized === 'SPECIAL' ? (language === 'en' ? 'X' : 'Dị') : normalized;

  return (
    <article className="comp-entry">
      <div
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
          onToggle();
        }}
        className="comp-row cursor-pointer"
      >
        <div className="comp-row__head relative flex min-w-0 items-center gap-2.5">
          <span
            title={normalized === 'SPECIAL' ? (language === 'en' ? 'Off-meta' : 'Bài dị') : `Tier ${normalized}`}
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-h2 font-bold"
            style={{ background: `var(--tier-${key})`, color: `var(--tier-${key}-text)` }}
          >
            {tierLabel}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="text-[1.0625rem] leading-tight font-bold [overflow-wrap:anywhere]">{title}</h3>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-body-sm font-semibold text-text-muted">
              <span>{meta.join(' · ')}</span>
              {badge}
            </div>
            {traits.length > 0 && (
              <div className="comp-row__traits">
                {traits.map((trait) => (
                  <TraitBadge key={trait.trait_id || trait.name} trait={trait} activeCount={trait.count} showName={false} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="comp-row__units scrollbar-none">
          {units}
        </div>

        <div className="comp-row__stats relative" title={statsTitle}>
          {stats.map((stat) => (
            <StatCell key={stat.label} label={stat.label} value={stat.value} tone={stat.tone} />
          ))}
        </div>

        <div className="comp-row__actions relative">
          {actions}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={expanded ? (language === 'en' ? 'Collapse details' : 'Thu gọn') : (language === 'en' ? 'Show details' : 'Xem chi tiết đội hình')}
            title={expanded ? (language === 'en' ? 'Collapse details' : 'Thu gọn') : (language === 'en' ? 'Show details' : 'Xem chi tiết đội hình')}
            className={iconButtonClass()}
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform duration-[180ms]', expanded && 'rotate-180')} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {expanded && <div id={panelId} className="comp-detail">{children}</div>}
    </article>
  );
}
