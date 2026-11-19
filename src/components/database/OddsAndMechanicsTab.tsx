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
  silverPct: number;
  goldPct: number;
  prismaticPct: number;
  set19ScheduleVi: string;
}

const AUGMENT_RARITY_STAGE_ODDS: AugmentStageOddsRow[] = [
  {
    stage: '2-1',
    slotLabelVi: 'Lõi #1 (Đầu Trận)',
    silverPct: 26,
    goldPct: 64,
    prismaticPct: 10,
    set19ScheduleVi: 'Xuất hiện 6 Lõi Anh Hùng (Vàng) & Nhiệm Vụ Kim Cương khởi đầu',
  },
  {
    stage: '3-2',
    slotLabelVi: 'Lõi #2 (Giữa Trận)',
    silverPct: 32,
    goldPct: 48,
    prismaticPct: 20,
    set19ScheduleVi: 'Điều chỉnh khung Tộc/Hệ; Nhiệm Vụ Kim Cương có thể xuất hiện',
  },
  {
    stage: '4-2',
    slotLabelVi: 'Lõi #3 (Cuối Trận)',
    silverPct: 6,
    goldPct: 74,
    prismaticPct: 20,
    set19ScheduleVi: 'Chốt sức mạnh đội hình Lv8/Lv9 hoặc đẩy mốc Kim Cương',
  },
];

type AugmentFilterMode = 'all' | 'quest' | 'hero' | 'prismatic' | 'gold' | 'silver';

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
  onClick,
}: {
  id: string;
  name: string;
  iconUrl: string;
  slotsRequired?: number;
  onClick?: () => void;
}) {
  const [err, setErr] = useState(false);
  const borderColor = getCostBorderColor(7);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--cost-7)] transition-colors text-left"
      title={`Xem chi tiết ${name} (7 Vàng · Mở Khóa)`}
    >
      <EntityTrigger type="unit" id={id} focusable={false}>
        <div
          className="relative w-7 h-7 rounded overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border champion-cost-7"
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
        </div>
      </EntityTrigger>
      <div className="min-w-0 leading-tight">
        <div className="text-[11px] font-bold text-[var(--text-primary)] truncate">
          🔒 {name}
        </div>
        <div className="text-[9px] font-mono tabular-nums text-[var(--cost-7)]">
          7g{slotsRequired === 2 ? ' · [2 Ô]' : ''}
        </div>
      </div>
    </button>
  );
}

export const OddsAndMechanicsTab: React.FC<OddsAndMechanicsTabProps> = ({
  activeSetId,
  augments = [],
  champions = [],
  onInspectChampion,
}) => {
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
    const list: Array<{
      id: string;
      nameVi: string;
      nameEn?: string;
      iconUrl: string;
      descVi: string;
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
      if (/^(?:da_|tft18_)/i.test(aug.id) || /_item$/i.test(aug.id)) {
        continue;
      }
      const nameVi = (aug.name || '').trim();
      if (
        !nameVi ||
        nameVi.toLowerCase() === 'null' ||
        nameVi.toLowerCase().startsWith('tft_') ||
        /[@{}<>]/.test(nameVi)
      ) {
        continue;
      }
      const descVi = extractEntityDescriptionVi(aug);
      const dedupKey = `${nameVi.toLowerCase()}::${descVi.slice(0, 40).toLowerCase()}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);

      const mech = aug.mechanics as unknown as Record<string, unknown> | undefined;
      const nameEn =
        typeof aug.name_en === 'string'
          ? aug.name_en
          : typeof mech?.name_en === 'string'
          ? mech.name_en
          : undefined;
      const rawRarity =
        typeof mech?.rarity === 'string' ? mech.rarity : 'gold';
      const rarity: 'silver' | 'gold' | 'prismatic' =
        rawRarity === 'prismatic' || rawRarity === 'silver' ? rawRarity : 'gold';

      list.push({
        id: aug.id,
        nameVi,
        nameEn,
        iconUrl: aug.icon_url,
        descVi,
        rarity,
        isPrismaticQuest: Boolean(
          mech?.is_prismatic_quest || mech?.isPrismaticQuest
        ),
        isHeroAugment: Boolean(mech?.is_hero_augment || mech?.isHeroAugment),
      });
    }

    return list.sort((a, b) => {
      const aPriority = a.isPrismaticQuest ? 3 : a.isHeroAugment ? 2 : a.id.startsWith('TFT19_') ? 1 : 0;
      const bPriority = b.isPrismaticQuest ? 3 : b.isHeroAugment ? 2 : b.id.startsWith('TFT19_') ? 1 : 0;
      if (aPriority !== bPriority) return bPriority - aPriority;
      return a.nameVi.localeCompare(b.nameVi, 'vi');
    });
  }, [augments]);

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
          a.descVi.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [cleanAugments, augFilter, augSearch]);

  return (
    <div className="space-y-5">
      {/* ── SECTION 1: SHOP ROLLING ODDS (LEVEL 1–11) & CHAMPION POOL SIZES (1g–7g) ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Shop Rolling Odds Matrix (8 cols on xl) */}
        <div className="xl:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  Tỉ Lệ Roll Tướng Trong Cửa Hàng (Cấp 1 – 11)
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Xác suất xuất hiện mỗi ô cửa hàng theo cấp độ, XP lên cấp và mốc đột phá Cấp 11 (Cổ Phong 4)
                </p>
              </div>
            </div>

            {/* Cost Focus Pills */}
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setFocusedCost(0)}
                className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                  focusedCost === 0
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                Tất Cả
              </button>
              {COST_TIERS.map((cost) => {
                const color = getCostBorderColor(cost);
                const isSelected = focusedCost === cost;
                return (
                  <button
                    key={cost}
                    type="button"
                    onClick={() => setFocusedCost(isSelected ? 0 : cost)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors tabular-nums ${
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
                  <th className="py-2.5 px-3 whitespace-nowrap">Cấp Độ</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-right">XP Kế Tiếp</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-right">Tổng XP</th>
                  {COST_TIERS.map((cost) => {
                    const color = getCostBorderColor(cost);
                    return (
                      <th key={cost} className="py-2.5 px-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span style={{ color }}>{cost} Vàng</span>
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-2.5 px-3 whitespace-nowrap">Nhịp Độ Roll &amp; Ghi Chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {SHOP_ROLLING_ODDS.map((row) => {
                  const isLevel11 = row.level === 11;
                  const isFocusedPeak =
                    focusedCost > 0 && row.highlightCost === focusedCost;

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
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center justify-center w-14 py-0.5 rounded font-mono font-bold text-[11px] tabular-nums border ${
                              isLevel11
                                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                                : 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                            }`}
                          >
                            Cấp {row.level}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                        {isLevel11
                          ? 'Cuộn Chú'
                          : row.xpToNext !== null
                          ? `${row.xpToNext} XP`
                          : '68 XP*'}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[11px] text-[var(--text-muted)] whitespace-nowrap">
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
                            className={`py-2 px-2.5 min-w-[72px] transition-opacity ${
                              isDimmed ? 'opacity-35' : 'opacity-100'
                            }`}
                          >
                            {pct > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className="font-mono font-bold tabular-nums text-[12px]"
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
                      <td className="py-2 px-3 whitespace-nowrap">
                        {isLevel11 ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold border"
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--bg-page)',
                              borderColor: 'var(--accent-primary)',
                            }}
                          >
                            Cổ Phong 4 · Cuộn Chú Cấp 11
                          </span>
                        ) : (
                          row.rollTagVi && (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                row.highlightCost
                                  ? 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-strong)]'
                                  : 'text-[var(--text-muted)] border-transparent'
                              }`}
                            >
                              {row.rollTagVi}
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
              <strong className="text-[var(--accent-primary)]">Mẹo Cấp 11:</strong> Kích hoạt mốc <strong className="text-[var(--text-primary)]">Cổ Phong 4</strong> nhận Cuộn Chú mở trần Cấp 11 (<span className="font-mono tabular-nums font-semibold">50%</span> 4g · <span className="font-mono tabular-nums font-semibold">35%</span> 5g).
            </span>
            <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
              *Tướng 7g chỉ xuất hiện sau khi hoàn thành Điều Kiện Mở Khóa
            </span>
          </div>
        </div>

        {/* Champion Pool Sizes Telemetry Panel (4 cols on xl) */}
        <div className="xl:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  Bể Tướng Chung Mùa {setNumber} (94 Tướng)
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
                <span>Cảnh Báo Bể Tướng 4 Vàng (Mùa 19): 22 Tướng × 10 Bản Sao</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                Mùa 19 có tới <strong className="text-[var(--text-primary)] font-mono tabular-nums">22</strong> tướng 4 vàng (tổng 220 bản sao trong bể) khiến việc roll đúng carry 4g ở Cấp 8 bị loãng hơn. Hãy gom các tướng 4g khác cùng giá khi roll để nén bể, và để ý đối thủ giữ 2 con sẽ chặn 3★.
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
                    className={`p-2.5 rounded-md bg-[var(--bg-slot)] border transition-colors space-y-1 ${
                      tier.cost === 4
                        ? 'border-[var(--tier-a)]/40'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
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
                            {unitCount} tướng × {tier.poolSize} bản sao
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                            {unitCount}×{tier.poolSize} • Tối đa {tier.maxThreeStarPlayers} nhà 3★
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className="text-xs font-black font-mono tabular-nums"
                          style={{ color }}
                        >
                          {tier.poolSize} / con
                        </div>
                        <div className="text-[9px] text-[var(--text-muted)] font-mono uppercase tracking-wider tabular-nums">
                          2★={tier.copiesFor2Star} • 3★={tier.copiesFor3Star}
                        </div>
                      </div>
                    </div>

                    {isFourOrFive && (
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                        {tier.cost === 5
                          ? '5g (19 tướng × 9 bản sao): Bể 5 vàng cực rộng — chỉ cần 1 nhà giữ 1 bản sao là bắt buộc cần Máy Sao Chép.'
                          : '4g (22 tướng × 10 bản sao): Tổng bể lớn, cần lọc bể khi roll Fast 8.'}
                      </p>
                    )}
                  </div>
                );
              })}

              {/* 7g Exodia Tier Card */}
              <div className="p-2.5 rounded-md bg-[var(--cost-7-bg)] border border-[var(--cost-7)]/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex items-center justify-center w-6 h-6 rounded font-mono font-black text-[11px] bg-[var(--bg-surface)] tabular-nums champion-cost-7"
                      style={{
                        color: 'var(--cost-7)',
                        border: '2px solid var(--cost-7)',
                      }}
                    >
                      7g
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                        4 Mở Khóa × 10 bản sao (Exodia)
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[var(--cost-7)]">
                        🔒 Chỉ xuất hiện sau khi mở khóa · Baron Nashor 2 Ô
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {sevenCostUnits.map((u) => (
                    <ExodiaUnitThumb
                      key={u.id}
                      id={u.id}
                      name={u.name}
                      iconUrl={u.iconUrl}
                      slotsRequired={u.slotsRequired}
                      onClick={() => onInspectChampion?.(u.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Khi người chơi bị loại, toàn bộ bản sao trên sân và hàng chờ của họ được hoàn trả ngay lập tức vào Bể Tướng Chung.
            </p>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: ECONOMY + AUGMENT RARITY ODDS (2-1, 3-2, 4-2) + STAGE STRUCTURE ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Economy Rules Card (5 cols on xl) */}
        <div className="xl:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <Coins className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                Kinh Tế Trận Đấu (Vàng, Lợi Tức &amp; Chuỗi)
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Thu nhập thụ động, lợi tức 10–50g và thưởng chuỗi thắng/thua
              </p>
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Passive Gold */}
            <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Thu Nhập Thụ Động &amp; Kinh Nghiệm Mỗi Vòng
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {PASSIVE_GOLD_TABLE.map((row) => (
                  <div
                    key={row.roundLabel}
                    className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                        {row.roundLabel}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] ml-2">
                        {row.notesVi}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px]">
                      <span
                        className="px-1.5 py-0.5 rounded bg-[var(--tier-b-bg)] border border-[var(--border-subtle)] font-bold"
                        style={{ color: 'var(--tier-b)' }}
                      >
                        +{row.passiveGold}g
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-subtle)] text-[var(--accent-primary)] font-bold">
                        +{row.passiveXp} XP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interest & Streak side-by-side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] overflow-hidden">
                <div
                  className="px-2.5 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--tier-c)' }}
                >
                  Lợi Tức Tích Lũy (10g – 50g)
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {INTEREST_GOLD_TABLE.map((row) => (
                    <div
                      key={row.bankThreshold}
                      className="px-2.5 py-1.5 flex items-center justify-between text-[11px]"
                    >
                      <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                        {row.bankThreshold}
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

              <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] overflow-hidden">
                <div className="px-2.5 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  Thưởng Chuỗi Thắng / Thua
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {STREAK_GOLD_TABLE.map((row) => (
                    <div key={row.streakLength} className="px-2.5 py-1.5 space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-primary)] font-medium">
                          {row.streakLength}
                        </span>
                        <span
                          className="font-mono font-bold tabular-nums"
                          style={{ color: 'var(--tier-b)' }}
                        >
                          +{row.bonusGold}g
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {row.notesVi}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Augment Rarity Odds (2-1, 3-2, 4-2) + Stage Structure (7 cols on xl) */}
        <div className="xl:col-span-7 space-y-4">
          {/* Dedicated Augment Rarity Odds & Set 19 Stage Schedule Card */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                    Tỉ Lệ Bậc Lõi Nâng Cấp (2-1 · 3-2 · 4-2) &amp; Lịch Lõi Mùa {setNumber}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Phân bổ Bạc / Vàng / Kim Cương theo khuôn mẫu sảnh đấu + 6 Lõi Anh Hùng (2-1) &amp; 5 Nhiệm Vụ Kim Cương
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
                    className="p-3 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 font-mono font-bold text-xs tabular-nums">
                        Vòng {item.stage}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                        {item.slotLabelVi}
                      </span>
                    </div>

                    {/* Stacked Distribution Bar */}
                    <div className="w-full h-2 rounded-full overflow-hidden flex bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                      <div
                        style={{
                          width: `${item.silverPct}%`,
                          backgroundColor: 'var(--text-muted)',
                        }}
                        title={`Bạc: ${item.silverPct}%`}
                      />
                      <div
                        style={{
                          width: `${item.goldPct}%`,
                          backgroundColor: 'var(--tier-b)',
                        }}
                        title={`Vàng: ${item.goldPct}%`}
                      />
                      <div
                        style={{
                          width: `${item.prismaticPct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                        title={`Kim Cương: ${item.prismaticPct}%`}
                      />
                    </div>

                    {/* Exact Tabular Breakdown */}
                    <div className="grid grid-cols-3 gap-1 text-center font-mono tabular-nums text-[10px]">
                      <div className="py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                        <div className="text-[var(--text-muted)]">Bạc</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {item.silverPct}%
                        </div>
                      </div>
                      <div className="py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                        <div style={{ color: 'var(--tier-b)' }}>Vàng</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {item.goldPct}%
                        </div>
                      </div>
                      <div className="py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                        <div className="text-[var(--accent-primary)]">K.Cương</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {item.prismaticPct}%
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
                      {item.set19ScheduleVi}
                    </p>
                  </div>
                ))}
              </div>

              {/* Set 19 Stage 2-1 Hero Augments & Prismatic Quests Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 6 Hero Augments at 2-1 */}
                <div className="p-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--tier-b)' }}>
                      6 Lõi Anh Hùng (Vòng 2-1 · Bậc Vàng)
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                      6 lõi
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {heroAugments.map((aug) => (
                      <EntityTrigger key={aug.id} type="augment" id={aug.id}>
                        <div className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--tier-b)]/50 transition-colors cursor-default">
                          <Image
                            src={aug.iconUrl}
                            alt={aug.name}
                            width={20}
                            height={20}
                            className="w-5 h-5 rounded-xs object-cover shrink-0"
                            unoptimized
                          />
                          <span className="text-[10px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                            {aug.name.replace(/\s*\([^)]+\)$/, '')}
                          </span>
                        </div>
                      </EntityTrigger>
                    ))}
                  </div>
                </div>

                {/* 5 Prismatic Quests across 2-1 / 3-2 / 4-2 */}
                <div className="p-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      5 Nhiệm Vụ Kim Cương (2-1 / 3-2 / 4-2)
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                      5 lõi
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {prismaticQuestAugments.map((aug) => (
                      <EntityTrigger key={aug.id} type="augment" id={aug.id}>
                        <div className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--accent-primary)]/30 hover:border-[var(--accent-primary)] transition-colors cursor-default">
                          <Image
                            src={aug.iconUrl}
                            alt={aug.name}
                            width={20}
                            height={20}
                            className="w-5 h-5 rounded-xs object-cover shrink-0"
                            unoptimized
                          />
                          <span className="text-[10px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                            {aug.name.replace(/\s*Prismatic Tour$/i, '')}
                          </span>
                        </div>
                      </EntityTrigger>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stage Structure Table */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  Cấu Trúc Giai Đoạn (Stage 1 – 7), Vòng Lõi &amp; Mã Vòng Đấu
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Nhịp độ Đi Chợ (X-4), Vòng Quái (X-7), 3 mốc chọn Lõi (2-1, 3-2, 4-2) và chỉ số vòng chuẩn
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-slot)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2 px-3 whitespace-nowrap">Giai Đoạn</th>
                    <th className="py-2 px-3">Chuỗi Vòng Đấu</th>
                    <th className="py-2 px-3 whitespace-nowrap">Vòng Lõi</th>
                    <th className="py-2 px-3 whitespace-nowrap">Quái PvE</th>
                    <th className="py-2 px-3 whitespace-nowrap text-right">Chỉ Số</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {STAGE_STRUCTURE_TABLE.map((row) => (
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
                        {row.roundsLayoutVi}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {row.augmentRoundVi !== '—' ? (
                          <span className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[10px] font-bold text-[var(--accent-primary)]">
                            {row.augmentRoundVi}
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)] font-mono text-[11px]">
                            —
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap text-[11px] text-[var(--text-secondary)]">
                        {row.pveNeutralVi}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap text-right font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                        #{row.riotLastRoundRange}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 3: SEARCHABLE SET 19 AUGMENT CATALOG ── */}
      {cleanAugments.length > 0 && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Hexagon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                    Kho Lõi Nâng Cấp Mùa {setNumber} ({cleanAugments.length} lõi sạch)
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Rê chuột vào biểu tượng Lõi để xem chi tiết đầy đủ · Bao gồm 5 Nhiệm Vụ Kim Cương &amp; 6 Lõi Anh Hùng
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'Tất Cả' },
                    { id: 'quest', label: 'Nhiệm Vụ KC (5)' },
                    { id: 'hero', label: 'Anh Hùng (6)' },
                    { id: 'prismatic', label: 'Kim Cương' },
                    { id: 'gold', label: 'Vàng' },
                    { id: 'silver', label: 'Bạc' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setAugFilter(pill.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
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
                placeholder="Tìm Lõi Nâng Cấp, Nhiệm Vụ Kim Cương hoặc Lõi Anh Hùng Mùa 19..."
                className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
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
                Không tìm thấy Lõi Nâng Cấp nào khớp với bộ lọc.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredAugments.map((aug) => (
                  <div
                    key={aug.id}
                    className="p-3 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <EntityTrigger type="augment" id={aug.id}>
                          <AugmentCardIcon url={aug.iconUrl} name={aug.nameVi} />
                        </EntityTrigger>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {aug.nameVi}
                          </div>
                          {aug.nameEn && aug.nameEn !== aug.nameVi && (
                            <div className="text-[10px] text-[var(--text-muted)] font-mono truncate">
                              {aug.nameEn}
                            </div>
                          )}
                        </div>
                      </div>

                      {aug.isPrismaticQuest ? (
                        <span className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35">
                          NV Kim Cương
                        </span>
                      ) : aug.isHeroAugment ? (
                        <span
                          className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border"
                          style={{
                            color: 'var(--tier-b)',
                            backgroundColor: 'var(--tier-b-bg)',
                            borderColor: 'color-mix(in srgb, var(--tier-b) 35%, transparent)',
                          }}
                        >
                          Anh Hùng 2-1
                        </span>
                      ) : null}
                    </div>
                    {aug.descVi && (
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {aug.descVi}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
