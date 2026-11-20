'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { TraitEffectTier } from '@/types/tft';
import { useEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import {
  getLocalizedEntityDescription,
  normalizeEntitySlug,
  resolveTrait,
} from '@/lib/adapters/entity-resolver';
import { TFT18_TRAIT_BREAKPOINTS } from '@/lib/traits';
import { TFT18_CODEX_TRAITS } from '@/lib/data/tft18-codex';
import { getCostBorderColor } from '@/lib/utils';
import { ScrollText } from 'lucide-react';
import {
  getAvgPlaceColorClass,
  sanitizeTooltipText,
} from './EntityTooltipPortal';

export interface TraitTooltipCardProps {
  entityId: string;
  activeCount?: number;
}

function isUsableImageUrl(url?: string): url is string {
  return Boolean(
    url &&
      !url.includes('placeholder') &&
      !/\.(tex|dds)$/i.test(url)
  );
}

function TraitThumb({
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

export const TraitTooltipCard: React.FC<TraitTooltipCardProps> = ({
  entityId,
  activeCount,
}) => {
  const { resolverIndex, getTelemetry, getUnitsByTrait } = useEntityTooltip();
  const { language } = usePreferences();

  const resolved = resolveTrait(entityId, {
    index: resolverIndex,
    lang: language,
  });

  if (!resolved) {
    return (
      <div className="w-[300px] rounded-2xl p-3.5 text-xs text-[var(--text-secondary)]">
        <div className="font-semibold text-[var(--text-primary)] truncate">
          {entityId}
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          {language === 'en'
            ? 'Trait details unavailable.'
            : 'Chưa có thông tin chi tiết tộc/hệ.'}
        </p>
      </div>
    );
  }

  const resolvedSlug = normalizeEntitySlug(resolved.id, 'trait');
  const codexTrait = TFT18_CODEX_TRAITS.find(
    (item) =>
      item.id.toLowerCase() === resolved.id.toLowerCase() ||
      normalizeEntitySlug(item.id, 'trait') === resolvedSlug ||
      item.name.toLowerCase() === resolved.nameVi.toLowerCase()
  );

  const rawDesc =
    getLocalizedEntityDescription(resolved.entity, language) ||
    codexTrait?.descriptionVi ||
    '';
  const cleanDesc = sanitizeTooltipText(rawDesc);

  // Resolve breakpoint tiers: DB stats.traitEffects -> Codex tierEffects -> breakpoints fallback
  const dbEffects = resolved.entity.stats?.traitEffects;
  const codexEffects = codexTrait?.tierEffects;
  const fallbackBreakpoints =
    resolved.entity.stats?.breakpoints ??
    codexTrait?.breakpoints ??
    TFT18_TRAIT_BREAKPOINTS[resolved.nameVi] ??
    [];

  const effectTiers: TraitEffectTier[] =
    dbEffects && dbEffects.length > 0
      ? dbEffects
      : codexEffects && codexEffects.length > 0
      ? codexEffects
      : fallbackBreakpoints.map((bp, idx) => ({
          minUnits: bp,
          style:
            idx === fallbackBreakpoints.length - 1 &&
            fallbackBreakpoints.length >= 3
              ? 'prismatic'
              : idx === 2 ||
                (idx === fallbackBreakpoints.length - 1 &&
                  fallbackBreakpoints.length === 2)
              ? 'gold'
              : idx === 1
              ? 'silver'
              : 'bronze',
        }));

  let activeTierMinUnits: number | null = null;
  if (typeof activeCount === 'number' && activeCount > 0) {
    for (const tier of effectTiers) {
      if (activeCount >= tier.minUnits) {
        if (activeTierMinUnits === null || tier.minUnits > activeTierMinUnits) {
          activeTierMinUnits = tier.minUnits;
        }
      }
    }
  }

  const traitUnits = getUnitsByTrait(resolved.id);
  const telemetry = getTelemetry('trait', resolved.id);

  const lowerId = resolved.id.toLowerCase();
  const lowerName = (resolved.name || '').toLowerCase();
  const isKda = lowerId.includes('kda') || lowerName.includes('k/da') || resolvedSlug.includes('kda');
  const isPrismaticQuestTrait =
    isKda ||
    lowerId.includes('truedamage') ||
    lowerName.includes('true damage') ||
    lowerId.includes('heartsteel') ||
    lowerName.includes('heartsteel') ||
    lowerId.includes('pentakill') ||
    lowerName.includes('pentakill') ||
    lowerId.includes('ionicspark') ||
    lowerName.includes('ionic spark');
  const isGuFeng =
    lowerId.includes('gufeng') ||
    lowerId.includes('cophong') ||
    lowerName.includes('cổ phong') ||
    resolvedSlug.includes('gufeng');

  return (
    <div className="w-[300px] rounded-2xl p-3.5 space-y-2.5 text-[var(--text-primary)]">
      {/* Header: Icon + Name + Active Count + Optional Avg Place */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-400/20">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
            <TraitThumb
              src={resolved.iconUrl || codexTrait?.icon_url}
              alt={resolved.name}
              size={22}
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h4 className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                {resolved.name}
              </h4>
              {typeof activeCount === 'number' && (
                <span className="px-1.5 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-[10px] font-bold tabular-nums shrink-0">
                  {activeCount}
                </span>
              )}
            </div>
          </div>
        </div>

        {telemetry && (
          <div className="text-right shrink-0">
            <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
              {language === 'en' ? 'Avg' : 'TB'}
            </div>
            <div
              className={`text-xs font-bold tabular-nums ${getAvgPlaceColorClass(
                telemetry.avg_placement
              )}`}
            >
              {telemetry.avg_placement.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      {/* Set 19 Special Mechanics Callouts */}
      {isKda && (
        <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/30 text-[11px] flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-semibold">
          <span>★</span>
          <span>
            {language === 'vi'
              ? 'Tính theo Tổng Cấp Sao (★) trên sàn đấu'
              : 'Counts total Star Levels (★) on board'}
          </span>
        </div>
      )}

      {isPrismaticQuestTrait && (
        <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-[11px] space-y-0.5">
          <div className="font-bold text-cyan-700 dark:text-cyan-300 flex items-center gap-1 text-[10px] uppercase tracking-wider">
            <span>✦</span>
            <span>
              {language === 'vi'
                ? 'Nhiệm Vụ Kim Cương (Prismatic Quest)'
                : 'Prismatic Quest Augment'}
            </span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)]">
            {language === 'vi'
              ? 'Mốc Kim Cương yêu cầu Lõi Nhiệm Vụ riêng tại 2-1/3-2/4-2 (không cộng dồn qua Ấn).'
              : 'Prismatic breakpoint requires dedicated Quest Augment at 2-1/3-2/4-2 (cannot stack via Emblems).'}
          </p>
        </div>
      )}

      {isGuFeng && (
        <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] space-y-0.5">
          <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 text-[10px] uppercase tracking-wider">
            <ScrollText className="w-3 h-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>
              {language === 'vi'
                ? 'Cuộn Chú Đột Phá Cấp 11'
                : 'Level 11 Path Scroll'}
            </span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)]">
            {language === 'vi'
              ? 'Tại mốc 4, Cổ Phong ban Cuộn Chú cho phép người chơi thăng cấp lên Cấp 11.'
              : 'At breakpoint 4, Gu Feng grants a Scroll allowing player to ascend to Level 11.'}
          </p>
        </div>
      )}

      {/* Trait Description */}
      {cleanDesc && (
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {cleanDesc}
        </p>
      )}

      {/* Breakpoint Tiers List */}
      {effectTiers.length > 0 && (
        <div className="space-y-1">
          {effectTiers.map((tier) => {
            const isTierActive =
              activeTierMinUnits !== null && tier.minUnits === activeTierMinUnits;
            const hasActiveContext = typeof activeCount === 'number';
            const tierDescRaw =
              language === 'en'
                ? tier.descriptionEn || tier.descriptionVi || ''
                : tier.descriptionVi || tier.descriptionEn || '';
            const tierDesc = sanitizeTooltipText(tierDescRaw);

            return (
              <div
                key={tier.minUnits}
                className={`flex items-start gap-2 px-2 py-1 rounded-[8px] text-[11px] leading-snug transition-colors ${
                  isTierActive
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 font-semibold'
                    : hasActiveContext
                    ? 'text-[var(--text-muted)] opacity-70'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center min-w-[22px] px-1 py-0.5 rounded-[6px] text-[10px] font-bold tabular-nums shrink-0 ${
                    isTierActive
                      ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-slot)] text-[var(--text-muted)]'
                  }`}
                >
                  {tier.minUnits}
                </span>
                <span className="min-w-0 flex-1">
                  {tierDesc ||
                    (language === 'en'
                      ? `${tier.minUnits} units`
                      : `Mốc ${tier.minUnits} tướng`)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer: Mini Avatar Strip of Champions Sorted 1g -> 5g */}
      {traitUnits.length > 0 && (
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {traitUnits.map((unit) => {
              const unitName = language === 'en' ? unit.nameEn : unit.nameVi;
              const isCost7 = unit.cost === 7;
              const borderColor = getCostBorderColor(unit.cost);
              return (
                <div
                  key={unit.id}
                  title={`${unitName} (${unit.cost}g)`}
                  className={`relative w-7 h-7 rounded-[6px] border-2 overflow-hidden bg-[var(--bg-slot)] champion-cost-border ${
                    isCost7 ? 'cost-7-prismatic champion-cost-7' : ''
                  }`}
                  style={isCost7 ? undefined : { borderColor }}
                >
                  <TraitThumb
                    src={unit.iconUrl}
                    alt={unitName}
                    size={24}
                    className="w-full h-full"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TraitTooltipCard;
