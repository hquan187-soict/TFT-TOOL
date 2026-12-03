# Kế hoạch nâng cấp toàn diện giao diện TFT Tool

Ngày khảo sát: 03/12/2026 · Bản production: `tft-tool-henna.vercel.app` · Đối chiếu: MetaTFT, tactics.tools, TFT Academy.

Nguyên tắc bất di bất dịch: **chỉ đổi lớp trình bày**. Mọi tính năng, route, URL chia sẻ, mã Team Planner, dữ liệu, icon tướng / tộc hệ / trang bị / lõi, viền màu theo giá tướng, cửa sổ tra cứu nổi + chế độ chia đôi màn hình, đổi ngôn ngữ VI/EN, đổi theme sáng/tối, tùy chỉnh font đều giữ nguyên hành vi.

---

## 0. Tóm tắt

Giao diện hiện tại không hỏng ở một chỗ nào cụ thể (bộ quét tự động chỉ ra **1 lỗi** trên toàn bộ `src/`). Vấn đề nằm ở **hệ thống**: nhiều đợt AI phối màu chồng lên nhau, không có thang chữ, font mono và chữ 10–11px tràn lan, màu đỏ được dùng cho mọi thứ, cùng một số liệu giả lặp lại trên mọi đội hình. Đó chính là cảm giác "khó nhìn, do AI làm, đơn điệu".

Hướng đề xuất: **làm đúng chuẩn ngành ở mức chất lượng của MetaTFT / TFT Academy**, cộng 3 điểm nhận diện riêng mà đối thủ không có:

1. Ảnh nền tướng chủ lực (đã có sẵn 94 ảnh trong `public/units/background`) mờ dần sau tên đội hình, nên đội hình nào cũng có "mặt" riêng.
2. Màu nhấn theo mùa, khai báo một biến duy nhất cho mỗi set. Mùa nào thay biến đó, giữ đúng tinh thần set-agnostic.
3. Giọng tiếng Việt chuẩn cộng đồng (giáo án, xoay bài, lên 9 nhanh) thay cho thuật ngữ kỹ thuật.

Các chỉ số mục tiêu (đo lại được sau khi làm):

| Chỉ số | Hiện tại | Mục tiêu |
|---|---|---|
| Tỉ lệ chữ dùng font mono (trang chủ) | 40% (145/363 đoạn chữ) | < 2% (chỉ mã Team Planner) |
| Số cỡ chữ khác nhau trên trang chủ | 9 | ≤ 6 vai trò cố định |
| Chỗ dùng chữ < 11px trong code | 467 (7 / 8 / 9 / 9.5 / 10 / 10.5px) | 0, trừ số đè lên icon (có ghi chú) |
| Số họ font tải qua mạng | 5 (Google Sans Flex + 4 họ từ Google Fonts) | 1 (font tùy chọn chỉ tải khi người dùng chọn) |
| Mã màu hex viết cứng trong TSX | 392 | < 20 (bảng màu dữ liệu) |
| Chiều cao một hàng đội hình (desktop) | ~103px | 80–88px |
| Số tướng hiển thị trên một hàng đội hình | 5 + nút ">" | Toàn bộ 8–10 tướng |
| Mục điều hướng cấp 1 | 9 link + menu "Công cụ" + rail trái 184px | 5 nhóm + thanh phụ |
| Nút đỏ đặc trên trang chủ | 40 nút "Copy Mã" | 0 (đổi thành nút icon) |

---

## 1. Đã khảo sát những gì

- **Duyệt trực tiếp trên production** ở desktop 1440px và mobile 390px: Đội hình (`/`, kể cả phần mở rộng và dải biến động patch), Xếp hạng (`/tier-list`, tab Đội hình và Tướng), Xếp cờ (`/builder`), Mùa 19 (`/database`), AI Meta (`/ai-meta`), Flex (`/flex-toc-he`), Collab (`/collab`), Xoay bài theo mảnh đồ (`/items`), Hồ sơ (`/player`).
- **Đo bằng script trong trình duyệt**: font thực sự được render, phân bố cỡ chữ và độ đậm, tình trạng tải ảnh, khả năng của font (Google Sans Flex **có** `tabular-nums`; file tự host **không có** trục `wdth`).
- **Quét mã nguồn**: `globals.css`, `tailwind.config.ts`, `layout.tsx`, đếm lớp tiện ích Tailwind, mã hex, thư viện icon, bán kính bo góc. Chạy thêm `impeccable detect` trên `src/components` và `src/app`.
- **Đối thủ**: trang comps của MetaTFT, team-compositions của tactics.tools, tierlist comps của TFT Academy.

---

## 2. Chẩn đoán

### 2.1 Điểm theo 10 nguyên tắc Nielsen

| # | Nguyên tắc | Điểm | Vấn đề chính |
|---|---|---|---|
| 1 | Hiển thị trạng thái hệ thống | 2 | Có dòng "Cập nhật 18 giờ trước" và skeleton ở trang Hồ sơ. Nhưng ảnh hiện ra muộn trong ô trống, "Chờ dữ liệu khu vực" mơ hồ, và không phân biệt rõ số liệu thật với số ước tính |
| 2 | Khớp ngôn ngữ người dùng | 2 | Lộ thuật ngữ kỹ thuật cho người chơi: "Supabase Live · tft_meta #1", "LightGBM v2 (Fine-Grained Set-Agnostic)", "AUC 0.9303 MAE 0.95", ID thô "DA_BirthdayPresent". Lẫn Anh–Việt: "Copy Mã" |
| 3 | Quyền kiểm soát | 3 | Có Thu gọn, Đặt lại, Ghim, bộ lọc |
| 4 | Nhất quán | **1** | 3 tài liệu thiết kế mâu thuẫn nhau. 2 kiểu hàng đội hình khác nhau (trang chủ và AI Meta). Bộ lọc giá có 3 cách viết: "1g" / "1V" / "1 Vàng". 2 thư viện icon. Cỡ H1 mỗi trang một kiểu |
| 5 | Phòng lỗi | 3 | Nút Xuất / Xóa bị khóa khi bàn trống; có cảnh báo khóa Akali |
| 6 | Nhận ra thay vì nhớ | 2 | Hàng đội hình chỉ hiện 5 tướng, phải bấm ">" mới thấy đủ. Nhãn điều hướng khó đoán: "Mùa 19" thực ra là cơ sở dữ liệu, "Xếp Cờ" thực ra là Team Builder |
| 7 | Linh hoạt, hiệu quả | 3 | Có ⌘K, link chia sẻ builder, nhập/xuất mã, cửa sổ tra cứu nổi + chia đôi màn hình. Đây là điểm mạnh |
| 8 | Thẩm mỹ, tối giản | **1** | Mọi thứ đều đậm, đều là "viên thuốc" (pill), đỏ ở khắp nơi, cùng một bộ số liệu lặp lại 40 lần, nhiều chi tiết trang trí kiểu HUD |
| 9 | Giúp sửa lỗi | 2 | Trạng thái rỗng chỉ có một câu, không có nút đặt lại bộ lọc |
| 10 | Trợ giúp | 2 | Có tooltip (rê chuột xem trang bị). Trang Flex không hướng dẫn gì |
| | **Tổng** | **21/40** | **Tạm được: cần cải thiện đáng kể** |

**Tải nhận thức: cao** (trượt 5/8 tiêu chí). Không có điểm nhấn thị giác chính. 40 nút CTA đỏ tranh nhau sự chú ý. Thanh lọc có 7 điều khiển, menu cấp 1 có hơn 9 mục. Phần mở rộng có 10 viên tộc/hệ. Người dùng phải nhớ các tướng bị ẩn sau nút ">".

### 2.2 Vấn đề ưu tiên

**[P0] Số liệu giả làm mất lòng tin ngay ở trang chủ.** Ở `/` và `/tier-list`, mọi đội hình đều hiện Hạng TB **4.50**, Top 4 **50.0%**, Thắng **12.5%**, kèm chữ "Ước tính*". Cột quan trọng nhất của trang không phân biệt được đội hình nào với đội hình nào, và 4.50 còn tô đỏ như thể là chỉ số xấu. Trong khi đó `/ai-meta` có dữ liệu thật (3.07 / 77.3% / 88 trận) nhưng lại nằm ở tab phụ. Việc này vi phạm nguyên tắc "Telemetry Honesty Over Filler" trong PRODUCT.md.
→ Sửa ở lớp hiển thị: khi đội hình không có dữ liệu thật, hiện "—" kèm một nhãn nguồn "Giáo án", không hiện số giả. Khi đã có snapshot AI cho mùa hiện tại, hàng đội hình dùng số thật.

**[P1] Hệ thống chữ đổ vỡ. Đây là lý do "font Google Sans mà không thấy đâu".** Trang chủ chỉ render 2 họ font, nhưng 40% đoạn chữ là **Source Code Pro (mono)**: nhãn "Chờ dữ liệu khu vực", "Hiển thị 40 / 40 đội hình", chip tộc/hệ "2 EDM", "Fast 9", dòng patch... Font mono cộng dấu tiếng Việt trông máy móc, chữ bị giãn, và đây là dấu hiệu "HUD do AI làm" số một. Phần chữ còn lại là Google Sans Flex nhưng chủ yếu ở 11px với độ đậm 600, cỡ đó không đủ để font thể hiện cá tính. Trong code: 385 chỗ 11px, 320 chỗ 10px, 84 chỗ 9px, 23 chỗ 8px, 11 chỗ **7px**. Hơn 1.000 khai báo `font-bold`/`font-semibold`/`font-black`: chữ nào cũng đậm, nên không còn chữ nào nổi bật. `layout.tsx` còn tải thêm 4 họ font qua Google Fonts (Be Vietnam Pro, Plus Jakarta Sans, JetBrains Mono, Source Code Pro) dù mặc định chỉ dùng 2.

**[P1] Đỏ mang mọi ý nghĩa, nên không còn ý nghĩa gì.** Đỏ son `#C93224` cùng lúc là màu thương hiệu, nút chính (40 nút "Copy Mã"), tier S, bộ lọc đang bật, nút "Mở Smeech", hộp cảnh báo, và chỉ số Hạng TB. Chip tộc/hệ thì là khối vàng/đồng đặc, chữ mono, xuống 2–3 dòng. Đối thủ làm khác: MetaTFT hiện tộc/hệ thành icon nhỏ kèm số đếm trên một dòng; các hành động là icon nhỏ ở góc; màu của con số thể hiện tốt/xấu.

**[P1] Ba hệ thiết kế chồng lên nhau.** `AGENTS.md` ghi nền obsidian `#090B10`. `docs/DESIGN.md` ghi "Smoked Basalt" `#13161E` + vàng `#F5C518`. `_stitch_templates/DESIGN_TOKENS.md` ghi "Sumi-Ink" `#161310` + đỏ son, và code đang chạy theo bộ này. Ngay cả màu viền theo giá tướng cũng lệch: AGENTS.md quy định `1g=#64748b…` nhưng `tailwind.config.ts` lại dùng `cost-1 #7B7672…`. Ngoài ra có 392 mã hex viết cứng trong TSX. Thư viện icon: lucide (81 file) và phosphor (3 file). Bo góc: `rounded-sm` 567 chỗ, `rounded` 270, `rounded-md` 152, `rounded-lg` 75, `rounded-xl` 11.

**[P2] Mật độ và cấu trúc thông tin.** Header + dải patch + thanh lọc chiếm khoảng 324px trước đội hình đầu tiên. Thanh lọc bị gãy dòng, "Đã Ghim" rơi xuống một mình ở dòng 2. Hàng đội hình cao ~103px (AGENTS.md đặt mục tiêu 72–84px) nhưng chỉ hiện 5 tướng. Cột "Tra cứu nhanh" bên trái chiếm 184px trên **mọi** trang, trùng chức năng với nút "Tiện Ích" trên header. Trang Xếp hạng dùng thẻ to cho cả 40 đội hình, trong khi TFT Academy cho thấy cả tier list trong một màn hình bằng chân dung tướng chủ lực.

**[P2] Trang trí "HUD" và lộ phần kỹ thuật.** Góc ngắm đỏ quanh bàn cờ (`.reticle-frame`), nhãn "HEX // Cuối trận", nền sọc chéo `.tactical-hatch`, nhãn in hoa giãn chữ (163 `uppercase`, 122 `tracking-*`), con dấu "SET.19 / PATCH 19.1 / XẾP HẠNG THAM KHẢO", tiền tố "#4.50". Đây đều là trang phục, không truyền tải thông tin.

**[P2] Trạng thái tải và trạng thái rỗng.** Trang `/items` hiện 8/10 ô mảnh đồ trống trước khi ảnh tải xong (ảnh không có placeholder hay kích thước cố định). Lee Sin ở tab Tướng của trang Xếp hạng là ô đen. Trang Flex khi mới vào chỉ có các accordion đóng và một checkbox mặc định của trình duyệt. Nút chính "Tra Cứu" ở trang Hồ sơ trông như đang bị khóa.

**[P3] Thương hiệu và câu chữ.** PRODUCT.md đã chốt tên **TFT Tool**, nhưng navbar ghi "TFT.VN" và tiêu đề trang dùng lẫn cả hai. Có các chuỗi lai như "Copy Mã", "Tiện Ích (0)".

### 2.3 Điểm tốt cần giữ

- **Nội dung chuyên môn vượt đối thủ**: phần mở rộng đội hình có bàn cờ theo giai đoạn (đầu / giữa / cuối trận), thời điểm roll, ưu tiên vòng đi chợ, mẹo leo rank bằng tiếng Việt. MetaTFT không có lớp giáo án tiếng Việt này.
- **Tính năng cho người chơi lâu năm**: ⌘K, cửa sổ tra cứu nổi + chia đôi màn hình, mã Team Planner, link chia sẻ builder, ghim đội hình, tooltip trang bị theo từng đội hình.
- **Tài sản hình ảnh tốt**: chân dung 94 tướng có viền màu theo giá, 94 ảnh nền tướng chưa dùng hết, bộ huy hiệu tier S–D riêng (`public/brand/tier-*.png`).
- **Nền tảng truy cập**: có `focus-visible`, `prefers-reduced-motion`, skeleton ở trang Hồ sơ, vùng `aria-live` cho bộ đếm.

### 2.4 Thử qua góc nhìn người dùng

- **Người chơi Kim Cương VN2 alt-tab lúc vòng 3-2 (người dùng chính).** Có khoảng 10 giây để chọn bài. Thấy 4 đội hình đầu đều 4.50 / 50% nên không có cơ sở chọn. Muốn xem đủ 9 tướng phải bấm ">", muốn xem lõi nâng cấp phải mở rộng ra, và ở đó lại gặp "DA_LateGameSpecialist".
- **Người chơi mobile giữa hai trận.** Mỗi màn hình chỉ thấy khoảng 1,5 đội hình (một hàng cao ~290px). Menu ngang bị cắt mất "AI Meta". Có 4 nút hành động 32px nằm sát nhau.
- **Người dùng cần hỗ trợ truy cập.** Có chữ 7–9px. Tộc/hệ đang kích hoạt hay chưa chỉ phân biệt bằng màu. Nhãn in hoa mono khó đọc với trình đọc màn hình và người mắt kém.

---

## 3. Học gì từ đối thủ

| Mẫu thiết kế | MetaTFT | tactics.tools | TFT Academy | Áp dụng cho TFT Tool |
|---|---|---|---|---|
| Font | 1 họ sans, không mono | 1 họ sans | Chữ hẹp đậm cho tiêu đề, sans cho UI | **Google Sans Flex là font duy nhất**, số dùng `tabular-nums` |
| Hàng đội hình | Tier vuông nhỏ + thanh màu bên trái, đủ 8–9 tướng (sao phía trên, đồ phía dưới), tộc/hệ = icon + số ở dòng trên | Tách nhóm tướng **Core / Flex** | n/a | Lấy thanh màu tier, đủ tướng, tộc/hệ dạng icon. Thêm nhãn Core/Flex nếu dữ liệu có |
| Số liệu | Số to, tô màu theo chất lượng, nhãn nhỏ bên dưới | Play rate / Place / Top4 / Win | n/a | 4 cột số, màu chỉ biểu thị tốt/xấu, luôn đi kèm con số |
| Hành động trên hàng | Icon nhỏ ở góc (link, chép, builder, ẩn, ghim) | Icon chép + nút Details | n/a | Nút icon có tooltip, **không** dùng nút đặc màu |
| Nhãn lối chơi | Viên viền "lvl 7", "Medium / Hard" | "Level 6 Reroll", "Consistent" | Bộ lọc "Comp Style" | Một dòng meta: "Lên 9 nhanh · Khó vừa · Giáo án" |
| Độ tươi dữ liệu | "Last updated 2 minutes ago · 16,576 comps" | "50k comps · Updated…" | "Patch · Updated 35 minutes ago" | Một dòng: thời gian cập nhật · số trận · server · bậc rank |
| Tier list | Danh sách | Danh sách | **Lưới chân dung carry theo hàng tier, cả meta gói trong 1 màn hình** | Thêm chế độ "Lưới gọn" cho `/tier-list` |
| Nhận diện | Vàng + ảnh quảng cáo | **Màu và hình nền theo set** | Màu tier rực + chữ hẹp | **Biến `--season-accent` + dải ảnh theo set**, có thể thay mỗi mùa |
| Điều hướng | 2 tầng (mục chính + thanh phụ) | 2 tầng | Rail icon bên trái | 2 tầng, tối đa 5 mục chính |

Không lấy: banner quảng cáo hay tải app, nền ảnh toàn trang làm chìm dữ liệu (tactics.tools), popup video (TFT Academy), các khối tier màu bão hòa quá lớn.

---

## 4. Hệ thiết kế mới

> Đây là bản đề xuất. Trước khi viết code, Phase 0 sẽ chốt hướng bằng vòng chọn của impeccable, rồi ghi `DESIGN.md` làm nguồn duy nhất.

### 4.1 Luận điểm

**"Bảng tỉ số sân đấu"**: con số và chân dung tướng là nhân vật chính, màu chỉ dùng để chở ý nghĩa (giá tướng, tier, chất lượng chỉ số), sức sống đến từ chính ảnh trong game chứ không phải từ đồ trang trí. Mọi thứ được thiết kế để alt-tab vào là đọc được trong 3 giây.

Bối cảnh vật lý quyết định theme mặc định: phòng tối hoặc quán net ban đêm, vừa rời màn hình game tối. Vì vậy **mặc định tối**, nền lạnh hơi xanh để màu viền tướng nổi lên. Nền nâu ấm hiện tại làm ảnh tướng (vốn nhiều xanh tím hồng) trông đục. Theme sáng vẫn giữ.

### 4.2 Màu (token)

Chiến lược: **Restrained + bảng màu dữ liệu**. Nền trung tính, màu sắc chỉ xuất hiện khi mang thông tin.

| Vai trò | Token | Tối | Ghi chú |
|---|---|---|---|
| Nền trang | `--bg-0` | `#0E1015` | Gần đen, hơi lạnh |
| Hàng / thẻ | `--bg-1` | `#151821` | |
| Hover / nổi | `--bg-2` | `#1C202B` | |
| Popover / menu | `--bg-3` | `#232836` | Đổ bóng duy nhất `0 8px 24px rgb(0 0 0 / .4)` |
| Viền | `--line-1` / `--line-2` | `rgb(255 255 255 / .07)` / `.12` | |
| Chữ | `--text-1/2/3` | `#E8EAF0` / `#A3A9B8` / `#7D8495` | `text-3` trên `bg-1` ≈ 4.7:1, đạt AA |
| Nút chính | `--btn-primary` | nền `#E8EAF0`, chữ `#0E1015` | Nút sáng trung tính, không dùng hue |
| Màu nhấn mùa | `--season-accent` | Đặt theo set trong config | Chỉ dùng cho gạch chân nav đang chọn, dải header, focus ring |
| Giá tướng | `--cost-1..5, 7` | `#64748b #22c55e #3b82f6 #a855f7 #eab308` + 7g `#2dd4bf` | **Đúng quy định trong AGENTS.md**, bỏ bộ `tft.cost` đang lệch |
| Tier | `--tier-s/a/b/c/d/x` | đỏ san hô / cam / vàng / xanh chanh / xám / cyan (bài dị) | Theo quy ước chung của ngành. Chỉnh cho khớp màu huy hiệu PNG |
| Tộc/hệ | `--trait-bronze/silver/gold/prism/inactive` | `#A0714F #A7B1BC #E2B23C #6FE3D6 #3A3F4C` | Icon lục giác. Trạng thái chưa kích hoạt dùng viền rỗng, không chỉ đổi màu |
| Chỉ số | `--stat-good/bad` | `#3FC98A` / `#F0616B` | Hạng TB ≤ 4.10 tốt, ≥ 4.50 kém, ở giữa để màu chữ thường |

Đỏ **không còn là màu thương hiệu**. Nó nhường cho tier S và chỉ số xấu. Logo giữ nguyên.

### 4.3 Chữ

- **Một họ font: Google Sans Flex.** Đã tự host, có tiếng Việt, đã kiểm chứng `tabular-nums` chạy đúng (chuỗi "1111" và "0000" rộng bằng nhau). Bỏ font mono khỏi UI. Riêng chuỗi mã Team Planner dùng `ui-monospace` của hệ điều hành, không tải web font.
- Xóa thẻ `<link>` Google Fonts trong `layout.tsx`. Ba font tùy chọn trong phần Cài đặt (Be Vietnam Pro, Plus Jakarta, JetBrains Mono) **chỉ tải khi người dùng chọn**, nên tính năng giữ nguyên.
- Nếu muốn tiêu đề chữ hẹp kiểu TFT Academy: file hiện tại **không có trục `wdth`**. Cần tải lại bản Google Sans Flex có trục `wdth,opsz` và kiểm chứng lại. Việc này không bắt buộc.

Thang cỡ chữ cố định theo rem, tỉ lệ khoảng 1.15:

| Vai trò | Lớp Tailwind | Cỡ / dòng | Độ đậm | Dùng cho |
|---|---|---|---|---|
| caption | `text-caption` | 11 / 14 | 500 | Tên dưới chân dung, nhãn dưới số (cỡ **nhỏ nhất**) |
| label | `text-label` | 12 / 16 | 500 | Chip, nhãn bộ lọc, meta |
| body-sm | `text-body-sm` | 13 / 18 | 400 | Mô tả trong hàng |
| body | `text-body` | 14 / 20 | 400 | Đoạn văn, giáo án |
| title | `text-title` | 16 / 22 | 600 | Tên đội hình, tiêu đề thẻ |
| h2 | `text-h2` | 20 / 26 | 600 | Tiêu đề khối |
| h1 | `text-h1` | 28 / 34 | 700 | Tiêu đề trang (đồng nhất mọi trang) |
| stat | `text-stat` | 16 / 20 | 650, tabular | Số liệu trên hàng |

Quy tắc: không giãn chữ (`tracking`) với chữ tiếng Việt vì dấu sẽ dính nhau. Chỉ in hoa với ký hiệu tier và mã ≤ 3 ký tự. Không dùng 800/900. Mỗi vai trò chỉ có một độ đậm.

### 4.4 Hình khối, khoảng cách, chuyển động

- Lưới 4px. Hàng đội hình padding 12/16. Khoảng cách chuẩn 8 / 12 / 16 / 24. Nội dung rộng tối đa 1360px. Lề 24px trên desktop, 12px trên mobile.
- Bo góc: 4px (chip), 6px (điều khiển, chân dung), 8px (thẻ, khối). Thêm `full` cho avatar người chơi. Bỏ `rounded-xl` và các giá trị lẻ.
- Không gradient, không phát sáng, không viền góc ngắm, không nền sọc. Popover là thứ duy nhất có đổ bóng.
- Chuyển động: đổi màu khi hover 120ms, mở/đóng hàng 180ms, toast 200ms. Tôn trọng `prefers-reduced-motion`.
- Icon: **chỉ dùng lucide**, nét 1.75. Chuyển 3 file đang dùng phosphor (có `CompCard.tsx`) rồi gỡ gói `@phosphor-icons/react`.

### 4.5 Bộ thành phần dùng chung (`src/components/ui/`)

| Thành phần | Quy cách |
|---|---|
| `Button` | `primary` (nút sáng), `secondary` (viền), `ghost`, `danger`. Cỡ 28 / 32 / 40. Có trạng thái loading và disabled |
| `IconButton` | 32px (40px trên mobile), luôn có `aria-label` + tooltip |
| `Chip` / `FilterChip` | 24px, bo 4px, có trạng thái bật/tắt rõ ràng (không chỉ dựa vào màu) |
| `Segmented` / `Tabs` | Một kiểu duy nhất, gạch chân 2px màu `--season-accent` |
| `Select` | Viết lại giao diện `CustomSelect`, giữ nguyên logic |
| `Tooltip` / `Popover` / `Toast` | Dùng lại portal sẵn có. Toast "Đã chép mã" khi bấm chép |
| `Skeleton` / `EmptyState` | Trạng thái rỗng luôn có câu giải thích và một hành động (Đặt lại bộ lọc, Thử ví dụ) |
| `ChampionIcon` | Cỡ 24 / 32 / 40 / 48 / 56. **Luôn có viền màu theo giá**. Hàng sao phía trên, tối đa 3 đồ 16px phía dưới, khóa ở góc. Đặt width/height cố định và ô nền giữ chỗ để không còn ô trống |
| `TraitChip` | Lục giác 20px + số. Tên hiện trong tooltip. Màu đồng/bạc/vàng/lăng kính theo mốc thật. Luôn nằm trên 1 dòng |
| `ItemIcon` / `AugmentIcon` | Có placeholder. **Không bao giờ in ID thô** |
| `TierBadge` | Hai dạng: ô chữ 28px (trong hàng) và huy hiệu PNG (đầu nhóm tier) |
| `CostFilter` | Một cách viết thống nhất cho mọi trang: chấm màu + số, tooltip "1 vàng" |
| `StatCell` | Số (`text-stat`) + nhãn (`text-caption`). Màu theo ngưỡng. Hiện "—" khi không có dữ liệu thật |
| `PageHeader` | H1 + một dòng meta (patch · cập nhật · nguồn) + vùng hành động, nằm trên 1 hàng |

---

## 5. Thiết kế lại từng màn hình

### 5.1 Khung ứng dụng (mọi trang)

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ [logo] TFT Tool   Đội hình  Tier list  Công cụ▾  Dữ liệu▾  Người chơi   [⌘K Tìm…] [19.1▾] [⚙] │ 56px
├──────────────────────────────────────────────────────────────────────────────────┤
│ Giáo án · AI Rank · Đã ghim (3)                   Cập nhật 18 giờ · 250 trận VN2 Vàng+ │ 40px (thanh phụ theo nhóm)
└──────────────────────────────────────────────────────────────────────────────────┘
[dock 44px bên trái: icon Collab · Thưởng tộc/hệ · Lõi · Đồ theo tướng → mở FloatingTools như cũ]
```

- **Gom nhóm điều hướng, không đổi route**: Đội hình (`/`, `/ai-meta`) · Tier list (`/tier-list`) · Công cụ (Xếp đội `/builder`, Flex 8–10 `/flex-toc-he`, Xoay bài Collab `/collab`, Xoay theo mảnh đồ `/items`) · Dữ liệu (`/database`, `/units/[slug]`) · Người chơi (`/player`). Đổi tên "Xếp Cờ" thành "Xếp đội", "Mùa 19" thành "Dữ liệu".
- **Rail "Tra cứu nhanh" 184px thành dock icon 44px** (tooltip + phím tắt), gộp luôn nút "Tiện Ích" trên header. `FloatingTools` và logic dock trái/phải giữ nguyên. Nếu chiều cao header đổi, phải sửa phép tính `calc(3.5rem + 1px …)` trong `globals.css`.
- Thống nhất tên **TFT Tool** ở navbar, footer và `metadata.title`.
- Mobile: thanh trên 48px (logo, tìm, cài đặt) + **thanh tab dưới đáy** 56px (Đội hình · Tier · Công cụ · Dữ liệu · Thêm), có safe-area.

### 5.2 Đội hình (`/`) và AI Meta (`/ai-meta`): dùng chung một `CompRow`

```
▌ S  Goth Baddie                 ⬢2 ⬢1 ⬢1 ⬢3                                     3.07   77.3%  20.5%    88   [⧉][ghim][↗][⌄]
▌    Lên 9 nhanh · Khó vừa · AI  ★★  ★★  ★★  ★★  ★★  ★★  ★★  ★★  ★★                Hạng TB  Top 4  Thắng  Trận
▌  (ảnh nền carry mờ dần)        [Jx][Bd][Gl][Le][Vi][Nu][Ze][Mu][Sm]
                                  ▪▪   ▪▪▪                                                          ~84px
```

- Thanh màu tier 3px chạy hết chiều cao hàng. Ô chữ tier 28px. Tên đội hình `text-title`. Dòng meta gồm lối chơi, độ khó và **nguồn dữ liệu** (Giáo án / AI).
- **Hiện đủ 8–10 tướng** ở cỡ 44px. Bỏ nút ">". Carry có viền dày hơn, không gạch chân vàng.
- Tộc/hệ thành icon + số trên 1 dòng, đặt phía trên hàng tướng (cách MetaTFT làm).
- Số liệu theo quy tắc trung thực ở mục 2.2 P0. Không còn tiền tố "#".
- Hành động là 4 nút icon ghost: chép mã (kèm toast), ghim, mở trong Xếp đội, mở rộng.
- Thanh lọc gói trên **1 dòng**, dính khi cuộn: Tìm · Hạng ▾ · Lối chơi ▾ · Khu vực ▾ · Bài dị · Đã ghim … Sắp xếp ▾ · "40 đội hình".
- Dải "Biến động patch" mặc định thu thành 1 dòng chip nhỏ, bấm mới mở bảng chi tiết như hiện tại.
- Nhóm theo tier: đầu nhóm có huy hiệu PNG 24px + "Top meta" + số lượng.
- **Phần mở rộng**: giữ bố cục 2 cột hiện có. Bỏ góc ngắm, bỏ "HEX //". Lõi nâng cấp hiện bằng icon + tên đã dịch, **ẩn mục không phân giải được ID** (thay vì in `DA_…`). 10 chip tộc/hệ đổi thành lưới `TraitChip`.
- AI Meta: chuyển các chỉ số mô hình (LightGBM, AUC, MAE, Supabase) vào popover "ⓘ Về mô hình". Người chơi chỉ thấy: cập nhật lúc · số trận · server · bậc rank.
- Mobile: dòng 1 gồm tier + tên + Hạng TB + Top 4; dòng 2 gồm 9 chân dung 34px (9 × 38px = 342px, vừa màn 390px); chạm vào hàng để mở rộng, các hành động nằm trong phần mở rộng.

### 5.3 Tier list (`/tier-list`)

- Thêm chế độ **"Lưới gọn"** làm mặc định: mỗi hàng tier là một khối màu chứa huy hiệu, mỗi đội hình là chân dung carry 56px có icon tộc/hệ chính ở góc và tên `text-caption` bên dưới. Rê chuột hiện popover xem trước (đủ tướng + số liệu). Bấm vào vẫn đi tới `/?search=…` như hiện tại.
- Giữ "Bảng số liệu" làm chế độ thứ hai (dạng bảng thật, có sắp xếp theo cột). Bỏ "Lưới S–D" thẻ to.
- Các tab Tướng / Trang bị & Ấn / Tộc hệ / Lõi: lưới icon 48px theo hàng tier, số liệu nằm trong tooltip. Bộ lọc giá dùng `CostFilter`.
- Sửa chân dung Lee Sin bị đen (thiếu asset hoặc sai ánh xạ).
- Chế độ "Sửa Tier Nhanh" của admin giữ nguyên.

### 5.4 Xếp đội (`/builder`): bố cục quen tay như trong game

```
┌ Tộc/hệ kích hoạt ┬──────── Bàn cờ 4×7 (hex 64px) ─────────┬ Vật thể / Ô đặc biệt ┐
│ ⬢ EDM 2/4        │                                         │ Nhạc cụ 0/2, …       │
│ ⬢ Disco 1/2 …    │                                         │                      │
├──────────────────┴─────────────────────────────────────────┴──────────────────────┤
│ Kho tướng kiểu cửa hàng: nhóm theo giá 1·2·3·4·5·7 (tiêu đề màu theo giá) │ Tab Trang bị & Ấn │
└────────────────────────────────────────────────────────────────────────────────────┘
```

- Cột tộc/hệ đưa sang trái, ngang tầm mắt (hiện đang nằm dưới đáy trang). Ô hex trống sáng hơn nền một bậc để nhìn rõ.
- Kho tướng sắp theo giá giống cửa hàng trong game. Tìm kiếm và lọc tộc/hệ đặt phía trên.
- Hành động: chỉ "Xuất mã" là nút chính. Nhập mã, Chép link, Xóa là nút phụ. Mã hóa URL, nhập/xuất mã Team Planner, chuột phải để gỡ, nhấp sao để đổi số sao: **giữ nguyên**.

### 5.5 Công cụ khác

- **Flex (`/flex-toc-he`)**: hiện sẵn khay chọn Ấn (lưới icon) và bộ chọn tướng, không giấu trong accordion. Checkbox mặc định đổi thành công tắc. Nút chính "Tìm đội hình" dùng `Button primary`. Kết quả hiện bằng `CompRow`. Lần đầu vào có trạng thái rỗng kèm nút "Thử ví dụ".
- **Collab (`/collab`)**: giữ cấu trúc 2 cột. Panel phải khi chưa đủ tướng hiện một ví dụ mẫu đã làm mờ để người dùng hiểu kết quả trông thế nào. Bộ lọc giá dùng `CostFilter`.
- **Xoay theo mảnh đồ (`/items`)**: 10 mảnh có placeholder và kích thước cố định nên không còn ô trống. Băng ghế 8 ô. Kết quả hai cột như cũ.

### 5.6 Dữ liệu, tướng, người chơi, admin

- **Dữ liệu (`/database`)**: H1 cùng chuẩn với các trang khác. Bỏ con dấu đỏ. Cảnh báo khóa Akali đổi thành ghi chú nhỏ có thể đóng, chỉ hiện trong ngữ cảnh Akali. Danh sách tướng dạng lưới dày hoặc bảng, giá hiện bằng viền và chấm màu thay vì số "1" trơ trọi ở góc.
- **Chi tiết tướng (`/units/[slug]`)**: dùng ảnh nền tướng làm dải header, bên dưới là bộ đồ khuyên dùng (3 lõi + 2 thay thế), kỹ năng, tộc/hệ.
- **Người chơi (`/player`)**: ô tìm lớn kèm bộ chọn server dạng segmented, nút "Tra cứu" là nút chính rõ ràng. Bảng xếp hạng dạng bảng thật (hạng, tên, LP, trận, Top 4).
- **Admin**: chỉ áp token và thành phần chung, làm sau cùng.

### 5.7 Câu chữ

Chép mã (thay "Copy Mã") · Lên 9 nhanh / Lên 8 nhanh / Reroll (giữ thuật ngữ cộng đồng quen dùng) · Giáo án · Bài dị · "Chưa có dữ liệu rank" (thay "Ước tính*") · Bỏ hoàn toàn thuật ngữ kỹ thuật khỏi giao diện người chơi.

---

## 6. Lộ trình triển khai

Mỗi phase là một nhóm commit độc lập. Kết thúc mỗi phase đều phải qua: `npm run typecheck` · `npm test` · duyệt trình duyệt theo ma trận ở mục 7 · chụp ảnh so sánh với baseline.

| Phase | Nội dung | File chính | Quy mô |
|---|---|---|---|
| **0. Chốt hướng + lưới an toàn** ✅ 03/12 | Đã ghi hợp đồng hướng thiết kế vào `.impeccable/surfaces/src-components-layout-appshell-tsx.md` (gắn với 10 route). Đã chuyển `docs/DESIGN.md` thành `docs/archive/DESIGN-smoked-basalt-2026-11.md`. `_stitch_templates/` vẫn để ở chỗ cũ vì nằm trong `.gitignore`, chỉ đánh dấu `OBSOLETE.md`. Đã cập nhật `AGENTS.md` và `PROJECT_HANDOFF.md` để trỏ về plan này. Đã chụp baseline 11 route × 2 viewport vào `artifacts/ui-baseline/` (được gitignore). `DESIGN.md` gốc chuyển sang Phase 9 theo quy trình impeccable | `.impeccable/surfaces/`, `AGENTS.md`, `docs/archive/` | S |
| **1. Token + chữ** ✅ 03/12 | Đã xong: nền lạnh `#0E1015`, `--season-accent` theo set (Set 19: hồng magenta `#EC6AAE` trên nền header chàm, chọn theo chủ đề âm nhạc của set), tier san hô/cam/vàng/chanh/xám/cyan, token tộc hệ, nút chính sáng trung tính. Codemod 100 file. Trang chủ: 0% chữ mono (trước 40%), 6 cỡ chữ (trước 9), 0 chữ < 11px, 0 request Google Fonts. Đã đăng ký cỡ chữ mới với `tailwind-merge`. Kế hoạch gốc: Bộ token mới, **giữ tên biến cũ làm alias** để không vỡ gì. Thang chữ trong `tailwind.config.ts`. Codemod `text-[Npx]` sang vai trò mới (soát tay các số đè lên icon). Bỏ `font-mono` (chỉ giữ cho mã). `font-black` thành `font-bold`. Xóa link Google Fonts và tải lười font tùy chọn. Xóa `.tactical-hatch`, `.reticle-frame`, `.chamfer-*`. Đổi màu giá tướng về đúng quy định | `globals.css`, `tailwind.config.ts`, `layout.tsx`, `PreferencesContext.tsx`, khoảng 66 file có `font-mono` | M |
| **2. Thành phần dùng chung** ✅ 03/12 | Đã xong: bỏ phosphor (3 file, gỡ gói), gộp `TraitBadgeHex` vào `TraitBadge` (chip trung tính, chỉ lục giác mang màu bậc), `UnitStars` dùng chung cho 2 loại chân dung, `Tabs` (gạch chân màu mùa + dạng segmented, có phím mũi tên) thay 7 thanh tab, `buttonClass` cho nút sáng/viền, token bóng đổ popover, 91 chữ 10px không đè icon nâng lên 11px, xóa `ui/HexBoard.tsx` (không ai dùng). **Hoãn có chủ đích** sang phase đầu tiên dùng tới, để không tạo code chết: `StatCell` + `IconButton` + `Toast` (Phase 4), `PageHeader` + `EmptyState` + `Skeleton` (Phase 3–7), `CostFilter` (Phase 5). ID lõi thô `DA_*` là lỗ hổng của resolver phía server, sửa ở Phase 4. Kế hoạch gốc: Toàn bộ mục 4.5. Gộp `TraitBadge` + `TraitBadgeHex`. Chuyển phosphor sang lucide | `src/components/ui/*`, `comps/TraitBadgeHex.tsx`, `CompUnitPortrait.tsx` | M |
| **3. Khung app** ✅ 03/12 | Đã xong: 5 nhóm điều hướng (Công cụ có menu thả), thanh phụ `SectionNav` 40px nằm trong luồng trang (header giữ 57px nên phép tính `calc()` của dock không đổi), rail 184px thành dock icon 44px có nhãn khi rê chuột/focus và gộp nút Tiện ích, mobile có thanh trên 48px và thanh tab đáy 56px, khung chung 1440px (cột nội dung ở 1440px rộng từ 1216 lên 1332px), đổi tên TFT Tool, footer gọn, bảng ⌘K / Cài đặt / Tiện ích dùng token trung tính. **Chưa làm:** dòng độ tươi dữ liệu trên thanh phụ (khung app không có dữ liệu snapshot), mục "Đã ghim" trên thanh phụ, phím tắt cho dock. Kế hoạch gốc: Navbar 2 tầng, dock công cụ, thanh tab mobile, footer gọn, tên TFT Tool | `layout/Navbar.tsx`, `AppShell.tsx`, `FloatingToolLauncher.tsx`, `Footer.tsx`, `CommandPalette.tsx`, `UtilityDrawer.tsx`, `globals.css` | M |
| **4. Đội hình + AI Meta** ✅ 03/12 | Đã xong: `CompRow` dùng chung cho trang chủ và AI Meta (dải màu tier 3px, ô tier, tên + lối chơi + nguồn, chip tộc/hệ 1 dòng, đủ 8–10 tướng không tên, ảnh nền carry mờ, chỉ số, nút icon). Bố cục theo container query của chính danh sách (1 dòng từ 1200px, 2 tầng từ 560px, điện thoại 32px/ô), nên vẫn đúng khi dock cửa sổ tra cứu. Hàng cao 83px, 5 đội hình trên màn hình đầu ở 1440×800. Số liệu trung thực: giáo án hiện "—" + nhãn "Giáo án" (cả bảng lệnh ⌘K). Thêm `StatCell`, `iconButtonClass`, `Toast` (portal), `PageHeader`. Header AI Meta gọn (popover "Về mô hình"). Lõi `DA_*` có tên nhờ server bổ sung từ catalog. **Bỏ:** tiêu đề nhóm theo tier (xung đột với các kiểu sắp xếp), tên dưới chân dung (để giữ hàng ~84px; tên có trong aria-label + tooltip). Kế hoạch gốc: Tách `CompRow` khỏi `CompCard.tsx` (giữ helper export), `AiMetaCompRow` dùng chung, số liệu trung thực, thanh lọc 1 dòng, phần mở rộng, ảnh nền carry | `comps/*`, `meta/*` | L |
| **5. Tier list** ✅ 03/12 | Đã xong: "Lưới gọn" làm mặc định (chân dung carry 56px + icon tộc/hệ chính + tên; rê chuột hiện thẻ có đủ tướng, số liệu thật hoặc "Giáo án · chưa có dữ liệu rank"; bấm vẫn sang `/?search=`), tab Đội hình từ 2770px còn 1188px. Các tab Tướng / Trang bị / Tộc hệ / Lõi: ô icon 48px không khung thẻ, chỉ hiện Hạng TB khi có trận rank. Bảng số liệu: "—" thay số dựng sẵn khi chưa có trận, bỏ dấu "#", nút Ghim/Chép mã dạng icon, tiêu đề cột viết thường. `TierCrest` vẽ bằng token tier (bỏ 6 ảnh PNG), áp dụng cho cả 16 chỗ dùng. Thêm `CostFilter` (chấm màu giá + số). Header dùng `PageHeader`, chuyển chế độ xem bằng `Tabs` segmented. Bỏ hồng khỏi chip lọc, thanh admin, thẻ tooltip thông tin. Lee Sin đã hiện đúng (ảnh 96px tải được ở cả 2 chế độ). **Khác kế hoạch:** nút Ghim/Chép mã không còn trên ô lưới gọn (vẫn có ở Bảng số liệu và trang chủ). Kế hoạch gốc: Lưới gọn, bảng số liệu, các tab dạng lưới dày, sửa Lee Sin | `tier-list/*` | M |
| **6. Công cụ** ✅ 03/12 | Đã xong: bỏ hồng trang trí ở 4 công cụ (codemod 180 chỗ sang token trung tính), câu chữ sentence case (272 chuỗi i18n + 65 chuỗi cứng). Builder: nút theo `buttonClass` (Xuất mã là nút chính), bảng tộc/hệ kích hoạt chuyển xuống ngay dưới bàn cờ, ô lục giác và nhãn vùng trung tính, `CostFilter` cho danh sách tướng. Flex: `PageHeader`, công tắc Collab dạng switch, mở sẵn 2 nhóm lọc. Collab: `CostFilter`, nút theo `buttonClass`. Items: `PageHeader` + tab segmented, bỏ icon tô màu ở tiêu đề, nhãn Ấn/Flex trung tính, màu chênh hạng dùng `--delta-good/bad` thay hồng. Số thật: CompMatcher và gợi ý Collab chỉ hiện Hạng TB/Top 4 khi `games_count > 0`, còn lại "—" + "Giáo án". Chưa làm: kết quả Flex chưa dùng `CompRow`, chưa có trạng thái trống "Thử ví dụ", danh sách tướng chưa chia nhóm theo giá, Builder chưa thành 3 cột | `builder/*`, `flex/*`, `collab/*`, `items/*` | L |
| **7. Dữ liệu + Tướng + Người chơi + Admin** ✅ 03/12 | Đã xong: codemod 314 chỗ hồng sang token trung tính (cả Admin), bỏ chữ in hoa ở nhãn, 131 chuỗi cứng sang sentence case (trừ `ItemCodexTab`/`ItemDirectoryTab` vì có chuỗi dùng để so khớp dữ liệu). Dữ liệu: `PageHeader` "Dữ liệu mùa" + `Tabs` gạch chân, bỏ con dấu hồng, `CostFilter`, thẻ tướng hiện giá bằng chấm màu + số, lưới 4 cột ở 1440; cảnh báo Akali thành ghi chú trung tính có nút đóng, chỉ hiện ở Cẩm nang mở khóa hoặc khi tìm "akali". Tướng: số liệu bằng `StatCell`, chỉ hiện khi `games_count > 0` (Ahri trước đây hiện #4.46 / 50.0% dựng sẵn), nhãn chỉ số trung tính. Người chơi: `PageHeader`, chọn server dạng segmented, "Tra cứu" là nút chính. 142 tên Nâng cấp viết hoa toàn bộ trong catalog đã chuyển sang dạng hoa chữ đầu như các tên khác. Chưa làm: dải ảnh nền tướng ở header, bảng xếp hạng dạng bảng (API 403 nên chưa có dữ liệu để kiểm), mô tả kỹ năng tiếng Anh (lỗi dữ liệu nguồn VI) | `database/*`, `app/units/*`, `player/*`, `admin/*` | M |
| **8. Mobile, theme sáng, a11y, hiệu năng** ✅ 03/12 | Đã xong: 10 trang ở 390px không trang nào tràn ngang. Vùng chạm 40px trên mobile qua thành phần dùng chung (`buttonClass` md, `Tabs` segmented, `CostFilter`, `CustomSelect`, nút header) và vài nút riêng; desktop giữ nguyên (hàng đội hình vẫn 82px). axe WCAG 2 AA: 0 vi phạm trên 10 trang × 2 theme, sau khi chỉnh `--text-muted` (tối #8A91A2, sáng #5E6576), chữ trên ô "Dị" và `--cost-7` ở theme sáng, nhãn trên chip giá và giá trị 3★ trung tính, `role` cho ô trống/khóa/EntityTrigger, tên nút cài đặt chứa chữ "VI". Lighthouse (bản build, mobile): Accessibility 96 → các lỗi đã sửa, Best Practices 100, SEO 100. Trace mobile (CPU ×4, Fast 4G): trang chủ LCP 1.85s, Tier list LCP 1.75s, CLS 0.00 cả hai. Tiêu đề tab trình duyệt rút gọn theo H1. Chưa làm: ảnh vẫn `unoptimized` (Image Delivery báo ~733 KB có thể giảm; giữ để không tốn hạn mức tối ưu ảnh của Vercel), ô bản đồ nhiệt ở trang tướng nhỏ hơn 40px (chỉ để xem) | Toàn bộ | M |
| **9. Hoàn thiện** ✅ 03/12 | Đã xong: `impeccable detect` trên mã nguồn sạch (sửa viền nhấn trên thẻ Nâng cấp bo góc thành chấm màu bậc); quét trang đang chạy ở 1280 và 390 rồi sửa chữ "2 Ô" 10px, heading AI Meta bị nhảy cấp, dòng miễn trừ ở footer quá dài. Smoke test 11 thao tác trong ma trận §7 đều qua. Ghi `DESIGN.md` gốc và `.impeccable/design.json` từ hệ đã ship; `AGENTS.md` trỏ về `DESIGN.md`. Còn lại: cảnh báo "thẻ lồng thẻ" ở Collab và trang tướng | `DESIGN.md` | S |

Thứ tự này đảm bảo Phase 1 đã giải quyết khoảng 60% cảm giác "khó nhìn" (font, cỡ chữ, màu) mà chưa phải động vào bố cục. Các phase sau mới đổi cấu trúc từng trang.

---

## 7. Ma trận bảo toàn tính năng (soát sau mỗi phase)

| Khu vực | Hành động cần còn chạy đúng |
|---|---|
| Đội hình | Tìm kiếm · lọc Hạng / Lối chơi / Khu vực / Bài dị / Đã ghim · sắp xếp · deep link `?search=` · mở rộng / thu gọn · đổi giai đoạn bàn cờ · tooltip tướng (đồ theo đội hình) · chép mã Team Planner · ghim / bỏ ghim · mở trong Xếp đội · mở/đóng dải patch |
| AI Meta | Trạng thái chờ snapshot của mùa mới · Làm mới · tab Đội hình AI / Top Tướng · các hành động trên hàng |
| Tier list | 5 tab · lọc giá / tộc hệ / mở khóa · đổi chế độ xem · Sửa Tier Nhanh (admin) · link sang đội hình |
| Xếp đội | Kéo/đặt tướng · chuột phải để gỡ · đổi sao · gắn đồ / Ấn · vật thể đặc biệt (Nhạc cụ, Hình nhân, The Tower, Hiến tế, Ô tâm điểm) · tộc/hệ tính cả Ấn · nhập / xuất mã · chép link (mã hóa URL) · xóa bàn |
| Flex | Chọn cấp 8/9/10 · Smeech / Jazz · khay 6 Ấn · pool Collab · bộ lọc tướng · tìm · đưa kết quả sang Xếp đội (kèm Sona band) |
| Collab | Thử ngẫu nhiên · chọn 3–6 tướng · chấm điểm S–D · gợi ý đội hình · chép link · đặt lại · ẩn tướng không khớp |
| Mảnh đồ | Thêm / xóa mảnh (chuột phải) · tối đa 8 · đội hình phù hợp · đồ có thể ghép |
| Dữ liệu | 8 tab · tìm · lọc tộc / hệ / vai trò / giá / mở khóa · bật kỹ năng & chỉ số · mở drawer tướng |
| Người chơi | Chọn server · tra cứu Riot ID · bảng xếp hạng 4 server · radar lối chơi · lịch sử 20 trận |
| Toàn cục | ⌘K · cửa sổ tra cứu nổi (kéo, đổi kích thước, bàn phím) · dock trái/phải · khóa dưới 768px · VI/EN · sáng/tối · cỡ chữ S/M/L · chọn font · Admin (`/admin`) |

---

## 8. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| `CompCard.tsx` dài 792 dòng, trộn helper nghiệp vụ với UI | Chỉ tách JSX và class. Helper giữ nguyên chữ ký vì test và các trang khác import chúng |
| Đổi token làm vỡ theme sáng | Phase 1 giữ alias tên biến cũ. Mỗi token phải định nghĩa cho cả 2 theme. Chụp ảnh cả 2 theme |
| Codemod cỡ chữ làm tràn số trên icon nhỏ | Soát tay mọi `text-[7–9px]` nằm trong lớp phủ chân dung |
| Dock / chia đôi màn hình phụ thuộc chiều cao header 3.5rem | Đổi đồng thời `calc()` trong `globals.css` và kiểm tra dock trái/phải |
| Gỡ phosphor gây thiếu icon | Đối chiếu từng icon sang lucide trước khi gỡ gói |
| Hiện "—" thay số ước tính khiến trang chủ trông "trống" | Bù bằng dòng meta (lối chơi, độ khó) và huy hiệu tier. Khi có snapshot AI thì tự động hiện số thật |

---

## 9. Lỗi dữ liệu phát hiện thêm (ngoài phạm vi giao diện, cần sửa riêng)

1. Đội hình giáo án mang giá trị mặc định 4.50 / 50% / 12.5%. Cần xác định nguồn của giá trị này trong dữ liệu baseline.
2. Lõi nâng cấp hiện ID thô `DA_BirthdayPresent`, `DA_LateGameSpecialist` trong phần mở rộng của "Goth Baddie": thiếu ánh xạ tên và icon.
3. Chân dung Lee Sin trống ở `/tier-list`, tab Tướng.
4. Phân bố tier tướng lệch bất thường (S 3 · A 1 · B 0 · C 76).
5. Tiêu đề trang lẫn "TFT Tool" và "TFT.VN".
6. Trang chi tiết tướng (`/units/ahri`) hiện mô tả kỹ năng bằng tiếng Anh dù đang ở chế độ VI. Bảng bộ đồ thì phần lớn các ô là "—".

---

## 10. Quyết định đã chốt (03/12/2026)

1. **Hướng thẩm mỹ:** chuẩn ngành ở mức hoàn thiện của MetaTFT, TFT Academy và tactics.tools, cộng 3 điểm riêng: ảnh nền tướng chủ lực, `--season-accent` theo mùa, giọng tiếng Việt của cộng đồng.
2. **Font:** chỉ dùng Google Sans Flex, số dạng `tabular-nums`, bỏ font mono khỏi UI. Các font tùy chọn trong Cài đặt chỉ tải khi người dùng chọn.
3. **Số liệu trang chủ:** dùng số AI thật khi có snapshot của mùa hiện tại. Đội hình chỉ có giáo án thì hiện "—" kèm nhãn "Giáo án". Giữ cả `/` lẫn `/ai-meta`.
4. **Phạm vi:** làm trọn Phase 0–9 theo thứ tự ở mục 6. Mỗi phase phải qua typecheck, `npm test` và ma trận tính năng ở mục 7.
