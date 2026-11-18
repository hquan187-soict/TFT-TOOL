'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { StaticEntity, TelemetryTier } from '@/types/tft';
import { useEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import {
  normalizeEntitySlug,
  resolveAugment,
} from '@/lib/adapters/entity-resolver';
import { TFT18_VERIFIED_WISPS } from '@/lib/data/tft18-codex';
import { Hexagon, Sparkles } from 'lucide-react';
import { sanitizeTooltipText } from './EntityTooltipPortal';

export interface AugmentTooltipCardProps {
  entityId: string;
}

type AugmentRarity = 'silver' | 'gold' | 'prismatic';

const VALID_TIERS = new Set<string>(['S', 'A', 'B', 'C', 'D']);
const RARITY_TAG_SET = new Set<string>(['silver', 'gold', 'prismatic']);

function isUsableImageUrl(url?: string): url is string {
  return Boolean(
    url &&
      !url.includes('placeholder') &&
      !/\.(tex|dds)$/i.test(url)
  );
}

function extractAugmentTier(entity?: StaticEntity | null): TelemetryTier | null {
  if (!entity?.mechanics || typeof entity.mechanics !== 'object') return null;
  const record = entity.mechanics as unknown as Record<string, unknown>;
  const raw = record.tier;
  if (typeof raw !== 'string') return null;
  const upper = raw.toUpperCase();
  return VALID_TIERS.has(upper) ? (upper as TelemetryTier) : null;
}

function getTierBadgeStyle(tier: TelemetryTier): React.CSSProperties {
  const lower = tier.toLowerCase();
  return {
    color: `var(--tier-${lower})`,
    backgroundColor: `var(--tier-${lower}-bg)`,
    borderColor: `var(--tier-${lower})`,
  };
}

function detectRarity(
  stageTags: string[],
  id: string,
  wispTier?: 'standard' | 'prismatic'
): AugmentRarity {
  const lowerTags = stageTags.map((t) => t.toLowerCase());
  if (lowerTags.includes('prismatic') || wispTier === 'prismatic' || /prismatic/i.test(id)) {
    return 'prismatic';
  }
  if (lowerTags.includes('gold')) {
    return 'gold';
  }
  return 'silver';
}

function AugmentThumb({
  src,
  alt,
  isWisp,
  borderClass,
}: {
  src?: string;
  alt: string;
  isWisp: boolean;
  borderClass: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!isUsableImageUrl(src) || failed) {
    return (
      <div
        className={`w-9 h-9 rounded-lg bg-[var(--bg-slot)] border flex items-center justify-center shrink-0 ${borderClass}`}
      >
        {isWisp ? (
          <Sparkles
            className="w-4 h-4 text-[var(--accent-primary)]"
            strokeWidth={1.75}
          />
        ) : (
          <Hexagon
            className="w-4 h-4 text-[var(--text-muted)]"
            strokeWidth={1.75}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`w-9 h-9 rounded-lg bg-[var(--bg-slot)] border overflow-hidden flex items-center justify-center shrink-0 ${borderClass}`}
    >
      <Image
        src={src}
        alt={alt}
        width={34}
        height={34}
        unoptimized
        onError={() => setFailed(true)}
        className="w-[34px] h-[34px] object-cover"
      />
    </div>
  );
}

export const AugmentTooltipCard: React.FC<AugmentTooltipCardProps> = ({
  entityId,
}) => {
  const { resolverIndex } = useEntityTooltip();
  const { language } = usePreferences();

  const resolvedAugment = resolveAugment(entityId, {
    index: resolverIndex,
    lang: language,
  });

  const normalizedTarget = normalizeEntitySlug(entityId, 'augment');
  const wispFallback = !resolvedAugment
    ? TFT18_VERIFIED_WISPS.find(
        (w) =>
          w.id.toLowerCase() === entityId.trim().toLowerCase() ||
          normalizeEntitySlug(w.id, 'augment') === normalizedTarget ||
          w.nameVi.toLowerCase() === entityId.trim().toLowerCase() ||
          w.nameEn.toLowerCase() === entityId.trim().toLowerCase()
      ) ?? null
    : null;

  if (!resolvedAugment && !wispFallback) {
    return (
      <div className="w-[280px] p-3 text-xs text-[var(--text-secondary)]">
        <div className="font-semibold text-[var(--text-primary)] truncate">
          {entityId}
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          {language === 'en'
            ? 'Augment details unavailable.'
            : 'Chưa có thông tin chi tiết lõi nâng cấp.'}
        </p>
      </div>
    );
  }

  const isWisp = Boolean(
    wispFallback ||
      resolvedAugment?.iconUrl?.includes('set18_mechanicicon')
  );

  const displayName = resolvedAugment
    ? resolvedAugment.name
    : language === 'en'
    ? wispFallback?.nameEn || wispFallback?.nameVi || entityId
    : wispFallback?.nameVi || entityId;

  const rawDesc = resolvedAugment
    ? resolvedAugment.description || resolvedAugment.descVi
    : wispFallback?.descriptionVi || '';

  const cleanDesc = sanitizeTooltipText(rawDesc);

  const allStageTags =
    resolvedAugment?.stageTags ??
    resolvedAugment?.entity.mechanics?.stage_tags ??
    [];

  const rarity = detectRarity(
    allStageTags,
    resolvedAugment?.id || wispFallback?.id || entityId,
    wispFallback?.tier
  );

  const stagePills = allStageTags.filter(
    (tag) => tag && !RARITY_TAG_SET.has(tag.toLowerCase())
  );

  const tier = extractAugmentTier(resolvedAugment?.entity);

  const rarityConfig: Record<
    AugmentRarity,
    {
      topAccent: string;
      iconBorder: string;
      badgeClass: string;
      labelVi: string;
      labelEn: string;
    }
  > = {
    silver: {
      topAccent: 'border-t-2 border-t-[var(--border-strong)]',
      iconBorder: 'border-[var(--border-strong)]',
      badgeClass:
        'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
      labelVi: isWisp ? 'Tinh Linh' : 'Bạc',
      labelEn: isWisp ? 'Wisp' : 'Silver',
    },
    gold: {
      topAccent: 'border-t-2 border-t-[var(--tier-b)]',
      iconBorder: 'border-[var(--tier-b)]/60',
      badgeClass:
        'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border-[var(--tier-b)]/35',
      labelVi: 'Vàng',
      labelEn: 'Gold',
    },
    prismatic: {
      topAccent: 'border-t-2 border-t-[var(--accent-primary)]',
      iconBorder: 'border-[var(--accent-primary)]/60',
      badgeClass:
        'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
      labelVi: 'Kim Cương',
      labelEn: 'Prismatic',
    },
  };

  const rarityStyle = rarityConfig[rarity];

  return (
    <div
      className={`w-[280px] p-3 space-y-2 text-[var(--text-primary)] ${rarityStyle.topAccent}`}
    >
      {/* Header: Icon + Name + Tier Pill */}
      <div className="flex items-start gap-2.5">
        <AugmentThumb
          src={resolvedAugment?.iconUrl || wispFallback?.icon_url}
          alt={displayName}
          isWisp={isWisp}
          borderClass={rarityStyle.iconBorder}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-bold tracking-tight text-[var(--text-primary)] leading-snug">
              {displayName}
            </h4>
            {tier && (
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 tabular-nums"
                style={getTierBadgeStyle(tier)}
              >
                {tier}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 mt-1">
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${rarityStyle.badgeClass}`}
            >
              {language === 'en' ? rarityStyle.labelEn : rarityStyle.labelVi}
            </span>

            {stagePills.map((stage) => (
              <span
                key={stage}
                className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-medium tabular-nums text-[var(--text-muted)]"
              >
                {stage}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Effect Description */}
      {cleanDesc && (
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {cleanDesc}
        </p>
      )}
    </div>
  );
};

export default AugmentTooltipCard;
