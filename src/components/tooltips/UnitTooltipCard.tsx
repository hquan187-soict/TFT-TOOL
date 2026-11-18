'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import {
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { getCostBorderColor } from '@/lib/utils';
import { Coins, Shield, Sparkles, Swords } from 'lucide-react';
import {
  getAvgPlaceColorClass,
  sanitizeTooltipText,
} from './EntityTooltipPortal';

export interface UnitTooltipCardProps {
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

export const UnitTooltipCard: React.FC<UnitTooltipCardProps> = ({ entityId }) => {
  const { resolverIndex, getTelemetry, resolveItemByIconUrl } = useEntityTooltip();
  const { language } = usePreferences();

  const unit = resolveUnit(entityId, {
    index: resolverIndex,
    lang: language,
  });

  if (!unit) {
    return (
      <div className="w-[310px] p-3 text-xs text-[var(--text-secondary)]">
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

  const parsed = parseChampionTelemetry(unit.entity);
  const costBorderColor = getCostBorderColor(unit.cost);
  const telemetry = getTelemetry('unit', unit.id);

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

  const statItems = [
    {
      label: language === 'en' ? 'HP' : 'Máu',
      value: `${parsed.hpByStar[0]}/${parsed.hpByStar[1]}/${parsed.hpByStar[2]}`,
    },
    {
      label: language === 'en' ? 'Mana' : 'Năng Lượng',
      value: `${parsed.manaStart}/${parsed.manaMax}`,
    },
    {
      label: language === 'en' ? 'AD' : 'SMCK',
      value: `${parsed.adByStar[0]}/${parsed.adByStar[1]}/${parsed.adByStar[2]}`,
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

  const bisRelations = telemetry?.top_relations?.slice(0, 3) ?? [];

  return (
    <div className="w-[310px] p-3 space-y-2.5 text-[var(--text-primary)]">
      {/* Header: Avatar + Name + Cost Pill + Trait Pills */}
      <div className="flex items-start gap-2.5">
        <div
          className="w-11 h-11 rounded-lg border-2 overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
          style={{ borderColor: costBorderColor }}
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
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums border shrink-0 bg-[var(--bg-slot)]"
              style={{
                borderColor: costBorderColor,
                color: costBorderColor,
              }}
            >
              <Coins className="w-2.5 h-2.5" strokeWidth={2} />
              {unit.cost}g
            </span>
          </div>

          {resolvedTraits.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 mt-1.5">
              {resolvedTraits.map((tr) => (
                <span
                  key={tr.key}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-secondary)]"
                >
                  {isUsableImageUrl(tr.iconUrl) && (
                    <MiniIcon
                      src={tr.iconUrl}
                      alt={tr.name}
                      size={11}
                      className="rounded-sm"
                    />
                  )}
                  <span className="truncate max-w-[96px]">{tr.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-3 gap-1.5 p-2 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
        {statItems.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-medium truncate">
              {stat.label}
            </div>
            <div className="text-[11px] font-semibold text-[var(--text-primary)] tabular-nums truncate">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Set 19 Unlock Condition Callout Box */}
      {unit.entity?.mechanics &&
        'isLocked' in unit.entity.mechanics &&
        unit.entity.mechanics.isLocked && (
          <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/40 text-[11px] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-500 dark:text-amber-300 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                <span>🔒</span>
                <span>
                  {language === 'vi' ? 'Điều Kiện Mở Khóa' : 'Unlock Condition'}
                </span>
              </span>
              {unit.entity.mechanics.unlockCategory && (
                <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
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
              <div className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
                {language === 'vi' ? '✦ Chiếm 2 ô bàn cờ (2-Slot Unit)' : '✦ Requires 2 Board Hex Slots'}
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
                <Sparkles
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

      {/* Challenger Telemetry Footer (omitted cleanly if unavailable) */}
      {telemetry && (
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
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

          {bisRelations.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)]">
                BiS
              </span>
              <div className="flex items-center gap-1">
                {bisRelations.map((rel) => {
                  const resolvedItem =
                    resolveItem(rel.id, {
                      index: resolverIndex,
                      lang: language,
                    }) ??
                    (rel.icon_url ? resolveItemByIconUrl(rel.icon_url) : null);
                  const itemIcon = resolvedItem?.iconUrl || rel.icon_url || '';
                  const itemName =
                    resolvedItem?.name ||
                    (language === 'en' ? rel.name_en || rel.name : rel.name);

                  return (
                    <div
                      key={rel.id}
                      title={itemName}
                      className="w-6 h-6 rounded bg-[var(--bg-slot)] border border-[var(--border-strong)] overflow-hidden flex items-center justify-center"
                    >
                      <MiniIcon
                        src={itemIcon}
                        alt={itemName}
                        size={22}
                        className="rounded-sm"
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

export default UnitTooltipCard;
