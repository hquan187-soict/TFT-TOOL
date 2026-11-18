'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp } from '@/types/tft';
import {
  TFT_BASE_COMPONENTS,
  COMPONENT_NAME_TO_ID,
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
  resolveItem,
} from '@/lib/items';
import { getCostBorderColor } from '@/lib/utils';
import { ItemIcon } from '@/components/ui/ItemIcon';
import {
  Search,
  X,
  Puzzle,
  Sword,
  Shield,
  Wrench,
  Sparkles,
  Layers,
} from 'lucide-react';

interface ItemCodexTabProps {
  staticItems: StaticEntity[];
  champions: StaticEntity[];
  metaComps: MetaComp[];
  onInspectChampion: (championId: string) => void;
}

export type CodexItemGroup =
  | 'all'
  | 'component'
  | 'combined'
  | 'emblem'
  | 'artifact'
  | 'special';

export interface UnifiedCodexItem {
  id: string;
  name: string;
  iconUrl: string;
  group: Exclude<CodexItemGroup, 'all'>;
  subLabelVi: string;
  recipe?: [string, string];
  statPills: string[];
  effectVi: string;
}

const COMPONENT_BONUS_BY_NAME: Record<string, string> = {
  'Kiếm B.F': '+10% SMCK',
  'Cung Gỗ': '+10% Tốc Đánh',
  'Gậy Quá Khổ': '+10 SMPT',
  'Nước Mắt Nữ Thần': '+15 Năng Lượng',
  'Giáp Lưới': '+20 Giáp',
  'Áo Choàng Bạc': '+20 Kháng Phép',
  'Đai Khổng Lồ': '+150 Máu',
  'Găng Đấu Tập': '+20% Chí Mạng',
};

function parseStatsAndEffect(rawDescription?: string): {
  statPills: string[];
  effectVi: string;
} {
  if (!rawDescription) {
    return { statPills: [], effectVi: 'Trang bị chiến thuật trong Đấu Trường Chân Lý.' };
  }

  const text = rawDescription.trim();
  const dotIdx = text.indexOf('.');

  if (text.startsWith('+') && dotIdx > 0) {
    const firstSentence = text.slice(0, dotIdx).trim();
    const rest = text.slice(dotIdx + 1).trim();
    const parts = firstSentence
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.startsWith('+'));

    if (parts.length > 0) {
      return {
        statPills: parts,
        effectVi: rest || firstSentence,
      };
    }
  }

  return { statPills: [], effectVi: text };
}

function getComponentIconUrl(compName: string): string {
  const id = COMPONENT_NAME_TO_ID[compName];
  const comp = TFT_BASE_COMPONENTS.find(
    (c) => c.id === id || c.name === compName
  );
  return comp?.iconUrl || compName;
}

function getGroupBadgeStyle(group: Exclude<CodexItemGroup, 'all'>, subLabel: string): string {
  switch (group) {
    case 'component':
      return 'bg-slate-500/15 text-slate-300 border-slate-500/35';
    case 'combined':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/35';
    case 'emblem':
      return subLabel.includes('Xẻng') || subLabel.includes('Chảo') || subLabel.includes('Chiến Thuật')
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
        : 'bg-orange-500/15 text-orange-300 border-orange-500/35';
    case 'artifact':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
    case 'special':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/35';
  }
}

export function buildUnifiedCodexItems(): UnifiedCodexItem[] {
  const list: UnifiedCodexItem[] = [];

  // 1. 10 Base Components
  for (const comp of TFT_BASE_COMPONENTS) {
    list.push({
      id: comp.id,
      name: comp.name,
      iconUrl: comp.iconUrl,
      group: 'component',
      subLabelVi: 'Mảnh Cơ Bản',
      statPills: comp.statSummary ? [comp.statSummary] : [],
      effectVi: comp.description || `Mảnh trang bị thành phần (${comp.name}).`,
    });
  }

  // 2. 36 Combined Standard Items
  for (const item of Object.values(TFT_STANDARD_ITEMS)) {
    const { statPills, effectVi } = parseStatsAndEffect(item.description);
    list.push({
      id: item.id,
      name: item.name,
      iconUrl: item.icon_url,
      group: 'combined',
      subLabelVi: 'Trang Bị Ghép',
      recipe: item.recipe,
      statPills,
      effectVi,
    });
  }

  // 3. Emblems & Tactician Items
  for (const item of Object.values(TFT_EMBLEM_ITEMS)) {
    const isTactician =
      item.recipe &&
      (item.recipe[0] === 'Xẻng Vàng' || item.recipe[0] === 'Chảo Vàng') &&
      (item.recipe[1] === 'Xẻng Vàng' || item.recipe[1] === 'Chảo Vàng');

    const subLabelVi = isTactician
      ? 'Đồ Chiến Thuật (+1 Đội Hình)'
      : item.recipe
      ? `Ấn Ghép (${item.recipe[0]})`
      : 'Ấn Không Ghép Được';

    const bonusStat =
      item.recipe && !isTactician
        ? COMPONENT_BONUS_BY_NAME[item.recipe[1]] || COMPONENT_BONUS_BY_NAME[item.recipe[0]]
        : undefined;

    const { statPills, effectVi } = parseStatsAndEffect(item.description);
    const mergedPills = bonusStat ? [bonusStat, ...statPills] : statPills;

    list.push({
      id: item.id,
      name: item.name,
      iconUrl: item.icon_url,
      group: 'emblem',
      subLabelVi,
      recipe: item.recipe,
      statPills: mergedPills,
      effectVi,
    });
  }

  // 4. Ornn Artifacts
  for (const item of Object.values(TFT_ARTIFACT_ITEMS)) {
    const { statPills, effectVi } = parseStatsAndEffect(item.description);
    list.push({
      id: item.id,
      name: item.name,
      iconUrl: item.icon_url,
      group: 'artifact',
      subLabelVi: 'Tạo Tác Ornn',
      statPills,
      effectVi,
    });
  }

  // 5. Special Set Items (Radiant, Support & Set 18 Items)
  for (const item of Object.values(TFT_SPECIAL_ITEMS)) {
    const isRadiant = item.name.includes('Ánh Sáng');
    const isSet18 = item.id.startsWith('TFT18_');
    const subLabelVi = isSet18
      ? 'Vật Phẩm Mùa 18'
      : isRadiant
      ? 'Trang Bị Ánh Sáng'
      : 'Trang Bị Hỗ Trợ';

    const { statPills, effectVi } = parseStatsAndEffect(item.description);
    list.push({
      id: item.id,
      name: item.name,
      iconUrl: item.icon_url,
      group: 'special',
      subLabelVi,
      statPills,
      effectVi,
    });
  }

  return list;
}

function HolderMiniAvatar({
  champ,
  onClick,
}: {
  champ: StaticEntity;
  onClick: () => void;
}) {
  const [err, setErr] = useState(false);
  const borderColor = getCostBorderColor(champ.cost);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-6 h-6 rounded overflow-hidden bg-slate-900 shrink-0 hover:scale-110 transition-transform champion-cost-border"
      style={{ border: `2px solid ${borderColor}` }}
      title={`Tướng dùng tốt: ${champ.name} (${champ.cost}g) — Nhấp xem chi tiết`}
    >
      {!err && champ.icon_url ? (
        <Image
          src={champ.icon_url}
          alt={champ.name}
          width={24}
          height={24}
          className="w-full h-full object-cover"
          unoptimized
          onError={() => setErr(true)}
        />
      ) : (
        <span
          className="w-full h-full flex items-center justify-center text-[8px] font-bold bg-slate-800"
          style={{ color: borderColor }}
        >
          {champ.name.slice(0, 2)}
        </span>
      )}
    </button>
  );
}

export const ItemCodexTab: React.FC<ItemCodexTabProps> = ({
  champions,
  metaComps,
  onInspectChampion,
}) => {
  const [groupFilter, setGroupFilter] = useState<CodexItemGroup>('all');
  const [selectedComponentId, setSelectedComponentId] = useState<string>('');
  const [search, setSearch] = useState('');

  const allCodexItems = useMemo(() => buildUnifiedCodexItems(), []);

  // Build item ID -> Top Meta Champion Holders map
  const itemHoldersMap = useMemo(() => {
    const champByName = new Map<string, StaticEntity>();
    for (const c of champions) {
      champByName.set(c.id.toLowerCase(), c);
      champByName.set(c.name.toLowerCase(), c);
    }

    const holderCounts = new Map<string, Map<string, { champ: StaticEntity; score: number }>>();
    for (const comp of metaComps) {
      const weight = Math.max(10, Number(comp.games_count) || 50);
      for (const unit of comp.core_units || []) {
        const matchedChamp =
          champByName.get(unit.champion_id.toLowerCase()) ||
          champByName.get(unit.name.toLowerCase());
        if (!matchedChamp) continue;

        for (const rawItem of unit.bis_items || []) {
          const resolved = resolveItem(rawItem);
          if (!resolved || resolved.id === 'unknown') continue;

          const sub = holderCounts.get(resolved.id) || new Map();
          const prev = sub.get(matchedChamp.id);
          if (prev) {
            prev.score += weight;
          } else {
            sub.set(matchedChamp.id, { champ: matchedChamp, score: weight });
          }
          holderCounts.set(resolved.id, sub);
        }
      }
    }

    const finalMap = new Map<string, StaticEntity[]>();
    for (const [itemId, sub] of holderCounts.entries()) {
      const sorted = Array.from(sub.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((x) => x.champ);
      finalMap.set(itemId, sorted);
    }
    return finalMap;
  }, [champions, metaComps]);

  const counts = useMemo(() => {
    return {
      all: allCodexItems.length,
      component: allCodexItems.filter((i) => i.group === 'component').length,
      combined: allCodexItems.filter((i) => i.group === 'combined').length,
      emblem: allCodexItems.filter((i) => i.group === 'emblem').length,
      artifact: allCodexItems.filter((i) => i.group === 'artifact').length,
      special: allCodexItems.filter((i) => i.group === 'special').length,
    };
  }, [allCodexItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCodexItems.filter((item) => {
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;

      if (selectedComponentId) {
        const isSelfComponent = item.id === selectedComponentId;
        const usesComponent =
          item.recipe &&
          (COMPONENT_NAME_TO_ID[item.recipe[0]] === selectedComponentId ||
            COMPONENT_NAME_TO_ID[item.recipe[1]] === selectedComponentId);
        if (!isSelfComponent && !usesComponent) return false;
      }

      if (q) {
        const nameMatch = item.name.toLowerCase().includes(q);
        const effectMatch = item.effectVi.toLowerCase().includes(q);
        const statMatch = item.statPills.some((s) => s.toLowerCase().includes(q));
        const recipeMatch = item.recipe?.some((r) => r.toLowerCase().includes(q));
        const holderMatch = (itemHoldersMap.get(item.id) || []).some((c) =>
          c.name.toLowerCase().includes(q)
        );
        return nameMatch || effectMatch || statMatch || Boolean(recipeMatch) || holderMatch;
      }

      return true;
    });
  }, [allCodexItems, groupFilter, selectedComponentId, search, itemHoldersMap]);

  const GROUP_TABS: Array<{
    id: CodexItemGroup;
    labelVi: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'all',
      labelVi: 'Tất Cả',
      count: counts.all,
      icon: <Layers className="w-3.5 h-3.5 text-slate-300" />,
    },
    {
      id: 'component',
      labelVi: 'Mảnh Cơ Bản',
      count: counts.component,
      icon: <Puzzle className="w-3.5 h-3.5 text-slate-300" />,
    },
    {
      id: 'combined',
      labelVi: 'Trang Bị Ghép',
      count: counts.combined,
      icon: <Sword className="w-3.5 h-3.5 text-sky-400" />,
    },
    {
      id: 'emblem',
      labelVi: 'Ấn Tộc/Hệ',
      count: counts.emblem,
      icon: <Shield className="w-3.5 h-3.5 text-amber-400" />,
    },
    {
      id: 'artifact',
      labelVi: 'Đồ Tạo Tác',
      count: counts.artifact,
      icon: <Wrench className="w-3.5 h-3.5 text-emerald-400" />,
    },
    {
      id: 'special',
      labelVi: 'Trang Bị Đặc Biệt',
      count: counts.special,
      icon: <Sparkles className="w-3.5 h-3.5 text-purple-400" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* ── Filter & Component Recipe Bar ── */}
      <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-3.5 space-y-3">
        {/* Search + Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên đồ, mảnh ghép (Xẻng Vàng, Chảo Vàng...), chỉ số (+SMCK, Vết Thương Sâu) hoặc tướng..."
              className="w-full h-8 pl-8 pr-8 bg-[#090B10] border border-white/[0.08] rounded-md text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500/45 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span className="font-mono font-bold text-xs text-slate-200 tabular-nums px-2.5 py-1 rounded bg-[#090B10] border border-white/[0.08] self-start sm:self-auto">
            {filteredItems.length}/{allCodexItems.length} trang bị
          </span>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {GROUP_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupFilter(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                groupFilter === tab.id
                  ? 'bg-sky-500/15 text-sky-200 border-sky-500/40'
                  : 'bg-[#090B10] text-slate-400 border-white/[0.08] hover:text-slate-200 hover:border-white/[0.16]'
              }`}
            >
              {tab.icon}
              <span>{tab.labelVi}</span>
              <span className="text-[10px] font-mono opacity-75 tabular-nums">
                ({tab.count})
              </span>
            </button>
          ))}
        </div>

        {/* Interactive 10-Piece Base Component Recipe Filter */}
        <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="font-bold uppercase tracking-wider">
              Lọc Nhanh Công Thức Theo Mảnh Cơ Bản (Nhấp Xẻng / Chảo / Mảnh Đồ)
            </span>
            {selectedComponentId && (
              <button
                type="button"
                onClick={() => setSelectedComponentId('')}
                className="text-rose-300 hover:text-rose-200 font-semibold"
              >
                Bỏ chọn mảnh ghép
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {TFT_BASE_COMPONENTS.map((comp) => {
              const active = selectedComponentId === comp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() =>
                    setSelectedComponentId((prev) =>
                      prev === comp.id ? '' : comp.id
                    )
                  }
                  className={`flex flex-col items-center gap-1 p-1.5 rounded-md border transition-all ${
                    active
                      ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                      : 'bg-[#090B10] border-white/[0.07] hover:border-white/[0.20] text-slate-300'
                  }`}
                  title={`Xem toàn bộ đồ ghép từ ${comp.name}`}
                >
                  <ItemIcon
                    item={comp.iconUrl}
                    name={comp.name}
                    size={22}
                    showTooltip={false}
                  />
                  <span className="text-[9px] font-semibold truncate max-w-full">
                    {comp.name.replace(' Nữ Thần', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Item Codex Cards Grid ── */}
      {filteredItems.length === 0 ? (
        <div className="bg-[#11141D] border border-white/[0.08] rounded-lg py-16 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-300">
            Không có trang bị nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setGroupFilter('all');
              setSelectedComponentId('');
              setSearch('');
            }}
            className="px-3 py-1.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-semibold"
          >
            Đặt lại kho trang bị
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {filteredItems.map((item) => {
            const holders = itemHoldersMap.get(item.id) || [];
            return (
              <div
                key={item.id}
                className="bg-[#11141D] border border-white/[0.08] hover:border-white/[0.16] rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
              >
                <div className="space-y-2.5">
                  {/* Card Top: Icon + Name + Category + Recipe */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ItemIcon
                        item={item.iconUrl}
                        name={item.name}
                        size={36}
                        showTooltip={false}
                      />
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                          {item.name}
                        </h3>
                        <span
                          className={`inline-block mt-0.5 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${getGroupBadgeStyle(
                            item.group,
                            item.subLabelVi
                          )}`}
                        >
                          {item.subLabelVi}
                        </span>
                      </div>
                    </div>

                    {/* Exact Spatula / Pan / Component Recipe Equation */}
                    {item.recipe && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded bg-[#090B10] border border-white/[0.08] shrink-0">
                        <ItemIcon
                          item={getComponentIconUrl(item.recipe[0])}
                          name={item.recipe[0]}
                          size={18}
                          showTooltip
                        />
                        <span className="text-[10px] font-mono text-slate-500">+</span>
                        <ItemIcon
                          item={getComponentIconUrl(item.recipe[1])}
                          name={item.recipe[1]}
                          size={18}
                          showTooltip
                        />
                      </div>
                    )}
                  </div>

                  {/* Recipe Text Label (for crystal-clear scanning) */}
                  {item.recipe && (
                    <div className="text-[10px] font-medium text-amber-300/90 bg-amber-500/[0.06] border border-amber-500/15 rounded px-2 py-0.5 inline-block">
                      Công thức: {item.recipe[0]} + {item.recipe[1]}
                    </div>
                  )}

                  {/* Stat Bonus Pills */}
                  {item.statPills.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {item.statPills.map((pill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono font-bold text-sky-300 bg-[#090B10] border border-white/[0.08] px-1.5 py-0.5 rounded tabular-nums"
                        >
                          {pill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Full Vietnamese Passive Effect */}
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.effectVi}
                  </p>
                </div>

                {/* Optional Meta Holders Row */}
                {holders.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Tướng Meta thường dùng:
                    </span>
                    <div className="flex items-center gap-1">
                      {holders.map((champ) => (
                        <HolderMiniAvatar
                          key={champ.id}
                          champ={champ}
                          onClick={() => onInspectChampion(champ.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
