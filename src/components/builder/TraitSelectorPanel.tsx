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

export function normalizeIllbeatsMixer(
  value: Mixer | undefined,
  total: number
): Mixer {
  const next: Mixer = { hp: 0, ad: 0, ap: 0, gold: 0 };
  let remaining = total;
  for (const key of MIXER_KEYS) {
    const amount = value?.[key] ?? 0;
    next[key] = Math.min(
      remaining,
      Number.isInteger(amount) ? Math.max(0, amount) : 0
    );
    remaining -= next[key];
  }
  next.hp += remaining;
  return next;
}

export function transferMixerPoint(
  mixer: Mixer,
  target: MixerKey,
  direction: 1 | -1
): Mixer {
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
  const traitCount = (id: string) =>
    activeTraits.find((trait) => trait.traitId === `TFT19_${id}`)?.count ?? 0;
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
      if (
        unit.traits?.some((trait) => trait.toLowerCase() === 'heartsteel') ||
        (traitConfig.sonaBand === 'Heartsteel' &&
          isProducerUnit(unit.champion_id))
      ) {
        unique.set(unit.champion_id, unit);
      }
    }
    return [...unique.values()];
  }, [units, traitConfig.sonaBand]);

  useEffect(() => {
    const next: TraitConfig = { ...traitConfig };
    let changed = false;
    if (
      illbeatsCount >= 2 &&
      (!traitConfig.illbeatsMixer ||
        MIXER_KEYS.some((key) => traitConfig.illbeatsMixer?.[key] !== mixer[key]))
    ) {
      next.illbeatsMixer = mixer;
      changed = true;
    }
    if (heartsteelCount < 3) {
      if (changed) onChange(next);
      return;
    }
    const allowed = new Set(heartsteelUnits.map((unit) => unit.champion_id));
    const previous = traitConfig.heartsteelBias ?? [];
    const valid = previous
      .filter((id, index) => allowed.has(id) && previous.indexOf(id) === index)
      .slice(0, biasLimit);
    if (valid.length !== previous.length) {
      next.heartsteelBias = valid;
      changed = true;
    }
    if (changed) onChange(next);
  }, [
    illbeatsCount,
    mixerTotal,
    heartsteelCount,
    biasLimit,
    heartsteelUnits,
    traitConfig,
    mixer,
    onChange,
  ]);

  if (!trueDamage && illbeatsCount < 2 && heartsteelCount < 3 && !hasSona) {
    return null;
  }

  const mixerLabels: Record<MixerKey, string> = {
    hp: t('board_mixer_hp'),
    ad: t('board_mixer_ad'),
    ap: t('board_mixer_ap'),
    gold: t('board_mixer_gold'),
  };

  return (
    <section
      className="border-t border-hairline pt-3 flex flex-col gap-2"
      aria-label={t('board_trait_controls')}
    >
      <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-secondary">
        {t('board_trait_controls')}
      </h2>

      {hasSona && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-low border border-hairline px-2.5 py-1.5 rounded-sm text-xs">
          <span className="text-on-surface-muted font-medium">
            Sona · {t('board_producer')}
          </span>
          <CustomSelect
            options={[
              { value: '', label: en ? 'Select band' : 'Chọn ban nhạc' },
              ...BANDS.map((band) => ({
                value: band.name,
                label: en ? band.nameEn : band.name,
              })),
            ]}
            value={traitConfig.sonaBand ?? ''}
            onChange={(value) =>
              onChange({ ...traitConfig, sonaBand: value || undefined })
            }
            ariaLabel={t('board_producer')}
            fixedWidthClass="w-[148px]"
            size="sm"
            align="right"
          />
        </div>
      )}

      {trueDamage && (
        <div className="bg-surface-low border border-hairline px-2.5 py-1.5 rounded-sm flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-on-surface-muted">
            True Damage · {en ? 'Vinyl Side' : 'Mặt Đĩa'}
          </span>
          <div
            className="inline-flex border border-hairline-strong rounded-sm self-start overflow-hidden"
            role="group"
            aria-label={en ? 'Vinyl side' : 'Mặt đĩa'}
          >
            {(['A', 'B'] as const).map((side) => {
              const active = (traitConfig.trueDamageSide ?? 'A') === side;
              return (
                <button
                  key={side}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({ ...traitConfig, trueDamageSide: side })
                  }
                  className={`px-2 py-1 font-mono text-[10px] font-semibold transition-colors duration-100 ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  {side === 'A'
                    ? t('board_disc_side_a')
                    : t('board_disc_side_b')}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {illbeatsCount >= 2 && (
        <div className="bg-surface-low border border-hairline px-2.5 py-1.5 rounded-sm flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-muted">
            <span>Illbeats · Mixer</span>
            <span className="font-mono tabular-nums text-primary-text">
              {mixerTotal}/{mixerTotal}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-1">
            {MIXER_KEYS.map((key) => (
              <div
                key={key}
                className="flex items-center justify-between gap-1.5 text-[11px]"
              >
                <span className="text-on-surface-muted truncate">
                  {mixerLabels[key]}
                </span>
                <div className="flex items-center gap-1 tabular-nums">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...traitConfig,
                        illbeatsMixer: transferMixerPoint(mixer, key, -1),
                      })
                    }
                    disabled={mixer[key] === 0}
                    aria-label={`${en ? 'Decrease' : 'Giảm'} ${mixerLabels[key]}`}
                    className="h-5 w-5 rounded-sm bg-surface-container border border-hairline-strong font-mono text-xs text-on-surface hover:border-primary disabled:opacity-35"
                  >
                    −
                  </button>
                  <span className="w-4 text-center font-mono text-[11px] font-bold text-on-surface">
                    {mixer[key]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...traitConfig,
                        illbeatsMixer: transferMixerPoint(mixer, key, 1),
                      })
                    }
                    disabled={mixer[key] === mixerTotal}
                    aria-label={`${en ? 'Increase' : 'Tăng'} ${mixerLabels[key]}`}
                    className="h-5 w-5 rounded-sm bg-surface-container border border-hairline-strong font-mono text-xs text-on-surface hover:border-primary disabled:opacity-35"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {heartsteelCount >= 3 && heartsteelUnits.length > 0 && (
        <div className="bg-surface-low border border-hairline px-2.5 py-1.5 rounded-sm flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-muted">
            <span>{t('board_bias')}</span>
            <span className="font-mono tabular-nums text-secondary">
              {Math.min(traitConfig.heartsteelBias?.length ?? 0, biasLimit)}/
              {biasLimit}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {heartsteelUnits.map((unit) => {
              const selected =
                traitConfig.heartsteelBias?.includes(unit.champion_id) ?? false;
              return (
                <button
                  key={unit.champion_id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    const current = traitConfig.heartsteelBias ?? [];
                    const next = selected
                      ? current.filter((id) => id !== unit.champion_id)
                      : [
                          ...(biasLimit === 1 ? [] : current.slice(-1)),
                          unit.champion_id,
                        ];
                    onChange({ ...traitConfig, heartsteelBias: next });
                  }}
                  className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold transition-colors duration-100 ${
                    selected
                      ? 'border-primary bg-primary-container text-primary-text'
                      : 'border-hairline-strong bg-surface-container text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  {unit.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
