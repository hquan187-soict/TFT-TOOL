'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, Pin, X } from 'lucide-react';
import { floatingTools, type FloatingTool } from './FloatingToolLauncher';
import { Tabs } from '@/components/ui/Tabs';
import { EntityTelemetry, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { ACTIVE_SET_DIGITS } from '@/lib/config/set';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { PinnedCompsWidget } from '@/components/wings/PinnedCompsWidget';
import { UnlockGuideWidget } from '@/components/wings/UnlockGuideWidget';
import { HoverItemMatrixWidget } from '@/components/wings/HoverItemMatrixWidget';
import { QuickAugmentTierWidget } from '@/components/wings/QuickAugmentTierWidget';
import { QuickRollOddsWidget } from '@/components/wings/QuickRollOddsWidget';

export interface UtilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTool: (tool: FloatingTool) => void;
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
}

type DrawerTab = 'pinned' | 'tools';

export const UtilityDrawer: React.FC<UtilityDrawerProps> = ({
  isOpen,
  onClose,
  onOpenTool,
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
      className="fixed inset-0 z-[95] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={language === 'en' ? 'Quick utilities' : 'Tiện ích nhanh'}
    >
      {/* Solid dark scrim (no blur) */}
      <div
        onClick={onClose}
        className="fixed inset-0 station-scrim"
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 h-full station-tools w-full md:w-[420px] overflow-hidden bg-[var(--bg-surface)] md:border-l-2 border-[var(--border-strong)] md:rounded-l-lg safe-area-drawer flex flex-col">
        {/* Drawer Header */}
        <div className="px-4 h-14 border-b border-[var(--divider-hairline)] bg-[var(--route-tint)] flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-title text-[var(--route-text)]">
            {language === 'en' ? 'Quick utilities' : 'Tiện ích nhanh'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close')}
            className="station-target rounded-md inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-container)] transition-colors duration-[120ms]"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1 p-1 md:hidden">
          {floatingTools.map(({ id, icon: Icon, ...labels }) => (
            <button key={id} type="button" onClick={() => onOpenTool(id)}
              className="flex flex-col items-center gap-1 py-1 text-caption font-bold text-[var(--route-text)]">
              <Icon size={16} aria-hidden />
              {labels[language]}
            </button>
          ))}
        </div>

        {/* 2-Tab Bar: Pinned & Unlocks vs Items, Augments & Roll Odds */}
        <Tabs<DrawerTab>
          ariaLabel={language === 'en' ? 'Utility sections' : 'Nhóm tiện ích'}
          items={[
            {
              value: 'pinned',
              label: (
                <>
                  <Pin className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  {language === 'en' ? 'Pinned & unlocks' : 'Ghim & mở khóa'}
                </>
              ),
              meta: pinnedCount,
            },
            {
              value: 'tools',
              label: (
                <>
                  <Layers className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  {language === 'en' ? 'Items, augments & roll' : 'Đồ · Lõi · Roll'}
                </>
              ),
            },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          fill
          className="border-b border-[var(--divider-hairline)] bg-[var(--bg-page)] shrink-0"
        />

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-4">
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
            <h3 className="text-label font-semibold text-[var(--text-muted)]">
              {language === 'en' ? 'Reference pages' : 'Trang tra cứu'}
            </h3>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                {
                  href: '/database?tab=unlocks',
                  label: language === 'en' ? `Set ${ACTIVE_SET_DIGITS} unlock conditions` : `Điều kiện mở khóa Mùa ${ACTIVE_SET_DIGITS}`,
                },
                {
                  href: '/items',
                  label: language === 'en' ? 'Item crafting matrix' : 'Bảng ghép trang bị',
                },
                {
                  href: '/tier-list?tab=augments',
                  label: language === 'en' ? 'Augment tier list' : 'Tier lõi nâng cấp',
                },
                {
                  href: '/database?tab=odds',
                  label: language === 'en' ? 'Shop odds by level' : 'Tỉ lệ roll theo cấp',
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className="px-3 py-2 rounded-md bg-[var(--bg-container)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] text-body-sm font-medium text-[var(--text-primary)] flex items-center justify-between transition-colors duration-[120ms]"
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
