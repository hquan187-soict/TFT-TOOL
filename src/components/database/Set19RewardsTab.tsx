'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Gift } from 'lucide-react';
import { SET19_CHAMPIONS, SET19_EMBLEMS } from '@/lib/adapters/set19-ground-truth';
import { SET19_REWARD_POOLS, SET19_REWARD_TABLES, rewardTextEn, REWARD_ASSETS, type Set19RewardPool } from '@/lib/data/set19-reward-tables';
import { SET19_AUGMENT_REWARDS, SET19_AUGMENT_ENGLISH, augmentTextEn, type Set19AugmentReward } from '@/lib/data/set19-augment-rewards';
import { getOfficialArtMeta, officialArt, officialItemByName } from '@/lib/assets/official-art';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { getCostBorderColor } from '@/lib/utils';
import type { StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { Set19Encounters } from './Set19Encounters';
import { Set19DisconnectedMap } from './Set19DisconnectedMap';

const HEADER_TRAITS: Readonly<Record<string, string>> = {
  hyperpop: 'TFT19_Hyperpop',
  'true-damage': 'TFT19_TrueDamage',
  'ionic-spark': 'TFT19_IonicSpark',
};

const LIVE_AUGMENTS = SET19_AUGMENT_REWARDS.filter((augment) => augment.live !== false);
const CHEAT_TIERS = ['Bạc', 'Vàng', 'Kim cương'] as const;
const CHEAT_TIERS_EN = ['Silver', 'Gold', 'Prismatic'] as const;
const REFERENCE_ODDS = {
  en: 'Reference odds (hand-collected)',
  vi: 'Bảng tỉ lệ tham khảo (tổng hợp thủ công)',
};

function emblemArt(name: string, id?: string) {
  return officialArt('item', id) ?? officialItemByName(`${name} Emblem`)?.url
    ?? (name.toLowerCase() === 'hyperpop' ? '/emblem/hyperpop.png' : undefined);
}

type ChampionVisual = { src: string; cost: number };
export type RewardEntity = Pick<StaticEntity, 'id' | 'name' | 'name_en' | 'icon_url' | 'set_id' | 'cost'>;

function HardCommitTable() {
  const { language } = usePreferences();
  const en = language === 'en';
  const traitName = (name: string) => { const champion = SET19_CHAMPIONS.find(unit => unit.traits.includes(name)); return en ? champion?.traitsEn[champion.traits.indexOf(name)] ?? name : name; };
  const [trait, setTrait] = useState<string | null>(null);
  const eligible = useMemo(() => {
    const names = new Set(SET19_CHAMPIONS.flatMap((champion) => champion.traits));
    return [...names].filter((name) => [1, 2, 3, 4, 5].every((cost) => SET19_CHAMPIONS.some((champion) => champion.cost === cost && champion.traits.includes(name))));
  }, []);
  const shown = trait ? eligible.filter((name) => name === trait) : eligible;
  return <div className="space-y-2 p-3">
    <div className="flex flex-wrap gap-1" role="group" aria-label="Chọn Ấn Hard Commit">
      <button type="button" aria-pressed={!trait} onClick={() => setTrait(null)} className={`rounded border px-2 py-1 text-caption font-semibold ${!trait ? 'border-[var(--text-muted)] bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>{en ? 'View all' : 'Xem tất cả'}</button>
      {eligible.map((name) => <button key={name} type="button" aria-pressed={trait === name} onClick={() => setTrait(name)} className={`rounded border px-2 py-1 text-caption ${trait === name ? 'border-[var(--text-muted)] bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{traitName(name)}</button>)}
    </div>
    <div className="overflow-x-auto rounded border border-[var(--border-subtle)]"><table className="w-full min-w-[36rem] text-left text-caption">
      <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]"><tr><th scope="col" className="px-2 py-1.5">{en ? 'Emblem' : 'Ấn'}</th>{[2, 3, 4, 5].map((stage) => <th key={stage} scope="col" className="px-2 py-1.5">{en ? 'Stage' : 'Giai đoạn'} {stage}</th>)}</tr></thead>
      <tbody className="divide-y divide-[var(--border-subtle)]">{shown.map((name) => <tr key={name}><th scope="row" className="px-2 py-2 font-semibold text-[var(--text-primary)]">{traitName(name)}</th>{[2, 3, 4, 5].map((stage) => <td key={stage} className="px-2 py-2"><div className="flex flex-wrap gap-1.5">{SET19_CHAMPIONS.filter((champion) => champion.cost === stage && champion.traits.includes(name)).map((champion) => <EntityTrigger key={champion.id} type="unit" id={champion.id} ariaLabel={`${champion.name}, ${champion.cost} vàng`}><span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] pr-1 text-[var(--text-secondary)]"><RewardIcon src={getSet19UnitArt(champion.id) ?? champion.icon} cost={champion.cost} size={48}/>{champion.name}</span></EntityTrigger>)}</div></td>)}</tr>)}</tbody>
    </table></div>
    <p className="text-caption text-[var(--text-muted)]">{en ? 'Based on current Set 19 champion data. Hover or focus a champion for details.' : 'Bảng lọc theo tướng 1–5 vàng trong dữ liệu Mùa 19 hiện có. Rê chuột hoặc dùng tab trên tướng để xem chi tiết.'}</p>
  </div>;
}

function RewardIcon({ src, cost, size = 22 }: { src?: string; cost?: number; size?: number }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (src && src !== failedSrc) {
    return <Image src={src} alt="" width={size} height={size} unoptimized onError={() => setFailedSrc(src)}
      className="shrink-0 rounded-sm border object-cover"
      style={{ width: size, height: size, borderColor: cost ? getCostBorderColor(cost) : 'var(--border-subtle)' }} />;
  }
  return <Gift aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />;
}

function emblemLabel(name: string, isEn: boolean) {
  const item = officialItemByName(`${name} Emblem`);
  return isEn ? item?.nameEn ?? `${name} Emblem` : item?.nameVi ?? `Ấn ${name}`;
}

function PoolReward({ label, pool, champions, isEn, embedded = false }: { label: string; isEn: boolean; pool: Set19RewardPool; champions: Map<string, ChampionVisual>; embedded?: boolean }) {
  const memberIcon = (name: string) => pool.kind === 'emblem'
    ? { src: emblemArt(name), cost: undefined }
    : champions.get(name.toLowerCase());
  return <details onMouseEnter={embedded ? undefined : (event) => { event.currentTarget.open = true; }} onMouseLeave={embedded ? undefined : (event) => { event.currentTarget.open = false; }} className="relative z-10 w-fit min-w-0 max-w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] text-caption text-[var(--text-secondary)] open:z-30">
    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-2 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] [&::-webkit-details-marker]:hidden">
      <span className="flex shrink-0 -space-x-1" aria-hidden="true">{pool.members.slice(0, 4).map((member) => {
        const icon = memberIcon(member.name);
        return <RewardIcon key={member.name} src={icon?.src} cost={icon?.cost} size={23} />;
      })}</span>
      <span className="min-w-0 break-words">{label}</span>
      <span className="rounded bg-[var(--bg-elevated)] px-1 font-semibold tabular-nums text-[var(--text-primary)]">{pool.total}</span>
    </summary>
    <div className={`rounded-md border border-[var(--border-strong)] bg-[var(--bg-page)] p-3 ${embedded ? "m-1" : "m-1 sm:absolute sm:right-0 sm:top-full sm:z-50 sm:mx-0 sm:mt-1 sm:w-[22rem]"}`}>
      <p className="mb-2 font-semibold text-[var(--text-primary)]">{label}</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">{pool.members.map((member) => {
        const icon = memberIcon(member.name);
        return <span key={member.name} className="flex min-w-0 items-center gap-1.5 text-[var(--text-secondary)]">
          <RewardIcon src={icon?.src} cost={icon?.cost} size={25} />
          <span className="min-w-0 break-words">{pool.kind === 'emblem' ? emblemLabel(member.name, isEn) : member.name}{member.copies ? ` ×${member.copies}` : ''}</span>
        </span>;
      })}</div>
      {pool.members.length < pool.total && <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-muted)]">{isEn ? `${pool.total - pool.members.length} champions are unidentified in the source.` : `Còn ${pool.total - pool.members.length} tướng chưa xác định từ ảnh nguồn.`}</p>}
    </div>
  </details>;
}

export function Set19RewardsTab({ items, champions, section }: {
  items: RewardEntity[];
  champions: RewardEntity[];
  section?: 'traits' | 'augments';
}) {
  const { language } = usePreferences();
  const [selectedCategory, setCategory] = useState<'traits' | 'augments' | 'encounters' | 'disconnected'>('traits');
  const category = section ?? selectedCategory;
  const [augmentId, setAugmentId] = useState<string>(LIVE_AUGMENTS[0].id);
  const [cheatTier, setCheatTier] = useState(0);
  const [stage, setStage] = useState(0);
  const [selectedId, setSelectedId] = useState<(typeof SET19_REWARD_TABLES)[number]['id']>('hyperpop');
  const table = SET19_REWARD_TABLES.find((entry) => entry.id === selectedId) ?? SET19_REWARD_TABLES[0];
  const groups = table.groups.length === 1 && (table.id === 'hyperpop' || table.id === 'miss-fortune')
    ? [
        { ...table.groups[0], rows: table.groups[0].rows.slice(0, Math.ceil(table.groups[0].rows.length / 2)) },
        { ...table.groups[0], rows: table.groups[0].rows.slice(Math.ceil(table.groups[0].rows.length / 2)) },
      ]
    : table.groups;
  const itemsByName = useMemo(() => {
    const entries = new Map<string, RewardEntity>();
    for (const item of items) {
      entries.set(item.name.toLowerCase(), item);
      if (item.name_en) entries.set(item.name_en.toLowerCase(), item);
    }
    return entries;
  }, [items]);
  const championIcons = useMemo(() => {
    const icons = new Map<string, ChampionVisual>();
    for (const champion of SET19_CHAMPIONS) {
      const visual = { src: getSet19UnitArt(champion.id) ?? champion.icon, cost: champion.cost };
      icons.set(champion.name.toLowerCase(), visual);
      icons.set(champion.nameEn.toLowerCase(), visual);
    }
    for (const champion of champions) {
      if (champion.set_id !== ACTIVE_SET_ID || !champion.icon_url) continue;
      const visual = { src: officialArt('champion', champion.id) ?? champion.icon_url, cost: champion.cost };
      icons.set(champion.name.toLowerCase(), visual);
      if (champion.name_en) icons.set(champion.name_en.toLowerCase(), visual);
    }
    return icons;
  }, [champions]);
  const headerChampion = championIcons.get(table.id.replaceAll('-', ' '));
  const headerTraitId = HEADER_TRAITS[table.id];
  const rewardIcon = (reward: string) => {
    const plain = reward.replace(/^\d+\s+/, '');
    const item = officialItemByName(plain);
    if (item) return { src: item.url, cost: undefined };

    const normalized = plain.toLowerCase();
    const champion = championIcons.get(normalized.replace(/\s+\d sao$/, '')
      .replace('akali (true damage)', 'akali true damage').replace('akali (k/da)', 'akali k/da'));
    if (champion) return champion;

    const emblem = /^ấn (.+)$/i.exec(plain);
    if (emblem) {
      const src = emblemArt(emblem[1]);
      if (src) return { src, cost: undefined };
    }

    const asset = REWARD_ASSETS.find(([pattern]) => pattern.test(reward) || pattern.test(plain))?.[1];
    return { src: asset ? `/rewards/${asset}.png` : itemsByName.get(normalized)?.icon_url, cost: undefined };
  };
  const isEn = language === 'en';
  const rewardLabel = (value: string, translate = rewardTextEn) => {
    const [, quantity = '', plain = value] = /^(\d+\s+)(.+)$/.exec(value) ?? [];
    const item = officialItemByName(plain);
    if (item) return quantity + (isEn ? item.nameEn : item.nameVi);
    const fallbackName = itemsByName.get(plain.toLowerCase())?.name_en;
    return isEn ? (fallbackName ? quantity + fallbackName : translate(value)) : value;
  };
  const selectedAugment = LIVE_AUGMENTS.find((entry) => entry.id === augmentId) ?? LIVE_AUGMENTS[0];
  const augmentName = (entry: Set19AugmentReward, id = entry.ddIds[0]) => {
    const meta = getOfficialArtMeta('augment', id);
    return isEn ? meta?.nameEn ?? entry.titleEn : meta?.nameVi ?? entry.titleVi;
  };
  const hasStagePicker = ['booster-pack', 'booster-box', 'expected-unexpectedness', 'reunion-show'].includes(selectedAugment.id);
  const augmentGroups = hasStagePicker ? selectedAugment.groups.slice(stage, stage + 1) : selectedAugment.groups;
  const headlineIds = selectedAugment.id === 'cheat-code'
    ? selectedAugment.ddIds.slice(cheatTier, cheatTier + 1)
    : hasStagePicker && selectedAugment.ddIds.length > 1
      ? selectedAugment.ddIds.slice(stage, stage + 1)
      : selectedAugment.ddIds;
  const renderAugmentReward = (reward: string) => {
    const goldOrChampion = /^(\d+) vàng hoặc tướng (\d+) vàng$/i.exec(reward);
    if (goldOrChampion) return <span className="inline-flex flex-wrap items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]"><RewardIcon src="/rewards/gold.png" size={40}/>{rewardLabel(`${goldOrChampion[1]} vàng`)} <span className="text-[var(--text-muted)]">{isEn ? 'or' : 'hoặc'}</span><RewardIcon src={`/rewards/${goldOrChampion[2]}-cost.png`} cost={Number(goldOrChampion[2])} size={40}/>{rewardLabel(`Tướng ${goldOrChampion[2]} vàng`)}</span>;
    const pair = /^(.*?) · (.*?)$/.exec(reward);
    const pairedChampion = pair && SET19_CHAMPIONS.find((champion) => champion.name === pair[1]);
    if (pair && pairedChampion) {
      const trait = pairedChampion.traitsEn[pairedChampion.traits.indexOf(pair[2])] ?? pair[2];
      const emblem = SET19_EMBLEMS.find((item) => item.nameEn.toLowerCase() === `${trait.toLowerCase()} emblem`);
      const label = emblemLabel(trait, isEn);
      const championName = isEn ? pairedChampion.nameEn : pairedChampion.name;
      const subtitle = isEn ? emblem?.descriptionEn ?? `The holder gains ${trait}.` : emblem?.descriptionVi ?? `Người mang nhận thêm tộc/hệ ${pair[2]}.`;
      return <span className="inline-flex items-center gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]"><EntityTrigger type="unit" id={pairedChampion.id} ariaLabel={championName}><RewardIcon src={getSet19UnitArt(pairedChampion.id) ?? pairedChampion.icon} cost={pairedChampion.cost} size={40}/></EntityTrigger><EntityTrigger type="info" id={emblem?.id ?? pair[2]} infoData={{ id: emblem?.id ?? pair[2], title: label, subtitle, rows: !isEn && emblem ? [{ label: 'Công thức', value: emblem.recipeVi.join(' + ') }] : [] }} ariaLabel={label}><RewardIcon src={emblemArt(trait, emblem?.id)} size={40}/></EntityTrigger><span>{championName}<br/><span className="text-[var(--text-muted)]">{label}</span></span></span>;
    }
    const alternative = /^(\d+ )?tướng (\d(?:, \d)+) vàng(?: (\d) sao)?$/i.exec(reward);
    if (alternative) return <span className="inline-flex flex-wrap items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]"><span>{alternative[1] ?? ''}{isEn ? 'champions' : 'tướng'}</span>{alternative[2].split(', ').map((cost, index) => <span key={`${cost}-${index}`} className="inline-flex items-center gap-1">{index > 0 && <span className="text-[var(--text-muted)]">{['reunion-show', 'high-rolling'].includes(selectedAugment.id) ? (isEn ? 'or' : 'hoặc') : '·'}</span>}<RewardIcon src={`/rewards/${cost}-cost.png`} cost={Number(cost)} size={40}/><span>{isEn ? `${cost}-cost` : `${cost} vàng`}</span></span>)}{alternative[3] && <span>{alternative[3]} {isEn ? 'stars' : 'sao'}</span>}</span>;
    const icon = rewardIcon(reward);
    const quantity = /^(\d+) ấn ngẫu nhiên$/i.exec(reward)?.[1];
    return <span className="inline-flex min-w-0 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]">{icon.src && <span className="relative shrink-0"><RewardIcon src={icon.src} cost={icon.cost} size={40} />{quantity && <span className="absolute -bottom-1 -right-1 rounded bg-[var(--bg-page)] px-0.5 text-caption font-bold">×{quantity}</span>}</span>}<span className="break-words">{rewardLabel(reward, augmentTextEn)}</span></span>;
  };

  return (
    <section aria-label={isEn ? 'Reward odds' : 'Tỉ lệ phần thưởng'} className="space-y-3">
      {!section && (
        <h1 className="text-h1 text-on-surface">{isEn ? 'Rewards' : 'Phần thưởng'}</h1>
      )}
      {!section && <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] pb-2" role="group" aria-label={isEn ? 'Reward categories' : 'Nhóm phần thưởng'}>
        <button type="button" onClick={() => setCategory('traits')} aria-pressed={category === 'traits'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'traits' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Traits & champions' : 'Tộc hệ & tướng'}</button>
        <button type="button" onClick={() => setCategory('augments')} aria-pressed={category === 'augments'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'augments' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Augments' : 'Lõi nâng cấp'}</button>
        <button type="button" onClick={() => setCategory('encounters')} aria-pressed={category === 'encounters'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'encounters' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Encounters' : 'Sự kiện'}</button>
        <button type="button" onClick={() => setCategory('disconnected')} aria-pressed={category === 'disconnected'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'disconnected' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Disconnected' : 'Kết nối gián đoạn'}</button>
      </div>}
      {category === 'disconnected' ? <Set19DisconnectedMap champions={champions} /> : category === 'encounters' ? <Set19Encounters /> : category === 'augments' ? <div className="space-y-3">
        <div className={section ? 'floating-reward-picker grid gap-1.5' : 'grid grid-cols-2 gap-1.5 lg:grid-cols-4'} role="group" aria-label={isEn ? 'Choose an augment' : 'Chọn lõi'}>
          {LIVE_AUGMENTS.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={augmentId === entry.id}
              onClick={() => { setAugmentId(entry.id); setStage(0); setCheatTier(0); }}
              className={`flex min-h-16 min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-sm font-semibold leading-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${augmentId === entry.id ? 'border-[var(--text-muted)] bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>
              <RewardIcon src={officialArt('augment', entry.ddIds[0])} size={32} />
              <span className="min-w-0 break-words">{augmentName(entry)}</span>
            </button>
          ))}
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {selectedAugment.id === 'cheat-code' && <div className="flex gap-1 border-b border-[var(--border-subtle)] px-3 py-2" role="group" aria-label={isEn ? 'Cheat Code tier' : 'Bậc lõi Mã Gian Lận'}>
            {CHEAT_TIERS.map((tier, index) => <button key={tier} type="button" aria-pressed={cheatTier === index} onClick={() => setCheatTier(index)} className={`rounded px-2.5 py-1 text-caption font-semibold ${cheatTier === index ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? CHEAT_TIERS_EN[index] : tier}</button>)}
          </div>}
          <div className="space-y-3 border-b border-[var(--border-subtle)] p-3">
            {(headlineIds.length ? headlineIds : [undefined]).map((id) => {
              const meta = getOfficialArtMeta('augment', id);
              const fallback = isEn
                ? SET19_AUGMENT_ENGLISH[selectedAugment.id]?.description ?? selectedAugment.descriptionEn
                : selectedAugment.descriptionVi;
              return (
                <div key={id ?? selectedAugment.id} className="flex items-start gap-2">
                  <RewardIcon src={officialArt('augment', id)} size={32} />
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">{augmentName(selectedAugment, id)}</h2>
                    <p className="text-xs leading-5 text-[var(--text-secondary)]">{(isEn ? meta?.descEn : meta?.descVi) ?? fallback}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-b border-[var(--border-subtle)] px-3 py-2 text-caption text-[var(--text-muted)]">
            <p className="font-semibold">{REFERENCE_ODDS[language]}</p>
            {(isEn ? SET19_AUGMENT_ENGLISH[selectedAugment.id]?.notes ?? selectedAugment.notesEn : selectedAugment.notesVi)?.map((note) => <p key={note} className="mt-1">{note}</p>)}
          </div>
          {hasStagePicker && <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] px-3 py-2" role="group" aria-label={isEn ? 'Choose stage' : 'Chọn giai đoạn'}>
            {selectedAugment.groups.map((group, index) => <button key={group.titleVi} type="button" aria-pressed={stage === index} onClick={() => setStage(index)} className={`rounded px-3 py-1.5 text-xs font-semibold ${stage === index ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? group.titleEn ?? augmentTextEn(group.titleVi) : group.titleVi}</button>)}
          </div>}
          {selectedAugment.id === 'hard-commit' && <HardCommitTable />}
          <div className={`grid gap-px bg-[var(--border-subtle)] ${['call-to-chaos', 'magic-roll'].includes(selectedAugment.id) || augmentGroups.length > 1 && !hasStagePicker ? 'lg:grid-cols-2' : ''}`}>
            {augmentGroups.map((group) => <div key={group.titleVi} className={`min-w-0 bg-[var(--bg-surface)] ${selectedAugment.id === 'call-to-chaos' && augmentGroups.length === 1 ? (section ? 'floating-reward-wide' : 'lg:col-span-2') : ''}`}>
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"><h3 className="text-xs font-semibold text-[var(--text-primary)]">{isEn ? group.titleEn ?? augmentTextEn(group.titleVi) : group.titleVi}</h3>{group.subtitleVi && <p className="text-caption text-[var(--text-muted)]">{isEn ? group.subtitleEn ?? augmentTextEn(group.subtitleVi) : group.subtitleVi}</p>}</div>
              <div className={`divide-y divide-[var(--border-subtle)] ${selectedAugment.id === 'call-to-chaos' ? 'lg:grid lg:grid-cols-2' : ''}`}>{group.rows.filter((row) => selectedAugment.id !== 'cheat-code' || row.label === CHEAT_TIERS[cheatTier]).map((row, index) => <div key={`${row.label}-${index}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2 px-3 py-2 text-xs leading-5 sm:grid-cols-[5rem_minmax(0,1fr)]"><span className="self-center font-semibold tabular-nums text-[var(--text-primary)]">{selectedAugment.id === 'cheat-code' ? '' : row.chance ?? (isEn ? row.labelEn ?? augmentTextEn(row.label) : row.label)}</span><div className="flex min-w-0 flex-wrap items-center gap-2">{row.rewards.map((reward, rewardIndex) => <span key={`${reward}-${rewardIndex}`} className="inline-flex min-w-0 max-w-full items-center gap-2">{rewardIndex > 0 && ['reunion-show', 'high-rolling'].includes(selectedAugment.id) && /tướng/i.test(reward) && /tướng/i.test(row.rewards[rewardIndex - 1]) && <span className="text-[var(--text-muted)]">{isEn ? 'or' : 'hoặc'}</span>}{renderAugmentReward(reward)}</span>)}</div></div>)}</div>
            </div>)}
          </div>
        </div>
      </div> : <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={isEn ? 'Reward type' : 'Loại phần thưởng'}>
        {SET19_REWARD_TABLES.map((entry) => (
          <button key={entry.id} type="button" aria-pressed={selectedId === entry.id} onClick={() => setSelectedId(entry.id)} className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${selectedId === entry.id ? 'border-[var(--text-muted)] bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>
            {entry.id === 'seraphine' ? 'Seraphine' : entry.id === 'miss-fortune' ? 'Miss Fortune' : entry.id === 'ionic-spark' ? 'Ionic Spark' : entry.id === 'true-damage' ? 'True Damage' : entry.id === 'twisted-fate' ? 'Twisted Fate' : 'Hyperpop'}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-start gap-2.5">
            {headerTraitId ? (
              <TraitIcon iconUrl={officialArt('trait', headerTraitId)} name="" variant="tile" size={22} />
            ) : (
              <RewardIcon src={headerChampion?.src} cost={headerChampion?.cost} size={22} />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{isEn && table.id !== 'seraphine' ? rewardTextEn(table.titleVi) : rewardLabel(table.titleVi)}</h2>
              <p className="mt-1 max-w-[80ch] text-xs leading-5 text-[var(--text-secondary)]">{rewardLabel(table.summaryVi)}</p>
            </div>
          </div>
          {table.notesVi && <ul className="mt-3 grid gap-x-5 gap-y-1 border-t border-[var(--border-subtle)] pt-2 text-caption leading-4 text-[var(--text-muted)] md:grid-cols-2">{table.notesVi.map((note) => <li key={note}>• {rewardLabel(note)}</li>)}</ul>}
        </div>

        <div className={section ? "floating-reward-groups grid gap-2" : "grid gap-2 lg:grid-cols-2 lg:items-start"}>
          {groups.map((group, groupIndex) => {
            const odds = table.id === 'twisted-fate' && group.titleVi === 'Tỷ lệ theo cấp';
            const plain = odds || (table.id === 'seraphine' && group.titleVi !== 'Thưởng khi nâng 3 sao');
            return <div key={`${group.titleVi}-${groupIndex}`} className={`min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${groups.length === 1 || odds || group.titleVi === 'Bài đặc biệt' ? (section ? 'floating-reward-wide' : 'lg:col-span-2') : ''}`}>
              <div className="rounded-t-lg border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                <h3 className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">{rewardLabel(group.titleVi)}</h3>
                {group.subtitleVi && <p className="text-caption text-[var(--text-muted)]">{rewardLabel(group.subtitleVi)}</p>}
              </div>
              {odds ? <div className="overflow-x-auto"><table className={`w-full text-left text-xs tabular-nums ${section ? "min-w-[16rem] [&_td]:px-1.5 [&_th]:px-1.5" : "min-w-[17rem] sm:min-w-[32rem]"}`}>
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]"><tr>{(isEn ? ['Level', '5 cards', '4 cards', '3 cards', '≤2 cards'] : ['Cấp', '5 lá', '4 lá', '3 lá', '≤2 lá']).map((head) => <th key={head} scope="col" className="px-3 py-2 font-medium">{head}</th>)}</tr></thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">{group.rows.map((row) => <tr key={row.label}>
                  <th scope="row" className="px-3 py-2 font-semibold text-[var(--text-primary)]">{rewardLabel(row.label)}</th>
                  {row.rewards[0].split(' / ').map((value, index) => <td key={index} className="px-3 py-2 text-[var(--text-secondary)]">{value}</td>)}
                </tr>)}</tbody>
              </table></div> : <div className="divide-y divide-[var(--border-subtle)]">
                {group.rows.map((row, index) => <div key={`${row.label}-${index}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 px-3 py-2 text-xs sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                  <span className={`self-center font-semibold tabular-nums ${row.chance ? 'text-[var(--text-primary)]' : 'text-[var(--text-primary)]'}`}>{row.chance ?? rewardLabel(row.label)}</span>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {row.rewards.map((reward, rewardIndex) => {
                      if (plain || /^(?:Baron Nashor,|Ashe,|Evelynn,|9 bản sao|1 \/ 1 \/ 100|Tân Binh ·|Siêu Sao ·)/.test(reward)) {
                        return <span key={`${reward}-${rewardIndex}`} className="text-caption leading-5 text-[var(--text-secondary)]">{rewardLabel(reward)}</span>;
                      }
                      const pool = SET19_REWARD_POOLS[reward];
                      if (pool) return <PoolReward key={`${reward}-${rewardIndex}`} label={rewardLabel(reward)} isEn={isEn} pool={pool} champions={championIcons} embedded={Boolean(section)} />;
                      const icon = rewardIcon(reward);
                      return <span key={`${reward}-${rewardIndex}`} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 py-1 text-caption leading-4 text-[var(--text-secondary)]">
                        <RewardIcon src={icon.src} cost={icon.cost} />
                        <span className="min-w-0 break-words">{rewardLabel(reward)}</span>
                      </span>;
                    })}
                  </div>
                </div>)}
              </div>}
            </div>;
          })}
        </div>
        <p className="text-caption leading-4 text-[var(--text-muted)]">{isEn ? 'Source: user-provided Set 19 screenshots (Vietnamese). Reward odds are transcribed from the screenshots. In-game values may change across patches.' : 'Nguồn: ảnh Mùa 19 bạn cung cấp. Xác suất được chép từ ảnh tham khảo. Số liệu trong game có thể thay đổi theo từng bản cập nhật.'}</p>
      </div>
      </>}
    </section>
  );
}
