'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { computeChampionConditionalBuilds } from '@/lib/adapters/champion-builds';
import { getChampionBuildReference } from '@/lib/data/catalog/set19-champion-build-reference';
import {
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { getSet19EmblemVisual, normalizeItemKey } from '@/lib/adapters/item-resolver';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { getCostBorderColor } from '@/lib/utils';
import { Coins, Lock, Shield, Swords, Zap } from 'lucide-react';
import {
  getAvgPlaceColorClass,
  sanitizeTooltipText,
} from './EntityTooltipPortal';

export interface UnitTooltipCardProps {
  recommendedItemIds?: string[];
  entityId: string;
}

function isUsableImageUrl(url?: string): url is string {
  return Boolean(
    url &&
      !url.includes('placeholder') &&
      !/\.(tex|dds)$/i.test(url)
  );
}

function MiniIcon({
  src,
  alt,
  size,
  className = '',
  fallbackLabel,
}: {
  src?: string;
  alt: string;
  size: number;
  className?: string;
  fallbackLabel?: string;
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
        {fallbackLabel ?? alt.slice(0, 2).toUpperCase()}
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

export const UnitTooltipCard: React.FC<UnitTooltipCardProps> = ({ entityId, recommendedItemIds }) => {
  const {
    resolverIndex,
    metaComps,
    staticItems,
    getTelemetry,
    resolveItemByIconUrl,
  } = useEntityTooltip();
  const { language } = usePreferences();

  const unit = resolveUnit(entityId, {
    index: resolverIndex,
    lang: language,
  });

  const telemetry = unit ? getTelemetry('unit', unit.id) : null;

  const bisItems = useMemo(() => {
    if (!unit) return [] as Array<{ id: string; name: string; iconUrl: string }>;

    const result: Array<{ id: string; name: string; iconUrl: string }> = [];
    const seenKeys = new Set<string>();

    const pushItem = (id: string, name: string, iconUrl: string) => {
      const key = normalizeItemKey(id) || id.trim().toLowerCase();
      if (!key || seenKeys.has(key)) return;
      seenKeys.add(key);
      result.push({ id, name, iconUrl });
    };

    for (const id of recommendedItemIds?.slice(0, 3) ?? []) {
      const item = resolveItem(id, { index: resolverIndex, lang: language });
      if (item) pushItem(item.id, item.name, item.iconUrl);
    }

    if (!getChampionBuildReference(unit.entity) && telemetry?.top_relations) {
      for (const rel of telemetry.top_relations) {
        if (result.length >= 3) break;
        const resolvedItem =
          resolveItem(rel.id, { index: resolverIndex, lang: language }) ??
          (rel.icon_url ? resolveItemByIconUrl(rel.icon_url) : null);
        const itemIcon = resolvedItem?.iconUrl || rel.icon_url || '';
        const itemName =
          resolvedItem?.name ||
          (language === 'en' ? rel.name_en || rel.name : rel.name);
        if (itemName) {
          pushItem(resolvedItem?.id || rel.id, itemName, itemIcon);
        }
      }
    }

    if (result.length < 3) {
      const builds = computeChampionConditionalBuilds(
        unit.entity,
        metaComps,
        staticItems,
        language
      );
      for (const item of builds.standard.threeItems.items) {
        if (result.length >= 3) break;
        const resolvedItem = resolveItem(item.id, {
          index: resolverIndex,
          lang: language,
        });
        pushItem(
          resolvedItem?.id || item.id,
          item.name || resolvedItem?.name || item.id,
          resolvedItem?.iconUrl || item.icon_url || ''
        );
      }
    }

    return result.slice(0, 3);
  }, [
    unit,
    telemetry,
    metaComps,
    staticItems,
    resolverIndex,
    resolveItemByIconUrl,
    language,
    recommendedItemIds,
  ]);

  if (!unit) {
    return (
      <div className="w-[325px] rounded-sm p-3.5 text-xs text-[var(--text-secondary)]">
        <div className="font-semibold text-[var(--text-primary)] truncate">
          {entityId}
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          {language === 'en'
            ? 'Champion details unavailable.'
            : 'Chưa có thông tin chi tiết tướng.'}
        </p>
      </div>
    );
  }

  const parsed = parseChampionTelemetry(unit.entity, language);
  const costBorderColor = getCostBorderColor(unit.cost);
  const isCost7 = unit.cost === 7;

  const rawAbilityTitle =
    language === 'en'
      ? parsed.ability.name_en ||
        unit.entity.mechanics?.ability_name_en ||
        parsed.ability.name
      : parsed.ability.name;

  const rawAbilityDesc =
    language === 'en'
      ? parsed.ability.description_en ||
        unit.entity.mechanics?.desc_en ||
        parsed.ability.description
      : parsed.ability.description;

  const abilityTitle = sanitizeTooltipText(rawAbilityTitle);
  const abilityDesc = sanitizeTooltipText(rawAbilityDesc);

  const traitKeys = unit.traitsVi.length > 0 ? unit.traitsVi : unit.traits;
  const resolvedTraits = traitKeys.map((rawTrait, idx) => {
    const resolved = resolveTrait(rawTrait, {
      index: resolverIndex,
      lang: language,
    });
    return {
      key: resolved?.id || `${rawTrait}-${idx}`,
      name: resolved?.name || unit.traits[idx] || rawTrait,
      iconUrl: resolved?.iconUrl || '',
    };
  });

  const primaryStats = [
    {
      label: language === 'en' ? 'HP' : 'Máu',
      value: `${parsed.hpByStar[0]} / ${parsed.hpByStar[1]} / ${parsed.hpByStar[2]}`,
    },
    {
      label: language === 'en' ? 'AD' : 'SMCK',
      value: `${parsed.adByStar[0]} / ${parsed.adByStar[1]} / ${parsed.adByStar[2]}`,
    },
  ];

  const secondaryStats = [
    {
      label: 'Mana',
      value: `${parsed.manaStart}/${parsed.manaMax}`,
    },
    {
      label: language === 'en' ? 'AS' : 'Tốc Đánh',
      value: parsed.attackSpeed.toFixed(2),
    },
    {
      label: language === 'en' ? 'AR/MR' : 'Giáp/KP',
      value: `${parsed.armor}/${parsed.magicResist}`,
    },
    {
      label: language === 'en' ? 'Range' : 'Tầm',
      value: `${parsed.range}`,
    },
  ];

  return (
    <div className="w-[325px] rounded-sm p-3.5 space-y-2.5 text-[var(--text-primary)]">
      {/* Header: Avatar + Name + Cost Pill + Trait Pills */}
      <div className="flex items-start gap-2.5">
        <div
          className={`relative w-12 h-12 rounded-sm border-2 overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border ${
            isCost7 ? 'cost-7-prismatic champion-cost-7' : ''
          }`}
          style={isCost7 ? undefined : { borderColor: costBorderColor }}
        >
          <MiniIcon
            src={unit.iconUrl}
            alt={unit.name}
            size={44}
            className="w-full h-full"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
              {unit.name}
            </h4>
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm font-mono text-[11px] font-bold tabular-nums border shrink-0 ${
                isCost7 ? '' : 'bg-[var(--bg-slot)] text-[var(--text-primary)]'
              }`}
              style={
                isCost7
                  ? {
                      borderColor: 'var(--cost-7)',
                      color: 'var(--cost-7)',
                      backgroundColor: 'var(--cost-7-bg)',
                    }
                  : {
                      borderColor: costBorderColor,
                    }
              }
            >
              <Coins
                className="w-2.5 h-2.5"
                strokeWidth={2}
                style={isCost7 ? undefined : { color: costBorderColor }}
              />
              {unit.cost}g
            </span>
          </div>

          {resolvedTraits.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 mt-1.5">
              {resolvedTraits.map((tr) => (
                <span
                  key={tr.key}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-secondary)]"
                >
                  {isUsableImageUrl(tr.iconUrl) && (
                    <TraitIcon
                      iconUrl={tr.iconUrl}
                      name={tr.name}
                      size={18}
                      variant="bare"
                      tone="adaptive"
                    />
                  )}
                  <span className="truncate max-w-[96px]">{tr.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hairline Accent Divider */}
      <div className="border-b border-[var(--border-subtle)]" />

      {/* Stat Strip (2-row layout preventing HP/AD/Mana truncation) */}
      <div className="p-2 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] space-y-1.5">
        <div className="grid grid-cols-2 gap-2">
          {primaryStats.map((stat) => (
            <div key={stat.label} className="min-w-0">
              <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-medium whitespace-nowrap">
                {stat.label}
              </div>
              <div className="font-mono text-[11px] font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-[var(--border-subtle)]">
          {secondaryStats.map((stat) => (
            <div key={stat.label} className="min-w-0">
              <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-medium whitespace-nowrap">
                {stat.label}
              </div>
              <div className="font-mono text-[11px] font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Set 19 Unlock Condition Callout Box */}
      {unit.entity?.mechanics &&
        'isLocked' in unit.entity.mechanics &&
        unit.entity.mechanics.isLocked && (
          <div className="p-2.5 rounded-sm bg-[var(--secondary-container)] border border-[var(--border-strong)] text-[11px] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[var(--accent-gold)] flex items-center gap-1 text-[10px] uppercase tracking-wider">
                <Lock className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>
                  {language === 'vi' ? 'Điều Kiện Mở Khóa' : 'Unlock Condition'}
                </span>
              </span>
              {unit.entity.mechanics.unlockCategory && (
                <span className="text-[9px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded-sm bg-[var(--bg-slot)] text-[var(--accent-gold)] border border-[var(--border-subtle)]">
                  {unit.entity.mechanics.unlockCategory}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {language === 'vi'
                ? unit.entity.mechanics.unlockCondition_vi || unit.entity.mechanics.unlockConditionVi || 'Yêu cầu mở khóa trong trận đấu.'
                : unit.entity.mechanics.unlockCondition_en || unit.entity.mechanics.unlockCondition || 'In-game unlock requirement.'}
            </p>
            {unit.entity.mechanics.slotsRequired === 2 && (
              <div className="text-[10px] font-mono font-bold text-[var(--cost-7)]">
                {language === 'vi' ? '[2Ô] Chiếm 2 ô bàn cờ' : '[2-SLOT] Requires 2 Board Hex Slots'}
              </div>
            )}
          </div>
        )}

      {/* Ability Section */}
      {(abilityTitle || abilityDesc) && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {parsed.ability.damageType === 'physical' ? (
                <Swords
                  className="w-3.5 h-3.5 text-[var(--tier-a)] shrink-0"
                  strokeWidth={1.75}
                />
              ) : parsed.ability.damageType === 'utility' ? (
                <Shield
                  className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0"
                  strokeWidth={1.75}
                />
              ) : (
                <Zap
                  className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                  strokeWidth={1.75}
                />
              )}
              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {abilityTitle ||
                  (language === 'en' ? 'Active Ability' : 'Kỹ Năng')}
              </span>
            </div>
          </div>

          {abilityDesc && (
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {abilityDesc}
            </p>
          )}
        </div>
      )}

      {/* Shared Set 19 BiS Footer + Optional Challenger Avg Place */}
      {(bisItems.length > 0 || telemetry) && (
        <div className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg-slot)] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              {language === 'en' ? 'Recommended BiS' : 'Trang Bị Khuyên Dùng'}
            </span>

            {telemetry && (
              <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  {language === 'en' ? 'Avg Place' : 'Hạng TB'}
                </span>
                <span
                  className={`text-[11px] font-bold tabular-nums ${getAvgPlaceColorClass(
                    telemetry.avg_placement
                  )}`}
                >
                  {telemetry.avg_placement.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {bisItems.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {bisItems.map((item) => {
                const emblemVisual = getSet19EmblemVisual(item.id, item.name);
                return (
                  <div
                    key={item.id}
                    className="rounded-lg bg-[var(--bg-elevated)]/90 border border-amber-400/25 px-1.5 py-1.5 flex items-center gap-1.5 min-w-0"
                  >
                    {emblemVisual ? (
                      <EmblemCompositeIcon
                        emblemIdOrName={emblemVisual.id}
                        fallbackName={item.name}
                        iconUrl={item.iconUrl}
                        size={22}
                        roundedClassName="rounded-md"
                      />
                    ) : (
                      <MiniIcon
                        src={item.iconUrl}
                        alt={item.name}
                        size={22}
                        className="rounded-md"
                      />
                    )}
                    <span className="text-[10px] font-medium leading-tight text-[var(--text-primary)] line-clamp-2 min-w-0">
                      {item.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="text-[10px] text-right text-[var(--text-muted)]">
        {language === 'en' ? 'Click for details →' : 'Nhấp để xem chi tiết →'}
      </div>
    </div>
  );
};

export default UnitTooltipCard;
