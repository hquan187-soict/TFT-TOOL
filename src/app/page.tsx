import React from 'react';
import { CompCard } from '@/components/meta/CompCard';
import { MetaComp } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import {
  Trophy,
  Flame,
  Search,
  Activity,
  Filter,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const revalidate = 300; // Edge ISR: Cache for 5 minutes (zero-cost high traffic)

const FALLBACK_COMPS: MetaComp[] = [
  {
    comp_signature: 'corki-rumble-gangplank-vi',
    set_id: 'TFT18',
    patch: '14.23',
    custom_name: 'Tái Chế Corki Carry Siêu Cấp',
    tier_override: 'S',
    is_pinned: true,
    avg_placement: 3.82,
    top4_rate: 61.4,
    win_rate: 18.2,
    games_count: 1420,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'Corki',
        name: 'Corki',
        cost: 4,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_corki/hud/tft13_corki_square.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_infinityedge.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_lastwhisper.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_spearofshojin.png',
        ],
      },
      {
        champion_id: 'Rumble',
        name: 'Rumble',
        cost: 5,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_rumble/hud/tft13_rumble_square.png',
        star_level: 2,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_dragonsclaw.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_bramblevest.png',
        ],
      },
      {
        champion_id: 'Gangplank',
        name: 'Gangplank',
        cost: 3,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_gangplank/hud/tft13_gangplank_square.png',
        star_level: 3,
        bis_items: [],
      },
      {
        champion_id: 'Vi',
        name: 'Vi',
        cost: 4,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_vi/hud/tft13_vi_square.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'Powder',
        name: 'Powder',
        cost: 1,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_powder/hud/tft13_powder_square.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'Trundle',
        name: 'Trundle',
        cost: 1,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_trundle/hud/tft13_trundle_square.png',
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'Scrap', name: 'Tái Chế', count: 6, style: 'gold' },
      { trait_id: 'Artillery', name: 'Pháo Thủ', count: 2, style: 'bronze' },
      { trait_id: 'PitFighter', name: 'Đấu Sĩ', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      { champion_id: 'Rumble', row: 0, col: 3, cost: 5, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_rumble/hud/tft13_rumble_square.png' },
      { champion_id: 'Vi', row: 0, col: 2, cost: 4, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_vi/hud/tft13_vi_square.png' },
      { champion_id: 'Trundle', row: 0, col: 4, cost: 1, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_trundle/hud/tft13_trundle_square.png' },
      { champion_id: 'Gangplank', row: 1, col: 3, cost: 3, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_gangplank/hud/tft13_gangplank_square.png' },
      { champion_id: 'Powder', row: 3, col: 1, cost: 1, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_powder/hud/tft13_powder_square.png' },
      { champion_id: 'Corki', row: 3, col: 5, cost: 4, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_corki/hud/tft13_corki_square.png' },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [
        'Giữ máu đầu trận bằng khung Tái Chế cấp thấp với Trundle và Powder.',
        'Ghép đồ sớm để kích nội tại nhận lá chắn và biến trang bị thành phần của Tái Chế.',
        'Lên cấp 8 ở vòng 4-2, roll cạn tiền để tìm Corki 2 sao và hoàn thiện dàn chắn Rumble/Vi.',
        'Nếu có ấn Tái Chế, ưu tiên kích mốc 6 để nhận tối đa khiên ảo trong giao tranh.',
      ],
      item_priority: ['Vô Cực Kiếm', 'Cung Xanh', 'Giáp Máu Warmog'],
      recommended_augments: ['Vương Miện Tái Chế', 'Vé Trúng Thưởng', 'Túi Đồ Siêu Khủng'],
    },
  },
  {
    comp_signature: 'silco-sevika-singed-warwick',
    set_id: 'TFT18',
    patch: '14.23',
    custom_name: 'Trùm Hóa Kỹ Silco & Warwick Mở Khóa',
    tier_override: 'Spicy',
    is_pinned: false,
    avg_placement: 3.52,
    top4_rate: 68.2,
    win_rate: 22.4,
    games_count: 310,
    regions_seen: ['vn2', 'kr'],
    core_units: [
      {
        champion_id: 'Silco',
        name: 'Silco',
        cost: 4,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_silco/hud/tft13_silco_square.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_spearofshojin.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_jeweledgauntlet.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_morellonomicon.png',
        ],
      },
      {
        champion_id: 'Warwick',
        name: 'Warwick',
        cost: 5,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_warwick/hud/tft13_warwick_square.png',
        star_level: 2,
        mechanic_badge: 'MỞ KHÓA',
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_bloodthirster.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_titansresolve.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_steraksgage.png',
        ],
      },
      {
        champion_id: 'Singed',
        name: 'Singed',
        cost: 1,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_singed/hud/tft13_singed_square.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'Sevika',
        name: 'Sevika',
        cost: 5,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_sevika/hud/tft13_sevika_square.png',
        star_level: 1,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'ChemBaron', name: 'Trùm Hóa Kỹ', count: 5, style: 'gold' },
      { trait_id: 'Dominator', name: 'Thống Trị', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      { champion_id: 'Warwick', row: 0, col: 2, cost: 5, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_warwick/hud/tft13_warwick_square.png' },
      { champion_id: 'Singed', row: 0, col: 3, cost: 1, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_singed/hud/tft13_singed_square.png' },
      { champion_id: 'Sevika', row: 1, col: 4, cost: 5, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_sevika/hud/tft13_sevika_square.png' },
      { champion_id: 'Silco', row: 3, col: 3, cost: 4, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_silco/hud/tft13_silco_square.png' },
    ],
    guide_notes: {
      playstyle: 'Standard 4 Tiền',
      vietnamese_tips: [
        'Bài dị leo rank cực kỳ hiệu quả khi phòng thủ chuỗi thua để nhận trang bị Hóa Kỹ xịn.',
        'Cần lưu ý đạt điều kiện mở khóa Warwick để kích hoạt nội tại hồi phục và càn lướt cuối trận.',
        'Silco trang bị Shojin và Quỷ Thư Morello để tối đa hóa sát thương diện rộng.',
      ],
      item_priority: ['Ngọn Giáo Shojin', 'Găng Bảo Thạch', 'Huyết Kiếm'],
      recommended_augments: ['Trái Tim Hóa Kỹ', 'Độc Dược Lan Tỏa', 'Khuyến Mãi Kinh Nghiệm'],
    },
  },
  {
    comp_signature: 'ambessa-draven-vladimir-sion',
    set_id: 'TFT18',
    patch: '14.23',
    custom_name: 'Chinh Phục Noxus Ambessa & Draven',
    tier_override: 'A',
    is_pinned: false,
    avg_placement: 4.25,
    top4_rate: 56.1,
    win_rate: 14.5,
    games_count: 890,
    regions_seen: ['vn2', 'kr', 'na1'],
    core_units: [
      {
        champion_id: 'Ambessa',
        name: 'Ambessa',
        cost: 4,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_ambessa/hud/tft13_ambessa_square.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_bloodthirster.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_titansresolve.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_steraksgage.png',
        ],
      },
      {
        champion_id: 'Draven',
        name: 'Draven',
        cost: 3,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_draven/hud/tft13_draven_square.png',
        star_level: 3,
        bis_items: [],
      },
      {
        champion_id: 'Sion',
        name: 'Sion',
        cost: 2,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_sion/hud/tft13_sion_square.png',
        star_level: 3,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_sunfirecape.png',
        ],
      },
    ],
    core_traits: [
      { trait_id: 'Conqueror', name: 'Chinh Phục', count: 4, style: 'silver' },
      { trait_id: 'FormSwapper', name: 'Song Hình', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      { champion_id: 'Ambessa', row: 0, col: 2, cost: 4, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_ambessa/hud/tft13_ambessa_square.png' },
      { champion_id: 'Sion', row: 0, col: 3, cost: 2, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_sion/hud/tft13_sion_square.png' },
      { champion_id: 'Draven', row: 3, col: 4, cost: 3, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_draven/hud/tft13_draven_square.png' },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 7',
      vietnamese_tips: [
        'Slow roll ở cấp độ 7 để dát vàng Draven và Sion trước khi đẩy lên cấp 8 kẹp Ambessa.',
        'Ambessa cần đồ hút máu để liên tục quẩy chiêu và hồi phục giữa đội hình địch.',
      ],
      item_priority: ['Huyết Kiếm', 'Quyền Năng Khổng Lồ', 'Áo Choàng Lửa'],
      recommended_augments: ['Ấn Chinh Phục', 'Đấu Trường Cận Chiến'],
    },
  },
];

async function getMetaComps(): Promise<{ comps: MetaComp[]; isLiveDb: boolean }> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { comps: FALLBACK_COMPS, isLiveDb: false };
    }

    const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
    const { data, error } = await supabase
      .from('meta_comps')
      .select('*')
      .eq('set_id', activeSetId)
      .order('avg_placement', { ascending: true });

    if (error || !data || data.length === 0) {
      return { comps: FALLBACK_COMPS, isLiveDb: false };
    }

    return { comps: data as MetaComp[], isLiveDb: true };
  } catch {
    return { comps: FALLBACK_COMPS, isLiveDb: false };
  }
}

export default async function HomePage() {
  const { comps, isLiveDb } = await getMetaComps();

  const totalMatchesSampled = comps.reduce((acc, c) => acc + c.games_count, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero Stats */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#131B2E] via-[#101827] to-[#131B2E] border border-[#1E293B] p-6 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">
                Dữ Liệu Thách Đấu Toàn Cầu
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Bảng Xếp Hạng Đội Hình Meta ĐTCL
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Tự động phân tích các trận đấu Rank Thách Đấu & Đại Cao Thủ từ 4 khu vực (Việt Nam, Hàn Quốc, Bắc Mỹ, Tây Âu). Gom cụm bằng thuật toán Jaccard để tìm ra những đội hình tối ưu nhất.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-4 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
            <div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase">
                Trận Phân Tích
              </div>
              <div className="text-lg font-black text-slate-100 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-sky-400" />
                <span>{totalMatchesSampled.toLocaleString()}</span>
              </div>
            </div>
            <div className="w-[1px] h-8 bg-slate-800"></div>
            <div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase">
                Trạng Thái DB
              </div>
              <div className="text-sm font-bold flex items-center gap-1">
                {isLiveDb ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Trực Tiếp</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span className="text-amber-400">Mẫu Chuẩn</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Tier Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#131B2E] p-3 rounded-xl border border-[#1E293B]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200 border border-slate-700">
            <Filter className="w-3.5 h-3.5 text-sky-400" />
            <span>Tất Cả ({comps.length})</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 text-xs font-medium text-slate-400 hover:text-white cursor-pointer transition">
            <Trophy className="w-3.5 h-3.5 text-rose-400" />
            <span>Tier S</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 text-xs font-medium text-slate-400 hover:text-white cursor-pointer transition">
            <span>Tier A</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 text-xs font-medium text-slate-400 hover:text-white cursor-pointer transition">
            <Flame className="w-3.5 h-3.5 text-emerald-400" />
            <span>Bài Dị Leo Rank</span>
          </div>
        </div>

        {/* Quick Search */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tướng hoặc tên bài..."
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition"
            readOnly
          />
        </div>
      </div>

      {/* Meta Comps List */}
      <div className="space-y-4">
        {comps.map((comp) => (
          <CompCard
            key={comp.comp_signature}
            comp={comp}
            defaultExpanded={comp.is_pinned}
          />
        ))}
      </div>
    </div>
  );
}
