# HỒ SƠ NGHIÊN CỨU CHUYÊN SÂU MÙA 19 (PRISMATIC TOUR) — PHỤC VỤ AI THEORYCRAFT & META ENGINE

*Mục đích: Bổ sung tri thức định lượng và quy tắc cơ chế Mùa 19 (kết hợp với dữ liệu trận đấu thực tế từ Riot Match-v1 & LightGBM ở Part 3) để xây dựng lớp **Part 6: AI Theorycraft, Đánh Giá Tính Khả Thi & Phát Hiện Bài Dị Đón Đầu Meta**.*

---

## 1. Con số định lượng từng mốc của 47 Tộc/Hệ Mùa 19
*(Ghi chính xác chỉ số cộng thêm ở từng mốc breakpoint để AI tính DPS / eHP / Tài nguyên)*

| Tộc/Hệ (ID / Tên) | Loại (Band/Class/Unique) | Mốc kích hoạt | Chỉ số / Hiệu ứng định lượng từng mốc | Nguồn tài nguyên phụ (Vàng / XP / Đồ / Tướng) |
| :--- | :--- | :--- | :--- | :--- |
| VD: `TFT19_Arcanist` (Pháp Sư) | Class | 2 / 4 / 6 | +.../ +.../ +... SMPT toàn đội & Pháp Sư | Không |
| | | | | |

---

## 2. Bảng chỉ số Trang bị (Thường / Tạo Tác / Ánh Sáng) & Trọng số Mảnh Đồ
*(Giúp AI tính BiS lý thuyết và phạt các đội hình "bẫy trùng mảnh đồ")*

| Trang bị | Công thức mảnh | Chỉ số gốc (`AD/AP/AS/HP/AR/MR/Mana/Crit/Amp`) | Hiệu ứng đặc biệt (`shred_ar`, `shred_mr`, `anti_heal`, `omnivamp`, `scaling`, `shield`) | Mảnh bị tranh nhiều (High-demand?) |
| :--- | :--- | :--- | :--- | :--- |
| | | | | |

---

## 3. Cơ chế Kì Ngộ (Encounters) & Ảnh hưởng tới Nhịp độ / Tài nguyên
*(Phân loại Kì ngộ Mùa 19 theo tác động lên Tempo trận đấu và loại đội hình hưởng lợi)*

| Kì ngộ (`DA_19_*`) | Tỷ lệ xuất hiện (ước lượng) | Nhóm tác động (Kinh tế / Trang bị / Kim Cương / Nhịp độ nhanh / Biến thể sân) | Kiểu bài hưởng lợi nhất (Reroll / Fast 8 / Fast 9 Exodia / Vertical) | Kiểu bài bị bất lợi |
| :--- | :--- | :--- | :--- | :--- |
| | | | | |

---

## 4. Danh mục Lõi Nâng Cấp (Augments), Combo Lõi & Giá Trị Quy Đổi
*(Vì Riot ẩn `augments` trên Match-v1, bảng này giúp AI gợi ý Lõi + Combo Lõi chuẩn cho từng bài)*

| Tên Lõi | Bậc (Bạc/Vàng/KC) | Vòng xuất hiện (2-1 / 3-2 / 4-2) | Thẻ (`econ`, `reroll`, `emblem`, `combat_ad/ap/tank`, `hero`, `quest`, `unlock`) | Giá trị quy đổi ước lượng (Vàng / Chỉ số) | Phối hợp tốt nhất với kiểu bài / Lõi nào |
| :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | |

---

## 5. Ràng buộc Cơ chế Đặc thù, Đường dẫn Mở khóa (Unlock) & Nguồn Tài nguyên Phụ
*(Quy tắc cứng để bộ sinh đội hình không ghép bài vô lý)*

### 5.1. Ràng buộc loại trừ & điều kiện bắt buộc (Hard Constraints)
- Cặp khóa chéo: `Akali K/DA` ↔ `Akali True Damage` (không thể cùng xuất hiện).
- Chuỗi phụ thuộc mở khóa (VD: Baron Nashor 7g cần Malzahar + 5 Nhạc Cụ + 60k sát thương; Ngộ Không/Janna/Lee Sin cần Xayah; Tibbers cần Annie 2★ cầm đồ; Kobuko cần Ziggs 2★ cầm đồ...).
- Đánh giá độ khó mở khóa thực tế trên PBE (`Dễ: Stage 2-3` / `Trung bình: Stage 4` / `Rất khó: chỉ nổ hũ/cấp 9-10`).

### 5.2. Cơ chế sinh tài nguyên phụ & Nhịp độ (Tempo / Economy Engines)
- Các tộc/tướng sinh tài nguyên: Heartsteel (Trái Tim/Bias), True Damage (Mặt A Win Bling / Mặt B Loss Bling), Twisted Fate (Tango rút bài), Illaoi (Fame rớt vàng), Seraphine (Indie → Siêu Sao), Ionic Spark (quà Fan), Hyperpop (hòm tiếp tế), Cổ Phong 4 (Cuộn Chú cấp 11)...
- Ghi chú: bài nào dùng làm **form giữ máu / chuyển bài đầu trận (Stage 2–3 Stabilizer)** tốt nhất cho Fast 8 / Fast 9.

---

## 6. Bộ Tiêu Chí "Chống Bẫy & Đánh Giá Độ Spam" (Feasibility & Anti-Trap Rules)
*(Dùng để AI chấm điểm khả thi và gắn nhãn `Spam được` vs `Có điều kiện`)*

1. **Độ tranh chấp tướng (Contestedness):** Tướng nào là "hàng hot bị tranh nhiều" (flex tank/carry dùng chung nhiều bài) → giảm xác suất 2★/3★ so với `poolCount`.
2. **Xung đột nhịp độ (Tempo Clash):** Bài Reroll 1–2 tiền nhưng đòi lên cấp 9 mới đủ mốc/tướng 5 vàng để tròn bài.
3. **Thiếu đường dẫn đầu trận (No Early Bridge):** Bài Exodia cấp 9 / 7 vàng nhưng không có form giữ máu Stage 2–3.
4. **Bẫy trùng mảnh đồ (Component Bottleneck):** Bài đòi hỏi ≥ 3–4 mảnh giống nhau (VD: 4 Cung Gỗ hoặc 4 Nước Mắt) mới vận hành được.
5. **Ngưỡng điều kiện bắt buộc (Conditional Triggers):** Chỉ đánh khi có đúng Lõi Anh Hùng / Ấn ghép / Kì ngộ giàu tài nguyên / 2★ tự nhiên sớm.
