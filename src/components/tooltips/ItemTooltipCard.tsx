'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { EntityTelemetryRelation, ItemCategory, StaticEntity, SupportedLanguage } from '@/types/tft';
import { useEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import {
  normalizeEntitySlug,
  ResolvedItem,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import {
  computeSet19ItemTopHolders,
  getSet19EmblemVisual,
  normalizeItemKey,
} from '@/lib/adapters/item-resolver';
import {
  SET19_REWORKED_ITEMS,
  type Set19ReworkedItemDef,
} from '@/lib/adapters/set19-ground-truth';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import {
  COMPONENT_NAME_TO_ID,
  resolveItem as resolveLegacyItem,
} from '@/lib/items';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { getCostBorderColor } from '@/lib/utils';
import {
  Activity,
  Crosshair,
  Droplets,
  Flame,
  Heart,
  RefreshCw,
  Shield,
  Sword,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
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
      'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35',
  },
  radiant: {
    vi: 'Ánh Sáng',
    en: 'Radiant',
    className:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
  },
  support: {
    vi: 'Hỗ Trợ',
    en: 'Support',
    className:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  },
  special: {
    vi: 'Đặc Biệt',
    en: 'Special',
    className:
      'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]',
  },
  component: {
    vi: 'Thành Phần',
    en: 'Component',
    className:
      'bg-[var(--bg-slot)] text-[var(--text-muted)] border-[var(--border-subtle)]',
  },
};

const STAT_LABEL_TRANSLATIONS: Array<[RegExp, string]> = [
  [/Hồi\s+Năng\s+Lượng/gi, 'Mana Regen'],
  [/Máu\s+tối\s+đa/gi, 'Max HP'],
  [/Quy\s+mô\s+đội\s+hình/gi, 'Team Size'],
  [/Giảm\s+sát\s+thương/gi, 'Dmg Reduction'],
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

function getStatBadgeMeta(statText: string): {
  icon: LucideIcon;
  iconClass: string;
  pillClass: string;
} {
  const s = statText.toLowerCase();
  if (/hút máu|omnivamp/.test(s)) {
    return {
      icon: Activity,
      iconClass: 'text-rose-600 dark:text-rose-400',
      pillClass: 'bg-rose-500/10 border-rose-500/25',
    };
  }
  if (/khuếch đại|dmg amp|damage amp/.test(s)) {
    return {
      icon: Flame,
      iconClass: 'text-violet-600 dark:text-violet-300',
      pillClass: 'bg-violet-500/10 border-violet-500/25',
    };
  }
  if (/chí mạng|crit/.test(s)) {
    return {
      icon: Crosshair,
      iconClass: 'text-red-600 dark:text-red-400',
      pillClass: 'bg-red-500/10 border-red-500/25',
    };
  }
  if (/tốc đánh|tốc độ đánh|\bas\b|attack speed/.test(s)) {
    return {
      icon: Zap,
      iconClass: 'text-amber-600 dark:text-amber-300',
      pillClass: 'bg-amber-500/10 border-amber-500/25',
    };
  }
  if (/smck|\bad\b|attack damage/.test(s)) {
    return {
      icon: Sword,
      iconClass: 'text-orange-600 dark:text-orange-400',
      pillClass: 'bg-orange-500/10 border-orange-500/25',
    };
  }
  if (/smpt|\bap\b|ability power/.test(s)) {
    return {
      icon: Zap,
      iconClass: 'text-sky-600 dark:text-sky-400',
      pillClass: 'bg-sky-500/10 border-sky-500/25',
    };
  }
  if (/năng lượng|mana/.test(s)) {
    return {
      icon: Droplets,
      iconClass: 'text-cyan-600 dark:text-cyan-300',
      pillClass: 'bg-cyan-500/10 border-cyan-500/25',
    };
  }
  if (/kháng phép|\bmr\b|magic resist/.test(s)) {
    return {
      icon: Shield,
      iconClass: 'text-indigo-600 dark:text-indigo-300',
      pillClass: 'bg-indigo-500/10 border-indigo-500/25',
    };
  }
  if (/giáp|armor/.test(s)) {
    return {
      icon: Shield,
      iconClass: 'text-amber-700 dark:text-amber-400',
      pillClass: 'bg-amber-500/10 border-amber-500/25',
    };
  }
  if (/máu|\bhp\b|health/.test(s)) {
    return {
      icon: Heart,
      iconClass: 'text-emerald-600 dark:text-emerald-400',
      pillClass: 'bg-emerald-500/10 border-emerald-500/25',
    };
  }
  if (/quy mô|team size/.test(s)) {
    return {
      icon: Users,
      iconClass: 'text-teal-700 dark:text-teal-300',
      pillClass: 'bg-teal-500/10 border-teal-500/25',
    };
  }
  return {
    icon: Shield,
    iconClass: 'text-[var(--text-secondary)]',
    pillClass: 'bg-[var(--bg-slot)] border-[var(--border-subtle)]',
  };
}

function extractLeadingStatBonuses(rawDesc: string): string[] {
  const trimmed = rawDesc.trim();
  if (!trimmed.startsWith('+')) return [];
  const dotIdx = trimmed.indexOf('.');
  const firstSentence = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  return firstSentence
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('+'));
}

function stripLeadingStatSentence(text: string, hasHeaderStats: boolean): string {
  const trimmed = text.trim();
  if (!hasHeaderStats || !trimmed.startsWith('+')) return trimmed;
  const dotIdx = trimmed.indexOf('.');
  if (dotIdx <= 0) {
    const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0 && parts.every((p) => p.startsWith('+'))) return '';
    return trimmed;
  }
  const firstSentence = trimmed.slice(0, dotIdx).trim();
  const parts = firstSentence.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length > 0 && parts.every((p) => p.startsWith('+'))) {
    return trimmed.slice(dotIdx + 1).trim();
  }
  return trimmed;
}

function splitReworkPrefix(
  text: string,
  reworkedDef: Set19ReworkedItemDef | undefined,
  lang: SupportedLanguage
): { reworkLabel: string | null; bodyText: string } {
  const match = text.match(
    /^(Làm lại Mùa 19(?:\s*\([^)]+\))?|Set 19[^:]*Rework)\s*:\s*/i
  );
  if (match) {
    return {
      reworkLabel: match[1].trim(),
      bodyText: text.slice(match[0].length).trim(),
    };
  }
  if (reworkedDef) {
    return {
      reworkLabel: lang === 'en' ? 'Set 19 Rework' : 'Làm lại Mùa 19',
      bodyText: text,
    };
  }
  return { reworkLabel: null, bodyText: text };
}

function renderHighlightedPercentages(text: string): React.ReactNode {
  const parts = text.split(/(\d+(?:[.,]\d+)?%)/g);
  return parts.map((part, idx) =>
    /^\d+(?:[.,]\d+)?%$/.test(part) ? (
      <span
        key={`${part}-${idx}`}
        className="font-bold text-amber-700 dark:text-amber-300 tabular-nums"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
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
  const { resolverIndex, metaComps, getTelemetry, resolveItemByIconUrl } = useEntityTooltip();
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
    const special = resolverIndex.activeSetId === 'TFT19'
      ? SET19_SPECIALS.find((item) => item.id === entityId && item.group === 'equipable')
      : undefined;
    const isEn = language === 'en';

    return (
      <div className="w-[315px] rounded-sm p-3.5 text-xs text-[var(--text-secondary)]">
        <div className="font-semibold text-[var(--text-primary)] truncate">
          {special ? (isEn ? special.nameEn : special.nameVi) : entityId}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed">
          {special
            ? (isEn ? special.descriptionEn : special.descriptionVi)
            : (isEn ? 'Item details unavailable.' : 'Chưa có thông tin chi tiết trang bị.')}
        </p>
        {special && (
          <p className="mt-1 text-[10px] text-[var(--text-muted)]">
            {isEn ? special.ownerEn : special.ownerVi}
          </p>
        )}
      </div>
    );
  }

  const categoryMeta = CATEGORY_LABELS[resolved.category] ?? CATEGORY_LABELS.craftable;
  const telemetry = getTelemetry('item', resolved.id);
  const legacyFallback = resolveLegacyItem(resolved.id);

  const normResolvedKey = normalizeItemKey(resolved.id);
  const reworkedDef =
    SET19_REWORKED_ITEMS[resolved.id] ??
    Object.values(SET19_REWORKED_ITEMS).find(
      (def) =>
        def.id.toLowerCase() === resolved.id.toLowerCase() ||
        normalizeItemKey(def.id) === normResolvedKey
    );

  // Recipe components when craftable, emblem, or 2-piece Tactician item
  const shouldShowRecipe =
    resolved.category === 'craftable' ||
    resolved.category === 'emblem' ||
    (resolved.composition.length === 2 &&
      resolved.category !== 'radiant' &&
      resolved.category !== 'artifact' &&
      resolved.category !== 'special');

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

  const entityStatBonuses = (language === 'en' ? resolved.entity.mechanics.stat_bonuses_en : undefined)
    ?? resolved.entity.stats?.statBonuses ?? [];
  const rawStatBonuses =
    entityStatBonuses.length > 0
      ? entityStatBonuses
      : legacyFallback.statBonuses && legacyFallback.statBonuses.length > 0
      ? legacyFallback.statBonuses
      : extractLeadingStatBonuses(
          resolved.descVi || legacyFallback.description || ''
        );
  const statBonuses = rawStatBonuses
    .map((bonus) => localizeStatBonus(bonus, language))
    .filter(Boolean);

  const rawDescription =
    resolved.description ||
    (language === 'en' ? resolved.descVi : '') ||
    (language === 'vi' ? legacyFallback.description || '' : '');

  const cleanDescription = sanitizeTooltipText(rawDescription);
  const bodySource = stripLeadingStatSentence(
    cleanDescription,
    statBonuses.length > 0
  );
  const { reworkLabel, bodyText } = splitReworkPrefix(
    bodySource,
    reworkedDef,
    language
  );
  const emblemVisual = resolved.iconUrl.startsWith('/emblem/') ? null :
    getSet19EmblemVisual(resolved.id, resolved.name);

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

  const HOLDER_LIMIT = 5;
  const telemetryHolders = telemetry?.top_relations?.slice(0, HOLDER_LIMIT) ?? [];
  const entityHolders =
    telemetryHolders.length > 0
      ? telemetryHolders
      : extractEntityRelations(resolved.entity).slice(0, HOLDER_LIMIT);

  const set19Holders =
    resolved.category !== 'component'
      ? computeSet19ItemTopHolders(resolved.id, {
          category: resolved.category,
          nameVi: resolved.nameVi,
          nameEn: resolved.nameEn,
          descVi: resolved.descVi,
          metaComps,
          limit: HOLDER_LIMIT,
        })
      : [];

  const holderRelations: EntityTelemetryRelation[] = [];
  const seenHolderSlugs = new Set<string>();
  for (const rel of [...entityHolders, ...set19Holders]) {
    if (holderRelations.length >= HOLDER_LIMIT) break;
    const resolvedUnit = resolveUnit(rel.id, {
      index: resolverIndex,
      lang: language,
    });
    const slug =
      normalizeEntitySlug(resolvedUnit?.id || rel.id, 'unit') ||
      rel.id.trim().toLowerCase();
    if (!slug || seenHolderSlugs.has(slug)) continue;
    seenHolderSlugs.add(slug);
    holderRelations.push(rel);
  }

  return (
    <div className="w-[315px] rounded-sm p-3.5 space-y-2.5 text-[var(--text-primary)]">
      {/* Header: 48px Icon + Name + Category Badge + Inline Colored Stat Icons */}
      <div className="flex items-start gap-3">
        {emblemVisual ? (
          <EmblemCompositeIcon
            emblemIdOrName={emblemVisual.id}
            fallbackName={resolved.name}
            iconUrl={resolved.iconUrl}
            size={48}
            roundedClassName="rounded-sm"
          />
        ) : (
          <div className="w-12 h-12 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-strong)] overflow-hidden flex items-center justify-center shrink-0">
            <ItemThumb
              src={resolved.iconUrl}
              alt={resolved.name}
              size={46}
              className="rounded-sm"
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

          {statBonuses.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {statBonuses.map((stat, idx) => {
                const badgeMeta = getStatBadgeMeta(stat);
                const StatIcon = badgeMeta.icon;
                return (
                  <span
                    key={`${stat}-${idx}`}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold tabular-nums text-[var(--text-primary)] ${badgeMeta.pillClass}`}
                  >
                    <StatIcon
                      className={`w-2.5 h-2.5 shrink-0 ${badgeMeta.iconClass}`}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>{stat}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Hairline Accent Divider */}
      <div className="border-b border-[var(--border-subtle)]" />

      {/* Rework Callout + Passive / Effect Body */}
      {(reworkLabel || bodyText) && (
        <div className="space-y-1.5">
          {reworkLabel && (
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-sky-500/10 border border-sky-500/30 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
              <RefreshCw className="w-3 h-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{reworkLabel}</span>
            </div>
          )}
          {bodyText && (
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {renderHighlightedPercentages(bodyText)}
            </p>
          )}
        </div>
      )}

      {/* Craft Recipe Strip (directly above Holders box) */}
      {recipeComponents.length === 2 && (
        <div className="flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <div className="w-7 h-7 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center shrink-0">
              <ItemThumb
                src={recipeComponents[0].iconUrl}
                alt={recipeComponents[0].name}
                size={26}
                className="rounded-sm"
              />
            </div>
            <span className="truncate font-medium">
              {recipeComponents[0].name}
            </span>
          </div>
          <span className="text-[var(--text-muted)] font-bold shrink-0">+</span>
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <div className="w-7 h-7 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center shrink-0">
              <ItemThumb
                src={recipeComponents[1].iconUrl}
                alt={recipeComponents[1].name}
                size={26}
                className="rounded-sm"
              />
            </div>
            <span className="truncate font-medium">
              {recipeComponents[1].name}
            </span>
          </div>
        </div>
      )}

      {/* Highlighted Recommended Holders / Tướng Phù Hợp Box */}
      {(telemetry || holderRelations.length > 0) && (
        <div className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg-slot)] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              {language === 'en' ? 'Recommended Holders' : 'Tướng Phù Hợp'}
            </span>
            {telemetry && (
              <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  {language === 'en' ? 'Avg' : 'Hạng TB'}
                </span>
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums ${getAvgPlaceColorClass(
                    telemetry.avg_placement
                  )}`}
                >
                  {telemetry.avg_placement.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {holderRelations.length > 0 && (
            <div className="flex items-center gap-2">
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
                    className={`relative w-10 h-10 rounded-sm border-2 overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border ${
                      isCost7 ? 'cost-7-prismatic champion-cost-7' : ''
                    }`}
                    style={
                      isCost7
                        ? undefined
                        : {
                            borderColor,
                          }
                    }
                  >
                    <ItemThumb
                      src={holderIcon}
                      alt={holderName}
                      size={36}
                      className="w-full h-full"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ItemTooltipCard;
