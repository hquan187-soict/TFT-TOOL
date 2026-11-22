# Bàn giao — Feature Task 9: Set 19 Specials Codex

**Mốc:** 22/11/2026. Đã lưu checkpoint trước QA; phiên này không hiển thị số liệu quota 5 giờ/tuần đáng tin cậy.

## Đã hoàn thành

- Tạo catalog `SET19_SPECIALS`: 50 mục, đủ 7 nhóm, nội dung VI/EN, nhãn `PBE 19.1`, `apiNameMatch` tùy chọn. Hiện chỉ xác nhận ID CDragon cho Ấn Heartsteel trong dữ liệu Set 19 có sẵn; các mục còn lại dùng SVG dự phòng.
- Đồng bộ CDragon nhận diện năm nhạc cụ Malzahar là `bench_only` và tám scroll/horn/contract/charm là `special`. Helper roster chung loại nhạc cụ khỏi các picker; `/database` cũng lọc live rows theo ID, tên và metadata.
- Thêm tab `/database?tab=specials`: tìm tên VI/EN, tám pill (Tất cả + bảy nhóm), hai cột desktop, icon CDragon khi khớp, SVG dự phòng, nhãn chủ sở hữu và mốc kích hoạt. Thêm 12 khóa i18n VI/EN.
- Chặn vật phẩm special bị phân loại sai trong DB cũ khỏi ma trận đồ ghép, phân loại tooltip và công thức tooltip.

## Tệp đã sửa

`src/lib/data/set19-specials.ts`, `scripts/sync-cdragon.ts`, `src/types/tft.ts`, `src/lib/adapters/entity-resolver.ts`, `src/lib/adapters/item-resolver.ts`, `src/app/database/page.tsx`, `src/components/database/DatabaseHubClient.tsx`, `src/components/database/Set19SpecialsTab.tsx`, `src/components/tooltips/ItemTooltipCard.tsx`, `src/lib/i18n.ts`.

## Kiểm tra đã chạy

- `git diff --check`: đạt.
- `npm run typecheck`: đạt, 0 lỗi.
- `npx tsc --noEmit`: đạt, 0 lỗi.
- Assert bằng `node -r tsx/cjs`: 50 mục/7 nhóm/5 nhạc cụ, nhận diện special và loại row `craftable` cũ khỏi recipe; đạt.
- `npm run build`: exit 0, biên dịch thành công, tạo 13/13 trang. Trong giai đoạn prerender có log `ENOTFOUND` đến Supabase do DNS môi trường, app dùng fallback Set 19.
- `impeccable detect --json --changed`: `[]`.
- Playwright MCP tại `http://localhost:3000/database?tab=specials`, viewport 1440×900: Dark/VI và Cream Stone Light/EN đều có 50 mục, hai cột; tám pill trả 50/6/11/7/6/5/9/6 mục. Tìm VI/EN và trạng thái rỗng đúng; placeholder hiển thị trọn. Icon Ấn Heartsteel tải (32px), 49 mục dùng SVG. Champions grid tìm `Mystical Instrument` trả 0/94, `/collab` trả 0; ma trận đồ ghép không có tám vật phẩm special. Console 0 lỗi/0 cảnh báo hydration, lần tải sau build 89 request 200/304, 0 ảnh hỏng/HTTP 4xx/5xx. Sau hai chỉnh sửa nội dung cuối, QA kiểm riêng Nhạc Cụ Bãi Biển và Sứ Giả Khe Nứt: đạt, console 0 lỗi/cảnh báo.
- Ảnh: [Dark](/Users/quanhoang/Documents/GitHub/TFT-TOOL/.playwright-mcp/tft-set19-specials-dark.png), [Light](/Users/quanhoang/Documents/GitHub/TFT-TOOL/.playwright-mcp/tft-set19-specials-light.png).

## Dữ liệu PBE cần xác minh

- CDragon PBE trực tiếp không truy cập được (`HTTP 000`). Snapshot repo xác nhận điều kiện mở Baron (mua đủ năm nhạc cụ, 60.000 sát thương), Baron chiếm hai ô, điều kiện mở Taliyah qua Ô Nhạc Cụ, Bard có Horn, Dr. Mundo có Contract và ID Ấn Heartsteel.
- Giá năm nhạc cụ đang theo đặc tả **1–5 vàng**; ghi chú chiến thuật cũ ở `set19-ground-truth.ts` lại nói mỗi nhạc cụ **1 vàng**. Cần đối chiếu PBE rồi sửa nguồn sai.
- Các chi tiết chưa có ID/icon hoặc thông số riêng trong snapshot (bốn Charm, các consumable khác, dummy/hex/summon/selector) hiện ghi đúng mức đặc tả cung cấp; không thêm số suy đoán. Các số `+125% Bias`, `+12% AS`, hồi `2%/3 giây`, `+15%` và `1 vàng/5 hạ gục` cũng chỉ có trong đặc tả.
- Icon Ấn Heartsteel tải được từ CDragon nhưng URL hiện là `trait_icon_18_bountyseeker.png` trong fallback Set 19; cần xác minh hình này có đúng với PBE Set 19 hay không.
- Build có log DNS `ENOTFOUND` đến Supabase khi prerender; exit vẫn 0 và fallback Set 19 hiển thị. Chưa chạy sync live hay ghi Supabase.

## Giao diện catalog cho Task 10 và bước tiếp theo

- Import `SET19_SPECIALS`, `SET19_SPECIAL_PATCH`, `Set19Special`, `Set19SpecialGroup` từ `src/lib/data/set19-specials.ts`. Mỗi mục có `id`, `group`, tên/chủ sở hữu/mô tả VI/EN, mốc kích hoạt tùy chọn và `apiNameMatch` tùy chọn. Dùng `apiNameMatch` để tra chính xác `static_entities.id`; thiếu icon thì dùng SVG.
- Dùng `isSet19BenchOnlyUnit`/`isNonPlayableUnit` cho roster và `isSet19SpecialItem` cho dữ liệu trang bị/recipe. Metadata sync lưu `bench_only: true` hoặc `category: 'special'`.
- Bước tiếp theo: khi CDragon PBE truy cập được, xác minh năm nhạc cụ, giá và icon/ID của các mục special; cập nhật catalog và sync theo dữ liệu gốc, rồi chạy lại typecheck, build và QA các mục thay đổi.
