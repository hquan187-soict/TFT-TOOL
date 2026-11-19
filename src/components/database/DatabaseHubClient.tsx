'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { StaticEntity, MetaComp } from '@/types/tft';
import { SetMechanicTable } from '@/lib/data/set-tables';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { OddsAndMechanicsTab } from './OddsAndMechanicsTab';
import { ChampionInspectorTab } from './ChampionInspectorTab';
import { ChampionDetailDrawer } from './ChampionDetailDrawer';
import { TraitsCodexTab } from './TraitsCodexTab';
import { ItemCodexTab } from './ItemCodexTab';
import {
  Percent,
  Users,
  Hexagon,
  Grid3X3,
  Database,
} from 'lucide-react';

export type DatabaseTabKey = 'odds' | 'matrix' | 'champions' | 'traits';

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

function resolveTabParam(rawTab: string | null): DatabaseTabKey {
  if (!rawTab) return 'odds';
  const normalized = rawTab.trim().toLowerCase();
  if (normalized === 'items' || normalized === 'matrix') return 'matrix';
  if (normalized === 'champions') return 'champions';
  if (normalized === 'traits') return 'traits';
  return 'odds';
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

  const setNumber = activeSetId.replace(/\D/g, '') || '19';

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

  const traitBadgeCount = useMemo(
    () => Math.max(traits.length, SET19_TRAITS.length),
    [traits.length]
  );

  const TABS: Array<{
    id: DatabaseTabKey;
    label: string;
    badgeCount?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'odds',
      label:
        language === 'en'
          ? 'Roll Odds, Pools & Level 11'
          : 'Tỉ Lệ Roll, Bể Tướng & Cấp 11',
      icon: <Percent className="w-3.5 h-3.5" />,
    },
    {
      id: 'matrix',
      label:
        language === 'en'
          ? '10×10 Item & Emblem Matrix (Set 19)'
          : 'Ma Trận Ghép Đồ & Ấn 10×10 (Mùa 19)',
      icon: <Grid3X3 className="w-3.5 h-3.5" />,
    },
    {
      id: 'champions',
      label:
        language === 'en'
          ? '36 Unlockables & 94 Champions'
          : 'Cẩm Nang 36 Tướng Mở Khóa & Bách Khoa 94 Tướng',
      badgeCount: orderedChampions.length,
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      id: 'traits',
      label:
        language === 'en'
          ? '47 Traits, 5 Prismatic Quests & Band Rewards'
          : '47 Tộc Hệ, 5 Nhiệm Vụ Kim Cương & Quà Tặng Đặc Biệt',
      badgeCount: traitBadgeCount,
      icon: <Hexagon className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* ── Single-Row Header & Telemetry Status Strip (py-3) ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">
              {t('db_title')}
            </h1>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30">
              Mùa {setNumber} · Nhạc Hội Muôn Màu
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
            {language === 'en'
              ? 'Lv1–Lv11 roll odds, Set 19 pool counts, 10×10 craft matrix, 36 unlockables, 47 traits & 5 prismatic quests.'
              : 'Tỉ lệ roll Cấp 1–11, bể tướng 94 đơn vị (1g–7g), ma trận ghép đồ 10×10, 36 tướng mở khóa & 47 tộc/hệ Mùa 19.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
            <Database className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              {isLiveDb
                ? `CDragon & Supabase · Mùa ${setNumber}`
                : `CDragon Ground Truth · Mùa ${setNumber}`}
            </span>
          </div>
        </div>
      </div>

      {/* ── 4 Set 19 Visual Tabs Navigation Bar ── */}
      <div
        role="tablist"
        aria-label="Danh mục tra cứu Mùa 19"
        className="flex items-center gap-1.5 overflow-x-auto pb-1.5 border-b border-[var(--border-subtle)]"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap border transition-colors ${
                isActive
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-transparent text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] hover:border-[var(--border-subtle)]'
              }`}
            >
              <span
                className={
                  isActive
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)]'
                }
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {tab.badgeCount !== undefined && (
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded tabular-nums ${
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

        {activeTab === 'champions' && (
          <ChampionInspectorTab
            champions={orderedChampions}
            metaComps={metaComps}
            staticItems={items}
            selectedChampionId={inspectedChampionId}
            onSelectChampion={setInspectedChampionId}
            initialTraitFilter={jumpedTraitFilter}
            initialSearch={urlTab === 'champions' ? urlQuery : ''}
            initialView={urlView === 'unlocks' ? 'unlockables' : undefined}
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
