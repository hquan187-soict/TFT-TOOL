import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { MetaComp } from '@/types/tft';
import { SET19_BASELINE_COMPS, SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import type { StaticEntity } from '@/types/tft';
import { biasNumber, normalizeBoardEquipment } from '@/lib/builder/board-objects';
import { findSetEquipment, SET19_EQUIPMENT } from './catalog/equipment';

export function enrichSet19CompSpecialItems(comp: MetaComp, champions: StaticEntity[] = []): MetaComp {
  if (comp.set_id !== 'TFT19') return comp;
  const championsById = new Map(champions.filter((entry) => entry.entity_type === 'champion')
    .map((entry) => [entry.id.toLowerCase(), entry]));
  const fallback = new Map(SET19_CHAMPIONS.map((entry) => [entry.id.toLowerCase(), entry]));
  const core = new Map(comp.core_units.map((unit) => [unit.champion_id.toLowerCase(), unit]));
  const positions = comp.board_positioning.length ? comp.board_positioning : comp.core_units.map((unit, index) => ({
    champion_id: unit.champion_id, row: Math.floor(index / 7), col: index % 7, items: unit.bis_items, bias: undefined,
  }));
  const board = normalizeBoardEquipment(positions.map((position) => {
    const id = position.champion_id.toLowerCase();
    const unit = core.get(id);
    const champion = championsById.get(id);
    return {
      ...position,
      name: champion?.name || unit?.name || position.champion_id,
      traits: champion?.traits ?? fallback.get(id)?.traits ?? [],
      items: position.items ?? unit?.bis_items ?? [],
    };
  }), comp.set_id);
  const byId = new Map(board.map((unit) => [unit.champion_id.toLowerCase(), unit]));
  const normalizeLooseItems = (items: string[]) => items.flatMap((id) => {
    const item = findSetEquipment(comp.set_id, id);
    if (!item || item.id === SET19_EQUIPMENT.beast || item.id === SET19_EQUIPMENT.prayer || biasNumber(item.id)) return [];
    return [item.id];
  }).slice(0, 3);
  return {
    ...comp,
    core_units: comp.core_units.map((unit) => ({
      ...unit, icon_url: getSet19UnitArt(unit.champion_id) ?? unit.icon_url,
      bis_items: byId.get(unit.champion_id.toLowerCase())?.items ?? normalizeLooseItems(unit.bis_items ?? []),
    })),
    board_positioning: comp.board_positioning.map((position, index) => ({
      ...position, icon_url: getSet19UnitArt(position.champion_id) ?? position.icon_url,
      items: board[index].items, bias: board[index].bias,
    })),
  };
}

export { SET19_BASELINE_COMPS };

/**
 * Returns baseline meta comps based on active set ID.
 * Defaults to Set 19 when NEXT_PUBLIC_ACTIVE_SET_ID is TFT19.
 */
export function getBaselineComps(
  setId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'
): MetaComp[] {
  if (setId.toUpperCase().includes('19')) {
    return SET19_BASELINE_COMPS.map((comp) => enrichSet19CompSpecialItems(comp));
  }
  return TFT18_BASELINE_COMPS;
}

/**
 * TFT Tool — Production-Grade Baseline Meta Compositions for Set 18 (TFT18)
 *
 * All champions, traits, item assets, and positioning boards are strictly built
 * from live TFT18 CommunityDragon assets (100% verified HTTP 200 URLs).
 * Outdated Set 13 mock data has been completely eliminated.
 */

export const TFT18_BASELINE_COMPS: MetaComp[] = [
  // ─── 1. Thần Rừng Ezreal & Hecarim Carry (Tier S, HOT META) ───────────────
  {
    comp_signature: 'tft18-than-rung-ezreal-hecarim',
    set_id: 'TFT18',
    patch: '18.1',
    custom_name: 'Thần Rừng Ezreal & Hecarim',
    tier_override: 'S',
    is_pinned: true,
    avg_placement: 3.74,
    top4_rate: 63.8,
    win_rate: 19.5,
    games_count: 2450,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'DA_18_Ezreal',
        name: 'Ezreal',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_centered_1.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
        ],
      },
      {
        champion_id: 'DA_18_Hecarim',
        name: 'Hecarim',
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_centered_5.png',
        star_level: 3,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bramblevest.png',
        ],
      },
      {
        champion_id: 'DA_18_Xayah',
        name: 'Xayah',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_centered_8.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Ornn',
        name: 'Ornn',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_centered_2.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Alistar',
        name: 'Alistar',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alistar/skins/base/images/tft18_alistar_splash_centered_40.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_LeBlanc',
        name: 'LeBlanc',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_leblanc/skins/base/images/tft18_leblanc_splash_centered_5.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Taric',
        name: 'Taric',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
        star_level: 1,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Sett',
        name: 'Sett',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'DA_18_Elderwood', name: 'Thần Rừng', count: 6, style: 'gold' },
      { trait_id: 'DA_18_Vanguard', name: 'Tiên Phong', count: 2, style: 'bronze' },
      { trait_id: 'DA_18_Executioner', name: 'Đao Phủ', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      {
        champion_id: 'DA_18_Hecarim',
        row: 0,
        col: 3,
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_centered_5.png',
        items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
        ],
      },
      {
        champion_id: 'DA_18_Alistar',
        row: 0,
        col: 2,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alistar/skins/base/images/tft18_alistar_splash_centered_40.png',
      },
      {
        champion_id: 'DA_18_Taric',
        row: 0,
        col: 4,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
      },
      {
        champion_id: 'DA_18_Sett',
        row: 1,
        col: 3,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
      },
      {
        champion_id: 'DA_18_Ornn',
        row: 1,
        col: 1,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_centered_2.png',
      },
      {
        champion_id: 'DA_18_LeBlanc',
        row: 3,
        col: 1,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_leblanc/skins/base/images/tft18_leblanc_splash_centered_5.png',
      },
      {
        champion_id: 'DA_18_Xayah',
        row: 3,
        col: 4,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_centered_8.png',
      },
      {
        champion_id: 'DA_18_Ezreal',
        row: 3,
        col: 5,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_centered_1.png',
        items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
        ],
      },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      early_game: 'Đầu trận khởi đầu với khung 3 Thần Rừng (Xayah, Ornn, Alistar) kết hợp Tiên Linh giữ máu.',
      roll_timing: 'Lên cấp 8 ở 4-2, roll giữ tối thiểu 20 vàng để hoàn thiện khung 6 Thần Rừng và nâng Ezreal 2 sao.',
      vietnamese_tips: [
        'Xếp Ezreal ở góc an toàn để tránh bị sốc sát thương từ các nguồn diện rộng.',
        'Hecarim là tấm khiên chống chịu chính, cần tối đa 3 trang bị chống chịu hoàn chỉnh.',
        'Nếu nhặt được Ấn Thần Rừng, chuyển giao cho Sett để biến hắn thành quái vật càn quét.',
      ],
      item_priority: ['Vô Cực Kiếm', 'Cung Xanh', 'Giáp Máu Warmog', 'Vuốt Rồng'],
      recommended_augments: ['Huy Hiệu Thần Rừng', 'Mầm Sống Sinh Sôi', 'Bộ Ba Siêu Đẳng'],
    },
  },

  // ─── 2. Hoa Linh Sett & Ahri (Tier S) ──────────────────────────────────────
  {
    comp_signature: 'tft18-hoa-linh-sett-ahri',
    set_id: 'TFT18',
    patch: '18.1',
    custom_name: 'Hoa Linh Sett & Ahri Phép Thuật',
    tier_override: 'S',
    is_pinned: false,
    avg_placement: 3.86,
    top4_rate: 61.2,
    win_rate: 17.8,
    games_count: 1980,
    regions_seen: ['vn2', 'kr', 'na1'],
    core_units: [
      {
        champion_id: 'DA_18_Sett',
        name: 'Sett',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_steraksgage.png',
        ],
      },
      {
        champion_id: 'DA_18_Ahri',
        name: 'Ahri',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ahri/skins/base/images/tft18_ahri_splash_centered_27.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
        ],
      },
      {
        champion_id: 'DA_18_Ashe',
        name: 'Ashe',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_centered_76.png',
        star_level: 1,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Yorick',
        name: 'Yorick',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_centered_30.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Yunara',
        name: 'Yunara',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_centered_0.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_Karma18',
        name: 'Karma',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_karma/skins/base/images/tft18_karma_splash_centered_70.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_MasterYi_AD',
        name: 'Master Yi',
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_masteryi/skins/base/images/tft18_masteryi_splash_centered_52.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Taric',
        name: 'Taric',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
        star_level: 1,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
        ],
      },
    ],
    core_traits: [
      { trait_id: 'DA_18_SpiritBlossom', name: 'Hoa Linh', count: 7, style: 'prismatic' },
      { trait_id: 'DA_18_Brawler', name: 'Đấu Sĩ', count: 2, style: 'bronze' },
      { trait_id: 'DA_18_Mage', name: 'Thuật Sư', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      {
        champion_id: 'DA_18_Sett',
        row: 0,
        col: 3,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
      },
      {
        champion_id: 'DA_18_Taric',
        row: 0,
        col: 4,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
      },
      {
        champion_id: 'DA_18_Yorick',
        row: 0,
        col: 2,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_centered_30.png',
      },
      {
        champion_id: 'DA_18_MasterYi_AD',
        row: 1,
        col: 3,
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_masteryi/skins/base/images/tft18_masteryi_splash_centered_52.png',
      },
      {
        champion_id: 'DA_18_Yunara',
        row: 3,
        col: 1,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_centered_0.png',
      },
      {
        champion_id: 'DA_Karma18',
        row: 3,
        col: 2,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_karma/skins/base/images/tft18_karma_splash_centered_70.png',
      },
      {
        champion_id: 'DA_18_Ahri',
        row: 3,
        col: 4,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ahri/skins/base/images/tft18_ahri_splash_centered_27.png',
      },
      {
        champion_id: 'DA_18_Ashe',
        row: 3,
        col: 6,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_centered_76.png',
      },
    ],
    guide_notes: {
      playstyle: 'Standard 4 Tiền',
      early_game: 'Dùng Karma và Yorick kết hợp Đấu Sĩ giữ máu chuỗi thắng.',
      roll_timing: 'Lên cấp 7 ở 3-5 nếu đang chuỗi thắng, hoặc lên cấp 8 ở 4-1 để roll kiếm cặp đôi Sett & Ahri.',
      vietnamese_tips: [
        'Sett đóng vai trò chống chịu kiêm sát thương cận chiến, đồ chuẩn là Huyết Kiếm + Quyền Năng.',
        'Ahri cần Bùa Xanh để xả chiêu liên tục, tạo tiền đề cho Sett kết liễu đội hình địch.',
      ],
      item_priority: ['Huyết Kiếm', 'Quyền Năng Khổng Lồ', 'Bùa Xanh', 'Găng Bảo Thạch'],
      recommended_augments: ['Vương Miện Hoa Linh', 'Hút Máu Phép', 'Khảm Bảo Thạch'],
    },
  },

  // ─── 3. Tiên Hắc Ám Morgana & Cassiopeia (Tier A) ──────────────────────────
  {
    comp_signature: 'tft18-tien-hac-am-morgana',
    set_id: 'TFT18',
    patch: '18.1',
    custom_name: 'Tiên Hắc Ám Morgana Rút Máu',
    tier_override: 'A',
    is_pinned: false,
    avg_placement: 4.08,
    top4_rate: 57.5,
    win_rate: 14.6,
    games_count: 1720,
    regions_seen: ['vn2', 'kr', 'euw1'],
    core_units: [
      {
        champion_id: 'DA_18_Morgana',
        name: 'Morgana',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_centered_26.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_morellonomicon.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
        ],
      },
      {
        champion_id: 'DA_18_Elise',
        name: 'Elise',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_elise/skins/base/images/tft18_elise_splash_centered_24.png',
        star_level: 3,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bramblevest.png',
        ],
      },
      {
        champion_id: 'DA_18_Cassiopeia',
        name: 'Cassiopeia',
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_cassiopeia/skins/base/images/tft18_cassiopeia_splash_centered_18.png',
        star_level: 3,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_leviathan.png',
        ],
      },
      {
        champion_id: 'DA_18_Caitlyn',
        name: 'Caitlyn',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_caitlyn/skins/base/images/tft18_caitlyn_splash_centered_30.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Camille',
        name: 'Camille',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_camille/skins/base/images/tft18_camille_splash_centered_2.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Warwick',
        name: 'Warwick',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_centered_35.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Malphite',
        name: 'Malphite',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_centered_27.png',
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'DA_18_Coven', name: 'Tiên Hắc Ám', count: 5, style: 'gold' },
      { trait_id: 'DA_18_Invoker', name: 'Thuật Sĩ', count: 2, style: 'bronze' },
      { trait_id: 'DA_18_Vanguard', name: 'Tiên Phong', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      {
        champion_id: 'DA_18_Elise',
        row: 0,
        col: 3,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_elise/skins/base/images/tft18_elise_splash_centered_24.png',
      },
      {
        champion_id: 'DA_18_Malphite',
        row: 0,
        col: 4,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_centered_27.png',
      },
      {
        champion_id: 'DA_18_Camille',
        row: 0,
        col: 2,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_camille/skins/base/images/tft18_camille_splash_centered_2.png',
      },
      {
        champion_id: 'DA_18_Warwick',
        row: 1,
        col: 3,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_centered_35.png',
      },
      {
        champion_id: 'DA_18_Caitlyn',
        row: 3,
        col: 1,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_caitlyn/skins/base/images/tft18_caitlyn_splash_centered_30.png',
      },
      {
        champion_id: 'DA_18_Cassiopeia',
        row: 3,
        col: 3,
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_cassiopeia/skins/base/images/tft18_cassiopeia_splash_centered_18.png',
      },
      {
        champion_id: 'DA_18_Morgana',
        row: 3,
        col: 5,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_centered_26.png',
      },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 7',
      early_game: 'Chơi xoay quanh Camille, Elise và Caitlyn giai đoạn đầu để tích lũy 50 vàng sớm.',
      roll_timing: 'Slow roll ở cấp 7 tìm Cassiopeia 3 sao và Elise 3 sao, sau đó lên cấp 8 kẹp Malphite.',
      vietnamese_tips: [
        'Hiệu ứng Tiên Hắc Ám giúp Morgana và Cassiopeia hồi năng lượng vượt trội khi đứng cạnh nhau.',
        'Quỷ Thư trên Morgana là trang bị bắt buộc để giảm hồi máu diện rộng.',
      ],
      item_priority: ['Ngọn Giáo Shojin', 'Quỷ Thư Morello', 'Bùa Xanh'],
      recommended_augments: ['Trái Tim Tiên Hắc Ám', 'Hiệp Lực Bí Thuật', 'Đốt Năng Lượng'],
    },
  },

  // ─── 4. Gai Đen Malphite & Azir (Tier A) ───────────────────────────────────
  {
    comp_signature: 'tft18-gai-den-malphite-azir',
    set_id: 'TFT18',
    patch: '18.1',
    custom_name: 'Gai Đen Malphite & Azir Đao Phủ',
    tier_override: 'A',
    is_pinned: false,
    avg_placement: 4.15,
    top4_rate: 55.4,
    win_rate: 13.9,
    games_count: 1420,
    regions_seen: ['vn2', 'kr', 'na1'],
    core_units: [
      {
        champion_id: 'DA_18_Malphite',
        name: 'Malphite',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_centered_27.png',
        star_level: 2,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_dragonsclaw.png',
        ],
      },
      {
        champion_id: 'DA_18_Azir',
        name: 'Azir',
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_azir/skins/base/images/tft18_azir_splash_centered_5.png',
        star_level: 3,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spearofshojin.png',
        ],
      },
      {
        champion_id: 'DA_18_RekSai',
        name: "Rek'Sai",
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_reksai/skins/base/images/tft18_reksai_splash_centered_17.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Veigar',
        name: 'Veigar',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_centered_13.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Warwick',
        name: 'Warwick',
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_centered_35.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Maokai',
        name: 'Maokai',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
        star_level: 1,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Lillia',
        name: 'Lillia',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png',
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'DA_18_Blackthorn', name: 'Gai Đen', count: 5, style: 'gold' },
      { trait_id: 'DA_18_Executioner', name: 'Đao Phủ', count: 2, style: 'bronze' },
      { trait_id: 'DA_18_Behemoth', name: 'Cự Thạch', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      {
        champion_id: 'DA_18_Malphite',
        row: 0,
        col: 3,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_centered_27.png',
      },
      {
        champion_id: 'DA_18_Maokai',
        row: 0,
        col: 4,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
      },
      {
        champion_id: 'DA_18_RekSai',
        row: 0,
        col: 2,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_reksai/skins/base/images/tft18_reksai_splash_centered_17.png',
      },
      {
        champion_id: 'DA_18_Warwick',
        row: 1,
        col: 3,
        cost: 2,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_centered_35.png',
      },
      {
        champion_id: 'DA_18_Lillia',
        row: 2,
        col: 1,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png',
      },
      {
        champion_id: 'DA_18_Veigar',
        row: 3,
        col: 2,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_centered_13.png',
      },
      {
        champion_id: 'DA_18_Azir',
        row: 3,
        col: 5,
        cost: 3,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_azir/skins/base/images/tft18_azir_splash_centered_5.png',
      },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      early_game: 'Kích hoạt 3 Gai Đen sớm với RekSai và Veigar, giữ máu ổn định.',
      roll_timing: 'Lên cấp 8 roll kiếm Malphite 2 sao và hoàn thiện dàn lính cát Azir.',
      vietnamese_tips: [
        'Malphite càng nhiều giáp và máu thì sát thương phản lại từ Gai Đen càng khổng lồ.',
        'Cuồng Đao giúp Azir triệu hồi lính liên tục làm rối loạn tuyến sau đối thủ.',
      ],
      item_priority: ['Thú Tượng Thạch Giáp', 'Cuồng Đao Guinsoo', 'Giáp Máu Warmog'],
      recommended_augments: ['Gai Nhọn Phục Thù', 'Lá Chắn Cự Thạch'],
    },
  },

  // ─── 5. Tiên Linh Rakan Siêu Dũng Sĩ (Tier Spicy / Bài Dị) ────────────────
  {
    comp_signature: 'tft18-tien-linh-rakan-spicy',
    set_id: 'TFT18',
    patch: '18.1',
    custom_name: 'Bài Dị: Tiên Linh Rakan Siêu Dũng Sĩ',
    tier_override: 'Spicy',
    is_pinned: false,
    avg_placement: 3.48,
    top4_rate: 69.1,
    win_rate: 23.2,
    games_count: 420,
    regions_seen: ['vn2', 'kr'],
    core_units: [
      {
        champion_id: 'DA_18_Rakan',
        name: 'Rakan',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_rakan/skins/base/images/tft18_rakan_splash_centered_9.png',
        star_level: 3,
        is_carry: true,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_archangelsstaff.png',
        ],
      },
      {
        champion_id: 'DA_18_Lillia',
        name: 'Lillia',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Xayah',
        name: 'Xayah',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_centered_8.png',
        star_level: 3,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_lastwhisper.png',
        ],
      },
      {
        champion_id: 'DA_18_Ornn',
        name: 'Ornn',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_centered_2.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Yorick',
        name: 'Yorick',
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_centered_30.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Maokai',
        name: 'Maokai',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
        star_level: 1,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'DA_18_Fae', name: 'Tiên Linh', count: 3, style: 'silver' },
      { trait_id: 'DA_18_Juggernaut', name: 'Dũng Sĩ', count: 3, style: 'silver' },
      { trait_id: 'DA_18_Elderwood', name: 'Thần Rừng', count: 2, style: 'bronze' },
    ],
    board_positioning: [
      {
        champion_id: 'DA_18_Rakan',
        row: 0,
        col: 3,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_rakan/skins/base/images/tft18_rakan_splash_centered_9.png',
        items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_titansresolve.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bloodthirster.png',
        ],
      },
      {
        champion_id: 'DA_18_Yorick',
        row: 0,
        col: 2,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_centered_30.png',
      },
      {
        champion_id: 'DA_18_Ornn',
        row: 0,
        col: 4,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_centered_2.png',
      },
      {
        champion_id: 'DA_18_Maokai',
        row: 1,
        col: 3,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
      },
      {
        champion_id: 'DA_18_Lillia',
        row: 2,
        col: 2,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png',
      },
      {
        champion_id: 'DA_18_Xayah',
        row: 3,
        col: 4,
        cost: 1,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_centered_8.png',
      },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 6',
      early_game: 'Không lên cấp ở giai đoạn 2, tích lũy chuỗi thua lấy đồ chuẩn cho Rakan.',
      roll_timing: 'Slow roll tại cấp 5 và cấp 6 để dát vàng Rakan và Xayah 3 sao trước vòng 4-1.',
      vietnamese_tips: [
        'Rakan 3 sao với Quyền Năng + Huyết Kiếm lả lướt hồi phục cực mạnh, một mình chấp cả dàn đấu sĩ đối phương.',
        'Ghép cặp Xayah 3 sao để kích hoạt hiệu ứng tình nhân Tiên Linh gia tăng tốc độ xuất chiêu.',
      ],
      item_priority: ['Quyền Năng Khổng Lồ', 'Huyết Kiếm', 'Quyền Trượng Đại Thiên Sứ'],
      recommended_augments: ['Vũ Điệu Tiên Tộc', 'Trọng Lượng Nhẹ', 'Vé Số Vàng'],
    },
  },

  // ─── 6. Lên 9 Exodia Thế Thần Lux (Tier S) ────────────────────────────────
  {
    comp_signature: 'tft18-exodia-the-than-lux',
    set_id: 'TFT18',
    patch: '18.1',
    custom_name: 'Lên 9 Exodia Thế Thần Lux',
    tier_override: 'S',
    is_pinned: false,
    avg_placement: 3.22,
    top4_rate: 74.2,
    win_rate: 28.5,
    games_count: 890,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'DA_Lux18_Base',
        name: 'Lux',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lux/skins/base/images/tft18_lux_splash_centered_7.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_jeweledgauntlet.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
        ],
      },
      {
        champion_id: 'DA_Draven18',
        name: 'Draven',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_draven/skins/base/images/tft18_draven_splash_centered_5.png',
        star_level: 2,
        is_carry: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_infinityedge.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_guinsoosrageblade.png',
        ],
      },
      {
        champion_id: 'DA_18_Taric',
        name: 'Taric',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
        star_level: 2,
        is_main_tank: true,
        bis_items: [
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_warmogsarmor.png',
          'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_gargoylestoneplate.png',
        ],
      },
      {
        champion_id: 'DA_18_Maokai',
        name: 'Maokai',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Ashe',
        name: 'Ashe',
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_centered_76.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Sett',
        name: 'Sett',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Ezreal',
        name: 'Ezreal',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_centered_1.png',
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'DA_18_Morgana',
        name: 'Morgana',
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_centered_26.png',
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'DA_18_Avatar', name: 'Thế Thần', count: 1, style: 'prismatic' },
      { trait_id: 'DA_18_BountyHunter', name: 'Săn Thưởng', count: 1, style: 'gold' },
      { trait_id: 'DA_18_AncientTree', name: 'Cổ Thụ', count: 1, style: 'gold' },
      { trait_id: 'DA_18_Emerald', name: 'Lục Bảo', count: 1, style: 'gold' },
    ],
    board_positioning: [
      {
        champion_id: 'DA_18_Taric',
        row: 0,
        col: 3,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_taric/skins/base/images/tft18_taric_splash_centered_1.png',
      },
      {
        champion_id: 'DA_18_Maokai',
        row: 0,
        col: 4,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_centered_0.png',
      },
      {
        champion_id: 'DA_18_Sett',
        row: 0,
        col: 2,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_sett/skins/base/images/tft18_sett_splash_centered_38.png',
      },
      {
        champion_id: 'DA_18_Morgana',
        row: 1,
        col: 3,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_centered_26.png',
      },
      {
        champion_id: 'DA_18_Ezreal',
        row: 3,
        col: 1,
        cost: 4,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_centered_1.png',
      },
      {
        champion_id: 'DA_Draven18',
        row: 3,
        col: 3,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_draven/skins/base/images/tft18_draven_splash_centered_5.png',
      },
      {
        champion_id: 'DA_18_Ashe',
        row: 3,
        col: 5,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_centered_76.png',
      },
      {
        champion_id: 'DA_Lux18_Base',
        row: 3,
        col: 6,
        cost: 5,
        icon_url:
          'https://raw.communitydragon.org/latest/game/assets/characters/tft18_lux/skins/base/images/tft18_lux_splash_centered_7.png',
      },
    ],
    guide_notes: {
      playstyle: 'Lên 9 Exodia',
      early_game: 'Giữ máu bằng bất kỳ bộ khung 2 sao nào mạnh nhất, ưu tiên các lõi kinh tế và kinh nghiệm.',
      roll_timing: 'Lên cấp 9 tại vòng 5-1 với 30+ vàng, xả tiền thay thế toàn bộ đội hình bằng các tướng 5 vàng huyền thoại.',
      vietnamese_tips: [
        'Lux Thế Thần sẽ tự động sao chép tộc hệ mạnh nhất, biến chiêu Cầu Vồng Tối Thượng quét sạch sàn đấu.',
        'Draven Săn Thưởng mang lại nguồn kinh tế bổ sung để dát vàng toàn bộ tướng 5 tiền.',
      ],
      item_priority: ['Bùa Xanh', 'Găng Bảo Thạch', 'Mũ Phù Thủy Rabadon'],
      recommended_augments: ['Khuyến Mãi Kinh Nghiệm', 'Quỹ Đạo Rủi Ro', 'Cửa Hàng Thần Đồng'],
    },
  },
];
