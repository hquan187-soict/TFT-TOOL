import ddragonData from '@/lib/data/generated/ddragon-tft19.json';
import type { DDragonSet19Map } from '@/lib/data/generated/ddragon-generator';
import refTraits from '@/lib/data/catalog/tft19-pbe-11-18-traits.json';
import refItems from '@/lib/data/catalog/tft19-pbe-11-18-items.json';
import refAugments from '@/lib/data/catalog/tft19-pbe-11-18-augments.json';
import type {
  PatchChange,
  PatchChangeCategory,
  PatchChangeDirection,
  PatchRelease,
  PatchReleaseFile,
} from '@/types/tft';

/**
 * Explicit date -> label overrides in case Riot's mid-patch naming ever diverges.
 * Note: Riot's Dec 2 KNOWN ISSUES section explicitly references "our 19.1B patch".
 */
export const LABEL_OVERRIDES: Record<string, string> = {};

const MONTH_MAP: Record<string, string> = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

const ENTITY_EXPLICIT_ALIASES: Record<string, { id: string; nameEn: string; category: PatchChangeCategory; cost?: number }> = {
  'randuins omen': { id: 'DA_RanduinsOmenAugment', nameEn: "Randuin's Omen", category: 'augment' },
  "kai'sa": { id: 'TFT19_KaiSa', nameEn: "Kai'Sa", category: 'champion', cost: 3 },
  kaisa: { id: 'TFT19_KaiSa', nameEn: "Kai'Sa", category: 'champion', cost: 3 },
  'akali (true damage)': { id: 'TFT19_AkaliTD', nameEn: 'Akali (True Damage)', category: 'champion', cost: 5 },
  'akali (k/da)': { id: 'TFT19_AkaliKDA', nameEn: 'Akali (K/DA)', category: 'champion', cost: 5 },
  wukong: { id: 'TFT19_NgoKhong', nameEn: 'Wukong', category: 'champion', cost: 4 },
  'nunu & willump': { id: 'TFT19_NunuWillump', nameEn: 'Nunu & Willump', category: 'champion', cost: 5 },
  'twisted fate': { id: 'TFT19_TwistedFate', nameEn: 'Twisted Fate', category: 'champion', cost: 5 },
  'lee sin': { id: 'TFT19_LeeSin', nameEn: 'Lee Sin', category: 'champion', cost: 5 },
  'dr. mundo': { id: 'TFT19_DrMundo', nameEn: 'Dr. Mundo', category: 'champion', cost: 5 },
  'miss fortune': { id: 'TFT19_MissFortune', nameEn: 'Miss Fortune', category: 'champion', cost: 5 },
  'renata glasc': { id: 'TFT19_RenataGlasc', nameEn: 'Renata Glasc', category: 'champion', cost: 2 },
  'baron nashor': { id: 'TFT19_BaronNashor', nameEn: 'Baron Nashor', category: 'champion', cost: 7 },
  "k'sante": { id: 'TFT19_KSante', nameEn: "K'Sante", category: 'champion', cost: 3 },
  'heartsteel prismatic tour': { id: 'DA_19_HeartsteelPrismaticTour', nameEn: 'Heartsteel Prismatic Tour', category: 'augment' },
  'lifeguard on duty': { id: 'DA_Renekton19_HeroAugment', nameEn: 'Lifeguard on Duty', category: 'augment' },
  'the collector (artifact)': { id: 'DA_Artifact_GoldCollector', nameEn: 'The Collector (Artifact)', category: 'item' },
  'gold collector': { id: 'DA_Artifact_GoldCollector', nameEn: 'Gold Collector', category: 'item' },
  'prodigy emblem': { id: 'TFT_Emblem_CHANGEME', nameEn: 'Prodigy Emblem', category: 'item' },
  'k/da': { id: 'TFT19_KDA', nameEn: 'K/DA', category: 'trait' },
  illbeats: { id: 'TFT19_Illbeats', nameEn: 'Illbeats', category: 'trait' },
  'ionic spark': { id: 'TFT19_IonicSpark', nameEn: 'Ionic Spark', category: 'trait' },
  pentakill: { id: 'TFT19_Pentakill', nameEn: 'Pentakill', category: 'trait' },
  'beach pop': { id: 'TFT19_BeachPop', nameEn: 'Beach Pop', category: 'trait' },
  classical: { id: 'TFT19_Classical', nameEn: 'Classical', category: 'trait' },
  'gu feng': { id: 'TFT19_GuFeng', nameEn: 'Gu Feng', category: 'trait' },
  hyperpop: { id: 'TFT19_Hyperpop', nameEn: 'Hyperpop', category: 'trait' },
  rock: { id: 'TFT19_Rock', nameEn: 'Rock', category: 'trait' },
  heartsteel: { id: 'TFT19_Heartsteel', nameEn: 'Heartsteel', category: 'trait' },
  'true damage': { id: 'TFT19_TrueDamage', nameEn: 'True Damage', category: 'trait' },
  jazz: { id: 'TFT19_Jazz', nameEn: 'Jazz', category: 'trait' },
  'r&b': { id: 'TFT19_RnB', nameEn: 'R&B', category: 'trait' },
  edm: { id: 'TFT19_EDM', nameEn: 'EDM', category: 'trait' },
};

interface EntityLookupEntry {
  id: string;
  nameEn: string;
  category: PatchChangeCategory;
  cost?: number;
}

const ddMap = ddragonData as DDragonSet19Map;

const ENTITY_NAME_LOOKUP: {
  byNormalized: Map<string, EntityLookupEntry>;
  sortedNamesDesc: string[];
} = (() => {
  const byNormalized = new Map<string, EntityLookupEntry>();
  const register = (rawName: string | undefined, entry: EntityLookupEntry) => {
    if (!rawName) return;
    const norm = normalizeNameKey(rawName);
    if (norm && !byNormalized.has(norm)) {
      byNormalized.set(norm, entry);
    }
  };

  for (const [alias, meta] of Object.entries(ENTITY_EXPLICIT_ALIASES)) {
    register(alias, { id: meta.id, nameEn: meta.nameEn, category: meta.category, cost: meta.cost });
  }

  for (const [id, info] of Object.entries(ddMap.champions)) {
    register(info.nameEn, { id, nameEn: info.nameEn, category: 'champion', cost: info.cost });
  }
  for (const tr of refTraits) {
    register(tr.nameEn, { id: tr.id, nameEn: tr.nameEn, category: 'trait' });
  }
  for (const [id, info] of Object.entries(ddMap.traits)) {
    if (!id.startsWith('DA_') || !byNormalized.has(normalizeNameKey(info.nameEn))) {
      register(info.nameEn, { id, nameEn: info.nameEn, category: 'trait' });
    }
  }
  for (const it of refItems) {
    register(it.name_en || it.name, { id: it.id, nameEn: it.name_en || it.name, category: 'item' });
  }
  for (const aug of refAugments) {
    register(aug.name_en || aug.name, {
      id: aug.id,
      nameEn: aug.name_en || aug.name,
      category: 'augment',
    });
  }

  const sortedNamesDesc = Array.from(byNormalized.keys()).sort((a, b) => b.length - a.length);
  return { byNormalized, sortedNamesDesc };
})();

const STAT_DICT_VI: Array<[RegExp, string]> = [
  [/^3-star ability damage$/i, 'Sát thương kỹ năng 3★'],
  [/^3-star level mana reduction$/i, 'Giảm năng lượng mốc 3★'],
  [/^ability armor penetration$/i, 'Xuyên giáp kỹ năng'],
  [/^ability base damage$/i, 'Sát thương kỹ năng cơ bản'],
  [/^ability damage small strikes$/i, 'Sát thương nhát chém nhỏ'],
  [/^ability damage$/i, 'Sát thương kỹ năng'],
  [/^ad\/ap$/i, 'SMCK / SMPT'],
  [/^aoe damage$/i, 'Sát thương diện rộng'],
  [/^base fame per cast$/i, 'Danh tiếng mỗi lần tung chiêu'],
  [/^bonus ability damage per sword$/i, 'Sát thương cộng thêm mỗi kiếm'],
  [/^chakram damage$/i, 'Sát thương Thăng Hoa Luân'],
  [/^damage mitigated requirement$/i, 'Yêu cầu sát thương chặn'],
  [/^double up:\s*damage mitigated$/i, 'Cặp Đôi Hoàn Hảo: Sát thương chặn'],
  [/^double up:\s*magic damage required$/i, 'Cặp Đôi Hoàn Hảo: Yêu cầu sát thương phép'],
  [/^damage reduction$/i, 'Giảm sát thương'],
  [/^fame needed$/i, 'Danh tiếng cần thiết'],
  [/^final strike damage(?:\s*\(ad or ap\))?$/i, 'Sát thương đòn kết liễu (SMCK/SMPT)'],
  [/^foxfire damage$/i, 'Sát thương Lửa Hồ Ly'],
  [/^gold chance$/i, 'Tỉ lệ rơi vàng'],
  [/^heal$/i, 'Hồi máu'],
  [/^health$/i, 'Máu'],
  [/^heartsteel bias armor penetration$/i, 'Xuyên giáp Bias Heartsteel'],
  [/^in-ability durability$/i, 'Chống chịu khi tung chiêu'],
  [/^kda mana regen per 3$/i, 'Hồi năng lượng K/DA mỗi 3 giây'],
  [/^magic damage required$/i, 'Yêu cầu sát thương phép'],
  [/^mana per 1% hp$/i, 'Năng lượng mỗi 1% Máu'],
  [/^mana$/i, 'Năng lượng'],
  [/^number of decibels$/i, 'Số Decibel'],
  [/^passive ad per second$/i, 'SMCK nội tại mỗi giây'],
  [/^physical damage required$/i, 'Yêu cầu sát thương vật lý'],
  [/^primary target damage$/i, 'Sát thương mục tiêu chính'],
  [/^single target damage$/i, 'Sát thương đơn mục tiêu'],
  [/^slam damage$/i, 'Sát thương cú nện'],
  [/^split ability damage$/i, 'Sát thương kỹ năng chia đều'],
  [/^synthwave shield amount$/i, 'Lượng lá chắn Synthwave'],
  [/^synthwave shield duration$/i, 'Thời gian lá chắn Synthwave'],
  [/^total mana$/i, 'Năng lượng tối đa'],
  [/^% strikes on primary target$/i, 'Tỉ lệ đòn chém lên mục tiêu chính'],
  [/^3rd strike damage$/i, 'Sát thương đòn thứ 3'],
  [/^4-of-a-kind cashouts$/i, 'Thưởng 4 lá cùng giá'],
  [/^4-piece enhanced bonuses$/i, 'Tăng cường mốc 4'],
  [/^5-piece ad\/ap$/i, 'SMCK/SMPT mốc 5'],
  [/^reward value lowered on stage 3\/4\/5$/i, 'Giảm giá trị phần thưởng ở Giai đoạn 3/4/5'],
  [/^lowered the chance of 3-cost rewards on stage 3\/4$/i, 'Giảm tỉ lệ thưởng tướng 3 vàng ở Giai đoạn 3/4'],
];

const EXACT_LABELS_VI: Record<string, string> = {
  "6-Piece Teamwide AP": "SMPT toàn đội (6)",
  "6-Piece Arcanist AP": "SMPT của Pháp Sư (6)",
  "4-Piece Classical Heal": "Hồi máu của Cổ Điển (4)",
  "6-Piece Damage Amp": "Khuếch đại sát thương (6)",
  "7-Piece Enhanced Effect": "Hiệu ứng cường hóa (7)",
  "4 Hitmaker Big Shot AD": "SMCK của Xạ Thủ Hạng Nặng (4 Tạo Hit)",
  "Gold Outputs: Gold Chance": "Tỉ lệ rơi vàng",
  "Gold Outputs: Gold Per Kill: Stage 4": "Vàng mỗi lần hạ gục ở vòng 4",
  "Gold Outputs: Gold Per Kill: Stage 6+": "Vàng mỗi lần hạ gục từ vòng 6",
  "Prismatic trait waves of fans now ramp up over combat.": "Ở mốc Kim Cương, các đợt người hâm mộ mạnh dần trong giao tranh.",
  "4 piece reworked, now grants more to Jazz champions gain 50% more.": "Làm lại mốc 4, tướng Jazz nhận thêm 50% hiệu ứng.",
  "Added Trait Celebration": "Thêm hiệu ứng ăn mừng khi kích hoạt tộc hệ",
  "B-Side: Penalty on Loss": "Mặt B · Phạt khi thua",
  "B-Side: Bling Per Loss": "Mặt B · Bling mỗi trận thua",
  "B-Side: Winning on the B Side after completing the prismatic quest no longer drains bling.": "Mặt B · Sau khi hoàn thành nhiệm vụ Kim Cương, thắng trận không còn mất Bling.",
  "Base mana": "Năng lượng khởi đầu",
  "On-Hit Damage": "Sát thương trên đòn đánh",
  "On-Hit effectiveness": "Hiệu quả hiệu ứng trên đòn đánh",
  "EDM Laser Damage": "Sát thương tia laser EDM",
  "On-hit damage from Whimsy now properly respects on-hit effectiveness multipliers from other champions.": "Sát thương trên đòn đánh của Biến Hóa giờ tính đúng hệ số hiệu ứng trên đòn đánh của các tướng khác.",
  "Ability Empowered Attack Damage": "Sát thương đòn đánh cường hóa từ kỹ năng",
  "Enhanced Auto Attack Damage": "Sát thương đòn đánh cường hóa",
  "Rewind Passive": "Nội tại tua ngược",
  "Resist Ignore": "Bỏ qua Giáp và Kháng Phép",
  "Shield": "Lá chắn",
  "Maximum Ability Leap Range": "Tầm nhảy tối đa của kỹ năng",
  "On-Hit Effectiveness": "Hiệu quả hiệu ứng trên đòn đánh",
  "Damage Per Missile": "Sát thương mỗi tên lửa",
  "Ability Duration": "Thời gian tác dụng của kỹ năng",
  "Fixed a bug where Kayle's Ability duration could range between 4-4.4s depending on her Attack Speed.": "Sửa lỗi khiến kỹ năng của Kayle kéo dài từ 4 đến 4,4 giây tùy theo Tốc Đánh.",
  "Initial Heal": "Hồi máu ban đầu",
  "Disc Damage": "Sát thương đĩa",
  "Topple Percent To Main Target": "Tỉ lệ sát thương lên mục tiêu chính khi đĩa đổ",
  "Topple Percent To AoE": "Tỉ lệ sát thương diện rộng khi đĩa đổ",
  "Ability Vulnerable Debuff Ratio": "Tỉ lệ tăng sát thương nhận vào từ hiệu ứng của kỹ năng",
  "Base AD": "SMCK cơ bản",
  "Resists": "Giáp và Kháng Phép",
  "Upfront heal": "Hồi máu tức thì",
  "Healing Ratio (HP)": "Tỉ lệ hồi máu theo Máu",
  "Healing Ratio (AP)": "Tỉ lệ hồi máu theo SMPT",
  "Casts Required to Proc Disco": "Số lần tung chiêu để kích hoạt Disco",
  "Base Swipe Damage": "Sát thương cơ bản mỗi cú cào",
  "Primary Target Damage (AP)": "Sát thương lên mục tiêu chính theo SMPT",
  "5 of a Kind Cashouts": "Thưởng 5 lá cùng giá",
  "Gain a Kai'Sa and an Evelynn. When your strongest Kai'Sa attacks, she and your strongest Evelynn gain 3% Critical Strike Chance. When Evelynn reaches 100% Critical Strike Chance, she executes enemies below 12% Health.": "Nhận Kai'Sa và Evelynn. Khi Kai'Sa mạnh nhất của bạn tấn công, cô và Evelynn mạnh nhất nhận 3% Tỉ Lệ Chí Mạng. Khi đạt 100% Tỉ Lệ Chí Mạng, Evelynn kết liễu kẻ địch dưới 12% Máu.",
  "Crests and Crowns now grant their champions directly to the bench instead of via an orb. If the bench is full, they will overflow onto the board.": "Các Ấn và Vương Miện giờ đưa tướng thẳng vào hàng chờ thay vì thả cầu. Nếu hàng chờ đầy, tướng sẽ lên sân.",
  "Removed 4-loss pattern": "Bỏ điều kiện thua 4 trận",
  "Minimum HP to see the Augment": "Máu tối thiểu để nâng cấp xuất hiện",
  "Fansign hex now requires a 2-star champion to sign": "Ô ký tặng giờ yêu cầu tướng 2 sao",
  "Wave Damage": "Sát thương mỗi đợt",
  "No longer grants a Tiny Champion Duplicator": "Không còn cho Máy Nhân Bản Tướng Cỡ Nhỏ",
  "Free rerolls": "Lượt đổi miễn phí",
  "Ghoul Damage": "Sát thương của ma ghoul",
  "Tank damage multiplier": "Hệ số sát thương của tướng Đỡ Đòn",
  "Gold": "Vàng",
  "Now additionally grants 7 gold upon purchasing the unlocked champion": "Nhận thêm 7 vàng khi mua tướng đã mở khóa",
  "Shortened codes on stage 5+": "Rút ngắn mã từ vòng 5",
  "Silver: Reduced Stage 6+ gold values": "Bạc · Giảm lượng vàng từ vòng 6",
  "Gold: Increased Stage 3 & 4 gold values, reduced stage 6+ gold values": "Vàng · Tăng lượng vàng ở vòng 3 và 4, giảm từ vòng 6",
  "Prismatic: Increased Stages 2-5 gold values, reduced stage 6 gold values": "Kim Cương · Tăng lượng vàng ở vòng 2–5, giảm ở vòng 6",
  "Cloning": "Nhân bản",
  "Is now slightly more likely to give higher cost units": "Tăng nhẹ tỉ lệ nhận tướng đắt tiền hơn",
  "Gold Granted": "Vàng nhận được",
  "Stat Bonus": "Chỉ số cộng thêm",
  "Health Gained from Allies": "Máu nhận từ đồng minh",
  "Rerolls Granted": "Lượt đổi nhận được",
  "HP Granted": "Máu nhận được",
  "Initial XP Granted": "Kinh nghiệm ban đầu",
  "Huge Ally AD/AP": "SMCK/SMPT của đồng minh khổng lồ",
  "Tiny Ally AS": "Tốc Đánh của đồng minh tí hon",
  "Now applies to non champion allies": "Áp dụng cả cho đồng minh không phải tướng",
  "Resists Granted": "Giáp và Kháng Phép nhận được",
  "Gold Required for Cashout": "Vàng cần để nhận thưởng",
  "No longer grants gold at the end of combat. Now grants it in the following planning phase.": "Giờ nhận vàng trong giai đoạn dàn trận tiếp theo thay vì cuối giao tranh.",
  "Bonus Mana Gained": "Năng lượng cộng thêm",
  "Gold Steal on Combat": "Vàng đánh cắp khi giao tranh",
  "Stat Increase": "Mức tăng chỉ số",
  "AD/AP per Second": "SMCK/SMPT mỗi giây",
  "Temporarily Disabled, will be reworked for 19.3": "Tạm vô hiệu hóa để làm lại trong bản 19.3",
  "Is now mutually exclusive with Double Trouble": "Không thể chọn cùng Cặp Đôi Hoàn Cảnh",
  "Resist Bonus": "Giáp và Kháng Phép cộng thêm",
  "Radiant Resist Bonus": "Giáp và Kháng Phép cộng thêm của trang bị Ánh Sáng",
  "Max HP Ratio": "Tỉ lệ Máu tối đa",
  "AS": "Tốc Đánh",
  "Magic Resist reduction": "Giảm Kháng Phép",
  "Now says \"Unique - only 1 per champion\" in the tooltip": "Mô tả giờ ghi rõ mỗi tướng chỉ có thể mang 1 trang bị này.",
  "Shield converted value": "Tỉ lệ chuyển đổi lá chắn",
  "": "Sát thương",
  "Damage amp": "Khuếch đại sát thương",
  "AR & MR": "Giáp và Kháng Phép",
  "Omnivamp": "Hút Máu Toàn Phần",
  "Now specifies in the tooltip that non-PVE drops are less likely to spawn orbs. No functional change.": "Mô tả nêu rõ tỉ lệ rơi cầu thấp hơn ngoài vòng quái. Hiệu ứng không đổi.",
  "Now changes the divisions of the XP bar to be in increments of 6.": "Thanh kinh nghiệm giờ chia mỗi vạch 6 điểm.",
  "Now has a round counter.": "Thêm bộ đếm số vòng.",
  "Now has a tracker for gold generated.": "Thêm bộ đếm vàng đã tạo.",
  "The odds of rolling higher star level units now more accurately reflects the odds of finding that many copies given the current pool.: This also means that units without enough copies in the pool can no longer be rolled.": "Tỉ lệ đổi ra tướng nhiều sao giờ phản ánh đúng số bản sao còn lại trong bể. Nếu không đủ bản sao, tướng đó sẽ không xuất hiện.",
  "Renamed Supercombobulator": "Đổi tên thành Siêu Tái Chế",
  "Now exclusive with Weight the Worth.": "Không thể chọn cùng Cân Đo Giá Trị.",
  "Now plays a reminder toast if you go a round with 1 or fewer pairs.": "Hiện lời nhắc nếu bạn kết thúc vòng với tối đa 1 cặp.",
  "Champions Granted": "Tướng nhận được",
  "Item Granted": "Trang bị nhận được",
  "Auto attack projectile speed increased.": "Tăng tốc độ bay của đòn đánh thường.",
  "Damage": "Sát thương",
  "Dragon Health": "Máu dạng rồng",
  "Heal AP": "Hồi máu theo SMPT",
  "Spear Damage": "Sát thương lao",
  "Pounce Damage": "Sát thương vồ",
  "X Damage": "Sát thương hình chữ X",
  "Dash Damage": "Sát thương lướt",
  "Splash Damage": "Sát thương lan",
  "Small cast Damage": "Sát thương lần tung chiêu nhỏ",
  "Penalty on Loss": "Phạt khi thua",
  "Bling Per Loss": "Bling mỗi trận thua"
};

export function translateStatLabelVi(
  statLabelEn: string,
  unknownLabels?: Set<string>
): string {
  const clean = statLabelEn.trim();
  for (const [re, vi] of STAT_DICT_VI) {
    if (re.test(clean)) return vi;
  }
  if (Object.hasOwn(EXACT_LABELS_VI, clean)) return EXACT_LABELS_VI[clean];
  unknownLabels?.add(clean);
  return clean;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\u200b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '));
}

function normalizeNameKey(raw: string): string {
  return decodeHtmlEntities(raw)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseLeadingNumbers(raw: string): number[] {
  // Handle cashout expressions like "2x 4-costs" vs "1x 4-cost + 1x 3-cost"
  const cashoutTerms = [...raw.matchAll(/(\d+)\s*x\s*(\d+)-costs?/gi)];
  if (cashoutTerms.length > 0) {
    const weighted = cashoutTerms.reduce(
      (sum, m) => sum + Number(m[1]) * Number(m[2]),
      0
    );
    return [weighted];
  }
  const matches = raw.match(/\d[\d,]*(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => Number(m.replace(/,/g, ''))).filter((n) => Number.isFinite(n));
}

export function computeChangeDirection(
  statLabelEn: string,
  before: string,
  after: string
): PatchChangeDirection {
  if (!before || !after) {
    const combined = `${statLabelEn}`.toLowerCase();
    if (/\b(lowered|reduced|nerf)\b/.test(combined)) return 'nerf';
    if (/\b(increased|buff|raised)\b/.test(combined)) return 'buff';
    return 'adjust';
  }

  const bNums = parseLeadingNumbers(before);
  const aNums = parseLeadingNumbers(after);
  if (bNums.length === 0 || aNums.length === 0) return 'adjust';

  let ups = 0;
  let downs = 0;
  const len = Math.min(bNums.length, aNums.length);
  for (let i = 0; i < len; i++) {
    if (aNums[i] > bNums[i]) ups++;
    else if (aNums[i] < bNums[i]) downs++;
  }
  if (ups === 0 && downs === 0) return 'adjust';
  if (ups > 0 && downs > 0) return 'adjust';

  const label = statLabelEn.toLowerCase();
  const isManaLowerBetter =
    /\bmana\b/.test(label) && !/\bmana\s*(regen|reduction|restore|refund|gain)\b/.test(label);
  const inverted =
    /\b(fame needed|required|requirement|cooldown|cost)\b/.test(label) ||
    /^double up:\s*damage mitigated/i.test(label) ||
    isManaLowerBetter;

  const isHigher = ups > 0;
  return inverted ? (isHigher ? 'nerf' : 'buff') : isHigher ? 'buff' : 'nerf';
}

function parseDateHeadingToIso(heading: string, published: string): string | null {
  const clean = decodeHtmlEntities(heading).toLowerCase();
  const match = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i.exec(
    clean
  );
  if (!match) return null;
  const mm = MONTH_MAP[match[1].toLowerCase()];
  const dd = match[2].padStart(2, '0');
  const year = Number(published.slice(0, 4)) + (mm < published.slice(5, 7) ? 1 : 0);
  const day = `${year}-${mm}-${dd}`;
  if (new Date(day).toISOString().slice(0, 10) !== day) throw new Error(`Invalid patch date: ${heading}`);
  return day;
}

function extractPublishedDateFromHtml(html: string): string {
  const isoMatch =
    /"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/i.exec(html) ??
    /<time[^>]*datetime="(\d{4}-\d{2}-\d{2})/i.exec(html);
  if (!isoMatch || new Date(isoMatch[1]).toISOString().slice(0, 10) !== isoMatch[1]) {
    throw new Error('Missing or invalid Riot publication date');
  }
  return isoMatch[1];
}

interface ParsedLiNode {
  ownText: string;
  children: ParsedLiNode[];
}

function parseUlList(ulHtml: string): ParsedLiNode[] {
  const nodes: ParsedLiNode[] = [];
  let i = 0;
  const lower = ulHtml.toLowerCase();

  while (i < ulHtml.length) {
    const liStart = lower.indexOf('<li', i);
    if (liStart < 0) break;
    const tagEnd = ulHtml.indexOf('>', liStart);
    if (tagEnd < 0) break;

    let depth = 1;
    let pos = tagEnd + 1;
    while (pos < ulHtml.length && depth > 0) {
      const nextOpen = lower.indexOf('<li', pos);
      const nextClose = lower.indexOf('</li>', pos);
      if (nextClose < 0) {
        pos = ulHtml.length;
        break;
      }
      if (nextOpen >= 0 && nextOpen < nextClose && /[\s>]/.test(ulHtml[nextOpen + 3] || '>')) {
        depth++;
        pos = nextOpen + 3;
      } else {
        depth--;
        if (depth === 0) {
          const inner = ulHtml.slice(tagEnd + 1, nextClose);
          nodes.push(parseLiInner(inner));
          pos = nextClose + 5;
          break;
        }
        pos = nextClose + 5;
      }
    }
    i = pos;
  }

  return nodes;
}

function parseLiInner(innerHtml: string): ParsedLiNode {
  const lower = innerHtml.toLowerCase();
  const firstUl = lower.indexOf('<ul');
  if (firstUl < 0) {
    return { ownText: stripTags(innerHtml), children: [] };
  }
  const ownText = stripTags(innerHtml.slice(0, firstUl));
  const rest = innerHtml.slice(firstUl);

  // Extract direct child <ul> blocks
  const children: ParsedLiNode[] = [];
  let pos = 0;
  const restLower = rest.toLowerCase();
  while (pos < rest.length) {
    const ulOpen = restLower.indexOf('<ul', pos);
    if (ulOpen < 0) break;
    let depth = 1;
    let scan = rest.indexOf('>', ulOpen) + 1;
    while (scan < rest.length && depth > 0) {
      const nextO = restLower.indexOf('<ul', scan);
      const nextC = restLower.indexOf('</ul>', scan);
      if (nextC < 0) {
        scan = rest.length;
        break;
      }
      if (nextO >= 0 && nextO < nextC) {
        depth++;
        scan = nextO + 3;
      } else {
        depth--;
        if (depth === 0) {
          children.push(...parseUlList(rest.slice(ulOpen, nextC + 5)));
          scan = nextC + 5;
          break;
        }
        scan = nextC + 5;
      }
    }
    pos = scan;
  }

  return { ownText, children };
}

function extractTopLevelUls(sectionHtml: string): string[] {
  const uls: string[] = [];
  const lower = sectionHtml.toLowerCase();
  let pos = 0;
  while (pos < sectionHtml.length) {
    const start = lower.indexOf('<ul', pos);
    if (start < 0) break;
    const tagEnd = sectionHtml.indexOf('>', start);
    if (tagEnd < 0) break;
    let depth = 1;
    let scan = tagEnd + 1;
    while (scan < sectionHtml.length && depth > 0) {
      const nextO = lower.indexOf('<ul', scan);
      const nextC = lower.indexOf('</ul>', scan);
      if (nextC < 0) {
        scan = sectionHtml.length;
        break;
      }
      if (nextO >= 0 && nextO < nextC) {
        depth++;
        scan = nextO + 3;
      } else {
        depth--;
        if (depth === 0) {
          uls.push(sectionHtml.slice(start, nextC + 5));
          scan = nextC + 5;
          break;
        }
        scan = nextC + 5;
      }
    }
    pos = scan;
  }
  return uls;
}

const articleAliases: Record<string, string> = {
  nunu: 'nunu & willump', vladmir: 'vladimir', '1000 cuts': 'death by a thousand cuts',
  'levelup!': 'level up!', 'makeshift armor i': 'makeshift armor', indomitable: 'the indomitable',
};

function resolveEntityName(rawName: string): EntityLookupEntry | undefined {
  const norm = normalizeNameKey(rawName);
  return ENTITY_NAME_LOOKUP.byNormalized.get(articleAliases[norm] ?? norm);
}

function splitFlatEntityLine(line: string): {
  entityNameEn: string;
  statLabelEn: string;
  before: string;
  after: string;
} | null {
  const arrowParts = line.split('→');
  if (arrowParts.length !== 2) return null;
  const leftSide = arrowParts[0].trim();
  const after = arrowParts[1].trim();

  const colonIdx = leftSide.lastIndexOf(':');
  if (colonIdx < 0) return null;
  const prefix = leftSide.slice(0, colonIdx).trim();
  const before = leftSide.slice(colonIdx + 1).trim();

  // Check if prefix itself has "Entity: Stat"
  const innerColon = prefix.indexOf(':');
  if (innerColon > 0) {
    const candidateEntity = prefix.slice(0, innerColon).trim();
    const stat = prefix.slice(innerColon + 1).trim();
    if (resolveEntityName(candidateEntity)) {
      return { entityNameEn: candidateEntity, statLabelEn: stat, before, after };
    }
  }

  // Match longest known entity name at start of prefix
  const normPrefix = normalizeNameKey(prefix);
  for (const name of ENTITY_NAME_LOOKUP.sortedNamesDesc) {
    if (
      normPrefix === name ||
      normPrefix.startsWith(`${name} `)
    ) {
      const entityNameEn = prefix.slice(0, name.length).trim();
      const statLabelEn = prefix.slice(name.length).trim();
      return {
        entityNameEn: ENTITY_NAME_LOOKUP.byNormalized.get(name)?.nameEn || entityNameEn,
        statLabelEn: statLabelEn || 'Change',
        before,
        after,
      };
    }
  }

  return { entityNameEn: prefix, statLabelEn: '', before, after };
}

function headingMeta(headingText: string): {
  kind: 'balance' | 'bugfix' | 'skip';
  category?: PatchChangeCategory;
  unitCost?: number;
} {
  const clean = headingText.trim().toUpperCase();
  if (clean === 'BUG FIXES') return { kind: 'bugfix' };
  if (clean === 'KNOWN ISSUES') return { kind: 'skip' };
  if (clean === 'TRAITS') return { kind: 'balance', category: 'trait' };
  if (clean === 'AUGMENTS') return { kind: 'balance', category: 'augment' };
  if (clean === 'ITEMS' || clean === 'ARTIFACTS') return { kind: 'balance', category: 'item' };
  if (/^(SYSTEM|LARGE|SMALL|BALANCE) CHANGES$/.test(clean)) return { kind: 'balance' };
  const costMatch = /^CHAMPIONS:\s*TIER\s*(\d+)\+?$/.exec(clean) ?? /^(\d+)-COST(?:\s*\+)?\s*UNITS?$/.exec(clean);
  if (costMatch) {
    return { kind: 'balance', category: 'champion', unitCost: Number(costMatch[1]) };
  }
  return { kind: 'skip' };
}

function parseRichTextSections(
  richHtml: string,
  releaseLabel: string,
  unmappedEntities: Set<string>,
  unknownLabels: Set<string>
): { changes: PatchChange[]; bugFixCount: number } {
  const changes: PatchChange[] = [];
  let bugFixCount = 0;

  // Split by <h2>...</h2> headings
  const headingMatches = [...richHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)];
  const usedIds = new Map<string, number>();

  const makeUniqueId = (baseId: string): string => {
    const count = (usedIds.get(baseId) ?? 0) + 1;
    usedIds.set(baseId, count);
    return count === 1 ? baseId : `${baseId}-${count}`;
  };

  for (let idx = 0; idx < headingMatches.length; idx++) {
    const hMatch = headingMatches[idx];
    const hText = stripTags(hMatch[1]);
    const meta = headingMeta(hText);
    if (meta.kind === 'skip') continue;

    const startIdx = (hMatch.index ?? 0) + hMatch[0].length;
    const endIdx =
      idx + 1 < headingMatches.length
        ? headingMatches[idx + 1].index ?? richHtml.length
        : richHtml.length;
    const sectionHtml = richHtml.slice(startIdx, endIdx);
    const uls = extractTopLevelUls(sectionHtml);

    if (meta.kind === 'bugfix') {
      for (const ul of uls) {
        bugFixCount += parseUlList(ul).length;
      }
      continue;
    }

    const group = /^(Champions|\d+ Cost|Three-star \d+-costs|Crest & Crown Augments|Champion Augments|Prismatic Quests|New Augments|Augments|Gold Outputs)$/i;
    function walk(node: ParsedLiNode, ancestors: string[]) {
      const line = node.ownText.trim();
      if (node.children.length && !line.includes('→')) {
        const path = line ? [...ancestors, line.replace(/:$/, '').trim()] : ancestors;
        for (const child of node.children) walk(child, path);
        return;
      }
      if (!line || group.test(line)) return;
      const [left, right] = line.split('→');
      const note = right === undefined;
      const colon = note ? left.indexOf(':') : left.lastIndexOf(':');
      const flat = splitFlatEntityLine(line);
      let index = ancestors.length - 1;
      while (index >= 0 && !resolveEntityName(ancestors[index])) index--;
      if (index < 0) index = ancestors.findIndex((name) => !group.test(name));
      let name = ancestors[index];
      let prefixes = index < 0 ? [] : ancestors.slice(index + 1);
      let stat = note ? line : colon < 0 ? '' : left.slice(0, colon).trim();
      const candidate = colon > 0 ? left.slice(0, colon).trim() : '';
      if (flat && (!name || resolveEntityName(flat.entityNameEn) && left.includes(flat.entityNameEn + ':'))) {
        name = flat.entityNameEn;
        stat = flat.statLabelEn;
        prefixes = [];
      } else if (note && candidate && (!name || resolveEntityName(candidate))) {
        name = candidate;
        stat = line.slice(colon + 1).trim();
      }
      if (!name || group.test(name)) name = 'System';
      const entity = note && !ancestors.length && !meta.category ? undefined : resolveEntityName(name);
      const category = entity?.category ?? (note ? 'system' : meta.category ?? 'system');
      if (!entity && name !== 'System' && (meta.category || ancestors.length || !note)) {
        unmappedEntities.add(name);
      }
      const unitCost = meta.unitCost ?? entity?.cost;
      const entityId = entity?.id ?? null;
      const labels = prefixes.map((p) => /double up/i.test(p) ? 'Double Up' : p);
      let before = note ? '' : left.slice(colon + 1).trim();
      const inline = !stat && /^(.+?)\s+(\d+%?)$/.exec(left.trim());
      if (inline && !note) {
        stat = inline[1];
        before = inline[2];
      }
      const statLabelEn = [...labels, stat].filter(Boolean).join(': ');
      const after = right?.trim() ?? '';
      changes.push({
        id: makeUniqueId(`${releaseLabel}:${entityId ?? 'system'}:${slugify(statLabelEn)}`),
        category, entityId, entityNameEn: entity?.nameEn || name,
        statLabelEn, statLabelVi: translateStatLabelVi(statLabelEn, unknownLabels),
        before, after, direction: computeChangeDirection(statLabelEn, before, after),
        ...(unitCost !== undefined ? { unitCost } : {}),
        applyStatus: note || !entity || labels.includes('Double Up') ? 'display-only' : 'manual',
      });
    }
    for (const ul of uls) for (const node of parseUlList(ul)) walk(node, []);
  }

  return { changes, bugFixCount };
}

export interface ParsedPatchArticleResult {
  releases: PatchRelease[];
  unmappedEntities: string[];
  unknownStatLabels: string[];
}

export function parsePatchArticleHtml(
  html: string,
  basePatch: string,
  sourceUrl: string
): ParsedPatchArticleResult {
  const unmappedEntities = new Set<string>();
  const unknownLabels = new Set<string>();

  const mainPublishedDate = extractPublishedDateFromHtml(html);

  const midSection = /<section[^>]*id="MID[- ]PATCH(?:%20|[- ])UPDATES"[^>]*>([\s\S]*?)<\/section>/i;
  const midSectionMatch = midSection.exec(html);
  // Riot can place a mid-patch section above or below the base changes.
  const baseHtml = basePatch.endsWith('.1') ? '' : html.replace(midSection, '');

  // Base release (for 19.2+, parse main article balance sections; for 19.1 set launch, changes is [])
  const blades: string[] = [];
  for (const section of baseHtml.matchAll(/<section\b[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/gi)) {
    if (headingMeta(section[1]).kind === 'skip') continue;
    for (const block of section[2].split(/data-testid="character-change-\d+"/i).slice(1)) {
      const title = /data-testid="character-ability-title"[^>]*>([\s\S]*?)<\/p>/i.exec(block);
      const heading = stripTags(title?.[1] ?? '') || section[1];
      const rich = block.split(/data-testid="rich-text-html"[^>]*>/i)[1];
      if (rich) blades.push('<h2>' + heading + '</h2>' + rich);
    }
  }
  const mainRich = blades.length ? blades.join('') :
    [...baseHtml.matchAll(/data-testid="rich-text-html"[^>]*>([\s\S]*?)<\/div><\/div><\/div>/gi)]
      .map((block) => block[1]).join('');
  const { changes: baseChanges, bugFixCount: baseBugFixCount } =
    parseRichTextSections(mainRich, basePatch, unmappedEntities, unknownLabels);

  const releases: PatchRelease[] = [
    {
      label: basePatch,
      basePatch,
      publishedDate: mainPublishedDate,
      sourceUrl,
      changes: baseChanges,
      bugFixCount: baseBugFixCount,
    },
  ];

  if (midSectionMatch) {
    const midHtml = midSectionMatch[1];
    const changeBlocks = midHtml.split(/<div[^>]*data-testid="character-change-\d+"[^>]*>/i).slice(1);

    interface RawMidBlock {
      publishedDate: string;
      richHtml: string;
    }

    const rawMidBlocks: RawMidBlock[] = [];
    for (const block of changeBlocks) {
      const titleMatch = /data-testid="character-ability-title"[^>]*>([\s\S]*?)<\/p>/i.exec(block);
      const isoDate = titleMatch ? parseDateHeadingToIso(stripTags(titleMatch[1]), mainPublishedDate) : null;
      const richIdx = block.indexOf('data-testid="rich-text-html"');
      if (isoDate && rawMidBlocks.at(-1)?.publishedDate !== isoDate) {
        rawMidBlocks.push({ publishedDate: isoDate, richHtml: '' });
      }
      const current = rawMidBlocks.at(-1);
      if (!current || richIdx < 0) continue;
      // Some dates have separate sibling blocks for balance changes and bug fixes.
      if (!isoDate && titleMatch) current.richHtml += '<h2>' + stripTags(titleMatch[1]) + '</h2>';
      current.richHtml += block.slice(block.indexOf('>', richIdx) + 1);
    }

    if (!rawMidBlocks.length) throw new Error(`Cannot date mid-patch updates for ${basePatch}`);
    // Walk mid-patch dates oldest -> newest so letter suffixes (B, C, D...) assign chronologically
    rawMidBlocks.sort((a, b) => a.publishedDate.localeCompare(b.publishedDate));

    let letterCode = 'B'.charCodeAt(0);
    for (const blk of rawMidBlocks) {
      const tentativeLabel =
        LABEL_OVERRIDES[blk.publishedDate] ?? `${basePatch}${String.fromCharCode(letterCode)}`;
      const parsed = parseRichTextSections(
        blk.richHtml,
        tentativeLabel,
        unmappedEntities,
        unknownLabels
      );

      if (parsed.changes.length === 0) {
        // Bug-fix-only date: no letter assigned; fold bugFixCount into previous release
        const prev = releases[releases.length - 1];
        if (prev) {
          prev.bugFixCount += parsed.bugFixCount;
        }
        continue;
      }

      letterCode = tentativeLabel.charCodeAt(tentativeLabel.length - 1) + 1;

      releases.push({
        label: tentativeLabel,
        basePatch,
        publishedDate: blk.publishedDate,
        sourceUrl: `${sourceUrl}#MID-PATCH%20UPDATES`,
        changes: parsed.changes,
        bugFixCount: parsed.bugFixCount,
      });
    }
  }

  return {
    releases,
    unmappedEntities: Array.from(unmappedEntities),
    unknownStatLabels: Array.from(unknownLabels),
  };
}

export function buildPatchReleaseFile(
  articles: Array<{ html: string; basePatch: string; sourceUrl: string }>
): ParsedPatchArticleResult & { file: PatchReleaseFile } {
  const allReleases: PatchRelease[] = [];
  const allUnmapped = new Set<string>();
  const allUnknownLabels = new Set<string>();

  if (!articles.length) throw new Error('No Riot patch articles discovered');
  const ordered = [...articles].sort((a, b) => a.basePatch.localeCompare(b.basePatch, 'en', { numeric: true }));
  for (const art of ordered) {
    const parsed = parsePatchArticleHtml(art.html, art.basePatch, art.sourceUrl);
    allReleases.push(...parsed.releases);
    for (const u of parsed.unmappedEntities) allUnmapped.add(u);
    for (const l of parsed.unknownStatLabels) allUnknownLabels.add(l);
  }

  const currentLabel = allReleases[allReleases.length - 1].label;

  return {
    file: {
      setId: 'TFT19',
      currentLabel,
      releases: allReleases,
    },
    releases: allReleases,
    unmappedEntities: Array.from(allUnmapped),
    unknownStatLabels: Array.from(allUnknownLabels),
  };
}

/** An index page can drop archived articles. A partial response must never roll back a known release. */
export function mergePatchHistory(previous: PatchReleaseFile, fresh: PatchReleaseFile): PatchReleaseFile {
  if (previous.setId !== fresh.setId) throw new Error('Patch set mismatch');
  const releases = [...fresh.releases];
  const bases = new Set(releases.map(r => r.basePatch));
  if (!bases.has(previous.releases.at(-1)?.basePatch ?? '')) {
    throw new Error('Riot index omitted the most recent known patch');
  }
  for (const known of previous.releases) {
    if (!bases.has(known.basePatch)) {
      releases.push(known);
      continue;
    }
    const next = releases.find(r => r.label === known.label);
    if (!next || next.publishedDate !== known.publishedDate) {
      throw new Error(`Riot release missing or re-dated: ${known.label}`);
    }
  }
  releases.sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }));
  for (const [index, row] of releases.entries()) {
    const prior = releases[index - 1];
    if (prior && (prior.publishedDate >= row.publishedDate || prior.label === row.label)) {
      throw new Error(`Inconsistent patch sequence at ${row.label}`);
    }
  }
  return { ...fresh, releases, currentLabel: releases[releases.length - 1].label };
}
