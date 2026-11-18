# Project Tasks & Verification Checklist

- [x] **Task 1: Fix Supabase upsert error in `scripts/sync-cdragon.ts` and sync all 4,330 TFT18 entities.**
  - [x] Deduplicate by entity `id` via `Map` to prevent PostgreSQL batch collision.
  - [x] Implement chunked upserts of 250 items with real-time progress logging.
  - [x] Sanitize Supabase admin client URL/Key (clean trailing slashes and quotes).
  - [x] Diagnose and resolve transient HTTP 555 gateway response when connecting with `sb_secret_` service role key, verifying all 18 batches complete cleanly.
  - [x] Verified exact row count: all 4,330 entities (91 champions, 36 traits, 2,365 items, 1,838 augments) synced in Supabase `public.static_entities`.

- [x] **Task 2: Configure Riot API Key & verify `scripts/crawl-meta.ts` (Round-Robin + Jaccard clustering + Spicy Off-Meta flag).**
  - [x] Build token-bucket rate limiter with exponential backoff on HTTP 429.
  - [x] Implement Jaccard similarity ($\ge 70\%$) clustering and 3-BiS item calculation.
  - [x] Implement admin column preservation logic on upsert.
  - [x] Implement `public.processed_matches` deduplication and PUUID resolution fallback.
  - [x] Resolve PostgreSQL batch collision error (`ON CONFLICT DO UPDATE cannot affect row a second time`) via signature merging and chunking.
  - [x] Test live crawler crawl with active Riot API key on `vn2`: successfully crawled 50 matches (46 unique recorded) and upserted 90 live meta comps into Supabase.

- [x] **Task 3: Wire Home Page (`src/app/page.tsx`) to live Supabase `meta_comps` & `static_entities` with Tier/Region/Spicy filters.**
  - [x] Create starter mock and live database fallback query.
  - [x] Fetch `meta_comps` + `static_entities` in parallel with ISR `revalidate = 300`.
  - [x] Enrich `core_units` and `board_positioning` with Vietnamese names/icons from `static_entities`.
  - [x] Sort comps: `is_pinned` → `tier_override` (S>A>B>C) → `avg_placement` ascending.
  - [x] Implement `MetaFilterBar` client component: Hạng (Tier), Khu vực (Region), Chế độ xem, Tìm theo Tướng.
  - [x] Implement `CompListClient` client component with `useMemo` filter + zero-reload filtering.
  - [x] Add region badges (VN2/KR/NA1/EUW1), spicy off-meta badge 🌶️, and HOT META pin to `CompCard`.
  - [x] Enhanced `CompCard` expanded view: trait style dots, augment section, early-game units row.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build` (✓ 4/4 pages, ISR 5min).

- [x] **Task 3.5: Critical Data Pipeline Fix, Set 13 Deletion & Pro Esports UI/UX Overhaul.**
  - [x] Completely removed all hardcoded Set 13 mock data (`Corki`, `Rumble`, `Tái Chế`, `Silco`) from `src/app/page.tsx`, `scripts/crawl-meta.ts`, `scripts/sync-cdragon.ts`, and `CompEditor.tsx`.
  - [x] Created `src/lib/data/baseline-comps.ts` with 6 authentic `TFT18` meta comps (*Thần Rừng Ezreal*, *Hoa Linh Sett*, *Tiên Hắc Ám Morgana*, *Gai Đen Malphite*, *Tiên Linh Rakan*, *Lên 9 Exodia Lux*) strictly verified against CDragon HTTP 200 URLs.
  - [x] Created `scripts/seed-tft18-comps.ts` (`npm run seed:comps`) to seed baseline comps directly into Supabase.
  - [x] Created `src/lib/items.ts` and `src/components/ui/ItemIcon.tsx` with recipe tooltips and automatic URL normalization fixing 404s.
  - [x] Fixed `ChampionIcon.tsx` carry/tank clipped badges with dedicated non-clipped micro-pills above avatars.
  - [x] Updated `AGENTS.md` and `docs/DESIGN.md` with `design-taste-frontend`, `impeccable`, and `frontend-design` standards (banning AI slop, emojis in stats/buttons, glowing app halos).
  - [x] Streamlined top navbar (`52px` height) with geometric `TFT.VN` wordmark, `MÙA 18` badge, and live telemetry dot.
  - [x] Fixed clipped title header on Home Page (`src/app/page.tsx`).
  - [x] Built compact single-row `MetaFilterBar` and high-density collapsed `CompCard` (`~76px` height) with `tabular-nums` columns.
  - [x] Built True CSS Hexagonal 28-Hex Board (`HexBoard.tsx`) with `clip-path: polygon(...)`, authentic odd-row offsets, cost borders, and tactical labels.
  - [x] Fixed Node v24 Windows `readlink` EISDIR webpack compilation issue via `scripts/patch-node24.js` in `package.json`.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build` (✓ 4/4 pages).

- [x] **Task 4: Build Smart Item Flex & Encyclopedia Page (`src/app/items/page.tsx`).**
  - [x] Build interactive 9-component bench selector (Hàng Chờ Mảnh Đồ) with click-to-add/remove, duplicate support, and clear-all.
  - [x] Compute craftable completed items in real-time from bench using multiset matching against TFT_STANDARD_ITEMS recipe map.
  - [x] Smart Comp Matcher: score all active meta_comps by BiS item overlap, display Top 3 with "% Khớp Đồ" badge and "Slam ngay" highlight.
  - [x] Champion Encyclopedia: filterable grid by Cost (1–5g), Trait, Unlockable status, and free-text search with per-champion BiS items from meta_comps.
  - [x] Champion detail panel: stats grid (Máu/SMCK/Tốc Đánh/Giáp/Kháng Phép/Tầm Đánh/Năng Lượng), traits, BiS items, unlock condition (Set 19).
  - [x] Navbar updated: merged "Xoay Bài Theo Đồ" + "Tra Cứu" into single "Xoay Bài & Tra Cứu" link pointing to `/items`.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build`.

- [x] **Task 5: Build lightweight Secret-Key Admin Editor (`/admin`) for custom Vietnamese comp names, tier overrides, and tips.**
  - [x] Implement secret key gate (`ADMIN_SECRET_KEY`) with server actions (`verifyAdminKey`, `checkAdminSession`, `logoutAdmin`) and HTTP-only cookie + localStorage rehydration.
  - [x] Build comp list for active set (`TFT18`) with real-time search, tier pills (S/A/B/C/Pinned), and refresh/logout controls.
  - [x] Create comprehensive comp editor (`CompEditor`): rename comps (`custom_name`), toggle `is_pinned` (HOT META), override tier (`Auto`, `S`, `A`, `B`, `C`), playstyle, item priority, recommended augments, `early_game`, `roll_timing`, and multiline Vietnamese tips.
  - [x] Build interactive 28-hex (4x7) mini board editor (`BoardEditor`): click empty hex to place champions, click placed champion to assign up to 3 items with item picker, remove individual items, remove champion, or clear board, saving to `board_positioning` JSONB.
  - [x] Invalidate public home page ISR cache immediately via `revalidatePath('/')` on save.
  - [x] Verified with `npm run typecheck` (0 errors) and `npm run build` (✓ 4/4 pages, /admin dynamic server route).

- [x] **Task 6: Build VN2 Player Lookup (`/player`) with 5-min Supabase/ISR caching & URL-encoded Team Builder (`/builder`).**
  - [x] Implemented multi-region player lookup (`VN2`, `KR`, `NA1`, `EUW1`) via Riot Account-v1 (`by-riot-id`) -> TFT-Summoner-v1 -> TFT-Match-v1 (last 10 matches).
  - [x] Added 5-minute Rate-Limit Shield using Next.js `unstable_cache` keyed by `region:gameName:tagLine` and manual "Làm mới" action respecting 5-minute cooldown.
  - [x] Enriched player match history with Vietnamese localized champion names, cost borders, star ratings, and CommunityDragon item icons.
  - [x] Built interactive 28-hex (4x7) Team Builder (`/builder`) with click-to-place and drag-and-drop units, 3-item equipping, and 1★/2★/3★ star toggling.
  - [x] Implemented dynamic trait synergy calculator respecting the TFT duplicate champion rule (duplicates do not double-count traits) with bronze/silver/gold/prismatic style badges.
  - [x] Implemented Zero-DB compressed Base64 URL parameter serialization (`?code=...`) with one-click "Sao chép Link Chia Sẻ" button.
  - [x] Verified with 24/24 automated test assertions in `scripts/verify-task6.ts`, `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [ ] **Task 7: Deploy to Vercel & activate GitHub Actions 30-minute crawler workflow.**
  - [ ] Configure repository secrets on GitHub (`RIOT_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
  - [ ] Trigger manual workflow test on GitHub Actions and verify execution.
  - [ ] Deploy frontend to Vercel with environment variable configuration.

- [x] **Task 8: Fix Item ID Resolution, Match History Items, UI Bugs & Navigation Speed.**
  - [x] Built unified, resilient item resolver `src/lib/adapters/item-resolver.ts` (`resolveItemEntity`, `buildItemEntityMap`, `normalizeItemKey`) normalizing case, stripping set prefixes (`DA_`, `TFT18_`, `TFT_Item_`), matching aliases, and guaranteeing valid CommunityDragon `.png` URLs.
  - [x] Repaired all 92 meta comps in Supabase `public.meta_comps` (1,296 item URLs repaired, eliminating legacy `assets/items/tft/` 404 paths).
  - [x] Updated `src/lib/items.ts`: fixed `steadfast_heart` icon URL to `tft_item_nightharvester.png`, added missing standard items (`hextech_gunblade`, `power_gauntlet`, `sunfire_cape`, `adaptive_helm`, `spectral_gauntlet`, `thiefs_gloves`, `runaans_hurricane`, `statikk_shiv`, `tacticians_crown`), and routed `resolveItem` through `resolveItemEntity`.
  - [x] Applied `resolveItemEntity` across Home Page (`CompCard` BiS items), Team Builder (`/builder` item grid fixing `[T]` box), and Player Match History (`/player` fixing wrong/duplicate Infinity Edge icons).
  - [x] Fixed raw LaTeX bug in Player Lookup (`PlayerSummary.tsx`): replaced `Mới nhất $\rightarrow$ Cũ hơn` with clean Unicode `Mới nhất → Cũ hơn`.
  - [x] Made top navigation instant & lag-free: added explicit Next.js `<Link prefetch={true}>` and immediate active-state highlight in `Navbar.tsx`.
  - [x] Created instant skeleton loading screens: `src/app/loading.tsx`, `src/app/items/loading.tsx`, `src/app/player/loading.tsx`, and `src/app/builder/loading.tsx` for `< 50ms` perceived route transitions.
  - [x] Verified with 43/43 automated test assertions in `scripts/verify-task8.ts`, `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 9: Global Preferences Provider (Dark/Light Mode, Font Family, Font Scale, VI/EN Language) & Navbar Polish.**
  - [x] Created Global Preferences Context (`src/context/PreferencesContext.tsx`) with localStorage persistence and automatic `data-theme`, `data-font-scale`, `data-font-family`, and `lang` synchronization on `<html>`.
  - [x] Configured Google Fonts via `next/font/google`: `Be Vietnam Pro` (default crisp Vietnamese diacritics), `Plus Jakarta Sans`, and `JetBrains Mono` with variable classes and zero-FOUC anti-flash script.
  - [x] Implemented 3-level Font Size Scaling (`sm` 14px Compact, `md` 16px Default 100%, `lg` 18px Readable 112%) using clean root `rem` scaling.
  - [x] Configured semantic CSS variable palette (`--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--text-primary`, `--text-secondary`, `--border-subtle`) in `globals.css` with high-contrast light mode styling and `champion-cost-border` drop-shadow clarity.
  - [x] Created clean typed UI translation dictionary `src/lib/i18n.ts` covering 78 keys across navigation, settings, telemetry labels (`Hạng TB` / `Avg Place`, `Tỉ Lệ Top 4` / `Top 4%`, `Tỉ Lệ Thắng` / `Win%`, `Tỉ Lệ Chọn` / `Pick Rate`), and controls with parameter interpolation.
  - [x] Built MetaTFT-inspired top-right utility cluster in `Navbar.tsx`: quick VI/EN badge switcher, quick Moon/Sun theme toggle, and sleek Settings button (`Settings2` icon).
  - [x] Built interactive Settings Modal (`SettingsModal.tsx`) supporting live switching of Theme, Language, Font Family, Font Scale with live telemetry preview card and reset defaults.
  - [x] Verified with 48/48 automated assertions in `scripts/verify-task9.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 10: MetaTFT-Inspired Home Page (Collapsed by Default, Pagination, Trait Header & In-Game Team Planner Code).**
  - [x] Enforced strict collapsed accordion state (`defaultExpanded = false`) for all `CompCard` instances on initial load, eliminating DOM bloat and visual clutter.
  - [x] Implemented blazing-fast 10-item pagination in `CompListClient.tsx` with `"Xem thêm đội hình (Hiển thị 10 / 94)"` button, `"Thu gọn"` button, and `"Hiển thị tất cả"` option with automatic reset on filter/search changes.
  - [x] Redesigned `CompCard.tsx` following MetaTFT visual hierarchy: Left Zone (Tier badge, name, playstyle, region tags, Spicy badge), Center Zone (active Trait pills with counts directly above 48px core champion avatars with cost borders, star ratings, and 18px BiS items), Right Zone (tabular telemetry numbers, quick Team Planner copy button, and expand chevron).
  - [x] Created `src/lib/adapters/team-planner-code.ts` mapping 65 official Set 18 CommunityDragon champion codes to Riot's 12-bit hex Team Planner format (`02` + 10x3-hex slots + `TFTSet18`).
  - [x] Added 1-click **"Sao chép mã đội"** button on collapsed card action bar and inside expanded panel with clipboard copy, toast feedback (`"Đã chép mã đội! Dán trực tiếp vào Team Planner trong game"`), and set ID badge.
  - [x] Verified with 33/33 automated assertions in `scripts/verify-task10.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 11: Upgrade Smart Item Flex (10 Components: Spatula + Frying Pan + Emblem Recipes) & Team Builder (Artifacts, Emblems, Special Items).**
  - [x] Upgraded Smart Item Flex to 10 distinct base components in `BenchSelector.tsx` (`Kiếm B.F`, `Cung Gỗ`, `Gậy Quá Khổ`, `Nước Mắt Nữ Thần`, `Giáp Lưới`, `Áo Choàng Bạc`, `Đai Khổng Lồ`, `Găng Đấu Tập`, `Xẻng Vàng`, `Chảo Vàng`) with responsive `grid-cols-5 sm:grid-cols-10` layout and up to 10-piece bench capacity.
  - [x] Created full Standard + Emblem Crafting Matrix: dynamically generates all completed items and 16 craftable emblems (`Xẻng Vàng + Mảnh cơ bản` and `Chảo Vàng + Mảnh cơ bản`), plus 3 Tactician combinations (`Vương Miện Chiến Thuật`, `Áo Choàng Chiến Thuật`, `Lá Chắn Chiến Thuật`).
  - [x] Enhanced `CraftableItems.tsx` with category filter tabs (`Tất cả`, `Trang bị`, `Ấn Tộc/Hệ`), high-contrast emblem indicators, and exact two-component recipe equations.
  - [x] Upgraded Smart Comp Matcher (`CompMatcher.tsx` & `ItemFlexClient.tsx`) with `resolveItem` integration: ranks Top 5 comps by `% Khớp Đồ`, highlights `Slam ngay` items, and computes `Ưu tiên Đi Chợ` (Carousel Priority) identifying the exact missing component needed to finish carry/tank BiS items.
  - [x] Upgraded Team Builder (`ItemPicker.tsx`) with 4 clean armory category tabs (`Trang Bị Ghép`, `Ấn Tộc/Hệ`, `Tạo Tác (Ornn)`, `Trang Bị Đặc Biệt`) supporting drag-and-drop and 1-click equipping for all 60+ items.
  - [x] Added In-Game Team Planner Code export to Team Builder (`BuilderClient.tsx`): 1-click **"Mã Đội (In-Game)"** button generating Riot's 12-bit hex code with instant clipboard copy and clear guidance toast.
  - [x] Verified with 47/47 automated assertions in `scripts/verify-task11.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 7/7 pages compiled).

- [x] **Task 12: Build "Thông Số & Bách Khoa" Hub (`src/app/database/page.tsx`).**
  - [x] Added `"Thông Số & Bách Khoa"` (`nav_database`) to the top navigation bar (`src/components/layout/Navbar.tsx`) with desktop + mobile horizontal navigation strip and `VI / EN` translations in `src/lib/i18n.ts`.
  - [x] **Tab 1 — Tỉ Lệ & Cơ Chế Mùa (`OddsAndMechanicsTab.tsx` & `src/lib/data/set-tables.ts`):**
    - [x] Built Shop Rolling Odds Table (Cấp 1–10) with `tabular-nums` drop rates for 1g–5g, cost-tier focus highlights, XP-to-level telemetry, and Champion Pool Sizes (`30 / 25 / 18 / 10 / 9`).
    - [x] Authored Set-Agnostic Loot & Mechanic Tables (`src/lib/data/set-tables.ts`) covering Set 18 *Tiên Hắc Ám* fruit tiers & odds, *Bùa Chú & Dị Thường Vòng 4-6*, *Hộp Báu Vật Hoàng Kim & Kim Cương*, and Augment tables (*Kì Vọng Bất Ngờ* & *Gọi Gì Có Nấy*), plus a ready-to-extend `TFT19` Unlockable Quest schema.
  - [x] **Tab 2 — Bách Khoa Tướng (`ChampionInspectorTab.tsx` & `ChampionDetailDrawer.tsx`):**
    - [x] Built filterable champion grid by Cost (1–5g), Trait, Set Unlockable / Anomaly status, and free-text ability search with mandatory 2px cost borders.
    - [x] Built slide-over Deep Champion Inspector Drawer with keyboard navigation (`Esc`, `←`, `→`) displaying Base Stats (`HP 1★/2★/3★`, `AD 1★/2★/3★`, `Mana start/max`, Armor, MR, AS, Range) and Full Vietnamese Ability (name, icon, description, and `1★/2★/3★` scaling values parsed from `static_entities.stats` via `src/lib/adapters/champion-ability.ts`).
    - [x] Implemented Conditional Recommended Builds (`src/lib/adapters/champion-builds.ts`) computed from `meta_comps` + `static_entities` across 4 toggleable sections: **Đồ Chuẩn (1 / 2 / 3 đồ)**, **Có Đồ Tạo Tác**, **Có Ấn Tộc/Hệ**, and **Trang Bị Đặc Biệt**.
  - [x] **Tab 3 — Tộc & Hệ (`TraitsCodexTab.tsx`):**
    - [x] Complete active Set traits codex with category filters (`Tộc`, `Hệ`, `Độc Nhất`, `Có Ấn Ghép Được`), Vietnamese descriptions, activation thresholds (`2 / 4 / 6 / 8` in bronze/silver/gold/prismatic), associated champions with 2px cost borders, and exact Spatula/Frying Pan Emblem recipes.
  - [x] **Tab 4 — Kho Trang Bị & Ấn (`ItemCodexTab.tsx`):**
    - [x] Filterable codex of 10 Base Components, all 36 Combined Standard Items, 26 Emblems & Tactician items (showing exact Spatula/Pan recipes & component stat bonuses), 10 Ornn Artifacts, and 16 Special Set Items with interactive 10-piece component recipe filter and top Meta holders.
  - [x] Added instant skeleton loader `src/app/database/loading.tsx` and enhanced `scripts/sync-cdragon.ts` to sync `ability` + trait `breakpoints` directly into `static_entities.stats`.
  - [x] Verified with 42/42 automated assertions in `scripts/verify-task12.ts` (100% pass), `npm run typecheck` (0 errors), and `npm run build` (✓ 8/8 pages compiled, ISR 5m on `/database`).

- [x] **Task 12.1: Fix Home Page `CompCard` `core_traits` Vietnamese Localization, Trait Icons & Dummy Trait Filter.**
  - [x] Created `src/lib/adapters/trait-resolver.ts` (`buildTraitEntityMap`, `resolveTraitEntity`, `enrichCoreTraits`, `isHiddenOrDummyTrait`) mapping raw API IDs (`Greenfather` → `Thụ Thần`, `Inferno` → `Hỏa Ngục`, `DA_Riftbeast18` → `Quái Rừng`, `DA_Juggernaut18` → `Dũng Sĩ`) against `static_entities` (`entity_type = 'trait'`).
  - [x] Filtered out hidden/internal dummy traits (raw `UniqueTrait` hooks and unmapped `DA_*` / internal tokens) and sorted active traits by tier style and count descending.
  - [x] Updated `src/types/tft.ts` (`CompTraitInfo.icon_url`), `src/app/page.tsx`, `src/components/meta/CompCard.tsx` (`TraitPillIcon`), `scripts/crawl-meta.ts`, and `src/lib/riot/client.ts`.
  - [x] Verified with 16/16 assertions in `scripts/verify-trait-fix.ts`, `npm run typecheck` (0 errors), and `npm run build` (✓ 8/8 pages).

- [x] **Task 13 (Phase 1): CDragon Ground-Truth Bilingual Sync, Bayesian Telemetry Engine, Zero-Hallucination `/database` Purge & Riot `/player` Audit.**
  - [x] **Idempotent Schema Migration (`supabase/migrations/002_telemetry_and_bilingual.sql` & `src/types/tft.ts`):**
    - [x] Authored `ALTER TABLE public.static_entities ADD COLUMN IF NOT EXISTS name_en TEXT`, `ALTER TABLE public.processed_matches ADD COLUMN IF NOT EXISTS game_version TEXT, ADD COLUMN IF NOT EXISTS raw_participants JSONB`, expanded `meta_comps_tier_override_check` (`'S','A','B','C','D','Spicy'`), and created `public.entity_telemetry` (PK `(id, set_id)`, indexes, RLS `Public Read` + `Service Role All`, `updated_at` trigger).
    - [x] Added backward-compatible `EntityTelemetry`, `EntityTelemetryRelation`, `ItemCategory`, `SupportedLanguage`, and `BilingualEntityMetadata` types to `src/types/tft.ts` (`0` `any`).
  - [x] **Ground-Truth Bilingual `scripts/sync-cdragon.ts` & `src/lib/adapters/entity-resolver.ts`:**
    - [x] Synced **659** clean `TFT18` rows into Supabase `public.static_entities` (purging **3,671** stale/non-playable/Arena/Swarm/obsolete rows): **65** unique playable Champions (including all 10 `Quái Rừng` / `Riftbeast` recruitable jungle units with bilingual VI+EN names and deduplicated Lux elemental shop variants; `0` PvE dummies), **36** Traits, **151** Items (`component: 10`, `craftable: 39`, `emblem: 20`, `artifact: 30`, `radiant: 36`, `support: 16`), and **407** Augments.
    - [x] Implemented FNV-1a (`0x811c9dc5`, prime `0x01000193`) `{hash}` + `@Variable@` math expression resolver and lowercase `.png` sanitization (**0** leaked `@...@`/`{hash}`/`{{...}}` tokens, **0** `.tex`/`.dds` URLs, **758/758** unique CDragon `.png` URLs HTTP 200).
    - [x] Built O(1) WeakMap-memoized `entity-resolver.ts` (`resolveUnit`, `resolveTrait`, `resolveItem`, `resolveAugment`, `generateBilingualCompTitle`, `isGarbageCompTitle`).
  - [x] **Bayesian Meta Clustering & Challenger Entity Telemetry (`scripts/crawl-meta.ts` & `scripts/recompute-telemetry.ts`):**
    - [x] Replaced hardcoded LoL `14.23` patch with dynamic Set-based TFT patch detection (`18.1` across all **46** `processed_matches` and **31** `meta_comps`) and zero-quota match cache re-aggregation (`/tmp/telemetry-audit/match-cache.json`).
    - [x] Eliminated `< 6`-unit sold/troll boards (`3` dropped out of `368` participant boards) and `< 3`-game noise clusters (`53` dropped); purged **94** legacy `14.23`/mock rows while preserving genuine Admin curation (`hasManualAdminGuideFields` + `is_pinned` protection verified across repeat runs).
    - [x] Implemented Bayesian prior-smoothed tier scoring (`K = 8`, prior `4.50`, `games_count >= 5` strictly required for `S`/`A`, low-sample `3..4` outliers capped at `Spicy`/`B`): **31** valid comps (`S: 2, A: 5, B: 6, C: 5, D: 9, Spicy: 4`, gracefully mapped as `{ S: 2, A: 5, B: 6, C: 14, Spicy: 4 }` until `002` DDL runs) with **0** raw API slugs in VI/EN comp titles.
    - [x] Aggregated **216** real Challenger `entity_telemetry` rows (`unit: 65, item: 116, trait: 35`; tiers `S: 56, A: 41, B: 65, C: 25, D: 29`) with Top 3 Challenger `top_relations`, wired to `public.entity_telemetry` with snapshot persistence at `/tmp/telemetry-audit/entity_telemetry_snapshot.json`.
  - [x] **100% Purge of Fabricated `/database` Tables & Riot `/api/player` Audit:**
    - [x] Purged 100% of fabricated Set 18 lore/loot/augment RNG tables (`Trái Cây Hắc Ám`, `Bùa Chú Cửa Hàng & Dị Thường Vòng 4-6`, `Hộp Báu Vật Hoàng Kim & Kim Cương`, `Kì Vọng Bất Ngờ`, `Gọi Gì Có Nấy`, `DarkFairyFruit`) across `src/lib/data/set-tables.ts`, `src/lib/data/tft18-codex.ts`, and `src/components/database/**`; replaced strictly with verified Lvl 1–10 Shop Odds, 1g–5g Pool Sizes (`30/25/18/10/9`), Passive/Interest/Streak Gold, Stage 1–7 structure, **65** CDragon Champions, **35** playable Traits, and **67** verified Set 18 Wisps (`Tinh Linh`).
    - [x] Diagnosed & fixed the `198 vàng` / missing `Stage X-Y` Player Lookup issue in `src/lib/riot/client.ts`, `PlayerSummary.tsx`, and `MatchHistoryCard.tsx` (`formatLastRoundToStage` verified across Stages 1–7 + Hyper Roll `1130` & Tocker's Trials `1220`, `time_eliminated`, `total_damage_to_players`, `players_eliminated`, `AFK / TÍCH VÀNG` badge), integrated live `tft-league-v1` Ranked Tier/LP/W-L telemetry, upgraded match history from 10 to **20** matches, and created `GET /api/player` (`src/app/api/player/route.ts`).
  - [x] **End-to-End Integration Audit:** Verified with `/tmp/verifier-audit/audit.ts` (`0` failures), `npx tsc --noEmit` (`0` errors), and `npm run build` (`✓ 9/9` routes compiled cleanly).

- [x] **Task 14 (Phase 2): Anti-AI-Slop Design System ("Cream Stone & Smoked Basalt"), Unclipped Global Header + `Ctrl+K` Search, Floating Settings Orb & Adaptive Alt-Tab Wings.**
  - [x] **Design Governance & Token Architecture (`.agent/rules/02-ui-ux-design.md`, `docs/DESIGN.md`, `src/app/globals.css`, `tailwind.config.ts`):**
    - [x] Defined Cream Stone Light Mode (`#F0EEE9` page, `#FAF9F6` surface, `#F5F3EE` elevated, `#E5E2DC` `--bg-slot`, `#0F766E` accent) and Smoked Basalt Dark Mode (`#131519`, `#1B1E24`, `#23272F`, `#101216`, `#2DD4BF` accent) plus desaturated pastel `--tier-s`..`--tier-d` tokens.
    - [x] Extended `PreferencesContext.tsx` with `leftWingOpen`/`rightWingOpen` toggles, created `PinnedCompsContext.tsx` (`tft_pinned_comps_v1` max 3, `tft_vn2_friends_v1` max 20, `tft_player_summary_cache_v1`), and expanded `src/lib/i18n.ts` to 157/157 VI/EN keys.
  - [x] **Unclipped `56px` Header, `CommandPalette`, `FloatingSettingsOrb` & `/tier-list` Shell:**
    - [x] Refactored `Navbar.tsx` (`56px`, `TFT.VN` wordmark + dynamic Set/Patch pill, 6 fixed-min-width tabs including `/tier-list`, `Ctrl+K`/`⌘K` trigger; removed Theme, `VI/EN`, Settings, `TRỰC TIẾP`, and public `/admin` from top bar).
    - [x] Created `CommandPalette.tsx` (Champions, Items, Traits, Meta Comps + `Name#Tag` `/player` jump), `FloatingSettingsOrb.tsx` (`fixed bottom-5 right-5 z-50`, 150ms hover-intent + click, Theme/Lang/Font/Wings + `/admin` lock icon), and `src/app/tier-list/page.tsx` + `TierListClient.tsx`.
  - [x] **Adaptive Alt-Tab Wings (`W1`–`W5`) & `AppShell` Integration:**
    - [x] Created `LeftWing.tsx` (`W1` `PinnedCompsWidget` + `W5` `FriendsWatchlistWidget` with zero Riot API calls on mount) and `RightWing.tsx` (`W2` `HoverItemMatrixWidget` `5×2` + `W3` `QuickAugmentTierWidget` + `W4` `QuickRollOddsWidget`).
    - [x] Created `AppShell.tsx` (`>=1600px` 3-column, `1280px–1599px` MacBook Air M3 `Main` + `260px` RightWing + LeftWing drawer, `<1280px` / `/builder` / `/admin` edge drawers) and wired `unstable_cache` shell data in `src/app/layout.tsx`.
    - [x] Wired Pin/Unpin + pastel `S`–`D`/`Spicy` tiers into `CompCard.tsx` and summary cache persistence into `PlayerClient.tsx`.
  - [x] **Hero Slimdown & Light-Mode Slot Sweep:**
    - [x] Slimmed bloated hero headers across `/`, `/items`, `/database`, `/builder`, `/player`, `/admin` to single-row `py-3` headers, removed decorative uppercase AI badges, `animate-ping` dots, heavy gradients, and `14.23` patches, and swept hardcoded dark slots (including inline styles in `HexBoard.tsx`, `InteractiveHexBoard.tsx`, `BoardEditor.tsx`) to semantic CSS variables.
  - [x] **Build & Audit Verification:** `npx tsc --noEmit` (`0` errors) and `npm run build` (`✓ 10/10` routes compiled cleanly).
