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
  TFT18_CODEX_TRAITS,
  TFT18_VERIFIED_WISPS,
  CodexWispMetadata,
} from '@/lib/data/tft18-codex';
import {
  getSet19BandMechanics,
  getSet19PrismaticQuests,
  getSet19UnlockConditions,
  getUnlockCategoryBadge,
} from '@/lib/adapters/set-mechanic';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost, StaticEntity } from '@/types/tft';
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
} from 'lucide-react';

interface OddsAndMechanicsTabProps {
  mechanicTables: SetMechanicTable[];
  activeSetId: string;
  traits?: StaticEntity[];
  items?: StaticEntity[];
  augments?: StaticEntity[];
}

const COST_TIERS: ChampionCost[] = [1, 2, 3, 4, 5];

type MechanicsSubView =
  | 'bands'
  | 'quests'
  | 'unlocks'
  | 'wisps'
  | 'trait_mechanics'
  | 'augments';
type WispTierFilter = 'all' | 'standard' | 'prismatic';
type UnlockCatFilter = 'all' | 'flexible' | 'capstone' | 'chase';

const INTERACTIVE_SET18_TRAIT_IDS = new Set<string>([
  'DA_18_Blossom',
  'DA_18_Elderwood',
  'DA_18_Coven',
  'DA_Riftbeast18',
  'DA_18_Blackthorn',
  'DA_Primal18',
  'DA_18_Sprykin',
  'DA_18_LuxUniqueTrait',
]);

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

function WispIconBadge({ url, tier }: { url: string; tier: 'standard' | 'prismatic' }) {
  const [err, setErr] = useState(false);
  return (
    <div
      className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 overflow-hidden border ${
        tier === 'prismatic'
          ? 'bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300'
          : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--accent-primary)]'
      }`}
    >
      {!err && url && !url.includes('placeholder') ? (
        <Image
          src={url}
          alt=""
          width={22}
          height={22}
          className="w-5 h-5 object-contain"
          unoptimized
          onError={() => setErr(true)}
        />
      ) : (
        <Sparkles className="w-4 h-4" />
      )}
    </div>
  );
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

export const OddsAndMechanicsTab: React.FC<OddsAndMechanicsTabProps> = ({
  activeSetId,
  items = [],
  augments = [],
}) => {
  const setNumber = activeSetId.replace(/\D/g, '') || '19';
  const isSet19 = setNumber === '19';

  const [focusedCost, setFocusedCost] = useState<ChampionCost | 0>(0);
  const [subView, setSubView] = useState<MechanicsSubView>(
    isSet19 ? 'bands' : 'wisps'
  );
  const [wispTier, setWispTier] = useState<WispTierFilter>('all');
  const [unlockCat, setUnlockCat] = useState<UnlockCatFilter>('all');
  const [search, setSearch] = useState('');

  const set19CountByCost = useMemo(() => {
    const counts = new Map<number, number>();
    for (const c of SET19_CHAMPIONS) {
      counts.set(c.cost, (counts.get(c.cost) ?? 0) + 1);
    }
    return counts;
  }, []);

  // Set 19 Special Band Mechanics, Prismatic Quests & Unlock Conditions
  const set19Bands = useMemo(() => (isSet19 ? getSet19BandMechanics() : []), [isSet19]);
  const set19Quests = useMemo(
    () => (isSet19 ? getSet19PrismaticQuests({ entities: augments }) : []),
    [isSet19, augments]
  );
  const set19Unlocks = useMemo(
    () => (isSet19 ? getSet19UnlockConditions() : []),
    [isSet19]
  );

  const filteredBands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return set19Bands;
    return set19Bands.filter(
      (b) =>
        b.nameVi.toLowerCase().includes(q) ||
        b.nameEn.toLowerCase().includes(q) ||
        b.mechanicTitleVi.toLowerCase().includes(q) ||
        b.summaryVi.toLowerCase().includes(q)
    );
  }, [set19Bands, search]);

  const filteredQuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return set19Quests;
    return set19Quests.filter(
      (pq) =>
        pq.nameVi.toLowerCase().includes(q) ||
        pq.nameEn.toLowerCase().includes(q) ||
        pq.traitName.toLowerCase().includes(q) ||
        pq.questRequirementVi.toLowerCase().includes(q) ||
        pq.rewardSummaryVi.toLowerCase().includes(q)
    );
  }, [set19Quests, search]);

  const filteredUnlocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return set19Unlocks.filter((u) => {
      if (unlockCat !== 'all' && u.category !== unlockCat) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.nameEn.toLowerCase().includes(q) ||
        u.conditionVi.toLowerCase().includes(q) ||
        u.traits.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [set19Unlocks, unlockCat, search]);

  // Merge live Wisp entities from static_entities (Set 18 only)
  const unifiedWisps = useMemo((): CodexWispMetadata[] => {
    if (isSet19) return [];
    const byId = new Map<string, CodexWispMetadata>();
    for (const w of TFT18_VERIFIED_WISPS) {
      byId.set(w.id.toLowerCase(), w);
    }

    for (const item of items) {
      if (!item.icon_url?.includes('set18_mechanicicon')) continue;
      if (/upgrade/i.test(item.id)) continue;
      const desc = extractEntityDescriptionVi(item);
      if (!desc) continue;
      const mech = item.mechanics as unknown as Record<string, unknown> | undefined;
      const nameEn =
        typeof (item as StaticEntity & { name_en?: string }).name_en === 'string'
          ? (item as StaticEntity & { name_en?: string }).name_en!
          : typeof mech?.name_en === 'string'
          ? mech.name_en
          : item.name;
      byId.set(item.id.toLowerCase(), {
        id: item.id,
        nameVi: item.name,
        nameEn,
        tier: /prismatic/i.test(item.id) ? 'prismatic' : 'standard',
        icon_url: item.icon_url,
        descriptionVi: desc,
      });
    }

    return Array.from(byId.values());
  }, [items, isSet19]);

  const filteredWisps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedWisps.filter((w) => {
      if (wispTier !== 'all' && w.tier !== wispTier) return false;
      if (!q) return true;
      return (
        w.nameVi.toLowerCase().includes(q) ||
        w.nameEn.toLowerCase().includes(q) ||
        w.descriptionVi.toLowerCase().includes(q)
      );
    });
  }, [unifiedWisps, wispTier, search]);

  const interactiveTraits = useMemo(() => {
    if (isSet19) return [];
    const q = search.trim().toLowerCase();
    return TFT18_CODEX_TRAITS.filter((tr) => {
      if (!INTERACTIVE_SET18_TRAIT_IDS.has(tr.id)) return false;
      if (!q) return true;
      return (
        tr.name.toLowerCase().includes(q) ||
        (tr.nameEn || '').toLowerCase().includes(q) ||
        tr.descriptionVi.toLowerCase().includes(q)
      );
    });
  }, [search, isSet19]);

  const cleanAugments = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      nameVi: string;
      nameEn?: string;
      iconUrl: string;
      descVi: string;
    }> = [];

    for (const aug of augments) {
      if (isSet19 && (/^(?:da_|tft18_)/i.test(aug.id) || /_item$/i.test(aug.id))) {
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
        typeof (aug as StaticEntity & { name_en?: string }).name_en === 'string'
          ? (aug as StaticEntity & { name_en?: string }).name_en
          : typeof mech?.name_en === 'string'
          ? mech.name_en
          : undefined;

      list.push({
        id: aug.id,
        nameVi,
        nameEn,
        iconUrl: aug.icon_url,
        descVi,
      });
    }

    return list.sort((a, b) => {
      const aNative = (isSet19 ? a.id.startsWith('TFT19_') : a.id.startsWith('DA_')) ? 1 : 0;
      const bNative = (isSet19 ? b.id.startsWith('TFT19_') : b.id.startsWith('DA_')) ? 1 : 0;
      if (aNative !== bNative) return bNative - aNative;
      const aDesc = a.descVi ? 1 : 0;
      const bDesc = b.descVi ? 1 : 0;
      if (aDesc !== bDesc) return bDesc - aDesc;
      return a.nameVi.localeCompare(b.nameVi, 'vi');
    });
  }, [augments, isSet19]);

  const filteredAugments = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = !q
      ? cleanAugments
      : cleanAugments.filter(
          (a) =>
            a.nameVi.toLowerCase().includes(q) ||
            (a.nameEn || '').toLowerCase().includes(q) ||
            a.descVi.toLowerCase().includes(q)
        );
    return base.slice(0, 60);
  }, [cleanAugments, search]);

  return (
    <div className="space-y-6">
      {/* ── SECTION 1: SHOP ROLLING ODDS (LEVEL 1–10) & CHAMPION POOL SIZES ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Shop Rolling Odds Matrix (8 cols on xl) */}
        <div className="xl:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  Tỉ Lệ Roll Tướng Trong Cửa Hàng (Cấp 1 – 10)
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Xác suất xuất hiện mỗi ô cửa hàng theo cấp độ Linh Thú, XP lên cấp và mốc Slow Roll chuẩn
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
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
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
                  <th className="py-2.5 px-3 whitespace-nowrap">Nhịp Độ Roll Chuẩn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {SHOP_ROLLING_ODDS.map((row) => {
                  const isFocusedPeak =
                    focusedCost > 0 && row.highlightCost === focusedCost;

                  return (
                    <tr
                      key={row.level}
                      className={`transition-colors ${
                        isFocusedPeak
                          ? 'bg-[var(--accent-subtle)]'
                          : 'hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center justify-center w-14 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] font-mono font-bold text-[11px] text-[var(--text-primary)] tabular-nums">
                          Cấp {row.level}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                        {row.xpToNext !== null ? `${row.xpToNext} XP` : 'Tối đa'}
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
                            className={`py-2 px-2.5 min-w-[74px] transition-opacity ${
                              isDimmed ? 'opacity-35' : 'opacity-100'
                            }`}
                          >
                            {pct > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className="font-mono font-bold tabular-nums text-[12px]"
                                    style={{ color: pct >= 30 ? color : undefined }}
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
                        {row.rollTagVi && (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              row.highlightCost
                                ? 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-strong)]'
                                : 'text-[var(--text-muted)] border-transparent'
                            }`}
                          >
                            {row.rollTagVi}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Champion Pool Sizes Telemetry Panel (4 cols on xl) */}
        <div className="xl:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  Kích Thước Bể Tướng Chung (Pool)
                </h2>
              </div>
              <span className="text-[10px] font-mono font-bold text-[var(--text-secondary)] uppercase px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                MÙA {setNumber}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {CHAMPION_POOL_SIZES.map((tier) => {
                const color = getCostBorderColor(tier.cost);
                return (
                  <div
                    key={tier.cost}
                    className="p-2.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center justify-center w-6 h-6 rounded font-mono font-black text-[11px] bg-[var(--bg-surface)]"
                          style={{
                            color,
                            border: `2px solid ${color}`,
                          }}
                        >
                          {tier.cost}g
                        </span>
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">
                            Tướng {tier.cost} Vàng
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                            {isSet19
                              ? (set19CountByCost.get(tier.cost) ?? tier.uniqueChampionsSet18)
                              : tier.uniqueChampionsSet18}{' '}
                            tướng Mùa {setNumber} • Tối đa {tier.maxThreeStarPlayers} nhà 3★
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className="text-sm font-black font-mono tabular-nums"
                          style={{ color }}
                        >
                          {tier.poolSize} bản sao
                        </div>
                        <div className="text-[9px] text-[var(--text-muted)] font-mono uppercase tracking-wider tabular-nums">
                          2★={tier.copiesFor2Star} • 3★={tier.copiesFor3Star}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                      {tier.notesVi}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-2.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Khi người chơi bị loại khỏi trận đấu, toàn bộ bản sao tướng trên bàn và hàng chờ của họ được trả lại ngay lập tức vào Bể Tướng Chung.
            </p>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: VERIFIED ECONOMY & STAGE STRUCTURE TELEMETRY ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Economy Rules Card (5 cols on xl) */}
        <div className="xl:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <Coins className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                Kinh Tế Trận Đấu Chuẩn (Vàng, Lợi Tức &amp; Chuỗi)
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Quy tắc thu nhập vàng cơ bản, mốc lợi tức 10–50g và thưởng chuỗi thắng/thua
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
                      <span className="px-1.5 py-0.5 rounded bg-[var(--tier-b-bg)] border border-[var(--border-subtle)] font-bold" style={{ color: 'var(--tier-b)' }}>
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
                <div className="px-2.5 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--tier-c)' }}>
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
                      <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--tier-c)' }}>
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
                    <div
                      key={row.streakLength}
                      className="px-2.5 py-1.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-primary)] font-medium">
                          {row.streakLength}
                        </span>
                        <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--tier-b)' }}>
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

        {/* Stage Structure & Riot Round Mapping (7 cols on xl) */}
        <div className="xl:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                Cấu Trúc Giai Đoạn (Stage 1 – 7), Vòng Lõi &amp; Mã Vòng Đấu
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Nhịp độ Đi Chợ (X-4), Vòng Quái (X-7), 3 mốc chọn Lõi Nâng Cấp (2-1, 3-2, 4-2) và chỉ số vòng chuẩn
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-slot)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-3 whitespace-nowrap">Giai Đoạn</th>
                  <th className="py-2.5 px-3">Chuỗi Vòng Đấu</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Vòng Chọn Lõi</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Quái PvE</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">Chỉ Số Vòng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {STAGE_STRUCTURE_TABLE.map((row) => (
                  <tr key={row.stage} className="hover:bg-[var(--bg-elevated)] transition-colors">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] font-mono font-bold text-[11px] text-[var(--text-primary)] tabular-nums">
                        Stage {row.stage}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-[var(--text-secondary)] leading-snug">
                      {row.roundsLayoutVi}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {row.augmentRoundVi !== '—' ? (
                        <span className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[10px] font-bold text-[var(--accent-primary)]">
                          {row.augmentRoundVi}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)] font-mono text-[11px]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-[var(--text-secondary)]">
                      {row.pveNeutralVi}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-right font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                      #{row.riotLastRoundRange}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── SECTION 3: DYNAMIC CDRAGON SET MECHANICS ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
        <div className="px-4 py-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-c)' }} />
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  {isSet19
                    ? `Cơ Chế Mùa ${setNumber} — Ban Nhạc Đặc Trưng, Nhiệm Vụ Kim Cương & Tướng Mở Khóa`
                    : `Cơ Chế Mùa ${setNumber} (CommunityDragon) — Tinh Linh, Tộc Tương Tác & Lõi Nâng Cấp`}
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Đồng bộ trực tiếp từ dữ liệu gốc CommunityDragon VI/EN — không suy đoán xác suất ẩn
                </p>
              </div>
            </div>

            {/* Sub-view Switcher */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {isSet19 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSubView('bands')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                      subView === 'bands'
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Ban Nhạc Đặc Trưng ({set19Bands.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('quests')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                      subView === 'quests'
                        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Nhiệm Vụ Kim Cương ({set19Quests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('unlocks')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                      subView === 'unlocks'
                        ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Tướng Mở Khóa ({set19Unlocks.length})
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSubView('wisps')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                      subView === 'wisps'
                        ? 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Tinh Linh Mùa {setNumber} ({unifiedWisps.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('trait_mechanics')}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                      subView === 'trait_mechanics'
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Cơ Chế Tộc Đặc Trưng ({INTERACTIVE_SET18_TRAIT_IDS.size})
                  </button>
                </>
              )}
              {cleanAugments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSubView('augments')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                    subView === 'augments'
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Lõi Nâng Cấp ({cleanAugments.length})
                </button>
              )}
            </div>
          </div>

          {/* Search & Sub-view Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isSet19
                    ? 'Tìm tên Ban Nhạc, Nhiệm Vụ Kim Cương, Tướng Mở Khóa hoặc Lõi Nâng Cấp...'
                    : 'Tìm tên Tinh Linh (Wisp), cơ chế Tộc hoặc Lõi Nâng Cấp bằng tiếng Việt / tiếng Anh...'
                }
                className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {!isSet19 && subView === 'wisps' && (
              <div className="flex items-center gap-1 shrink-0">
                {(
                  [
                    { id: 'all', label: 'Tất Cả Tinh Linh' },
                    { id: 'standard', label: 'Cơ Bản' },
                    { id: 'prismatic', label: 'Kim Cương (Prismatic)' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setWispTier(pill.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                      wispTier === pill.id
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            )}

            {isSet19 && subView === 'unlocks' && (
              <div className="flex items-center gap-1 shrink-0 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'Tất Cả (36)' },
                    { id: 'flexible', label: 'Đầu Trận' },
                    { id: 'capstone', label: 'Chủ Lực' },
                    { id: 'chase', label: '7 Vàng Exodia' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setUnlockCat(pill.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                      unlockCat === pill.id
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Set 19 Sub-view: 9 Special Band Mechanics */}
        {isSet19 && subView === 'bands' && (
          <div className="p-3.5 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredBands.map((band) => (
              <div
                key={band.traitId}
                className="p-3.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {band.nameVi}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--accent-primary)]">
                        · {band.mechanicTitleVi}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)] tabular-nums">
                    Mốc: {band.breakpoints.join(' / ')}
                  </span>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {band.summaryVi}
                </p>

                <div className="rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                  {band.milestones.map((m) => (
                    <div
                      key={`${band.traitId}-${m.threshold}`}
                      className="px-2.5 py-1.5 flex items-start gap-2 text-[11px]"
                    >
                      <span className="font-mono font-bold shrink-0 tabular-nums text-[var(--accent-primary)]">
                        {m.threshold}
                      </span>
                      <span className="font-semibold text-[var(--text-primary)] shrink-0">
                        {m.labelVi}:
                      </span>
                      <span className="text-[var(--text-secondary)] leading-snug">
                        {m.rewardVi}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Set 19 Sub-view: 5 Prismatic Quests */}
        {isSet19 && subView === 'quests' && (
          <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredQuests.map((q) => (
              <div
                key={q.id}
                className="p-3.5 rounded-md bg-[var(--bg-slot)] border border-sky-500/30 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AugmentCardIcon url={q.iconUrl} name={q.nameVi} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {q.nameVi}
                      </div>
                      <div className="text-[10px] font-mono text-sky-600 dark:text-sky-300">
                        Tộc {q.traitName} · Nhiệm Vụ Kim Cương
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {q.descriptionVi}
                </p>
                <div className="rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2 space-y-1 text-[11px]">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Điều kiện: </span>
                    <span className="text-[var(--text-secondary)]">{q.questRequirementVi}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-sky-600 dark:text-sky-300">Phần thưởng: </span>
                    <span className="text-[var(--text-primary)]">{q.rewardSummaryVi}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Set 19 Sub-view: 36 Champion Unlock Conditions */}
        {isSet19 && subView === 'unlocks' && (
          <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {filteredUnlocks.map((u) => {
              const badge = getUnlockCategoryBadge(u.category, 'vi');
              const costColor = getCostBorderColor(u.cost);
              return (
                <div
                  key={u.championId}
                  className="p-3 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-mono font-black bg-[var(--bg-surface)] shrink-0"
                        style={{ color: costColor, border: `2px solid ${costColor}` }}
                      >
                        {u.cost}g
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {u.name}
                          {u.slotsRequired === 2 && (
                            <span className="ml-1 text-[10px] font-mono text-teal-400">
                              (2 Ô)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)] truncate">
                          {u.traits.join(' · ')}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${badge.badgeClass}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                    {u.conditionVi}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Set 18 Sub-view 1: Set 18 Wisps (`Tinh Linh`) */}
        {!isSet19 && subView === 'wisps' && (
          <div className="p-3.5 sm:p-4">
            {filteredWisps.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                Không tìm thấy Tinh Linh nào khớp với từ khóa.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredWisps.map((wisp) => (
                  <div
                    key={wisp.id}
                    className="p-3 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <WispIconBadge url={wisp.icon_url} tier={wisp.tier} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {wisp.nameVi}
                          </div>
                          {wisp.nameEn && wisp.nameEn !== wisp.nameVi && (
                            <div className="text-[10px] text-[var(--text-muted)] font-mono truncate">
                              {wisp.nameEn}
                            </div>
                          )}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                          wisp.tier === 'prismatic'
                            ? 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-500/40'
                            : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/35'
                        }`}
                      >
                        {wisp.tier === 'prismatic' ? 'KIM CƯƠNG' : 'TINH LINH'}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {wisp.descriptionVi}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sub-view 2: Interactive Set 18 Trait Mechanics */}
        {!isSet19 && subView === 'trait_mechanics' && (
          <div className="p-3.5 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {interactiveTraits.map((tr) => (
              <div
                key={tr.id}
                className="p-3.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {tr.name}
                    </span>
                    {tr.nameEn && tr.nameEn !== tr.name && (
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        ({tr.nameEn})
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)] tabular-nums">
                    Mốc: {tr.breakpoints.join(' / ')}
                  </span>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {tr.descriptionVi}
                </p>

                <div className="rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                  {tr.tierEffects.map((eff) => (
                    <div
                      key={eff.minUnits}
                      className="px-2.5 py-1.5 flex items-start gap-2 text-[11px]"
                    >
                      <span className="font-mono font-bold shrink-0 tabular-nums" style={{ color: 'var(--tier-b)' }}>
                        ({eff.minUnits})
                      </span>
                      <span className="text-[var(--text-primary)] leading-snug">
                        {eff.descriptionVi}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sub-view 3: Live Synced Set 18 Augments */}
        {subView === 'augments' && (
          <div className="p-3.5 sm:p-4">
            {filteredAugments.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                Không tìm thấy Lõi Nâng Cấp nào khớp với từ khóa.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredAugments.map((aug) => (
                  <div
                    key={aug.id}
                    className="p-3 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <AugmentCardIcon url={aug.iconUrl} name={aug.nameVi} />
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
        )}
      </div>
    </div>
  );
};
