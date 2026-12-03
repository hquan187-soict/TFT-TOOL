# BÀN GIAO NGỮ CẢNH KỸ THUẬT TFT-TOOL (TFT.VN)

> **Ngày lập:** 23/11/2026  
> **Phiên bản mã nguồn:** Commit `ab235d0` (`Lọc Dữ Liệu CDragon & Kho Tra Cứu`)  
> **Trạng thái:** ĐÃ XÁC MINH cục bộ trên branch `main` (0 lỗi TypeScript, 13/13 static pages build thành công)  
> **Mục đích tài liệu:** Bàn giao toàn diện ngữ cảnh kỹ thuật, kiến trúc, quy ước, tiến độ và các điểm dở dang để AI Agent tiếp nối công việc ngay lập tức mà không cần hỏi lại những thông tin đã có trong repository.

---

## 1. Tóm tắt điều hành
- **Sản phẩm:** TFT-TOOL (TFT.VN) là ứng dụng web phân tích meta, tra cứu thông số và hỗ trợ chiến thuật Đấu Trường Chân Lý (TFT) theo thời gian thực dành cho cộng đồng ~20 kỳ thủ Việt Nam, lấy dữ liệu ELO cao (Challenger/Grandmaster) từ 4 khu vực (`vn2`, `kr`, `na1`, `euw1`).
- **Ràng buộc cốt lõi:** Chi phí vận hành $0/tháng (Vercel Hobby + Supabase Free + GitHub Actions Free), 0% rủi ro Vanguard (thuần web browser, không file `.exe`, không can thiệp bộ nhớ), giao diện tiếng Việt tự nhiên (hỗ trợ song ngữ Anh).
- **Kiến trúc chính:** Next.js 15.5+ (App Router), React 19, TypeScript Strict Mode (Zero `any`), Tailwind CSS v3, Supabase PostgreSQL kèm RLS, hệ thống Ingestion CDragon và Crawler Riot API phân cụm Jaccard ($\ge 70\%$).
- **Trạng thái hiện tại:** Đã hoàn thiện toàn bộ tính năng và giao diện cho Mùa 19 (`TFT19` — *Nhạc Hội Muôn Màu / Prismatic Tour*) trên môi trường local: Trang chủ (`/`), Bảng xếp hạng 5 tab (`/tier-list`), Xoay bài theo đồ (`/items`), Xếp cờ 28 ô hex (`/builder`), Bách khoa thông số (`/database`), Chi tiết tướng MetaTFT (`/units/[slug]`), Hồ sơ người chơi & Radar 5 trục (`/player`), Quản trị (`/admin`), Xoay bài Collab (`/collab`).
- **Kiểm tra kỹ thuật:** `npm run typecheck` (`tsc --noEmit`) đạt 0 lỗi; `npm run build` đạt Exit code 0, prerender thành công 13/13 static pages (15 routes); các bài test tự động Task 7, Task 8, Task 11, Task 12, Unit Analytics đều vượt qua 100%.
- **Phần việc đang dở / Working tree:** Working tree có đúng 1 tệp bị thay đổi chưa commit (`src/components/layout/Navbar.tsx`: thêm liên kết trực tiếp tab `specials` vào dropdown Mùa 19).
- **Bước cần làm ngay:** Xác nhận và hoàn tất bổ sung liên kết Specials trong Navbar; kiểm chứng dữ liệu thực tế PBE (giá 1-5g vs 1g của 5 nhạc cụ Malzahar, icon chính thức) khi máy chủ CDragon PBE kết nối được; thực hiện chạy 5 file SQL migration còn nợ (`002` đến `006`) trong Supabase SQL Editor khi người dùng sẵn sàng.

---

## 2. Nguồn đã đọc
Các tài liệu và thư mục quan trọng đã được rà soát và kiểm chứng thực tế trong repository:

| Đường dẫn tệp / thư mục | Phân loại & Vai trò | Đánh giá độ tin cậy / Ghi chú |
|---|---|---|
| `AGENTS.md` | **Nguồn sự thật chính** về quy trình vận hành | Quy định vòng lặp 3 pha, cấm AI slop, quy ước thẩm mỹ Pro Esports, guardrails bảo mật. |
| `docs/PROGRESS.md` | **Nguồn sự thật chính** về lịch sử & tiến độ | Nhật ký chi tiết từ Milestone 1 đến Milestone 41 (Feature Task 9). Cập nhật mới nhất ngày 22/11/2026. |
| `docs/TASKS.md` | **Nguồn sự thật chính** về checklist công việc | Danh sách việc từ Task 1 đến Task 35. Tất cả task nội bộ đều đã tick `[x]`, chỉ còn các bước manual deploy của Task 7 là chưa tick. |
| `docs/HANDOFF.md` | **Nguồn sự thật trực tiếp** cho Feature Task 9 | Checkpoint bàn giao nhanh của Feature Task 9 về Specials Codex & CDragon Hygiene (lưu ở commit `ab235d0`). |
| `src/types/tft.ts` | **Single Source of Truth** về kiểu dữ liệu mã nguồn | Hợp đồng TypeScript nghiêm ngặt (`0` any), định nghĩa toàn bộ Entity, Comp, Board, Telemetry, Mechanics. |
| `package.json` & `next.config.ts` | **Nguồn sự thật cấu hình** | Tech stack, dependencies, scripts, CSP và security headers. |
| `docs/ARCHITECTURE.md` | Tài liệu kiến trúc nền tảng | Mô tả luồng dữ liệu, Jaccard clustering, set-agnostic schema. Lưu ý: viết ở giai đoạn Set 18, cần đối chiếu với các bản cập nhật Set 19 trong code. |
| `docs/UI-REDESIGN-PLAN.md` | Kế hoạch & hệ thiết kế UI đang áp dụng | Token, thang chữ, thành phần, lộ trình Phase 0–9 và quyết định của chủ dự án (03/12/2026). Spec cũ "Cream Stone & Smoked Basalt" đã chuyển vào `docs/archive/`. |
| `docs/PRD.md` & `docs/RULES.md` | Yêu cầu sản phẩm & quy tắc kỹ thuật | Mục tiêu dự án, đối tượng 20 người dùng, nguyên tắc zero-cost, bảo mật secret. |
| `scripts/*` | Mã nguồn scripts vận hành | `sync-cdragon.ts`, `crawl-meta.ts`, `recompute-telemetry.ts`, các test suite `verify-*.ts`. |
| `supabase/migrations/*` | Lịch sử lược đồ cơ sở dữ liệu | Gồm 6 file SQL migration từ `001_init_schema.sql` đến `006_security_hardening_rls.sql`. |

---

## 3. Sản phẩm và phạm vi

### 3.1. Mục tiêu & Đối tượng
- **Mục tiêu:** Cung cấp thông tin tình báo meta chính xác, phân tích chiều sâu đội hình, công cụ xoay bài tình huống theo mảnh đồ/collab và tra cứu chỉ số bách khoa toàn thư cho người chơi TFT Việt Nam leo rank Thách Đấu/Đại Cao Thủ.
- **Đối tượng:** Khoảng 20 kỳ thủ TFT Việt Nam thi đấu bán chuyên/chuyên nghiệp, cần dữ liệu cập nhật theo từng giờ, không bị giật lag và không gây nguy cơ khóa tài khoản do Vanguard.

### 3.2. Các tính năng và Tuyến đường (Routes) chính
1. **Trang chủ (`/` - Static ISR 5m):**
   - Danh sách đội hình meta được chấm điểm Bayesian, sắp xếp theo độ ưu tiên (Ghim > Tier S/A/B/C/D > Hạng TB).
   - Bộ lọc linh hoạt: Tier (popover), Khu vực (VN2, KR, NA1, EUW1), Chế độ/Lối chơi (Hero Augment, Reroll 1g/2g/3g, Fast 8, Fast 9/Exodia, Bài Dị, Đã Ghim), ô tìm kiếm tức thì.
   - Thẻ đội hình `CompCard`: Bố cục MetaTFT với viền cost tướng chuẩn, huy hiệu sao, icon BiS items, huy hiệu tộc hệ kích hoạt, thanh đổi 3 giai đoạn bàn cờ (`StageBoardSwitcher`: Đầu / Giữa / Cuối trận), nút sao chép mã In-Game Team Planner.
   - Dải thông báo thay đổi meta `MetaChangelogStrip` (PBE 19.1).
2. **Bảng xếp hạng tổng hợp (`/tier-list` - Static ISR 5m):**
   - 5 tab danh mục: Đội Hình, Tướng, Trang Bị & Ấn, Tộc Hệ, Lõi Nâng Cấp.
   - Chuyển đổi linh hoạt giữa giao diện "Lưới S–D" (swimlanes khung kim loại kèm huy hiệu hình ảnh) và "Bảng Số Liệu" (Delta Table với độ biến thiên thứ hạng).
   - Thanh quản trị nhanh `AdminQuickTierBar` cho phép override tier ngay tại giao diện.
3. **Xoay Bài Collab (`/collab` - Dynamic Server):**
   - Công cụ giải thuật độc quyền cho cơ chế Collab Mùa 19 (Set 19 PBE 19.1).
   - Bộ lọc nghiêm ngặt 57 tướng hợp lệ (loại bỏ Sona, tướng 7 vàng, tướng $\ge 3$ tộc hệ, tướng Hyperpop, tướng 5 vàng chốt bài).
   - Chấm điểm 5 trụ cột theo thang 100 điểm (`earlyTempo` /25, `traitWeb` /25, `carrySynergy` /20, `econToTen` /20, `unlockFriction` /10).
   - Tự động nhận diện 40 nhóm Preset PBE (hỗ trợ 1-click autofill).
   - Cẩm nang thu nhỏ `CollabCheatSheet`: Bảng trả thưởng Cashout Stage 2–5+, 5 đồ BiS của Sona 7 vàng kèm cảnh báo Anti-Shojin. Chuyển bài sang `/builder`.
4. **Xếp Đội Hình (`/builder` - Dynamic Server):**
   - Bàn cờ 28 ô lục giác (4x7) staggered honeycomb với CSS `clip-path` và zone rail Tiền Tuyến / Hậu Phương.
   - Kéo thả / click đặt tướng, lắp tối đa 3 trang bị, đổi cấp sao (1★ $\rightarrow$ 4★).
   - Kho đồ chia 5 tab theo vai trò (AD, AP, Tank, Mana, Đấu Sĩ, Đa Dụng).
   - Tính toán mốc kích hoạt tộc hệ chuẩn luật TFT (không cộng trùng tướng giống nhau).
   - Xuất/nhập URL nén Base64 (`?code=...`) và mã Team Planner 12-bit hex in-game của Riot.
5. **Xoay Bài Theo Đồ & Bách Khoa Tướng (`/items` - Static ISR 5m):**
   - Hàng chờ chọn 10 mảnh trang bị cơ bản (gồm cả Xẻng Vàng và Chảo Vàng).
   - Tính toán danh sách trang bị hoàn chỉnh và 16 ấn tộc hệ có thể ghép ngay.
   - Đề xuất Top đội hình meta khớp đồ nhất kèm chỉ số "Slam ngay" và "Ưu tiên đi chợ".
   - Bách khoa 94 tướng Set 19 với bộ lọc chi phí, tộc hệ, tướng mở khóa.
6. **Bách Khoa Toàn Thư Thông Số (`/database` - Static ISR 5m):**
   - Tab 1 (`odds`): Tỉ lệ roll cấp 1-11, số lượng tướng trong bể, quy luật chuỗi thắng/thua, tỉ lệ xuất hiện lõi nâng cấp.
   - Tab 2 (`matrix`): Ma trận ghép đồ đối xứng 10x10 (chuẩn + 16 ấn).
   - Tab 3 (`unlocks`): Bách khoa 94 tướng và hướng dẫn chi tiết 36 điều kiện mở khóa tướng Set 19.
   - Tab 4 (`traits`): Danh mục 47 tộc hệ (14 Ban nhạc, 19 Tộc độc lập, 14 Hệ nghề).
   - Tab 5 (`specials`): Bách khoa 50 vật phẩm và thực thể đặc biệt Set 19 (Feature Task 9).
7. **Chi Tiết Tướng Chuyên Sâu (`/units/[slug]` - Dynamic Server):**
   - Trang phân tích cá nhân từng tướng phong cách MetaTFT: Chỉ số cơ bản 1★–3★, kỹ năng chi tiết, bộ trang bị khuyên dùng, 28-hex heatmap vị trí đứng tối ưu và các đội hình tiêu biểu.
8. **Tra Cứu Hồ Sơ & Lịch Sử Đấu (`/player` - Dynamic Server):**
   - Tra cứu người chơi Riot ID qua 4 khu vực (`vn2`, `kr`, `na1`, `euw1`).
   - Radar phong cách 5 trục Tactics.tools (Linh hoạt, Kinh tế/Tempo, Đột biến, Ổn định, Đè máu/Aggression).
   - Lịch sử 20 trận đấu gần nhất kèm cờ phân biệt Set 18/19, mốc vòng chết, chỉ số chiến đấu.
   - Bảng xếp hạng Thách Đấu Top 25 kèm thẻ điểm cắt thăng hạng (Rank Promotion Cutoffs).
9. **Cổng Quản Trị Hệ Thống (`/admin` - Dynamic Server):**
   - Bảo mật bằng cookie phiên HMAC-SHA256 và mật khẩu `ADMIN_SECRET_KEY`.
   - Chỉnh sửa tên đội hình tiếng Việt, ghim bài Hot Meta, override Tier, sắp xếp bàn cờ 28 ô.
   - Bảng điều khiển System Health: Giám sát trạng thái sync CDragon/Crawler và giao diện đổi nhanh Riot API Key trong 3 giây (3-Second Hot-Swap).
10. **Tuyến Kỹ Thuật & API (`/riot.txt`, `/api/*`):**
    - `GET /riot.txt`: Phục vụ xác minh domain từ Riot Games.
    - `GET /api/player`: API tra cứu hồ sơ có rate-limit và cache.
    - `GET /api/leaderboard`: API lấy BXH và điểm cắt Challenger/GM.
    - `GET /api/admin/sync-status`, `POST /api/admin/riot-key`, `POST /api/admin/tiers`: Các API quản trị được bảo vệ bằng `x-admin-key`.

### 3.3. Luồng dữ liệu từ nguồn đến UI
```mermaid
flowchart TD
    subgraph DataSources [Nguồn Dữ Liệu Ngoại Vi]
        CD_PBE[CommunityDragon PBE vi_vn.json / latest]
        Riot_API[Riot Games API: Account, Summoner, Match, League]
    end

    subgraph SyncEngine [Bộ Xử Lý & Chuẩn Hóa Dữ Liệu]
        Script_CD[scripts/sync-cdragon.ts]
        Script_Crawl[scripts/crawl-meta.ts]
        Resolvers[src/lib/adapters: entity, item, trait, ability]
    end

    subgraph DatabaseLayer [Supabase PostgreSQL + RLS]
        T_Static[(public.static_entities)]
        T_Comps[(public.meta_comps)]
        T_Matches[(public.processed_matches)]
        T_Telem[(public.entity_telemetry)]
        T_Curated[(public.curated_tiers)]
        T_Cache[(public.riot_api_cache)]
        T_Status[(public.system_sync_status)]
    end

    subgraph AppDelivery [Next.js 15 App Router]
        Edge_ISR[Edge ISR Cache: revalidate=300]
        Dyn_Routes[Dynamic Server Routes: /player, /collab, /builder, /admin]
        Client_UI[Giao Diện Người Dùng: Desktop & Mobile Responsive]
    end

    CD_PBE --> Script_CD
    Riot_API --> Script_Crawl
    Script_CD --> Resolvers --> T_Static
    Script_Crawl --> Resolvers --> T_Comps & T_Matches & T_Telem
    
    T_Static & T_Comps & T_Curated & T_Status --> Edge_ISR --> Client_UI
    T_Static & T_Comps & T_Telem & T_Cache --> Dyn_Routes --> Client_UI
```

---

## 4. Kiến trúc và cách chạy

### 4.1. Tech Stack & Phiên bản đã xác minh
Dựa trên bằng chứng từ `package.json` và log build thực tế:
- **Framework:** Next.js `15.5.29` (App Router, Turbopack compatible).
- **Core UI:** React `19.0.0`, React DOM `19.0.0`.
- **Ngôn ngữ:** TypeScript `5.8.2` (Strict Mode: `noImplicitAny: true`, `strict: true`).
- **Styling:** Tailwind CSS `3.4.17`, PostCSS `8.5.3`, Autoprefixer `10.4.20`, Tailwind Merge `3.0.2`, Clsx `2.1.1`.
- **Database Client:** `@supabase/supabase-js` `2.49.1`.
- **Icons:** Phosphor Icons React `2.1.10`, Lucide React `1.16.0`, kèm hệ thống biểu tượng SVG thủ công (`StatIcons.tsx`, `TierCrest.tsx`, `RankCrest.tsx`, `CelestialCornerFiligree`).
- **Runtime Tools:** Node.js v22+ (hỗ trợ vá lỗi `readlink` trên Node v24 Windows qua `scripts/patch-node24.js`), `tsx` `4.19.3` để thực thi script TypeScript trực tiếp.

### 4.2. Cấu trúc thư mục repository
```
TFT-TOOL/
├── .agent/                    # Rules và skills tự động hóa của agent
├── .github/workflows/         # CI/CD Workflows: crawler.yml (30m), sync-cdragon.yml (12h)
├── docs/                      # Toàn bộ tài liệu quản trị kỹ thuật & thiết kế
│   ├── ARCHITECTURE.md        # Kiến trúc hệ thống & pipeline
│   ├── DESIGN.md              # Hệ thống thiết kế Cream Stone & Smoked Basalt
│   ├── HANDOFF.md             # Checkpoint bàn giao Task 9 trước đó
│   ├── PRD.md                 # Yêu cầu sản phẩm ban đầu
│   ├── PROGRESS.md            # Nhật ký tiến độ chi tiết
│   ├── RULES.md               # Quy chuẩn kỹ thuật & guardrails
│   └── TASKS.md               # Checklist công việc
├── public/                    # Tài nguyên tĩnh: brand logos, tier crests
├── scripts/                   # CLI scripts: sync, crawl, seed, verify
├── src/
│   ├── app/                   # App Router: layout, pages, loading, API routes, middleware
│   │   ├── admin/             # Trang quản trị
│   │   ├── api/               # API endpoints: player, leaderboard, admin, riot.txt
│   │   ├── builder/           # Xếp cờ 28 ô
│   │   ├── collab/            # Xoay bài Collab
│   │   ├── database/          # Bách khoa toàn thư 5 tab
│   │   ├── items/             # Xoay bài theo đồ
│   │   ├── player/            # Tra cứu hồ sơ
│   │   ├── tier-list/         # Bảng xếp hạng meta
│   │   └── units/[slug]/      # Phân tích sâu từng tướng
│   ├── components/            # UI components chia theo domain
│   │   ├── admin/             # Comp editor, board editor, health panel
│   │   ├── builder/           # Interactive hex board, item picker, roster picker
│   │   ├── collab/            # Pool picker, verdict panel, cheat sheet
│   │   ├── comps/             # CompCard, HexBoard, StageBoardSwitcher
│   │   ├── database/          # Tabs: odds, matrix, unlocks, traits, specials
│   │   ├── items/             # Bench selector, craftable items, comp matcher
│   │   ├── layout/            # Navbar, AppShell, Footer, StarfieldBackground
│   │   ├── meta/              # Filter bars, comp list client, tier hub client
│   │   ├── player/            # Header, radar, histogram, leaderboard, match history
│   │   ├── tier-list/         # Swimlanes, telemetry table, delta badge
│   │   ├── tooltips/          # Singleton rich hover tooltip cards
│   │   ├── ui/                # CustomSelect, TierCrest, RankCrest, StatIcons
│   │   └── wings/             # Left wing (W1, W5), Right wing (W2, W3, W4)
│   ├── context/               # PreferencesContext, PinnedCompsContext
│   ├── lib/                   # Domain logic, adapters, security, riot, supabase
│   └── types/                 # src/types/tft.ts (Single Source of Truth)
├── supabase/migrations/       # 6 file SQL migration
├── package.json               # Cấu hình dependency và scripts
├── next.config.ts             # Cấu hình Next.js, CSP, Security Headers
├── tailwind.config.ts         # Cấu hình token màu sắc và fonts
└── tsconfig.json              # Cấu hình TypeScript Strict Mode
```

### 4.3. Nguồn dữ liệu & Cơ chế Cache
- **CommunityDragon:**
  - URL nguồn: `https://raw.communitydragon.org/pbe/cdragon/tft/vi_vn.json` (Set 19) hoặc `/latest/` (Set 18).
  - Tải & Chuẩn hóa: `scripts/sync-cdragon.ts` xử lý băm FNV-1a `{hash}` và `@Variable@` math tokens, chuyển đổi `.tex`/`.dds` sang `.png`, lọc bỏ PvE/Swarm/Arena, phân loại các item/bench đặc biệt, upsert theo batch 250 dòng vào Supabase `public.static_entities`.
- **Riot Games API:**
  - 4 Vùng định tuyến Regional Routing:
    - `vn2` $\rightarrow$ `sea.api.riotgames.com`
    - `kr` $\rightarrow$ `asia.api.riotgames.com`
    - `na1` $\rightarrow$ `americas.api.riotgames.com`
    - `euw1` $\rightarrow$ `europe.api.riotgames.com`
  - Client & Cache: `src/lib/riot/client.ts` và `cache.ts` sử dụng `unstable_cache` 5 phút + bảng `public.riot_api_cache` (TTL 5m cho trận đấu, 30m cho bảng xếp hạng) kèm in-memory fallback.
- **Phân cụm Jaccard & Bayesian Scoring:**
  - Tự động gộp các trận đấu có độ tương đồng đội hình $J(A, B) = \frac{|A \cap B|}{|A \cup B|} \ge 70\%$.
  - Tính thứ hạng bằng Bayesian prior smoothing ($K=8$, prior $4.50$) giúp loại trừ các biến động do mẫu quá nhỏ.

### 4.4. Lệnh chạy dự án chính xác
Các lệnh được định nghĩa chuẩn trong `package.json`:
- **Chạy development:** `npm run dev`
- **Kiểm tra TypeScript:** `npm run typecheck` (`tsc --noEmit`)
- **Biên dịch Production:** `npm run build`
- **Khởi chạy Production:** `npm run start`
- **Kiểm tra Lint:** `npm run lint` *(Lưu ý: Hiện tại chưa có file `.eslintrc`, lệnh này sẽ kích hoạt trình cài đặt tương tác của Next.js; không nên chạy tự động trong CI/Agent mà không kèm cờ).*
- **Đồng bộ CDragon thủ công:** `npm run sync:cdragon` (`npx tsx scripts/sync-cdragon.ts`)
- **Crawl dữ liệu meta thủ công:** `npm run crawl:meta` (`npx tsx scripts/crawl-meta.ts`)
- **Seed dữ liệu mẫu:** `npm run seed:tft19` hoặc `npm run seed:comps`

### 4.5. Danh sách biến môi trường (Tên & Mục đích)
| Tên biến môi trường | Phạm vi hoạt động | Mục đích sử dụng |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Địa chỉ endpoint kết nối Supabase REST / PostgREST. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Khóa API ẩn danh công khai, tuân thủ nghiêm ngặt RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server & Scripts ONLY | Khóa quản trị Supabase, bỏ qua RLS để ghi dữ liệu crawl/sync. |
| `SUPABASE_URL` | Scripts ONLY | Địa chỉ URL dự phòng cho các script chạy terminal. |
| `NEXT_PUBLIC_ACTIVE_SET_ID` | Client & Server | ID mùa giải đang kích hoạt (mặc định: `TFT19`). |
| `CURRENT_PATCH` | Client & Server | Chuỗi phiên bản hiển thị trên thanh điều hướng (ví dụ: `19.1 PBE`). |
| `NEXT_PUBLIC_SITE_URL` | Client & Server | Domain gốc của website để sinh thẻ OpenGraph metadata (`https://tft.vn`). |
| `ADMIN_SECRET_KEY` | Server ONLY | Mật khẩu truy cập trang `/admin`, tạo chữ ký HMAC-SHA256 cho session cookie và bảo vệ các API quản trị. |
| `RIOT_API_KEY` | Server & Scripts ONLY | Khóa Developer API do Riot Games cấp để truy xuất dữ liệu người chơi và trận đấu. |
| `RIOT_VERIFICATION_TOKEN` | Server ONLY | Token xác nhận chủ sở hữu website phục vụ route `/riot.txt`. |
| `CDRAGON_BRANCH` | Scripts ONLY | Nhánh dữ liệu CommunityDragon (`pbe` hoặc `latest`). |
| `NODE_ENV` | Môi trường hệ thống | Chế độ chạy: `development` hoặc `production`. |

---

## 5. Trạng thái Git và công việc hiện tại

### 5.1. Trạng thái Git hiện tại
- **Branch:** `main` (trùng khớp với `origin/main`).
- **Commit HEAD:**
  - Hash ngắn: `ab235d0`
  - Tiêu đề: `Lọc Dữ Liệu CDragon & Kho Tra Cứu`
  - Tác giả: `hquan187 <truonghoangquan18072005@gmail.com>`
  - Ngày commit: `Sun Nov 22 23:12:34 2026 +0700`
- **Trạng thái Working Tree:**
  - Tệp bị thay đổi (Changes not staged for commit):
    - `modified: src/components/layout/Navbar.tsx`
  - Tệp chưa theo dõi (Untracked files): **Không có** (thư mục `/.playwright-mcp/` đã được chặn sạch sẽ trong `.gitignore`).

### 5.2. Ý nghĩa của tệp đang thay đổi trong Working Tree
- Trong tệp `src/components/layout/Navbar.tsx`, một dòng code duy nhất đã được thêm vào mục dropdown `set19`:
  ```diff
  --- a/src/components/layout/Navbar.tsx
  +++ b/src/components/layout/Navbar.tsx
  @@ -88,6 +88,7 @@ const DESKTOP_NAV_ITEMS: DesktopNavItem[] = [
         { href: '/database?tab=matrix', labelKey: 'nav_dd_set_matrix' },
         { href: '/database?tab=unlocks', labelKey: 'nav_dd_set_unlocks' },
         { href: '/database?tab=traits', labelKey: 'nav_dd_set_traits' },
  +      { href: '/database?tab=specials', labelKey: 'db_tab_specials' },
       ],
     },
  ```
- **Ý nghĩa:** Liên kết trực tiếp người dùng từ thanh điều hướng desktop (mục "Mùa 19") tới tab mới "Đồ & Cơ Chế Đặc Biệt" (`/database?tab=specials`) vừa được xây dựng ở commit `ab235d0`. Thay đổi này hoàn toàn hợp lệ, an toàn và cần được giữ lại để hoàn tất luồng trải nghiệm.

### 5.3. Trạng thái các Task trong dự án
- **ĐÃ Xong (Hoàn thành trên local):**
  - Task 1: Fix Supabase upsert & sync 4,330 entities.
  - Task 2: Crawl meta, Jaccard clustering, Spicy detection.
  - Task 3, 3.5: Home page live data, xóa bỏ Set 13, chuẩn hóa Set 18/19.
  - Task 4, 11: Xoay bài theo đồ (`/items`), ma trận 10 mảnh trang bị, ấn tộc hệ.
  - Task 5: Admin portal (`/admin`) bảo vệ bằng secret key.
  - Task 6: Tra cứu người chơi (`/player`) & Xếp cờ 28 ô (`/builder`).
  - Task 8: Sửa lỗi Item ID Resolution, tối ưu hóa tốc độ chuyển trang.
  - Task 9: Preferences provider (Dark/Light mode, font scale, language VI/EN).
  - Task 10: Thiết kế thẻ MetaTFT, nén mã đội in-game 12-bit hex.
  - Task 12: Bách khoa toàn thư Mùa 18 (`/database`).
  - Task 13: Đồng bộ dữ liệu sạch CDragon, công cụ tính điểm Bayesian.
  - Task 14: Hệ thống thiết kế "Cream Stone & Smoked Basalt", unclipped header.
  - Task 15: Singleton 60fps global rich tooltip engine.
  - Task 16, 20: Trung tâm Bảng xếp hạng 5 tab (`/tier-list`) kèm S–D swimlanes & Delta table.
  - Task 19, 21: Chuyển dịch toàn bộ hệ thống sang Set 19 PBE (`TFT19`).
  - Task 22, 23, 24, 25: Nâng cấp Starfield động, Glass Clarity, trang `/units/[slug]`.
  - Task 26, 27, 28, 29 (Overhaul Tasks 1–4): Chuẩn hóa dữ liệu Set 19, SVG crests, Anti-Carditis, Multi-stage boards, Promotion cutoffs.
  - Task 30 (Operations Task 5): 12h sync workflow, 3-second Riot key hot-swap, `/riot.txt`, Riot legal footer.
  - Task 31 (Security Task 6): Hardening OWASP, RLS audit, 2-tier rate limiting, CSP, signed cookie session.
  - Task 32 (Brand Identity Task 7): Logo Pengu, favicon, tier medallions, celestial filigree frames.
  - Task 33, 34 (Feature Tasks 8 & 9A): Xoay bài Collab (`/collab`) theo luật PBE 19.1.
  - Task 35 (Feature Task 9B): Set 19 Special Items, Entities & Mechanics Codex (`/database?tab=specials`) và CDragon data hygiene.
- **ĐANG LÀM / CHƯA XONG:**
  - Bổ sung hoàn tất link tab `specials` trong `Navbar.tsx` (đang ở working tree).
  - Kiểm tra đối chiếu lại giá 5 nhạc cụ Malzahar và icon thực tế khi máy chủ CDragon PBE online trở lại.
- **CHƯA LÀM (Các bước manual của Task 7):**
  - Chạy 5 file SQL migration (`002` đến `006`) trong Supabase SQL Editor.
  - Cấu hình secrets trên GitHub Repository (`RIOT_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
  - Kích hoạt chạy thử GitHub Actions workflow.
  - Triển khai Vercel live với đầy đủ biến môi trường.

### 5.4. Mô tả chi tiết FEATURE TASK 9: "Set 19 Special Items, Entities & Mechanics Codex (/database) + CDragon Data Hygiene"
Dựa trên bằng chứng từ `docs/HANDOFF.md`, `docs/PROGRESS.md`, `docs/TASKS.md` và mã nguồn commit `ab235d0`:
1. **Yêu cầu của Task:**
   - Xây dựng một danh mục bách khoa toàn diện gồm 50 mục đặc biệt của Set 19 (PBE 19.1) chia thành 7 nhóm thực thể:
     - `equipable` (6 mục): Các cuộn Cổ Phong, Kèn Bard, Hợp đồng Mundo, Vương miện lăng kính, Ấn Heartsteel.
     - `consumables` (11 mục): Bùa Ionic Spark, Chỉ số chồng chỉ số, Máy sao chép tí hon, Hộp may mắn, Hộp TF, Nam châm hoàng kim, Ấn Smeech.
     - `bench_only` (7 mục): 5 Nhạc cụ Malzahar 1g–5g, Meep bán lấy XP của Bard, Kẻ địch thu phục của Classical.
     - `board_objects` (6 mục): Nhạc cụ Bãi Biển, Bản sao Boy Band, các loại hình nhân thế mạng (Dummify, Tower, Sacrificial, Thief's Gloves).
     - `special_hexes` (5 mục): Ô Tâm Điểm (Manager), Ô Góc Phải (Here I Am), Ô Phun Sơn (Akali K/DA), Vùng Sương Mù (Gwen), Ô Chính Giữa Hàng Đầu.
     - `combat_summons` (9 mục): Tượng Rock, Quỷ nhỏ Pentakill, Trinh nữ sắt, Dàn nhạc 8 nhạc công, Sứ Giả Khe Nứt (Baron Nashor), Loa Rell, Cầu Disco Nunu, Bản sao Collab, Bọ Zz'Rot.
     - `trait_selectors` (6 mục): Bảng chọn Bias Heartsteel, Bàn phối âm Illbeats, Đĩa lật mặt True Damage, Chọn ban nhạc Sona, Bạn nhảy Tango TF, Liên kết Mel & Rell.
   - **Vệ sinh dữ liệu CDragon (Data Hygiene):**
     - Đánh dấu 5 nhạc cụ Malzahar là `bench_only` trong metadata.
     - Phân loại 8 vật phẩm (cuộn quái thú, cuộn thỉnh nguyện, kèn lữ khách, hợp đồng thu âm, 4 bùa chú) là `special`.
     - Ngăn chặn hoàn toàn 5 nhạc cụ Malzahar lọt vào danh sách tướng chiến đấu (Champions Roster / Pickers / `/collab`).
     - Chặn các vật phẩm `special` bị gán nhầm thành đồ hoàn chỉnh trong cơ sở dữ liệu cũ khỏi ma trận công thức ghép đồ (`Crafting Matrix`) và thẻ thông tin (`ItemTooltipCard`).
   - **Giao diện người dùng (`/database?tab=specials`):**
     - Tạo tab mới với ô tìm kiếm tức thì theo tên VI/EN, 8 nút lọc (Tất cả + 7 nhóm).
     - Bố cục lưới 2 cột matte chống carditis, nhãn chủ sở hữu, mốc kích hoạt và phiên bản `PBE 19.1`.
     - Ưu tiên hiển thị icon chính thức từ CDragon nếu có, nếu không thì hiển thị biểu tượng SVG nội bộ.
2. **Phần đã triển khai:**
   - Catalog dữ liệu `src/lib/data/set19-specials.ts` hoàn thiện 50 mục, có định kiểu nghiêm ngặt và song ngữ VI/EN.
   - Component `src/components/database/Set19SpecialsTab.tsx` hoàn thiện đầy đủ giao diện, tìm kiếm, lọc, render SVG fallback.
   - Các adapter `src/lib/adapters/entity-resolver.ts` (`isSet19BenchOnlyUnit`, `isNonPlayableUnit`) và `item-resolver.ts` (`isSet19SpecialItem`) đã chặn triệt để rò rỉ dữ liệu.
   - Thêm 12 cặp khóa ngôn ngữ VI/EN trong `src/lib/i18n.ts`.
   - Script `scripts/sync-cdragon.ts` đã được cập nhật logic nhận diện cờ `bench_only` và `category: 'special'`.
   - Kiểm thử Playwright tại `1440x900` ở commit `ab235d0` xác nhận: 50 mục hiển thị đủ, 0 tướng nhạc cụ lọt vào danh sách tướng, 0 vật phẩm special lọt vào ma trận ghép đồ, 0 lỗi console/hydration.
3. **Phần còn thiếu / Tiêu chí nghiệm thu bổ sung:**
   - Thêm nút chuyển tab Specials vào menu thanh điều hướng Navbar (đang nằm trong file chưa commit).
   - Xác minh giá thực tế của 5 Nhạc Cụ Malzahar trên client PBE: Hiện tại đặc tả task quy định giá 1–5 vàng (`1g, 2g, 3g, 4g, 5g`), trong khi ghi chú cũ trong `set19-ground-truth.ts` lại ghi 1 vàng mỗi cái. Cần nguồn dữ liệu live để đối chiếu và chuẩn hóa đồng nhất.
   - Bổ sung icon chính thức và `apiName` từ CDragon PBE khi Riot mở lại endpoint.

---

## 6. Bản đồ mã nguồn cho phần đang làm dở

Bảng phân tích mã nguồn liên quan trực tiếp đến Task Specials Codex và các adapter liên đới:

| Chức năng | Đường dẫn file liên quan | Vai trò & Trách nhiệm | Điểm cần chú ý & Lưu ý kỹ thuật |
|---|---|---|---|
| **Dữ liệu Specials** | `src/lib/data/set19-specials.ts` | Khai báo hằng số `SET19_SPECIALS`, kiểu `Set19SpecialGroup`, nhãn `SET19_SPECIAL_PATCH = 'PBE 19.1'` | Gồm 50 entries. Cần chú ý mục `apiNameMatch` để liên kết icon với `static_entities.id`. |
| **Giao diện Tab Specials** | `src/components/database/Set19SpecialsTab.tsx` | Component Client render nội dung tab "Đồ & Cơ Chế Đặc Biệt" | Bố cục 2 cột, 8 filter pills, tích hợp `ItemIcon` với SVG fallback tự vẽ khi không có icon mạng. |
| **Trang Bách Khoa** | `src/app/database/page.tsx` (L13, L142-144) | Server Component nạp dữ liệu static entities và truyền xuống các tab | Có bộ lọc `live.mechanics?.bench_only` và `isSet19BenchOnlyUnit` để loại bỏ nhạc cụ khỏi tab Champions. |
| **Điều khiển Tab Database** | `src/components/database/DatabaseHubClient.tsx` (L16, L52-60) | Client Orchestrator quản lý query param `?tab=` | Hỗ trợ 5 giá trị tab: `odds`, `matrix`, `unlocks`, `traits`, `specials`. |
| **Thanh Điều Hướng** | `src/components/layout/Navbar.tsx` (L91) | Navigation Bar cấp ứng dụng | **Đang có thay đổi chưa commit:** Đã thêm `{ href: '/database?tab=specials', labelKey: 'db_tab_specials' }` vào menu Mùa 19. |
| **Bộ Lọc Entity** | `src/lib/adapters/entity-resolver.ts` (L558, L575-579) | Cung cấp hàm `isSet19BenchOnlyUnit` | Dùng regex nhận diện tên/id chứa `mystical instrument` hoặc `nhạc cụ huyền bí` để loại khỏi roster. |
| **Bộ Lọc Item** | `src/lib/adapters/item-resolver.ts` (L19-22, L1130) | Cung cấp hàm `isSet19SpecialItem` | Nhận diện 8 vật phẩm đặc biệt và loại bỏ chúng khi tạo công thức ghép đồ chuẩn. |
| **Thẻ Tooltip Trang Bị** | `src/components/tooltips/ItemTooltipCard.tsx` (L60-63) | Render rich hover tooltip cho trang bị | Chặn hiển thị khu vực công thức ghép (recipe strip) nếu item mang danh mục `special`. |
| **Script Đồng Bộ CDragon** | `scripts/sync-cdragon.ts` (L62, L1083, L1329-1354) | Script ingest dữ liệu từ CDragon vào database | Tự động gán `bench_only: true` cho nhạc cụ và `category: 'special'` cho các item đặc biệt. |
| **Từ Điển Song Ngữ** | `src/lib/i18n.ts` (L239-251, L712-724) | Chứa các khóa dịch thuật cho tab Specials | 12 khóa song ngữ VI/EN (`db_tab_specials`, `db_specials_filter_*`, `db_specials_search_placeholder`, `db_specials_count`). |

---

## 7. Quyết định và ràng buộc

Các quyết định kỹ thuật đã chốt và ràng buộc bất biến trong toàn bộ dự án:

1. **Quy chuẩn mã nguồn & Type Safety (ĐÃ XÁC MINH - `AGENTS.md`, `docs/RULES.md`):**
   - Áp dụng TypeScript Strict Mode trên 100% codebase. Tuyệt đối không sử dụng kiểu `any`. Sử dụng generic, discriminated union hoặc `unknown` kèm type guard.
   - Mọi cấu trúc dữ liệu entity, comp, board phải tuân thủ nghiêm ngặt `src/types/tft.ts`. Không tạo kiểu song song.
2. **Quy ước thiết kế UI & Thẩm mỹ (ĐÃ XÁC MINH - `docs/UI-REDESIGN-PLAN.md`, `AGENTS.md`):**
   - **Cấm "AI Slop":** Tuyệt đối không dùng emoji trong tiêu đề, nút bấm, thẻ thông số (`🔥`, `💡`, `🏆`, `📈`, `📌`, `🌶️`). Phải dùng icon SVG nét mảnh (`1.5px`–`1.75px`) hoặc huy hiệu text.
   - **Luật 1-Layer Container (Anti-Carditis):** Mỗi section chỉ dùng 1 bề mặt matte duy nhất (`--bg-surface`), ngăn cách các hàng bằng đường kẻ hairline `1px` (`--divider-hairline`), tuyệt đối không lồng card con viền hộp bên trong card mẹ.
   - **Bảng màu kép Cream Stone & Smoked Basalt:** Dark Mode `#13161E` (canvas) / `#181C26` (surface); Light Mode `#F0EEE9` (canvas) / `#FAF9F6` (surface). Không để xuất hiện hộp đen tuyền (`#000`) trên nền sáng.
   - **Độ mờ bề mặt matte:** Giữ mức $\ge 0.92$ (`solid: 1.0`, `frosted: 0.94`, `translucent: 0.92`) để đảm bảo khả năng đọc dữ liệu trên nền sao `StarfieldBackground`.
   - **Viền chi phí tướng (Cost Border Mandate):** Bắt buộc viền 2px đúng mã màu cho mọi avatar tướng: 1g `#64748b`, 2g `#22c55e`, 3g `#3b82f6`, 4g `#a855f7`, 5g `#eab308`, 7g prismatic gradient.
   - **Điều khiển thống nhất:** Sử dụng `<CustomSelect>` thay thế 100% thẻ `<select>` gốc của trình duyệt.
3. **Bảo mật & Phân lập Secret (ĐÃ XÁC MINH - `docs/RULES.md`, `docs/ARCHITECTURE.md`):**
   - Tuyệt đối không đưa `RIOT_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET_KEY` vào client bundle.
   - Client-side dùng Supabase Anon Key qua `src/lib/supabase/client.ts`. Server Actions & Scripts dùng `src/lib/supabase/admin.ts`.
   - Cookie admin sử dụng token HMAC-SHA256 có thời hạn (24h) và kiểm tra bằng `crypto.timingSafeEqual`.
4. **Kiến trúc Set-Agnostic (ĐÃ XÁC MINH - `docs/ARCHITECTURE.md`):**
   - Không hardcode cố định số mùa hay tên tướng vào logic lõi. Điều khiển động qua biến môi trường `NEXT_PUBLIC_ACTIVE_SET_ID` (`TFT19`).
   - Mọi cơ chế mùa giải độc thù được đóng gói trong cột JSONB `mechanics` và đọc qua adapter `src/lib/adapters/set-mechanic.ts`.
5. **Hiệu năng & Trải nghiệm (ĐÃ XÁC MINH - `docs/UI-REDESIGN-PLAN.md`):**
   - Cột số liệu thống kê luôn dùng font `font-variant-numeric: tabular-nums`.
   - Giao diện có khóa kích thước (locked min-w) để khi chuyển đổi ngôn ngữ `VI <-> EN` hoặc cỡ chữ `sm/md/lg` không xảy ra giật layout (zero layout shift).
   - Header luôn ở chiều cao `56px` cố định, không bị che khuất nội dung.

---

## 8. Kiểm tra và rủi ro

### 8.1. Kết quả các lệnh kiểm tra đã chạy trong phiên
- `git status`: Xác nhận working tree sạch sẽ, chỉ có 1 thay đổi nhỏ tại `src/components/layout/Navbar.tsx`.
- `npm run typecheck` (`tsc --noEmit`): Hoàn thành thành công, **0 lỗi type**.
- `npm run build`: Hoàn thành trong 5.6s, **Exit code 0**, biên dịch thành công 13/13 static pages, 15 route paths hợp lệ.
- `npx tsx scripts/verify-unit-analytics.ts`: 10/10 assertions đạt.
- `npx tsx scripts/verify-task7-r1.ts`: 11/11 assertions đạt (kiểm tra routing Riot API, bảo mật key, tính toán 5 trục radar).
- `npm run lint`: Phát hiện trình interactive wizard của `next lint` do chưa cấu hình file `.eslintrc`; đã dừng tiến trình an toàn để không làm nghẽn terminal.

### 8.2. Danh sách rủi ro kỹ thuật & Dữ liệu
1. **Rủi ro kết nối CommunityDragon PBE (ĐÃ XÁC MINH):**
   - Máy chủ PBE của CommunityDragon từng trả về HTTP 000 trong phiên kiểm tra trước. Hiện tại hệ thống đang dựa vào dữ liệu ground-truth có sẵn trong mã nguồn (`set19-ground-truth.ts`, `set19-specials.ts`) và các biểu tượng SVG dự phòng. Nếu CDragon thay đổi cấu trúc URL, cần kiểm tra lại script sync.
2. **Rủi ro mâu thuẫn dữ liệu giá Nhạc Cụ Malzahar (ĐÃ XÁC MINH):**
   - Trong `src/lib/data/set19-specials.ts`, 5 nhạc cụ được định giá bậc thang 1–5 vàng (`1g, 2g, 3g, 4g, 5g`) theo đặc tả của Feature Task 9. Tuy nhiên, trong ghi chú chiến thuật cũ tại `src/lib/adapters/set19-ground-truth.ts`, ghi nhận mỗi nhạc cụ có giá 1 vàng. Rủi ro này không gây crash app nhưng cần được làm rõ với dữ liệu game thực tế.
3. **Rủi ro 5 file SQL Migration chưa chạy trên Supabase (ĐÃ XÁC MINH):**
   - Các file migration `002_telemetry_and_bilingual.sql` đến `006_security_hardening_rls.sql` mới chỉ được tạo và kiểm tra ở tầng code, chưa được thực thi trên cơ sở dữ liệu Supabase production. Code ứng dụng đã được viết các lớp bọc (graceful fallback/in-memory) để app vẫn chạy tốt khi chưa có bảng mới, nhưng tính năng lưu cache crawler và rate-limit DB sẽ chỉ hoạt động đầy đủ sau khi chạy SQL.
4. **Cảnh báo DNS Supabase khi build offline (ĐÃ XÁC MINH):**
   - Trong quá trình prerender static pages, nếu máy không có kết nối internet ra Supabase, Next.js sẽ log lỗi `ENOTFOUND` khi gọi fetch dữ liệu. Ứng dụng đã xử lý bắt lỗi này và tự động chuyển về dữ liệu baseline local nên build vẫn kết thúc với exit code 0.

---

## 9. Kế hoạch tiếp tục

Thứ tự các bước cụ thể để AI Agent tiếp theo hoàn thiện công việc:

### Phần có thể thực hiện ngay (Không cần người dùng can thiệp)
1. **Hoàn tất cập nhật Navbar:**
   - **Tệp tác động:** `src/components/layout/Navbar.tsx`.
   - **Hành động:** Giữ nguyên liên kết `{ href: '/database?tab=specials', labelKey: 'db_tab_specials' }` trong danh sách menu `set19` và kiểm tra hiển thị.
   - **Kết quả mong đợi:** Người dùng nhấp vào mục "Mùa 19" trên thanh menu sẽ thấy tùy chọn "Đồ & Cơ Chế Đặc Biệt" dẫn đến `/database?tab=specials`.
   - **Cách kiểm chứng:** Chạy `npm run typecheck` và `npm run build`.
2. **Xây dựng script kiểm thử tự động cho Task Specials Codex:**
   - **Tệp tác động:** Tạo mới `scripts/verify-task-specials.ts`.
   - **Hành động:** Viết các assertion kiểm tra: danh mục có đủ 50 mục, đủ 7 nhóm, hàm `isSet19BenchOnlyUnit` lọc đúng 5 nhạc cụ Malzahar, hàm `isSet19SpecialItem` lọc đúng 8 vật phẩm special khỏi danh sách công thức ghép, kiểm tra 12 khóa i18n VI/EN.
   - **Kết quả mong đợi:** Script chạy qua lệnh `npx tsx scripts/verify-task-specials.ts` và trả về kết quả PASS 100%.

### Phần cần người dùng quyết định hoặc thực hiện thủ công
1. **Chạy SQL Migrations trên Supabase:**
   - **Hành động từ người dùng:** Mở Supabase Dashboard $\rightarrow$ SQL Editor, thực thi lần lượt các file:
     - `supabase/migrations/002_telemetry_and_bilingual.sql`
     - `supabase/migrations/003_curated_tiers.sql`
     - `supabase/migrations/004_riot_serverless_cache.sql`
     - `supabase/migrations/005_sync_status_and_admin_secrets.sql`
     - `supabase/migrations/006_security_hardening_rls.sql`
2. **Cập nhật Riot API Key khi hết hạn:**
   - **Hành động từ người dùng:** Lấy key mới từ `developer.riotgames.com`, sau đó truy cập `/admin` và dùng tính năng **3-Second Hot-Swap** để cập nhật mà không cần deploy lại code.
3. **Đối chiếu dữ liệu PBE thực tế:**
   - **Hành động từ người dùng / Agent:** Khi Riot mở lại CDragon PBE, xác nhận giá chính thức của 5 nhạc cụ Malzahar (1–5g hay đồng giá 1g) để đồng bộ nhất quán giữa `set19-specials.ts` và `set19-ground-truth.ts`.

---

## 10. Câu hỏi còn mở

Những câu hỏi **không thể tự suy luận hoặc trả lời từ tài liệu/mã nguồn hiện có**:
1. *Về cơ chế game Mùa 19:* Giá vàng chính thức trong client PBE của 5 Nhạc Cụ Huyền Bí của Malzahar là bậc thang 1–5 vàng (theo spec Task 9) hay đồng giá 1 vàng (theo ghi chú chiến thuật cũ)?
2. *Về tài nguyên đồ họa:* Icon chính thức của Ấn Heartsteel trên CDragon Set 19 sẽ dùng mã nào (hiện tại fallback đang mượn tạm `trait_icon_18_bountyseeker.png`)?
3. *Về kế hoạch triển khai:* Người dùng dự định tiếp tục chạy ứng dụng ở môi trường local/staging để test tiếp các tính năng hay muốn cấu hình GitHub Secrets và Vercel để đưa lên production ngay?

---
*Bản tài liệu này được tạo tự động bởi Antigravity Agent dựa trên quá trình kiểm tra thực tế toàn bộ repository TFT-TOOL.*
