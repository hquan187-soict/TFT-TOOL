/** Set 19 PBE 19.1 special objects and interactions. Descriptions follow the task brief where CDragon has no matching entity. */
export type Set19SpecialGroup =
  | 'equipable' | 'consumables' | 'bench_only' | 'board_objects'
  | 'special_hexes' | 'combat_summons' | 'trait_selectors';

export interface Set19Special {
  id: string;
  group: Set19SpecialGroup;
  nameVi: string;
  nameEn: string;
  ownerVi: string;
  ownerEn: string;
  descriptionVi: string;
  descriptionEn: string;
  activationVi?: string;
  activationEn?: string;
  /** Exact CDragon apiName, when confirmed; otherwise UI may match bilingual names and fall back to inline SVG. */
  apiNameMatch?: string;
}

export const SET19_SPECIAL_PATCH = 'PBE 19.1';

export const SET19_SPECIALS: readonly Set19Special[] = [
  { id: 'beast-scroll', group: 'equipable', nameVi: 'Cuộn Quái Thú', nameEn: 'Scroll of the Beast', ownerVi: 'Cổ Phong (4) · Ngộ Không, Xayah, Janna, Lee Sin', ownerEn: 'Gu Feng (4) · Wukong, Xayah, Janna, Lee Sin', descriptionVi: 'Cuộn đặc biệt từ Cổ Phong, có thể lắp lên tướng.', descriptionEn: 'Equipable special scroll from Gu Feng.', activationVi: 'Mốc Cổ Phong (4)', activationEn: 'Gu Feng (4)' },
  { id: 'heavenly-scroll', group: 'equipable', nameVi: 'Cuộn Thỉnh Nguyện Thiên Giới', nameEn: 'Scroll of Heavenly Prayer', ownerVi: 'Cổ Phong (4) · Ngộ Không, Xayah, Janna, Lee Sin', ownerEn: 'Gu Feng (4) · Wukong, Xayah, Janna, Lee Sin', descriptionVi: 'Cuộn đặc biệt từ Cổ Phong, có thể lắp lên tướng.', descriptionEn: 'Equipable special scroll from Gu Feng.', activationVi: 'Mốc Cổ Phong (4)', activationEn: 'Gu Feng (4)' },
  { id: 'bard-horn', group: 'equipable', nameVi: 'Kèn Của Lữ Khách', nameEn: "Bard's Horn of the Traveler", ownerVi: 'Bard 3 vàng', ownerEn: 'Bard 3g', descriptionVi: 'Bard sở hữu Kèn Của Lữ Khách; thi triển chiêu tạo XP, đòn đánh cho thêm Năng Lượng.', descriptionEn: 'Bard carries the Horn of the Traveler; casts generate XP and attacks grant bonus Mana.' },
  { id: 'record-contract', group: 'equipable', nameVi: 'Hợp Đồng Thu Âm', nameEn: 'Record Contract', ownerVi: 'Dr. Mundo 5 vàng · Record Mogul', ownerEn: 'Dr. Mundo 5g · Record Mogul', descriptionVi: 'Hồi Máu dựa trên sát thương Dr. Mundo đã chịu.', descriptionEn: 'Restores Health based on damage Dr. Mundo has taken.' },
  { id: 'prismatic-crownguard', group: 'equipable', nameVi: 'Vương Miện Hoàng Gia Lăng Kính', nameEn: 'Prismatic Crownguard', ownerVi: 'Trang bị Ánh Sáng', ownerEn: 'Radiant item', descriptionVi: 'Trang bị Ánh Sáng chống chịu mới.', descriptionEn: 'New defensive Radiant item.' },
  { id: 'heartsteel-emblem', group: 'equipable', nameVi: 'Ấn Heartsteel', nameEn: 'Heartsteel Emblem', ownerVi: 'Heartsteel', ownerEn: 'Heartsteel', descriptionVi: 'Tăng 125% hiệu ứng Bias.', descriptionEn: 'Increases the Bias effect by 125%.', apiNameMatch: 'TFT19_Item_HeartsteelEmblemItem' },

  { id: 'energetic-charm', group: 'consumables', nameVi: 'Bùa Chú Năng Động', nameEn: 'Energetic Charm', ownerVi: 'Ionic Spark (7)', ownerEn: 'Ionic Spark (7)', descriptionVi: 'Cho 12% Tốc Đánh.', descriptionEn: 'Grants 12% Attack Speed.', activationVi: 'Mốc Ionic Spark (7)', activationEn: 'Ionic Spark (7)' },
  { id: 'fearless-charm', group: 'consumables', nameVi: 'Bùa Chú Can Đảm', nameEn: 'Fearless Charm', ownerVi: 'Ionic Spark (7)', ownerEn: 'Ionic Spark (7)', descriptionVi: 'Tăng Sức Mạnh Công Kích; giá trị chưa được xác minh.', descriptionEn: 'Grants Attack Damage; amount is not yet verified.', activationVi: 'Mốc Ionic Spark (7)', activationEn: 'Ionic Spark (7)' },
  { id: 'passion-charm', group: 'consumables', nameVi: 'Bùa Chú Đam Mê', nameEn: 'Passion Charm', ownerVi: 'Ionic Spark (7)', ownerEn: 'Ionic Spark (7)', descriptionVi: 'Tăng Sức Mạnh Phép Thuật; giá trị chưa được xác minh.', descriptionEn: 'Grants Ability Power; amount is not yet verified.', activationVi: 'Mốc Ionic Spark (7)', activationEn: 'Ionic Spark (7)' },
  { id: 'joyous-charm', group: 'consumables', nameVi: 'Bùa Chú Hân Hoan', nameEn: 'Joyous Charm', ownerVi: 'Ionic Spark (7)', ownerEn: 'Ionic Spark (7)', descriptionVi: 'Tăng Máu; giá trị chưa được xác minh.', descriptionEn: 'Grants Health; amount is not yet verified.', activationVi: 'Mốc Ionic Spark (7)', activationEn: 'Ionic Spark (7)' },
  { id: 'stats-on-stats', group: 'consumables', nameVi: 'Chỉ Số Chồng Chỉ Số', nameEn: 'Stats On Stats', ownerVi: 'Vật phẩm tiêu thụ', ownerEn: 'Consumable', descriptionVi: 'Vật phẩm tiêu thụ tăng chỉ số; thông số chưa được xác minh.', descriptionEn: 'Stat granting consumable; values are not yet verified.' },
  { id: 'tiny-duplicator', group: 'consumables', nameVi: 'Máy Sao Chép Tí Hon', nameEn: 'Tiny Duplicator', ownerVi: 'Vật phẩm tiêu thụ', ownerEn: 'Consumable', descriptionVi: 'Máy sao chép đặc biệt.', descriptionEn: 'Special duplicator.' },
  { id: 'lucky-item-chest', group: 'consumables', nameVi: 'Hộp Trang Bị May Mắn', nameEn: 'Lucky Item Chest', ownerVi: 'Vật phẩm tiêu thụ', ownerEn: 'Consumable', descriptionVi: 'Hộp trao trang bị may mắn.', descriptionEn: 'Chest granting a lucky item.' },
  { id: 'radiant-item-chest', group: 'consumables', nameVi: 'Hộp Trang Bị Ánh Sáng', nameEn: 'Radiant Item Chest', ownerVi: 'Vật phẩm tiêu thụ', ownerEn: 'Consumable', descriptionVi: 'Hộp trao trang bị Ánh Sáng.', descriptionEn: 'Chest granting a Radiant item.' },
  { id: 'tf-mystery-box', group: 'consumables', nameVi: 'Hộp Bí Ẩn', nameEn: 'Mystery Box', ownerVi: 'Twisted Fate', ownerEn: 'Twisted Fate', descriptionVi: 'Hộp Bí Ẩn của Twisted Fate.', descriptionEn: "Twisted Fate's Mystery Box." },
  { id: 'golden-magnet', group: 'consumables', nameVi: 'Nam Châm Hoàng Kim', nameEn: 'Golden Magnet', ownerVi: 'Vật phẩm tiêu thụ', ownerEn: 'Consumable', descriptionVi: 'Nam châm đặc biệt.', descriptionEn: 'Special magnet.' },
  { id: 'smeech-emblem', group: 'consumables', nameVi: 'Ấn Smeech', nameEn: 'Smeech Emblem', ownerVi: 'Smeech 7 vàng', ownerEn: 'Smeech 7g', descriptionVi: 'Ấn đặc biệt gắn với Smeech.', descriptionEn: 'Special emblem tied to Smeech.' },

  { id: 'mystical-instrument-1', group: 'bench_only', nameVi: 'Nhạc Cụ Huyền Bí 1 vàng', nameEn: 'Mystical Instrument 1g', ownerVi: 'Malzahar', ownerEn: 'Malzahar', descriptionVi: '+3% SMPT toàn đội; +6% SMPT cho Malzahar.', descriptionEn: '+3% team AP; +6% AP for Malzahar.', activationVi: 'Mua đủ 5 nhạc cụ và gây 60.000 sát thương bằng Malzahar mạnh nhất để mở khóa Baron Nashor 7 vàng.', activationEn: 'Buy all 5 and deal 60,000 damage with the strongest Malzahar to unlock Baron Nashor 7g.' },
  { id: 'mystical-instrument-2', group: 'bench_only', nameVi: 'Nhạc Cụ Huyền Bí 2 vàng', nameEn: 'Mystical Instrument 2g', ownerVi: 'Malzahar', ownerEn: 'Malzahar', descriptionVi: '+3% SMPT toàn đội; +6% SMPT cho Malzahar.', descriptionEn: '+3% team AP; +6% AP for Malzahar.' },
  { id: 'mystical-instrument-3', group: 'bench_only', nameVi: 'Nhạc Cụ Huyền Bí 3 vàng', nameEn: 'Mystical Instrument 3g', ownerVi: 'Malzahar', ownerEn: 'Malzahar', descriptionVi: '+3% SMPT toàn đội; +6% SMPT cho Malzahar.', descriptionEn: '+3% team AP; +6% AP for Malzahar.' },
  { id: 'mystical-instrument-4', group: 'bench_only', nameVi: 'Nhạc Cụ Huyền Bí 4 vàng', nameEn: 'Mystical Instrument 4g', ownerVi: 'Malzahar', ownerEn: 'Malzahar', descriptionVi: '+3% SMPT toàn đội; +6% SMPT cho Malzahar.', descriptionEn: '+3% team AP; +6% AP for Malzahar.' },
  { id: 'mystical-instrument-5', group: 'bench_only', nameVi: 'Nhạc Cụ Huyền Bí 5 vàng', nameEn: 'Mystical Instrument 5g', ownerVi: 'Malzahar', ownerEn: 'Malzahar', descriptionVi: '+3% SMPT toàn đội; +6% SMPT cho Malzahar.', descriptionEn: '+3% team AP; +6% AP for Malzahar.' },
  { id: 'bard-meep', group: 'bench_only', nameVi: 'Meep Bán Lấy XP', nameEn: 'Meep Sold for XP', ownerVi: 'Bard', ownerEn: 'Bard', descriptionVi: 'Meep trên hàng chờ có thể bán để nhận XP.', descriptionEn: 'Bench Meep can be sold for XP.' },
  { id: 'classical-captive', group: 'bench_only', nameVi: 'Kẻ Địch Thu Phục', nameEn: 'Captured Enemy', ownerVi: 'Classical (6)', ownerEn: 'Classical (6)', descriptionVi: 'Đơn vị địch được thu phục về hàng chờ.', descriptionEn: 'Captured enemy unit moves to the bench.', activationVi: 'Mốc Classical (6)', activationEn: 'Classical (6)' },

  { id: 'beach-instrument', group: 'board_objects', nameVi: 'Nhạc Cụ Bãi Biển', nameEn: 'Beach Pop Instrument', ownerVi: 'Beach Pop', ownerEn: 'Beach Pop', descriptionVi: 'Hồi 2% Máu mỗi 3 giây cho ô liền kề. Đặt tướng đủ bậc giá 1–4 vàng lên Ô Nhạc Cụ khi bắt đầu giao tranh để mở Taliyah 5 vàng.', descriptionEn: 'Heals adjacent hexes for 2% Health every 3 seconds. Start combat with each 1–4 cost tier on Instrument Hexes to unlock Taliyah 5g.', activationVi: 'Mốc 3: 1 nhạc cụ; mốc 5: 2 nhạc cụ.', activationEn: '3: one instrument; 5: two instruments.' },
  { id: 'boy-band-copy', group: 'board_objects', nameVi: 'Bản Sao Boy Band', nameEn: 'Boy Band Copy', ownerVi: 'Rakan 7 vàng', ownerEn: 'Rakan 7g', descriptionVi: 'Sao chép toàn bộ trang bị hoàn chỉnh và trang bị Ánh Sáng.', descriptionEn: 'Copies all completed and Radiant items.' },
  { id: 'dummify', group: 'board_objects', nameVi: 'Hình Nhân Biến Hóa', nameEn: 'Dummify', ownerVi: 'Dummify', ownerEn: 'Dummify', descriptionVi: 'Hình nhân thế mạng đặt trên bàn cờ.', descriptionEn: 'Placeable decoy dummy.' },
  { id: 'tower-dummy', group: 'board_objects', nameVi: 'Hình Nhân Tháp', nameEn: 'The Tower', ownerVi: 'The Tower', ownerEn: 'The Tower', descriptionVi: 'Hình nhân thế mạng đặt trên bàn cờ.', descriptionEn: 'Placeable decoy dummy.' },
  { id: 'sacrificial-dummy', group: 'board_objects', nameVi: 'Hình Nhân Hiến Tế', nameEn: 'Sacrificial Dummy', ownerVi: 'Sacrificial Dummy', ownerEn: 'Sacrificial Dummy', descriptionVi: 'Hình nhân thế mạng đặt trên bàn cờ.', descriptionEn: 'Placeable sacrificial dummy.' },
  { id: 'thiefs-gloves-dummy', group: 'board_objects', nameVi: 'Hình Nhân Găng Đạo Tặc', nameEn: "Thief's Gloves Dummy", ownerVi: 'Găng Đạo Tặc', ownerEn: "Thief's Gloves", descriptionVi: 'Hình nhân thế mạng mang Găng Đạo Tặc.', descriptionEn: "Decoy dummy carrying Thief's Gloves." },

  { id: 'spotlight-hex', group: 'special_hexes', nameVi: 'Ô Tâm Điểm Ánh Nhìn', nameEn: 'Spotlight Hex', ownerVi: 'Manager · Leona, Alune, Dr. Mundo', ownerEn: 'Manager · Leona, Alune, Dr. Mundo', descriptionVi: 'Ô đặc biệt của Manager dành cho Leona, Alune và Dr. Mundo.', descriptionEn: 'Manager spotlight for Leona, Alune and Dr. Mundo.', activationVi: 'Mốc 2 / 3 / 4', activationEn: '2 / 3 / 4' },
  { id: 'here-i-am-hex', group: 'special_hexes', nameVi: 'Ô Mở Rộng Góc Dưới Phải', nameEn: 'Bottom-Right Expansion Hex', ownerVi: 'Lõi Là Ta Đây', ownerEn: 'Here I Am augment', descriptionVi: '+15% Khuếch Đại Sát Thương, +15% Tốc Đánh; nhận 1 vàng mỗi 5 hạ gục.', descriptionEn: '+15% Damage Amp and +15% Attack Speed; gain 1 gold per 5 takedowns.' },
  { id: 'akali-paint-hex', group: 'special_hexes', nameVi: 'Ô Phun Sơn', nameEn: 'Spray-Paint Hex', ownerVi: 'Akali K/DA · Sk8er Gurl', ownerEn: 'Akali K/DA · Sk8er Gurl', descriptionVi: 'Ô đặc biệt do Akali K/DA tạo ra.', descriptionEn: 'Special hex created by Akali K/DA.' },
  { id: 'gwen-mist', group: 'special_hexes', nameVi: 'Vùng Sương Mù', nameEn: 'Mist Zone', ownerVi: 'Gwen 5 vàng', ownerEn: 'Gwen 5g', descriptionVi: 'Vùng sương mù trên sân của Gwen.', descriptionEn: "Gwen's mist zone on the board." },
  { id: 'find-your-center', group: 'special_hexes', nameVi: 'Ô Chính Giữa Hàng Đầu', nameEn: 'Front-Center Hex', ownerVi: 'Find Your Center', ownerEn: 'Find Your Center', descriptionVi: 'Ô đặc biệt chính giữa hàng đầu.', descriptionEn: 'Special front-center hex.' },

  { id: 'rock-statue', group: 'combat_summons', nameVi: 'Tượng Thần Hỏa Ngục', nameEn: 'Infernal Rock Statue', ownerVi: 'Rock', ownerEn: 'Rock', descriptionVi: 'Tượng được triệu hồi trong giao tranh.', descriptionEn: 'Statue summoned in combat.', activationVi: 'Mốc 3 / 4 / 5 / 7', activationEn: '3 / 4 / 5 / 7' },
  { id: 'pentakill-demon', group: 'combat_summons', nameVi: 'Quỷ Nhỏ', nameEn: 'Little Demon', ownerVi: 'Pentakill (7)', ownerEn: 'Pentakill (7)', descriptionVi: 'Đơn vị triệu hồi trong giao tranh.', descriptionEn: 'Combat summon.', activationVi: 'Mốc Pentakill (7)', activationEn: 'Pentakill (7)' },
  { id: 'pentakill-iron-maiden', group: 'combat_summons', nameVi: 'Trinh Nữ Sắt', nameEn: 'Iron Maiden', ownerVi: 'Pentakill (7)', ownerEn: 'Pentakill (7)', descriptionVi: 'Đơn vị triệu hồi trong giao tranh.', descriptionEn: 'Combat summon.', activationVi: 'Mốc Pentakill (7)', activationEn: 'Pentakill (7)' },
  { id: 'orchestra', group: 'combat_summons', nameVi: 'Dàn Nhạc 8 Nhạc Công', nameEn: 'Eight-Musician Orchestra', ownerVi: 'Dàn Nhạc', ownerEn: 'Orchestra', descriptionVi: 'Dàn nhạc gồm 8 nhạc công tham gia giao tranh.', descriptionEn: 'Eight musicians participate in combat.' },
  { id: 'rift-herald', group: 'combat_summons', nameVi: 'Sứ Giả Khe Nứt', nameEn: 'Rift Herald', ownerVi: 'Baron Nashor 7 vàng', ownerEn: 'Baron Nashor 7g', descriptionVi: 'Đơn vị được Baron Nashor triệu hồi; Baron Nashor chiếm 2 ô đội hình.', descriptionEn: 'Summoned by Baron Nashor; Baron Nashor occupies two team slots.' },
  { id: 'rell-speakers', group: 'combat_summons', nameVi: '3 Loa Rell', nameEn: "Rell's Three Speakers", ownerVi: 'Rell', ownerEn: 'Rell', descriptionVi: 'Ba loa được triệu hồi trong giao tranh.', descriptionEn: 'Three speakers summoned in combat.' },
  { id: 'nunu-disco-ball', group: 'combat_summons', nameVi: 'Cầu Disco Nunu', nameEn: "Nunu's Disco Ball", ownerVi: 'Nunu', ownerEn: 'Nunu', descriptionVi: 'Cầu Disco xuất hiện trong giao tranh.', descriptionEn: 'Disco Ball appears in combat.' },
  { id: 'collab-copy', group: 'combat_summons', nameVi: 'Bản Sao Collab', nameEn: 'Collab Copy', ownerVi: 'Collab', ownerEn: 'Collab', descriptionVi: 'Bản sao được triệu hồi trong giao tranh.', descriptionEn: 'Copy summoned in combat.' },
  { id: 'zzrot-bug', group: 'combat_summons', nameVi: "Bọ Hư Không Zz'Rot", nameEn: "Zz'Rot Voidling", ownerVi: "Zz'Rot", ownerEn: "Zz'Rot", descriptionVi: 'Bọ Hư Không được triệu hồi trong giao tranh.', descriptionEn: 'Voidling summoned in combat.' },

  { id: 'heartsteel-bias', group: 'trait_selectors', nameVi: 'Chọn Bias Heartsteel', nameEn: 'Heartsteel Bias', ownerVi: 'Heartsteel', ownerEn: 'Heartsteel', descriptionVi: 'Bảng chọn hiệu ứng Bias.', descriptionEn: 'Interactive Bias selector.', activationVi: 'Mốc 3 / 5', activationEn: '3 / 5' },
  { id: 'illbeats-mixer', group: 'trait_selectors', nameVi: 'Bàn Phối Âm Illbeats', nameEn: 'Illbeats Mixer', ownerVi: 'Illbeats', ownerEn: 'Illbeats', descriptionVi: 'Bảng phối âm tương tác.', descriptionEn: 'Interactive audio mixer.', activationVi: 'Mốc 2 / 3 / 4', activationEn: '2 / 3 / 4' },
  { id: 'true-damage-disc', group: 'trait_selectors', nameVi: 'Đĩa Lật Mặt A/B', nameEn: 'Side A/B Disc', ownerVi: 'True Damage', ownerEn: 'True Damage', descriptionVi: 'Chọn mặt A hoặc B.', descriptionEn: 'Select Side A or Side B.' },
  { id: 'sona-band', group: 'trait_selectors', nameVi: 'Chọn Ban Nhạc Producer', nameEn: 'Producer Band Selection', ownerVi: 'Sona 7 vàng', ownerEn: 'Sona 7g', descriptionVi: 'Chọn ban nhạc của Producer.', descriptionEn: 'Select a Producer band.' },
  { id: 'tf-tango', group: 'trait_selectors', nameVi: 'Bạn Nhảy Tango', nameEn: 'Tango Partner', ownerVi: 'Twisted Fate', ownerEn: 'Twisted Fate', descriptionVi: 'Chọn bạn nhảy Tango.', descriptionEn: 'Select a Tango partner.' },
  { id: 'mel-rell-rnb', group: 'trait_selectors', nameVi: 'Liên Kết Linh Hồn R&B', nameEn: 'R&B Soul Link', ownerVi: 'Mel & Rell', ownerEn: 'Mel & Rell', descriptionVi: 'Liên kết linh hồn giữa Mel và Rell.', descriptionEn: 'Soul link between Mel and Rell.' },
];
