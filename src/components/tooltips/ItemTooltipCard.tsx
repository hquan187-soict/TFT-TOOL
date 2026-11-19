'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { EntityTelemetryRelation, ItemCategory, StaticEntity, SupportedLanguage } from '@/types/tft';
import { useEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import {
  ResolvedItem,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import {
  computeSet19ItemTopHolders,
  getSet19EmblemVisual,
} from '@/lib/adapters/item-resolver';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import {
  COMPONENT_NAME_TO_ID,
  resolveItem as resolveLegacyItem,
} from '@/lib/items';
import { getCostBorderColor } from '@/lib/utils';
import {
  getAvgPlaceColorClass,
  sanitizeTooltipText,
} from './EntityTooltipPortal';

export interface ItemTooltipCardProps {
  entityId: string;
}

const CATEGORY_LABELS: Record<
  ItemCategory,
  { vi: string; en: string; className: string }
> = {
  craftable: {
    vi: 'Ghép',
    en: 'Craftable',
    className:
      'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
  },
  emblem: {
    vi: 'Ấn',
    en: 'Emblem',
    className:
      'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
  },
  artifact: {
    vi: 'Tạo Tác',
    en: 'Artifact',
    className:
      'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/35',
  },
  radiant: {
    vi: 'Ánh Sáng',
    en: 'Radiant',
    className:
      'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border-[var(--tier-b)]/40',
  },
  support: {
    vi: 'Hỗ Trợ',
    en: 'Support',
    className:
      'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/35',
  },
  component: {
    vi: 'Thành Phần',
    en: 'Component',
    className:
      'bg-[var(--bg-slot)] text-[var(--text-muted)] border-[var(--border-subtle)]',
  },
};

const STAT_LABEL_TRANSLATIONS: Array<[RegExp, string]> = [
  [/Hút\s+Máu\s+Toàn\s+Phần/gi, 'Omnivamp'],
  [/Khuếch\s+Đại\s+Sát\s+Thương/gi, 'Dmg Amp'],
  [/Tỉ\s+Lệ\s+Chí\s+Mạng/gi, 'Crit'],
  [/Chí\s+Mạng/gi, 'Crit'],
  [/Kháng\s+Phép/gi, 'MR'],
  [/Tốc\s+Độ\s+Đánh/gi, 'AS'],
  [/Tốc\s+Đánh/gi, 'AS'],
  [/Năng\s+Lượng/gi, 'Mana'],
  [/Chống\s+Chịu/gi, 'Durability'],
  [/SMCK/g, 'AD'],
  [/SMPT/g, 'AP'],
  [/Giáp/gi, 'Armor'],
  [/Máu/gi, 'HP'],
];

function localizeStatBonus(rawBonus: string, lang: SupportedLanguage): string {
  const clean = sanitizeTooltipText(rawBonus);
  if (!clean || lang === 'vi') return clean;

  let localized = clean;
  for (const [pattern, replacement] of STAT_LABEL_TRANSLATIONS) {
    localized = localized.replace(pattern, replacement);
  }
  return localized;
}

function isUsableImageUrl(url?: string): url is string {
  return Boolean(
    url &&
      !url.includes('placeholder') &&
      !/\.(tex|dds)$/i.test(url)
  );
}

function ItemThumb({
  src,
  alt,
  size,
  className = '',
}: {
  src?: string;
  alt: string;
  size: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!isUsableImageUrl(src) || failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded bg-[var(--bg-slot)] text-[9px] font-bold text-[var(--text-muted)] shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        {alt.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      onError={() => setFailed(true)}
      className={`object-cover shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export const ItemTooltipCard: React.FC<ItemTooltipCardProps> = ({ entityId }) => {
  const { resolverIndex, getTelemetry, resolveItemByIconUrl } = useEntityTooltip();
  const { language } = usePreferences();

  const resolvedDirect = resolveItem(entityId, {
    index: resolverIndex,
    lang: language,
  });
  const resolvedByUrl = resolvedDirect ?? resolveItemByIconUrl(entityId);
  const resolved: ResolvedItem | null = resolvedByUrl
    ? {
        ...resolvedByUrl,
        name: language === 'en' ? resolvedByUrl.nameEn : resolvedByUrl.nameVi,
        description:
          language === 'en' ? resolvedByUrl.descEn : resolvedByUrl.descVi,
      }
    : null;

  if (!resolved) {
    return (
      <div className="w-[290px] p-3 text-xs text-[var(--text-secondary)]">
        <div className="font-semibold text-[var(--text-primary)] truncate">
          {entityId}
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          {language === 'en'
            ? 'Item details unavailable.'
            : 'Chưa có thông tin chi tiết trang bị.'}
        </p>
      </div>
    );
  }

  const categoryMeta = CATEGORY_LABELS[resolved.category] ?? CATEGORY_LABELS.craftable;
  const telemetry = getTelemetry('item', resolved.id);
  const legacyFallback = resolveLegacyItem(resolved.id);

  // Recipe components when craftable or emblem
  const shouldShowRecipe =
    resolved.category === 'craftable' || resolved.category === 'emblem';

  const rawRecipeIds: string[] =
    resolved.composition.length >= 2
      ? resolved.composition.slice(0, 2)
      : legacyFallback.recipe
      ? legacyFallback.recipe.map((name) => COMPONENT_NAME_TO_ID[name] || name)
      : [];

  const recipeComponents = shouldShowRecipe
    ? rawRecipeIds
        .map((compId) => {
          const comp =
            resolveItem(compId, { index: resolverIndex, lang: language }) ??
            resolveItemByIconUrl(compId);
          if (!comp) return null;
          return {
            id: comp.id,
            name: language === 'en' ? comp.nameEn : comp.nameVi,
            iconUrl: comp.iconUrl,
          };
        })
        .filter((x): x is { id: string; name: string; iconUrl: string } => x !== null)
    : [];

  const rawStatBonuses = resolved.entity.stats?.statBonuses ?? [];
  const statBonuses = rawStatBonuses
    .map((bonus) => localizeStatBonus(bonus, language))
    .filter(Boolean);

  const rawDescription =
    resolved.description ||
    (language === 'en' ? resolved.descVi : '') ||
    (language === 'vi' ? legacyFallback.description || '' : '');

  const cleanDescription = sanitizeTooltipText(rawDescription);
  const emblemVisual = getSet19EmblemVisual(resolved.id, resolved.name);

  const extractEntityRelations = (ent: StaticEntity): EntityTelemetryRelation[] => {
    const mechRec = ent.mechanics as unknown as Record<string, unknown> | undefined;
    const statsRec = ent.stats as unknown as Record<string, unknown> | undefined;
    const candidate = mechRec?.top_relations ?? statsRec?.top_relations;
    if (!Array.isArray(candidate)) return [];
    return candidate.filter(
      (r): r is EntityTelemetryRelation =>
        Boolean(r && typeof r === 'object' && 'id' in r && typeof (r as { id: unknown }).id === 'string')
    );
  };

  const telemetryHolders = telemetry?.top_relations?.slice(0, 3) ?? [];
  const entityHolders =
    telemetryHolders.length > 0 ? telemetryHolders : extractEntityRelations(resolved.entity).slice(0, 3);
  const holderRelations =
    entityHolders.length > 0
      ? entityHolders
      : resolved.category !== 'component'
      ? computeSet19ItemTopHolders(resolved.id, {
          category: resolved.category,
          nameVi: resolved.nameVi,
          nameEn: resolved.nameEn,
          descVi: resolved.descVi,
        })
      : [];

  return (
    <div className="w-[290px] p-3 space-y-2.5 text-[var(--text-primary)]">
      {/* Header: Icon + Name + Category Badge */}
      <div className="flex items-start gap-2.5">
        {emblemVisual ? (
          <EmblemCompositeIcon
            emblemIdOrName={emblemVisual.id}
            fallbackName={resolved.name}
            iconUrl={resolved.iconUrl}
            size={36}
            roundedClassName="rounded-[8px]"
          />
        ) : (
          <div className="w-9 h-9 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-strong)] overflow-hidden flex items-center justify-center shrink-0">
            <ItemThumb
              src={resolved.iconUrl}
              alt={resolved.name}
              size={34}
              className="rounded-[6px]"
            />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-bold tracking-tight text-[var(--text-primary)] leading-snug">
              {resolved.name}
            </h4>
            <span
              className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold border shrink-0 ${categoryMeta.className}`}
            >
              {language === 'en' ? categoryMeta.en : categoryMeta.vi}
            </span>
          </div>
        </div>
      </div>

      {/* Recipe Row (Component A + Component B = Item) */}
      {recipeComponents.length === 2 && (
        <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <ItemThumb
              src={recipeComponents[0].iconUrl}
              alt={recipeComponents[0].name}
              size={16}
              className="rounded-sm"
            />
            <span className="truncate font-medium">
              {recipeComponents[0].name}
            </span>
          </div>
          <span className="text-[var(--text-muted)] font-bold shrink-0">+</span>
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <ItemThumb
              src={recipeComponents[1].iconUrl}
              alt={recipeComponents[1].name}
              size={16}
              className="rounded-sm"
            />
            <span className="truncate font-medium">
              {recipeComponents[1].name}
            </span>
          </div>
          <span className="text-[var(--text-muted)] font-bold shrink-0">=</span>
          {emblemVisual ? (
            <EmblemCompositeIcon
              emblemIdOrName={emblemVisual.id}
              fallbackName={resolved.name}
              iconUrl={resolved.iconUrl}
              size={16}
              roundedClassName="rounded-sm"
              showCraftPip={false}
            />
          ) : (
            <ItemThumb
              src={resolved.iconUrl}
              alt={resolved.name}
              size={16}
              className="rounded-sm"
            />
          )}
        </div>
      )}

      {/* Stat Bonuses */}
      {statBonuses.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {statBonuses.map((stat, idx) => (
            <span
              key={`${stat}-${idx}`}
              className="px-1.5 py-0.5 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-semibold tabular-nums text-[var(--text-primary)]"
            >
              {stat}
            </span>
          ))}
        </div>
      )}

      {/* Passive / Effect Description */}
      {cleanDescription && (
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {cleanDescription}
        </p>
      )}

      {/* Challenger Telemetry & Top Holders Footer */}
      {(telemetry || holderRelations.length > 0) && (
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          {telemetry ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)]">
                {language === 'en' ? 'Avg Place' : 'Hạng TB'}
              </span>
              <span
                className={`text-xs font-bold tabular-nums ${getAvgPlaceColorClass(
                  telemetry.avg_placement
                )}`}
              >
                {telemetry.avg_placement.toFixed(2)}
              </span>
            </div>
          ) : (
            <span className="text-[10px] font-medium text-[var(--text-muted)]">
              {language === 'en' ? 'Best Holders' : 'Tướng Hợp Nhất'}
            </span>
          )}

          {holderRelations.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)]">
                {language === 'en' ? 'Holders' : 'Tướng Hợp'}
              </span>
              <div className="flex items-center gap-1">
                {holderRelations.map((rel) => {
                  const holder = resolveUnit(rel.id, {
                    index: resolverIndex,
                    lang: language,
                  });
                  const holderName =
                    holder?.name ||
                    (language === 'en' ? rel.name_en || rel.name : rel.name);
                  const holderIcon = holder?.iconUrl || rel.icon_url || '';
                  const isCost7 = holder?.cost === 7;
                  const borderColor = holder
                    ? getCostBorderColor(holder.cost)
                    : 'var(--border-strong)';

                  return (
                    <div
                      key={rel.id}
                      title={holderName}
                      className={`relative w-6 h-6 rounded-[6px] border-2 overflow-hidden bg-[var(--bg-slot)] champion-cost-border ${
                        isCost7 ? 'cost-7-prismatic champion-cost-7' : ''
                      }`}
                      style={isCost7 ? undefined : { borderColor }}
                    >
                      <ItemThumb
                        src={holderIcon}
                        alt={holderName}
                        size={20}
                        className="w-full h-full"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ItemTooltipCard;
