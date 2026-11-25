# LỘ TRÌNH XÂY DỰNG HỆ THỐNG AI PHÂN TÍCH META TFT (CHI PHÍ 0Đ)

*Cập nhật lần cuối: 25/11/2026*

## PART 1: Hạ tầng lõi & Luồng dữ liệu MVP (ĐÃ HOÀN THÀNH)
- [x] **Checkpoint 1.1:** Khởi tạo Kaggle Notebook `TFT-Meta-AI-v1`, xác minh SĐT, bật Internet & GPU T4 x2, cấu hình Secrets (`RIOT_API_KEY`, `SUPABASE_URL`, `SUPABASE_KEY`).
- [x] **Checkpoint 1.2:** Viết script gọi Riot API (`vn2` / `sea`) lấy dữ liệu trận đấu bậc Thách Đấu xuất ra `matches.csv`.
- [x] **Checkpoint 1.3:** Tiền xử lý Multi-Hot Encoding cho danh sách tướng + cấp độ (`level`), huấn luyện mô hình LightGBM dự đoán tỷ lệ vào Top 4 (`tft_meta_model.pkl`).
- [x] **Checkpoint 1.4:** Khởi tạo bảng `public.tft_meta` trên Supabase (bật RLS, cho phép `anon` đọc công khai) và đẩy thành công Top 20 tướng meta (`meta_insights.json`) lên dòng `id = 1` (HTTP 201).

## PART 2: Kết nối Frontend Vercel & Chuẩn hóa hiển thị tiếng Việt (ĐÃ HOÀN THÀNH)
- [x] **Checkpoint 2.1:** Cấu hình biến môi trường Supabase (`NEXT_PUBLIC_SUPABASE_URL` và `Publishable key`) trên dự án web cục bộ và trên Vercel Dashboard.
- [x] **Checkpoint 2.2:** Viết hàm truy vấn dữ liệu dòng `id = 1` từ bảng `tft_meta` trên Supabase lên giao diện trang web TFT.
- [x] **Checkpoint 2.3:** Ánh xạ (Map) mã tướng thô (`character_id` từ Riot API) sang tên tiếng Việt, ảnh đại diện tướng và chỉ số hiển thị trực quan trên giao diện web.
- [x] **Checkpoint 2.4:** Kiểm thử giao diện trên local, đẩy code lên GitHub để Vercel tự động deploy bản cập nhật tại `https://tft-tool-henna.vercel.app`.

## PART 3: Nâng cấp "Trí khôn" AI & Thuật toán Gợi ý Đội hình (ĐÃ HOÀN THÀNH)
- [x] **Checkpoint 3.1:** Mở rộng quy mô kéo dữ liệu lên 2.000–5.000 trận (đã kiểm chứng 2.459 trận Ranked sạch = 19.672 bàn cờ VN2/SEA), có Dual-Window Rate Limiter, Retry 429, Checkpoint/Resume (`matches_raw.jsonl`) và lọc cứng Set/Patch mới nhất.
- [x] **Checkpoint 3.2:** Thiết kế Fine-Grained Set-Agnostic Feature Engineering (1.125 đặc trưng: tướng + cấp sao + giá vàng, cặp tướng–đồ, phân loại đồ, tộc/hệ, Dynamic Schema Inspector), huấn luyện LightGBM 2 mục tiêu (5-Fold `StratifiedGroupKFold`, Anti-Leakage) đạt **ROC-AUC = 0.9218**, **LogLoss = 0.3555**, **MAE = 0.9949**.
- [x] **Checkpoint 3.3:** Xây dựng thuật toán gom cụm k-NN Cosine + Louvain tách **37 cụm đội hình rõ ràng** (khung 8–9 tướng, phân vai Carry/Tank, Top 3 BiS theo Bayesian Delta, xếp hạng S/A/B/C-tier).
- [x] **Checkpoint 3.4:** Mở rộng JSON tương thích ngược (`meta_insights_v2.json`, 179.7 KB) đẩy thành công lên `public.tft_meta` (`id = 1`, HTTP 200) và nâng cấp giao diện Web Vercel (`AiMetaInsightsPanel.tsx` & `/ai-meta`) hiển thị tab **Đội hình AI** + **Top Tướng SHAP** + vá chuẩn `DA_19_`.

## PART 4: Tự động hóa 100%, Bám Meta & Kết nối Toàn Web (ĐANG THỰC HIỆN)
- [ ] **Checkpoint 4.1:** Cập nhật Riot **Personal API Key** vĩnh viễn vào GitHub Secret `RIOT_API_KEY` ngay khi đơn **`TFT.VN COMPANION` (App ID `910996`, hiện `Pending Review`)** được Riot duyệt.
- [x] **Checkpoint 4.2:** Tách toàn bộ code xử lý và huấn luyện thành tệp Python độc lập (`scripts/kaggle/train_meta_v2.py`) kèm `scripts/kaggle/requirements.txt`, hỗ trợ cấu hình qua biến môi trường CI và cả 2 định dạng khóa Supabase.
- [x] **Checkpoint 4.3:** Thiết lập **GitHub Actions** (`.github/workflows/update-tft-meta.yml`, chạy định kỳ lúc 3:00 sáng giờ VN hằng ngày + `workflow_dispatch`) và kiểm chứng chạy thành công trên runner.
- [ ] **Checkpoint 4.4 (MỤC TIÊU BUỔI TỚI):** Nâng cấp `scripts/kaggle/train_meta_v2.py`, `.github/workflows/update-tft-meta.yml` và giao diện `/ai-meta`:
  - Mở rộng phân hạng đội hình đủ 6 bậc: **`S`, `A`, `B`, `C`, `D`, và `Spicy` (Dị / mới nổi)** (nhận diện bài tỷ lệ chọn thấp + hiệu quả cao + biến động xu hướng so với snapshot trước).
  - Áp dụng **cửa sổ trượt 3–5 ngày gần nhất** (lọc theo `game_datetime`, tự loại trận quá hạn khỏi `matches_raw.jsonl`, làm mới `match_ids_queue.json` mỗi ngày và tự reset cache khi đổi patch) để đảm bảo tự bám sát meta kể cả khi Riot trả chuỗi `game_version` lỗi (`?.?.?.?`).
- [ ] **Checkpoint 4.5:** Kết nối AI Live vào **Trang chủ `/`** và **Công cụ xoay bài `/collab`**:
  - Đồng bộ đầu ra AI từ `train_meta_v2.py` sang bảng `public.meta_comps` và `public.entity_telemetry` trên Supabase.
  - Nâng cấp `src/lib/collab/collab-evaluator.ts` và `src/app/collab/page.tsx` dùng dữ liệu sức mạnh thực tế từ AI (`shap_impact`, `avg_placement`, `top4_rate` & đội hình Tier S/A live) để tự động chấm hạng S–D, quyết định nên đánh hay bỏ, hướng triển khai và đội hình gợi ý thay đổi theo từng bản vá.

## PART 5: Go-Live Mùa 19 Chính Thức (MỤC TIÊU NGÀY 02/12/2026)
- [ ] **Checkpoint 5.1:** Kiểm tra đồng bộ đầy đủ bảng `public.static_entities` cho `set_id = 'TFT19'` (ID chuẩn TFT Unreal `DA_19_*`, tướng 7 vàng / 2 ô, trang bị & tộc/hệ Mùa 19).
- [ ] **Checkpoint 5.2:** Chạy pipeline AI trên dữ liệu live Mùa 19 (`target_set_number = 19`), kiểm tra báo cáo `schema_discovery` (phát hiện các trường Kì ngộ/cơ chế Mùa 19 & Collab mới trong Match-v1 nếu có) và tinh chỉnh trọng số đặc trưng nếu cần.
- [ ] **Checkpoint 5.3:** Nghiệm thu toàn diện giao diện trang chủ `/`, `/ai-meta` và `/collab` trên `https://tft-tool-henna.vercel.app` với dữ liệu Mùa 19 live tự cập nhật hằng ngày.
