'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Gift } from 'lucide-react';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { SET19_REWARD_POOLS, SET19_REWARD_TABLES, Set19RewardPool } from '@/lib/data/set19-reward-tables';
import { TFT_ALL_ITEMS, TFT_BASE_COMPONENTS } from '@/lib/items';
import { getCostBorderColor } from '@/lib/utils';
import { StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';

const HEADER_ICONS: Record<string, string> = {
  hyperpop: '/rewards/hyperpop.png',
  'true-damage': '/rewards/true-damage.png',
  'ionic-spark': '/rewards/ionic-spark.png',
  seraphine: '/rewards/seraphine.png',
  'miss-fortune': '/rewards/miss%20fortune.png',
};

const REWARD_ASSETS: readonly [RegExp, string][] = [
  [/^\d+(?:[.,]\d+)? vàng$/i, 'gold'],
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

function RewardIcon({ src, cost, size = 22 }: { src?: string; cost?: number; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <Image src={src} alt="" width={size} height={size} unoptimized onError={() => setFailed(true)}
      className="shrink-0 rounded-[4px] border object-cover"
      style={{ width: size, height: size, borderColor: cost ? getCostBorderColor(cost) : 'var(--border-subtle)' }} />;
  }
  return <Gift aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />;
}

function PoolReward({ label, pool, champions }: { label: string; pool: Set19RewardPool; champions: Map<string, ChampionVisual> }) {
  const memberIcon = (name: string) => pool.kind === 'emblem'
    ? { src: `/emblem/${name.toLowerCase()}.png`, cost: undefined }
    : champions.get(name.toLowerCase());
  return <details onMouseEnter={(event) => { event.currentTarget.open = true; }} onMouseLeave={(event) => { event.currentTarget.open = false; }} className="relative z-10 w-fit min-w-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] text-[11px] text-[var(--text-secondary)] open:z-30">
    <summary className="flex cursor-pointer list-none items-center gap-2 px-2 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] [&::-webkit-details-marker]:hidden">
      <span className="flex shrink-0 -space-x-1" aria-hidden="true">{pool.members.slice(0, 4).map((member) => {
        const icon = memberIcon(member.name);
        return <RewardIcon key={member.name} src={icon?.src} cost={icon?.cost} size={23} />;
      })}</span>
      <span className="min-w-0 break-words">{label}</span>
      <span className="rounded bg-[var(--bg-elevated)] px-1 font-semibold tabular-nums text-[var(--text-primary)]">{pool.total}</span>
    </summary>
    <div className="absolute right-0 top-full z-50 mt-1 w-[min(22rem,calc(100vw-2rem))] rounded-md border border-[var(--border-strong)] bg-[var(--bg-page)] p-3 shadow-xl">
      <p className="mb-2 font-semibold text-[var(--text-primary)]">{label}</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">{pool.members.map((member) => {
        const icon = memberIcon(member.name);
        return <span key={member.name} className="flex min-w-0 items-center gap-1.5 text-[var(--text-secondary)]">
          <RewardIcon src={icon?.src} cost={icon?.cost} size={25} />
          <span className="min-w-0 break-words">{member.name}{pool.kind === 'emblem' ? ' Emblem' : ''}{member.copies ? ` ×${member.copies}` : ''}</span>
        </span>;
      })}</div>
      {pool.members.length < pool.total && <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-muted)]">Còn {pool.total - pool.members.length} tướng chưa xác định từ ảnh nguồn.</p>}
    </div>
  </details>;
}

export function Set19RewardsTab({ items, champions }: { items: StaticEntity[]; champions: StaticEntity[] }) {
  const { language } = usePreferences();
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
    const icons = new Map<string, ChampionVisual>(SET19_CHAMPIONS.map((champion) => [champion.name.toLowerCase(), { src: champion.icon, cost: champion.cost }]));
    champions.forEach((champion) => {
      if (champion.set_id === 'TFT19' && champion.icon_url) icons.set(champion.name.toLowerCase(), { src: champion.icon_url, cost: champion.cost });
    });
    return icons;
  }, [champions]);
  const rewardIcon = (reward: string) => {
    const plain = reward.replace(/^\d+\s+/, '');
    const normalized = plain.toLowerCase();
    const champion = championIcons.get(normalized.replace(/\s+3 sao$/, '').replace('akali (true damage)', 'akali true damage'));
    const asset = REWARD_ASSETS.find(([pattern]) => pattern.test(reward) || pattern.test(plain))?.[1];
    const emblem = normalized === 'ấn true damage' ? '/emblem/true-damage.png' : normalized === 'ấn beach pop' ? '/emblem/beach-pop.png' : undefined;
    return { src: asset ? `/rewards/${asset}.png` : emblem ?? champion?.src ?? iconByName.get(normalized), cost: champion?.cost };
  };
  const isEn = language === 'en';

  return (
    <section aria-label={isEn ? 'Reward odds' : 'Tỉ lệ phần thưởng'} className="space-y-3">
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
            <RewardIcon src={HEADER_ICONS[table.id] ?? championIcons.get('twisted fate')?.src} cost={table.id === 'twisted-fate' ? championIcons.get('twisted fate')?.cost : undefined} size={32} />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{table.titleVi}</h2>
              <p className="mt-1 max-w-[80ch] text-xs leading-5 text-[var(--text-secondary)]">{table.summaryVi}</p>
            </div>
          </div>
          {table.notesVi && <ul className="mt-3 grid gap-x-5 gap-y-1 border-t border-[var(--border-subtle)] pt-2 text-[11px] leading-4 text-[var(--text-muted)] md:grid-cols-2">{table.notesVi.map((note) => <li key={note}>• {note}</li>)}</ul>}
        </div>

        <div className="grid gap-2 lg:grid-cols-2 lg:items-start">
          {groups.map((group, groupIndex) => {
            const odds = table.id === 'twisted-fate' && group.titleVi === 'Tỷ lệ theo cấp';
            const plain = odds || (table.id === 'seraphine' && group.titleVi !== 'Thưởng khi nâng 3 sao');
            return <div key={`${group.titleVi}-${groupIndex}`} className={`min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${groups.length === 1 || odds || group.titleVi === 'Bài đặc biệt' ? 'lg:col-span-2' : ''}`}>
              <div className="rounded-t-lg border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                <h3 className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">{group.titleVi}</h3>
                {group.subtitleVi && <p className="text-[11px] text-[var(--text-muted)]">{group.subtitleVi}</p>}
              </div>
              {odds ? <div className="overflow-x-auto"><table className="w-full min-w-[32rem] text-left text-xs tabular-nums">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]"><tr>{['Cấp', '5 lá', '4 lá', '3 lá', '≤2 lá'].map((head) => <th key={head} scope="col" className="px-3 py-2 font-medium">{head}</th>)}</tr></thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">{group.rows.map((row) => <tr key={row.label}>
                  <th scope="row" className="px-3 py-2 font-semibold text-[var(--text-primary)]">{row.label}</th>
                  {row.rewards[0].split(' / ').map((value, index) => <td key={index} className="px-3 py-2 text-[var(--text-secondary)]">{value}</td>)}
                </tr>)}</tbody>
              </table></div> : <div className="divide-y divide-[var(--border-subtle)]">
                {group.rows.map((row, index) => <div key={`${row.label}-${index}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 px-3 py-2 text-xs sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                  <span className={`self-center font-semibold tabular-nums ${row.chance ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'}`}>{row.chance ?? row.label}</span>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {row.rewards.map((reward, rewardIndex) => {
                      if (plain || /^(?:Baron Nashor,|Ashe,|Evelynn,|9 bản sao|1 \/ 1 \/ 100|Tân Binh ·|Siêu Sao ·)/.test(reward)) {
                        return <span key={`${reward}-${rewardIndex}`} className="text-[11px] leading-5 text-[var(--text-secondary)]">{reward}</span>;
                      }
                      const pool = SET19_REWARD_POOLS[reward];
                      if (pool) return <PoolReward key={`${reward}-${rewardIndex}`} label={reward} pool={pool} champions={championIcons} />;
                      const icon = rewardIcon(reward);
                      return <span key={`${reward}-${rewardIndex}`} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 py-1 text-[11px] leading-4 text-[var(--text-secondary)]">
                        <RewardIcon src={icon.src} cost={icon.cost} />
                        <span className="min-w-0 break-words">{reward}</span>
                      </span>;
                    })}
                  </div>
                </div>)}
              </div>}
            </div>;
          })}
        </div>
        <p className="text-[11px] leading-4 text-[var(--text-muted)]">{isEn ? 'Source: user-provided Set 19 screenshots (Vietnamese). Snapshot values may change with PBE patches; reward odds are shown exactly as supplied.' : 'Nguồn: ảnh Mùa 19 bạn cung cấp. Số liệu là bản tham khảo và có thể đổi theo bản PBE; xác suất hiển thị đúng theo ảnh.'}</p>
      </div>
    </section>
  );
}
