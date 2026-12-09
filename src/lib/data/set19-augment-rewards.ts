/** Set 19 augment loot snapshot transcribed from user-supplied screenshots. Percentages are the displayed rounded values. */
export interface AugmentRewardRow { chance?: string; rewards: string[]; label: string; labelEn?: string }
export interface AugmentRewardGroup { titleVi: string; titleEn?: string; subtitleVi?: string; subtitleEn?: string; rows: AugmentRewardRow[] }
export interface Set19AugmentReward {
  id: string; ddIds: string[]; live?: boolean; titleEn: string; titleVi: string; descriptionVi: string; descriptionEn?: string;
  notesVi?: string[]; notesEn?: string[]; groups: AugmentRewardGroup[];
}
/** Translate the compact Vietnamese reward vocabulary used by this screenshot snapshot. */
export function augmentTextEn(text: string): string {
  const phrases: [RegExp, string][] = [
    [/không pháp sư/gi, 'non-caster'], [/không chống chịu/gi, 'non-tank'], [/Số quà trung bình/gi, 'Average drops'], [/Mỗi mặt xúc xắc/gi, 'Each die face'], [/Các gói trong ảnh/gi, 'Bundles shown'], [/Vật phẩm tiêu thụ/gi, 'Consumables'], [/Tướng có thể nhận/gi, 'Possible champions'], [/Gói khi nở/gi, 'Hatch rewards'], [/Mỗi nấm/gi, 'Per mushroom'], [/Số nấm khổng lồ/gi, 'Giant mushrooms'], [/(\d+) lượt đổi cửa hàng/gi, '$1 Shop rerolls'], [/Đổi cửa hàng/gi, 'Shop refreshes'], [/Tăng Máu/gi, 'Health Boost'], [/Rương (\d+) sát thương/gi, 'Chest at $1 damage'], [/Mốc (\d+) vàng/gi, '$1-gold threshold'], [/Nâng tướng/gi, 'Upgrade a champion'], [/Giai đoạn (\d+) · thường/gi, 'Stage $1 · Standard'], [/Giai đoạn (\d+) · giá trị/gi, 'Stage $1 · value'], [/Giai đoạn (\d+)\+/gi, 'Stage $1+'], [/Giai đoạn (\d+)/gi, 'Stage $1'],
    [/Máy Sao Chép Tướng Cỡ Nhỏ/gi, 'Lesser Champion Duplicator'], [/Máy Sao Chép Tướng Tí Hon/gi, 'Tiny Champion Duplicator'], [/Máy Sao Chép Tướng/gi, 'Champion Duplicator'],
    [/Gói Trang Bị Thành Phần/gi, 'Component Anvil'], [/Gói Trang Bị Hoàn Chỉnh/gi, 'Completed Item Anvil'], [/Gói Trang Bị Tạo Tác/gi, 'Artifact Anvil'], [/Rương Trang Bị May Mắn Ánh Sáng/gi, 'Radiant Lucky Item Chest'], [/Rương Trang Bị May Mắn/gi, 'Lucky Item Chest'],
    [/Nâng Cấp Tuyệt Phẩm/gi, 'Masterwork Upgrade'], [/Găng Đạo Tặc Ánh Sáng/gi, "Radiant Thief's Gloves"], [/Găng Đạo Tặc/gi, "Thief's Gloves"], [/Vương Miện Chiến Thuật/gi, 'Tactician’s Crown'], [/Áo Choàng Chiến Thuật/gi, 'Tactician’s Cape'],
    [/Trang bị hoàn chỉnh ngẫu nhiên/gi, 'random completed item'], [/mảnh trang bị ngẫu nhiên/gi, 'random component'], [/Trang bị Ánh Sáng ngẫu nhiên/gi, 'random Radiant item'], [/trang bị Ánh Sáng ngẫu nhiên/gi, 'random Radiant item'], [/Tạo Tác ngẫu nhiên/gi, 'random Artifact'], [/Ấn ngẫu nhiên/gi, 'random Emblem'], [/Búa Rèn/gi, 'Reforger'], [/Trứng Vàng/gi, 'Golden Egg'],
    [/Vô Cực Kiếm/gi, 'Infinity Edge'], [/Vô Cực Lực/gi, 'Infinity Force'], [/Nghịch Lý Zhonya/gi, "Zhonya's Paradox"], [/Găng Bảo Thạch/gi, 'Jeweled Gauntlet'], [/Chùy Phản Kích/gi, "Striker's Flail"], [/Bàn Tay Công Lý/gi, 'Hand of Justice'], [/Áo Choàng Thủy Ngân/gi, 'Quicksilver'], [/Xẻng Vàng/gi, 'Golden Spatula'], [/Chảo Vàng/gi, 'Golden Frying Pan'],
    [/\+160 Máu cho cả đội/gi, '+160 Team Health'], [/\+250 Máu cho cả đội/gi, '+250 Team Health'], [/Kim cương/gi, 'Prismatic'], [/Hồi Năng Lượng/gi, 'Mana Regeneration'], [/Giáp và Kháng Phép/gi, 'Armor and Magic Resist'], [/Sức Mạnh Phép Thuật/gi, 'Ability Power'], [/Sức Mạnh Công Kích/gi, 'Attack Damage'], [/Tốc Độ Đánh/gi, 'Attack Speed'], [/\+10 Giáp/gi, '+10 Armor'], [/\+10 Kháng Phép/gi, '+10 Magic Resist'], [/\+1 hồi năng lượng/gi, '+1 Mana Regeneration'], [/Máu Linh Thú/gi, 'Tactician Health'], [/Khổng lồ:/gi, 'Giant:'], [/\b(\d+) nấm\b/gi, '$1 mushrooms'], [/Giai đoạn 5\+ · giá trị/gi, 'Stage 5+ · value'], [/(\d+) tộc\/hệ/gi, '$1 traits'], [/tối đa/gi, 'up to'], [/nếu trúng/gi, 'if successful'],
  ];
  const phraseTranslated = phrases.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
  return phraseTranslated.replace(/(\d+)\s*tướng\s*(\d+)\s*vàng/gi, '$1 $2-cost champion')
    .replace(/tướng\s*(\d+)\s*vàng/gi, '$1-cost champion')
    .replace(/(\d+)\s*tướng/gi, '$1 champions')
    .replace(/tướng/gi, 'champion')
    .replace(/(\d+)\s*vàng/gi, '$1 gold')
    .replace(/\bvàng\b/gi, 'gold')
    .replace(/(\d+)\s*Máu/gi, '$1 Health')
    .replace(/(\d+)\s*XP/gi, '$1 XP')
    .replace(/(\d+)\s*sao/gi, '$1-star')
    .replace(/(\d+)\s*%/g, '$1%')
    .replace(/(\d+)-(\d+)\s*vàng/gi, '$1–$2 gold')
    .replace(/giai đoạn\s*(\d+)/gi, 'Stage $1')
    .replace(/sao\b/gi, 'star')
    .replace(/\blượt\b/gi, 'rounds')
    .replace(/\bnhận\b/gi, 'gain')
    .replace(/\bngẫu nhiên\b/gi, 'random')
    .replace(/\btướng\b/gi, 'champion')
    .replace(/\bvàng\b/gi, 'gold')
    .replace(/\bMáu\b/gi, 'Health')
    .replace(/\bXP\b/gi, 'XP')
    .replace(/\b(\d+)\s*gold\b/gi, '$1 gold')
    .replace(/\bBạc\b/gi, 'Silver').replace(/\bKim cương\b/gi, 'Prismatic')
    .replace(/\bƯu tiên:/gi, 'Priority:').replace(/\bchống chịu\b/gi, 'tank').replace(/\bpháp sư\b/gi, 'AP carry')
    .replace(/\bphép\b/gi, 'magic').replace(/\bvật lý\b/gi, 'physical').replace(/\bhỗn hợp\b/gi, 'hybrid')
    .replace(/\bThường\b/gi, 'Standard').replace(/\bKhổng lồ\b/gi, 'Giant').replace(/\bhoặc\b/gi, 'or')
    .replace(/\bđồng xác suất\b/gi, 'equal odds').replace(/\bđồng\b/gi, 'equal').replace(/\bxác suất\b/gi, 'odds')
    .replace(/\bquà đặc biệt\b/gi, 'Special reward').replace(/\bquà\b/gi, 'reward').replace(/\bgói\b/gi, 'bundle')
    .replace(/\btrừ\b/gi, 'excluding').replace(/\bmỗi\b/gi, 'each').replace(/\bđầu\b/gi, 'start')
    .replace(/\bnếu\b/gi, 'if').replace(/\btrúng\b/gi, 'successful').replace(/\btheo\b/gi, 'based on')
    .replace(/Ưu tiên:/gi, 'Priority:').replace(/pháp sư/gi, 'AP carry').replace(/vật lý/gi, 'physical').replace(/tộc\/hệ/gi, 'traits')
    .replace(/giá trị/gi, 'value').replace(/đồng xác suất/gi, 'equal odds').replace(/đồng/gi, 'equal')
    .replace(/mảnh trang bị/gi, 'component').replace(/thành phần/gi, 'component').replace(/trừ/gi, 'excluding').replace(/vòng/gi, 'round')
    .replace(/Giai đoạn/gi, 'Stage').replace(/thường/gi, 'standard').replace(/trang bị/gi, 'item')
    .replace(/\bNấm\b/gi, 'Mushrooms').replace(/\bnấm\b/gi, 'mushrooms').replace(/\s+/g, ' ').trim();
}
export const SET19_AUGMENT_ENGLISH: Record<string, { description: string; notes?: string[] }> = {
  'slightly-magic-roll': { description: 'Roll one die and receive a reward based on the result.' },
  'cheat-code': { description: 'At the start of each stage, get a new action sequence. Complete it in order on your first try to claim the reward.', notes: ['Buying a champion, buying XP, refreshing the shop, or selling out of order resets the sequence. At level 10, the Buy XP step counts as complete.'] },
  'stats-on-stats': { description: 'Gain 2 (Silver) or 3 (Gold) stat-boosting consumables now and every 5 rounds.', notes: ['Initially, the six types are equally likely, with at most two of each. Later rewards favor items suited to the holder’s role.'] },
  'bundle-o-shrooms': { description: 'Gain 11 mushrooms. Each mushroom grants a shop refresh, XP, or Tactician Health.', notes: ['Each mushroom has a 5% chance to be Giant, up to two, and grants double rewards.'] },
  'reunion-show': { description: 'Gain champions sharing a trait, worth 10 gold (Silver) or 16 gold (Gold).', notes: ['If the selected trait does not have enough champions for the bundle, another trait is chosen. Actual odds may vary by a few percentage points.'] },
  expedition: { description: 'Lose the rightmost bench champion each round. Claim the reward after losing champions worth 33 gold in total.' },
  warpath: { description: 'Gain a 2-star 2-cost champion. Deal 80 damage to enemy Tacticians to open the chest.' },
  'magic-roll': { description: 'Roll three dice and receive rewards based on the total and special rolls.' },
  'frontline-foundation': { description: 'Gain a 2-star 1-cost tank and their matching Emblem.' },
  'backline-blueprint': { description: 'Gain a 3-cost non-tank and their matching Emblem.' },
  'booster-pack': { description: 'Gain a random champion bundle worth 12 gold at 2-1, 18 gold at 3-2, and 26 gold at 4-2.', notes: ['Each bundle guarantees at least one champion of the corresponding 3-, 4-, or 5-cost.'] },
  'high-rolling': { description: 'Renegade takedowns can drop rewards; their chance and value increase with critical strikes.', notes: ['The first drop takes 1–6 progress on average (3.5). Later drops average every 7.51 progress, up to 15.91.', 'At value 7 or higher, a component may also drop; limited to two components per game.'] },
  'star-power': { description: 'Upgrade a K/DA champion to 2 stars to gain another K/DA champion. Gain Lillia and Neeko immediately.', notes: ['This table assumes no copy or 3-star limits. Akali K/DA and Evelynn must be unlocked to appear.'] },
  'the-golden-egg': { description: 'The egg hatches after 11 rounds. Player-combat wins reduce the timer by one round.' },
  'expected-unexpectedness': { description: 'Roll three dice now and at the start of the next two stages to earn rewards based on the total.' },
  'call-to-chaos': { description: 'Randomly receive one of nine rewards.' },
  'hard-commit': { description: 'Gain a random Emblem. At the start of each stage, gain a champion sharing its trait with a cost matching the stage (up to 5), plus gold equal to the stage.', notes: ['Only Emblems with champions costing 1–5 gold can appear. If no champion of the exact cost is available, gain the nearest lower-cost champion.', 'The champion list should come from current Set 19 data; it is not fixed to the screenshot.'] },
  'trait-ladder': { description: 'Gain a random Emblem, then activate increasing trait breakpoints to earn rewards.' },
  'booster-box': { description: 'Gain a champion bundle now and at the start of the next two stages. At least one of the three bundles contains a holographic champion.', notes: ['The holographic guarantee applies to one randomly selected bundle.', 'Some rows in the original screenshot were too small to verify; only readable rows are shown.'] },
  'unearthed-treasure': { description: 'After player combat, each unique Beach Pop champion empowered by an instrument has a chance to dig up a reward.', notes: ['Each champion has a 40% chance. With one empowered champion, a reward is guaranteed; with two or more, one champion is excluded from the roll.'] },
};
const r = (chance: string, ...rewards: string[]): AugmentRewardRow => ({ label: '', chance, rewards });
const g = (titleVi: string, rows: AugmentRewardRow[], subtitleVi?: string): AugmentRewardGroup => ({ titleVi, rows, subtitleVi });
const fixed = (titleVi: string, ...rewards: string[]): AugmentRewardGroup => g(titleVi, [{ label: '', rewards }]);
export const SET19_AUGMENT_REWARDS: readonly Set19AugmentReward[] = [
  { id:'slightly-magic-roll', ddIds: ['DA_SlightlyMagicRoll'], titleEn:'Slightly Magic Roll', titleVi:'Lăn Xúc Xắc', descriptionVi:'Tung 1 xúc xắc; nhận phần thưởng theo kết quả.', groups:[g('Mỗi mặt xúc xắc',[
    r('17%','10 vàng'),r('17%','3 vàng','Tướng 2 vàng 2 sao'),r('17%','Trang bị hoàn chỉnh ngẫu nhiên','Búa Rèn'),
    r('17%','+160 Máu cho cả đội'),r('17%','Ấn ngẫu nhiên'),r('17%','6 lượt đổi cửa hàng')])]},
  { id:'cheat-code', ddIds: ['DA_CheatCode', 'DA_CheatCodeGold', 'DA_CheatCodePrismatic'], titleEn:'Cheat Code', titleVi:'Mã gian lận', descriptionVi:'Đầu mỗi giai đoạn nhận một chuỗi thao tác mới; hoàn thành đúng thứ tự lần đầu để lấy quà.', notesVi:['Mua tướng, mua XP, đổi cửa hàng hoặc bán sai thứ tự sẽ đặt lại chuỗi. Khi cấp 10, bước mua XP được tính hoàn thành.'], groups:[
    g('Giai đoạn 2',[{label:'Bạc',rewards:['1 mảnh trang bị ngẫu nhiên']},{label:'Vàng',rewards:['1 mảnh trang bị ngẫu nhiên','3 vàng']},{label:'Kim cương',rewards:['1 mảnh trang bị ngẫu nhiên','6 vàng']}]),
    g('Giai đoạn 3',[{label:'Bạc',rewards:['4 vàng','2 tướng 3 vàng']},{label:'Vàng',rewards:['3 vàng','3 tướng 3 vàng']},{label:'Kim cương',rewards:['3 tướng 3 vàng','6 vàng']}]),
    g('Giai đoạn 4',[{label:'Bạc',rewards:['5 vàng','2 tướng 4 vàng']},{label:'Vàng',rewards:['4 vàng','3 tướng 4 vàng']},{label:'Kim cương',rewards:['5 tướng 4 vàng']}]),
    g('Giai đoạn 5',[{label:'Bạc',rewards:['12 vàng','2 tướng 5 vàng']},{label:'Vàng',rewards:['10 vàng','3 tướng 5 vàng']},{label:'Kim cương',rewards:['10 vàng','4 tướng 5 vàng']}]),
    ...[6,7,8].map(stage=>g(`Giai đoạn ${stage}`,[{label:'Bạc',rewards:['20 vàng']},{label:'Vàng',rewards:['23 vàng']},{label:'Kim cương',rewards:['28 vàng']}]))
  ]},
  { id:'stats-on-stats', ddIds: ['DA_StatsOnStats', 'DA_StatsOnStatsII'], titleEn:'Stats On Stats', titleVi:'Chỉ Số Chồng Chỉ Số', descriptionVi:'Nhận 2 (bậc bạc) hoặc 3 (bậc vàng) vật phẩm tăng chỉ số ngay và mỗi 5 vòng.', notesVi:['Ban đầu chia đều 6 loại, tối đa 2 cùng loại; về sau ưu tiên vật phẩm hợp vai trò tướng đang cầm đồ.'], groups:[g('Vật phẩm tiêu thụ',[
    {label:'Tăng Máu',rewards:['+100 Máu','Ưu tiên: chống chịu']},{label:'Hồi Năng Lượng',rewards:['+1 hồi năng lượng','Ưu tiên: pháp sư không chống chịu']},
    {label:'Giáp và Kháng Phép',rewards:['+10 Giáp','+10 Kháng Phép','Ưu tiên: chống chịu']},{label:'Sức Mạnh Phép Thuật',rewards:['+8% SMPT','Ưu tiên: phép/hỗn hợp']},
    {label:'Sức Mạnh Công Kích',rewards:['+8% SMCK','Ưu tiên: vật lý/hỗn hợp']},{label:'Tốc Độ Đánh',rewards:['+8% Tốc Độ Đánh','Ưu tiên: không chống chịu, không pháp sư']}])]},
  { id:'bundle-o-shrooms', ddIds: ['DA_BundleOShrooms'], titleEn:"Bundle o' Shrooms", titleVi:'Bó Nấm II', descriptionVi:'Nhận 11 nấm, mỗi nấm cho đổi cửa hàng, XP hoặc Máu Linh Thú.', notesVi:['Nấm khổng lồ có 5% cơ hội mỗi nấm, tối đa 2, cho gấp đôi.'], groups:[g('Mỗi nấm',[
    {label:'Đổi cửa hàng',rewards:['Thường: 1 lượt','Khổng lồ: 2 lượt']},{label:'XP',rewards:['Thường: 2 XP','Khổng lồ: 4 XP']},{label:'Máu Linh Thú',rewards:['Thường: 3 Máu','Khổng lồ: 6 Máu']}]),g('Số nấm khổng lồ',[
    {label:'0 nấm',rewards:['56,88%']},{label:'1 nấm',rewards:['32,93%']},{label:'2 nấm',rewards:['10,19%']}])]},
  { id:'reunion-show', ddIds: ['DA_ReunionShowI', 'DA_ReunionShowII'], titleEn:'Reunion Show', titleVi:'Chương trình đoàn tụ', descriptionVi:'Nhận các tướng cùng một tộc/hệ trị giá 10 vàng (bạc) hoặc 16 vàng (vàng).', notesVi:['Nếu tộc/hệ được chọn không đủ tướng cho gói, hệ được chọn lại; xác suất thực tế có thể chênh vài điểm.'], groups:[
    g('Reunion Show · 2-1 · 10 vàng',[
      r('24,5%','Tướng 1 vàng','Tướng 2 vàng','Tướng 3 vàng','Tướng 4 vàng'),
      r('13,5%','3 tướng 1 vàng','Tướng 3 vàng','Tướng 4 vàng'),
      r('13,5%','Tướng 1 vàng 2 sao','Tướng 3 vàng','Tướng 4 vàng'),
      r('13,5%','2 tướng 3 vàng','Tướng 4 vàng'),
      r('13,5%','2 tướng 2 vàng','2 tướng 3 vàng'),
      r('8%','Tướng 1 vàng','Tướng 2 vàng 2 sao','Tướng 4 vàng'),
      r('8%','2 tướng 1 vàng','Tướng 2 vàng 2 sao','Tướng 3 vàng'),
      r('4%','Tướng 2 vàng','2 tướng 4 vàng'),
      r('1,5%','2 tướng 1 vàng','Tướng 3 vàng 2 sao')]),
    g('Reunion Show II · 3-2 · 16 vàng',[
      r('25%','2 tướng 2 vàng','2 tướng 4 vàng','Tướng 1 vàng','Tướng 3 vàng'),
      r('22%','Tướng 1 vàng','2 tướng 3 vàng','Tướng 4 vàng','Tướng 2 vàng 2 sao'),
      r('21%','2 tướng 1 vàng','2 tướng 3 vàng','2 tướng 4 vàng'),
      r('11%','Tướng 2 vàng','2 tướng 4 vàng','2 tướng 1 vàng 2 sao'),
      r('10%','Tướng 1 vàng 3 sao','Tướng 3 vàng','Tướng 4 vàng'),
      r('8%','2 tướng 1 vàng','Tướng 2 vàng','Tướng 4 vàng','Tướng 3 vàng 2 sao'),
      r('3%','3 tướng 3 vàng','Tướng 2 vàng','Tướng 5 vàng')])]},
  { id:'expedition', ddIds: ['DA_Expedition'], titleEn:'Expedition', titleVi:'Cuộc Viễn Chinh', descriptionVi:'Mỗi vòng mất tướng ở ô ngoài cùng bên phải hàng chờ. Khi đã mất tổng giá trị 33 vàng, nhận quà.', groups:[fixed('Mốc 33 vàng','15 vàng','Gói Trang Bị Thành Phần','Nâng Cấp Tuyệt Phẩm','2 tướng 5 vàng')]},
  { id:'warpath', ddIds: ['DA_Warpath'], titleEn:'Warpath', titleVi:'Đường Ra Trận', descriptionVi:'Nhận một tướng 2 vàng 2 sao. Gây 80 sát thương lên Linh Thú địch để mở rương.', groups:[fixed('Rương 80 sát thương','3 tướng 5 vàng','2 Gói Trang Bị Hoàn Chỉnh','Tướng 4 vàng 2 sao')]},
  { id:'magic-roll', ddIds: ['DA_MagicRoll'], titleEn:'Magic Roll', titleVi:'Xắc Ma Pháp', descriptionVi:'Tung 3 xúc xắc; nhận thưởng theo tổng và lượt đặc biệt.', groups:[g('Các gói trong ảnh',[
    r('36%','Tướng 1 vàng 2 sao','Tướng 3 vàng 2 sao','2 tướng 2 vàng 2 sao'),r('31%','4 mảnh trang bị ngẫu nhiên','Búa Rèn'),r('25%','+250 Máu cho cả đội'),r('4,2%','Chảo Vàng','2 mảnh trang bị ngẫu nhiên'),r('1,4%','Áo Choàng Chiến Thuật'),r('1,4%','3 Máy Sao Chép Tướng Cỡ Nhỏ','4–6 vàng'),r('0,5%','Trứng Vàng')])]},
  { id:'frontline-foundation', ddIds: ['DA_FrontlineFoundation'], titleEn:'Frontline Foundation', titleVi:'Củng Cố Tuyến Trước', descriptionVi:'Nhận tướng chống chịu 1 vàng 2 sao và Ấn trùng hệ của họ.', groups:[fixed('Tướng có thể nhận','Elise · Frontman','Kennen · Bodyguard','Kobuko · Frontman','Lillia · Bodyguard','Olaf · Juggernaut','Sett · Frontman','Taric · Juggernaut')]},
  { id:'backline-blueprint', ddIds: ['DA_BacklineBlueprint'], titleEn:'Backline Blueprint', titleVi:'Sơ đồ Tuyến Sau', descriptionVi:'Nhận tướng không chống chịu 3 vàng và Ấn trùng hệ của họ.', groups:[fixed('Tướng có thể nhận','Bard · Swiftstriker','Briar · Slayer','Evelynn · Renegade','Malzahar · Prodigy','Senna · Hitmaker','Syndra · Choreographer','Viego · Slayer')]},
  { id:'booster-pack', ddIds: ['DA_BoosterPack', 'DA_BoosterPackPlus', 'DA_BoosterPackPlusPlus'], titleEn:'Booster Pack', titleVi:'Gói Tăng Cường', descriptionVi:'Nhận gói tướng ngẫu nhiên: 12 vàng ở 2-1, 18 vàng ở 3-2, 26 vàng ở 4-2.', notesVi:['Mỗi gói bảo đảm ít nhất một tướng 3 / 4 / 5 vàng tương ứng.'], groups:[
    g('2-1 · 12 vàng',[
      r('13,5%','3 tướng 3 vàng','Tướng 1, 2 vàng'),r('13,5%','2 tướng 1, 2 vàng','Tướng 3 vàng','Tướng 1 vàng 2 sao'),r('13,5%','2 tướng 1, 2, 3 vàng'),r('13,5%','3 tướng 1 vàng','2 tướng 3 vàng','Tướng 1 vàng 2 sao'),r('13,5%','Tướng 3, 2 vàng','2 tướng 1 vàng 2 sao'),r('13,5%','Tướng 3, 1, 2 vàng','Tướng 1 vàng 2 sao'),r('8%','Tướng 3, 1, 2 vàng','Tướng 2 vàng 2 sao'),r('8%','Tướng 3, 1 vàng','Tướng 2 vàng 2 sao','Tướng 2 vàng'),r('1,5%','Tướng 1 vàng','Tướng 3 vàng 2 sao','Tướng 2 vàng'),r('1,5%','3 tướng 1 vàng','Tướng 3, 4, 2 vàng')]),
    g('3-2 · 18 vàng',[
      ...Array.from({length:6},(_,i)=>r('11%',...([['2 tướng 2, 4 vàng','Tướng 2 vàng 2 sao'],['Tướng 2 vàng','2 tướng 3 vàng','Tướng 4 vàng','Tướng 2 vàng 2 sao'],['Tướng 2, 4 vàng','4 tướng 1 vàng 2 sao'],['Tướng 1 vàng','3 tướng 3 vàng','2 tướng 4 vàng'],['2 tướng 2, 4 vàng','2 tướng 1 vàng 2 sao'],['Tướng 2 vàng','2 tướng 3 vàng','Tướng 4 vàng','Tướng 2 vàng 2 sao']][i]))),
      r('10%','Tướng 1, 2, 3, 4 vàng'),r('8%','Tướng 1, 2, 4 vàng','Tướng 3 vàng 2 sao'),r('8%','Tướng 2, 3, 4 vàng','Tướng 3 vàng 2 sao'),r('5%','3 tướng 2 vàng','3 tướng 4 vàng'),r('3%','3 tướng 3 vàng','Tướng 4, 5 vàng')]),
    g('4-2 · 26 vàng',[
      r('12%','Tướng 3, 5 vàng','Tướng 2 vàng 3 sao'),r('12%','Tướng 1, 2, 5 vàng','Tướng 3 vàng 2 sao'),r('12%','Tướng 5 vàng','2 tướng 1, 2, 3 vàng 2 sao'),r('12%','Tướng 4 vàng','2 tướng 5 vàng','2 tướng 2 vàng 2 sao'),r('12%','4 tướng 4 vàng','2 tướng 5 vàng'),r('12%','3 tướng 4 vàng','Tướng 5 vàng','Tướng 1, 2 vàng 2 sao'),r('12%','Tướng 1 vàng','2 tướng 3, 5 vàng','Tướng 1 vàng 3 sao'),r('4%','Tướng 5 vàng','Tướng 3, 4 vàng 2 sao'),r('4%','Tướng 3, 5 vàng','3 tướng 1 vàng','Tướng 2 vàng'),r('4%','2 tướng 3 vàng','4 tướng 5 vàng'),r('3%','Tướng 3, 5 vàng','Tướng 2, 4 vàng 2 sao'),r('1%','Tướng 1 vàng','2 tướng 3 vàng','Tướng 4 vàng','Tướng 5 vàng 2 sao')])]},
  { id:'high-rolling', ddIds: ['DA_Renegade19_HighRolling'], titleEn:'High Rolling', titleVi:'Đặt Cược Rủi Ro', descriptionVi:'Hạ gục bằng tướng Renegade có cơ hội rơi quà; tỉ lệ và giá trị tăng theo chí mạng.', notesVi:['Lần rơi đầu sau 1–6 tiến trình (trung bình 3,5). Những lần sau trung bình mỗi 7,51, tối đa 15,91.','Từ giá trị 7, có thể thêm mảnh trang bị; tối đa 2 mảnh mỗi trận.'], groups:[
    g('Giai đoạn 2 · giá trị', [r('80%','1 vàng'),r('20%','2 vàng')]),
    g('Giai đoạn 3 · giá trị', [r('30%','1 vàng'),r('60%','2 vàng'),r('5%','3 vàng hoặc tướng 3 vàng'),r('5%','4 vàng hoặc tướng 4 vàng')]),
    g('Giai đoạn 4 · giá trị', [r('30%','1 vàng'),r('35%','2 vàng'),r('25%','3 vàng hoặc tướng 3 vàng'),r('5%','4 vàng hoặc tướng 4 vàng'),r('5%','5 vàng hoặc tướng 5 vàng')]),
    g('Giai đoạn 5+ · giá trị', [r('15%','1 vàng'),r('30%','2 vàng'),r('35%','3 vàng hoặc tướng 3 vàng'),r('13%','4 vàng hoặc tướng 4 vàng'),r('5%','5 vàng hoặc tướng 5 vàng'),r('2%','6 vàng')])]},
  { id:'star-power', ddIds: ['DA_KDA19_StarPower'], titleEn:'Star Power', titleVi:'Sức Mạnh Siêu Sao', descriptionVi:'Nâng tướng K/DA lên 2 sao để nhận thêm một tướng K/DA. Nhận Lillia và Neeko ngay.', notesVi:['Bảng giả định chưa bị giới hạn bản sao hoặc tướng 3 sao; Akali K/DA và Evelynn cần được mở khóa để nhận.'], groups:[
    g('Nâng tướng 1 vàng', [r('50%','Lillia'),r('50%','Neeko')]),
    g('Nâng tướng 2 vàng', [r('50%','Gragas'),r('25%','Lillia'),r('25%','Neeko')]),
    g('Nâng tướng 3 vàng', [r('25%','Evelynn'),r('25%',"Kai'Sa"),r('17%','Gragas'),r('17%','Lillia'),r('17%','Neeko')]),
    g('Nâng tướng 4 vàng', [r('25%','Ahri'),r('25%','Leona'),r('10%','Evelynn'),r('10%','Gragas'),r('10%',"Kai'Sa"),r('10%','Lillia'),r('10%','Neeko')]),
    g('Nâng tướng 5 vàng', [r('50%','Akali K/DA'),...['Ahri','Evelynn','Gragas',"Kai'Sa",'Leona','Lillia','Neeko'].map(name=>r('7,1%',name))])]},
  { id:'the-golden-egg', ddIds: ['DA_GoldenEgg'], titleEn:'The Golden Egg', titleVi:'Rồng Đẻ Trứng Vàng', descriptionVi:'Trứng nở sau 11 vòng; thắng giao tranh người chơi giảm thêm 1 vòng.', groups:[g('Gói khi nở',[
    r('15%','88 vàng','Vương Miện Chiến Thuật'),r('15%','2 Vương Miện Chiến Thuật','Găng Đạo Tặc','30 vàng'),r('15%','Vương Miện Chiến Thuật','Găng Đạo Tặc Ánh Sáng','Găng Đạo Tặc','25 vàng'),r('15%','2 trang bị Ánh Sáng ngẫu nhiên','Vương Miện Chiến Thuật','10 vàng'),
    r('10%','Vô Cực Lực','Nghịch Lý Zhonya','The Indomitable','Máy Sao Chép Tướng','2 Búa Rèn','25 vàng'),r('10%','Trang bị hoàn chỉnh ngẫu nhiên','Tạo Tác ngẫu nhiên','10 vàng','Búa Rèn','Vương Miện Chiến Thuật','Trang bị Ánh Sáng ngẫu nhiên'),r('10%','Vương Miện Chiến Thuật','2 Máy Sao Chép Tướng','4 tướng 5 vàng','30 vàng'),r('10%','Vô Cực Kiếm','Găng Bảo Thạch','Chùy Phản Kích','Vương Miện Chiến Thuật','Bàn Tay Công Lý','Áo Choàng Thủy Ngân','Búa Rèn','10 vàng')])]},
  { id:'expected-unexpectedness', ddIds: ['DA_ExpectedUnexpectedness'], titleEn:'Expected Unexpectedness', titleVi:'Kỳ Vọng Bất Ngờ', descriptionVi:'Bây giờ và đầu 2 giai đoạn tiếp theo, tung 3 xúc xắc để nhận quà theo tổng.', groups:[
    g('Giai đoạn 2',[r('36%','2 tướng 4 vàng'),r('32%','2 Gói Trang Bị Thành Phần','3 Búa Rèn'),r('25%','9 vàng'),r('4,2%','Gói Trang Bị Tạo Tác'),r('2,8%','Vương Miện Chiến Thuật')]),
    g('Giai đoạn 3',[r('36%','2 Máy Sao Chép Tướng Cỡ Nhỏ','5 vàng'),r('32%','Gói Trang Bị Hoàn Chỉnh','3 vàng'),r('25%','15 vàng'),r('4,2%','3 mảnh trang bị ngẫu nhiên'),r('2,8%','2 Ấn ngẫu nhiên')]),
    g('Giai đoạn 4',[r('36%','2 tướng 5 vàng','3 vàng'),r('32%','Rương Trang Bị May Mắn','5 vàng'),r('25%','18 vàng'),r('4,2%','2 mảnh trang bị ngẫu nhiên','Trang bị hoàn chỉnh ngẫu nhiên'),r('2,8%','3 tướng 5 vàng','Máy Sao Chép Tướng')])]},
  { id:'call-to-chaos', ddIds: ['DA_CallToChaos'], titleEn:'Call To Chaos', titleVi:'Triệu Gọi Hỗn Mang', descriptionVi:'Nhận ngẫu nhiên một trong chín phần thưởng.', groups:[g('9 gói đồng xác suất',[
    r('11%','58 vàng'),r('11%','64 XP'),r('11%','40 lượt đổi cửa hàng'),r('11%','3 Găng Đạo Tặc','Búa Rèn'),r('11%','Rương Trang Bị May Mắn Ánh Sáng','8 vàng','Búa Rèn'),r('11%','3 Rương Trang Bị May Mắn','Búa Rèn'),r('11%','6 mảnh trang bị ngẫu nhiên'),r('11%','Xẻng Vàng','Chảo Vàng','2 Gói Trang Bị Thành Phần'),r('11%','Trứng Vàng','Gói Trang Bị Hoàn Chỉnh')])]},
  { id:'hard-commit', ddIds: [], live: false, titleEn:'Hard Commit', titleVi:'Hard Commit', descriptionVi:'Nhận Ấn ngẫu nhiên. Đầu mỗi giai đoạn, nhận tướng cùng tộc/hệ có giá bằng giai đoạn (tối đa 5), cùng vàng bằng số giai đoạn.', notesVi:['Chỉ các Ấn có tướng từ 1 đến 5 vàng mới xuất hiện. Nếu thiếu tướng đúng giá, nhận tướng giá thấp hơn gần nhất.','Bảng tướng cần lấy từ dữ liệu Set 19 hiện hành; không cố định danh sách tướng trong ảnh.'], groups:[]},
  { id:'trait-ladder', ddIds: ['DA_TraitLadder'], titleEn:'Trait Ladder', titleVi:'Thứ Hạng Tộc Hệ', descriptionVi:'Nhận Ấn ngẫu nhiên; kích hoạt lần lượt các mốc tộc/hệ để nhận quà.', groups:[
    fixed('2 tộc/hệ','1 vàng','Búa Rèn'),fixed('3 tộc/hệ','3 vàng'),fixed('4 tộc/hệ','5 vàng'),fixed('5 tộc/hệ','1 mảnh trang bị ngẫu nhiên'),g('6 tộc/hệ',[r('50%','7 vàng'),r('50%','2 tướng 3 vàng')]),fixed('7 tộc/hệ','Gói Trang Bị Thành Phần','2 vàng'),g('8 tộc/hệ',[r('43%','Gói Trang Bị Hoàn Chỉnh'),r('57%','2 mảnh trang bị ngẫu nhiên')]),fixed('9 tộc/hệ','3 tướng 5 vàng','20 vàng','Rương Trang Bị May Mắn'),fixed('13 tộc/hệ','30 vàng','Búa Rèn','Găng Đạo Tặc Ánh Sáng','Máy Sao Chép Tướng'),fixed('14+ tộc/hệ','Nâng Cấp Tuyệt Phẩm','10 vàng')]},
  { id:'booster-box', ddIds: ['DA_BoosterBox'], titleEn:'Booster Box', titleVi:'Hộp Tăng Cường', descriptionVi:'Bây giờ và đầu 2 giai đoạn tiếp theo, nhận một gói tướng; ít nhất một trong ba gói có tướng holographic.', notesVi:['Bảo đảm holographic chỉ áp dụng cho một trong ba gói, chọn ngẫu nhiên.','Một số hàng trên ảnh gốc quá nhỏ để xác nhận chính xác; chỉ hiển thị các hàng đọc rõ.'], groups:[
    g('Giai đoạn 2',[r('16%','Tướng 3 vàng','Tướng 1 vàng','Tướng 2 vàng 2 sao'),r('13,5%','3 tướng 3 vàng','Tướng 1 vàng'),r('13,5%','2 tướng 2 vàng','Tướng 3 vàng','Tướng 1 vàng 2 sao'),r('13,5%','2 tướng 1 vàng','Tướng 2 vàng','2 tướng 3 vàng'),r('1,5%','Tướng 1 vàng','Tướng 3 vàng 2 sao')]),
    g('Giai đoạn 3',[r('22%','2 tướng 3 vàng','Tướng 4 vàng','Tướng 2 vàng 2 sao'),r('11%','Tướng 2 vàng','2 tướng 4 vàng','Tướng 2 vàng 2 sao'),r('10%','Tướng 3 vàng','Tướng 4 vàng','Tướng 1 vàng 3 sao'),r('5%','2 tướng 2 vàng','3 tướng 4 vàng'),r('3%','3 tướng 3 vàng','Tướng 4 vàng','Tướng 5 vàng')]),
    g('Giai đoạn 4',[r('12%','Tướng 5 vàng','Tướng 2 vàng 3 sao'),r('7%','Tướng 5 vàng','Tướng 3 vàng','Tướng 4 vàng 2 sao'),r('4%','4 tướng 5 vàng'),r('1%','Tướng 1 vàng','Tướng 4 vàng','Tướng 5 vàng 2 sao')])]},
  { id:'unearthed-treasure', ddIds: ['DA_Oceansong19_EconAugment'], titleEn:'Unearthed Treasure', titleVi:'Kho Báu Được Khai Quật', descriptionVi:'Sau giao tranh người chơi, mỗi tướng Beach Pop riêng biệt được nhạc cụ cường hóa có cơ hội đào quà.', notesVi:['Mỗi tướng có 40% cơ hội. Với 1 tướng cường hóa luôn rơi; từ 2 tướng trở lên, một tướng bị bỏ khỏi lượt rút.'], groups:[
    g('Số quà trung bình mỗi vòng',[{label:'1 / 2 / 3 / 4 / 5 tướng',rewards:['1 / 0,4 / 0,8 / 1,2 / 1,6']}]),
    g('Giai đoạn 2 · thường',[r('75%','1 vàng'),r('10%','Taric'),r('10%','Zoe'),r('5%','Máy Sao Chép Tướng Tí Hon')]),
    g('Giai đoạn 3 · thường',[r('75%','1 vàng'),r('10%','Ashe'),r('10%','Renekton'),r('5%','Máy Sao Chép Tướng Cỡ Nhỏ')],'Quà đặc biệt: 5% mỗi lượt, tối đa 1 mỗi giai đoạn; nếu trúng nhận 1 mảnh trang bị ngẫu nhiên.'),
    g('Giai đoạn 4 · thường',[r('70%','1 vàng'),r('15%','Tướng 2 vàng (trừ 2 tướng)'),r('5%','Syndra'),r('5%','Máy Sao Chép Tướng Cỡ Nhỏ'),r('5%','Tướng 3 vàng (trừ 1 tướng)')],'Quà đặc biệt: 10% mỗi lượt, tối đa 2; 40% mảnh trang bị, 40% Graves, 20% tướng 4 vàng (trừ 1).'),
    g('Giai đoạn 5 · thường',[r('60%','1 vàng'),r('15%','Tướng 3 vàng (trừ 1)'),r('10%','Graves'),r('10%','Tướng 4 vàng (trừ 1)'),r('5%','Máy Sao Chép Tướng Cỡ Nhỏ')],'Quà đặc biệt: 10% mỗi lượt, tối đa 2; 44% mảnh trang bị, 17% Gói Thành Phần, 17% tướng 5 vàng, 11% Máy Sao Chép Tướng, 11% 1 vàng.'),
    g('Giai đoạn 6+ · thường',[r('75%','1 vàng'),r('10%','Graves'),r('10%','Tướng 4 vàng (trừ 1)'),r('5%','Máy Sao Chép Tướng Cỡ Nhỏ')],'Quà đặc biệt: 20% mỗi lượt, tối đa 2; 40% Gói Thành Phần, 20% mảnh trang bị, 20% tướng 5 vàng, 20% 1 vàng.')
  ]},
];
