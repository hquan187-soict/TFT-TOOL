import Image from 'next/image';
import type { BoardObjectType, BoardUnit } from '@/types/tft';
import { ItemIcon } from '@/components/ui/ItemIcon';

const ROCK_ICON = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/266.png';

const DETAILS: Record<BoardObjectType, { vi: string; en: string; image?: string }> = {
  beach_instrument: { vi: 'Nhạc cụ', en: 'Instrument' },
  rakan_clone: { vi: 'Bản sao', en: 'Clone' },
  rock_statue: { vi: 'Tượng Rock', en: 'Rock Idol', image: ROCK_ICON },
  zzrot_voidling: { vi: 'Bọ Hư Không', en: 'Voidling', image: '/builder/bo-hu-khong.png' },
  dummy_standard: { vi: 'Hình nhân', en: 'Dummy', image: '/builder/hinh-nhan.png' },
  dummy_tower: { vi: 'The Tower', en: 'The Tower', image: '/builder/hinh-nhan-hoa.png' },
  dummy_sacrificial: { vi: 'Hiến tế', en: 'Sacrificial', image: '/builder/hinh-nhan.png' },
};

export function BoardObjectTile({ type, isEn, clone }: { type: BoardObjectType; isEn: boolean; clone?: BoardUnit | null }) {
  const detail = DETAILS[type];
  const image = type === 'rakan_clone' ? clone?.icon_url : detail.image;
  const label = isEn ? detail.en : detail.vi;
  return (
    <div className="absolute inset-0" title={label} aria-label={label}>
      <div className="absolute inset-0 overflow-hidden bg-[var(--bg-slot)]" style={{ clipPath: 'polygon(50% 4.5%, 94% 27.2%, 94% 72.8%, 50% 95.5%, 6% 72.8%, 6% 27.2%)' }}>
        {image ? <Image src={image} alt={label} width={54} height={62} unoptimized className={`h-full w-full object-cover ${type === 'rakan_clone' ? 'opacity-50' : ''}`} /> : (
          <svg viewBox="0 0 56 64" className="h-full w-full p-2 text-[var(--accent-primary)]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 24h10l16-9v34l-16-9H10zM36 22h6v20h-6M18 40l-3 13h9l3-13" />
          </svg>
        )}
        {type === 'dummy_sacrificial' && <div className="absolute inset-0 bg-red-700/25" />}
      </div>
      <svg viewBox="0 0 56 64" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true"><polygon points="28,1.8 53.5,16.4 53.5,47.6 28,62.2 2.5,47.6 2.5,16.4" fill="none" stroke={type === 'rakan_clone' ? 'var(--cost-7)' : 'var(--accent-primary)'} strokeWidth="2.8" /></svg>
      <span className="pointer-events-none absolute inset-x-0 bottom-2 z-10 bg-[var(--bg-surface)]/90 px-0.5 text-center text-[7px] font-bold leading-tight text-[var(--text-primary)]">{label}</span>
      {type === 'rakan_clone' && clone && clone.items.length > 0 && <div className="pointer-events-none absolute -bottom-1 left-1/2 z-20 flex -translate-x-1/2 gap-0.5">{clone.items.slice(0, 3).map((item, index) => <ItemIcon key={`${item}-${index}`} item={item} size={15} showTooltip={false} />)}</div>}
    </div>
  );
}
