'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { StaticEntity, MetaComp } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { parseMechanicBadge, isUnlockableChampion } from '@/lib/adapters/set-mechanic';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { TFT18_CHAMPION_NAME_EN_BY_ID } from '@/lib/data/tft18-codex';
import {
  computeChampionConditionalBuilds,
  RecommendedBuildRow,
} from '@/lib/adapters/champion-builds';
import { ItemIcon } from '@/components/ui/ItemIcon';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sword,
  Wrench,
  Shield,
  Sparkles,
  Crosshair,
  Zap,
  Layers,
} from 'lucide-react';

interface ChampionDetailDrawerProps {
  champion: StaticEntity | null;
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSelectTrait?: (traitName: string) => void;
}

type BuildSectionKey = 'standard' | 'artifact' | 'emblem' | 'special' | 'all';

function DamageTypeBadge({
  type,
}: {
  type?: 'physical' | 'magic' | 'true' | 'utility';
}) {
  switch (type) {
    case 'physical':
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30">
          ST Vật Lý
        </span>
      );
    case 'true':
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-200/15 text-white border border-white/30">
          ST Chuẩn
        </span>
      );
    case 'utility':
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          Hỗ Trợ / Bảo Hộ
        </span>
      );
    case 'magic':
    default:
      return (
        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
          ST Phép Thuật
        </span>
      );
  }
}

function BuildRowCard({ row }: { row: RecommendedBuildRow }) {
  return (
    <div className="p-3 rounded-md bg-[#090B10] border border-white/[0.07] hover:border-white/[0.15] transition-colors space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 shrink-0">
            {row.stageTagVi}
          </span>
          <span className="text-xs font-bold text-slate-100 truncate">
            {row.labelVi}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {row.subBadgeVi && (
            <span className="text-[10px] font-mono font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded tabular-nums">
              {row.subBadgeVi}
            </span>
          )}
          {row.avgPlacement !== undefined &&
            !row.subBadgeVi?.includes('Hạng TB') && (
              <span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-1.5 py-0.5 rounded tabular-nums">
                #{row.avgPlacement.toFixed(2)}
              </span>
            )}
        </div>
      </div>

      {/* Item Icons + Names */}
      <div className="flex items-center gap-2 flex-wrap">
        {row.items.map((item, idx) => (
          <div
            key={`${item.id}-${idx}`}
            className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#11141D] border border-white/[0.08]"
          >
            <ItemIcon item={item.id} name={item.name} size={24} showTooltip />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-100 leading-tight">
                {item.name}
              </div>
              {item.recipe && (
                <div className="text-[9px] text-slate-400 leading-tight">
                  {item.recipe[0]} + {item.recipe[1]}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">{row.noteVi}</p>
    </div>
  );
}

export const ChampionDetailDrawer: React.FC<ChampionDetailDrawerProps> = ({
  champion,
  metaComps,
  staticItems,
  onClose,
  onPrev,
  onNext,
  onSelectTrait,
}) => {
  const [buildSection, setBuildSection] = useState<BuildSectionKey>('standard');
  const [avatarErr, setAvatarErr] = useState(false);
  const [abilityImgErr, setAbilityImgErr] = useState(false);

  useEffect(() => {
    setAvatarErr(false);
    setAbilityImgErr(false);
  }, [champion?.id]);

  // Keyboard navigation (Escape, Left/Right arrows)
  useEffect(() => {
    if (!champion) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [champion, onClose, onPrev, onNext]);

  const telemetry = useMemo(() => {
    if (!champion) return null;
    return parseChampionTelemetry(champion);
  }, [champion]);

  const builds = useMemo(() => {
    if (!champion) return null;
    return computeChampionConditionalBuilds(champion, metaComps, staticItems);
  }, [champion, metaComps, staticItems]);

  if (!champion || !telemetry || !builds) return null;

  const borderColor = getCostBorderColor(champion.cost);
  const mechanic = parseMechanicBadge(champion.mechanics);
  const unlockable = isUnlockableChampion(champion.mechanics);
  const nameEn =
    (champion as StaticEntity & { name_en?: string }).name_en ||
    TFT18_CHAMPION_NAME_EN_BY_ID[champion.id] ||
    TFT18_CHAMPION_NAME_EN_BY_ID[champion.id.toLowerCase()];
  const manaPct =
    telemetry.manaMax > 0
      ? Math.min(100, Math.round((telemetry.manaStart / telemetry.manaMax) * 100))
      : 0;

  const BUILD_TABS: Array<{
    id: BuildSectionKey;
    labelVi: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'standard',
      labelVi: 'Đồ Chuẩn (1 / 2 / 3 Đồ)',
      icon: <Sword className="w-3 h-3 text-sky-400" />,
    },
    {
      id: 'artifact',
      labelVi: 'Có Đồ Tạo Tác',
      icon: <Wrench className="w-3 h-3 text-emerald-400" />,
    },
    {
      id: 'emblem',
      labelVi: 'Có Ấn Tộc/Hệ',
      icon: <Shield className="w-3 h-3 text-amber-400" />,
    },
    {
      id: 'special',
      labelVi: 'Trang Bị Đặc Biệt',
      icon: <Sparkles className="w-3 h-3 text-purple-400" />,
    },
    {
      id: 'all',
      labelVi: 'Tất Cả',
      icon: <Layers className="w-3 h-3 text-slate-300" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <aside
        className="relative w-full max-w-2xl h-full bg-[#11141D] border-l border-white/[0.12] shadow-2xl overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Sticky Inspector Header ── */}
        <div className="sticky top-0 z-20 px-4 sm:px-5 py-3.5 bg-[#0D1017]/95 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Avatar with Mandatory 2px Cost Border */}
            <div
              className="w-14 h-14 rounded-md overflow-hidden bg-slate-900 shrink-0 champion-cost-border"
              style={{
                border: `2px solid ${borderColor}`,
                boxShadow: `0 0 10px ${borderColor}30`,
              }}
            >
              {!avatarErr && champion.icon_url ? (
                <Image
                  src={champion.icon_url}
                  alt={champion.name}
                  width={56}
                  height={56}
                  className="w-full h-full object-cover"
                  unoptimized
                  onError={() => setAvatarErr(true)}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-sm font-black bg-slate-800"
                  style={{ color: borderColor }}
                >
                  {champion.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-100 tracking-tight truncate">
                  {champion.name}
                </h2>
                {nameEn && nameEn !== champion.name && (
                  <span className="text-xs font-mono text-slate-400">
                    ({nameEn})
                  </span>
                )}
                <span
                  className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums"
                  style={{
                    color: borderColor,
                    borderColor: `${borderColor}55`,
                    backgroundColor: `${borderColor}18`,
                  }}
                >
                  {champion.cost} Vàng
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.10]">
                  {builds.archetypeLabelVi}
                </span>
                {mechanic && mechanic.type === 'unlockable' && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${mechanic.badgeClass}`}
                  >
                    {mechanic.label}
                  </span>
                )}
              </div>

              {/* Trait Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(champion.traits || []).map((tName) => (
                  <button
                    key={tName}
                    type="button"
                    onClick={() => onSelectTrait?.(tName)}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#161B26] hover:bg-sky-500/15 text-slate-300 hover:text-sky-300 border border-white/[0.08] hover:border-sky-500/30 transition-colors"
                    title={`Xem chi tiết mốc kích hoạt ${tName}`}
                  >
                    {tName}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Prev / Next / Close Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                className="p-1.5 rounded bg-[#161B26] border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/[0.20] transition-colors"
                title="Tướng trước (←)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="p-1.5 rounded bg-[#161B26] border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/[0.20] transition-colors"
                title="Tướng tiếp theo (→)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded bg-[#161B26] border border-white/[0.08] text-slate-400 hover:text-rose-300 hover:border-rose-500/30 transition-colors ml-1"
              title="Đóng (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── Drawer Body ── */}
        <div className="p-4 sm:p-5 space-y-5 flex-1">
          {/* Unlockable Callout (Set 19 / Special Unlock Units) */}
          {unlockable && mechanic && (
            <div className="p-3 rounded-md bg-amber-500/[0.08] border border-amber-500/30 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Điều Kiện Mở Khóa Đặc Biệt
              </div>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                {mechanic.tooltip}
              </p>
            </div>
          )}

          {/* ── 1. BASE STATS (HP 1★/2★/3★, Mana, Armor, MR, AD, AS, Range) ── */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Chỉ Số Cơ Bản & Thăng Cấp Sao (1★ / 2★ / 3★)
              </h3>
              <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                Hệ số Máu: ×1.0 / ×1.8 / ×3.24
              </span>
            </div>

            {/* Star-Scaled HP & AD Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 rounded-md bg-[#090B10] border border-white/[0.07]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                  Máu Tối Đa (1★ / 2★ / 3★)
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-xs font-semibold text-slate-300">
                    {telemetry.hpByStar[0].toLocaleString()}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className="text-sm font-bold text-slate-100">
                    {telemetry.hpByStar[1].toLocaleString()}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className="text-sm font-black text-amber-300">
                    {telemetry.hpByStar[2].toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-md bg-[#090B10] border border-white/[0.07]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400 mb-1">
                  Sức Mạnh Công Kích (1★ / 2★ / 3★)
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-xs font-semibold text-slate-300">
                    {telemetry.adByStar[0]}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className="text-sm font-bold text-slate-100">
                    {telemetry.adByStar[1]}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className="text-sm font-black text-amber-300">
                    {telemetry.adByStar[2]}
                  </span>
                </div>
              </div>
            </div>

            {/* Secondary Combat Telemetry Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {/* Mana Start/Max */}
              <div className="p-2 rounded-md bg-[#090B10] border border-white/[0.07]">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-sky-400 font-bold">
                  <span>Năng Lượng</span>
                  <Zap className="w-2.5 h-2.5" />
                </div>
                <div className="text-xs font-mono font-bold text-slate-100 tabular-nums mt-0.5">
                  {telemetry.manaStart} / {telemetry.manaMax}
                </div>
                <div className="w-full h-1 rounded-full bg-white/[0.08] mt-1 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 rounded-full"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
              </div>

              {/* Armor */}
              <div className="p-2 rounded-md bg-[#090B10] border border-white/[0.07]">
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  Giáp
                </div>
                <div className="text-xs font-mono font-bold text-slate-100 tabular-nums mt-0.5">
                  {telemetry.armor}
                </div>
              </div>

              {/* Magic Resist */}
              <div className="p-2 rounded-md bg-[#090B10] border border-white/[0.07]">
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  Kháng Phép
                </div>
                <div className="text-xs font-mono font-bold text-slate-100 tabular-nums mt-0.5">
                  {telemetry.magicResist}
                </div>
              </div>

              {/* Attack Speed */}
              <div className="p-2 rounded-md bg-[#090B10] border border-white/[0.07]">
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  Tốc Đánh
                </div>
                <div className="text-xs font-mono font-bold text-slate-100 tabular-nums mt-0.5">
                  {telemetry.attackSpeed.toFixed(2)}
                </div>
              </div>

              {/* Attack Range */}
              <div className="p-2 rounded-md bg-[#090B10] border border-white/[0.07] col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  <span>Tầm Đánh</span>
                  <Crosshair className="w-2.5 h-2.5" />
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs font-mono font-bold text-slate-100 tabular-nums">
                    {telemetry.range} ô
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4].map((cell) => (
                      <span
                        key={cell}
                        className={`w-1.5 h-2 rounded-[1px] ${
                          cell <= telemetry.range
                            ? 'bg-sky-400'
                            : 'bg-white/[0.08]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── 2. FULL VIETNAMESE ABILITY ── */}
          <section className="rounded-lg bg-[#090B10] border border-white/[0.08] overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#0D1017] border-b border-white/[0.07] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-md overflow-hidden bg-slate-900 border border-white/[0.14] shrink-0">
                  {!abilityImgErr && telemetry.ability.icon_url ? (
                    <Image
                      src={telemetry.ability.icon_url}
                      alt={telemetry.ability.name}
                      width={36}
                      height={36}
                      className="w-full h-full object-cover"
                      unoptimized
                      onError={() => setAbilityImgErr(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-black text-sky-300 bg-slate-800">
                      {telemetry.ability.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Kỹ Năng Tướng
                  </div>
                  <h4 className="text-sm font-bold text-slate-100 truncate">
                    {telemetry.ability.name}
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <DamageTypeBadge type={telemetry.ability.damageType} />
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25 tabular-nums">
                  {telemetry.manaStart}/{telemetry.manaMax} NL
                </span>
              </div>
            </div>

            <div className="p-3.5 space-y-3">
              <p className="text-xs text-slate-200 leading-relaxed">
                {telemetry.ability.description}
              </p>

              {/* Scaling Values Breakdown */}
              {telemetry.ability.scaling && telemetry.ability.scaling.length > 0 && (
                <div className="rounded-md bg-[#11141D] border border-white/[0.06] divide-y divide-white/[0.05]">
                  {telemetry.ability.scaling.map((row, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-1.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-400 font-medium">
                        {row.label}
                      </span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums text-right">
                        {row.values}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ── 3. CONDITIONAL RECOMMENDED BUILDS ── */}
          <section className="space-y-3">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Lối Lên Đồ Theo Tình Huống (Meta & Tương Thích Kỹ Năng)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Chuyển nhanh giữa khung đồ chuẩn 1–3 món, đồ Tạo Tác Ornn, Ấn Tộc/Hệ và trang bị Đặc Biệt
              </p>
            </div>

            {/* Section Toggle Bar */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {BUILD_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBuildSection(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    buildSection === tab.id
                      ? 'bg-sky-500/15 text-sky-200 border-sky-500/40'
                      : 'bg-[#090B10] text-slate-400 border-white/[0.08] hover:text-slate-200 hover:border-white/[0.16]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.labelVi}</span>
                </button>
              ))}
            </div>

            {/* Conditional Build Cards */}
            <div className="space-y-2.5">
              {(buildSection === 'standard' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 pt-1">
                      1. Đồ Chuẩn (1 / 2 / 3 Đồ)
                    </div>
                  )}
                  <BuildRowCard row={builds.standard.oneItem} />
                  <BuildRowCard row={builds.standard.twoItems} />
                  <BuildRowCard row={builds.standard.threeItems} />
                  <BuildRowCard row={builds.standard.threeItemsFlex} />
                </div>
              )}

              {(buildSection === 'artifact' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 pt-2">
                      2. Có Đồ Tạo Tác (Ornn Artifacts)
                    </div>
                  )}
                  {builds.withArtifact.map((row) => (
                    <BuildRowCard key={row.id} row={row} />
                  ))}
                </div>
              )}

              {(buildSection === 'emblem' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 pt-2">
                      3. Có Ấn Tộc/Hệ (Emblem Holder)
                    </div>
                  )}
                  {builds.withEmblem.map((row) => (
                    <BuildRowCard key={row.id} row={row} />
                  ))}
                </div>
              )}

              {(buildSection === 'special' || buildSection === 'all') && (
                <div className="space-y-2">
                  {buildSection === 'all' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400 pt-2">
                      4. Trang Bị Đặc Biệt (Ánh Sáng, Hỗ Trợ & Đồ Mùa)
                    </div>
                  )}
                  {builds.withSpecial.map((row) => (
                    <BuildRowCard key={row.id} row={row} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ── 4. FEATURED META COMPS ── */}
          {builds.featuredComps.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Đội Hình Meta Tiêu Biểu Có {champion.name}
                </h3>
                <Link
                  href="/"
                  className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 transition-colors"
                >
                  Xem bảng xếp hạng Meta →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {builds.featuredComps.map((fc) => (
                  <div
                    key={fc.comp_signature}
                    className="p-2.5 rounded-md bg-[#090B10] border border-white/[0.07] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded flex items-center justify-center text-[11px] font-black border shrink-0 ${
                          fc.tier === 'S'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : fc.tier === 'Spicy'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {fc.tier === 'Spicy' ? 'DỊ' : fc.tier}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {fc.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {fc.playstyle}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-xs font-bold text-slate-100">
                        #{fc.avg_placement.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-emerald-400">
                        {fc.top4_rate.toFixed(1)}% Top 4
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
