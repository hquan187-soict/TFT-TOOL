'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { StaticEntity, MetaComp } from '@/types/tft';
import { SetMechanicTable } from '@/lib/data/set-tables';
import { TFT18_CODEX_TRAITS } from '@/lib/data/tft18-codex';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { usePreferences } from '@/context/PreferencesContext';
import { OddsAndMechanicsTab } from './OddsAndMechanicsTab';
import { ChampionInspectorTab } from './ChampionInspectorTab';
import { ChampionDetailDrawer } from './ChampionDetailDrawer';
import { TraitsCodexTab } from './TraitsCodexTab';
import { ItemCodexTab } from './ItemCodexTab';
import {
  Percent,
  Users,
  Hexagon,
  Package,
  Database,
} from 'lucide-react';

export type DatabaseTabKey = 'odds' | 'champions' | 'traits' | 'items';

interface DatabaseHubClientProps {
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  augments?: StaticEntity[];
  metaComps: MetaComp[];
  mechanicTables: SetMechanicTable[];
  activeSetId: string;
  isLiveDb: boolean;
}

export const DatabaseHubClient: React.FC<DatabaseHubClientProps> = ({
  champions,
  traits,
  items,
  augments = [],
  metaComps,
  mechanicTables,
  activeSetId,
  isLiveDb,
}) => {
  const { t } = usePreferences();
  const [activeTab, setActiveTab] = useState<DatabaseTabKey>('odds');
  const [inspectedChampionId, setInspectedChampionId] = useState<string | null>(null);
  const [jumpedTraitFilter, setJumpedTraitFilter] = useState<string>('');

  const isSet19 = activeSetId.toUpperCase().includes('19');
  const setNumber = activeSetId.replace(/\D/g, '') || '19';

  // Read initial `?tab=` from URL if present on client mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as DatabaseTabKey | null;
    if (
      tabParam === 'odds' ||
      tabParam === 'champions' ||
      tabParam === 'traits' ||
      tabParam === 'items'
    ) {
      setActiveTab(tabParam);
    }
  }, []);

  const handleTabChange = useCallback((tab: DatabaseTabKey) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const nextUrl = tab === 'odds' ? '/database' : `/database?tab=${tab}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, []);

  // Sorted playable champions (1g–7g) for Prev/Next drawer navigation
  const orderedChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
  }, [champions]);

  const inspectedIndex = useMemo(() => {
    if (!inspectedChampionId) return -1;
    return orderedChampions.findIndex((c) => c.id === inspectedChampionId);
  }, [orderedChampions, inspectedChampionId]);

  const inspectedChampion =
    inspectedIndex >= 0 ? orderedChampions[inspectedIndex] : null;

  const handlePrevChampion = useCallback(() => {
    if (orderedChampions.length === 0 || inspectedIndex < 0) return;
    const prevIdx =
      (inspectedIndex - 1 + orderedChampions.length) % orderedChampions.length;
    setInspectedChampionId(orderedChampions[prevIdx].id);
  }, [orderedChampions, inspectedIndex]);

  const handleNextChampion = useCallback(() => {
    if (orderedChampions.length === 0 || inspectedIndex < 0) return;
    const nextIdx = (inspectedIndex + 1) % orderedChampions.length;
    setInspectedChampionId(orderedChampions[nextIdx].id);
  }, [orderedChampions, inspectedIndex]);

  const handleJumpToTrait = useCallback(
    (traitName: string) => {
      setInspectedChampionId(null);
      setJumpedTraitFilter(traitName);
      handleTabChange('champions');
    },
    [handleTabChange]
  );

  const TABS: Array<{
    id: DatabaseTabKey;
    labelKey:
      | 'db_tab_odds'
      | 'db_tab_champions'
      | 'db_tab_traits'
      | 'db_tab_items';
    badgeCount?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'odds',
      labelKey: 'db_tab_odds',
      icon: <Percent className="w-3.5 h-3.5" />,
    },
    {
      id: 'champions',
      labelKey: 'db_tab_champions',
      badgeCount: orderedChampions.length,
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      id: 'traits',
      labelKey: 'db_tab_traits',
      badgeCount: isSet19
        ? Math.max(traits.length, SET19_TRAITS.length)
        : TFT18_CODEX_TRAITS.length,
      icon: <Hexagon className="w-3.5 h-3.5" />,
    },
    {
      id: 'items',
      labelKey: 'db_tab_items',
      icon: <Package className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* ── Single-Row Header & Telemetry Status Strip (py-3) ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('db_title')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            {t('db_subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
            <Database className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              {isLiveDb ? `CDragon & Supabase · Mùa ${setNumber}` : `CDragon · Mùa ${setNumber}`}
            </span>
          </div>
        </div>
      </div>

      {/* ── 4-Tab Navigation Bar ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[var(--border-subtle)]">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap border transition-colors ${
                isActive
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35'
                  : 'bg-transparent text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] hover:border-[var(--border-subtle)]'
              }`}
            >
              <span className={isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>
                {tab.icon}
              </span>
              <span>{t(tab.labelKey)}</span>
              {tab.badgeCount !== undefined && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-slot)] text-[var(--text-muted)]'
                  }`}
                >
                  {tab.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Active Tab Content ── */}
      <div>
        {activeTab === 'odds' && (
          <OddsAndMechanicsTab
            mechanicTables={mechanicTables}
            activeSetId={activeSetId}
            traits={traits}
            items={items}
            augments={augments}
          />
        )}

        {activeTab === 'champions' && (
          <ChampionInspectorTab
            champions={orderedChampions}
            metaComps={metaComps}
            staticItems={items}
            selectedChampionId={inspectedChampionId}
            onSelectChampion={setInspectedChampionId}
            initialTraitFilter={jumpedTraitFilter}
          />
        )}

        {activeTab === 'traits' && (
          <TraitsCodexTab
            traits={traits}
            champions={orderedChampions}
            activeSetId={activeSetId}
            onInspectChampion={(id) => setInspectedChampionId(id)}
          />
        )}

        {activeTab === 'items' && (
          <ItemCodexTab
            staticItems={items}
            champions={orderedChampions}
            metaComps={metaComps}
            onInspectChampion={(id) => setInspectedChampionId(id)}
          />
        )}
      </div>

      {/* ── Universal Slide-Over Deep Champion Inspector Drawer ── */}
      <ChampionDetailDrawer
        champion={inspectedChampion}
        metaComps={metaComps}
        staticItems={items}
        onClose={() => setInspectedChampionId(null)}
        onPrev={orderedChampions.length > 1 ? handlePrevChampion : undefined}
        onNext={orderedChampions.length > 1 ? handleNextChampion : undefined}
        onSelectTrait={handleJumpToTrait}
      />
    </div>
  );
};
