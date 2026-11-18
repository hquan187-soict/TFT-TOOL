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
  nameEn?: string;
  iconUrl: string;
  group: Exclude<CodexItemGroup, 'all'>;
  subLabelVi: string;
  recipe?: [string, string];
  statPills: string[];
  effectVi: string;
}

const PURGED_SPECIAL_ITEM_IDS = new Set<string>([
  'tft18_item_darkfairyfruit',
  'tft18_item_faeriequeenscrown',
  'tft18_item_queenguardsarmor',
]);

const NON_SET18_EMBLEM_KEYS = new Set<string>([
  'divine_emblem',
  'duelist_emblem',
  'sorcerer_emblem',
  'mythic_emblem',
  'sentinel_emblem',
  'sniper_emblem',
]);

const VERIFIED_SET18_UNCRAFTABLE_EMBLEMS: Array<{
  id: string;
  name: string;
  nameEn: string;
  iconUrl: string;
  effectVi: string;
}> = [
  {
    id: 'DA_18_EmblemCoven',
    name: 'Ấn Tiên Hắc Ám',
    nameEn: 'Coven Emblem',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_coven.png',
    effectVi: 'Chủ sở hữu nhận thêm tộc Tiên Hắc Ám (Không ghép được từ Xẻng/Chảo).',
  },
  {
    id: 'DA_18_EmblemDefender',
    name: 'Ấn Vệ Quân',
    nameEn: 'Defender Emblem',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_defender.png',
    effectVi: 'Chủ sở hữu nhận thêm hệ Vệ Quân (Không ghép được từ Xẻng/Chảo).',
  },
  {
    id: 'DA_18_EmblemFloraFatalis',
    name: 'Ấn Thực Vật',
    nameEn: 'Flora Fatalis Emblem',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_florafatalis.png',
    effectVi: 'Chủ sở hữu nhận thêm tộc Thực Vật (Không ghép được từ Xẻng/Chảo).',
  },
  {
    id: 'DA_18_EmblemJuggernaut',
    name: 'Ấn Dũng Sĩ',
    nameEn: 'Juggernaut Emblem',
    iconUrl:
      'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_juggernaut.png',
    effectVi: 'Chủ sở hữu nhận thêm hệ Dũng Sĩ (Không ghép được từ Xẻng/Chảo).',
  },
];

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
      return 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]';
    case 'combined':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35';
    case 'emblem':
      return subLabel.includes('Xẻng') || subLabel.includes('Chảo') || subLabel.includes('Chiến Thuật')
        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
        : 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/35';
    case 'artifact':
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/35';
    case 'special':
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35';
  }
}

export function buildUnifiedCodexItems(staticItems: StaticEntity[] = []): UnifiedCodexItem[] {
  const list: UnifiedCodexItem[] = [];
  const seenNames = new Set<string>();

  // 1. 10 Base Components
  for (const comp of TFT_BASE_COMPONENTS) {
    seenNames.add(comp.name.toLowerCase());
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
    seenNames.add(item.name.toLowerCase());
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

  // 3. Craftable Set 18 Emblems & Tactician Items
  for (const [key, item] of Object.entries(TFT_EMBLEM_ITEMS)) {
    if (NON_SET18_EMBLEM_KEYS.has(key) || key === 'coven_emblem') continue;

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

    seenNames.add(item.name.toLowerCase());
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

  // Verified Set 18 Uncraftable Emblems from CDragon
  for (const emb of VERIFIED_SET18_UNCRAFTABLE_EMBLEMS) {
    if (seenNames.has(emb.name.toLowerCase())) continue;
    seenNames.add(emb.name.toLowerCase());
    list.push({
      id: emb.id,
      name: emb.name,
      nameEn: emb.nameEn,
      iconUrl: emb.iconUrl,
      group: 'emblem',
      subLabelVi: 'Ấn Không Ghép Được',
      statPills: [],
      effectVi: emb.effectVi,
    });
  }

  // 4. Ornn Artifacts
  for (const item of Object.values(TFT_ARTIFACT_ITEMS)) {
    seenNames.add(item.name.toLowerCase());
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

  // 5. Radiant & Support Items (strictly excluding purged fabricated Set 18 items)
  for (const item of Object.values(TFT_SPECIAL_ITEMS)) {
    if (PURGED_SPECIAL_ITEM_IDS.has(item.id.toLowerCase())) continue;
    if (item.id.startsWith('TFT18_')) continue;

    const isRadiant = item.name.includes('Ánh Sáng');
    const subLabelVi = isRadiant ? 'Trang Bị Ánh Sáng' : 'Trang Bị Hỗ Trợ';

    seenNames.add(item.name.toLowerCase());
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

  // 6. Enrich additional real Artifacts / Radiant / Support items from Supabase `static_entities`
  for (const dbItem of staticItems) {
    const idLower = (dbItem.id || '').toLowerCase();
    const nameClean = (dbItem.name || '').trim();
    if (
      !nameClean ||
      nameClean.toLowerCase() === 'null' ||
      nameClean.toLowerCase().startsWith('tft_') ||
      PURGED_SPECIAL_ITEM_IDS.has(idLower) ||
      seenNames.has(nameClean.toLowerCase()) ||
      !dbItem.icon_url ||
      dbItem.icon_url.includes('placeholder') ||
      dbItem.icon_url.includes('set18_mechanicicon') ||
      /\.(tex|dds)$/i.test(dbItem.icon_url)
    ) {
      continue;
    }

    const mech = dbItem.mechanics as unknown as Record<string, unknown> | undefined;
    const rawDesc =
      typeof mech?.desc_vi === 'string'
        ? mech.desc_vi
        : typeof dbItem.stats?.descriptionVi === 'string'
        ? dbItem.stats.descriptionVi
        : '';
    if (/[@{}<>]|%i:|TFTUnitProperty/i.test(rawDesc)) continue;

    const category = typeof mech?.category === 'string' ? mech.category : '';
    const isArtifact = category === 'artifact' || idLower.includes('artifact') || idLower.includes('ornn');
    const isRadiant = category === 'radiant' || idLower.includes('radiant') || nameClean.includes('Ánh Sáng');
    const isSupport = category === 'support' || idLower.includes('support');

    if (!isArtifact && !isRadiant && !isSupport) continue;

    seenNames.add(nameClean.toLowerCase());
    const nameEn =
      typeof (dbItem as StaticEntity & { name_en?: string }).name_en === 'string'
        ? (dbItem as StaticEntity & { name_en?: string }).name_en
        : typeof mech?.name_en === 'string'
        ? mech.name_en
        : undefined;

    list.push({
      id: dbItem.id,
      name: nameClean,
      nameEn,
      iconUrl: dbItem.icon_url,
      group: isArtifact ? 'artifact' : 'special',
      subLabelVi: isArtifact
        ? 'Tạo Tác Ornn'
        : isRadiant
        ? 'Trang Bị Ánh Sáng'
        : 'Trang Bị Hỗ Trợ',
      statPills: dbItem.stats?.statBonuses || [],
      effectVi: rawDesc || `Trang bị ${nameClean} đồng bộ từ CommunityDragon.`,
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
      className="w-6 h-6 rounded overflow-hidden bg-[var(--bg-slot)] shrink-0 hover:scale-110 transition-transform champion-cost-border"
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
          className="w-full h-full flex items-center justify-center text-[8px] font-bold bg-[var(--bg-slot)]"
          style={{ color: borderColor }}
        >
          {champ.name.slice(0, 2)}
        </span>
      )}
    </button>
  );
}

export const ItemCodexTab: React.FC<ItemCodexTabProps> = ({
  staticItems,
  champions,
  metaComps,
  onInspectChampion,
}) => {
  const [groupFilter, setGroupFilter] = useState<CodexItemGroup>('all');
  const [selectedComponentId, setSelectedComponentId] = useState<string>('');
  const [search, setSearch] = useState('');

  const allCodexItems = useMemo(
    () => buildUnifiedCodexItems(staticItems),
    [staticItems]
  );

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
        const nameEnMatch = (item.nameEn || '').toLowerCase().includes(q);
        const effectMatch = item.effectVi.toLowerCase().includes(q);
        const statMatch = item.statPills.some((s) => s.toLowerCase().includes(q));
        const recipeMatch = item.recipe?.some((r) => r.toLowerCase().includes(q));
        const holderMatch = (itemHoldersMap.get(item.id) || []).some((c) =>
          c.name.toLowerCase().includes(q)
        );
        return (
          nameMatch ||
          nameEnMatch ||
          effectMatch ||
          statMatch ||
          Boolean(recipeMatch) ||
          holderMatch
        );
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
      icon: <Sword className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />,
    },
    {
      id: 'emblem',
      labelVi: 'Ấn Tộc/Hệ',
      count: counts.emblem,
      icon: <Shield className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400" />,
    },
    {
      id: 'artifact',
      labelVi: 'Đồ Tạo Tác',
      count: counts.artifact,
      icon: <Wrench className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />,
    },
    {
      id: 'special',
      labelVi: 'Ánh Sáng & Hỗ Trợ',
      count: counts.special,
      icon: <Sparkles className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* ── Filter & Component Recipe Bar ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 space-y-3">
        {/* Search + Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên đồ, mảnh ghép (Xẻng Vàng, Chảo Vàng...), chỉ số (+SMCK, Vết Thương Sâu) hoặc tướng..."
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

          <span className="font-mono font-bold text-xs text-[var(--text-primary)] tabular-nums px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] self-start sm:self-auto">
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
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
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
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
            <span className="font-bold uppercase tracking-wider">
              Lọc Nhanh Công Thức Theo Mảnh Cơ Bản (Nhấp Xẻng / Chảo / Mảnh Đồ)
            </span>
            {selectedComponentId && (
              <button
                type="button"
                onClick={() => setSelectedComponentId('')}
                className="text-rose-700 dark:text-rose-400 hover:underline font-semibold"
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
                  className={`flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors ${
                    active
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]'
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
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            Không có trang bị nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setGroupFilter('all');
              setSelectedComponentId('');
              setSearch('');
            }}
            className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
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
                className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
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
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                            {item.name}
                          </h3>
                          {item.nameEn && item.nameEn !== item.name && (
                            <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                              ({item.nameEn})
                            </span>
                          )}
                        </div>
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
                      <div className="flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0">
                        <ItemIcon
                          item={getComponentIconUrl(item.recipe[0])}
                          name={item.recipe[0]}
                          size={18}
                          showTooltip
                        />
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">+</span>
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
                    <div className="text-[10px] font-medium bg-[var(--tier-a-bg)] border border-[var(--border-subtle)] rounded px-2 py-0.5 inline-block" style={{ color: 'var(--tier-a)' }}>
                      Công thức: {item.recipe[0]} + {item.recipe[1]}
                    </div>
                  )}

                  {/* Stat Bonus Pills */}
                  {item.statPills.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {item.statPills.map((pill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono font-bold text-[var(--accent-primary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded tabular-nums"
                        >
                          {pill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Full Vietnamese Passive Effect */}
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.effectVi}
                  </p>
                </div>

                {/* Optional Meta Holders Row */}
                {holders.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[var(--text-muted)]">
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
