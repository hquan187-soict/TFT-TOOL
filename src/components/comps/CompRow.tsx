'use client';

import React from 'react';
import Image from 'next/image';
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
  /** Shown only in the wide (one-line) layout; narrower rows keep the first two figures. */
  extra?: boolean;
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
  splashUrl?: string;
  priority?: boolean;
  stats: CompRowStat[];
  /** Explains the figures, e.g. why they are missing. */
  statsTitle?: string;
  /** Icon buttons; shown on the row from 560px, inside the expanded area below that. */
  actions: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  panelId: string;
  language: 'vi' | 'en';
  children?: React.ReactNode;
}

const TIER_KEY = { S: 's', A: 'a', B: 'b', C: 'c', D: 'd', SPECIAL: 'special' } as const;

/** The one comp row: tier rail and cell, title over the carry's faded splash, traits, full board, honest stats, ghost actions. */
export function CompRow({
  tier,
  title,
  meta,
  badge,
  traits,
  units,
  splashUrl,
  priority = false,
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
    <article className={cn('relative isolate border-b border-[var(--border-subtle)]', expanded && 'bg-[var(--bg-surface)]')}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px]" style={{ background: `var(--tier-${key})` }} />
      <div
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
          onToggle();
        }}
        className="comp-row relative cursor-pointer overflow-hidden py-2.5 pl-4 pr-3 transition-colors duration-[120ms] hover:bg-[var(--bg-surface)]"
      >
        {splashUrl && (
          <span aria-hidden="true" className="comp-row__splash">
            <Image src={splashUrl} alt="" fill sizes="352px" quality={60} priority={priority} className="object-cover object-[center_25%]" />
          </span>
        )}

        <div className="comp-row__head relative flex min-w-0 items-start gap-2.5">
          <span
            title={normalized === 'SPECIAL' ? (language === 'en' ? 'Off-meta' : 'Bài dị') : `Tier ${normalized}`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-body-sm font-bold"
            style={{ background: `var(--tier-${key})`, color: `var(--tier-${key}-text)` }}
          >
            {tierLabel}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3 title={title} className="min-w-0 max-w-full truncate text-title text-[var(--text-primary)]">
                {title}
              </h3>
              <span className="whitespace-nowrap text-label text-[var(--text-muted)]">{meta.join(' · ')}</span>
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

        <div className="comp-row__units relative flex min-w-0 items-start gap-1 overflow-x-auto scrollbar-none pb-1">
          {units}
        </div>

        <div className="comp-row__stats relative" title={statsTitle}>
          {stats.map((stat) => (
            <div key={stat.label} className={stat.extra ? 'comp-row__stat-extra' : undefined}>
              <StatCell label={stat.label} value={stat.value} tone={stat.tone} />
            </div>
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

      {expanded && (
        <div id={panelId}>
          <div className="comp-row__actions-inline border-t border-[var(--border-subtle)] px-3 py-1.5">{actions}</div>
          {children}
        </div>
      )}
    </article>
  );
}
