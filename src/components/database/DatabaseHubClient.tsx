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
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs, type TabItem } from '@/components/ui/Tabs';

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

  const TABS: TabItem<DatabaseTabKey>[] = [
    {
      value: 'champions',
      label: language === 'en' ? 'Champions' : 'Tướng',
    },
    {
      value: 'items',
      label: language === 'en' ? 'Items' : 'Trang bị',
    },
    {
      value: 'traits',
      label: language === 'en' ? 'Traits' : 'Tộc hệ',
    },
    {
      value: 'augments',
      label: language === 'en' ? 'Augments' : 'Nâng cấp',
    },
    {
      value: 'matrix',
      label: language === 'en' ? 'Recipes' : 'Ghép đồ',
    },
    {
      value: 'odds',
      label: language === 'en' ? 'Odds' : 'Tỉ lệ roll',
    },
    {
      value: 'rewards',
      label: language === 'en' ? 'Rewards' : 'Phần thưởng',
    },
    {
      value: 'specials',
      label: language === 'en' ? 'Specials' : 'Cơ chế riêng',
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('db_title')}
        meta={`${t('db_set_badge', { set: setNumber })} · ${
          referenceVersion && ['champions', 'items', 'traits', 'augments'].includes(activeTab)
            ? `${referenceVersion} · ${language === 'en' ? 'Reference' : 'Bản đối chiếu'}`
            : activeTab === 'rewards'
            ? t('db_source_rewards')
            : isLiveDb
            ? t('db_source_live', { set: setNumber })
            : t('db_source_truth', { set: setNumber })
        }`}
      />

      <Tabs
        ariaLabel={t('db_tablist_aria', { set: setNumber })}
        items={TABS}
        value={activeTab}
        onChange={handleTabChange}
        className="border-b border-hairline"
      />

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
