# TFT Tool — Nền Tảng Phân Tích Meta ĐTCL ($0/Tháng)

Hệ thống phân tích meta và tiện ích Đấu Trường Chân Lý (Teamfight Tactics) tối ưu hóa chi phí vận hành $0/tháng (Vercel Hobby + Supabase Free Tier + GitHub Actions Cron), thiết kế chuẩn Cloud-Native và sẵn sàng cho các mùa giải tương lai (Set 18, Set 19 Unlockables, v.v.).

---

## ⚡ Công Nghệ Cốt Lõi (Tech Stack)
- **Framework:** Next.js 15+ (App Router), React 19
- **Ngôn ngữ:** TypeScript (Chế độ Strict Mode 100%, cấm `any`)
- **Giao diện:** Tailwind CSS (Dark Mode chuyên dụng: `#0B0F19`, `#131B2E`), Lucide React
- **Cơ sở dữ liệu:** Supabase (PostgreSQL với RLS & trường `mechanics JSONB` linh hoạt theo mùa)
- **Thuật toán Crawler:** Thuật toán gom cụm Jaccard Similarity (≥ 70%) phân tích trận đấu Thách Đấu từ 4 khu vực (`vn2`, `kr`, `na1`, `euw1`)

---

## 🚀 Hướng Dẫn Cài Đặt Nhanh

### 1. Yêu cầu hệ thống
- Node.js version 20 trở lên (khuyên dùng Node 22+)
- Trình quản lý gói `npm`

### 2. Cài đặt thư viện
```bash
npm install
```

### 3. Cấu hình biến môi trường
Tạo file `.env.local` từ mẫu `.env.example`:
```bash
cp .env.example .env.local
```
Điền các giá trị:
- `NEXT_PUBLIC_SUPABASE_URL`: Đường dẫn URL dự án Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Khóa công khai anon của Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: Khóa dịch vụ quản trị Supabase (dùng cho scripts và cron).
- `RIOT_API_KEY`: Khóa Riot API (lấy từ https://developer.riotgames.com/).
- `NEXT_PUBLIC_ACTIVE_SET_ID`: Mã mùa giải kích hoạt (mặc định: `TFT18` hoặc `TFT19`).

### 4. Khởi tạo Cơ Sở Dữ Liệu
Chạy file script SQL `supabase/migrations/001_init_schema.sql` trong giao diện **SQL Editor** của Supabase Dashboard.

### 5. Đồng bộ dữ liệu tướng & trang bị từ CommunityDragon
```bash
npm run sync:cdragon
```

### 6. Chạy máy chủ phát triển (Development Server)
```bash
npm run dev
```
Mở trình duyệt tại [http://localhost:3000](http://localhost:3000). Ứng dụng có sẵn dữ liệu mẫu chuẩn (Mock Seed), tự động chuyển sang đọc cơ sở dữ liệu thật khi có kết nối Supabase.

---

## 🤖 Hệ Thống Tự Động Hóa (GitHub Actions Worker)
Quy trình `.github/workflows/crawler.yml` được cấu hình tự động kích hoạt mỗi 30 phút một lần:
1. Thu thập trận đấu rank Thách Đấu & Đại Cao Thủ từ 4 cụm máy chủ.
2. Áp dụng thuật toán Jaccard để gom cụm các bộ cờ vào `meta_comps`.
3. Tự động nhận diện bài dị (**Bài Dị Leo Rank** - Tỉ lệ chơi thấp < 3% nhưng thứ hạng trung bình xuất sắc < 3.6).
4. Cập nhật bảng xếp hạng mà không tốn chi phí máy chủ.

Để kích hoạt trên GitHub:
Vào **Settings > Secrets and variables > Actions** của Repository và thêm:
- `RIOT_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_ACTIVE_SET_ID`

---

## 📐 Cấu Trúc Thư Mục
```
├── .agent/                  # Quy tắc AI & Tài liệu kỹ năng (Skills Layer)
│   ├── rules/
│   │   ├── 01-architecture.md
│   │   └── 02-ui-ux-design.md
│   └── skills/
│       ├── cdragon-sync/SKILL.md
│       └── riot-meta-crawler/SKILL.md
├── .github/workflows/       # GitHub Actions Cron Workers
│   └── crawler.yml
├── scripts/                 # Worker scripts thu thập dữ liệu & gom cụm
│   ├── crawl-meta.ts
│   └── sync-cdragon.ts
├── src/
│   ├── app/                 # Next.js 15 App Router
│   ├── components/          # UI Components & Thẻ đội hình Meta Accordion
│   │   ├── layout/
│   │   ├── meta/
│   │   └── ui/
│   ├── lib/                 # Adapters & Supabase clients
│   │   ├── adapters/
│   │   └── supabase/
│   └── types/               # Single Source of Truth TypeScript interfaces
└── supabase/migrations/     # PostgreSQL RLS & Schema migrations
```

---

## 🛡️ Nguyên Tắc Thiết Kế Không Phụ Thuộc Mùa Giải (Set-Agnostic)
- Không bao giờ fix cứng tên tướng hoặc số mùa giải trong UI logic.
- Tất cả cơ chế mùa giải đặc biệt (như Bùa Chú mùa 18, Nhiệm Vụ Mở Khóa tướng mùa 19) được lưu trữ trong cột `mechanics JSONB` và xử lý linh hoạt thông qua adapter `src/lib/adapters/set-mechanic.ts`.
