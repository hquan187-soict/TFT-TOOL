'use client';

import React, { useEffect, useState } from 'react';
import { EntityTelemetry, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import {
  HoverItemMatrixWidget,
  loadClientStaticEntities,
} from './HoverItemMatrixWidget';
import { QuickAugmentTierWidget } from './QuickAugmentTierWidget';
import { QuickRollOddsWidget } from './QuickRollOddsWidget';
import { PanelRightClose } from 'lucide-react';

export interface RightWingProps {
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
  className?: string;
  onCollapse?: () => void;
  showCollapseButton?: boolean;
  inDrawer?: boolean;
}

export const RightWing: React.FC<RightWingProps> = ({
  staticEntities,
  entityTelemetry,
  className = '',
  onCollapse,
  showCollapseButton = false,
  inDrawer = false,
}) => {
  const { t } = usePreferences();
  const [fallbackEntities, setFallbackEntities] = useState<StaticEntity[]>([]);

  const hasPropEntities = Boolean(staticEntities && staticEntities.length > 0);

  useEffect(() => {
    if (hasPropEntities) return;
    let active = true;
    loadClientStaticEntities().then((rows) => {
      if (active && rows.length > 0) {
        setFallbackEntities(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [hasPropEntities]);

  const resolvedStaticEntities = hasPropEntities
    ? staticEntities
    : fallbackEntities;

  return (
    <aside
      aria-label={t('wing_right_title')}
      className={`flex flex-col gap-2.5 ${className}`}
    >
      {/* Compact Wing Header (hidden when rendered inside AppShell drawer header) */}
      {!inDrawer && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-caption font-bold text-[var(--text-secondary)] tracking-tight truncate">
            {t('wing_right_title')}
          </span>
          {showCollapseButton && onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title={t('wing_collapse')}
              aria-label={t('wing_collapse')}
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition-colors shrink-0"
            >
              <PanelRightClose className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      )}

      {/* W2: 10-Piece Hover Item Matrix */}
      <HoverItemMatrixWidget
        staticEntities={resolvedStaticEntities}
        inDrawer={inDrawer}
      />

      {/* W3: Quick Augment & Wisp Tier Search */}
      <QuickAugmentTierWidget
        staticEntities={resolvedStaticEntities}
        entityTelemetry={entityTelemetry}
        inDrawer={inDrawer}
      />

      {/* W4: Quick Roll Odds & Pool Sizes */}
      <QuickRollOddsWidget />
    </aside>
  );
};
