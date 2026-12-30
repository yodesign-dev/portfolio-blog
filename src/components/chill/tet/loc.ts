// "Lộc của Mướp": lì xì tượng trưng trên trang mở thiệp (duyệt 09/12/2026, bản nháp ở
// ~/Developer/Article/thiep-tet-2027/loc-cua-muop.md). Không có tiền thật: chỉ một câu lộc + icon pixel.
// - Mỗi máy tự gieo một quẻ cho mỗi thiệp rồi nhớ lại (TetFortune): tải lại không đổi, không "săn" lộc.
// - Người gửi không thấy trước (phần soạn thiệp không dùng file này).
// - Chỉ câu vui, tích cực, hợp mọi nhóm người nhận; ≤ 55 ký tự để mảnh giấy không quá 2 dòng.
// - 3 bậc (P2·7, duyệt 09/12/2026, ~/Developer/Article/thiep-tet-2027/thiep-nhom-noi-dung.md):
//   Bình an 65% · Cát 27% · Đại cát 8%.

import type {Lang} from '../i18n'
import {NGUON_LOCS, type NguonLoc} from './que-nguon'

// Lưới 10×10, ký tự là màu trong Pixels (TetFrame.tsx), '.' là trống
export const LOC_ICONS = {
  xu: ['..YYYYYY..', '.YyyyyyyY.', 'YywyyyyyyY', 'YyyyyyyyyY', 'Yyyy..yyyY', 'Yyyy..yyyY', 'YyyyyyyyyY', 'YyyyyyyyyY', '.YyyyyyyY.', '..YYYYYY..'],
  mai: ['.......y..', '..y...yoy.', '.yoy...y..', '..y..k....', '....k..y..', '...k..yoy.', '..k....y..', '.k.y......', 'k.yoy.....', 'k..y......'],
  'banh-chung': ['GGGwGGwGGG', 'GggwggwggG', 'GggwggwggG', 'wwwwwwwwww', 'GggwggwggG', 'GggwggwggG', 'wwwwwwwwww', 'GggwggwggG', 'GggwggwggG', 'GGGwGGwGGG'],
  'dua-hau': ['..........', '..........', 'rrrrrrrrrr', 'rkrrrrrkrr', '.rrrkrrrr.', '.rrrrrrrr.', '..wrrrrw..', '..gwwwwg..', '...gggg...', '..........'],
  de: ['k........k', '.k......k.', '..kwwwwk..', '.swwwwwws.', '..wkwwkw..', '..wwwwww..', '...wOOw...', '...wwww...', '....ww....', '....ss....'],
  phin: ['...ssss...', '..ssssss..', '...ssss...', '.ssssssss.', '..w....w..', '..wkkkkw..', '..wkkkkw..', '..wkkkkw..', '..wwwwww..', '..........'],
  'long-den': ['....yy....', '..rrrrrr..', '.rRrrrrRr.', 'rrRrrrrRrr', 'rrRryyrRrr', 'rrRrrrrRrr', '.rRrrrrRr.', '..rrrrrr..', '....yy....', '....y.....'],
  'li-xi': ['.rrrrrrrr.', '.RRRRRRRR.', '.rRRRRRRr.', '.rrRRRRrr.', '.rrryyrrr.', '.rryyyyrr.', '.rrryyrrr.', '.rrrrrrrr.', '.rrrrrrrr.', '.RRRRRRRR.'],
  quat: ['....k.gg..', '....kggg..', '..oooooo..', '.owoooooo.', 'oowoooooOo', 'oooooooooo', 'ooooooooOo', '.oooooooO.', '..oooooO..', '...OOOO...'],
  'phao-hoa': ['....y.....', '.y..y..y..', '..y.y.y...', '...yyy....', 'yyyywyyyy.', '...yyy....', '..y.r.y...', '.y..r..y..', '....r.....', '....r.....'],
} as const satisfies Record<string, readonly string[]>

// Ô nền sau icon: vàng đất, để ô màu kem (w: mặt dê, thành ly phin, lạt bánh chưng) không chìm vào giấy kem
export const LOC_TILE = '#efc987'

export type LocIcon = keyof typeof LOC_ICONS
export type LocTier = 'binh-an' | 'cat' | 'dai-cat'
// src: câu có nguồn (que-nguon.ts); không có src là lời Mướp viết (42 câu đầu)
export type Loc = {icon: LocIcon; text: string; tier: LocTier; src?: NguonLoc['src']}

export const TIER_LABEL: Record<LocTier, string> = {'binh-an': 'Bình an', cat: 'Cát', 'dai-cat': 'Đại cát'}
export const TIER_LABEL_EN: Record<LocTier, string> = {'binh-an': 'Peaceful', cat: 'Lucky', 'dai-cat': 'Super lucky'}
export const tierLabel = (tier: LocTier, lang: Lang) => (lang === 'en' ? TIER_LABEL_EN : TIER_LABEL)[tier]

const BY_ICON: Record<LocIcon, string[]> = {
  xu: ['Ví mỏng ra đi, ví dày ghé lại.', 'Năm nay tiền vào như nước, tiền ra nhỏ giọt.', 'Có một khoản thưởng đang trên đường tới.', 'Mua gì cũng gặp đúng đợt giảm giá.'],
  mai: ['Việc gì bắt đầu trong tháng Giêng cũng suôn sẻ.', 'Có một tin vui nở đúng lúc bạn cần.', 'Năm nay toàn gặp đèn xanh.', 'Ai gặp bạn đầu năm cũng cười.'],
  'banh-chung': ['Nhà đông vui, bữa nào cũng có người gắp thức ăn cho.', 'Cả năm no đủ, vuông vức như bánh chưng.', 'Có người nhà âm thầm tự hào về bạn.'],
  'dua-hau': ['Bổ dưa đỏ au: năm nay đỏ cả tình lẫn tiền.', 'Mùa hè này có một chuyến đi biển thật vui.', 'Chuyện khó cắt một nhát là gọn.'],
  de: ['Năm Mùi: việc gì cũng dê dàng.', 'Dốc nào cũng leo tới đỉnh, chậm mà chắc.', 'Có một người bạn mới hợp cạ như quen từ lâu.', 'Cỏ ở đâu cũng xanh, nhất là chỗ bạn đứng.'],
  phin: ['Tháng 3 có người mời bạn cà phê.', 'Có một buổi chiều thật rảnh, chỉ để ngồi nghe nhạc.', 'Mỗi sáng đều có một ly ngon chờ sẵn.', 'Mướp giữ cho bạn một chỗ ngồi cạnh cửa sổ.'],
  'long-den': ['Có một ý tưởng hay lóe lên lúc bạn ít ngờ nhất.', 'Đi đâu cũng có người soi đường.', 'Đêm nào cũng ngủ ngon, sáng dậy thấy nhẹ tênh.'],
  'li-xi': ['Có một món quà bất ngờ từ người bạn không ngờ.', 'Lì xì năm nay nhận nhiều hơn phát.', 'Có người nhớ ngày vui của bạn mà không cần nhắc.'],
  quat: ['Cây nhà trĩu quả: kế hoạch nào cũng ra kết quả.', 'Sức khỏe tròn trịa, căng tràn cả năm.', 'Năm nay ăn gì cũng ngon, ngủ gì cũng say.'],
  'phao-hoa': [
    'Có một ngày bạn được vỗ tay thật to.',
    'Một mục tiêu ấp ủ lâu nay sẽ "bùm" thành công.',
    'Có một cuộc hẹn vui đến mức không muốn về.',
    'Lương về đúng hẹn, tháng nào cũng vậy.',
    'Năm nay việc gì làm cũng thấy vui.',
  ],
}

// Cát: câu có tiền, quà, thành công rõ ràng (nâng bậc từ danh sách trên). Còn lại là Bình an
const CAT = new Set([
  'Năm nay tiền vào như nước, tiền ra nhỏ giọt.',
  'Có một khoản thưởng đang trên đường tới.',
  'Việc gì bắt đầu trong tháng Giêng cũng suôn sẻ.',
  'Bổ dưa đỏ au: năm nay đỏ cả tình lẫn tiền.',
  'Năm Mùi: việc gì cũng dê dàng.',
  'Có một món quà bất ngờ từ người bạn không ngờ.',
  'Lì xì năm nay nhận nhiều hơn phát.',
  'Cây nhà trĩu quả: kế hoạch nào cũng ra kết quả.',
  'Một mục tiêu ấp ủ lâu nay sẽ "bùm" thành công.',
])

const DAI_CAT: {icon: LocIcon; text: string}[] = [
  {icon: 'xu', text: 'Tiền vào cửa trước, lộc vào cửa sau.'},
  {icon: 'mai', text: 'Mười hai tháng, tháng nào cũng có tin vui.'},
  {icon: 'phao-hoa', text: 'Điều bạn mong nhất năm nay sẽ thành thật.'},
  {icon: 'li-xi', text: 'Lộc to nhất năm đang chờ bạn mở.'},
  {icon: 'de', text: 'Năm của Dê, mà bạn là người hên nhất.'},
  {icon: 'long-den', text: 'Đi đâu cũng gặp quý nhân, làm gì cũng có người đỡ.'},
]

// Lộc chọn theo số thứ tự trong danh sách này (ảnh khoe lộc cũng dùng số này): thêm, bớt hay xếp lại câu
// là đổi lộc của mọi link cũ. Lộc chỉ để vui nên chấp nhận được, nhưng đừng sửa danh sách giữa mùa Tết
export const LOCS: Loc[] = [
  ...(Object.keys(BY_ICON) as LocIcon[]).flatMap((icon) => BY_ICON[icon].map((text): Loc => ({icon, text, tier: CAT.has(text) ? 'cat' : 'binh-an'}))),
  ...DAI_CAT.map((l): Loc => ({...l, tier: 'dai-cat'})),
  // Trộn câu có nguồn (duyệt 18/12/2026): tục ngữ Huỳnh Tịnh Của 1897 + cặp Kiều đoàn viên, nối sau 42 câu cũ
  ...NGUON_LOCS,
]

// Dòng nguồn dưới mảnh quẻ và trên ảnh khoe (Điều 23 Luật SHTT: dẫn xuất xứ). null: lời Mướp
export function locSource(loc: Loc, lang: Lang = 'vi'): string | null {
  if (!loc.src) return null
  if (lang === 'en') return loc.src.kind === 'kieu' ? `The Tale of Kiều · Nguyễn Du · lines ${loc.src.cau}–${loc.src.cau + 1}` : 'Vietnamese proverb · Huỳnh Tịnh Của, 1897'
  return loc.src.kind === 'kieu' ? `Truyện Kiều · Nguyễn Du · câu ${loc.src.cau}–${loc.src.cau + 1}` : 'Tục ngữ · Huỳnh Tịnh Của, 1897'
}

// Lời giải của sách (chỉ tục ngữ có lời giải sạch lỗi in)
export function locGiai(loc: Loc): string | null {
  return loc.src?.kind === 'tuc-ngu' ? (loc.src.giai ?? null) : null
}

const IDX_BY_TIER: Record<LocTier, number[]> = {'binh-an': [], cat: [], 'dai-cat': []}
LOCS.forEach((l, i) => IDX_BY_TIER[l.tier].push(i))

// Tỷ lệ % mỗi bậc (cộng lại 100)
const TIER_ODDS: [LocTier, number][] = [
  ['dai-cat', 8],
  ['cat', 27],
  ['binh-an', 65],
]

// Quẻ của chính mình (cửa "Xin quẻ", TetHub): lưu như quẻ thiệp với khoá chill-tet-loc:toi.
// Khoá của thiệp luôn có dấu | (câu|theme|tên) nên không đụng nhau
export const SELF_QUE = 'toi'
export const QUE_PREFIX = 'chill-tet-loc:'

export function readSelfQue(): number | null {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(QUE_PREFIX + SELF_QUE) ?? 'null')
    const i = typeof v === 'number' ? v : v && typeof v === 'object' && 'i' in v ? Number(v.i) : NaN
    return Number.isInteger(i) && LOCS[i] ? i : null
  } catch {
    return null
  }
}

// Quẻ đã ra trên máy này (30/12/2026): cả nhà chuyền nhau một điện thoại thì không ai trùng ai cho tới khi ra hết bộ.
// Chỉ lưu số thứ tự quẻ, không tên, không ngày sinh. Giữ thêm một bản trong bộ nhớ khi trình duyệt chặn localStorage
const SEEN_KEY = 'chill-tet-da-ra'
let seenHere: number[] = []

function readSeen(): Set<number> {
  const seen = new Set(seenHere)
  const add = (raw: string | null) => {
    try {
      const v: unknown = JSON.parse(raw ?? 'null')
      for (const x of Array.isArray(v) ? v : [v]) {
        const i = Number(x && typeof x === 'object' && 'i' in x ? x.i : (x ?? NaN))
        if (Number.isInteger(i) && LOCS[i]) seen.add(i)
      }
    } catch {}
  }
  try {
    const ls = window.localStorage
    add(ls.getItem(SEEN_KEY))
    // Quẻ của mình và quẻ trong các thiệp đã mở, kể cả gieo trước khi có danh sách này
    for (let k = 0; k < ls.length; k++) {
      const key = ls.key(k)
      if (key?.startsWith(QUE_PREFIX)) add(ls.getItem(key))
    }
  } catch {}
  return seen
}

// Gọi lúc que lật ra số (bỏ ngang trước đó thì quẻ coi như chưa ra). Ra hết bộ thì ghi lại từ đầu
export function rememberQue(i: number) {
  const seen = readSeen()
  seenHere = seen.size >= LOCS.length ? [i] : [...seen.add(i)]
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(seenHere))
  } catch {}
}

// Mỗi người gieo một lần (TetFortune nhớ kết quả theo thiệp). Chọn bậc theo tỷ lệ trong các bậc còn quẻ, rồi chọn câu
export function drawLocIndex(): number {
  const seen = readSeen()
  const left = (tier: LocTier) => IDX_BY_TIER[tier].filter((i) => !seen.has(i))
  let pools = TIER_ODDS.map(([tier, odds]) => ({odds, list: left(tier)})).filter((p) => p.list.length)
  if (!pools.length) pools = TIER_ODDS.map(([tier, odds]) => ({odds, list: IDX_BY_TIER[tier]}))
  const r = new Uint32Array(2)
  crypto.getRandomValues(r)
  let roll = r[0] % pools.reduce((sum, p) => sum + p.odds, 0)
  const pool = pools.find((p) => (roll -= p.odds) < 0) ?? pools[pools.length - 1]
  return pool.list[r[1] % pool.list.length]
}
