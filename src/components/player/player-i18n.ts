import { RegionCode, SupportedLanguage } from '@/types/tft';
import {
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { PlayerTraitMatch, PlayerUnitMatch } from '@/lib/riot/types';

export const playerTranslations = {
  vi: {
    page_title: 'Tra cứu người chơi',
    page_subtitle:
      'Phân tích 5 trục lối chơi, top 25 Thách Đấu theo khu vực và lịch sử 20 trận gần nhất.',
    select_region_aria: 'Chọn khu vực máy chủ',
    search_placeholder:
      'Nhập Riot ID (ví dụ Tên#{tag})...',
    searching: 'Đang tra cứu...',
    search_btn: 'Tra cứu',
    leaderboard_toggle: 'Bảng xếp hạng cao thủ',
    friends_label: 'Hội bạn:',
    no_friends: 'Chưa lưu người chơi nào',
    friend_lookup_title: 'Tra cứu {riotId} ({region})',
    default_tag_hint: 'Không nhập tag mặc định #{tag}',
    empty_intro_title:
      'Tra cứu hồ sơ, biểu đồ lối chơi 5 trục & lịch sử 20 trận TFT',
    empty_intro_desc:
      'Nhập Riot ID kèm tag hoặc mở bảng xếp hạng cao thủ để phân tích ngay phong cách chơi (Linh hoạt, kinh tế, chốt Top 1, ổn định, đè máu) và chuyển bàn cờ trận đấu sang trình xếp đội hình.',
    open_leaderboard_btn: 'Mở bảng xếp hạng cao thủ',

    // Leaderboard
    lb_aria: 'Bảng xếp hạng cao thủ TFT',
    lb_title: 'Bảng xếp hạng cao thủ (Top 25)',
    lb_title_gm: 'Bảng xếp hạng Đại Cao Thủ (Top 25)',
    lb_count: '{count} Thách Đấu',
    lb_count_gm: '{count} Đại Cao Thủ',
    lb_subtitle:
      'Nhấp vào kỳ thủ bất kỳ để xem hồ sơ, biểu đồ radar và lịch sử 20 trận.',
    lb_region_aria: 'Chọn khu vực bảng xếp hạng',
    lb_refresh_title: 'Làm mới dữ liệu Thách Đấu',
    lb_close_aria: 'Đóng bảng xếp hạng',
    lb_close_title: 'Thu gọn bảng xếp hạng',
    lb_error_title: 'Không thể tải Bảng Xếp Hạng ({region})',
    lb_retry_in: 'Thử lại sau {seconds}s',
    lb_retry: 'Thử lại',
    lb_empty: 'Chưa có dữ liệu Thách Đấu cho cụm máy chủ {region}.',
    lb_col_player: 'Kỳ thủ / Riot ID',
    lb_col_wl: 'Thắng / thua',
    lb_view_profile_aria: 'Xem hồ sơ {riotId}',
    lb_hot_streak: 'Chuỗi thắng',
    lb_fresh_blood: 'Tân binh',
    lb_footer_cache: 'Cache 30p · Nguồn:',

    // Match History List
    mh_aria_empty: 'Lịch sử đấu',
    mh_empty_matches:
      'Không tìm thấy trận đấu TFT nào gần đây cho người chơi này.',
    mh_aria: 'Lịch sử đấu gần nhất',
    mh_title: 'Lịch Sử Đấu ({filtered}/{total} Trận)',
    mh_clear_champ_title: 'Bỏ lọc theo tướng',
    mh_champ_chip: 'Tướng: {name}',
    mh_placement_filter_aria: 'Lọc theo thứ hạng',
    mh_champ_filter_aria: 'Lọc theo tướng đã chơi',
    mh_all_champions: 'Tất cả tướng ({count})',
    mh_champ_option: '{name} ({games} trận)',
    mh_frequent: 'Hay dùng:',
    mh_no_matching_filter: 'Không có trận đấu nào khớp với bộ lọc hiện tại.',
    mh_reset_filters: 'Đặt lại bộ lọc',
    mh_set_mismatch_notice:
      'Lịch sử đấu Riot Live hiện thuộc {liveSets} · Meta của trang đang theo Mùa {activeSet}.',

    // Match Detail Card
    md_bot4_label: 'HẠNG',
    md_set_badge_title: 'Phiên bản mùa giải thực tế của trận đấu từ Riot API',
    md_afk_title: 'Trận đấu dừng sớm với lượng vàng tích trữ lớn chưa tiêu',
    md_afk_label: 'AFK / tích vàng',
    md_survival_title: 'Thời gian sinh tồn',
    md_stage_title: 'Vòng dừng chân (Riot last_round = {lastRound})',
    md_stage_label: 'Vòng {stage}',
    md_level_label: 'Cấp {level}',
    md_gold_title: 'Số vàng còn lại khi kết thúc trận (Riot gold_left)',
    md_gold_label: '{gold}g dư',
    md_ko_title: 'Số đối thủ đã hạ gục',
    md_ko_label: '• Hạ {ko}',
    md_dmg_title: 'Tổng sát thương lên linh thú đối phương',
    md_dmg_label: '• {dmg} ST',
    md_empty_board: 'Không có tướng trên bàn cờ khi kết thúc trận đấu.',
    md_builder_title:
      'Chuyển toàn bộ tướng và trang bị trận này sang trình xếp đội hình',
    md_builder_cta: 'Mở bàn cờ trong Builder',
  },
  en: {
    page_title: 'Player lookup',
    page_subtitle:
      '5-axis playstyle radar, regional Top 25 Challenger leaderboard, and last 20 matches.',
    select_region_aria: 'Select server region',
    search_placeholder:
      'Enter Riot ID (e.g. Name#{tag})...',
    searching: 'Searching...',
    search_btn: 'Search',
    leaderboard_toggle: 'Challenger Leaderboard',
    friends_label: 'Friends:',
    no_friends: 'No saved players',
    friend_lookup_title: 'Look up {riotId} ({region})',
    default_tag_hint: 'Default tag #{tag} if omitted',
    empty_intro_title:
      'TFT Profile Lookup, 5-Axis Playstyle Radar & 20-Match History',
    empty_intro_desc:
      'Enter a Riot ID with Tag or open the Challenger Leaderboard to analyze playstyle (Flexibility, Econ & Tempo, Clutch Cap, Consistency, Aggression) and export match boards to the Builder.',
    open_leaderboard_btn: 'Open Challenger Leaderboard',

    // Leaderboard
    lb_aria: 'TFT Challenger Leaderboard',
    lb_title: 'Challenger Leaderboard (Top 25)',
    lb_title_gm: 'Grandmaster Leaderboard (Top 25)',
    lb_count: '{count} Challengers',
    lb_count_gm: '{count} Grandmasters',
    lb_subtitle:
      'Click any player to inspect their profile, playstyle radar, and last 20 matches.',
    lb_region_aria: 'Select leaderboard region',
    lb_refresh_title: 'Refresh Challenger data',
    lb_close_aria: 'Close leaderboard',
    lb_close_title: 'Collapse leaderboard',
    lb_error_title: 'Unable to load Leaderboard ({region})',
    lb_retry_in: 'Retry in {seconds}s',
    lb_retry: 'Retry',
    lb_empty: 'No Challenger data available for {region}.',
    lb_col_player: 'Player / Riot ID',
    lb_col_wl: 'W / L',
    lb_view_profile_aria: 'View {riotId} profile',
    lb_hot_streak: 'HOT STREAK',
    lb_fresh_blood: 'FRESH BLOOD',
    lb_footer_cache: '30m Cache · Source:',

    // Match History List
    mh_aria_empty: 'Match History',
    mh_empty_matches: 'No recent TFT matches found for this player.',
    mh_aria: 'Recent Match History',
    mh_title: 'Match History ({filtered}/{total} Games)',
    mh_clear_champ_title: 'Clear champion filter',
    mh_champ_chip: 'Champion: {name}',
    mh_placement_filter_aria: 'Filter by placement',
    mh_champ_filter_aria: 'Filter by champion played',
    mh_all_champions: 'All champions ({count})',
    mh_champ_option: '{name} ({games} games)',
    mh_frequent: 'Frequent:',
    mh_no_matching_filter: 'No matches match the current filters.',
    mh_reset_filters: 'Reset filters',
    mh_set_mismatch_notice:
      'Live Riot match history is currently on {liveSets} · The site tracks Set {activeSet} meta.',

    // Match Detail Card
    md_bot4_label: 'BOT 4',
    md_set_badge_title: 'Actual TFT set recorded by Riot Match API for this game',
    md_afk_title: 'Early exit with large unspent gold reserve',
    md_afk_label: 'AFK / GOLD HOARD',
    md_survival_title: 'Match survival duration',
    md_stage_title: 'Elimination stage (Riot last_round = {lastRound})',
    md_stage_label: 'Stage {stage}',
    md_level_label: 'Lvl {level}',
    md_gold_title: 'Remaining gold at match end (Riot gold_left)',
    md_gold_label: '{gold}g left',
    md_ko_title: 'Opponents eliminated',
    md_ko_label: '• {ko} KO',
    md_dmg_title: 'Total damage dealt to enemy Tacticians',
    md_dmg_label: '• {dmg} DMG',
    md_empty_board: 'No champions on the board at the end of the match.',
    md_builder_title:
      'Export all champions and items from this match to the Team Builder',
    md_builder_cta: 'Open Board in Builder',
  },
} as const;

export type PlayerTranslationKey = keyof typeof playerTranslations.vi;

export function getPlayerText(
  lang: SupportedLanguage,
  key: PlayerTranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = playerTranslations[lang] ?? playerTranslations.vi;
  let text: string = dict[key] ?? playerTranslations.vi[key] ?? key;

  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      text = text.replace(
        new RegExp(`\\{${paramKey}\\}`, 'g'),
        String(paramValue)
      );
    }
  }

  return text;
}

const REGION_NAMES: Record<RegionCode, { vi: string; en: string; short: string }> = {
  vn2: { vi: 'Việt Nam', en: 'Vietnam', short: 'VN2' },
  kr: { vi: 'Hàn Quốc', en: 'Korea', short: 'KR' },
  na1: { vi: 'Bắc Mỹ', en: 'North America', short: 'NA1' },
  euw1: { vi: 'Tây Âu', en: 'Europe West', short: 'EUW1' },
};

export function getLocalizedRegionLabel(
  code: RegionCode,
  isEn: boolean,
  variant: 'full' | 'name' = 'full'
): string {
  const meta = REGION_NAMES[code] ?? REGION_NAMES.vn2;
  const country = isEn ? meta.en : meta.vi;
  return variant === 'name' ? country : `${meta.short} (${country})`;
}

export function getLocalizedQueueName(
  queueId: number,
  gameType: string | undefined,
  fallbackVi: string | undefined,
  isEn: boolean
): string {
  if (!isEn) {
    if (fallbackVi && fallbackVi.trim()) return fallbackVi;
    switch (queueId) {
      case 1100:
        return 'Xếp hạng TFT';
      case 1090:
        return 'Đấu thường';
      case 1130:
        return 'Xúc Xắc Điên Cuồng';
      case 1160:
        return 'Cặp Đôi Hoàn Hảo';
      case 1170:
        return 'Kho Báu Choncc';
      case 1220:
        return 'Thử Thách Gà Máy (PvE)';
      case 6100:
      case 6110:
        return 'Tái hiện Mùa cũ';
      default:
        return gameType?.toLowerCase() === 'pairs'
          ? 'Cặp Đôi Hoàn Hảo'
          : 'Trận đấu TFT';
    }
  }

  switch (queueId) {
    case 1100:
      return 'Ranked TFT';
    case 1090:
      return 'Normal';
    case 1130:
      return 'Hyper Roll';
    case 1160:
      return 'Double Up';
    case 1170:
      return "Choncc's Treasure";
    case 1220:
      return "Tocker's Trials (PvE)";
    case 6100:
    case 6110:
      return 'Set Revival';
    default:
      if (gameType && gameType.toLowerCase() === 'pairs') {
        return 'Double Up';
      }
      return 'TFT Match';
  }
}

export function getLocalizedRiotErrorHeadline(
  status: number,
  code: string | undefined,
  isEn: boolean
): string {
  if (!isEn) {
    switch (status) {
      case 401:
        return 'Thiếu hoặc sai định dạng Riot API key (HTTP 401)';
      case 403:
        return 'Riot API key hết hạn hoặc bị từ chối quyền truy cập (HTTP 403)';
      case 404:
        return 'Không tìm thấy kỳ thủ trên khu vực đã chọn (HTTP 404)';
      case 429:
        return code === 'COOLDOWN_ACTIVE'
          ? 'Đang trong thời gian chờ làm mới 5 phút (HTTP 429)'
          : 'Vượt giới hạn tốc độ Riot API (HTTP 429)';
      case 400:
        return 'Thông tin Riot ID không hợp lệ (HTTP 400)';
      default:
        return `Lỗi truy vấn Riot API (HTTP ${status})`;
    }
  }

  switch (status) {
    case 401:
      return code === 'MISSING_API_KEY'
        ? 'Missing Riot API Key configuration (HTTP 401)'
        : 'Missing or invalid Riot API Key (HTTP 401)';
    case 403:
      return 'Riot API Key expired or access forbidden (HTTP 403)';
    case 404:
      return 'Player not found in selected region (HTTP 404)';
    case 429:
      return code === 'COOLDOWN_ACTIVE'
        ? '5-minute refresh cooldown active (HTTP 429)'
        : 'Riot API rate limit exceeded (HTTP 429)';
    case 400:
      return 'Invalid Riot ID format (HTTP 400)';
    default:
      return `Riot API request failed (HTTP ${status})`;
  }
}

const VIETNAMESE_CHAR_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

export function getLocalizedRiotErrorMessage(
  isEn: boolean,
  status: number,
  code: string | undefined,
  rawMessage: string | undefined,
  retryAfterSeconds?: number,
  targetRegion?: RegionCode
): string {
  const trimmed = (rawMessage || '').trim();

  if (!isEn) {
    if (code === 'NETWORK_ERROR') {
      return targetRegion
        ? 'Lỗi kết nối mạng khi tải bảng xếp hạng Thách Đấu. Vui lòng thử lại.'
        : 'Lỗi kết nối mạng khi truy vấn hồ sơ Riot API. Vui lòng thử lại.';
    }
    if (trimmed && !/^failed to fetch|^unexpected token|^networkerror/i.test(trimmed)) {
      return trimmed;
    }
    if (targetRegion) {
      return `Không thể tải bảng xếp hạng khu vực ${targetRegion.toUpperCase()} (HTTP ${status}).`;
    }
    return status === 404
      ? 'Không tìm thấy dữ liệu người chơi.'
      : `Không thể truy vấn hồ sơ người chơi (HTTP ${status}).`;
  }

  // English mode: translate structured Riot API codes & statuses deterministically
  if (code === 'BAD_REQUEST' || status === 400) {
    return 'Invalid Riot API request (HTTP 400). Please check the Riot ID and Tag.';
  }
  if (code === 'MISSING_API_KEY') {
    return 'Riot API Key is missing or misconfigured on the server (HTTP 401).';
  }
  if (code === 'INVALID_API_KEY' || status === 401) {
    return 'Riot API Key is missing or malformed (HTTP 401).';
  }
  if (code === 'FORBIDDEN_API_KEY' || status === 403) {
    return 'Riot API Key has expired (24h limit) or access was denied (HTTP 403). Please update the key at developer.riotgames.com.';
  }
  if (code === 'NOT_FOUND' || status === 404) {
    const match = trimmed.match(
      /Không tìm thấy người chơi "([^"]+)" trên khu vực ([A-Z0-9]+)/i
    );
    if (match) {
      return `Player "${match[1]}" was not found on ${match[2].toUpperCase()} (HTTP 404). Please verify the Riot ID and Tag.`;
    }
    return 'Player or match data was not found on Riot servers (HTTP 404). Please verify the Riot ID and Tag.';
  }
  if (code === 'COOLDOWN_ACTIVE') {
    return retryAfterSeconds && retryAfterSeconds > 0
      ? `Refresh cooldown active (5m anti-spam). Please wait ${retryAfterSeconds}s before refreshing.`
      : 'Refresh cooldown active (5m anti-spam). Please wait before refreshing.';
  }
  if (code === 'RATE_LIMITED' || status === 429) {
    return retryAfterSeconds && retryAfterSeconds > 0
      ? `Riot API rate limit reached (HTTP 429). Please retry in ${retryAfterSeconds}s.`
      : 'Riot API rate limit reached (HTTP 429). Please retry shortly.';
  }
  if (code === 'NETWORK_ERROR') {
    return targetRegion
      ? 'Network error while loading the Challenger Leaderboard.'
      : 'Network error while querying Riot API player profile.';
  }
  if (code === 'UPSTREAM_ERROR' || status >= 500) {
    if (trimmed && !VIETNAMESE_CHAR_RE.test(trimmed)) {
      return trimmed;
    }
    if (targetRegion) {
      return `Unable to load Challenger Leaderboard for ${targetRegion.toUpperCase()} (HTTP ${status}).`;
    }
    return `Riot API returned upstream error HTTP ${status}.`;
  }

  if (trimmed && !VIETNAMESE_CHAR_RE.test(trimmed)) {
    return trimmed;
  }

  if (targetRegion) {
    return `Unable to load Challenger Leaderboard for ${targetRegion.toUpperCase()} (HTTP ${status}).`;
  }
  return `Unable to query player profile (HTTP ${status}).`;
}

export function formatTimeAgoLocalized(
  timestamp: number,
  isEn: boolean,
  isMounted: boolean
): string {
  if (!isMounted) return '—';
  const diff = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes < 60) {
    const m = Math.max(1, minutes);
    return isEn ? `${m}m ago` : `${m} phút trước`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return isEn ? `${hours}h ago` : `${hours} giờ trước`;
  }
  const days = Math.floor(hours / 24);
  return isEn ? `${days}d ago` : `${days} ngày trước`;
}

export function parseActiveSetNumber(
  setId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'
): number | null {
  const match = setId.match(/(\d{1,2})/);
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Formats a concise, accurate Set/Patch badge for a match row (e.g. `Mùa 18`, `Mùa 18 · 18.7`,
 * `Set 18`, `Set 18 · 18.7`). Only appends `parsedPatch` when already validated against `tftSetNumber`.
 */
export function formatMatchSetBadge(
  tftSetNumber: number | undefined,
  parsedPatch: string | undefined,
  isEn: boolean
): string | null {
  if (typeof tftSetNumber !== 'number' || !Number.isFinite(tftSetNumber) || tftSetNumber <= 0) {
    return null;
  }
  const setLabel = isEn ? `Set ${tftSetNumber}` : `Mùa ${tftSetNumber}`;
  const cleanPatch = parsedPatch?.trim();
  if (cleanPatch && !cleanPatch.includes('?')) {
    const major = parseInt(cleanPatch.split('.')[0] || '', 10);
    if (major === tftSetNumber) {
      return `${setLabel} · ${cleanPatch}`;
    }
  }
  return setLabel;
}

function isHistoricalSet18Identifier(id?: string): boolean {
  if (!id) return false;
  return /^da_/i.test(id.trim()) || /^tft18_/i.test(id.trim());
}

export function getLocalizedUnitName(
  unit: Pick<PlayerUnitMatch, 'characterId' | 'nameVi' | 'nameEn'>,
  lang: SupportedLanguage
): string {
  // Trust verified Set 18 codex localization directly so Set 19 entity-resolver never hijacks Set 18 units
  if (isHistoricalSet18Identifier(unit.characterId)) {
    if (lang === 'en') {
      return unit.nameEn || unit.nameVi || unit.characterId;
    }
    return unit.nameVi || unit.nameEn || unit.characterId;
  }

  const lookupKey = unit.characterId || unit.nameEn || unit.nameVi;
  const resolved = lookupKey ? resolveUnit(lookupKey, { lang }) : null;
  if (resolved?.name) return resolved.name;
  if (lang === 'en') {
    return unit.nameEn || unit.nameVi || unit.characterId;
  }
  return unit.nameVi || unit.nameEn || unit.characterId;
}

export function getLocalizedTraitName(
  trait: Pick<PlayerTraitMatch, 'traitId' | 'nameVi' | 'nameEn'>,
  lang: SupportedLanguage
): string {
  // Trust verified Set 18 trait localization directly so Set 19 resolver never maps DA_18_Slayer (Tàn Phá) -> Đồ Tể
  if (isHistoricalSet18Identifier(trait.traitId)) {
    if (lang === 'en') {
      return trait.nameEn || trait.nameVi || trait.traitId;
    }
    return trait.nameVi || trait.nameEn || trait.traitId;
  }

  const lookupKey = trait.traitId || trait.nameVi;
  const resolved = lookupKey ? resolveTrait(lookupKey, { lang }) : null;
  if (resolved?.name) return resolved.name;
  if (lang === 'en') {
    return trait.nameEn || trait.nameVi || trait.traitId;
  }
  return trait.nameVi || trait.nameEn || trait.traitId;
}

export function localizeChallengerFallbackName(
  gameName: string,
  isEn: boolean
): string {
  if (!isEn) return gameName;
  const match = gameName.match(/^Thách Đấu #(\d+)$/i);
  if (match) {
    return `Challenger #${match[1]}`;
  }
  return gameName;
}
