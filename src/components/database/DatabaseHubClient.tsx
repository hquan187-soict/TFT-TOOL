'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { StaticEntity, MetaComp } from '@/types/tft';
import { SetMechanicTable } from '@/lib/data/set-tables';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { OddsAndMechanicsTab } from './OddsAndMechanicsTab';
import { ChampionInspectorTab } from './ChampionInspectorTab';
import { ChampionDetailDrawer } from './ChampionDetailDrawer';
import { TraitsCodexTab } from './TraitsCodexTab';
import { ItemCodexTab } from './ItemCodexTab';
import { ItemDirectoryTab } from './ItemDirectoryTab';
import { AugmentDirectoryTab } from './AugmentDirectoryTab';
import { Set19SpecialsTab } from './Set19SpecialsTab';
import { Set19RewardsTab } from './Set19RewardsTab';
import {
  Percent,
  Users,
  Hexagon,
  Grid3X3,
  Database,
  Boxes,
  Gift,
  Sparkles,
  Sword,
} from 'lucide-react';

export type DatabaseTabKey = 'odds' | 'rewards' | 'items' | 'matrix' | 'champions' | 'traits' | 'augments' | 'specials';

interface DatabaseHubClientProps {
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  catalogItems: StaticEntity[];
  specialIcons: string[];
  catalogAugments: StaticEntity[];
  referenceVersion?: string;
  augments?: StaticEntity[];
  metaComps: MetaComp[];
  mechanicTables: SetMechanicTable[];
  activeSetId: string;
  isLiveDb: boolean;
}

function resolveTabParam(rawTab: string | null): DatabaseTabKey {
  if (!rawTab) return 'champions';
  const normalized = rawTab.trim().toLowerCase();
  if (normalized === 'items' || normalized === 'matrix' || normalized === 'augments') return normalized;
  if (normalized === 'champions' || normalized === 'unlocks') return 'champions';
  if (normalized === 'traits') return 'traits';
  if (normalized === 'specials') return 'specials';
  if (normalized === 'rewards') return 'rewards';
  return 'odds';
}

export const DatabaseHubClient: React.FC<DatabaseHubClientProps> = ({
  champions,
  traits,
  items,
  catalogItems,
  specialIcons,
  catalogAugments,
  referenceVersion,
  augments = [],
  metaComps,
  mechanicTables,
  activeSetId,
  isLiveDb,
}) => {
  const { language, t } = usePreferences();
  const searchParams = useSearchParams();
  const tooltipCtx = useOptionalEntityTooltip();
  const syncStaticData = tooltipCtx?.syncStaticData;

  const urlTab = useMemo(
    () => resolveTabParam(searchParams.get('tab')),
    [searchParams]
  );
  const urlQuery = searchParams.get('q') ?? '';
  const urlView = searchParams.get('view') ?? '';

  const [activeTab, setActiveTab] = useState<DatabaseTabKey>(urlTab);
  const [inspectedChampionId, setInspectedChampionId] = useState<string | null>(null);
  const [jumpedTraitFilter, setJumpedTraitFilter] = useState<string>('');

  const setNumber = activeSetId.replace(/\D/g, '') || activeSetId;

  // Sync URL query param changes (e.g., CommandPalette jumps) into activeTab
  useEffect(() => {
    setActiveTab(urlTab);
  }, [urlTab]);

  // Keep global singleton EntityTooltipContext populated with Set 19 fallback + live entities
  useEffect(() => {
    if (!syncStaticData) return;
    const combined = [...champions, ...traits, ...items, ...augments];
    if (combined.length > 0) {
      syncStaticData(combined);
    }
  }, [syncStaticData, champions, traits, items, augments]);

  const handleTabChange = useCallback((tab: DatabaseTabKey) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const nextUrl = tab === 'champions' ? '/database' : `/database?tab=${tab}`;
      window.history.pushState(null, '', nextUrl);
    }
  }, []);

  // Sorted playable champions (1g–7g) for Prev/Next drawer navigation
  const orderedChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => {
        if (a.cost !== b.cost) return a.cost - b.cost;
        if (language === 'en') {
          const aEn = a.name_en || a.mechanics?.name_en || a.name;
          const bEn = b.name_en || b.mechanics?.name_en || b.name;
          return aEn.localeCompare(bEn, 'en');
        }
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [champions, language]);

  const inspectedIndex = useMemo(() => {
    if (!inspectedChampionId) return -1;
    return orderedChampions.findIndex(
      (c) => c.id.toLowerCase() === inspectedChampionId.toLowerCase()
    );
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
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'champions',
      label: language === 'en' ? 'Champions' : 'Tướng',
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      id: 'items',
      label: language === 'en' ? 'Items' : 'Trang bị',
      icon: <Sword className="w-3.5 h-3.5" />,
    },
    {
      id: 'traits',
      label: language === 'en' ? 'Traits' : 'Tộc hệ',
      icon: <Hexagon className="w-3.5 h-3.5" />,
    },
    {
      id: 'augments',
      label: language === 'en' ? 'Augments' : 'Nâng cấp',
      icon: <Sparkles className="w-3.5 h-3.5" />,
    },
    {
      id: 'matrix',
      label: language === 'en' ? 'Recipes' : 'Ghép đồ',
      icon: <Grid3X3 className="w-3.5 h-3.5" />,
    },
    {
      id: 'odds',
      label: language === 'en' ? 'Odds' : 'Tỉ lệ roll',
      icon: <Percent className="w-3.5 h-3.5" />,
    },
    {
      id: 'rewards',
      label: language === 'en' ? 'Rewards' : 'Phần thưởng',
      icon: <Gift className="w-3.5 h-3.5" />,
    },
    {
      id: 'specials',
      label: language === 'en' ? 'Specials' : 'Cơ chế riêng',
      icon: <Boxes className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* ── Single-Row Header & Telemetry Status Strip (py-3) ── */}
      <div className="tactical-hatch border-b border-hairline px-2 py-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-headline text-[28px] sm:text-4xl leading-none font-bold text-on-surface">
              {t('db_title')}
            </h1>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-sm bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30">
              {t('db_set_badge', { set: setNumber })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
            <Database className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              {referenceVersion && ['champions', 'items', 'traits', 'augments'].includes(activeTab)
                ? `${referenceVersion} · ${language === 'en' ? 'Reference' : 'Bản đối chiếu'}`
                : activeTab === 'rewards'
                ? t('db_source_rewards')
                : isLiveDb
                ? t('db_source_live', { set: setNumber })
                : t('db_source_truth', { set: setNumber })}
            </span>
          </div>
        </div>
      </div>

      {/* ── Set 19 database tabs ── */}
      <div
        role="group"
        aria-label={t('db_tablist_aria', { set: setNumber })}
        className="flex flex-wrap gap-x-1 border-b border-hairline bg-surface-low px-2"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              aria-pressed={isActive}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex min-h-10 min-w-0 items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold leading-tight border-b-2 transition-colors ${
                isActive
                  ? 'bg-primary-container text-on-primary-container border-primary'
                  : 'bg-surface-low text-on-surface-muted border-transparent hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <span
                className={
                  isActive
                    ? 'text-[var(--accent-primary)] shrink-0'
                    : 'text-[var(--text-muted)] shrink-0'
                }
              >
                {tab.icon}
              </span>
              <span className="text-center md:text-left">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Active Tab Content ── */}
      <div className="min-w-0 tabular-nums">
        {activeTab === 'odds' && (
          <OddsAndMechanicsTab
            mechanicTables={mechanicTables}
            activeSetId={activeSetId}
            traits={traits}
            items={items}
            augments={augments}
            champions={orderedChampions}
            onInspectChampion={(id) => setInspectedChampionId(id)}
          />
        )}

        {activeTab === 'matrix' && (
          <ItemCodexTab
            staticItems={items}
            champions={orderedChampions}
            metaComps={metaComps}
            activeSetId={activeSetId}
            initialSearch={urlTab === 'matrix' ? urlQuery : ''}
            onInspectChampion={(id) => setInspectedChampionId(id)}
          />
        )}

        {activeTab === 'items' && (
          <ItemDirectoryTab items={catalogItems} initialSearch={urlQuery} onOpenMatrix={() => handleTabChange('matrix')} />
        )}
        {activeTab === 'augments' && <AugmentDirectoryTab augments={catalogAugments} initialSearch={urlQuery} />}

        {activeTab === 'champions' && (
          <ChampionInspectorTab
            champions={orderedChampions}
            traits={traits}
            metaComps={metaComps}
            staticItems={items}
            selectedChampionId={inspectedChampionId}
            onSelectChampion={setInspectedChampionId}
            initialTraitFilter={jumpedTraitFilter}
            initialSearch={urlTab === 'champions' ? urlQuery : ''}
            initialView={
              urlView === 'unlocks' || searchParams.get('tab')?.toLowerCase() === 'unlocks'
                ? 'unlockables'
                : undefined
            }
          />
        )}

        {activeTab === 'traits' && (
          <TraitsCodexTab
            traits={traits}
            champions={orderedChampions}
            augments={augments}
            activeSetId={activeSetId}
            initialSearch={urlTab === 'traits' ? urlQuery : ''}
            onInspectChampion={(id) => setInspectedChampionId(id)}
          />
        )}

        {activeTab === 'specials' && <Set19SpecialsTab entities={items} localIcons={specialIcons} />}
        {activeTab === 'rewards' && <Set19RewardsTab items={items} champions={orderedChampions} />}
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
