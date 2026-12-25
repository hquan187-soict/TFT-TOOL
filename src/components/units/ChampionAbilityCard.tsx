'use client';

import { StarText } from '@/components/ui/UnitStars';

import { useState } from 'react';
import Image from 'next/image';
import { usePreferences } from '@/context/PreferencesContext';
import type { ParsedChampionTelemetry } from '@/lib/adapters/champion-ability';

function DamageTypeBadge({
  type,
  label,
}: {
  type?: 'physical' | 'magic' | 'true' | 'utility';
  label: string;
}) {
  switch (type) {
    case 'physical':
      return (
        <span className="text-caption font-bold px-2 py-0.5 rounded-xs bg-[var(--orange-tint)] text-on-surface border border-hairline whitespace-nowrap">
          {label}
        </span>
      );
    case 'true':
      return (
        <span className="text-caption font-bold px-2 py-0.5 rounded-xs bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] whitespace-nowrap">
          {label}
        </span>
      );
    case 'utility':
      return (
        <span className="text-caption font-bold px-2 py-0.5 rounded-xs bg-[var(--green-tint)] text-on-surface border border-hairline whitespace-nowrap">
          {label}
        </span>
      );
    case 'magic':
    default:
      return (
        <span className="text-caption font-bold px-2 py-0.5 rounded-xs bg-[var(--blue-tint)] text-on-surface border border-hairline whitespace-nowrap">
          {label}
        </span>
      );
  }
}

export function ChampionAbilityCard({ telemetry, compact = false }: {
  telemetry: ParsedChampionTelemetry; compact?: boolean;
}) {
  const { t, language } = usePreferences();
  const isEn = language === 'en';
  const [abilityImgErr, setAbilityImgErr] = useState(false);
  const dmgTypeLabel =
    telemetry.ability.damageType === 'physical'
      ? t('db_drawer_dmg_physical')
      : telemetry.ability.damageType === 'true'
      ? t('db_drawer_dmg_true')
      : telemetry.ability.damageType === 'utility'
      ? t('db_drawer_dmg_utility')
      : t('db_drawer_dmg_magic');

  return (
    <section className={compact ? "" : "surface-card rounded-sm overflow-hidden"}>
      <div className={compact ? "flex flex-wrap items-center gap-2 p-2" : "px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap"}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-sm overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] shrink-0">
            {!abilityImgErr && telemetry.ability.icon_url ? (
              <Image
                src={telemetry.ability.icon_url}
                alt={telemetry.ability.name}
                width={40}
                height={40}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setAbilityImgErr(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-slot)]">
                {telemetry.ability.name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
    
          <div className="min-w-0">
            <div className="text-caption font-bold text-[var(--text-muted)]">
              {t('db_drawer_ability')}
            </div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              {telemetry.ability.name}
            </h2>
          </div>
        </div>
    
        <div className="flex items-center gap-1.5">
          <DamageTypeBadge
            type={telemetry.ability.damageType}
            label={dmgTypeLabel}
          />
          <span className="text-caption tabular-nums font-bold px-2 py-0.5 rounded-xs bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] whitespace-nowrap">
            {telemetry.manaStart}/{telemetry.manaMax}{' '}
            {t('db_champ_mana_short')}
          </span>
        </div>
      </div>
    
      <div className={compact ? "space-y-2 p-2 pt-0" : "p-4 space-y-3"}>
        <p className="text-xs sm:text-body-sm text-[var(--text-primary)] leading-relaxed">
          <StarText text={telemetry.ability.description} language={language} />
        </p>
    
        {!compact && telemetry.ability.scaling &&
          telemetry.ability.scaling.length > 0 && (
            <div className="rounded-xs bg-[var(--bg-slot)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
              {telemetry.ability.scaling.map((row, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-[var(--text-secondary)] font-medium">
                    {isEn ? row.label.replace(/Sát Thương/gi, 'Damage').replace(/Máu/gi, 'Health').replace(/Lá Chắn/gi, 'Shield') : row.label}
                  </span>
                  <span
                    className="tabular-nums font-bold text-right"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {row.values}
                  </span>
                </div>
              ))}
            </div>
          )}
      </div>
    </section>
  );
}
