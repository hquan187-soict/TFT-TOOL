'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import {
  SHOP_ROLLING_ODDS,
  CHAMPION_POOL_SIZES,
  PASSIVE_GOLD_TABLE,
  INTEREST_GOLD_TABLE,
  STREAK_GOLD_TABLE,
  STAGE_STRUCTURE_TABLE,
  SetMechanicTable,
} from '@/lib/data/set-tables';
import {
  SET19_AUGMENTS,
  SET19_CHAMPIONS,
} from '@/lib/adapters/set19-ground-truth';
import { usePreferences } from '@/context/PreferencesContext';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost, StaticEntity } from '@/types/tft';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  Percent,
  Layers,
  Coins,
  Calendar,
  Sparkles,
  Hexagon,
  Search,
  X,
  Info,
  AlertTriangle,
  Lock,
} from 'lucide-react';

interface OddsAndMechanicsTabProps {
  mechanicTables: SetMechanicTable[];
  activeSetId: string;
  traits?: StaticEntity[];
  items?: StaticEntity[];
  augments?: StaticEntity[];
  champions?: StaticEntity[];
  onInspectChampion?: (championId: string) => void;
}

const COST_TIERS: ChampionCost[] = [1, 2, 3, 4, 5];

const SET19_POOL_COUNTS_BY_COST: Record<number, number> = {
  1: 15,
  2: 18,
  3: 16,
  4: 22,
  5: 19,
  7: 4,
};

interface AugmentStageOddsRow {
  stage: '2-1' | '3-2' | '4-2';
  slotLabelVi: string;
  slotLabelEn: string;
  silverPct: number;
  goldPct: number;
  prismaticPct: number;
  set19ScheduleVi: string;
  set19ScheduleEn: string;
}

const AUGMENT_RARITY_STAGE_ODDS: AugmentStageOddsRow[] = [
  {
    stage: '2-1',
    slotLabelVi: 'Lõi #1 (Đầu Trận)',
    slotLabelEn: 'Augment #1 (Early)',
    silverPct: 26,
    goldPct: 64,
    prismaticPct: 10,
    set19ScheduleVi: 'Xuất hiện 6 Lõi Anh Hùng (Vàng) & Nhiệm Vụ Kim Cương khởi đầu',
    set19ScheduleEn: '6 Hero Augments (Gold) & opening Prismatic Quests can appear here',
  },
  {
    stage: '3-2',
    slotLabelVi: 'Lõi #2 (Giữa Trận)',
    slotLabelEn: 'Augment #2 (Mid)',
    silverPct: 32,
    goldPct: 48,
    prismaticPct: 20,
    set19ScheduleVi: 'Điều chỉnh khung Tộc/Hệ; Nhiệm Vụ Kim Cương có thể xuất hiện',
    set19ScheduleEn: 'Trait/direction pivot point; Prismatic Quests can still offer',
  },
  {
    stage: '4-2',
    slotLabelVi: 'Lõi #3 (Cuối Trận)',
    slotLabelEn: 'Augment #3 (Late)',
    silverPct: 6,
    goldPct: 74,
    prismaticPct: 20,
    set19ScheduleVi: 'Chốt sức mạnh đội hình Lv8/Lv9 hoặc đẩy mốc Kim Cương',
    set19ScheduleEn: 'Final Lv8/Lv9 combat spike or Prismatic trait completion',
  },
];

type AugmentFilterMode = 'all' | 'quest' | 'hero' | 'prismatic' | 'gold' | 'silver';

const SET19_AUGMENT_BY_ID = new Map(
  SET19_AUGMENTS.map((a) => [a.id.toLowerCase(), a])
);

function extractEntityDescriptionVi(entity: StaticEntity): string {
  const mech = entity.mechanics as unknown as Record<string, unknown> | undefined;
  const descFromMech =
    typeof mech?.desc_vi === 'string'
      ? mech.desc_vi
      : typeof mech?.descriptionVi === 'string'
      ? mech.descriptionVi
      : '';
  const raw = descFromMech || entity.stats?.descriptionVi || '';
  if (!raw || /[@{}<>]|%i:|TFTUnitProperty/i.test(raw)) return '';
  return raw.trim();
}

function extractEntityDescriptionEn(entity: StaticEntity): string {
  const mech = entity.mechanics as unknown as Record<string, unknown> | undefined;
  const descFromMech =
    typeof mech?.desc_en === 'string'
      ? mech.desc_en
      : typeof mech?.descriptionEn === 'string'
      ? mech.descriptionEn
      : '';
  const raw = descFromMech || entity.stats?.descriptionEn || '';
  if (!raw || /[@{}<>]|%i:|TFTUnitProperty/i.test(raw)) return '';
  return raw.trim();
}

function AugmentCardIcon({ url, name }: { url: string; name: string }) {
  const [err, setErr] = useState(false);
  return (
    <div className="w-9 h-9 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center shrink-0 overflow-hidden">
      {!err && url && !url.includes('placeholder') && !/\.(tex|dds)$/i.test(url) ? (
        <Image
          src={url}
          alt={name}
          width={32}
          height={32}
          className="w-8 h-8 object-cover rounded-xs"
          unoptimized
          onError={() => setErr(true)}
        />
      ) : (
        <Hexagon className="w-4 h-4 text-[var(--accent-primary)]" />
      )}
    </div>
  );
}

function ExodiaUnitThumb({
  id,
  name,
  iconUrl,
  slotsRequired,
  slotLabel,
  onClick,
}: {
  id: string;
  name: string;
  iconUrl: string;
  slotsRequired?: number;
  slotLabel: string;
  tooltip?: string;
  onClick?: () => void;
}) {
  const [err, setErr] = useState(false);
  const borderColor = getCostBorderColor(7);

  return (
    <EntityTrigger type="unit" id={id} focusable={false} className="block w-full">
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
        className="w-full flex items-center gap-1.5 px-2 py-1 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--cost-7)] surface-interactive text-left cursor-pointer"
      >
        <span
          className="relative w-7 h-7 rounded-[6px] overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border cost-7-prismatic inline-flex"
          style={{ border: `2px solid ${borderColor}` }}
        >
          {!err && iconUrl ? (
            <Image
              src={iconUrl}
              alt={name}
              width={28}
              height={28}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setErr(true)}
            />
          ) : (
            <span
              className="w-full h-full flex items-center justify-center text-[9px] font-black"
              style={{ color: borderColor }}
            >
              {name.slice(0, 2)}
            </span>
          )}
        </span>
        <span className="min-w-0 leading-tight block">
          <span className="flex items-center gap-1 text-[11px] font-bold text-[var(--text-primary)]">
            <Lock className="w-2.5 h-2.5 shrink-0 text-[var(--cost-7)]" strokeWidth={2.4} aria-hidden="true" />
            <span className="truncate">{name}</span>
          </span>
          <span className="block text-[9px] font-mono tabular-nums text-[var(--cost-7)]">
            7g{slotsRequired === 2 ? ` · [${slotLabel}]` : ''}
          </span>
        </span>
      </div>
    </EntityTrigger>
  );
}

export const OddsAndMechanicsTab: React.FC<OddsAndMechanicsTabProps> = ({
  activeSetId,
  augments = [],
  champions = [],
  onInspectChampion,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const setNumber = activeSetId.replace(/\D/g, '') || '19';

  const [focusedCost, setFocusedCost] = useState<ChampionCost | 0>(0);
  const [augFilter, setAugFilter] = useState<AugmentFilterMode>('all');
  const [augSearch, setAugSearch] = useState('');

  const set19CountByCost = useMemo(() => {
    const counts = new Map<number, number>();
    const source = champions.length >= 90 ? champions : SET19_CHAMPIONS;
    for (const c of source) {
      counts.set(c.cost, (counts.get(c.cost) ?? 0) + 1);
    }
    return counts;
  }, [champions]);

  const sevenCostUnits = useMemo(() => {
    const byId = new Map(champions.map((c) => [c.id.toLowerCase(), c]));
    return SET19_CHAMPIONS.filter((c) => c.cost === 7).map((c) => {
      const live = byId.get(c.id.toLowerCase());
      return {
        id: live?.id || c.id,
        name: live?.name || c.name,
        nameEn: live?.name_en || live?.mechanics?.name_en || c.nameEn,
        iconUrl: live?.icon_url || c.icon,
        slotsRequired: c.slotsRequired ?? 1,
      };
    });
  }, [champions]);

  const heroAugments = useMemo(
    () => SET19_AUGMENTS.filter((a) => a.isHeroAugment),
    []
  );

  const prismaticQuestAugments = useMemo(
    () => SET19_AUGMENTS.filter((a) => a.isPrismaticQuest),
    []
  );

  const cleanAugments = useMemo(() => {
    const seen = new Set<string>();
    const seenIds = new Set<string>();
    const list: Array<{
      id: string;
      nameVi: string;
      nameEn?: string;
      iconUrl: string;
      descVi: string;
      descEn: string;
      rarity: 'silver' | 'gold' | 'prismatic';
      isPrismaticQuest: boolean;
      isHeroAugment: boolean;
    }> = [];

    const mergedSource: StaticEntity[] = [...augments];
    const existingIds = new Set(augments.map((a) => a.id.toLowerCase()));
    for (const sAug of SET19_AUGMENTS) {
      if (!existingIds.has(sAug.id.toLowerCase())) {
        mergedSource.push({
          id: sAug.id,
          set_id: 'TFT19',
          entity_type: 'augment',
          name: sAug.name,
          name_en: sAug.nameEn,
          icon_url: sAug.iconUrl,
          cost: 0,
          traits: [],
          stats: {
            descriptionVi: sAug.descriptionVi,
            descriptionEn: sAug.descriptionEn,
          },
          mechanics: {
            type: 'standard',
            name_en: sAug.nameEn,
            desc_vi: sAug.descriptionVi,
            desc_en: sAug.descriptionEn,
            rarity: sAug.tier,
            stage_tags: [sAug.tier],
            ...(sAug.isPrismaticQuest ? { is_prismatic_quest: true } : {}),
            ...(sAug.isHeroAugment ? { is_hero_augment: true } : {}),
          },
        });
      }
    }

    for (const aug of mergedSource) {
      const idLower = (aug.id || '').trim().toLowerCase();
      if (!idLower || /^(?:da_|tft18_)/i.test(idLower) || /_item$/i.test(idLower)) {
        continue;
      }
      if (seenIds.has(idLower)) continue;

      const nameVi = (aug.name || '').trim();
      if (
        !nameVi ||
        nameVi.toLowerCase() === 'null' ||
        nameVi.toLowerCase().startsWith('tft_') ||
        /[@{}<>]/.test(nameVi)
      ) {
        continue;
      }

      const fallbackAug = SET19_AUGMENT_BY_ID.get(idLower);
      const descVi = extractEntityDescriptionVi(aug) || fallbackAug?.descriptionVi || '';
      const descEn = extractEntityDescriptionEn(aug) || fallbackAug?.descriptionEn || '';
      const dedupKey = `${nameVi.toLowerCase()}::${descVi.slice(0, 40).toLowerCase()}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      seenIds.add(idLower);

      const mech = aug.mechanics as unknown as Record<string, unknown> | undefined;
      const nameEn =
        typeof aug.name_en === 'string' && aug.name_en.trim()
          ? aug.name_en.trim()
          : typeof mech?.name_en === 'string' && mech.name_en.trim()
          ? mech.name_en.trim()
          : fallbackAug?.nameEn;
      const rawRarity =
        typeof mech?.rarity === 'string' ? mech.rarity : fallbackAug?.tier || 'gold';
      const rarity: 'silver' | 'gold' | 'prismatic' =
        rawRarity === 'prismatic' || rawRarity === 'silver' ? rawRarity : 'gold';

      list.push({
        id: aug.id,
        nameVi,
        nameEn,
        iconUrl: aug.icon_url,
        descVi,
        descEn,
        rarity,
        isPrismaticQuest: Boolean(
          mech?.is_prismatic_quest || mech?.isPrismaticQuest || fallbackAug?.isPrismaticQuest
        ),
        isHeroAugment: Boolean(
          mech?.is_hero_augment || mech?.isHeroAugment || fallbackAug?.isHeroAugment
        ),
      });
    }

    return list.sort((a, b) => {
      const aPriority = a.isPrismaticQuest ? 3 : a.isHeroAugment ? 2 : a.id.startsWith('TFT19_') ? 1 : 0;
      const bPriority = b.isPrismaticQuest ? 3 : b.isHeroAugment ? 2 : b.id.startsWith('TFT19_') ? 1 : 0;
      if (aPriority !== bPriority) return bPriority - aPriority;
      if (isEn) {
        return (a.nameEn || a.nameVi).localeCompare(b.nameEn || b.nameVi, 'en');
      }
      return a.nameVi.localeCompare(b.nameVi, 'vi');
    });
  }, [augments, isEn]);

  const filteredAugments = useMemo(() => {
    const q = augSearch.trim().toLowerCase();
    return cleanAugments
      .filter((a) => {
        if (augFilter === 'quest' && !a.isPrismaticQuest) return false;
        if (augFilter === 'hero' && !a.isHeroAugment) return false;
        if (augFilter === 'prismatic' && a.rarity !== 'prismatic') return false;
        if (augFilter === 'gold' && a.rarity !== 'gold') return false;
        if (augFilter === 'silver' && a.rarity !== 'silver') return false;
        if (!q) return true;
        return (
          a.nameVi.toLowerCase().includes(q) ||
          (a.nameEn || '').toLowerCase().includes(q) ||
          a.descVi.toLowerCase().includes(q) ||
          a.descEn.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [cleanAugments, augFilter, augSearch]);

  return (
    <div className="space-y-5">
      {/* ── SECTION 1: SHOP ROLLING ODDS (LEVEL 1–11) & CHAMPION POOL SIZES (1g–7g) ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Shop Rolling Odds Matrix (8 cols on xl) */}
        <div id="roll-calculator" className="xl:col-span-8 min-w-0 surface-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  {t('db_odds_title')}
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {t('db_odds_subtitle')}
                </p>
              </div>
            </div>

            {/* Cost Focus Pills */}
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setFocusedCost(0)}
                className={`px-2 py-1 rounded-[6px] text-[10px] font-bold border transition-colors ${
                  focusedCost === 0
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t('filter_all')}
              </button>
              {COST_TIERS.map((cost) => {
                const color = getCostBorderColor(cost);
                const isSelected = focusedCost === cost;
                return (
                  <button
                    key={cost}
                    type="button"
                    onClick={() => setFocusedCost(isSelected ? 0 : cost)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-[6px] text-[10px] font-bold border transition-colors tabular-nums ${
                      isSelected
                        ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)] border-[var(--border-strong)]'
                        : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span>{cost}g</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-slot)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2 px-1.5 whitespace-nowrap">{t('db_odds_col_level')}</th>
                  <th className="py-2 px-1 text-right leading-tight">{t('db_odds_col_next_xp')}</th>
                  <th className="py-2 px-1 text-right leading-tight">{t('db_odds_col_total_xp')}</th>
                  {COST_TIERS.map((cost) => {
                    const color = getCostBorderColor(cost);
                    return (
                      <th key={cost} className="py-2 px-1 xl:px-1.5 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="2xl:hidden" style={{ color }}>{cost}g</span>
                          <span className="hidden 2xl:inline" style={{ color }}>
                            {t('db_odds_col_cost', { cost })}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-2 px-2 leading-tight">{t('db_odds_col_notes')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {SHOP_ROLLING_ODDS.map((row) => {
                  const isLevel11 = row.level === 11;
                  const isFocusedPeak =
                    focusedCost > 0 && row.highlightCost === focusedCost;
                  const rollTag = isEn
                    ? row.rollTagEn || row.rollTagVi
                    : row.rollTagVi;

                  return (
                    <tr
                      key={row.level}
                      className={`transition-colors ${
                        isLevel11
                          ? 'bg-[var(--accent-subtle)]'
                          : isFocusedPeak
                          ? 'bg-[var(--accent-subtle)]/70'
                          : 'hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <td className="py-2 px-1.5 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span
                            className={`inline-flex items-center justify-center w-10 py-0.5 rounded-[6px] font-mono font-bold text-[11px] tabular-nums border ${
                              isLevel11
                                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                                : 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                            }`}
                          >
                            {t('db_odds_level_prefix', { level: row.level })}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-1 text-right font-mono tabular-nums text-[10.5px] text-[var(--text-secondary)] whitespace-nowrap">
                        {isLevel11
                          ? t('db_odds_scroll')
                          : row.xpToNext !== null
                          ? `${row.xpToNext} XP`
                          : '68 XP*'}
                      </td>
                      <td className="py-2 px-1 text-right font-mono tabular-nums text-[10.5px] text-[var(--text-muted)] whitespace-nowrap">
                        {row.cumulativeXp} XP
                      </td>
                      {row.rates.map((pct, idx) => {
                        const tierCost = (idx + 1) as ChampionCost;
                        const color = getCostBorderColor(tierCost);
                        const isDimmed =
                          focusedCost > 0 && focusedCost !== tierCost;

                        return (
                          <td
                            key={tierCost}
                            className={`py-2 px-1 xl:px-1.5 min-w-[34px] transition-opacity ${
                              isDimmed ? 'opacity-35' : 'opacity-100'
                            }`}
                          >
                            {pct > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-0.5">
                                  <span
                                    className="font-mono font-bold tabular-nums text-[11.5px]"
                                    style={{
                                      color:
                                        isLevel11 && tierCost === 5
                                          ? 'var(--accent-primary)'
                                          : pct >= 30
                                          ? color
                                          : undefined,
                                    }}
                                  >
                                    {pct}%
                                  </span>
                                </div>
                                <div className="w-full h-1 rounded-full bg-[var(--bg-slot)] overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.min(100, pct)}%`,
                                      backgroundColor: color,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2 whitespace-normal leading-snug min-w-[96px] xl:min-w-[104px]">
                        {isLevel11 ? (
                          <span
                            className="inline-block px-2 py-0.5 rounded-[6px] text-[10px] font-bold leading-snug border"
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--bg-page)',
                              borderColor: 'var(--accent-primary)',
                            }}
                          >
                            {t('db_odds_lv11_tag')}
                          </span>
                        ) : (
                          rollTag && (
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[6px] text-[10px] font-semibold leading-snug border ${
                                row.highlightCost
                                  ? 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-strong)]'
                                  : 'text-[var(--text-muted)] border-transparent'
                              }`}
                            >
                              {rollTag}
                            </span>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-2.5 bg-[var(--bg-slot)] border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
            <span>
              <strong className="text-[var(--accent-primary)]">{t('db_odds_lv11_tip_title')}</strong>{' '}
              {t('db_odds_lv11_tip_body')}
            </span>
            <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
              {t('db_odds_7g_footnote')}
            </span>
          </div>
        </div>

        {/* Champion Pool Sizes Telemetry Panel (4 cols on xl) */}
        <div className="xl:col-span-4 min-w-0 surface-card p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  {t('db_pool_title', { set: setNumber })}
                </h2>
              </div>
              <span className="text-[10px] font-mono font-bold text-[var(--text-secondary)] uppercase px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] tabular-nums">
                1g–7g
              </span>
            </div>

            {/* Calm Prominent 4-Cost Pool Dilution Warning */}
            <div
              className="p-3 rounded-md border space-y-1"
              style={{
                backgroundColor: 'var(--tier-a-bg)',
                borderColor: 'color-mix(in srgb, var(--tier-a) 35%, transparent)',
              }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--tier-a)' }}>
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{t('db_pool_4g_warn_title', { set: setNumber })}</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                {t('db_pool_4g_warn_body', { set: setNumber })}
              </p>
            </div>

            {/* 1g–5g Pool List */}
            <div className="space-y-2">
              {CHAMPION_POOL_SIZES.map((tier) => {
                const color = getCostBorderColor(tier.cost);
                const unitCount =
                  set19CountByCost.get(tier.cost) ??
                  SET19_POOL_COUNTS_BY_COST[tier.cost] ??
                  15;
                const isFourOrFive = tier.cost === 4 || tier.cost === 5;

                return (
                  <div
                    key={tier.cost}
                    className={`p-2.5 rounded-[8px] bg-[var(--bg-slot)] border surface-interactive space-y-1 ${
                      tier.cost === 4
                        ? 'border-[var(--tier-a)]/40'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center justify-center w-6 h-6 rounded font-mono font-black text-[11px] bg-[var(--bg-surface)] tabular-nums"
                          style={{
                            color,
                            border: `2px solid ${color}`,
                          }}
                        >
                          {tier.cost}g
                        </span>
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                            {t('db_pool_tier_summary', { units: unitCount, copies: tier.poolSize })}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                            {unitCount}×{tier.poolSize} • {t('db_pool_tier_max3', { max: tier.maxThreeStarPlayers })}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className="text-xs font-black font-mono tabular-nums"
                          style={{ color }}
                        >
                          {t('db_pool_per_unit', { copies: tier.poolSize })}
                        </div>
                        <div className="text-[9px] text-[var(--text-muted)] font-mono uppercase tracking-wider tabular-nums">
                          2★={tier.copiesFor2Star} • 3★={tier.copiesFor3Star}
                        </div>
                      </div>
                    </div>

                    {isFourOrFive && (
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                        {tier.cost === 5
                          ? t('db_pool_note_5g')
                          : t('db_pool_note_4g')}
                      </p>
                    )}
                  </div>
                );
              })}

              {/* 7g Exodia Tier Card */}
              <div className="p-2.5 rounded-[8px] bg-[var(--cost-7-bg)] border border-[var(--cost-7)]/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex items-center justify-center w-6 h-6 rounded-[6px] font-mono font-black text-[11px] bg-[var(--bg-surface)] tabular-nums cost-7-prismatic"
                      style={{
                        color: 'var(--cost-7)',
                        border: '2px solid var(--cost-7)',
                      }}
                    >
                      7g
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                        {t('db_pool_7g_title')}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] font-mono tabular-nums text-[var(--cost-7)]">
                        <Lock className="w-2.5 h-2.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                        <span>{t('db_pool_7g_sub')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {sevenCostUnits.map((u) => {
                    const displayName = isEn ? u.nameEn || u.name : u.name;
                    return (
                      <ExodiaUnitThumb
                        key={u.id}
                        id={u.id}
                        name={displayName}
                        iconUrl={u.iconUrl}
                        slotsRequired={u.slotsRequired}
                        slotLabel={t('db_champ_2slots')}
                        tooltip={t('db_pool_7g_tooltip', { name: displayName })}
                        onClick={() => onInspectChampion?.(u.id)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {t('db_pool_return_note')}
            </p>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: ECONOMY + AUGMENT RARITY ODDS (2-1, 3-2, 4-2) + STAGE STRUCTURE ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Economy Rules Card (5 cols on xl) */}
        <div className="xl:col-span-5 min-w-0 surface-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <Coins className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                {t('db_econ_title')}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {t('db_econ_subtitle')}
              </p>
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Passive Gold */}
            <EntityTrigger
              type="info"
              id="econ-passive"
              className="block w-full"
              infoData={{
                id: 'econ-passive',
                title: isEn ? 'Passive Gold & XP Tempo' : 'Vàng Thụ Động & Nhịp Kinh Tế',
                subtitle: isEn
                  ? 'Stage 1 – Stage 2+ base round income'
                  : 'Thu nhập cơ bản mỗi vòng Stage 1 – Stage 2+',
                badge: 'Stage 2-2+',
                rows: [
                  { label: 'Stage 1-2 → 1-4', value: '+2g → +4g' },
                  { label: 'Stage 2-1', value: '+5g · +2 XP' },
                  { label: 'Stage 2-2+', value: '+5g · +2 XP / round' },
                ],
                note: isEn
                  ? 'From Stage 2-2 onward you receive a steady +5g passive per round. Trim unused bench pairs early to hit 10g before Krugs.'
                  : 'Từ vòng 2-2 trở đi luôn nhận +5g thụ động mỗi round. Đừng giữ quá nhiều cặp 1g trên hàng chờ nếu chưa cần nâng 2★ để chạm mốc 10g sớm trước vòng quái.',
              }}
            >
              <div className="w-full rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] surface-interactive overflow-hidden">
                <div className="px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('db_econ_passive')}
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {PASSIVE_GOLD_TABLE.map((row) => (
                    <div
                      key={row.roundLabel}
                      className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[var(--bg-elevated)] transition-colors"
                    >
                      <div>
                        <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                          {isEn ? row.roundLabelEn : row.roundLabel}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] ml-2">
                          {isEn ? row.notesEn : row.notesVi}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px]">
                        <span
                          className="px-1.5 py-0.5 rounded-[6px] bg-[var(--tier-b-bg)] border border-[var(--border-subtle)] font-bold"
                          style={{ color: 'var(--tier-b)' }}
                        >
                          +{row.passiveGold}g
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] border border-[var(--border-subtle)] text-[var(--accent-primary)] font-bold">
                          +{row.passiveXp} XP
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </EntityTrigger>

            {/* Interest & Streak side-by-side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <EntityTrigger
                type="info"
                id="econ-interest"
                className="block h-full w-full"
                infoData={{
                  id: 'econ-interest',
                  title: isEn ? 'Interest Cap & Breakpoints' : 'Quy Tắc Lợi Tức (Tối Đa 50g)',
                  subtitle: isEn
                    ? '+1g per 10g saved (max +5g)'
                    : 'Mỗi 10g dư cho +1g lãi (tối đa +5g)',
                  badge: '50g Max',
                  rows: [
                    { label: '10g / 20g / 30g', value: '+1g / +2g / +3g' },
                    { label: '40g / 50g+', value: '+4g / +5g' },
                    {
                      label: isEn ? 'Early Sell Rule' : 'Mẹo Bán Giữ Mốc',
                      value: isEn ? 'Sell 1g at x9g' : 'Bán 1g khi đang x9g',
                    },
                  ],
                  note: isEn
                    ? 'Interest locks at round end. If you sit at 19g or 29g before combat resolves, sell a non-essential bench unit to secure +1g compounding interest.'
                    : 'Lợi tức tính theo số vàng khi kết thúc giao tranh. Nếu đang dừng ở 19g hoặc 29g, ưu tiên bán tướng 1g không dùng để lấy +1g lãi kép.',
                }}
              >
                <div className="h-full w-full rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] surface-interactive overflow-hidden">
                  <div
                    className="px-2.5 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--tier-c)' }}
                  >
                    {t('db_econ_interest')}
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {INTEREST_GOLD_TABLE.map((row) => (
                      <div
                        key={row.bankThreshold}
                        className="px-2.5 py-1.5 flex items-center justify-between text-[11px] hover:bg-[var(--bg-elevated)] transition-colors"
                      >
                        <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                          {isEn ? row.bankThresholdEn : row.bankThreshold}
                        </span>
                        <span
                          className="font-mono font-bold tabular-nums"
                          style={{ color: 'var(--tier-c)' }}
                        >
                          +{row.bonusGold}g
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </EntityTrigger>

              <EntityTrigger
                type="info"
                id="econ-streak"
                className="block h-full w-full"
                infoData={{
                  id: 'econ-streak',
                  title: isEn ? 'Win / Loss Streak Cadence' : 'Nhịp Chuỗi Thắng & Chuỗi Thua',
                  subtitle: isEn
                    ? 'Payout scales up to +3g at 5+ rounds'
                    : 'Thưởng cộng dồn tối đa +3g từ chuỗi 5+',
                  badge: 'Max +3g',
                  rows: [
                    { label: isEn ? '2–3 Streak' : 'Chuỗi 2–3', value: '+1g / round' },
                    { label: isEn ? '4 Streak' : 'Chuỗi 4', value: '+2g / round' },
                    { label: isEn ? '5+ Streak' : 'Chuỗi 5+', value: '+3g / round' },
                  ],
                  note: isEn
                    ? 'Scout the weakest lobby board during a Stage 2 loss streak to avoid accidental wins at 2-5/2-6; pre-level at 2-1 or 2-5 only when slams support a win streak.'
                    : 'Khi đánh chuỗi thua Stage 2, soi kỹ nhà yếu nhất để không bị ngắt chuỗi tại 2-5/2-6; chỉ up cấp 2-1 hoặc 2-5 giữ chuỗi thắng khi bài & đồ đủ mạnh.',
                }}
              >
                <div className="h-full w-full rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] surface-interactive overflow-hidden">
                  <div className="px-2.5 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    {t('db_econ_streak')}
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {STREAK_GOLD_TABLE.map((row) => (
                      <div key={row.streakLength} className="px-2.5 py-1.5 space-y-0.5 hover:bg-[var(--bg-elevated)] transition-colors">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--text-primary)] font-medium">
                            {isEn ? row.streakLengthEn : row.streakLength}
                          </span>
                          <span
                            className="font-mono font-bold tabular-nums"
                            style={{ color: 'var(--tier-b)' }}
                          >
                            +{row.bonusGold}g
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {isEn ? row.notesEn : row.notesVi}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </EntityTrigger>
            </div>
          </div>
        </div>

        {/* Augment Rarity Odds (2-1, 3-2, 4-2) + Stage Structure (7 cols on xl) */}
        <div className="xl:col-span-7 min-w-0 space-y-4">
          {/* Dedicated Augment Rarity Odds & Set 19 Stage Schedule Card */}
          <div className="surface-card overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                    {t('db_aug_odds_title', { set: setNumber })}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {t('db_aug_odds_subtitle')}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3.5 space-y-3.5">
              {/* 3 Stage Odds Rows */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {AUGMENT_RARITY_STAGE_ODDS.map((item) => (
                  <div
                    key={item.stage}
                    className="p-3 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] surface-interactive space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 font-mono font-bold text-xs tabular-nums">
                        {t('db_aug_stage_prefix', { stage: item.stage })}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                        {isEn ? item.slotLabelEn : item.slotLabelVi}
                      </span>
                    </div>

                    {/* Stacked Distribution Bar */}
                    <div className="w-full h-2 rounded-full overflow-hidden flex bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                      <div
                        style={{
                          width: `${item.silverPct}%`,
                          backgroundColor: 'var(--text-muted)',
                        }}
                        title={`${t('db_aug_silver')}: ${item.silverPct}%`}
                      />
                      <div
                        style={{
                          width: `${item.goldPct}%`,
                          backgroundColor: 'var(--tier-b)',
                        }}
                        title={`${t('db_aug_gold')}: ${item.goldPct}%`}
                      />
                      <div
                        style={{
                          width: `${item.prismaticPct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                        title={`${t('db_aug_prismatic')}: ${item.prismaticPct}%`}
                      />
                    </div>

                    {/* Exact Tabular Breakdown */}
                    <div className="grid grid-cols-3 gap-1 text-center font-mono tabular-nums text-[10px]">
                      <div className="py-1 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                        <div className="text-[var(--text-muted)]">{t('db_aug_silver')}</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {item.silverPct}%
                        </div>
                      </div>
                      <div className="py-1 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                        <div style={{ color: 'var(--tier-b)' }}>{t('db_aug_gold')}</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {item.goldPct}%
                        </div>
                      </div>
                      <div className="py-1 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                        <div className="text-[var(--accent-primary)]">{t('db_aug_prismatic_short')}</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {item.prismaticPct}%
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
                      {isEn ? item.set19ScheduleEn : item.set19ScheduleVi}
                    </p>
                  </div>
                ))}
              </div>

              {/* Set 19 Stage 2-1 Hero Augments & Prismatic Quests Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 6 Hero Augments at 2-1 */}
                <div className="p-2.5 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--tier-b)' }}>
                      {t('db_aug_hero_strip')}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                      {t('db_aug_count_unit', { count: heroAugments.length })}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {heroAugments.map((aug) => {
                      const augLabel = (isEn ? aug.nameEn : aug.name).replace(/\s*\([^)]+\)$/, '');
                      return (
                        <EntityTrigger key={aug.id} type="augment" id={aug.id}>
                          <div className="flex items-center gap-1.5 px-1.5 py-1 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--tier-b)]/50 surface-interactive cursor-default">
                            <Image
                              src={aug.iconUrl}
                              alt={isEn ? aug.nameEn : aug.name}
                              width={20}
                              height={20}
                              className="w-5 h-5 rounded-xs object-cover shrink-0"
                              unoptimized
                            />
                            <span className="text-[10px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                              {augLabel}
                            </span>
                          </div>
                        </EntityTrigger>
                      );
                    })}
                  </div>
                </div>

                {/* 5 Prismatic Quests across 2-1 / 3-2 / 4-2 */}
                <div className="p-2.5 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      {t('db_aug_quest_strip')}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                      {t('db_aug_count_unit', { count: prismaticQuestAugments.length })}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {prismaticQuestAugments.map((aug) => {
                      const questLabel = (isEn ? aug.nameEn : aug.name).replace(/\s*Prismatic Tour$/i, '');
                      return (
                        <EntityTrigger key={aug.id} type="augment" id={aug.id}>
                          <div className="flex items-center gap-1.5 px-1.5 py-1 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--accent-primary)]/30 hover:border-[var(--accent-primary)] surface-interactive cursor-default">
                            <Image
                              src={aug.iconUrl}
                              alt={isEn ? aug.nameEn : aug.name}
                              width={20}
                              height={20}
                              className="w-5 h-5 rounded-xs object-cover shrink-0"
                              unoptimized
                            />
                            <span className="text-[10px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                              {questLabel}
                            </span>
                          </div>
                        </EntityTrigger>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stage Structure Table */}
          <div className="surface-card overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  {t('db_stage_title')}
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {t('db_stage_subtitle')}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-slot)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2 px-3 whitespace-nowrap">{t('db_stage_col_stage')}</th>
                    <th className="py-2 px-3">{t('db_stage_col_rounds')}</th>
                    <th className="py-2 px-3 whitespace-nowrap">{t('db_stage_col_augment')}</th>
                    <th className="py-2 px-3 whitespace-nowrap">{t('db_stage_col_pve')}</th>
                    <th className="py-2 px-3 whitespace-nowrap text-right">{t('db_stage_col_index')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {STAGE_STRUCTURE_TABLE.map((row) => {
                    const augRound = isEn ? row.augmentRoundEn : row.augmentRoundVi;
                    return (
                      <tr
                        key={row.stage}
                        className="hover:bg-[var(--bg-elevated)] transition-colors"
                      >
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] font-mono font-bold text-[11px] text-[var(--text-primary)] tabular-nums">
                            Stage {row.stage}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-[11px] text-[var(--text-secondary)] leading-snug">
                          {isEn ? row.roundsLayoutEn : row.roundsLayoutVi}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {augRound !== '—' ? (
                            <span className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[10px] font-bold text-[var(--accent-primary)]">
                              {augRound}
                            </span>
                          ) : (
                            <span className="text-[var(--text-muted)] font-mono text-[11px]">
                              —
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-[11px] text-[var(--text-secondary)]">
                          {isEn ? row.pveNeutralEn : row.pveNeutralVi}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-right font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                          #{row.riotLastRoundRange}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 3: SEARCHABLE SET 19 AUGMENT CATALOG ── */}
      {cleanAugments.length > 0 && (
        <div className="surface-card overflow-hidden">
          <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Hexagon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                    {t('db_aug_catalog_title', { set: setNumber, count: cleanAugments.length })}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {t('db_aug_catalog_subtitle')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: t('filter_all') },
                    { id: 'quest', label: t('db_aug_filter_quest') },
                    { id: 'hero', label: t('db_aug_filter_hero') },
                    { id: 'prismatic', label: t('db_aug_prismatic') },
                    { id: 'gold', label: t('db_aug_gold') },
                    { id: 'silver', label: t('db_aug_silver') },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setAugFilter(pill.id)}
                    className={`px-2 py-1 rounded-[6px] text-[11px] font-semibold border transition-colors ${
                      augFilter === pill.id
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={augSearch}
                onChange={(e) => setAugSearch(e.target.value)}
                placeholder={t('db_aug_search_placeholder', { set: setNumber })}
                className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-[8px] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              {augSearch && (
                <button
                  type="button"
                  onClick={() => setAugSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="p-3.5 sm:p-4">
            {filteredAugments.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                {t('db_aug_empty')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredAugments.map((aug) => {
                  const primaryTitle = isEn
                    ? aug.nameEn || aug.nameVi
                    : aug.nameVi;
                  const secondaryTitle = !isEn && aug.nameEn && aug.nameEn !== aug.nameVi
                    ? aug.nameEn
                    : null;
                  const primaryDesc = isEn
                    ? aug.descEn || aug.descVi
                    : aug.descVi;

                  return (
                    <EntityTrigger
                      key={aug.id}
                      type="augment"
                      id={aug.id}
                      className="block h-full"
                    >
                      <div className="h-full p-3 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] surface-interactive space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AugmentCardIcon url={aug.iconUrl} name={primaryTitle} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                                {primaryTitle}
                              </div>
                              {secondaryTitle && (
                                <div className="text-[10px] text-[var(--text-muted)] font-mono truncate">
                                  {secondaryTitle}
                                </div>
                              )}
                            </div>
                          </div>

                          {aug.isPrismaticQuest ? (
                            <span className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35">
                              {t('db_aug_badge_quest')}
                            </span>
                          ) : aug.isHeroAugment ? (
                            <span
                              className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-[6px] border"
                              style={{
                                color: 'var(--tier-b)',
                                backgroundColor: 'var(--tier-b-bg)',
                                borderColor: 'color-mix(in srgb, var(--tier-b) 35%, transparent)',
                              }}
                            >
                              {t('db_aug_badge_hero')}
                            </span>
                          ) : null}
                        </div>
                        {primaryDesc && (
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                            {primaryDesc}
                          </p>
                        )}
                      </div>
                    </EntityTrigger>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
