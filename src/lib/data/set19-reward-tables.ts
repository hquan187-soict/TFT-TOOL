import type { PatchReleaseFile } from '@/types/tft';
import {
  applyPatchChanges,
  type ManualOverridesMap,
  type PatchableRewardTable,
} from '@/lib/data/patches/apply-patch-changes';
import releasesJson from '@/lib/data/patches/tft19-releases.json';
import manualOverridesJson from '@/lib/data/patches/tft19-manual-overrides.json';
import { augmentTextEn } from './set19-augment-rewards';

/** Snapshot transcribed from the Set 19 reward screenshots supplied by the user. */
export interface Set19RewardRow {
  label: string;
  chance?: string;
  rewards: string[];
}

export interface Set19RewardGroup {
  titleVi: string;
  subtitleVi?: string;
  rows: Set19RewardRow[];
}

export interface Set19RewardTable {
  id: 'hyperpop' | 'true-damage' | 'ionic-spark' | 'seraphine' | 'miss-fortune' | 'twisted-fate';
  titleVi: string;
  summaryVi: string;
  notesVi?: string[];
  groups: Set19RewardGroup[];
}

export interface Set19RewardPool {
  kind: 'champion' | 'emblem';
  total: number;
  members: readonly { name: string; copies?: number }[];
}

/** Hyperpop pools from the supplied screenshot; the five-champion pool also uses the TFT Flow Set 19 table. */
export const SET19_REWARD_POOLS: Readonly<Record<string, Set19RewardPool>> = {
  '2–3 bản sao của 1 trong 8 tướng': {
    kind: 'champion', total: 8,
    members: [
      { name: 'Elise', copies: 3 }, { name: 'Sett', copies: 3 },
      { name: 'Zoe', copies: 3 }, { name: 'Yunara', copies: 3 },
      { name: 'Renekton', copies: 2 }, { name: 'Illaoi', copies: 2 },
      { name: 'Lucian', copies: 2 }, { name: 'Karthus', copies: 2 },
    ],
  },
  '1 trong 5 tướng': {
    kind: 'champion', total: 5,
    members: [
      { name: 'Ahri' }, { name: 'Garen' }, { name: 'Xayah' },
      { name: 'Locke' }, { name: 'Shyvana' },
    ],
  },
  '1 trong 8 tướng': {
    kind: 'champion', total: 8,
    members: [
      { name: 'Dr. Mundo' }, { name: 'Miss Fortune' },
      { name: 'Nidalee' }, { name: 'Nunu & Willump' },
    ],
  },
  '1 trong 8 tướng ×2': {
    kind: 'champion', total: 8,
    members: [
      { name: 'Dr. Mundo' }, { name: 'Miss Fortune' },
      { name: 'Nidalee' }, { name: 'Nunu & Willump' },
    ],
  },
  '1 trong 5 ấn': {
    kind: 'emblem', total: 5,
    members: [
      { name: 'Arcanist' }, { name: 'Choreographer' },
      { name: 'Frontman' }, { name: 'Hitmaker' },
      { name: 'Swiftstriker' },
    ],
  },
};

// Local art only: Data Dragon has no icon for these reward tokens.
export const REWARD_ASSETS: readonly [RegExp, string][] = [
  [/^\d+(?:[.,]\d+)? vàng$/i, 'gold'],
  [/^\d+[–-]\d+ vàng$/i, 'gold'],
  [/^\d+ XP$/i, 'XP'],
  [/^(?:\d+ )?tướng 1 vàng/i, '1-cost'],
  [/^(?:\d+ )?tướng 2 vàng/i, '2-cost'],
  [/^(?:\d+ )?mảnh trang bị ngẫu nhiên/i, 'random-component'],
  [/^(?:\d+ )?lượt đổi cửa hàng$/i, 'shop-reroll'],
  [/^trứng vàng$/i, 'golden-egg'],
  [/^(?:\d+ )?ấn ngẫu nhiên$/i, 'random-emblem'],
  [/^trang bị mảnh thành phần ngẫu nhiên$/i, 'random-component'],
  [/^gói trang bị thành phần$/i, 'component-anvil'],
  [/^trang bị hoàn chỉnh ngẫu nhiên/i, 'completed-item-anvil'],
  [/^gói trang bị hoàn chỉnh$/i, 'completed-item-anvil-2'],
  [/^gói trang bị tạo tác$/i, 'artifact-anvil'],
  [/^trang bị ánh sáng ngẫu nhiên$/i, 'random-radiant-item'],
  [/^biểu tượng ngẫu nhiên$/i, 'random-emblem'],
  [/^trang bị linh thú ngẫu nhiên$/i, 'random-tactician-item'],
  [/^(?:\d+ )?tướng 3 vàng/i, '3-cost'],
  [/^(?:\d+ )?tướng 4 vàng/i, '4-cost'],
  [/^(?:\d+ )?tướng 5 vàng/i, '5-cost'],
  [/^(?:\d+ )?lượt làm mới cửa hàng$/i, 'shop-reroll'],
  [/^(?:\+?\d+ )?máu(?: linh thú| cho cả đội)?$/i, 'health'],
  [/^tạo tác ngẫu nhiên$/i, 'artifact-anvil'],
];


const row = (label: string, ...rewards: string[]): Set19RewardRow => ({ label, rewards });
const option = (chance: string, ...rewards: string[]): Set19RewardRow => ({ label: '', chance, rewards });

export const BASE_SET19_REWARD_TABLES: readonly Set19RewardTable[] = [
  {
    id: 'twisted-fate',
    titleVi: 'Phần thưởng Twisted Fate',
    summaryVi: 'Nội tại Wildcard Cortado: khi bắt đầu giao tranh, rút một lá bài cho mỗi tướng trong cửa hàng. Nếu đã làm mới cửa hàng ở vòng này, nhận phần thưởng.',
    notesVi: ['Phần thưởng bài đặc biệt được xét theo thứ tự từ trên xuống.', 'Tỷ lệ bài đặc biệt không nằm trong bảng tỷ lệ cấp độ (dưới 0,01%).'],
    groups: [
      { titleVi: 'Phần thưởng', rows: [
        row('1 hoặc 2 lá cùng giá', '1 / 1 / 100 vàng theo Twisted Fate 1 / 2 / 3 sao'),
        row('3 lá cùng giá', 'Tướng ngẫu nhiên'),
        row('4 lá cùng giá', 'Hộp Bí Ẩn'),
        row('5 lá cùng giá', 'Hộp Bí Ẩn Hoàng Gia'),
      ] },
      { titleVi: '5 lá cùng giá', subtitleVi: 'Nếu sở hữu 3–5 bản Twisted Fate, Twisted Fate không xuất hiện trong phần thưởng.', rows: [
        option('33%', 'Gói Trang Bị Hoàn Chỉnh', '12 vàng'),
        option('33%', 'Gói Trang Bị Thành Phần', '2 Twisted Fate', '5 vàng'),
        option('33%', 'Rương Trang Bị May Mắn', '10 vàng'),
      ] },
      { titleVi: '4 lá cùng giá', rows: [
        option('33%', '2 Tướng 4 vàng'), option('33%', '8 vàng'), option('33%', 'Trang bị mảnh thành phần ngẫu nhiên'),
      ] },
      { titleVi: '3 lá cùng giá', rows: [
        option('75%', 'Tướng 3 vàng'), option('20%', 'Tướng 4 vàng'), option('5%', 'Tướng 5 vàng'),
      ] },
      { titleVi: 'Bài đặc biệt', rows: [
        row("Nothin' But a Bunch of Jokers · 5 Twisted Fate", '3 Twisted Fate 3 sao'),
        row('Perfect 5 of a Kind · 5 bản sao cùng tướng', '9 bản sao của tướng đó', 'Trang bị hoàn chỉnh ngẫu nhiên'),
        row('Partner in Crime · 4 Graves trở lên', 'Graves', 'Ấn Beach Pop', 'Búa Rèn', 'Eternal Pact'),
        row('FOUR! · đúng 4 Jhin', '4 Kiếm B.F.', '4 lượt làm mới cửa hàng', '4 vàng'),
        row('Lucky 7s · 3 tướng 7 vàng liên tiếp', '40 vàng', 'Baron Nashor, Sona, Smeech hoặc Rakan; tính cả bản trùng'),
        row('Royal Flush · 5 tướng hoàng gia khác nhau', 'Vương Miện Chiến Thuật', 'Ashe, Viego, Qiyana, Wukong, Elise, Baron Nashor, Swain hoặc Mel'),
        row('fire started · đủ đội hình K/DA', 'Hellfire Hatchet', 'Búa Rèn', "Evelynn, Ahri, Akali K/DA và Kai'Sa"),
      ] },
      { titleVi: 'Tỷ lệ theo cấp', subtitleVi: 'Thứ tự: 5 lá / 4 lá / 3 lá / tối đa 2 lá cùng giá.', rows: [
        row('Cấp 3', '23,8% / 41,0% / 35,2% / 0%'),
        row('Cấp 4', '5,3% / 23,6% / 49,4% / 21,7%'),
        row('Cấp 5', '2,3% / 15,9% / 48,8% / 33,0%'),
        row('Cấp 6', '1,4% / 12,0% / 45,2% / 41,5%'),
        row('Cấp 7', '1,7% / 12,9% / 42,8% / 42,6%'),
        row('Cấp 8', '0,6% / 7,3% / 36,0% / 56,2%'),
        row('Cấp 9', '0,5% / 6,0% / 31,6% / 61,9%'),
        row('Cấp 10', '1,2% / 9,8% / 37,9% / 51,1%'),
        row('Cấp 11', '3,7% / 20,6% / 50,7% / 25,0%'),
      ] },
    ],
  },
  {
    id: 'hyperpop',
    titleVi: 'Phần thưởng Hyperpop',
    summaryVi: 'Tướng Hyperpop nhận Máu và Tốc Độ Đánh. Sau giao tranh người chơi, họ tạo 3/6/12/40 Phấn Khích theo cấp sao và thêm 1 cho mỗi lần tham gia hạ gục. Đạt mốc mới sẽ nhận thưởng.',
    notesVi: ['(2) 100 Máu, 10% Tốc Độ Đánh', '(3) 150 Máu, 15% Tốc Độ Đánh, 1,5× Phấn Khích', '(4) 200 Máu, 20% Tốc Độ Đánh, 2,5× Phấn Khích', '(5) 350 Máu, 33% Tốc Độ Đánh, 3× Phấn Khích'],
    groups: [{
      titleVi: 'Tổng Phấn Khích',
      rows: [
        row('5', '1 vàng'),
        row('15', 'Máy Sao Chép Tướng Tí Hon'),
        row('50', '2 vàng'),
        row('100', '3 vàng'),
        row('200', 'Máy Sao Chép Tướng Cỡ Nhỏ'),
        row('350', '2–3 bản sao của 1 trong 8 tướng'),
        row('450', '2 vàng', '2 Nam Châm Ma Thuật'),
        row('600', 'Máy Sao Chép Tướng Cỡ Nhỏ'),
        row('750', 'Trang bị mảnh thành phần ngẫu nhiên'),
        row('900', '9 vàng'),
        row('1.050', '1 trong 5 tướng'),
        row('1.300', '3 vàng', 'Gói Trang Bị Thành Phần'),
        row('1.600', '1 trong 5 tướng', '1 trong 8 tướng'),
        row('2.050', '2 trang bị mảnh thành phần ngẫu nhiên'),
        row('2.500', '1 trong 5 ấn'),
        row('2.900', '1 trong 8 tướng ×2'),
        row('3.350', 'Gói Trang Bị Tạo Tác'),
        row('4.100', '50 vàng'),
        row('4.800', '20 vàng', 'Vương Miện Chiến Thuật'),
        row('5.500', 'Gói Trang Bị Tạo Tác', 'Trang bị Ánh Sáng ngẫu nhiên', '50 vàng', 'Nam Châm Ma Thuật'),
        row('6.200', 'Chuyển tất cả trang bị thành Trang bị Ánh Sáng', '80 vàng', '2 Vương Miện Chiến Thuật'),
      ],
    }],
  },
  {
    id: 'true-damage',
    titleVi: 'Phần thưởng True Damage',
    summaryVi: 'Phe A nhận Bling khi thắng giao tranh người chơi; phe B nhận khi thua. Cứ mỗi 4 vòng, chọn đổi Bling lấy phần thưởng hoặc tiếp tục tích lũy. Lượng Bling quyết định bậc thưởng.',
    notesVi: [
      'Phe A: thắng nhận 15/20/30 Bling ở mốc (3)/(5)/Kim Cương; tướng địch gục nhận 2/4/10 Bling. Cả hạ gục do ai hạ cũng được tính.',
      'Phe B: thua nhận 24 Bling, tăng 4 mỗi trận thua; thắng mất 20% Bling và đưa chuỗi thua về 0.',
      'Chỉ chuỗi thua ở phe B bị xóa khi thắng; chuyển sang phe A vẫn giữ chuỗi. Các giá trị không tăng theo giai đoạn.',
      'Ảnh ghi các lựa chọn cùng bậc với xác suất hiển thị; tổng 33% ở bậc ba lựa chọn do làm tròn.',
    ],
    groups: [
      { titleVi: '0–29 Bling', subtitleVi: 'Giá trị ước tính: 1 vàng', rows: [option('50%', 'Nam Châm Ma Thuật'), option('50%', 'Búa Rèn')] },
      { titleVi: '30–59 Bling', subtitleVi: 'Giá trị ước tính: 2 vàng', rows: [option('33%', '2 vàng'), option('33%', 'Tướng 2 vàng'), option('33%', 'Qiyana')] },
      { titleVi: '60–99 Bling', subtitleVi: 'Giá trị ước tính: 5 vàng', rows: [option('33%', 'Tướng 2 vàng', 'Tướng 3 vàng'), option('33%', '5 vàng'), option('33%', 'Máy Sao Chép Tướng Cỡ Nhỏ')] },
      { titleVi: '100–149 Bling', subtitleVi: 'Giá trị ước tính: 8 vàng', rows: [option('25%', 'Trang bị mảnh thành phần ngẫu nhiên'), option('25%', '9 vàng'), option('25%', '3 Tướng 3 vàng'), option('25%', '3 vàng', '2 Tướng 3 vàng True Damage')] },
      { titleVi: '150–224 Bling', subtitleVi: 'Giá trị ước tính: 12 vàng', rows: [option('25%', '6 vàng', '2 Tướng 3 vàng'), option('25%', '6 vàng'), option('25%', 'Trang bị mảnh thành phần ngẫu nhiên', '4 vàng'), option('25%', 'Qiyana', 'Ekko', 'Trang bị mảnh thành phần ngẫu nhiên')] },
      { titleVi: '225–299 Bling', subtitleVi: 'Giá trị ước tính: 18 vàng', rows: [option('25%', '2 vàng', 'Biểu Tượng ngẫu nhiên'), option('25%', 'Trang bị mảnh thành phần ngẫu nhiên', 'Tướng 4 vàng', '4 vàng'), option('25%', '2 trang bị mảnh thành phần ngẫu nhiên'), option('25%', 'Trang bị mảnh thành phần ngẫu nhiên', '12 vàng')] },
      { titleVi: '300–399 Bling', subtitleVi: 'Giá trị ước tính: 26 vàng', rows: [option('25%', '2 trang bị mảnh thành phần ngẫu nhiên', '10 vàng'), option('25%', '2 Tướng 4 vàng', '1 vàng', 'Trang bị mảnh thành phần ngẫu nhiên'), option('25%', 'Trang bị hoàn chỉnh ngẫu nhiên', '10 vàng', 'Búa Rèn'), option('25%', 'Ấn True Damage', '2 vàng', 'Trang bị mảnh thành phần ngẫu nhiên')] },
      { titleVi: '400–499 Bling', subtitleVi: 'Giá trị ước tính: 40 vàng', rows: [option('20%', '4 trang bị mảnh thành phần ngẫu nhiên', '8 vàng'), option('20%', '2 Tướng 4 vàng', 'Rương Trang Bị May Mắn', 'Trang bị hoàn chỉnh ngẫu nhiên (gồm Ấn)'), option('20%', 'Xẻng Vàng', 'Chảo Vàng', '15 vàng'), option('20%', 'Ấn True Damage', '2 trang bị mảnh thành phần ngẫu nhiên', '2 Tướng 5 vàng'), option('20%', 'Gói Trang Bị Tạo Tác', 'Trang bị hoàn chỉnh ngẫu nhiên (gồm Ấn)', '4 vàng')] },
      { titleVi: '500–599 Bling', subtitleVi: 'Giá trị ước tính: 65 vàng', rows: [option('25%', '45 vàng', 'Rương Trang Bị Ánh Sáng May Mắn'), option('25%', 'Vương Miện Chiến Thuật', '10 vàng', 'Rương Trang Bị Ánh Sáng May Mắn'), option('25%', '2 Tướng 5 vàng', 'Rương Trang Bị Ánh Sáng May Mắn', 'Trang bị Ánh Sáng ngẫu nhiên', 'Búa Rèn'), option('25%', '8 vàng', 'Rương Trang Bị Ánh Sáng May Mắn')] },
      { titleVi: '600–799 Bling', subtitleVi: 'Giá trị ước tính: 100 vàng', rows: [option('25%', 'Vương Miện Chiến Thuật', '25 vàng', '2 Rương Trang Bị Ánh Sáng May Mắn', 'Nam Châm Ma Thuật'), option('25%', 'Tướng 5 vàng 2 sao', '10 vàng', 'Rương Trang Bị Ánh Sáng May Mắn', '3 trang bị hoàn chỉnh ngẫu nhiên', 'Nam Châm Ma Thuật'), option('25%', 'Bàn Tay Công Lý', 'Móng Vuốt Sterak Ánh Sáng', '20 vàng', 'Yasuo', 'Yone', 'Áo Choàng Thủy Ngân', '2 Nam Châm Ma Thuật'), option('25%', '30 vàng', '2 Gói Trang Bị Hoàn Chỉnh', 'Akali (True Damage)', 'Vô Cực Kiếm Ánh Sáng', 'Nam Châm Ma Thuật')] },
      { titleVi: '800–999 Bling', subtitleVi: 'Giá trị ước tính: 200 vàng', rows: [option('33%', 'Nunu & Willump', 'Găng Đấu Sĩ', 'Bùa Thăng Hoa', '2 Vương Miện Chiến Thuật', '2 Rương Trang Bị Ánh Sáng May Mắn', '50 vàng'), option('33%', '5 trang bị Ánh Sáng ngẫu nhiên', 'Nam Châm Hoàng Kim', '5 Nam Châm Ma Thuật', '30 vàng', 'Tướng 5 vàng 2 sao'), option('33%', 'Vi', 'Vô Cực Kiếm Ánh Sáng', 'Bàn Tay Công Lý Ánh Sáng', 'Áo Choàng Bóng Tối Ánh Sáng', 'Akali (True Damage)', '45 vàng', 'Vương Miện Chiến Thuật')] },
      { titleVi: '1000+ Bling', subtitleVi: 'Giá trị ước tính: 500 vàng', rows: [option('50%', '100 vàng', '8 Máy Sao Chép Tướng', '3 trang bị Ánh Sáng ngẫu nhiên', 'Trang bị Linh Thú ngẫu nhiên'), option('50%', 'Tướng 5 vàng 3 sao', 'Trang bị Linh Thú ngẫu nhiên', 'Bùa Xanh Ánh Sáng')] },
    ],
  },
  {
    id: 'ionic-spark',
    titleVi: 'Phần thưởng Ionic Spark',
    summaryVi: 'Người hâm mộ cổ vũ thành viên Ionic Spark bằng quà mỗi 4 giây. Thành viên nhận thêm Máu. Ở mốc (7), sau mỗi 2 giao tranh người chơi, nhận vàng và 1 vật phẩm tiêu thụ.',
    notesVi: ['(3) 100 Máu; lá thư hồi 2% Máu và cho 7% Tốc Độ Đánh', '(5) 225 Máu; quà cá nhân hóa cho 22% Sức Mạnh Công Kích hoặc Sức Mạnh Phép Thuật', '(7) 400 Máu; mỗi 2 giao tranh người chơi nhận một gói', '(10) Người hâm mộ tràn lên sân khấu', 'Ảnh cho biết mỗi trong 4 gói xuất hiện một lần theo thứ tự ngẫu nhiên; hết vòng thì bắt đầu lại.'],
    groups: [{ titleVi: 'Gói giao sau mỗi 2 giao tranh', rows: [row('Có trong mọi gói', '5 vàng'), row('Một trong số này, tùy gói', 'Energetic Charm', 'Passion Charm', 'Joyous Charm', 'Fearless Charm')] }],
  },
  {
    id: 'seraphine',
    titleVi: 'Quà của Seraphine',
    summaryVi: 'Sau giao tranh, Seraphine thu hút người theo dõi và tặng một tướng. Nâng một tướng khác nhau lên 3 sao để mở phần thưởng Tân Binh; nâng bốn tướng khác nhau lên 3 sao để mở Siêu Sao.',
    notesVi: [
      'Quỹ tăng sau mỗi giao tranh người chơi khi Seraphine ở trên sân. Giá tướng được trừ khỏi quỹ sau khi tặng.',
      '75% thử chọn tướng đang trên sân, rồi đến hàng chờ nếu không đủ điều kiện; các tướng trong lựa chọn phải đáp ứng quỹ và giới hạn bản sao.',
      'Nếu không tìm được ứng viên, chọn ngẫu nhiên tướng bạn chưa có. Tướng đã nhận không xuất hiện lại trong 2 lần tặng tiếp theo.',
      'Trước giai đoạn 3, quỹ không đủ nên lần nào cũng nhận tướng 1 vàng chưa có.',
    ],
    groups: [
      { titleVi: 'Số tiền cộng vào quỹ', rows: [row('Giai đoạn 2', '+1'), row('Giai đoạn 3', '+1,5'), row('Giai đoạn 4', '+2'), row('Giai đoạn 5', '+2,5'), row('Giai đoạn 6', '+3'), row('Giai đoạn 7 trở đi', '+3')] },
      { titleVi: 'Giá và điều kiện theo mức vàng', subtitleVi: 'Số bản sao: 1 sao tính 1, 2 sao tính 3, 3 sao tính 9.', rows: [
        row('1 vàng', 'Từ sân đấu: trừ 1,5; loại khi có 7+ bản', 'Ngẫu nhiên: trừ 1; quỹ luôn đủ'),
        row('2 vàng', 'Từ sân đấu: trừ 3; loại khi có 7+ bản', 'Ngẫu nhiên: trừ 2; cần quỹ 4+'),
        row('3 vàng', 'Từ sân đấu: trừ 4; loại khi có 7+ bản', 'Ngẫu nhiên: trừ 3; cần quỹ 6+'),
        row('4 vàng', 'Từ sân đấu: trừ 5; loại khi có 2+ bản', 'Ngẫu nhiên: trừ 4; cần quỹ 8+'),
        row('5 vàng', 'Từ sân đấu: trừ 6; loại khi có 2+ bản', 'Ngẫu nhiên: trừ 5; cần quỹ 10+'),
      ] },
      { titleVi: 'Thưởng khi nâng 3 sao', rows: [option('100%', 'Tân Binh · 1 tướng khác nhau lên 3 sao', 'Máy Sao Chép Tướng Cỡ Nhỏ'), option('100%', 'Siêu Sao · 4 tướng khác nhau lên 3 sao', 'Gói Trang Bị Thành Phần', '5 vàng')] },
    ],
  },
  {
    id: 'miss-fortune',
    titleVi: 'Phần thưởng Miss Fortune',
    summaryVi: '8-Bit ghi nhận sát thương đội gây ra; sát thương của Miss Fortune được tính gấp ba. Khi vượt mốc điểm cao, nhận một phần thưởng.',
    groups: [{ titleVi: 'Điểm cao', rows: [
      row('50.000', '4 vàng'),
      row('80.000', 'Máy Sao Chép Tướng Cỡ Nhỏ', '4 vàng'),
      row('125.000', 'Tướng 5 vàng', 'Tướng 4 vàng'),
      row('175.000', 'Găng Đạo Tặc'),
      row('275.000', 'Trang bị hoàn chỉnh ngẫu nhiên', '2 Búa Rèn'),
      row('500.000', 'Gói Trang Bị Tạo Tác'),
      row('700.000', 'Ngọn Giáo Shojin Ánh Sáng', 'Vô Cực Kiếm Ánh Sáng', 'Kiếm Tử Thần Ánh Sáng', 'Nam Châm Hoàng Kim'),
      row('1.000.000', '9 Máy Sao Chép Tướng'),
    ] }],
  },
];

const REWARD_TEXT_EN: Record<string, string> = {
  "Phần thưởng": "Rewards",
  "Nội tại Wildcard Cortado: khi bắt đầu giao tranh, rút một lá bài cho mỗi tướng trong cửa hàng. Nếu đã làm mới cửa hàng ở vòng này, nhận phần thưởng.": "Wildcard Cortado passive: At combat start, draw one card per champion in the shop. Gain a reward if you refreshed the shop this round.",
  "Phần thưởng bài đặc biệt được xét theo thứ tự từ trên xuống.": "Special hands are evaluated from top to bottom.",
  "Tỷ lệ bài đặc biệt không nằm trong bảng tỷ lệ cấp độ (dưới 0,01%).": "Special hands are excluded from the level odds table (below 0.01%).",
  "Nếu sở hữu 3–5 bản Twisted Fate, Twisted Fate không xuất hiện trong phần thưởng.": "If you own 3–5 copies of Twisted Fate, he does not appear in the reward.",
  "1 / 1 / 100 vàng theo Twisted Fate 1 / 2 / 3 sao": "1 / 1 / 100 gold based on Twisted Fate at 1 / 2 / 3 stars",
  "Tướng ngẫu nhiên": "Random champion",
  "Hộp Bí Ẩn": "Mystery Box",
  "Hộp Bí Ẩn Hoàng Gia": "Royal Mystery Box",
  "Bài đặc biệt": "Special hands",
  "5 bản sao cùng tướng": "5 copies of the same champion",
  "9 bản sao của tướng đó": "9 copies of that champion",
  "4 Graves trở lên": "4 or more copies of Graves",
  "đúng 4 Jhin": "exactly 4 copies of Jhin",
  "3 tướng 7 vàng liên tiếp": "3 consecutive 7-cost champions",
  "Baron Nashor, Sona, Smeech hoặc Rakan; tính cả bản trùng": "Baron Nashor, Sona, Smeech, or Rakan, including duplicates",
  "5 tướng hoàng gia khác nhau": "5 different royal champions",
  "đủ đội hình K/DA": "all K/DA champions",
  "Tỷ lệ theo cấp": "Odds by level",
  "Thứ tự: 5 lá / 4 lá / 3 lá / tối đa 2 lá cùng giá.": "Order: 5 / 4 / 3 / up to 2 cards of the same cost.",
  "Tướng Hyperpop nhận Máu và Tốc Độ Đánh. Sau giao tranh người chơi, họ tạo 3/6/12/40 Phấn Khích theo cấp sao và thêm 1 cho mỗi lần tham gia hạ gục. Đạt mốc mới sẽ nhận thưởng.": "Hyperpop champions gain Health and Attack Speed. After player combat, they generate 3/6/12/40 Hype based on star level plus 1 per takedown. Each new Hype milestone grants a reward.",
  "Tổng Phấn Khích": "Total Hype",
  "2–3 bản sao của 1 trong 8 tướng": "2–3 copies of 1 of 8 champions",
  "1 trong 5 tướng": "1 of 5 champions",
  "1 trong 8 tướng": "1 of 8 champions",
  "1 trong 8 tướng ×2": "1 of 8 champions ×2",
  "1 trong 5 ấn": "1 of 5 Emblems",
  "Chuyển tất cả trang bị thành Trang bị Ánh Sáng": "Convert all items to Radiant items",
  "Phe A nhận Bling khi thắng giao tranh người chơi; phe B nhận khi thua. Cứ mỗi 4 vòng, chọn đổi Bling lấy phần thưởng hoặc tiếp tục tích lũy. Lượng Bling quyết định bậc thưởng.": "Side A earns Bling from wins. Side B earns it from losses. Every four rounds, cash out or save your Bling. Bling determines the reward tier.",
  "Phe A: thắng nhận 15/20/30 Bling ở mốc (3)/(5)/Kim Cương; tướng địch gục nhận 2/4/10 Bling. Cả hạ gục do ai hạ cũng được tính.": "Side A: Wins grant 15/20/30 Bling at the 3/5/Prismatic tiers. Each enemy takedown grants 2/4/10 Bling, regardless of who scores it.",
  "Phe B: thua nhận 24 Bling, tăng 4 mỗi trận thua; thắng mất 20% Bling và đưa chuỗi thua về 0.": "Side B: Losses grant 24 Bling, increasing by 4 per loss. Winning costs 20% of your Bling and resets the loss streak.",
  "Chỉ chuỗi thua ở phe B bị xóa khi thắng; chuyển sang phe A vẫn giữ chuỗi. Các giá trị không tăng theo giai đoạn.": "Only a Side B win resets the loss streak. Switching to Side A preserves it. Values do not scale with stage.",
  "Ảnh ghi các lựa chọn cùng bậc với xác suất hiển thị; tổng 33% ở bậc ba lựa chọn do làm tròn.": "The source shows the displayed odds for each option. In tiers with three options, the displayed 33% values are rounded.",
  "Trang bị hoàn chỉnh ngẫu nhiên (gồm Ấn)": "Random completed item (including Emblems)",
  "Người hâm mộ cổ vũ thành viên Ionic Spark bằng quà mỗi 4 giây. Thành viên nhận thêm Máu. Ở mốc (7), sau mỗi 2 giao tranh người chơi, nhận vàng và 1 vật phẩm tiêu thụ.": "Fans send Ionic Spark champions gifts every 4 seconds. These champions gain Health. At (7), gain gold and a consumable every 2 player combats.",
  "(3) 100 Máu; lá thư hồi 2% Máu và cho 7% Tốc Độ Đánh": "(3) 100 Health. Letters restore 2% Health and grant 7% Attack Speed.",
  "(5) 225 Máu; quà cá nhân hóa cho 25% Sức Mạnh Công Kích hoặc Sức Mạnh Phép Thuật": "(5) 225 Health. Personalized gifts grant 25% Attack Damage or Ability Power.",
  "(5) 225 Máu; quà cá nhân hóa cho 22% Sức Mạnh Công Kích hoặc Sức Mạnh Phép Thuật": "(5) 225 Health. Personalized gifts grant 22% Attack Damage or Ability Power.",
  "1 Tướng 4 vàng + 1 Tướng 3 vàng": "1 4-cost + 1 3-cost",
  "(7) 400 Máu; mỗi 2 giao tranh người chơi nhận một gói": "(7) 400 Health. Receive a bundle every 2 player combats.",
  "(10) Người hâm mộ tràn lên sân khấu": "(10) Fans rush the stage.",
  "Ảnh cho biết mỗi trong 4 gói xuất hiện một lần theo thứ tự ngẫu nhiên; hết vòng thì bắt đầu lại.": "All four bundles appear once in random order before the cycle repeats.",
  "Gói giao sau mỗi 2 giao tranh": "Bundle every 2 player combats",
  "Có trong mọi gói": "In every bundle",
  "Một trong số này, tùy gói": "One of these, depending on the bundle",
  "Quà của Seraphine": "Seraphine's Gifts",
  "Sau giao tranh, Seraphine thu hút người theo dõi và tặng một tướng. Nâng một tướng khác nhau lên 3 sao để mở phần thưởng Tân Binh; nâng bốn tướng khác nhau lên 3 sao để mở Siêu Sao.": "After combat, Seraphine gains followers and gifts a champion. Three-star one champion to unlock Rising Star, or four different champions to unlock Superstar.",
  "Quỹ tăng sau mỗi giao tranh người chơi khi Seraphine ở trên sân. Giá tướng được trừ khỏi quỹ sau khi tặng.": "The budget increases after each player combat with Seraphine on the board. The gift's cost is deducted from the budget.",
  "75% thử chọn tướng đang trên sân, rồi đến hàng chờ nếu không đủ điều kiện; các tướng trong lựa chọn phải đáp ứng quỹ và giới hạn bản sao.": "There is a 75% chance to look for an eligible champion on the board first, then on the bench. The budget and copy limits apply.",
  "Nếu không tìm được ứng viên, chọn ngẫu nhiên tướng bạn chưa có. Tướng đã nhận không xuất hiện lại trong 2 lần tặng tiếp theo.": "If no candidate qualifies, you receive a random unowned champion. A gifted champion is excluded from the next two gifts.",
  "Trước giai đoạn 3, quỹ không đủ nên lần nào cũng nhận tướng 1 vàng chưa có.": "Before stage 3, the budget is too low, so every gift is an unowned 1-cost champion.",
  "Số tiền cộng vào quỹ": "Budget gain",
  "Giá và điều kiện theo mức vàng": "Cost and eligibility by champion tier",
  "Số bản sao: 1 sao tính 1, 2 sao tính 3, 3 sao tính 9.": "A 1-, 2-, or 3-star champion counts as 1, 3, or 9 copies.",
  "Thưởng khi nâng 3 sao": "Three-star rewards",
  "Tân Binh · 1 tướng khác nhau lên 3 sao": "Rising Star · 1 three-star champion",
  "Siêu Sao · 4 tướng khác nhau lên 3 sao": "Superstar · 4 different three-star champions",
  "8-Bit ghi nhận sát thương đội gây ra; sát thương của Miss Fortune được tính gấp ba. Khi vượt mốc điểm cao, nhận một phần thưởng.": "8-Bit tracks your team's damage, counting Miss Fortune's damage three times. Beating a high score grants a reward.",
  "Điểm cao": "High score"
};

export function rewardTextEn(text: string): string {
  if (REWARD_TEXT_EN[text]) return REWARD_TEXT_EN[text];
  if (text.includes(' · ')) return text.split(' · ').map(rewardTextEn).join(' · ');
  return augmentTextEn(text
    .replace(/Phần thưởng (.+)/i, '$1 Rewards')
    .replace(/(\d+) lá cùng giá/gi, '$1 cards of the same cost')
    .replace(/^1 hoặc 2 cards/i, '1 or 2 cards')
    .replace(/Cấp (\d+)/gi, 'Level $1')
    .replace(/Giá trị ước tính:/gi, 'Estimated value:')
    .replace(/([0-9]),([0-9])× Phấn Khích/g, '$1.$2× Hype')
    .replace(/(\d+)× Phấn Khích/g, '$1× Hype')
    .replace(/Trang bị mảnh thành phần ngẫu nhiên/gi, 'random component')
    .replace(/Biểu Tượng ngẫu nhiên/gi, 'random Emblem')
    .replace(/Trang bị Linh Thú ngẫu nhiên/gi, 'random Tactician item')
    .replace(/Rương Trang Bị Ánh Sáng May Mắn/gi, 'Radiant Lucky Item Chest')
    .replace(/Nam Châm Ma Thuật/gi, 'Item Remover')
    .replace(/Nam Châm Hoàng Kim/gi, 'Golden Item Remover')
    .replace(/Ấn (Beach Pop|True Damage)/gi, '$1 Emblem')
    .replace(/Kiếm B\.F\./gi, 'B.F. Sword')
    .replace(/lượt làm mới cửa hàng/gi, 'shop rerolls')
    .replace(/, hoặc | hoặc /gi, ', or ')
    .replace(/ và Kai'Sa/g, ", and Kai'Sa")
    .replace(/Giai đoạn 7 trở đi/gi, 'Stage 7 onward')
    .replace(/Từ sân đấu: trừ ([\d,]+); loại khi có (\d+)\+ bản/gi, (_, cost: string, owned: string) => `Board: costs ${cost.replace(',', '.')}. Excluded at ${owned}+ copies.`)
    .replace(/Ngẫu nhiên: trừ 1; quỹ luôn đủ/gi, 'Random: costs 1. No minimum budget.')
    .replace(/Ngẫu nhiên: trừ (\d+); cần quỹ (\d+)\+/gi, 'Random: costs $1. Requires budget $2+.'));
}

function buildPatchedRewardTables(): Set19RewardTable[] {
  const releaseFile = releasesJson as PatchReleaseFile;
  const manualOverrides = manualOverridesJson as unknown as ManualOverridesMap;
  const { data } = applyPatchChanges(
    {
      rewardTables: BASE_SET19_REWARD_TABLES as unknown as PatchableRewardTable[],
    },
    releaseFile.releases,
    manualOverrides
  );
  const patched = (data.rewardTables ?? []) as unknown as Set19RewardTable[];
  const ionicTraitChange = releaseFile.releases
    .flatMap((r) => r.changes)
    .find(
      (c) =>
        c.entityId === 'TFT19_IonicSpark' &&
        /5-piece/i.test(c.statLabelEn) &&
        c.before === '22%' &&
        c.after === '25%'
    );
  if (ionicTraitChange) {
    const ionicTable = patched.find((t) => t.id === 'ionic-spark');
    if (ionicTable?.notesVi) {
      ionicTable.notesVi = ionicTable.notesVi.map((note) =>
        note.replace(/22%/g, '25%')
      );
    }
  }
  return patched;
}

export const SET19_REWARD_TABLES: readonly Set19RewardTable[] = buildPatchedRewardTables();
