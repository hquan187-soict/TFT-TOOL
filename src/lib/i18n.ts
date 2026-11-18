export type Language = 'vi' | 'en';

export const translations = {
  vi: {
    // Navigation
    nav_meta_comps: 'Đội Hình Meta',
    nav_item_flex: 'Xoay Bài & Tra Cứu',
    nav_database: 'Thông Số & Bách Khoa',
    nav_builder: 'Xếp Đội Hình',
    nav_history: 'Lịch Sử Đấu',
    nav_admin: 'Admin',
    nav_season: 'MÙA',
    nav_live: 'Trực Tiếp',
    nav_patch: 'Bản 14.23',
    nav_settings: 'Cài Đặt',

    // Preferences & Settings Modal
    settings_title: 'Tùy Chọn & Cài Đặt',
    settings_desc: 'Tùy chỉnh giao diện, cỡ chữ, phông chữ và ngôn ngữ thi đấu.',
    theme_title: 'Giao Diện (Theme)',
    theme_dark: 'Tối (Obsidian)',
    theme_dark_desc: 'Obsidian #090B10 sắc nét, bảo vệ mắt khi leo rank ban đêm.',
    theme_light: 'Sáng (Slate)',
    theme_light_desc: 'Slate #F8FAFC sạch sẽ, tương phản cao rõ từng viền tướng.',
    language_title: 'Ngôn Ngữ (Language)',
    lang_vi: 'Tiếng Việt',
    lang_en: 'English',
    font_size_title: 'Cỡ Chữ (Font Size Scale)',
    font_size_sm: 'Nhỏ (14px - Compact)',
    font_size_md: 'Vừa (16px - Chuẩn 100%)',
    font_size_lg: 'Lớn (18px - Dễ Đọc 112%)',
    font_family_title: 'Phông Chữ (Font Family)',
    font_family_be_vietnam: 'Be Vietnam Pro (Mặc định - Chuẩn dấu tiếng Việt)',
    font_family_plus_jakarta: 'Plus Jakarta Sans (Hình học hiện đại)',
    font_family_jetbrains: 'JetBrains Mono (Esports Monospace)',
    preview_title: 'Xem Trước Telemetry Trực Tiếp',
    btn_reset: 'Khôi Phục Mặc Định',
    btn_close: 'Đóng',
    btn_save: 'Hoàn Tất',

    // Telemetry & Stats
    avg_place: 'Hạng TB',
    top4_rate: 'Tỉ Lệ Top 4',
    win_rate: 'Tỉ Lệ Thắng',
    pick_rate: 'Tỉ Lệ Chọn',
    games_count: 'Số Trận',
    matches: 'Trận',
    rank: 'Hạng',
    score: 'Điểm',
    tier: 'Hạng Bài',
    sample_matches: 'trận đấu phân tích',

    // Comp & Board
    frontline: 'Tiền Tuyến',
    backline: 'Hậu Phương',
    core_units: 'Tướng Chủ Lực',
    tank_units: 'Tướng Chống Chịu',
    bis_items: 'Trang Bị Chuẩn (BiS)',
    recommended_augments: 'Nâng Cấp Khuyên Dùng',
    playstyle: 'Lối Chơi',
    early_game: 'Đầu Trận',
    roll_timing: 'Thời Điểm Roll',
    pro_tips: 'Lưu Ý & Mẹo Leo Rank',
    spicy_badge: 'Bài Dị',
    spicy_desc: 'Bài Dị Đang Leo Rank',
    pinned_badge: 'Đã Ghim',
    hot_meta: 'HOT META',
    match_rate: '% Khớp Đồ',
    slam_now: 'Slam ngay',
    copy_share_link: 'Sao chép Link Chia Sẻ',
    link_copied: 'Đã sao chép link vào clipboard!',
    copy_team_planner: 'Sao chép mã Team Planner',
    copy_team_planner_short: 'Mã Đội',
    copied_team_planner: 'Đã chép mã đội! Dán trực tiếp vào Team Planner trong game',
    pagination_show_more: 'Xem thêm đội hình (Hiển thị {current} / {total})',
    pagination_collapse: 'Thu gọn (Về {count} bài đầu)',
    pagination_show_all: 'Hiển thị tất cả ({total} bài)',
    pagination_all_shown: 'Đã hiển thị tất cả {total} đội hình',

    // Filters
    filter_all: 'Tất Cả',
    filter_tier: 'Hạng',
    filter_region: 'Khu Vực',
    filter_view_mode: 'Chế Độ Xem',
    filter_search_champ: 'Tìm theo Tướng, Tộc hoặc Tên bài...',
    filter_champ_placeholder: 'Nhập tên tướng...',
    filter_comps_count: 'đội hình',

    // Item Flex & Search
    tab_item_flex: 'Xoay Bài Theo Đồ',
    tab_encyclopedia: 'Tra Cứu Tướng & Đồ',
    bench_title: 'Hàng Chờ Mảnh Đồ',
    bench_clear: 'Xóa Hết',
    craftable_title: 'Đồ Hoàn Chỉnh Ghép Được',
    craftable_empty: 'Chưa đủ mảnh đồ để ghép trang bị hoàn chỉnh.',
    matched_comps_title: 'Đội Hình Khớp Đồ Nhất',
    matched_comps_empty: 'Chọn các mảnh đồ trên hàng chờ để gợi ý đội hình phù hợp nhất.',

    // Database & Telemetry Hub
    db_title: 'Thông Số & Bách Khoa Toàn Thư',
    db_subtitle: 'Tỉ lệ roll cửa hàng, cơ chế hộp báu vật Mùa 18, thông số kỹ năng tướng, mốc kích hoạt tộc/hệ và kho trang bị.',
    db_tab_odds: 'Tỉ Lệ & Cơ Chế Mùa',
    db_tab_champions: 'Bách Khoa Tướng',
    db_tab_traits: 'Tộc & Hệ',
    db_tab_items: 'Kho Trang Bị & Ấn',

    // Common
    loading: 'Đang tải...',
    no_results: 'Không tìm thấy kết quả phù hợp.',
    refresh: 'Làm mới',
    refresh_cooldown: 'Chờ {seconds}s để làm mới',
  },
  en: {
    // Navigation
    nav_meta_comps: 'Meta Comps',
    nav_item_flex: 'Flex & Database',
    nav_database: 'Stats & Codex',
    nav_builder: 'Team Builder',
    nav_history: 'Match History',
    nav_admin: 'Admin',
    nav_season: 'SET',
    nav_live: 'Live',
    nav_patch: 'Patch 14.23',
    nav_settings: 'Settings',

    // Preferences & Settings Modal
    settings_title: 'Preferences & Settings',
    settings_desc: 'Customize theme, font size, typography, and competition language.',
    theme_title: 'Theme & Appearance',
    theme_dark: 'Dark (Obsidian)',
    theme_dark_desc: 'Obsidian #090B10, eliminates eye strain during late-night grinds.',
    theme_light: 'Light (Slate)',
    theme_light_desc: 'Clean slate #F8FAFC, high contrast highlighting champion cost borders.',
    language_title: 'Display Language',
    lang_vi: 'Tiếng Việt',
    lang_en: 'English',
    font_size_title: 'Font Scale & Readability',
    font_size_sm: 'Compact (14px - Small)',
    font_size_md: 'Medium (16px - Default 100%)',
    font_size_lg: 'Large (18px - Readable 112%)',
    font_family_title: 'Font Family',
    font_family_be_vietnam: 'Be Vietnam Pro (Default - Crisp Vietnamese)',
    font_family_plus_jakarta: 'Plus Jakarta Sans (Modern Geometric)',
    font_family_jetbrains: 'JetBrains Mono (Esports Monospace)',
    preview_title: 'Live Telemetry Preview',
    btn_reset: 'Reset to Defaults',
    btn_close: 'Close',
    btn_save: 'Done',

    // Telemetry & Stats
    avg_place: 'Avg Place',
    top4_rate: 'Top 4%',
    win_rate: 'Win%',
    pick_rate: 'Pick Rate',
    games_count: 'Games',
    matches: 'Matches',
    rank: 'Rank',
    score: 'Score',
    tier: 'Tier',
    sample_matches: 'analyzed matches',

    // Comp & Board
    frontline: 'Frontline',
    backline: 'Backline',
    core_units: 'Carry Units',
    tank_units: 'Tank Units',
    bis_items: 'Best in Slot (BiS)',
    recommended_augments: 'Recommended Augments',
    playstyle: 'Playstyle',
    early_game: 'Early Game',
    roll_timing: 'Roll Timing',
    pro_tips: 'Pro Tips & Notes',
    spicy_badge: 'Spicy Off-Meta',
    spicy_desc: 'Climbing Spicy Off-Meta',
    pinned_badge: 'Pinned',
    hot_meta: 'HOT META',
    match_rate: 'BiS Match %',
    slam_now: 'Slam now',
    copy_share_link: 'Copy Share Link',
    link_copied: 'Copied link to clipboard!',
    copy_team_planner: 'Copy Team Planner Code',
    copy_team_planner_short: 'Team Code',
    copied_team_planner: 'Copied Team Planner code! Paste directly into in-game Team Planner',
    pagination_show_more: 'Load More Comps (Showing {current} of {total})',
    pagination_collapse: 'Collapse (Back to {count})',
    pagination_show_all: 'Show all ({total} comps)',
    pagination_all_shown: 'All {total} comps loaded',

    // Filters
    filter_all: 'All',
    filter_tier: 'Tier',
    filter_region: 'Region',
    filter_view_mode: 'View Mode',
    filter_search_champ: 'Search champion, trait or comp name...',
    filter_champ_placeholder: 'Type champion name...',
    filter_comps_count: 'comps',

    // Item Flex & Search
    tab_item_flex: 'Item Flex Solver',
    tab_encyclopedia: 'Champions & Items',
    bench_title: 'Item Bench',
    bench_clear: 'Clear All',
    craftable_title: 'Craftable Completed Items',
    craftable_empty: 'Not enough item components on bench to craft completed items.',
    matched_comps_title: 'Top Matched Meta Comps',
    matched_comps_empty: 'Select components on your bench to calculate best comps.',

    // Database & Telemetry Hub
    db_title: 'Telemetry & Set Encyclopedia',
    db_subtitle: 'Shop rolling odds, Set 18 loot & mechanic tables, deep champion abilities, trait breakpoints, and complete item codex.',
    db_tab_odds: 'Game Odds & Set Tables',
    db_tab_champions: 'Champion Inspector',
    db_tab_traits: 'Traits & Breakpoints',
    db_tab_items: 'Item & Emblem Codex',

    // Common
    loading: 'Loading...',
    no_results: 'No matching results found.',
    refresh: 'Refresh',
    refresh_cooldown: 'Wait {seconds}s to refresh',
  },
} as const;

export type TranslationKey = keyof typeof translations.vi;

export function getTranslation(
  lang: Language,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = translations[lang] || translations.vi;
  let text: string = dict[key] || translations.vi[key] || key;
  if (params) {
    Object.entries(params).forEach(([paramKey, val]) => {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
    });
  }
  return text;
}
