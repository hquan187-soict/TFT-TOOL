'use client';

import React, { useState } from 'react';
import { AlertOctagon, BookOpen, ChevronDown } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { resolveItem } from '@/lib/items';
import { COLLAB_CASHOUT_TABLE, SONA_GUIDE } from '@/lib/collab/types';
import { cn } from '@/lib/utils';

export const CollabCheatSheet: React.FC = () => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [isOpen, setIsOpen] = useState(false);

  const avoidResolved = resolveItem(SONA_GUIDE.avoidItem.id);

  return (
    <section
      aria-label={t('collab_cheatsheet_toggle')}
      className="surface-card overflow-hidden"
    >
      {/* Sleek Collapsible Header (Collapsed by Default) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen
            className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="text-xs sm:text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
            {t('collab_cheatsheet_toggle')}
          </span>
        </div>

        <ChevronDown
          className={cn(
            'w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180 text-[var(--accent-primary)]'
          )}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {/* Expanded 1-Layer Hairline Content */}
      {isOpen && (
        <div className="hairline-divider grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--divider-hairline)]">
          {/* Left: Stage 2..5+ Cashout Table (Every 7 Inspirations) */}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                {t('collab_cheatsheet_cashout_title')}
              </h3>
              <span className="text-[10px] font-semibold text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] px-1.5 py-0.5 rounded-[6px] tabular-nums">
                7 / 14 / 21+
              </span>
            </div>

            <div className="rounded-[8px] border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--divider-hairline)] bg-[var(--bg-slot)]/40">
              {COLLAB_CASHOUT_TABLE.map((row) => (
                <div
                  key={row.stage.en}
                  className="px-3 py-2 grid grid-cols-[72px_minmax(0,1fr)] gap-2.5 items-baseline text-xs"
                >
                  <span className="font-mono font-bold text-[var(--accent-primary)] tabular-nums whitespace-nowrap">
                    {row.stage[language]}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)] leading-snug">
                      {row.reward[language]}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] leading-snug mt-0.5">
                      {row.valueNote[language]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Sona (7g) Producer & BiS + Anti-Shojin Warning */}
          <div className="p-4 space-y-3">
            <div className="space-y-1">
              <h3 className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                {t('collab_cheatsheet_sona_title')}
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {SONA_GUIDE.producerSummary[language]}
              </p>
            </div>

            {/* 5 BiS Items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {SONA_GUIDE.bisItems.map((entry) => {
                const resolved = resolveItem(entry.id);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                  >
                    <EntityTrigger
                      type="item"
                      id={resolved?.id || entry.id}
                      className="shrink-0"
                    >
                      <ItemIcon
                        item={resolved?.icon_url || entry.id}
                        size={24}
                        showTooltip={false}
                      />
                    </EntityTrigger>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[var(--text-primary)] truncate">
                        {isEn ? entry.name.en : resolved?.name || entry.name.vi}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">
                        {entry.role[language]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Explicit Anti-Shojin Warning */}
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-[8px] px-3 py-2 bg-[var(--tier-s-bg)] border border-[var(--tier-s)]/40"
            >
              <EntityTrigger
                type="item"
                id={avoidResolved?.id || SONA_GUIDE.avoidItem.id}
                className="shrink-0 mt-0.5"
              >
                <ItemIcon
                  item={avoidResolved?.icon_url || SONA_GUIDE.avoidItem.id}
                  size={24}
                  showTooltip={false}
                />
              </EntityTrigger>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--tier-s)]">
                  <AlertOctagon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                  <span>{t('collab_cheatsheet_anti_shojin_title')}</span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                  {t('collab_cheatsheet_anti_shojin_desc')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
