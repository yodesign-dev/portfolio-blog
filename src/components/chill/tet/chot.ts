// "Thầy chốt" (duyệt hướng 2A 10/12/2026): thẻ đầu tab Tổng quan, đọc 5 giây là biết năm nay được gì, tránh gì.
// Ghép từ dữ liệu sẵn có (bốn mặt, màu, quẻ), không thêm phép tính tử vi mới.
// Không nhập tuổi (chỉ gieo quẻ): chốt theo hình trên quẻ. Lời: thay-muop-phan-que.md mục "Thầy chốt".
import type {Loc, LocIcon, LocTier} from './loc'
import type {AspectKey, Fortune} from './tuvi'

export type Chot = {head: string; duoc: string; tranh: string; mung1: string | null}

const HEAD: Record<AspectKey, string> = {
  cong: 'Năm của công danh: cứ làm đều tay, người cần thấy sẽ thấy.',
  tai: 'Năm của túi tiền: lộc có, chỉ cần giữ cho khéo.',
  tinh: 'Năm của tình thân: người thương ở gần, chuyện vui ở nhà.',
  khoe: 'Năm của sức khoẻ: giữ nhịp ăn ngủ là lộc tự tới.',
}
// Mặt cao nhất chỉ 3 sao trở xuống
const HEAD_DEU = 'Năm chậm mà chắc: giữ nhịp, việc gì cũng qua.'
const DUOC: Record<AspectKey, string> = {
  cong: 'công sức được ghi nhận, việc mới cứ mạnh dạn nhận',
  tai: 'có khoản thu thêm, nhớ để dành một phần',
  tinh: 'nhà cửa êm, dễ gặp người hợp ý',
  khoe: 'khoẻ khoắn, hợp bắt đầu một môn thể thao',
}
const TRANH: Record<AspectKey, string> = {
  cong: 'nhảy việc vội, làm chắc từng bước',
  tai: 'cho vay lớn và mua sắm theo hứng',
  tinh: 'nhắn tin lúc đang giận',
  khoe: 'thức khuya, bỏ bữa sáng',
}

const HEAD_TIER: Record<LocTier, string> = {
  'binh-an': 'Năm an lành: không ồn ào mà bền.',
  cat: 'Năm thuận: gieo gì gặt nấy.',
  'dai-cat': 'Năm rực rỡ: lộc tới tận tay.',
}
const ICON: Record<LocIcon, [string, string]> = {
  xu: ['tiền vào đều tay', 'chi tiêu theo hứng'],
  mai: ['việc mới khởi sắc', 'chần chừ để lỡ dịp đầu năm'],
  'banh-chung': ['nhà cửa sum vầy', 'bỏ bữa cơm nhà vì bận'],
  'dua-hau': ['chuyện vui, có chuyến đi xa', 'để chuyện khó dây dưa'],
  de: ['bạn mới hợp cạ, đường dài chậm mà chắc', 'so mình với người khác'],
  phin: ['những buổi rảnh thật đáng', 'ôm việc tới khuya'],
  'long-den': ['ý tưởng hay, có người soi đường', 'ngại hỏi khi chưa rõ'],
  'li-xi': ['quà bất ngờ, có người nhớ tới mình', 'quên nói lời cảm ơn'],
  quat: ['kế hoạch ra quả, sức khoẻ tròn trịa', 'bỏ dở giữa chừng'],
  'phao-hoa': ['ngày được vỗ tay, mục tiêu thành', 'ăn mừng sớm quá'],
}

// Bộ chữ của "Thầy chốt": bản Việt ở trên, bản Anh ở en.ts (CHOT_EN). mung1 null: không hiện dòng Mùng 1
export type ChotText = {
  head: Record<AspectKey, string>
  headDeu: string
  duoc: Record<AspectKey, string>
  tranh: Record<AspectKey, string>
  headTier: Record<LocTier, string>
  icon: Record<LocIcon, [string, string]>
  stars: (label: string, n: number) => string
  mung1: (f: Fortune | null) => string | null
}
const CHOT_VI: ChotText = {
  head: HEAD,
  headDeu: HEAD_DEU,
  duoc: DUOC,
  tranh: TRANH,
  headTier: HEAD_TIER,
  icon: ICON,
  stars: (label, n) => `${label} ${n} sao`,
  mung1: (f) =>
    f ? `Mặc màu ${f.colors.split(',')[0].trim()}, xuất hành hướng Đông cầu tài, giờ Thìn 7–9h.` : 'Xuất hành hướng Đông cầu tài, Tây Nam cầu vui, giờ Thìn 7–9h.',
}

const upper = (t: string) => t[0].toUpperCase() + t.slice(1)

// Mặt mà câu "Được" của hình trên quẻ đang hứa: mặt đó thấp nhất tờ thì không dùng câu này (khỏi vừa khen vừa dặn tránh)
const ICON_MAT: Partial<Record<LocIcon, AspectKey[]>> = {
  xu: ['tai'],
  mai: ['cong'],
  'banh-chung': ['tinh'],
  de: ['tinh'],
  quat: ['cong', 'khoe'],
  'phao-hoa': ['cong'],
}
// Tuổi Sửu, Mùi: mục "Nên tránh" dặn đừng vội đầu năm, ngược với câu "chần chừ để lỡ dịp đầu năm" của hình hoa mai
const CHI_DUNG_VOI = [1, 7]

// i: số thứ tự quẻ trong LOCS, dùng để chia đều câu (29/12/2026: trước đây hoà sao luôn lấy công danh, và "Tránh"
// chép lại dòng "Hạn năm" ngay bên dưới, nên bạn bè xem của nhau thấy trùng)
export function chotOf(f: Fortune | null, loc: Loc, i: number, t: ChotText = CHOT_VI): Chot {
  const [iconDuoc, iconTranh] = t.icon[loc.icon].map((x) => `${upper(x)}.`)
  if (!f) return {head: t.headTier[loc.tier], duoc: iconDuoc, tranh: iconTranh, mung1: t.mung1(null)}
  const stars = f.aspects.map((a) => a.stars)
  const max = Math.max(...stars)
  const min = Math.min(...stars)
  const cau = (a: Fortune['aspects'][number], loi: Record<AspectKey, string>) => `${upper(loi[a.key])} (${t.stars(a.label, a.stars)}).`

  // Mặt cao nhất (hoà thì chia theo số quẻ) đặt câu đầu. "Được": quẻ lẻ nói mặt đó, quẻ chẵn nói theo hình trên quẻ
  const tops = f.aspects.filter((a) => a.stars === max)
  const best = tops[Math.floor(i / 2) % tops.length]
  const nguoc = min < max && f.aspects.some((a) => a.stars === min && ICON_MAT[loc.icon]?.includes(a.key))
  const duoc = i % 2 && !nguoc ? iconDuoc : cau(best, t.duoc)

  // "Tránh": các mặt thấp nhất, từ 3 sao trở xuống. Có mặt 2 sao thì luôn nhắc mặt đó; không thì thêm câu theo hình
  const lows = min <= 3 && min < max ? f.aspects.filter((a) => a.stars === min).map((a) => cau(a, t.tranh)) : []
  const boIcon = loc.icon === 'mai' && CHI_DUNG_VOI.includes(f.chi)
  if (min > 2 && !boIcon) lows.unshift(iconTranh)
  // Bốn mặt bằng nhau mà câu theo hình không dùng được: lấy một mặt khác mặt đang khen, không ghi số sao
  if (!lows.length) lows.push(`${upper(t.tranh[f.aspects.find((a) => a.key !== best.key)!.key])}.`)
  return {head: max <= 3 ? t.headDeu : t.head[best.key], duoc, tranh: lows[i % lows.length], mung1: t.mung1(f)}
}
