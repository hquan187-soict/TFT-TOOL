'use client';

import { useState } from 'react';
import Image from 'next/image';
import { usePreferences } from '@/context/PreferencesContext';

const encounters = [
  { id: 'gold', en: 'Gold Subscription', vi: 'Đăng Ký Vàng', descriptionEn: 'Each stage grants the same random amount of gold to every player.', descriptionVi: 'Mỗi giai đoạn, mọi người chơi nhận cùng một lượng vàng ngẫu nhiên.' },
  { id: 'reroll', en: 'Reroll Subscription', vi: 'Đăng Ký Đổi Cửa Hàng', descriptionEn: 'Gain free Shop rerolls at the start of each stage.', descriptionVi: 'Nhận lượt đổi Cửa Hàng miễn phí khi bắt đầu mỗi giai đoạn.' },
  { id: 'beat', en: 'Beat Drop', vi: 'Thả Nhịp', descriptionEn: 'At 40 Tactician Health, receive one loot orb. The bundle is shared by everyone who receives it.', descriptionVi: 'Khi còn 40 Máu Linh Thú, nhận một cầu phần thưởng. Mọi người nhận cầu đều được cùng một gói.' },
  { id: 'scuttle', en: 'Scuttle Party', vi: 'Tiệc Cua', descriptionEn: 'Neutral combat rounds are replaced by crabs that drop extra loot.', descriptionVi: 'Các vòng đấu quái được thay bằng cua, rơi thêm phần thưởng.' },
] as const;

const beatHigh = [
  ['30%', '40 Gold', '40 vàng'], ['15%', "2 Thief's Gloves", '2 Găng Đạo Tặc'], ['15%', '2 Completed Item Anvils + 4 Gold', '2 Gói Trang Bị Hoàn Chỉnh + 4 vàng'],
  ['15%', '2 Component Anvils + 17 Gold', '2 Gói Trang Bị Thành Phần + 17 vàng'], ['10%', '20 Gold + 2 five-cost champions', '20 vàng + 2 tướng 5 vàng'],
  ['5%', 'Random Radiant Item + 5 Gold', 'Trang bị Ánh Sáng ngẫu nhiên + 5 vàng'], ['5%', "Tactician's Crown + 5 Gold", 'Vương Miện Chiến Thuật + 5 vàng'],
  ['5%', "Radiant Thief's Gloves + 3 Gold", 'Găng Đạo Tặc Ánh Sáng + 3 vàng'],
] as const;
const beatStandard = [
  ['20%', '25 Gold', '25 vàng'], ['15%', "Thief's Gloves + 5 Gold", 'Găng Đạo Tặc + 5 vàng'], ['15%', '2 Component Anvils + 3 Gold', '2 Gói Trang Bị Thành Phần + 3 vàng'],
  ['10%', 'Spatula + 10 Gold', 'Xẻng Vàng + 10 vàng'], ['10%', 'Frying Pan + 10 Gold', 'Chảo Vàng + 10 vàng'], ['10%', 'Completed Item Anvil + Component Anvil', 'Gói Trang Bị Hoàn Chỉnh + Gói Trang Bị Thành Phần'],
  ['10%', '4 four-cost champions + 4 Gold', '4 tướng 4 vàng + 4 vàng'], ['10%', '10 Gold + 2 five-cost champions', '10 vàng + 2 tướng 5 vàng'],
] as const;
const scuttle = [
  ['1-2', '2 Gold', '2 vàng'], ['1-3', '3 Gold', '3 vàng'], ['1-4', '4 Gold', '4 vàng'], ['2-7', '3 Gold', '3 vàng'], ['3-7', '5 Gold', '5 vàng'],
  ['4-7', '5 Gold', '5 vàng'], ['5-7', 'Completed Item Anvil', 'Gói Trang Bị Hoàn Chỉnh'], ['6-7', 'Completed Item Anvil', 'Gói Trang Bị Hoàn Chỉnh'],
  ['7-7', 'Completed Item Anvil', 'Gói Trang Bị Hoàn Chỉnh'], ['8-7', 'Completed Item Anvil', 'Gói Trang Bị Hoàn Chỉnh'],
] as const;

export function Set19Encounters() {
  const { language } = usePreferences();
  const en = language === 'en';
  const [selected, setSelected] = useState<(typeof encounters)[number]['id']>('gold');
  const current = encounters.find((entry) => entry.id === selected) ?? encounters[0];
  const icon = (part: string) => {
    const asset = /Completed Item Anvil/.test(part) ? 'completed-item-anvil' : /Component Anvil/.test(part) ? 'component-anvil' : /Radiant Thief/.test(part) ? '' : /Thief's Gloves/.test(part) ? '' : /Radiant Item/.test(part) ? 'random-radiant-item' : /five-cost champions/.test(part) ? '5-cost' : /four-cost champions/.test(part) ? '4-cost' : /Frying Pan/.test(part) ? '' : /Spatula/.test(part) ? '' : /Gold/.test(part) ? 'gold' : '';
    return asset ? <Image src={`/rewards/${asset}.png`} alt="" width={36} height={36} unoptimized className="h-9 w-9 shrink-0 rounded border border-[var(--border-subtle)] object-cover"/> : null;
  };
  const table = (rows: readonly (readonly [string, string, string])[]) => (
    <table className="w-full table-fixed text-left text-xs">
      <tbody className="divide-y divide-hairline">
        {rows.map(([chance, english, vietnamese]) => (
          <tr key={`${chance}-${english}`}>
            <th scope="row" className="w-14 px-2 py-2 font-semibold tabular-nums text-primary-text sm:w-20 sm:px-3">
              {chance}
            </th>
            <td className="px-2 py-2 text-on-surface sm:px-3">
              <span className="flex flex-wrap items-center gap-2">
                {english.split(' + ').map((part, index) => (
                  <span key={index} className="inline-flex max-w-full items-center gap-1">
                    {icon(part)}
                    <span className="min-w-0 break-words">{en ? part : vietnamese.split(' + ')[index]}</span>
                  </span>
                ))}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4" role="group" aria-label={en ? 'Choose encounter' : 'Chọn sự kiện'}>{encounters.map((entry) => <button key={entry.id} type="button" aria-pressed={selected === entry.id} onClick={() => setSelected(entry.id)} className={`min-h-14 rounded-md border px-3 py-2 text-left text-sm font-semibold ${selected === entry.id ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{en ? entry.en : entry.vi}</button>)}</div>
    <section className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"><div className="border-b border-[var(--border-subtle)] p-3"><h2 className="text-base font-semibold text-[var(--text-primary)]">{en ? current.en : current.vi}</h2><p className="mt-1 text-xs text-[var(--text-secondary)]">{en ? current.descriptionEn : current.descriptionVi}</p></div>
      {selected === 'gold' && <div><table className="w-full table-fixed text-left text-xs"><thead className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"><tr>{[en ? 'Chance' : 'Tỉ lệ', ...[2, 4, 6].map(stage => `${en ? 'Stage' : 'Giai đoạn'} ${stage}`)].map(label => <th key={label} scope="col" className="px-2 py-2 sm:px-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-[var(--border-subtle)]">{[[15,1,2,3],[35,2,4,6],[25,4,8,12],[23,6,12,18],[2,16,32,48]].map(([chance,a,b,c]) => <tr key={chance}><th scope="row" className="px-2 py-2 sm:px-3 tabular-nums text-[var(--accent-primary)]">{chance}%</th>{[a,b,c].map((gold,i) => <td key={i} className="px-2 py-2 sm:px-3 tabular-nums text-[var(--text-primary)]">{gold}{en ? ' Gold' : ' vàng'}</td>)}</tr>)}</tbody></table></div>}
      {selected === 'reroll' && <div className="grid grid-cols-3 gap-px bg-[var(--border-subtle)] sm:grid-cols-6">{[2,3,4,5,6,7].map(stage => <div key={stage} className="bg-[var(--bg-surface)] p-3 text-center"><div className="text-xs text-[var(--text-muted)]">{en ? 'Stage' : 'Giai đoạn'} {stage}</div><div className="mt-1 text-lg font-semibold tabular-nums text-[var(--text-primary)]">{stage+2}</div></div>)}</div>}
      {selected === 'beat' && <div className="grid gap-px bg-[var(--border-subtle)] lg:grid-cols-2">{([[en ? 'High Quality · 18%' : 'Chất lượng cao · 18%', beatHigh],[en ? 'Standard · 82%' : 'Thông thường · 82%', beatStandard]] as const).map(([title,rows]) => <div key={title} className="bg-[var(--bg-surface)]"><h3 className="bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">{title}</h3>{table(rows)}</div>)}</div>}
      {selected === 'scuttle' && <div className="grid gap-px bg-[var(--border-subtle)] lg:grid-cols-2">{[scuttle.slice(0,5),scuttle.slice(5)].map((rows,index) => <div key={index} className="bg-[var(--bg-surface)]"><div className="bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">{en ? 'Round · Extra loot' : 'Vòng · Quà thêm'}</div>{table(rows)}</div>)}</div>}
    </section>
    <p className="text-[11px] text-[var(--text-muted)]">{en ? 'Source: user-provided Set 19 screenshots. Values may change by patch.' : 'Nguồn: ảnh Mùa 19 bạn cung cấp. Số liệu có thể đổi theo bản vá.'}</p>
  </div>;
}
