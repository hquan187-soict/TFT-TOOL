'use client';

import React, { useMemo, useState } from 'react';
import { Layers, Sparkles, X } from 'lucide-react';
import { COMPONENT_NAME_TO_ID, ItemMeta, TFT_BASE_COMPONENTS, resolveItem } from '@/lib/items';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { usePreferences } from '@/context/PreferencesContext';
import {
  ItemTelemetryEntry,
  TIER_ORDER,
  formatSignedDelta,
  getDeltaTextStyle,
  getReworkedItemDef,
  getTierBadgeStyle,
  lookupItemTelemetry,
} from './item-flex-utils';

interface CraftableItemsProps {
  items: ItemMeta[];
  benchLength: number;
  itemTelemetryMap?: Record<string, ItemTelemetryEntry>;
}

const COMP_META_BY_ID = new Map(TFT_BASE_COMPONENTS.map((c) => [c.id, c]));

function shortenComponentLabel(name: string): string {
  return name
    .replace('Nước Mắt Nữ Thần', 'Nước Mắt')
    .replace('Gậy Quá Khổ', 'Gậy Phép')
    .replace('Áo Choàng Bạc', 'Áo Choàng');
}

export function CraftableItems({
  items,
  benchLength,
  itemTelemetryMap,
}: CraftableItemsProps) {
  const { language } = usePreferences();
  const isEn = language === 'en';

  const [filter, setFilter] = useState<'all' | 'standard' | 'emblem'>('all');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const rankedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const telA = lookupItemTelemetry(itemTelemetryMap, a.id) ?? lookupItemTelemetry(itemTelemetryMap, a.name);
      const telB = lookupItemTelemetry(itemTelemetryMap, b.id) ?? lookupItemTelemetry(itemTelemetryMap, b.name);

      const tierA = telA ? TIER_ORDER[telA.tier] : 9;
      const tierB = telB ? TIER_ORDER[telB.tier] : 9;
      if (tierA !== tierB) return tierA - tierB;

      const deltaA = telA ? telA.delta : 99;
      const deltaB = telB ? telB.delta : 99;
      if (deltaA !== deltaB) return deltaA - deltaB;

      const isEmbA = a.category === 'emblem' ? 1 : 0;
      const isEmbB = b.category === 'emblem' ? 1 : 0;
      if (isEmbA !== isEmbB) return isEmbA - isEmbB;

      return a.name.localeCompare(b.name, 'vi');
    });
  }, [items, itemTelemetryMap]);

  const standardItems = useMemo(
    () => rankedItems.filter((i) => i.category !== 'emblem'),
    [rankedItems]
  );
  const emblemItems = useMemo(
    () => rankedItems.filter((i) => i.category === 'emblem'),
    [rankedItems]
  );

  const displayedItems = useMemo(() => {
    if (filter === 'standard') return standardItems;
    if (filter === 'emblem') return emblemItems;
    return rankedItems;
  }, [filter, standardItems, emblemItems, rankedItems]);

  const selectedItem = useMemo(
    () => displayedItems.find((i) => i.id === selectedItemId) ?? null,
    [displayedItems, selectedItemId]
  );

  const craftableReworked = useMemo(
    () =>
      displayedItems
        .map((item) => ({ item, reworked: getReworkedItemDef(item.id) ?? getReworkedItemDef(item.name) }))
        .filter((entry): entry is { item: ItemMeta; reworked: NonNullable<ReturnType<typeof getReworkedItemDef>> } =>
          Boolean(entry.reworked)
        ),
    [displayedItems]
  );

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3 flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-[var(--accent-primary)]" />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-widest">
            {isEn ? 'Craftable Items' : 'Đồ Có Thể Ghép'}
          </span>
          {rankedItems.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-[var(--accent-primary)] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--accent-primary)]/25">
              {isEn ? `${rankedItems.length} items` : `${rankedItems.length} món`}
            </span>
          )}
        </div>

        {/* Category Filter Pills */}
        {rankedItems.length > 0 && (
          <div className="flex items-center gap-1 text-[10px] tabular-nums">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold border-[var(--accent-primary)]/35'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isEn ? `All (${rankedItems.length})` : `Tất cả (${rankedItems.length})`}
            </button>
            {standardItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('standard')}
                className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                  filter === 'standard'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold border-[var(--accent-primary)]/35'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isEn ? `Items (${standardItems.length})` : `Trang bị (${standardItems.length})`}
              </button>
            )}
            {emblemItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('emblem')}
                className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                  filter === 'emblem'
                    ? 'bg-[var(--tier-a-bg)] font-bold border-[var(--border-strong)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={filter === 'emblem' ? { color: 'var(--tier-a)' } : undefined}
              >
                {isEn ? `Emblems (${emblemItems.length})` : `Ấn Tộc/Hệ (${emblemItems.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Empty states */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 text-center">
          <Layers size={22} className="text-[var(--text-muted)] opacity-50 mb-2" />
          <p className="text-[11px] text-[var(--text-muted)]">
            {isEn
              ? 'Select components on the bench to see craftable items ranked by Tier & Delta'
              : 'Chọn các mảnh đồ trên băng ghế để xếp hạng đồ ghép theo Tier & Delta'}
          </p>
        </div>
      ) : rankedItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 text-center">
          <p className="text-[11px] text-[var(--text-secondary)] font-medium">
            {isEn
              ? 'Need at least 2 components to craft a completed item'
              : 'Chưa đủ cặp mảnh đồ để ghép thành trang bị hoàn chỉnh'}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
            {isEn ? 'Add another component to the bench' : 'Chọn thêm mảnh đồ vào băng ghế'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-0.5">
            {displayedItems.map((item) => {
              const isEmblem = item.category === 'emblem';
              const reworkedDef = getReworkedItemDef(item.id) ?? getReworkedItemDef(item.name);
              const telemetry =
                lookupItemTelemetry(itemTelemetryMap, item.id) ??
                lookupItemTelemetry(itemTelemetryMap, item.name);
              const resolvedIconCheck = resolveItem(item.id);
              const iconInput = isEmblem
                ? item.id
                : resolvedIconCheck.icon_url
                ? item.id
                : item.icon_url || item.id;
              const isSelected = selectedItemId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setSelectedItemId((prev) => (prev === item.id ? null : item.id))
                  }
                  className={`group text-left flex items-start gap-2.5 p-2 rounded-md border transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]'
                      : reworkedDef
                      ? 'bg-[var(--bg-slot)] border-[var(--accent-primary)]/35 hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]'
                      : isEmblem
                      ? 'bg-[var(--tier-a-bg)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <EntityTrigger
                    type="item"
                    id={item.id}
                    focusable={false}
                    ariaLabel={item.name}
                    className="shrink-0"
                  >
                    <div
                      className={
                        isEmblem
                          ? 'transition-transform duration-150 group-hover:scale-105'
                          : 'rounded-[4px] overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-strong)] transition-transform duration-150 group-hover:scale-105'
                      }
                    >
                      <ItemIcon
                        item={iconInput}
                        name={item.name}
                        size={36}
                        showTooltip={false}
                      />
                    </div>
                  </EntityTrigger>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-bold text-[var(--text-primary)] truncate">
                        {item.name}
                      </span>

                      {telemetry && (
                        <div className="flex items-center gap-1 shrink-0 tabular-nums">
                          <span
                            className="text-[9px] font-black px-1.5 py-0.5 rounded border leading-none"
                            style={getTierBadgeStyle(telemetry.tier)}
                          >
                            {telemetry.tier}
                          </span>
                          <span
                            className="text-[10px] font-mono font-bold leading-none"
                            style={getDeltaTextStyle(telemetry.delta)}
                          >
                            {formatSignedDelta(telemetry.delta)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 flex-wrap">
                      {isEmblem && (
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded border leading-none"
                          style={getTierBadgeStyle('A')}
                        >
                          {isEn ? 'Emblem' : 'Ấn'}
                        </span>
                      )}
                      {reworkedDef && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 leading-none">
                          {isEn ? 'Set 19 Rework' : 'Làm lại Mùa 19'}
                        </span>
                      )}
                      {item.recipe && (
                        <span className="text-[10px] text-[var(--text-muted)] truncate">
                          {shortenComponentLabel(item.recipe[0])} + {shortenComponentLabel(item.recipe[1])}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Item / Rework Note Detail Popover Panel */}
          {selectedItem ? (
            <ItemDetailPanel
              item={selectedItem}
              telemetry={
                lookupItemTelemetry(itemTelemetryMap, selectedItem.id) ??
                lookupItemTelemetry(itemTelemetryMap, selectedItem.name)
              }
              isEn={isEn}
              onClose={() => setSelectedItemId(null)}
            />
          ) : (
            craftableReworked.length > 0 && (
              <div className="rounded-md border border-[var(--accent-primary)]/30 bg-[var(--accent-subtle)] p-2.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  <Sparkles size={11} />
                  <span>
                    {isEn
                      ? 'Set 19 Reworked Core Items Available'
                      : 'Trang Bị Làm Lại Mùa 19 Có Thể Ghép'}
                  </span>
                </div>
                <div className="space-y-1">
                  {craftableReworked.map(({ item, reworked }) => (
                    <div
                      key={item.id}
                      className="text-[11px] text-[var(--text-secondary)] leading-snug"
                    >
                      <span className="font-bold text-[var(--text-primary)]">
                        {isEn ? reworked.nameEn : reworked.nameVi}:
                      </span>{' '}
                      <span>{isEn ? reworked.descriptionEn : reworked.descriptionVi}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}

function ItemDetailPanel({
  item,
  telemetry,
  isEn,
  onClose,
}: {
  item: ItemMeta;
  telemetry: ItemTelemetryEntry | null;
  isEn: boolean;
  onClose: () => void;
}) {
  const reworkedDef = getReworkedItemDef(item.id) ?? getReworkedItemDef(item.name);
  const isEmblem = item.category === 'emblem';
  const resolvedIconCheck = resolveItem(item.id);
  const iconInput = isEmblem
    ? item.id
    : resolvedIconCheck.icon_url
    ? item.id
    : item.icon_url || item.id;

  return (
    <div className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <EntityTrigger type="item" id={item.id} ariaLabel={item.name}>
            <div
              className={
                isEmblem
                  ? 'shrink-0'
                  : 'rounded-[4px] overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]'
              }
            >
              <ItemIcon item={iconInput} name={item.name} size={32} showTooltip={false} />
            </div>
          </EntityTrigger>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                {item.name}
              </span>
              {reworkedDef && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25">
                  {isEn ? 'Set 19 Rework' : 'Làm lại Mùa 19'}
                </span>
              )}
              {telemetry && (
                <span
                  className="text-[9px] font-black px-1.5 py-0.5 rounded border tabular-nums"
                  style={getTierBadgeStyle(telemetry.tier)}
                >
                  {telemetry.tier} · #{telemetry.avgPlacement.toFixed(2)} ({formatSignedDelta(telemetry.delta)})
                </span>
              )}
            </div>

            {item.recipe && (
              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-[var(--text-secondary)]">
                {item.recipe.map((compName, idx) => {
                  const compId = COMPONENT_NAME_TO_ID[compName];
                  const compMeta = compId ? COMP_META_BY_ID.get(compId) : undefined;
                  const entityId = compId ? `TFT_Item_${compId}` : compName;
                  return (
                    <React.Fragment key={`${compName}-${idx}`}>
                      {idx > 0 && <span className="text-[var(--text-muted)]">+</span>}
                      <EntityTrigger type="item" id={entityId} ariaLabel={compName}>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                          <ItemIcon
                            item={entityId}
                            name={compMeta?.name || compName}
                            size={14}
                            showTooltip={false}
                          />
                          <span>{compName}</span>
                        </span>
                      </EntityTrigger>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close details' : 'Đóng chi tiết'}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>

      {reworkedDef ? (
        <div className="rounded border border-[var(--accent-primary)]/30 bg-[var(--accent-subtle)] p-2 space-y-1.5">
          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
            {isEn ? reworkedDef.descriptionEn : reworkedDef.descriptionVi}
          </p>
          <div className="flex flex-wrap gap-1">
            {reworkedDef.statBonusesVi.map((bonus) => (
              <span
                key={bonus}
                className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 tabular-nums"
              >
                {bonus}
              </span>
            ))}
          </div>
        </div>
      ) : (
        item.description && (
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {item.description}
          </p>
        )
      )}
    </div>
  );
}
