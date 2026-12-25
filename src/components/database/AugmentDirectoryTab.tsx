'use client';

import { StarText } from '@/components/ui/UnitStars';
import { filterChipClass } from '@/components/ui/CostFilter';
import Image from 'next/image';
import { Search, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { StaticEntity, SupportedLanguage } from '@/types/tft';
import { matchesCatalogSearch } from './catalog-search';

const TIERS = [
  { id: 'silver', vi: 'Bạc', en: 'Silver', color: 'bg-[var(--trait-silver)]' },
  { id: 'gold', vi: 'Vàng', en: 'Gold', color: 'bg-[var(--trait-gold)]' },
  { id: 'prismatic', vi: 'Kim cương', en: 'Prismatic', color: 'bg-[var(--trait-prism)]' },
] as const;
const ROUNDS = ['2-1', '3-2', '4-2'] as const;
const CATEGORIES = [
  { id: 'economic', vi: 'Kinh tế', en: 'Economic' },
  { id: 'combat', vi: 'Giao tranh', en: 'Combat' },
  { id: 'item', vi: 'Trang bị', en: 'Item' },
  { id: 'trait', vi: 'Tộc hệ', en: 'Trait' },
  { id: 'hero', vi: 'Anh hùng', en: 'Hero' },
  { id: 'other', vi: 'Khác', en: 'Other' },
] as const;

function FilterGroup({ label, options, value, onChange, language }: {
  label: string;
  options: ReadonlyArray<{ id: string; en: string; vi: string }>;
  value: string;
  onChange: (value: string) => void;
  language: SupportedLanguage;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span aria-hidden className="mr-1 text-xs text-on-surface-muted">{label}</span>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={value === option.id}
          onClick={() => onChange(value === option.id ? '' : option.id)}
          className={filterChipClass(value === option.id)}>
          {option[language]}
        </button>
      ))}
    </div>
  );
}

function AugmentArt({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <Image src={src} alt="" width={40} height={40} unoptimized loading="lazy"
      onError={() => setFailed(true)} className="size-10 shrink-0 object-contain" />
  ) : <Sparkles aria-hidden className="size-7 shrink-0 text-on-surface-muted" />;
}

export function RoundText({ text, language }: { text: string; language: SupportedLanguage }) {
  return text.split(/(\(?\d+-\d+(?:\/\d+-\d+)*\)?)/).map((part, index) =>
    index % 2 ? <span key={index} className="whitespace-nowrap">{part}</span>
      : <StarText key={index} text={part} language={language} />
  );
}

export function AugmentDirectoryTab({ augments, initialSearch, embedded = false }: {
  augments: StaticEntity[];
  initialSearch: string;
  embedded?: boolean;
}) {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [query, setQuery] = useState(initialSearch);
  const [tier, setTier] = useState('');
  const [round, setRound] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => setQuery(initialSearch), [initialSearch]);

  const filtered = augments.filter((augment) => {
    const data = augment.mechanics;
    return (!tier || tier === data.rarity)
      && (!round || data.stage_tags?.includes(round))
      && (!category || data.augment_categories?.includes(category))
      && matchesCatalogSearch(query, augment.name, augment.name_en, data.desc_vi, data.desc_en);
  });

  const searchHint = isEn ? 'Search augments' : 'Tìm tên hoặc hiệu ứng nâng cấp';
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label data-hint={searchHint} className="catalog-search relative min-w-0 w-full max-w-sm items-center">
            <Search aria-hidden size={15} className="pointer-events-none absolute left-2.5 text-on-surface-muted" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
              aria-label={isEn ? 'Search augments' : 'Tìm nâng cấp'}
              placeholder={searchHint}
              className="h-9 w-full rounded-md border border-hairline bg-surface-container pl-8 pr-2 text-sm text-on-surface" />
          </label>
          <span aria-live="polite" className="ml-auto shrink-0 whitespace-nowrap text-xs tabular-nums text-on-surface-muted">{filtered.length}/{augments.length}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hairline pt-2">
          <FilterGroup label={isEn ? 'Tier' : 'Bậc'} options={TIERS} value={tier} onChange={setTier} language={language} />
          <FilterGroup label={isEn ? 'Round' : 'Vòng'} options={ROUNDS.map((id) => ({ id, en: id, vi: id }))}
            value={round} onChange={setRound} language={language} />
          <FilterGroup label={isEn ? 'Type' : 'Loại'} options={CATEGORIES} value={category} onChange={setCategory} language={language} />
        </div>
      </div>
      {filtered.length === 0 ? (
        <p className="station-paper p-6 text-sm text-on-surface-muted">
          {isEn ? 'No augments match the filters.' : 'Không tìm thấy nâng cấp phù hợp.'}
        </p>
      ) : (
        <div className={embedded ? 'floating-lookup-grid grid gap-2' : 'catalog-details station-paper grid gap-px overflow-hidden'}>
          {filtered.map((augment) => {
            const data = augment.mechanics;
            const entryTier = TIERS.find((option) => option.id === data.rarity);
            const rounds = ROUNDS.filter((stage) => data.stage_tags?.includes(stage));
            const categories = CATEGORIES.filter((option) => data.augment_categories?.includes(option.id));
            const description = isEn
              ? data.desc_en || augment.stats.descriptionEn || data.desc_vi
              : data.desc_vi || augment.stats.descriptionVi || data.desc_en || augment.stats.descriptionEn;
            return (
              <article key={augment.id} className="flex flex-col bg-surface p-3">
                <div className="flex items-start gap-2.5">
                  <AugmentArt src={augment.icon_url} />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-on-surface">{isEn ? augment.name_en || augment.name : augment.name}</h2>
                    {description && <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-on-surface"><RoundText text={description} language={language} /></p>}
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 text-xs text-on-surface-muted">
                  {entryTier && <span className="inline-flex items-center gap-1 font-semibold"><span aria-hidden="true" className={`size-2 rounded-full ${entryTier.color}`} />{entryTier[language]}</span>}
                  {rounds.map((stage) => <span className="rounded-sm border border-hairline px-1 tabular-nums" key={stage}>{stage}</span>)}
                  {categories.length > 0 && <span className="ml-auto">{categories.map((option) => option[language]).join(' · ')}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
