'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, Pin, X } from 'lucide-react';
import { EntityTelemetry, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { PinnedCompsWidget } from '@/components/wings/PinnedCompsWidget';
import { UnlockGuideWidget } from '@/components/wings/UnlockGuideWidget';
import { HoverItemMatrixWidget } from '@/components/wings/HoverItemMatrixWidget';
import { QuickAugmentTierWidget } from '@/components/wings/QuickAugmentTierWidget';
import { QuickRollOddsWidget } from '@/components/wings/QuickRollOddsWidget';

export interface UtilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
}

type DrawerTab = 'pinned' | 'tools';

export const UtilityDrawer: React.FC<UtilityDrawerProps> = ({
  isOpen,
  onClose,
  staticEntities = [],
  entityTelemetry = [],
}) => {
  const { language, t } = usePreferences();
  const { pinnedComps, isMounted } = usePinnedComps();
  const [activeTab, setActiveTab] = useState<DrawerTab>('pinned');

  if (!isOpen) return null;

  const pinnedCount = isMounted ? pinnedComps.length : 0;

  return (
    <div
      id="utility-drawer"
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={language === 'en' ? 'Quick Tactical Utilities' : 'Tiện Ích Nhanh'}
    >
      {/* Solid dark scrim (no blur) */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60"
        aria-hidden="true"
      />

      {/* Slide-over HUD Panel */}
      <aside className="relative z-10 h-full w-[420px] max-w-[94vw] bg-[var(--bg-surface)] border-l border-[var(--border-strong)] safe-area-drawer flex flex-col">
        {/* Drawer Header */}
        <div className="px-4 h-14 border-b border-[var(--divider-hairline)] bg-[var(--bg-slot)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)] shrink-0">
              HUD //
            </span>
            <h2 className="font-headline text-[18px] font-semibold text-[var(--text-primary)] truncate">
              {language === 'en' ? 'Quick Utilities' : 'Tiện Ích Nhanh'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close')}
            className="w-8 h-8 rounded-[2px] inline-flex items-center justify-center bg-[var(--bg-container)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-100"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* 2-Tab Bar: Pinned & Unlocks vs Items, Augments & Roll Odds */}
        <div
          role="tablist"
          aria-label={language === 'en' ? 'Utility sections' : 'Nhóm tiện ích'}
          className="grid grid-cols-2 border-b border-[var(--divider-hairline)] bg-[var(--bg-page)] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pinned'}
            onClick={() => setActiveTab('pinned')}
            className={`h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 transition-colors duration-100 ${
              activeTab === 'pinned'
                ? 'border-[var(--accent-solid)] text-[var(--text-primary)] bg-[var(--bg-surface)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>{language === 'en' ? 'Pinned & Unlocks' : 'Ghim & Mở Khóa'}</span>
            <span className="font-mono text-[10px] px-1 bg-[var(--bg-container)] border border-[var(--border-subtle)] tabular-nums">
              {pinnedCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tools'}
            onClick={() => setActiveTab('tools')}
            className={`h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 transition-colors duration-100 ${
              activeTab === 'tools'
                ? 'border-[var(--accent-solid)] text-[var(--text-primary)] bg-[var(--bg-surface)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>{language === 'en' ? 'Items, Augs & Roll' : 'Đồ · Lõi · Roll'}</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'pinned' ? (
            <>
              <PinnedCompsWidget />
              <div className="h-px bg-[var(--divider-hairline)]" role="separator" />
              <UnlockGuideWidget />
            </>
          ) : (
            <>
              <HoverItemMatrixWidget staticEntities={staticEntities} inDrawer />
              <QuickAugmentTierWidget
                staticEntities={staticEntities}
                entityTelemetry={entityTelemetry}
                inDrawer
              />
              <QuickRollOddsWidget />
            </>
          )}

          {/* Quick Reference Links */}
          <div className="pt-3 border-t border-[var(--divider-hairline)] space-y-1.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {language === 'en' ? 'Quick Reference' : 'Công cụ tra cứu'}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                {
                  href: '/database?tab=unlocks',
                  label: language === 'en' ? 'Set 19 Unlock Conditions' : 'Hướng Dẫn Mở Khóa Mùa 19',
                },
                {
                  href: '/items',
                  label: language === 'en' ? 'Item Crafting Matrix' : 'Bảng Ghép Trang Bị',
                },
                {
                  href: '/tier-list?tab=augments',
                  label: language === 'en' ? 'Augment Tier Rankings' : 'Xếp Hạng Lõi Nâng Cấp',
                },
                {
                  href: '/database?tab=odds',
                  label: language === 'en' ? 'Shop Roll Odds by Level' : 'Tỉ Lệ Roll Theo Cấp',
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className="px-3 py-2 rounded-[2px] bg-[var(--bg-container)] border border-[var(--border-subtle)] hover:border-[var(--accent-solid)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between transition-colors duration-100"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default UtilityDrawer;
