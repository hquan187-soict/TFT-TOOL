'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  parseMechanicBadge,
  isUnlockableChampion,
  getSet19UnlockConditions,
  getUnlockCategoryBadge,
  isTwoSlotUnit,
  ChampionUnlockConditionInfo,
} from '@/lib/adapters/set-mechanic';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { computeChampionConditionalBuilds } from '@/lib/adapters/champion-builds';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  Search,
  X,
  ChevronDown,
  ArrowUpRight,
  AlertTriangle,
  Lock,
  Users,
} from 'lucide-react';

interface ChampionInspectorTabProps {
  champions: StaticEntity[];
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  selectedChampionId: string | null;
  onSelectChampion: (championId: string | null) => void;
  initialTraitFilter?: string;
  initialSearch?: string;
  initialView?: 'encyclopedia' | 'unlockables';
}

const COST_FILTERS: Array<{ labelVi: string; value: number }> = [
  { labelVi: 'Tất Cả', value: 0 },
  { labelVi: '1 Vàng', value: 1 },
  { labelVi: '2 Vàng', value: 2 },
  { labelVi: '3 Vàng', value: 3 },
  { labelVi: '4 Vàng', value: 4 },
  { labelVi: '5 Vàng', value: 5 },
  { labelVi: '7 Vàng', value: 7 },
];

type TabSubView = 'encyclopedia' | 'unlockables';
type UnlockFilter = 'all' | 'unlockable' | 'standard';
type StrategicTierFilter = 'all' | 'flexible' | 'capstone' | 'chase';

const SET19_NAME_EN_BY_ID = new Map<string, string>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.nameEn])
);

const STRATEGIC_TIER_META: Array<{
  id: 'flexible' | 'capstone' | 'chase';
  titleVi: string;
  subtitleVi: string;
}> = [
  {
    id: 'flexible',
    titleVi: '1. Tùy Chọn Linh Hoạt',
    subtitleVi: 'Mở khóa sớm/giữa trận qua điều kiện ghép đồ, vị trí hoặc nâng sao đầu trận',
  },
  {
    id: 'capstone',
    titleVi: '2. Mốc Đỉnh Cao 5 Vàng & Chủ Lực',
    subtitleVi: 'Tướng 4–5 Vàng chủ lực cuối trận mở khóa khi đạt mốc sao, vàng hoặc chỉ số tộc',
  },
  {
    id: 'chase',
    titleVi: '3. Mục Tiêu Săn Đuổi 7 Vàng',
    subtitleVi: '4 Tướng Exodia 7 Vàng tối thượng (Baron Nashor [2 Ô], Rakan, Smeech, Sona)',
  },
];

function resolveChampionNameEn(champion: StaticEntity): string | undefined {
  if (typeof champion.name_en === 'string' && champion.name_en.trim()) {
    return champion.name_en.trim();
  }
  const mech = champion.mechanics as unknown as Record<string, unknown> | undefined;
  if (typeof mech?.name_en === 'string' && mech.name_en.trim()) {
    return mech.name_en.trim();
  }
  return SET19_NAME_EN_BY_ID.get(champion.id.toLowerCase()) || champion.name;
}

function AkaliPairCallout({
  championsById,
  onSelectChampion,
}: {
  championsById: Map<string, StaticEntity>;
  onSelectChampion: (id: string) => void;
}) {
  const akaliKda =
    championsById.get('tft19_akalikda') ??
    SET19_CHAMPIONS.find((c) => c.id === 'TFT19_AkaliKDA');
  const akaliTd =
    championsById.get('tft19_akalitd') ??
    SET19_CHAMPIONS.find((c) => c.id === 'TFT19_AkaliTD');

  const kdaId = akaliKda?.id || 'TFT19_AkaliKDA';
  const tdId = akaliTd?.id || 'TFT19_AkaliTD';
  const kdaIcon =
    akaliKda && 'icon_url' in akaliKda ? akaliKda.icon_url : akaliKda?.icon || '';
  const tdIcon =
    akaliTd && 'icon_url' in akaliTd ? akaliTd.icon_url : akaliTd?.icon || '';
  const goldBorder = getCostBorderColor(5);

  return (
    <div
      className="rounded-lg border p-3.5 space-y-3"
      style={{
        backgroundColor: 'var(--tier-s-bg)',
        borderColor: 'color-mix(in srgb, var(--tier-s) 38%, transparent)',
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
            style={{ color: 'var(--tier-s)' }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Cảnh Báo Khóa Chéo Độc Quyền: Akali K/DA ↔ Akali True Damage</span>
          </div>
          <p className="text-xs text-[var(--text-primary)] leading-relaxed">
            Trong mỗi trận đấu Mùa 19, <strong className="font-bold">chỉ có thể mở khóa duy nhất một phiên bản Akali</strong>. Ngay khi bạn hoàn thành điều kiện mở khóa của{' '}
            <strong>Akali K/DA</strong> (12 cấp sao K/DA khác nhau), phiên bản <strong>Akali True Damage</strong> sẽ bị{' '}
            <strong style={{ color: 'var(--tier-s)' }}>khóa vĩnh viễn</strong> trong suốt ván đấu đó — và ngược lại (tích đủ Bling True Damage sẽ khóa vĩnh viễn Akali K/DA).
          </p>
        </div>

        {/* Both Akali Portraits wrapped in EntityTrigger */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => onSelectChampion(kdaId)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] transition-colors text-left"
            title="Xem hồ sơ Akali K/DA (5 Vàng)"
          >
            <EntityTrigger type="unit" id={kdaId} focusable={false}>
              <div
                className="relative w-10 h-10 rounded-md overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                style={{ border: `2px solid ${goldBorder}` }}
              >
                {kdaIcon ? (
                  <Image
                    src={kdaIcon}
                    alt="Akali K/DA"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                    AK
                  </span>
                )}
              </div>
            </EntityTrigger>
            <div className="leading-tight">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                🔒 Akali K/DA
              </div>
              <div className="text-[10px] font-mono text-[var(--text-muted)]">
                5g · K/DA · Đồ Tể
              </div>
            </div>
          </button>

          <span
            className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
            style={{ color: 'var(--tier-s)' }}
          >
            VS
          </span>

          <button
            type="button"
            onClick={() => onSelectChampion(tdId)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] transition-colors text-left"
            title="Xem hồ sơ Akali True Damage (5 Vàng)"
          >
            <EntityTrigger type="unit" id={tdId} focusable={false}>
              <div
                className="relative w-10 h-10 rounded-md overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                style={{ border: `2px solid ${goldBorder}` }}
              >
                {tdIcon ? (
                  <Image
                    src={tdIcon}
                    alt="Akali True Damage"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                    AT
                  </span>
                )}
              </div>
            </EntityTrigger>
            <div className="leading-tight">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                🔒 Akali True Damage
              </div>
              <div className="text-[10px] font-mono text-[var(--text-muted)]">
                5g · True Damage · Tự Do
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

function UnlockableGuideCard({
  item,
  isSelected,
  onSelect,
}: {
  item: ChampionUnlockConditionInfo;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(item.cost);
  const isCost7 = item.cost === 7;
  const badge = getUnlockCategoryBadge(item.category, 'vi');
  const isAkali =
    item.championId.toLowerCase().includes('akali');

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left p-3 rounded-lg border transition-colors flex flex-col justify-between gap-2.5 group ${
        isSelected
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <EntityTrigger type="unit" id={item.championId} focusable={false}>
            <div
              className={`relative w-11 h-11 rounded-md overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border group-hover:scale-105 transition-transform ${
                isCost7 ? 'champion-cost-7' : ''
              }`}
              style={{ border: `2px solid ${borderColor}` }}
            >
              {!imgErr && item.iconUrl ? (
                <Image
                  src={item.iconUrl}
                  alt={item.name}
                  width={44}
                  height={44}
                  className="w-full h-full object-cover"
                  unoptimized
                  onError={() => setImgErr(true)}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-xs font-black bg-[var(--bg-slot)]"
                  style={{ color: borderColor }}
                >
                  {item.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </EntityTrigger>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                🔒 {item.name}
              </span>
              <span
                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0"
                style={{
                  color: borderColor,
                  borderColor: `${borderColor}55`,
                  backgroundColor: `${borderColor}18`,
                }}
              >
                {item.cost}g
              </span>
              {item.slotsRequired === 2 && (
                <span
                  className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded border shrink-0"
                  style={{
                    color: 'var(--cost-7)',
                    borderColor: 'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                    backgroundColor: 'var(--cost-7-bg)',
                  }}
                >
                  [2 Ô]
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 flex-wrap mt-1">
              {item.traits.map((tr) => (
                <EntityTrigger key={tr} type="trait" id={tr} focusable={false}>
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded">
                    {tr}
                  </span>
                </EntityTrigger>
              ))}
            </div>
          </div>
        </div>

        <span
          className={`shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${badge.badgeClass}`}
        >
          {badge.label}
        </span>
      </div>

      <div
        className={`px-2.5 py-2 rounded-md border text-[11px] leading-snug ${
          isAkali
            ? 'bg-[var(--tier-s-bg)] border-[var(--tier-s)]/30 text-[var(--text-primary)]'
            : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
        }`}
      >
        <span className="font-semibold text-[var(--text-primary)]">Điều kiện: </span>
        {item.conditionVi}
      </div>
    </button>
  );
}

function ChampionGridTile({
  champion,
  previewItems,
  isSelected,
  onSelect,
}: {
  champion: StaticEntity;
  previewItems: string[];
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(champion.cost);
  const isCost7 = champion.cost === 7;
  const mechanic = parseMechanicBadge(champion.mechanics);
  const unlockable = isUnlockableChampion(champion.mechanics);
  const twoSlot = isTwoSlotUnit({
    slotsRequired:
      champion.mechanics && 'slotsRequired' in champion.mechanics
        ? champion.mechanics.slotsRequired
        : undefined,
    champion_id: champion.id,
    name: champion.name,
  });
  const telemetry = useMemo(() => parseChampionTelemetry(champion), [champion]);
  const nameEn = resolveChampionNameEn(champion);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left p-3 rounded-lg border transition-colors duration-150 group flex flex-col justify-between gap-2.5 ${
        isSelected
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] shadow-sm'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
      }`}
    >
      {/* Top Row: Avatar + Name + Cost + Open Indicator */}
      <div className="flex items-start gap-3">
        <EntityTrigger type="unit" id={champion.id} focusable={false}>
          <div
            className={`relative w-12 h-12 rounded-md overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border group-hover:scale-105 transition-transform ${
              isCost7 ? 'champion-cost-7' : ''
            }`}
            style={{
              border: `2px solid ${borderColor}`,
              boxShadow: isCost7
                ? '0 0 10px rgba(45, 212, 191, 0.35)'
                : `0 0 8px ${borderColor}22`,
            }}
          >
            {!imgErr && champion.icon_url ? (
              <Image
                src={champion.icon_url}
                alt={champion.name}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center text-xs font-black bg-[var(--bg-slot)]"
                style={{ color: borderColor }}
              >
                {champion.name.slice(0, 2).toUpperCase()}
              </div>
            )}

            {unlockable && (
              <div className="absolute bottom-0 inset-x-0 bg-amber-500/95 text-neutral-950 text-[7px] font-black text-center uppercase tracking-tight py-0.5">
                🔒 Mở Khóa
              </div>
            )}
          </div>
        </EntityTrigger>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                {champion.name}
              </span>
              {nameEn && nameEn !== champion.name && (
                <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                  ({nameEn})
                </span>
              )}
              <span
                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0"
                style={{
                  color: borderColor,
                  borderColor: `${borderColor}55`,
                  backgroundColor: `${borderColor}18`,
                }}
              >
                {champion.cost}g
              </span>
              {twoSlot && (
                <span
                  className="text-[9px] font-mono font-black px-1 py-0.5 rounded border shrink-0"
                  style={{
                    color: 'var(--cost-7)',
                    borderColor: 'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                    backgroundColor: 'var(--cost-7-bg)',
                  }}
                >
                  2 Ô
                </span>
              )}
              {mechanic && mechanic.type === 'unlockable' && !unlockable && (
                <span
                  className={`text-[8px] font-bold px-1 py-0.5 rounded border shrink-0 ${mechanic.badgeClass}`}
                >
                  {mechanic.label}
                </span>
              )}
            </div>

            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-colors" />
          </div>

          {/* Traits wrapped in EntityTrigger */}
          <div className="flex items-center gap-1 flex-wrap mt-1">
            {(champion.traits || []).slice(0, 3).map((trait) => (
              <EntityTrigger
                key={trait}
                type="trait"
                id={trait}
                focusable={false}
              >
                <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded">
                  {trait}
                </span>
              </EntityTrigger>
            ))}
          </div>
        </div>
      </div>

      {/* Ability or Unlock Condition Snippet */}
      <div className="px-2 py-1.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-0.5">
        <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
          {telemetry.ability.name}
        </div>
        <p className="text-[10px] text-[var(--text-muted)] line-clamp-1">
          {unlockable && mechanic?.tooltip
            ? `🔒 ${mechanic.tooltip}`
            : telemetry.ability.description}
        </p>
      </div>

      {/* Bottom Strip: Base Telemetry + Top 3 BiS Items */}
      <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
          <span title="Máu 1 Sao">{telemetry.hpByStar[0]} Máu</span>
          <span>•</span>
          <span title="Năng lượng khởi đầu / tối đa" className="text-[var(--accent-primary)]">
            {telemetry.manaStart}/{telemetry.manaMax} NL
          </span>
          <span>•</span>
          <span title="Tầm đánh">{telemetry.range} ô</span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {previewItems.slice(0, 3).map((itemId, idx) => (
            <EntityTrigger
              key={`${itemId}-${idx}`}
              type="item"
              id={itemId}
              focusable={false}
            >
              <ItemIcon item={itemId} size={18} showTooltip={false} />
            </EntityTrigger>
          ))}
        </div>
      </div>
    </button>
  );
}

export const ChampionInspectorTab: React.FC<ChampionInspectorTabProps> = ({
  champions,
  metaComps,
  staticItems,
  selectedChampionId,
  onSelectChampion,
  initialTraitFilter = '',
  initialSearch = '',
  initialView,
}) => {
  const [subView, setSubView] = useState<TabSubView>(
    initialView ?? 'encyclopedia'
  );
  const [search, setSearch] = useState(initialSearch);
  const [costFilter, setCostFilter] = useState<number>(0);
  const [traitFilter, setTraitFilter] = useState<string>(initialTraitFilter);
  const [unlockFilter, setUnlockFilter] = useState<UnlockFilter>('all');
  const [strategicTierFilter, setStrategicTierFilter] =
    useState<StrategicTierFilter>('all');

  useEffect(() => {
    if (initialTraitFilter !== undefined) {
      setTraitFilter(initialTraitFilter);
    }
  }, [initialTraitFilter]);

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
      setSubView('encyclopedia');
    }
  }, [initialSearch]);

  // Playable 1–7g units sorted by cost ascending then Vietnamese name
  const playableChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => {
        if (a.cost !== b.cost) return a.cost - b.cost;
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [champions]);

  const championsById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of playableChampions) {
      map.set(c.id.toLowerCase(), c);
    }
    return map;
  }, [playableChampions]);

  const unlockConditions = useMemo(
    () => getSet19UnlockConditions({ entities: playableChampions }),
    [playableChampions]
  );

  const allTraitNames = useMemo(() => {
    const set = new Set<string>();
    for (const c of playableChampions) {
      for (const t of c.traits || []) {
        if (t.trim()) set.add(t.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [playableChampions]);

  // Precompute top 3 BiS items per champion for ultra-fast card preview
  const previewItemMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of playableChampions) {
      const b = computeChampionConditionalBuilds(c, metaComps, staticItems);
      map.set(
        c.id,
        b.standard.threeItems.items.map((i) => i.id)
      );
    }
    return map;
  }, [playableChampions, metaComps, staticItems]);

  const filteredChampions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playableChampions.filter((champ) => {
      if (costFilter > 0 && champ.cost !== costFilter) return false;
      if (traitFilter && !(champ.traits || []).includes(traitFilter)) return false;

      const isLocked = isUnlockableChampion(champ.mechanics);
      if (unlockFilter === 'unlockable' && !isLocked) return false;
      if (unlockFilter === 'standard' && isLocked) return false;

      if (q) {
        const telemetry = parseChampionTelemetry(champ);
        const nameEn = (resolveChampionNameEn(champ) || '').toLowerCase();
        const matchesName =
          champ.name.toLowerCase().includes(q) || nameEn.includes(q);
        const matchesId = champ.id.toLowerCase().includes(q);
        const matchesTrait = (champ.traits || []).some((t) =>
          t.toLowerCase().includes(q)
        );
        const matchesAbility =
          telemetry.ability.name.toLowerCase().includes(q) ||
          telemetry.ability.description.toLowerCase().includes(q);
        return matchesName || matchesId || matchesTrait || matchesAbility;
      }

      return true;
    });
  }, [playableChampions, costFilter, traitFilter, unlockFilter, search]);

  const filteredUnlockables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unlockConditions.filter((u) => {
      if (costFilter > 0 && u.cost !== costFilter) return false;
      if (traitFilter && !u.traits.includes(traitFilter)) return false;
      if (strategicTierFilter !== 'all' && u.category !== strategicTierFilter) {
        return false;
      }
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.nameEn.toLowerCase().includes(q) ||
          u.conditionVi.toLowerCase().includes(q) ||
          u.traits.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [unlockConditions, costFilter, traitFilter, strategicTierFilter, search]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setCostFilter(0);
    setTraitFilter('');
    setUnlockFilter('all');
    setStrategicTierFilter('all');
  }, []);

  const hasActiveFilter =
    Boolean(search) ||
    costFilter > 0 ||
    Boolean(traitFilter) ||
    unlockFilter !== 'all' ||
    strategicTierFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* ── Seamless Sub-View Switcher (94 Champions Grid vs 36 Unlockables Guide) ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSubView('encyclopedia')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold border transition-colors ${
                subView === 'encyclopedia'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Bách Khoa 94 Tướng</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface)] tabular-nums">
                {playableChampions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('unlockables')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold border transition-colors ${
                subView === 'unlockables'
                  ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/45'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Cẩm Nang 36 Tướng Mở Khóa</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface)] tabular-nums">
                {unlockConditions.length}
              </span>
            </button>
          </div>

          <span className="font-mono font-bold text-xs text-[var(--text-primary)] tabular-nums px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] self-start sm:self-auto">
            {subView === 'unlockables'
              ? `${filteredUnlockables.length}/${unlockConditions.length} tướng mở khóa`
              : `${filteredChampions.length}/${playableChampions.length} tướng`}
          </span>
        </div>

        {/* Search + Trait Select + Unlock Quick Filter */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                subView === 'unlockables'
                  ? 'Tìm tên tướng mở khóa, điều kiện nhiệm vụ (vd: Akali, Baron, 250 lượt, 900 Hype)...'
                  : 'Tìm tên tướng, tộc/hệ hoặc hiệu ứng kỹ năng...'
              }
              className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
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

          {/* Trait Select */}
          <div className="relative shrink-0">
            <select
              value={traitFilter}
              onChange={(e) => setTraitFilter(e.target.value)}
              className="appearance-none h-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-3 pr-8 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer"
            >
              <option value="">Tất Cả Tộc / Hệ</option>
              {allTraitNames.map((tName) => (
                <option key={tName} value={tName}>
                  {tName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          </div>

          {/* Unlockable / Strategic Tier Pills */}
          {subView === 'encyclopedia' ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setUnlockFilter((prev) =>
                    prev === 'unlockable' ? 'all' : 'unlockable'
                  )
                }
                className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  unlockFilter === 'unlockable'
                    ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                🔒 Mở Khóa ({unlockConditions.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  setUnlockFilter((prev) =>
                    prev === 'standard' ? 'all' : 'standard'
                  )
                }
                className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  unlockFilter === 'standard'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                Tướng Thường ({playableChampions.length - unlockConditions.length})
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 shrink-0 flex-wrap">
              {(
                [
                  { id: 'all', label: 'Tất Cả (36)' },
                  { id: 'flexible', label: 'Tùy Chọn Linh Hoạt (10)' },
                  { id: 'capstone', label: 'Đỉnh Cao 5g & Chủ Lực (22)' },
                  { id: 'chase', label: 'Săn Đuổi 7g (4)' },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setStrategicTierFilter(tier.id)}
                  className={`h-8 px-2.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    strategicTierFilter === tier.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Row: Cost Pills 1g–7g */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {COST_FILTERS.map(({ labelVi, value }) => {
              const isSelected = costFilter === value;
              const dotColor =
                value > 0 ? getCostBorderColor(value as ChampionCost) : undefined;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCostFilter(value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                  )}
                  <span>{labelVi}</span>
                </button>
              );
            })}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2 py-1 rounded text-[11px] font-semibold text-rose-700 dark:text-rose-400 hover:underline transition-colors"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">
            Nhấp vào tướng bất kỳ để mở hồ sơ kỹ năng &amp; đồ chuẩn
          </span>
        </div>
      </div>

      {/* ── VIEW 1: CẨM NANG 36 TƯỚNG MỞ KHÓA (3 STRATEGIC TIERS + AKALI CALLOUT) ── */}
      {subView === 'unlockables' ? (
        <div className="space-y-5">
          {/* Unmistakable Mutually-Exclusive Akali Warning Callout */}
          <AkaliPairCallout
            championsById={championsById}
            onSelectChampion={(id) => onSelectChampion(id)}
          />

          {filteredUnlockables.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-14 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                Không tìm thấy tướng mở khóa nào khớp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
              >
                Hiển thị tất cả 36 tướng mở khóa
              </button>
            </div>
          ) : (
            STRATEGIC_TIER_META.map((tier) => {
              const itemsInTier = filteredUnlockables.filter(
                (u) => u.category === tier.id
              );
              if (itemsInTier.length === 0) return null;

              const badge = getUnlockCategoryBadge(tier.id, 'vi');

              return (
                <section key={tier.id} className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-1">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                          {tier.titleVi}
                        </h2>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${badge.badgeClass}`}
                        >
                          {itemsInTier.length} tướng
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {tier.subtitleVi}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {itemsInTier.map((item) => (
                      <UnlockableGuideCard
                        key={item.championId}
                        item={item}
                        isSelected={selectedChampionId === item.championId}
                        onSelect={() => onSelectChampion(item.championId)}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      ) : (
        /* ── VIEW 2: FULL 94-CHAMPION ENCYCLOPEDIA GRID ── */
        <>
          {/* Compact Unlockables Reminder & Akali Quick Strip when viewing encyclopedia */}
          {(!hasActiveFilter || search.toLowerCase().includes('akali')) && (
            <AkaliPairCallout
              championsById={championsById}
              onSelectChampion={(id) => onSelectChampion(id)}
            />
          )}

          {filteredChampions.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                Không tìm thấy tướng phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Hiển thị lại toàn bộ 94 tướng
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredChampions.map((champ) => (
                <ChampionGridTile
                  key={champ.id}
                  champion={champ}
                  previewItems={previewItemMap.get(champ.id) || []}
                  isSelected={selectedChampionId === champ.id}
                  onSelect={() => onSelectChampion(champ.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
