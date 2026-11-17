import React from 'react';
import { MetaComp, StaticEntity, CompUnit, HexPosition } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { CompListClient } from '@/components/meta/CompListClient';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const revalidate = 300; // ISR: revalidate every 5 minutes

// ─── Fallback mock data (used only when DB is empty / unavailable) ───────────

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
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_corki/hud/tft13_corki_square.png',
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
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_rumble/hud/tft13_rumble_square.png',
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
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_gangplank/hud/tft13_gangplank_square.png',
        star_level: 3,
        bis_items: [],
      },
      {
        champion_id: 'Vi',
        name: 'Vi',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_vi/hud/tft13_vi_square.png',
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'Scrap', name: 'Tái Chế', count: 6, style: 'gold' },
      { trait_id: 'Artillery', name: 'Pháo Thủ', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      {
        champion_id: 'Rumble',
        row: 0,
        col: 3,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_rumble/hud/tft13_rumble_square.png',
      },
      {
        champion_id: 'Vi',
        row: 0,
        col: 2,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_vi/hud/tft13_vi_square.png',
      },
      {
        champion_id: 'Corki',
        row: 3,
        col: 5,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_corki/hud/tft13_corki_square.png',
      },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      vietnamese_tips: [
        'Giữ máu đầu trận bằng khung Tái Chế cấp thấp với Trundle và Powder.',
        'Lên cấp 8 ở vòng 4-2, roll cạn tiền để tìm Corki 2 sao.',
        'Nếu có ấn Tái Chế, ưu tiên kích mốc 6 để nhận tối đa khiên ảo.',
      ],
      item_priority: ['Vô Cực Kiếm', 'Cung Xanh', 'Giáp Máu Warmog'],
      recommended_augments: ['Vương Miện Tái Chế', 'Vé Trúng Thưởng'],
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
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_silco/hud/tft13_silco_square.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_spearofshojin.png',
          'https://raw.communitydragon.org/latest/game/assets/items/tft/tft_item_jeweledgauntlet.png',
        ],
      },
      {
        champion_id: 'Warwick',
        name: 'Warwick',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_warwick/hud/tft13_warwick_square.png',
        star_level: 2,
        mechanic_badge: 'MỞ KHÓA',
        is_main_tank: true,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'ChemBaron', name: 'Trùm Hóa Kỹ', count: 5, style: 'gold' },
    ],
    board_positioning: [
      {
        champion_id: 'Warwick',
        row: 0,
        col: 2,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_warwick/hud/tft13_warwick_square.png',
      },
      {
        champion_id: 'Silco',
        row: 3,
        col: 3,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft13_silco/hud/tft13_silco_square.png',
      },
    ],
    guide_notes: {
      playstyle: 'Standard 4 Tiền',
      vietnamese_tips: [
        'Bài dị leo rank cực kỳ hiệu quả khi phòng thủ chuỗi thua để nhận trang bị Hóa Kỹ xịn.',
        'Silco trang bị Shojin và Quỷ Thư Morello để tối đa hóa sát thương diện rộng.',
      ],
      item_priority: ['Ngọn Giáo Shojin', 'Găng Bảo Thạch'],
      recommended_augments: ['Trái Tim Hóa Kỹ', 'Độc Dược Lan Tỏa'],
    },
  },
];

// ─── Tier sort order ─────────────────────────────────────────────────────────

const TIER_ORDER: Record<string, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  Spicy: 4,
};

function sortComps(comps: MetaComp[]): MetaComp[] {
  return [...comps].sort((a, b) => {
    // 1) Pinned first
    const pinA = a.is_pinned ? 0 : 1;
    const pinB = b.is_pinned ? 0 : 1;
    if (pinA !== pinB) return pinA - pinB;

    // 2) Tier (S > A > B > C > Spicy)
    const tierA = TIER_ORDER[a.tier_override ?? 'B'] ?? 2;
    const tierB = TIER_ORDER[b.tier_override ?? 'B'] ?? 2;
    if (tierA !== tierB) return tierA - tierB;

    // 3) avg_placement ascending (lower is better)
    return Number(a.avg_placement) - Number(b.avg_placement);
  });
}

// ─── Enrich comps with Vietnamese names/icons from static_entities ───────────

function normalizeChampionKey(idOrName: string): string {
  return idOrName
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/\d+$/, '') // strip trailing set numbers e.g. karma18 -> karma
    .replace(/[^a-z0-9]/g, '');
}

function findChampionEntity(
  idOrName: string,
  entityMap: Map<string, StaticEntity>
): StaticEntity | undefined {
  if (!idOrName) return undefined;
  const rawKey = idOrName.toLowerCase();
  const cleanKey = normalizeChampionKey(idOrName);
  return (
    entityMap.get(idOrName) ??
    entityMap.get(rawKey) ??
    entityMap.get(cleanKey) ??
    entityMap.get(`da_18_${cleanKey}`) ??
    entityMap.get(`da_${cleanKey}`) ??
    entityMap.get(`tft18_${cleanKey}`) ??
    entityMap.get(`tft_${cleanKey}`)
  );
}

function enrichCompUnits(
  units: CompUnit[],
  entityMap: Map<string, StaticEntity>
): CompUnit[] {
  return units.map((unit) => {
    const entity =
      findChampionEntity(unit.champion_id, entityMap) ??
      findChampionEntity(unit.name, entityMap);

    if (!entity) return unit;
    return {
      ...unit,
      name: entity.name || unit.name,
      icon_url: entity.icon_url || unit.icon_url,
      cost: (entity.cost as CompUnit['cost']) || unit.cost,
    };
  });
}

function enrichBoardPositioning(
  positions: HexPosition[],
  entityMap: Map<string, StaticEntity>
): HexPosition[] {
  return positions.map((pos) => {
    const entity = findChampionEntity(pos.champion_id, entityMap);

    if (!entity) return pos;
    return {
      ...pos,
      icon_url: entity.icon_url || pos.icon_url,
      cost: (entity.cost as HexPosition['cost']) || pos.cost,
    };
  });
}

// ─── Server-side data fetching ───────────────────────────────────────────────

async function getMetaComps(): Promise<{ comps: MetaComp[]; isLiveDb: boolean }> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { comps: sortComps(FALLBACK_COMPS), isLiveDb: false };
    }

    const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';

    // Fetch meta_comps and static_entities in parallel
    const [compsResult, entitiesResult] = await Promise.all([
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', activeSetId),
      supabase
        .from('static_entities')
        .select('id, name, icon_url, cost, entity_type, mechanics')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'champion'),
    ]);

    if (compsResult.error || !compsResult.data || compsResult.data.length === 0) {
      return { comps: sortComps(FALLBACK_COMPS), isLiveDb: false };
    }

    // Build champion lookup map with multiple normalized indexing keys
    const entityMap = new Map<string, StaticEntity>();
    for (const e of entitiesResult.data ?? []) {
      const entity = e as StaticEntity;
      entityMap.set(entity.id, entity);
      entityMap.set(entity.id.toLowerCase(), entity);
      entityMap.set(normalizeChampionKey(entity.id), entity);
      if (entity.name) {
        entityMap.set(entity.name, entity);
        entityMap.set(entity.name.toLowerCase(), entity);
        entityMap.set(normalizeChampionKey(entity.name), entity);
      }
    }

    // Enrich and sort
    const enriched: MetaComp[] = (compsResult.data as MetaComp[]).map((comp) => ({
      ...comp,
      core_units: enrichCompUnits(
        Array.isArray(comp.core_units) ? comp.core_units : [],
        entityMap
      ),
      board_positioning: enrichBoardPositioning(
        Array.isArray(comp.board_positioning) ? comp.board_positioning : [],
        entityMap
      ),
    }));

    return { comps: sortComps(enriched), isLiveDb: true };
  } catch {
    return { comps: sortComps(FALLBACK_COMPS), isLiveDb: false };
  }
}

// ─── Page Component ──────────────────────────────────────────────────────────

export default async function HomePage() {
  const { comps, isLiveDb } = await getMetaComps();
  const totalMatchesSampled = comps.reduce((acc, c) => acc + (c.games_count || 0), 0);

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#131B2E] via-[#101827] to-[#131B2E] border border-[#1E293B] p-6 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">
                Dữ Liệu Thách Đấu Toàn Cầu
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Bảng Xếp Hạng Đội Hình Meta ĐTCL
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Tự động phân tích các trận đấu Rank Thách Đấu &amp; Đại Cao Thủ từ 4 khu vực
              (Việt Nam, Hàn Quốc, Bắc Mỹ, Tây Âu). Gom cụm bằng thuật toán Jaccard để tìm
              ra những đội hình tối ưu nhất.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-4 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 shrink-0">
            <div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase">
                Trận Phân Tích
              </div>
              <div className="text-lg font-black text-slate-100 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-sky-400" />
                <span>{totalMatchesSampled.toLocaleString()}</span>
              </div>
            </div>
            <div className="w-[1px] h-8 bg-slate-800" />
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
            <div className="w-[1px] h-8 bg-slate-800" />
            <div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase">
                Đội Hình
              </div>
              <div className="text-lg font-black text-slate-100">
                {comps.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Filter + Comp List (Client Component) ───────────────────── */}
      <CompListClient comps={comps} />
    </div>
  );
}
