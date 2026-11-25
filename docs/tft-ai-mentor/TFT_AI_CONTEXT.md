# BỐI CẢNH DỰ ÁN: HỆ THỐNG AI PHÂN TÍCH META TFT (CHI PHÍ 0Đ)

*Cập nhật lần cuối: 25/11/2026*

## 1. Mục tiêu & Nguyên tắc Mùa 18 vs Mùa 19
- Xây dựng hệ thống AI phân tích meta Đấu Trường Chân Lý (TFT) và gợi ý đội hình tối ưu, tự động đồng bộ dữ liệu lên web `TFT-TOOL` (https://tft-tool-henna.vercel.app) với chi phí vận hành **0 đồng**.
- **Mục tiêu vận hành thực tế:** **Mùa 19 (Prismatic Tour / Nhạc Hội Muôn Màu, ra mắt bản chính thức 02/12/2026)**.
- **Nguyên tắc Set-Agnostic & Bám Meta Tự Động:** Dữ liệu live Mùa 18 hiện tại chỉ dùng để kiểm thử pipeline, đo tốc độ crawl và xác nhận thuật toán. Toàn bộ pipeline 100% không hardcode tướng/tộc/đồ của Mùa 18, tự động đọc schema động từ Riot Match-v1 (hỗ trợ chuẩn định danh TFT Unreal `DA_19_*`, tướng 7 vàng / 2 ô, Dynamic Schema Inspector), đối chiếu metadata từ `public.static_entities`, và luôn phản ánh biến động meta theo bản vá mới nhất.

## 2. Kiến trúc hệ thống (Batch Inference - Tách rời AI khỏi Web)
`Riot API (VN2 / SEA)` -> `GitHub Actions (03:00 sáng GMT+7 hằng ngày) / Kaggle Notebook (TFT-Meta-AI-v1)` -> `Supabase (public.tft_meta id=1 + hướng tới đồng bộ public.meta_comps & public.entity_telemetry)` -> `Web Vercel (/ai-meta, Trang chủ /, và /collab)`

## 3. Hạ tầng & Cấu hình hiện có
- **Repo GitHub:** `TFT-TOOL` (nhánh `main`).
- **Huấn luyện thủ công / kiểm thử:** Kaggle Notebook `TFT-Meta-AI-v1` (đã lưu Version 2 Quick Save, bật Internet & GPU T4 x2). Mã nguồn đồng bộ trong repo:
  - `scripts/kaggle/train_meta_v2.py`
  - `scripts/kaggle/TFT-Meta-AI-v1.ipynb`
  - `scripts/kaggle/requirements.txt`
- **Tự động hóa CI/CD (GitHub Actions):**
  - Workflow: `.github/workflows/update-tft-meta.yml` (chạy định kỳ 03:00 sáng giờ VN hằng ngày + chạy tay qua `workflow_dispatch` với tham số `target_matches`, `target_set_number`, `push_to_supabase`).
- **Riot Developer Portal:**
  - Hiện đang dùng Development Key (hạn 24h) để kiểm thử.
  - Đơn **Personal API Key** đã nộp: App **`TFT.VN COMPANION` (App ID `910996`)**, trạng thái **`Pending Review`**.
- **Cơ sở dữ liệu (Supabase):**
  - `public.tft_meta` (`id = 1`, JSONB `data`, `updated_at`): bật RLS đọc công khai cho `anon`, hiện chứa JSON schema `2.0-set-agnostic` (179.7 KB).
  - `public.static_entities`: cung cấp metadata song ngữ Việt/Anh, `cost`, `traits`, `stats`, `mechanics` cho `TFT18` và `TFT19`.
  - `public.meta_comps` & `public.entity_telemetry`: hiện phục vụ trang chủ `/` và công cụ `/collab` (đang dùng giáo án PBE 19.1, dự kiến nối dữ liệu AI ở Checkpoint 4.5).
- **Frontend (Vercel Hobby):**
  - **Đã nối AI Live (`/ai-meta`):** `src/lib/meta/ai-meta-insights.ts`, `src/components/meta/AiMetaInsightsPanel.tsx`, `src/app/ai-meta/page.tsx` hiển thị 2 tab **Đội hình AI** + **Top Tướng SHAP**, chỉ số `AUC | MAE`, chuẩn hóa nhãn bản vá Unreal và tách chuẩn `DA_19_` vs `DA_18_`.
  - **Trang chủ (`/`) & Công cụ Collab (`/collab`):** `src/app/page.tsx` (hỗ trợ 6 bậc `S / A / B / C / D / Spicy`), `src/app/collab/page.tsx` và `src/lib/collab/collab-evaluator.ts` (hiện đang chấm S–D theo luật cứng PBE 19.1, sẽ nối dữ liệu AI live ở Checkpoint 4.5).

## 4. Tiến độ đã hoàn thành (Tính đến 25/11/2026)
- [x] **PART 1 (MVP):** Hạ tầng Kaggle, crawl 30 trận mẫu, LightGBM cơ bản, đẩy JSON v1 lên `public.tft_meta` (`id = 1`).
- [x] **PART 2 (Kết nối Web Vercel):** Kết nối Supabase lên web, ánh xạ tên/ảnh tiếng Việt và deploy production lên Vercel.
- [x] **PART 3 (AI v2 Fine-Grained + Gom cụm đội hình + BiS + UI nâng cấp):**
  - Crawl thành công **2.459 trận Ranked sạch VN2/SEA (19.672 bàn cờ × 1.125 đặc trưng)** có Dual-Window Rate Limiter (50 trận/phút, 0 lỗi 429) và checkpoint/resume `matches_raw.jsonl`.
  - Huấn luyện LightGBM 2 mục tiêu (5-Fold `StratifiedGroupKFold` theo `match_id`, Anti-Leakage bỏ `last_round`) đạt **ROC-AUC = 0.9218**, **LogLoss = 0.3555**, **Placement MAE = 0.9949**.
  - Gom cụm k-NN Cosine + Louvain tách **37 cụm đội hình rõ ràng**, tự động nhận diện Carry/Tank, Top 3 BiS theo Bayesian Delta và xếp hạng S/A/B/C-tier.
  - Đẩy JSON v2 tương thích ngược (179.7 KB) lên `public.tft_meta` (`id = 1`, HTTP 200) và deploy giao diện `/ai-meta` mới lên Vercel.
- [x] **PART 4 (Checkpoint 4.2 & 4.3):** Tách `train_meta_v2.py` + `requirements.txt`, dựng xong `.github/workflows/update-tft-meta.yml` và kiểm chứng chạy thành công trên GitHub Actions runner.

## 5. Ghi nhận kỹ thuật thực tế & Điểm cần nâng cấp trước Go-Live
- Riot đã gỡ `augments` khỏi Match-v1 từ Patch 14.23 (`augments_available: false` trên live), pipeline vẫn giữ bộ trích xuất động để tự bật nếu API mở lại.
- Riot Unreal hiện trả `game_version = "TFT Unreal Version ?.?.?.?"`, web đã tự fallback hiển thị `Mùa {N} Live`, nhưng crawler cần thêm bộ lọc **cửa sổ trượt 3–5 ngày theo `game_datetime`** để tách meta mới/cũ chính xác ngay cả khi chuỗi version bị lỗi.
- Cache thư mục `tft_meta_v2` trên GitHub Actions cần cơ chế xoay vòng / dọn trận quá hạn để không dùng lại trận cũ khi đã đủ `TARGET_MATCHES`.
- Phân hạng hiện mới có 4 bậc (`S / A / B / C`), cần mở rộng thêm **`D`** và **`Dị / Spicy (mới nổi)`** khớp với trang chủ `/`.

## 6. Việc cần làm tiếp theo
1. **Checkpoint 4.4 (Ưu tiên buổi tới):** Nâng cấp `train_meta_v2.py` & `.github/workflows/update-tft-meta.yml` để bổ sung **Tier `D` & `Dị (Spicy)`** + **cơ chế cửa sổ trượt 3–5 ngày** (kèm cập nhật bộ lọc 6 Tier trên `/ai-meta`).
2. **Checkpoint 4.5:** Đồng bộ kết quả AI từ `train_meta_v2.py` sang bảng `public.meta_comps` & `public.entity_telemetry` để **trang chủ `/`** và **công cụ xoay bài `/collab`** (`collab-evaluator.ts`) tự động đánh giá Tier S–D, khuyến nghị và gợi ý đội hình theo meta live.
3. **Checkpoint 4.1:** Cập nhật **Personal API Key** vĩnh viễn vào GitHub Secret `RIOT_API_KEY` ngay khi đơn **`TFT.VN COMPANION` (App ID `910996`)** được Riot duyệt sang `Approved`.
4. **PART 5 — Go-Live Mùa 19 (02/12/2026):** Kiểm tra `static_entities` cho `TFT19`, chạy workflow với `target_set_number = 19`, rà soát `schema_discovery` và nghiệm thu toàn diện `/`, `/ai-meta`, `/collab` trên production.
