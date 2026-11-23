# Bàn giao — Feature Task 10: Set 19 Builder

**Mốc:** 23/11/2026. Phiên không hiển thị quota 5 giờ/tuần đáng tin cậy; agent QA từng chạm quota rồi tiếp tục sau giờ đặt lại.

## Đã làm

- Mở rộng state và codec URL tùy chọn cho vật thể, Spotlight, ô Here I Am và cấu hình tộc/hệ; giới hạn payload 16 KB, URL cũ vẫn giải mã được.
- Thêm ô kề Beach Pop, thanh công cụ vật thể, ô thứ 29, hiển thị chỉ đọc trong `CompHexBoard`, sáu trang bị Special và bốn bộ chọn tộc/hệ có điều kiện.
- Nối các state vào `BuilderClient`: thao tác tướng/trang bị ở ô thứ 29, chia sẻ và khôi phục URL, Sona cộng một tộc, Baron chiếm hai suất; thêm nhãn VI/EN.
- Giữ nguyên thay đổi có sẵn trong `src/components/layout/Navbar.tsx` và `PROJECT_HANDOFF.md`.

## Tệp đã sửa

`src/types/tft.ts`, `src/lib/builder-codec.ts`, `src/lib/builder/hex-adjacency.ts`, `src/lib/adapters/set-mechanic.ts`, `src/components/builder/builder-utils.ts`, `src/components/builder/{BuilderClient,InteractiveHexBoard,SpecialBoardToolbar,ItemPicker,RosterPicker,TraitSelectorPanel,TraitSidebar}.tsx`, `src/components/comps/CompHexBoard.tsx`, `src/app/builder/page.tsx`, `src/lib/i18n.ts`.

## Kiểm tra

- `npm run typecheck` / `npx tsc --noEmit`: đạt, 0 lỗi.
- `npm run build` sau QA: exit 0, 13/13 trang tĩnh; route QA tạm đã xóa. Khi prerender, Supabase DNS trả `ENOTFOUND`; ứng dụng dùng dữ liệu dự phòng Set 19 như trước.
- Assert state/codec: URL cũ, round-trip state mới, tọa độ sai, ô kề và Baron 2 suất: đạt. Assert Mixer tổng 10/14/18 và sáu món Special: đạt.
- Assert Producer Band: Heartsteel hợp lệ, chuỗi band không hợp lệ bị từ chối. `git diff --check` và `impeccable detect --json --changed` đạt (`[]`).
- Playwright MCP tại `http://127.0.0.1:3000/builder`, 1440×900: Dark/VI và Light/EN đều đạt. Đã thao tác giới hạn hai Nhạc Cụ và ô kề, Spotlight dưới tướng, ô Here I Am với Baron 2 suất, đủ loại vật thể/tooltip/gỡ, Hợp Đồng Thu Âm, True Damage A/B, Illbeats 10/14/18, Heartsteel Bias 1/2, Sona Producer +1 và điều kiện ẩn/hiện.
- Link mới mở tab khác khôi phục tướng, trang bị, vật thể, ô đặc biệt và cấu hình tộc/hệ. Link cũ từ CompCard (`?code=`) mở 9 tướng; từ `/collab` (`?board=`) mở 8 tướng. `CompHexBoard` chỉ đọc được kiểm bằng route fixture tạm ở hai theme rồi xóa route.
- Sau sửa nhãn EN: 0 lỗi/cảnh báo console, CSP hoặc hydration; 399 request đều 2xx/3xx, 119 ảnh tải thành công, 0 tràn ngang.
- Ảnh: [Builder Dark/VI](/Users/quanhoang/Documents/GitHub/TFT-TOOL/.playwright-mcp/tft-task10-builder-dark-vi-final.png), [Builder Light/EN](/Users/quanhoang/Documents/GitHub/TFT-TOOL/.playwright-mcp/tft-task10-builder-light-en-final.png), [Chỉ đọc Dark](/Users/quanhoang/Documents/GitHub/TFT-TOOL/.playwright-mcp/tft-task10-readonly-dark.png), [Chỉ đọc Light](/Users/quanhoang/Documents/GitHub/TFT-TOOL/.playwright-mcp/tft-task10-readonly-light.png).

## Bước tiếp theo

Khi CDragon PBE truy cập được, xác minh giá/ID/icon nhạc cụ và vật phẩm đặc biệt theo ghi chú Task 9, rồi kiểm lại ảnh hưởng trên Builder. Chưa đồng bộ live hay triển khai production.

---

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

## Bổ sung 23/11/2026 — sửa bàn cờ và đơn vị triệu hồi

- “Là Ta Đây” chỉ tô vàng ô (4,7) sẵn có trong lưới 28 ô; sức chứa đội hình không đổi. URL cũ có tướng ở ô thứ 29 được chuyển vào ô hợp lệ còn trống.
- Nhạc Cụ/Hình Nhân/The Tower chiếm cả ô lục giác, chặn tướng và kéo thả được. Beach Pop mốc 3/5 tự thêm một/hai Nhạc Cụ; vùng vàng chỉ bao gồm các ô liền kề trong sân. Rakan có hai bản sao mờ mang biểu tượng trang bị giống bản gốc; bản sao không nhận trang bị trực tiếp và không nhân số ấn. Rock từ mốc 3 tạo Tượng Thần Hỏa Ngục; mỗi Zz’Rot tạo một Bọ Hư Không có thể đổi vị trí. Bản sao, tượng và bọ không tính vào sức chứa đội hình.
- Ba ảnh người dùng cung cấp nằm trong `public/builder/`. `hinh-nhan.png` đang dùng theo đúng tên file; người dùng đã chấp nhận giao diện hiện tại.
- Vương Miện Hoàng Gia Lăng Kính đã chuyển khỏi catalog đặc biệt (hiện 49 mục) sang nhóm Ánh Sáng. Kèn Của Lữ Khách chỉ Bard dùng được; hai cuộn chỉ tướng Cổ Phong dùng được. Cập nhật bộ phân loại sync để giữ nhóm Ánh Sáng sau đợt dữ liệu Riot/CDragon chính thức. Không cần đổi schema Supabase.
- Đọc đúng 40 đội hình TFT19 trên Supabase; chín đội cần sửa gồm năm đội có Bard và năm đội có Cổ Phong (một đội trùng hai nhóm). Đã cập nhật `core_units` và `board_positioning` bằng server-only service role, đọc lại 40/40 và không còn sai lệch. Client anon bị RLS chặn ghi, không thay đổi dữ liệu.
- Đã qua `npm run typecheck`, script assert `node --import tsx scripts/test-builder-board-objects.ts`, `npm run build` (13/13), `git diff --check`. Chrome DevTools kiểm tra URL cũ chuyển Rakan từ ô thứ 29 sang ô (4,7), sức chứa 0/10 với Là Ta Đây, kéo Hình Nhân, Rakan tự có 2 bản sao với trang bị phản chiếu, hai Zz’Rot Hỗ Trợ sinh hai bọ, Rock sinh tượng với ảnh Aatrox tải được, Nhạc Cụ ở góc chỉ tạo 2 ô vàng, catalog 49 mục và Crownguard ở nhóm Ánh Sáng. Build sandbox vẫn ghi `ENOTFOUND` Supabase trong prerender nhưng hoàn tất; truy vấn/ghi DB bằng server-only script đã thành công. Chưa deploy.

## Bổ sung 23/11/2026 — thao tác và bố cục Team Builder

- Hover tướng trên sân không mở thẻ thông tin lớn hoặc tooltip tiêu đề; vẫn kéo tướng đổi vị trí được. Nhấp liên tiếp các tướng trong danh sách hoặc kéo thả vào ô đã có tướng sẽ thêm vào ô trống kế tiếp và giữ tướng cũ.
- Trên desktop, sân và danh sách tướng/kho trang bị chia đôi bề ngang; thống kê tộc hệ, bộ chọn cơ chế và phần chia sẻ nằm bên dưới. Trên điện thoại các phần xếp dọc, sân cuộn ngang bên trong khung.
- Mỗi tướng Cổ Phong chỉ có một trong hai cuộn. Đã sửa năm đội hình mẫu live còn gắn cả hai, đọc lại 40 đội hình không còn trường hợp trùng; runtime và link bàn cờ cũ cũng giữ tối đa một cuộn.
- Đã qua typecheck, test logic, build 13/13 trang, Impeccable detector, `git diff --check`. Chrome DevTools kiểm tra click hai tướng, kéo tướng đã đặt, kéo tướng từ danh sách lên ô đã có người, hover trên sân, bố cục 1454px/390px, kho đồ Cổ Phong và console. Build sandbox ghi DNS `ENOTFOUND` Supabase trong prerender nhưng hoàn tất bằng fallback. Chưa deploy.
