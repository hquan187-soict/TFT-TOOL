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
import { SET19_AUGMENTS, SET19_HERO_AUGMENT_IDS } from '@/lib/adapters/set19-ground-truth';
import { Hexagon } from 'lucide-react';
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
  gtTier?: 'silver' | 'gold' | 'prismatic'
): AugmentRarity {
  const lowerTags = stageTags.map((t) => t.toLowerCase());
  if (lowerTags.includes('prismatic') || gtTier === 'prismatic' || /prismatic/i.test(id)) {
    return 'prismatic';
  }
  if (lowerTags.includes('gold') || gtTier === 'gold') {
    return 'gold';
  }
  return 'silver';
}

function AugmentThumb({
  src,
  alt,
  borderClass,
}: {
  src?: string;
  alt: string;
  borderClass: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!isUsableImageUrl(src) || failed) {
    return (
      <div
        className={`w-9 h-9 rounded-[8px] bg-[var(--bg-slot)] border flex items-center justify-center shrink-0 ${borderClass}`}
      >
        <Hexagon
          className="w-4 h-4 text-[var(--text-muted)]"
          strokeWidth={1.75}
        />
      </div>
    );
  }

  return (
    <div
      className={`w-9 h-9 rounded-[8px] bg-[var(--bg-slot)] border overflow-hidden flex items-center justify-center shrink-0 ${borderClass}`}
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
  const gtFallback =
    SET19_AUGMENTS.find(
      (a) =>
        a.id.toLowerCase() === entityId.trim().toLowerCase() ||
        normalizeEntitySlug(a.id, 'augment') === normalizedTarget ||
        a.name.toLowerCase() === entityId.trim().toLowerCase() ||
        a.nameEn.toLowerCase() === entityId.trim().toLowerCase()
    ) ?? null;

  if (!resolvedAugment && !gtFallback) {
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

  const mech = resolvedAugment?.entity.mechanics;
  const isPrismaticQuest = Boolean(
    mech?.is_prismatic_quest ||
      mech?.isPrismaticQuest ||
      gtFallback?.isPrismaticQuest ||
      /PrismaticTour/i.test(resolvedAugment?.id || entityId)
  );
  const isHeroAugment = Boolean(
    mech?.is_hero_augment ||
      mech?.isHeroAugment ||
      gtFallback?.isHeroAugment ||
      SET19_HERO_AUGMENT_IDS.has((resolvedAugment?.id || entityId).trim().toLowerCase())
  );

  const displayName = resolvedAugment
    ? resolvedAugment.name
    : language === 'en'
    ? gtFallback?.nameEn || gtFallback?.name || entityId
    : gtFallback?.name || entityId;

  const rawDesc = resolvedAugment
    ? resolvedAugment.description || resolvedAugment.descVi
    : language === 'en'
    ? gtFallback?.descriptionEn || gtFallback?.descriptionVi || ''
    : gtFallback?.descriptionVi || '';

  const cleanDesc = sanitizeTooltipText(rawDesc);

  const allStageTags =
    resolvedAugment?.stageTags ??
    resolvedAugment?.entity.mechanics?.stage_tags ??
    [];

  const rarity = detectRarity(
    allStageTags,
    resolvedAugment?.id || gtFallback?.id || entityId,
    mech?.rarity || gtFallback?.tier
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
      labelVi: 'Bạc',
      labelEn: 'Silver',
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
          src={resolvedAugment?.iconUrl || gtFallback?.iconUrl}
          alt={displayName}
          borderClass={rarityStyle.iconBorder}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-bold tracking-tight text-[var(--text-primary)] leading-snug">
              {displayName}
            </h4>
            {tier && (
              <span
                className="px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold border shrink-0 tabular-nums"
                style={getTierBadgeStyle(tier)}
              >
                {tier}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 mt-1">
            <span
              className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold border ${rarityStyle.badgeClass}`}
            >
              {language === 'en' ? rarityStyle.labelEn : rarityStyle.labelVi}
            </span>

            {isPrismaticQuest && (
              <span className="px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold border bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40">
                {language === 'en' ? 'Prismatic Quest' : 'Nhiệm Vụ Kim Cương'}
              </span>
            )}

            {isHeroAugment && (
              <span className="px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold border bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/45">
                {language === 'en' ? 'Hero Augment' : 'Lõi Anh Hùng'}
              </span>
            )}

            {stagePills.map((stage) => (
              <span
                key={stage}
                className="px-1.5 py-0.5 rounded-[6px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-medium tabular-nums text-[var(--text-muted)]"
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
