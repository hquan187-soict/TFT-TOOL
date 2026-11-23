'use client';

import { useEffect, useMemo } from 'react';
import type { BuilderSpecialState } from '@/types/tft';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { isProducerUnit } from '@/lib/adapters/set-mechanic';
import { usePreferences } from '@/context/PreferencesContext';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { ExtendedBuilderUnit, ExtendedTraitSynergy } from './builder-utils';

type TraitConfig = NonNullable<BuilderSpecialState['traitConfig']>;
type Mixer = NonNullable<TraitConfig['illbeatsMixer']>;
type MixerKey = keyof Mixer;

const MIXER_KEYS: MixerKey[] = ['hp', 'ad', 'ap', 'gold'];
const BANDS = SET19_TRAITS.filter((trait) => trait.type === 'band');

export function normalizeIllbeatsMixer(value: Mixer | undefined, total: number): Mixer {
  const next: Mixer = { hp: 0, ad: 0, ap: 0, gold: 0 };
  let remaining = total;
  for (const key of MIXER_KEYS) {
    const amount = value?.[key] ?? 0;
    next[key] = Math.min(remaining, Number.isInteger(amount) ? Math.max(0, amount) : 0);
    remaining -= next[key];
  }
  next.hp += remaining;
  return next;
}

export function transferMixerPoint(mixer: Mixer, target: MixerKey, direction: 1 | -1): Mixer {
  const next = { ...mixer };
  if (direction === 1) {
    const source = MIXER_KEYS.find((key) => key !== target && next[key] > 0);
    if (source) {
      next[source] -= 1;
      next[target] += 1;
    }
  } else if (next[target] > 0) {
    const destination = target === 'hp' ? 'ad' : 'hp';
    next[target] -= 1;
    next[destination] += 1;
  }
  return next;
}

interface TraitSelectorPanelProps {
  units: ExtendedBuilderUnit[];
  activeTraits: ExtendedTraitSynergy[];
  traitConfig: TraitConfig;
  onChange: (next: TraitConfig) => void;
}

export function TraitSelectorPanel({
  units,
  activeTraits,
  traitConfig,
  onChange,
}: TraitSelectorPanelProps) {
  const { language, t } = usePreferences();
  const en = language === 'en';
  const traitCount = (id: string) => activeTraits.find((trait) => trait.traitId === `TFT19_${id}`)?.count ?? 0;
  const trueDamage = traitCount('TrueDamage') >= 3;
  const illbeatsCount = traitCount('Illbeats');
  const heartsteelCount = traitCount('Heartsteel');
  const hasSona = units.some((unit) => isProducerUnit(unit.champion_id));
  const mixerTotal = illbeatsCount >= 4 ? 18 : illbeatsCount >= 3 ? 14 : 10;
  const mixer = normalizeIllbeatsMixer(traitConfig.illbeatsMixer, mixerTotal);
  const biasLimit = heartsteelCount >= 5 ? 2 : 1;
  const heartsteelUnits = useMemo(() => {
    const unique = new Map<string, ExtendedBuilderUnit>();
    for (const unit of units) {
      if (unit.traits?.some((trait) => trait.toLowerCase() === 'heartsteel') ||
          (traitConfig.sonaBand === 'Heartsteel' && isProducerUnit(unit.champion_id))) {
        unique.set(unit.champion_id, unit);
      }
    }
    return [...unique.values()];
  }, [units, traitConfig.sonaBand]);

  useEffect(() => {
    const next: TraitConfig = { ...traitConfig };
    let changed = false;
    if (illbeatsCount >= 2 && (!traitConfig.illbeatsMixer || MIXER_KEYS.some((key) => traitConfig.illbeatsMixer?.[key] !== mixer[key]))) {
      next.illbeatsMixer = mixer;
      changed = true;
    }
    if (heartsteelCount < 3) {
      if (changed) onChange(next);
      return;
    }
    const allowed = new Set(heartsteelUnits.map((unit) => unit.champion_id));
    const previous = traitConfig.heartsteelBias ?? [];
    const valid = previous.filter((id, index) => allowed.has(id) && previous.indexOf(id) === index).slice(0, biasLimit);
    if (valid.length !== previous.length) {
      next.heartsteelBias = valid;
      changed = true;
    }
    if (changed) onChange(next);
  }, [illbeatsCount, mixerTotal, heartsteelCount, biasLimit, heartsteelUnits, traitConfig, onChange]);

  if (!trueDamage && illbeatsCount < 2 && heartsteelCount < 3 && !hasSona) return null;

  const mixerLabels: Record<MixerKey, string> = {
    hp: t('board_mixer_hp'), ad: t('board_mixer_ad'), ap: t('board_mixer_ap'), gold: t('board_mixer_gold'),
  };

  return (
    <section className="surface-card-flat space-y-3 p-3" aria-label={t('board_trait_controls')}>
      <h2 className="text-xs font-bold text-[var(--text-primary)]">{t('board_trait_controls')}</h2>

      {trueDamage && (
        <div className="border-t border-[var(--divider-hairline)] pt-2">
          <p className="mb-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">True Damage · {en ? 'Vinyl side' : 'Mặt đĩa'}</p>
          <div className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-0.5" role="group" aria-label={en ? 'Vinyl side' : 'Mặt đĩa'}>
            {(['A', 'B'] as const).map((side) => (
              <button key={side} type="button" aria-pressed={(traitConfig.trueDamageSide ?? 'A') === side}
                onClick={() => onChange({ ...traitConfig, trueDamageSide: side })}
                className={`rounded px-2 py-1 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)] ${(traitConfig.trueDamageSide ?? 'A') === side ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
                {side === 'A' ? t('board_disc_side_a') : t('board_disc_side_b')}
              </button>
            ))}
          </div>
        </div>
      )}

      {illbeatsCount >= 2 && (
        <div className="border-t border-[var(--divider-hairline)] pt-2">
          <p className="mb-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">Illbeats · Decibel Mixer <span className="tabular-nums text-[var(--accent-primary)]">{mixerTotal}/{mixerTotal}</span></p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {MIXER_KEYS.map((key) => (
              <div key={key} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[var(--text-secondary)]">{mixerLabels[key]}</span>
                <div className="flex items-center gap-1 tabular-nums">
                  <button type="button" onClick={() => onChange({ ...traitConfig, illbeatsMixer: transferMixerPoint(mixer, key, -1) })}
                    disabled={mixer[key] === 0} aria-label={`${en ? 'Decrease' : 'Giảm'} ${mixerLabels[key]}`}
                    className="h-5 w-5 rounded border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-35">−</button>
                  <span className="w-4 text-center font-mono text-[var(--text-primary)]">{mixer[key]}</span>
                  <button type="button" onClick={() => onChange({ ...traitConfig, illbeatsMixer: transferMixerPoint(mixer, key, 1) })}
                    disabled={mixer[key] === mixerTotal} aria-label={`${en ? 'Increase' : 'Tăng'} ${mixerLabels[key]}`}
                    className="h-5 w-5 rounded border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-35">+</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {heartsteelCount >= 3 && heartsteelUnits.length > 0 && (
        <div className="border-t border-[var(--divider-hairline)] pt-2">
          <p className="mb-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">{t('board_bias')} <span className="tabular-nums">{Math.min(traitConfig.heartsteelBias?.length ?? 0, biasLimit)}/{biasLimit}</span></p>
          <div className="flex flex-wrap gap-1">
            {heartsteelUnits.map((unit) => {
              const selected = traitConfig.heartsteelBias?.includes(unit.champion_id) ?? false;
              return <button key={unit.champion_id} type="button" aria-pressed={selected} onClick={() => {
                const current = traitConfig.heartsteelBias ?? [];
                const next = selected ? current.filter((id) => id !== unit.champion_id) : [...(biasLimit === 1 ? [] : current.slice(-1)), unit.champion_id];
                onChange({ ...traitConfig, heartsteelBias: next });
              }} className={`rounded-md border px-2 py-1 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)] ${selected ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{unit.name}</button>;
            })}
          </div>
        </div>
      )}

      {hasSona && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider-hairline)] pt-2 text-[11px] font-semibold text-[var(--text-secondary)]">
          <span>Sona · {t('board_producer')}</span>
          <CustomSelect options={[{ value: '', label: en ? 'Select band' : 'Chọn ban nhạc' }, ...BANDS.map((band) => ({ value: band.name, label: en ? band.nameEn : band.name }))]}
            value={traitConfig.sonaBand ?? ''} onChange={(value) => onChange({ ...traitConfig, sonaBand: value || undefined })}
            ariaLabel={t('board_producer')} fixedWidthClass="w-[168px]" size="sm" align="right" />
        </div>
      )}
    </section>
  );
}
