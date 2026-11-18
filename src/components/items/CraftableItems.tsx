'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { ItemMeta, resolveItem } from '@/lib/items';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { Layers } from 'lucide-react';

interface CraftableItemsProps {
  items: ItemMeta[];
  benchLength: number;
}

// Verified CommunityDragon HTTP 200 URLs for Set 18 Emblems & Tactician Items
const VERIFIED_CRAFTABLE_ITEM_ICONS: Record<string, string> = {
  // Tactician Items
  tft_item_forceofnature:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_forceofnature.png',
  tacticians_crown:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_forceofnature.png',
  da_tacticianscrown:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_forceofnature.png',
  tft_item_tacticianscape:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansring.png',
  tacticians_cape:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansring.png',
  da_tacticianscape:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansring.png',
  tft_item_tacticiansshield:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansscepter.png',
  tacticians_shield:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansscepter.png',
  da_tacticiansshield:
    'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_tacticiansscepter.png',

  // Craftable Emblems (Spatula & Pan)
  tft18_item_faerieemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  faerie_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  da_18_emblemfae:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_fae.png',
  tft18_item_pyroemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_inferno.png',
  pyro_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_inferno.png',
  da_18_sembleminferno:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_inferno.png',
  tft18_item_hunteremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  hunter_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  da_18_emblemhunter:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_hunter.png',
  tft18_item_multistrikeremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  multistriker_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  da_18_emblemrapidfire:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_rapidfire.png',
  tft18_item_spiritemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
  spirit_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
  da_18_emblemblossom:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blossom.png',
  tft18_item_lunariemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
  lunari_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
  da_18_emblemlunar:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_lunar.png',
  tft18_item_elderwoodemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  elderwood_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  da_18_emblemelderwood:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_elderwood.png',
  tft18_item_pranksteremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_sprykin.png',
  prankster_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_sprykin.png',
  da_18_emblemsprykin:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_sprykin.png',
  tft18_item_blackthornemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
  blackthorn_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
  da_18_emblemblackthorn:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_blackthorn.png',
  tft18_item_primalemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_primal.png',
  primal_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_primal.png',
  da_18_emblemprimal:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_primal.png',
  tft18_item_mageemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  mage_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  da_18_emblemspellweaver:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_spellweaver.png',
  tft18_item_scholaremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_invoker.png',
  scholar_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_invoker.png',
  da_18_embleminvoker:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_invoker.png',
  tft18_item_vanguardemblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_vanguard.png',
  vanguard_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_vanguard.png',
  da_18_emblemvanguard:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_vanguard.png',
  tft18_item_blasteremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_ravager.png',
  blaster_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_ravager.png',
  da_18_emblemravager:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_ravager.png',
  tft18_item_bruiseremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
  bruiser_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
  da_18_emblembrawler:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_brawler.png',
  tft18_item_executioneremblemitem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
  executioner_emblem:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
  da_18_emblemexecutioner:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set18/tft18_emblem_executioner.png',
};

function getVerifiedCraftableIcon(item: ItemMeta): string {
  const normId = item.id.toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (VERIFIED_CRAFTABLE_ITEM_ICONS[normId]) {
    return VERIFIED_CRAFTABLE_ITEM_ICONS[normId];
  }
  if (
    item.icon_url &&
    !item.icon_url.includes('tft18_item_faerieemblem') &&
    !item.icon_url.includes('tacticianscape.png') &&
    !item.icon_url.includes('tacticiansshield.png')
  ) {
    return item.icon_url;
  }
  const resolved = resolveItem(item.id);
  const resolvedNormId = (resolved.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (VERIFIED_CRAFTABLE_ITEM_ICONS[resolvedNormId]) {
    return VERIFIED_CRAFTABLE_ITEM_ICONS[resolvedNormId];
  }
  return resolved.icon_url || item.icon_url;
}

export function CraftableItems({ items, benchLength }: CraftableItemsProps) {
  const [filter, setFilter] = useState<'all' | 'standard' | 'emblem'>('all');

  const standardItems = useMemo(
    () => items.filter((i) => i.category !== 'emblem'),
    [items]
  );
  const emblemItems = useMemo(
    () => items.filter((i) => i.category === 'emblem'),
    [items]
  );

  const displayedItems = useMemo(() => {
    if (filter === 'standard') return standardItems;
    if (filter === 'emblem') return emblemItems;
    return items;
  }, [filter, standardItems, emblemItems, items]);

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-[var(--accent-primary)]" />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-widest">
            Đồ Có Thể Ghép
          </span>
          {items.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-[var(--accent-primary)] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-subtle)]">
              {items.length} món
            </span>
          )}
        </div>

        {/* Category Filter Pills (when items available) */}
        {items.length > 0 && (
          <div className="flex items-center gap-1 text-[10px] tabular-nums">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-0.5 rounded transition-colors ${
                filter === 'all'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold border border-[var(--accent-primary)]/35'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Tất cả ({items.length})
            </button>
            {standardItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('standard')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  filter === 'standard'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold border border-[var(--accent-primary)]/35'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Trang bị ({standardItems.length})
              </button>
            )}
            {emblemItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('emblem')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  filter === 'emblem'
                    ? 'bg-[var(--tier-a-bg)] font-bold border border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={filter === 'emblem' ? { color: 'var(--tier-a)' } : undefined}
              >
                Ấn Tộc/Hệ ({emblemItems.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <Layers size={22} className="text-[var(--text-muted)] opacity-50 mb-2" />
          <p className="text-[11px] text-[var(--text-muted)]">
            Chọn các mảnh đồ trên băng ghế để tính toán công thức ghép
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <p className="text-[11px] text-[var(--text-secondary)] font-medium">
            Chưa đủ cặp mảnh đồ để ghép thành trang bị hoàn chỉnh
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
            Chọn thêm mảnh đồ vào băng ghế
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5 max-h-[220px] overflow-y-auto p-1">
          {displayedItems.map((item) => {
            const isEmblem = item.category === 'emblem';
            const iconUrl = getVerifiedCraftableIcon(item);

            return (
              <EntityTrigger
                key={item.id}
                type="item"
                id={item.id}
                ariaLabel={item.name}
              >
                <div
                  className={`group relative flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors cursor-pointer select-none ${
                    isEmblem
                      ? 'bg-[var(--tier-a-bg)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {/* Emblem indicator badge */}
                  {isEmblem && (
                    <span
                      className="absolute -top-1.5 -right-1 text-[8px] font-black uppercase tracking-wider px-1 rounded text-neutral-950 shadow-xs z-10"
                      style={{ backgroundColor: 'var(--tier-a)' }}
                    >
                      Ấn
                    </span>
                  )}

                  <div className="relative w-9 h-9 rounded-[4px] overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] shadow-xs transition-transform duration-150 group-hover:scale-105">
                    {iconUrl ? (
                      <Image
                        src={iconUrl}
                        alt={item.name}
                        width={36}
                        height={36}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black text-[var(--text-secondary)]">
                        {item.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <span className="text-[9px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] text-center max-w-[64px] leading-tight truncate transition-colors">
                    {item.name}
                  </span>

                  {item.recipe && (
                    <span className="text-[8px] text-[var(--text-muted)] text-center leading-none">
                      {item.recipe[0].replace('Nước Mắt Nữ Thần', 'Nước Mắt')} +{' '}
                      {item.recipe[1].replace('Nước Mắt Nữ Thần', 'Nước Mắt')}
                    </span>
                  )}
                </div>
              </EntityTrigger>
            );
          })}
        </div>
      )}
    </div>
  );
}
