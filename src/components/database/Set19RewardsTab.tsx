'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Gift, Heart } from 'lucide-react';
import { SET19_CHAMPIONS, SET19_EMBLEMS } from '@/lib/adapters/set19-ground-truth';
import { SET19_REWARD_POOLS, SET19_REWARD_TABLES, rewardTextEn, Set19RewardPool } from '@/lib/data/set19-reward-tables';
import { SET19_AUGMENT_REWARDS, SET19_AUGMENT_ENGLISH, augmentTextEn } from '@/lib/data/set19-augment-rewards';
import { TFT_ALL_ITEMS, TFT_BASE_COMPONENTS } from '@/lib/items';
import { getCostBorderColor } from '@/lib/utils';
import { StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { Set19Encounters } from './Set19Encounters';
import { Set19DisconnectedMap } from './Set19DisconnectedMap';

const HEADER_ICONS: Record<string, string> = {
  hyperpop: '/rewards/hyperpop.png',
  'true-damage': '/rewards/true-damage.png',
  'ionic-spark': '/rewards/ionic-spark.png',
};

const REWARD_ASSETS: readonly [RegExp, string][] = [
  [/^\d+(?:[.,]\d+)? vàng$/i, 'gold'],
  [/^\d+[–-]\d+ vàng$/i, 'gold'],
  [/^\d+ XP$/i, 'XP'],
  [/^(?:\d+ )?tướng 1 vàng/i, '1-cost'],
  [/^(?:\d+ )?tướng 2 vàng/i, '2-cost'],
  [/^(?:\d+ )?mảnh trang bị ngẫu nhiên/i, 'random-component'],
  [/^(?:\d+ )?lượt đổi cửa hàng$/i, 'shop-reroll'],
  [/^trứng vàng$/i, 'golden-egg'],
  [/^(?:\d+ )?ấn ngẫu nhiên$/i, 'random-emblem'],
  [/^nâng cấp tuyệt phẩm$/i, 'upgrade-radiant-item'],
  [/^máy sao chép tướng tí hon$/i, 'tiny-duplicator'],
  [/^máy sao chép tướng cỡ nhỏ$/i, 'lesser-duplicator'],
  [/^máy sao chép tướng$/i, 'champion-duplicator'],
  [/^nam châm ma thuật$/i, 'magnetic-remover'],
  [/^nam châm hoàng kim$/i, 'golden-magnet'],
  [/^búa rèn$/i, 'reforger'],
  [/^trang bị mảnh thành phần ngẫu nhiên$/i, 'random-component'],
  [/^gói trang bị thành phần$/i, 'component-anvil'],
  [/^trang bị hoàn chỉnh ngẫu nhiên/i, 'completed-item-anvil'],
  [/^gói trang bị hoàn chỉnh$/i, 'completed-item-anvil-2'],
  [/^gói trang bị tạo tác$/i, 'artifact-anvil'],
  [/^trang bị ánh sáng ngẫu nhiên$/i, 'random-radiant-item'],
  [/^rương trang bị may mắn$/i, 'lucky-item-chest'],
  [/^rương trang bị ánh sáng may mắn$/i, 'lucky-radiant-chest'],
  [/^rương trang bị may mắn ánh sáng$/i, 'lucky-radiant-chest'],
  [/^biểu tượng ngẫu nhiên$/i, 'random-emblem'],
  [/^trang bị linh thú ngẫu nhiên$/i, 'random-tactician-item'],
  [/^energetic charm$/i, 'energetic-charm'],
  [/^passion charm$/i, 'passion-charm'],
  [/^joyous charm$/i, 'joyous-charm'],
  [/^fearless charm$/i, 'fearless-charm'],
  [/^tướng 3 vàng/i, '3-cost'],
  [/^tướng 4 vàng/i, '4-cost'],
  [/^tướng 5 vàng/i, '5-cost'],
  [/^lượt làm mới cửa hàng$/i, 'shop-reroll'],
];

type ChampionVisual = { src: string; cost: number };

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
      <button type="button" aria-pressed={!trait} onClick={() => setTrait(null)} className={`rounded border px-2 py-1 text-[11px] font-semibold ${!trait ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>{en ? 'View all' : 'Xem tất cả'}</button>
      {eligible.map((name) => <button key={name} type="button" aria-pressed={trait === name} onClick={() => setTrait(name)} className={`rounded border px-2 py-1 text-[11px] ${trait === name ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{traitName(name)}</button>)}
    </div>
    <div className="overflow-x-auto rounded border border-[var(--border-subtle)]"><table className="w-full min-w-[36rem] text-left text-[11px]">
      <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]"><tr><th scope="col" className="px-2 py-1.5">{en ? 'Emblem' : 'Ấn'}</th>{[2, 3, 4, 5].map((stage) => <th key={stage} scope="col" className="px-2 py-1.5">{en ? 'Stage' : 'Giai đoạn'} {stage}</th>)}</tr></thead>
      <tbody className="divide-y divide-[var(--border-subtle)]">{shown.map((name) => <tr key={name}><th scope="row" className="px-2 py-2 font-semibold text-[var(--text-primary)]">{traitName(name)}</th>{[2, 3, 4, 5].map((stage) => <td key={stage} className="px-2 py-2"><div className="flex flex-wrap gap-1.5">{SET19_CHAMPIONS.filter((champion) => champion.cost === stage && champion.traits.includes(name)).map((champion) => <EntityTrigger key={champion.id} type="unit" id={champion.id} ariaLabel={`${champion.name}, ${champion.cost} vàng`}><span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] pr-1 text-[var(--text-secondary)]"><RewardIcon src={getSet19UnitArt(champion.id) ?? champion.icon} cost={champion.cost} size={48}/>{champion.name}</span></EntityTrigger>)}</div></td>)}</tr>)}</tbody>
    </table></div>
    <p className="text-[11px] text-[var(--text-muted)]">{en ? 'Based on current Set 19 champion data. Hover or focus a champion for details.' : 'Bảng lọc theo tướng 1–5 vàng trong dữ liệu Mùa 19 hiện có. Rê chuột hoặc dùng Tab trên tướng để xem chi tiết.'}</p>
  </div>;
}

function RewardIcon({ src, cost, size = 22 }: { src?: string; cost?: number; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <Image src={src} alt="" width={size} height={size} unoptimized onError={() => setFailed(true)}
      className="shrink-0 rounded-sm border object-cover"
      style={{ width: size, height: size, borderColor: cost ? getCostBorderColor(cost) : 'var(--border-subtle)' }} />;
  }
  return <Gift aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />;
}

function PoolReward({ label, pool, champions, isEn, embedded = false }: { label: string; isEn: boolean; pool: Set19RewardPool; champions: Map<string, ChampionVisual>; embedded?: boolean }) {
  const memberIcon = (name: string) => pool.kind === 'emblem'
    ? { src: `/emblem/${name.toLowerCase()}.png`, cost: undefined }
    : champions.get(name.toLowerCase());
  return <details onMouseEnter={embedded ? undefined : (event) => { event.currentTarget.open = true; }} onMouseLeave={embedded ? undefined : (event) => { event.currentTarget.open = false; }} className="relative z-10 w-fit min-w-0 max-w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] text-[11px] text-[var(--text-secondary)] open:z-30">
    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-2 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] [&::-webkit-details-marker]:hidden">
      <span className="flex shrink-0 -space-x-1" aria-hidden="true">{pool.members.slice(0, 4).map((member) => {
        const icon = memberIcon(member.name);
        return <RewardIcon key={member.name} src={icon?.src} cost={icon?.cost} size={23} />;
      })}</span>
      <span className="min-w-0 break-words">{label}</span>
      <span className="rounded bg-[var(--bg-elevated)] px-1 font-semibold tabular-nums text-[var(--text-primary)]">{pool.total}</span>
    </summary>
    <div className={`rounded-md border border-[var(--border-strong)] bg-[var(--bg-page)] p-3 ${embedded ? "m-1" : "absolute right-0 top-full z-50 mt-1 w-[min(22rem,calc(100vw-2rem))]"}`}>
      <p className="mb-2 font-semibold text-[var(--text-primary)]">{label}</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">{pool.members.map((member) => {
        const icon = memberIcon(member.name);
        return <span key={member.name} className="flex min-w-0 items-center gap-1.5 text-[var(--text-secondary)]">
          <RewardIcon src={icon?.src} cost={icon?.cost} size={25} />
          <span className="min-w-0 break-words">{member.name}{pool.kind === 'emblem' && isEn ? ' Emblem' : ''}{member.copies ? ` ×${member.copies}` : ''}</span>
        </span>;
      })}</div>
      {pool.members.length < pool.total && <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-muted)]">{isEn ? `${pool.total - pool.members.length} champions are unidentified in the source.` : `Còn ${pool.total - pool.members.length} tướng chưa xác định từ ảnh nguồn.`}</p>}
    </div>
  </details>;
}

export function Set19RewardsTab({ items, champions, section }: {
  items: StaticEntity[];
  champions: StaticEntity[];
  section?: 'traits' | 'augments';
}) {
  const { language } = usePreferences();
  const [selectedCategory, setCategory] = useState<'traits' | 'augments' | 'encounters' | 'disconnected'>('traits');
  const category = section ?? selectedCategory;
  const [augmentId, setAugmentId] = useState<string>(SET19_AUGMENT_REWARDS[0].id);
  const [cheatTier, setCheatTier] = useState<'Bạc' | 'Vàng' | 'Kim cương'>('Bạc');
  const [stage, setStage] = useState(0);
  const [selectedId, setSelectedId] = useState<(typeof SET19_REWARD_TABLES)[number]['id']>('hyperpop');
  const table = SET19_REWARD_TABLES.find((entry) => entry.id === selectedId) ?? SET19_REWARD_TABLES[0];
  const groups = table.groups.length === 1 && (table.id === 'hyperpop' || table.id === 'miss-fortune')
    ? [
        { ...table.groups[0], rows: table.groups[0].rows.slice(0, Math.ceil(table.groups[0].rows.length / 2)) },
        { ...table.groups[0], rows: table.groups[0].rows.slice(Math.ceil(table.groups[0].rows.length / 2)) },
      ]
    : table.groups;
  const iconByName = useMemo(() => {
    const icons = new Map(Object.values(TFT_ALL_ITEMS).filter((item) => item.icon_url).map((item) => [item.name.toLowerCase(), item.icon_url]));
    TFT_BASE_COMPONENTS.forEach((item) => icons.set(item.name.toLowerCase(), item.iconUrl));
    items.forEach((item) => {
      if (item.icon_url && /\.png(?:\?|$)/i.test(item.icon_url)) {
        icons.set(item.name.toLowerCase(), item.icon_url);
        if (item.name_en) icons.set(item.name_en.toLowerCase(), item.icon_url);
      }
    });
    return icons;
  }, [items]);
  const championIcons = useMemo(() => {
    const icons = new Map<string, ChampionVisual>(SET19_CHAMPIONS.map((champion) => [champion.name.toLowerCase(), { src: getSet19UnitArt(champion.id) ?? champion.icon, cost: champion.cost }]));
    champions.forEach((champion) => {
      if (champion.set_id === 'TFT19' && champion.icon_url) icons.set(champion.name.toLowerCase(), { src: champion.icon_url, cost: champion.cost });
    });
    return icons;
  }, [champions]);
  const headerChampion = championIcons.get(table.id.replaceAll('-', ' '));
  const rewardIcon = (reward: string) => {
    const plain = reward.replace(/^\d+\s+/, '');
    const normalized = plain.toLowerCase();
    const champion = championIcons.get(normalized.replace(/\s+3 sao$/, '').replace('akali (true damage)', 'akali true damage').replace('akali (k/da)', 'akali k/da'));
    const asset = REWARD_ASSETS.find(([pattern]) => pattern.test(reward) || pattern.test(plain))?.[1];
    const emblem = normalized === 'ấn true damage' ? '/emblem/true-damage.png' : normalized === 'ấn beach pop' ? '/emblem/beach-pop.png' : undefined;
    const knownItem = ({ 'vô cực lực': 'tam luyện kiếm', 'nghịch lý zhonya': 'lưỡng cực zhonya', 'chùy phản kích': 'chùy đoản côn' } as Record<string, string>)[normalized];
    return { src: asset ? `/rewards/${asset}.png` : emblem ?? champion?.src ?? iconByName.get(normalized) ?? (knownItem && iconByName.get(knownItem)), cost: champion?.cost };
  };
  const isEn = language === 'en';
  const englishItems = useMemo(() => new Map(items.filter((item) => item.name_en).map((item) => [item.name.toLowerCase(), item.name_en])), [items]);
  const rewardLabel = (value: string) => {
    if (!isEn) return value;
    const quantity = /^(\d+) (.+)$/.exec(value);
    const itemName = englishItems.get((quantity?.[2] ?? value).toLowerCase());
    return itemName ? `${quantity ? quantity[1] + ' ' : ''}${itemName}` : rewardTextEn(value);
  };
  const selectedAugment = SET19_AUGMENT_REWARDS.find((entry) => entry.id === augmentId) ?? SET19_AUGMENT_REWARDS[0];
  const hasStagePicker = ['booster-pack', 'booster-box', 'expected-unexpectedness', 'reunion-show'].includes(selectedAugment.id);
  const augmentGroups = hasStagePicker ? selectedAugment.groups.slice(stage, stage + 1) : selectedAugment.groups;
  const renderAugmentReward = (reward: string) => {
    const goldOrChampion = /^(\d+) vàng hoặc tướng (\d+) vàng$/i.exec(reward);
    if (goldOrChampion) return <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]"><RewardIcon src="/rewards/gold.png" size={40}/>{goldOrChampion[1]} vàng <span className="text-[var(--text-muted)]">{isEn ? 'or' : 'hoặc'}</span><RewardIcon src={`/rewards/${goldOrChampion[2]}-cost.png`} cost={Number(goldOrChampion[2])} size={40}/>tướng {goldOrChampion[2]} vàng</span>;
    const pair = /^(.*?) · (.*?)$/.exec(reward);
    const pairedChampion = pair && SET19_CHAMPIONS.find((champion) => champion.name === pair[1]);
    if (pair && pairedChampion) {
      const trait = pairedChampion.traitsEn[pairedChampion.traits.indexOf(pair[2])] ?? pair[2];
      const emblemName = trait.toLowerCase().replace('heartsteel', 'heart-steel').replace('k/da', 'kda').replaceAll(' ', '-');
      const emblem = SET19_EMBLEMS.find((item) => item.nameEn.toLowerCase() === `${trait.toLowerCase()} emblem`);
      const emblemLabel = isEn ? `${trait} Emblem` : `Ấn ${pair[2]}`;
      const championName = isEn ? pairedChampion.nameEn : pairedChampion.name;
      const subtitle = isEn ? emblem?.descriptionEn ?? `The holder gains ${trait}.` : emblem?.descriptionVi ?? `Người mang nhận thêm tộc/hệ ${pair[2]}.`;
      return <span className="inline-flex items-center gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]"><EntityTrigger type="unit" id={pairedChampion.id} ariaLabel={championName}><RewardIcon src={getSet19UnitArt(pairedChampion.id) ?? pairedChampion.icon} cost={pairedChampion.cost} size={40}/></EntityTrigger><EntityTrigger type="info" id={emblem?.id ?? pair[2]} infoData={{ id: emblem?.id ?? pair[2], title: emblemLabel, subtitle, rows: !isEn && emblem ? [{ label: 'Công thức', value: emblem.recipeVi.join(' + ') }] : [] }} ariaLabel={emblemLabel}><RewardIcon src={`/emblem/${emblemName}.png`} size={40}/></EntityTrigger><span>{championName}<br/><span className="text-[var(--text-muted)]">{emblemLabel}</span></span></span>;
    }
    const alternative = /^(\d+ )?tướng (\d(?:, \d)+) vàng(?: (\d) sao)?$/i.exec(reward);
    if (alternative) return <span className="inline-flex flex-wrap items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]"><span>{alternative[1] ?? ''}tướng</span>{alternative[2].split(', ').map((cost, index) => <span key={`${cost}-${index}`} className="inline-flex items-center gap-1">{index > 0 && <span className="text-[var(--text-muted)]">{['reunion-show', 'high-rolling'].includes(selectedAugment.id) ? 'hoặc' : '·'}</span>}<RewardIcon src={`/rewards/${cost}-cost.png`} cost={Number(cost)} size={40}/><span>{cost} vàng</span></span>)}{alternative[3] && <span>{alternative[3]} {isEn ? 'stars' : 'sao'}</span>}</span>;
    const icon = rewardIcon(reward);
    const isHealth = /máu/i.test(reward) && !/^\+/.test(reward);
    if (/^\+.*máu/i.test(reward)) icon.src = '/rewards/health.png';
    const quantity = /^(\d+) ấn ngẫu nhiên$/i.exec(reward)?.[1];
    return <span className="inline-flex min-w-0 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1 text-[var(--text-secondary)]">{(isHealth || icon.src) && <span className="relative shrink-0">{isHealth ? <Heart aria-hidden="true" fill="#e5484d" stroke="#f87171" className="h-10 w-10 p-1"/> : <RewardIcon src={icon.src} cost={icon.cost} size={40} />}{quantity && <span className="absolute -bottom-1 -right-1 rounded bg-[var(--bg-page)] px-0.5 text-[10px] font-bold">×{quantity}</span>}</span>}<span className="break-words">{isEn ? augmentTextEn(reward) : reward}</span></span>;
  };

  return (
    <section aria-label={isEn ? 'Reward odds' : 'Tỉ lệ phần thưởng'} className="space-y-3">
      {!section && <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] pb-2" role="group" aria-label="Nhóm phần thưởng">
        <button type="button" onClick={() => setCategory('traits')} aria-pressed={category === 'traits'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'traits' ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Traits & champions' : 'Tộc hệ & tướng'}</button>
        <button type="button" onClick={() => setCategory('augments')} aria-pressed={category === 'augments'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'augments' ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? '20 augments' : '20 lõi'}</button>
        <button type="button" onClick={() => setCategory('encounters')} aria-pressed={category === 'encounters'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'encounters' ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Encounters' : 'Sự kiện'}</button>
        <button type="button" onClick={() => setCategory('disconnected')} aria-pressed={category === 'disconnected'} className={`rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${category === 'disconnected' ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? 'Disconnected' : 'Kết nối gián đoạn'}</button>
      </div>}
      {category === 'disconnected' ? <Set19DisconnectedMap champions={champions} /> : category === 'encounters' ? <Set19Encounters /> : category === 'augments' ? <div className="space-y-3">
        <div className={section ? 'floating-reward-picker grid gap-1.5' : 'grid grid-cols-2 gap-1.5 lg:grid-cols-4'} role="group" aria-label={isEn ? 'Choose an augment' : 'Chọn lõi'}>
          {SET19_AUGMENT_REWARDS.map((entry) => <button key={entry.id} type="button" aria-pressed={augmentId === entry.id} onClick={() => { setAugmentId(entry.id); setStage(0); }} className={`flex min-h-16 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-sm font-semibold leading-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${augmentId === entry.id ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}><Image src={`/arguments/${({ 'stats-on-stats': 'tons-of-stats', 'bundle-o-shrooms': "Bundle-o'-Shrooms", 'magic-roll': 'Magic-roll', 'cheat-code': 'cheat-code', 'slightly-magic-roll': 'slightly-magic-roll', 'reunion-show': 'Reunion-Show', 'booster-pack': 'Booster-Pack', 'booster-box': 'Booster-Box', 'backline-blueprint': 'Backline Blueprint' } as Record<string,string>)[entry.id] ?? entry.titleEn.replaceAll(' ', '-')}.png`} alt="" width={40} height={40} unoptimized className="h-10 w-10 shrink-0 object-contain"/><span>{isEn ? entry.titleEn : entry.titleVi}</span></button>)}
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-subtle)] px-3 py-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">{selectedAugment.id === 'reunion-show' && <Image src={`/arguments/${stage === 1 ? 'Reunion-Show-II' : 'Reunion-Show'}.png`} alt="" width={40} height={40} unoptimized className="h-10 w-10 object-contain"/>}{selectedAugment.id === 'reunion-show' && stage === 1 ? (isEn ? 'Reunion Show II' : 'Chương Trình Đoàn Tụ II') : (isEn ? selectedAugment.titleEn : selectedAugment.titleVi)}</h2>
            <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">{isEn ? SET19_AUGMENT_ENGLISH[selectedAugment.id]?.description ?? selectedAugment.descriptionEn : selectedAugment.descriptionVi}</p>
            {(isEn ? SET19_AUGMENT_ENGLISH[selectedAugment.id]?.notes ?? selectedAugment.notesEn : selectedAugment.notesVi)?.map((note) => <p key={note} className="mt-1 text-[11px] leading-4 text-[var(--text-muted)]">{note}</p>)}
          </div>
          {selectedAugment.id === 'cheat-code' && <div className="flex gap-1 border-b border-[var(--border-subtle)] px-3 py-2" role="group" aria-label="Bậc lõi Cheat Code">
            {(['Bạc', 'Vàng', 'Kim cương'] as const).map((tier) => <button key={tier} type="button" aria-pressed={cheatTier === tier} onClick={() => setCheatTier(tier)} className={`rounded px-2.5 py-1 text-[11px] font-semibold ${cheatTier === tier ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? augmentTextEn(tier) : tier}</button>)}
          </div>}
          {hasStagePicker && <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] px-3 py-2" role="group" aria-label="Chọn giai đoạn">
            {selectedAugment.groups.map((group, index) => <button key={group.titleVi} type="button" aria-pressed={stage === index} onClick={() => setStage(index)} className={`rounded px-3 py-1.5 text-xs font-semibold ${stage === index ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'}`}>{isEn ? group.titleEn ?? augmentTextEn(group.titleVi) : group.titleVi}</button>)}
          </div>}
          {selectedAugment.id === 'hard-commit' && <HardCommitTable />}
          <div className={`grid gap-px bg-[var(--border-subtle)] ${['call-to-chaos', 'magic-roll'].includes(selectedAugment.id) || augmentGroups.length > 1 && !hasStagePicker ? 'lg:grid-cols-2' : ''}`}>
            {augmentGroups.map((group) => <div key={group.titleVi} className={`min-w-0 bg-[var(--bg-surface)] ${selectedAugment.id === 'call-to-chaos' && augmentGroups.length === 1 ? (section ? 'floating-reward-wide' : 'lg:col-span-2') : ''}`}>
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"><h3 className="text-xs font-semibold text-[var(--text-primary)]">{isEn ? group.titleEn ?? augmentTextEn(group.titleVi) : group.titleVi}</h3>{group.subtitleVi && <p className="text-[11px] text-[var(--text-muted)]">{isEn ? group.subtitleEn ?? augmentTextEn(group.subtitleVi) : group.subtitleVi}</p>}</div>
              <div className={`divide-y divide-[var(--border-subtle)] ${selectedAugment.id === 'call-to-chaos' ? 'lg:grid lg:grid-cols-2' : ''}`}>{group.rows.filter((row) => selectedAugment.id !== 'cheat-code' || row.label === cheatTier).map((row, index) => <div key={`${row.label}-${index}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2 px-3 py-2 text-xs leading-5 sm:grid-cols-[5rem_minmax(0,1fr)]"><span className="self-center font-semibold tabular-nums text-[var(--accent-primary)]">{selectedAugment.id === 'cheat-code' ? '' : row.chance ?? (isEn ? row.labelEn ?? augmentTextEn(row.label) : row.label)}</span><div className="flex min-w-0 flex-wrap items-center gap-2">{row.rewards.map((reward, rewardIndex) => <span key={`${reward}-${rewardIndex}`} className="inline-flex items-center gap-2">{rewardIndex > 0 && ['reunion-show', 'high-rolling'].includes(selectedAugment.id) && /tướng/i.test(reward) && /tướng/i.test(row.rewards[rewardIndex - 1]) && <span className="text-[var(--text-muted)]">{isEn ? 'or' : 'hoặc'}</span>}{renderAugmentReward(reward)}</span>)}</div></div>)}</div>
            </div>)}
          </div>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">{isEn ? 'Source: Set 19 augment screenshots. Odds may change with each patch.' : 'Nguồn: ảnh bảng lõi Mùa 19 bạn cung cấp. Tỉ lệ là dữ liệu tham khảo theo bản chụp, có thể thay đổi qua bản vá.'}</p>
      </div> : <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={isEn ? 'Reward type' : 'Loại phần thưởng'}>
        {SET19_REWARD_TABLES.map((entry) => (
          <button key={entry.id} type="button" aria-pressed={selectedId === entry.id} onClick={() => setSelectedId(entry.id)} className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${selectedId === entry.id ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>
            {entry.id === 'seraphine' ? 'Seraphine' : entry.id === 'miss-fortune' ? 'Miss Fortune' : entry.id === 'ionic-spark' ? 'Ionic Spark' : entry.id === 'true-damage' ? 'True Damage' : entry.id === 'twisted-fate' ? 'Twisted Fate' : 'Hyperpop'}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-start gap-2.5">
            <RewardIcon src={HEADER_ICONS[table.id] ?? headerChampion?.src} cost={headerChampion?.cost} size={32} />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{isEn && table.id !== 'seraphine' ? rewardTextEn(table.titleVi) : rewardLabel(table.titleVi)}</h2>
              <p className="mt-1 max-w-[80ch] text-xs leading-5 text-[var(--text-secondary)]">{rewardLabel(table.summaryVi)}</p>
            </div>
          </div>
          {table.notesVi && <ul className="mt-3 grid gap-x-5 gap-y-1 border-t border-[var(--border-subtle)] pt-2 text-[11px] leading-4 text-[var(--text-muted)] md:grid-cols-2">{table.notesVi.map((note) => <li key={note}>• {rewardLabel(note)}</li>)}</ul>}
        </div>

        <div className={section ? "floating-reward-groups grid gap-2" : "grid gap-2 lg:grid-cols-2 lg:items-start"}>
          {groups.map((group, groupIndex) => {
            const odds = table.id === 'twisted-fate' && group.titleVi === 'Tỷ lệ theo cấp';
            const plain = odds || (table.id === 'seraphine' && group.titleVi !== 'Thưởng khi nâng 3 sao');
            return <div key={`${group.titleVi}-${groupIndex}`} className={`min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${groups.length === 1 || odds || group.titleVi === 'Bài đặc biệt' ? (section ? 'floating-reward-wide' : 'lg:col-span-2') : ''}`}>
              <div className="rounded-t-lg border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                <h3 className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">{rewardLabel(group.titleVi)}</h3>
                {group.subtitleVi && <p className="text-[11px] text-[var(--text-muted)]">{rewardLabel(group.subtitleVi)}</p>}
              </div>
              {odds ? <div className="overflow-x-auto"><table className={`w-full text-left text-xs tabular-nums ${section ? "min-w-[16rem] [&_td]:px-1.5 [&_th]:px-1.5" : "min-w-[32rem]"}`}>
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]"><tr>{(isEn ? ['Level', '5 cards', '4 cards', '3 cards', '≤2 cards'] : ['Cấp', '5 lá', '4 lá', '3 lá', '≤2 lá']).map((head) => <th key={head} scope="col" className="px-3 py-2 font-medium">{head}</th>)}</tr></thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">{group.rows.map((row) => <tr key={row.label}>
                  <th scope="row" className="px-3 py-2 font-semibold text-[var(--text-primary)]">{rewardLabel(row.label)}</th>
                  {row.rewards[0].split(' / ').map((value, index) => <td key={index} className="px-3 py-2 text-[var(--text-secondary)]">{value}</td>)}
                </tr>)}</tbody>
              </table></div> : <div className="divide-y divide-[var(--border-subtle)]">
                {group.rows.map((row, index) => <div key={`${row.label}-${index}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 px-3 py-2 text-xs sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                  <span className={`self-center font-semibold tabular-nums ${row.chance ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'}`}>{row.chance ?? rewardLabel(row.label)}</span>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {row.rewards.map((reward, rewardIndex) => {
                      if (plain || /^(?:Baron Nashor,|Ashe,|Evelynn,|9 bản sao|1 \/ 1 \/ 100|Tân Binh ·|Siêu Sao ·)/.test(reward)) {
                        return <span key={`${reward}-${rewardIndex}`} className="text-[11px] leading-5 text-[var(--text-secondary)]">{rewardLabel(reward)}</span>;
                      }
                      const pool = SET19_REWARD_POOLS[reward];
                      if (pool) return <PoolReward key={`${reward}-${rewardIndex}`} label={rewardLabel(reward)} isEn={isEn} pool={pool} champions={championIcons} embedded={Boolean(section)} />;
                      const icon = rewardIcon(reward);
                      return <span key={`${reward}-${rewardIndex}`} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 py-1 text-[11px] leading-4 text-[var(--text-secondary)]">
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
        <p className="text-[11px] leading-4 text-[var(--text-muted)]">{isEn ? 'Source: user-provided Set 19 screenshots (Vietnamese). Reward odds are transcribed from the screenshots. In-game values may change across patches.' : 'Nguồn: ảnh Mùa 19 bạn cung cấp. Xác suất được chép từ ảnh tham khảo. Số liệu trong game có thể thay đổi theo từng bản cập nhật.'}</p>
      </div>
      </>}
    </section>
  );
}
