// "Thầy chốt" (duyệt hướng 2A 10/12/2026): thẻ đầu tab Tổng quan, đọc 5 giây là biết năm nay được gì, tránh gì.
// Ghép từ dữ liệu sẵn có (bốn mặt, hạn, nên tránh, màu, quẻ), không thêm phép tính tử vi mới.
// Không nhập tuổi (chỉ gieo quẻ): chốt theo hình trên quẻ. Lời: thay-muop-phan-que.md mục "Thầy chốt".
import type {Loc, LocIcon, LocTier} from './loc'
import type {AspectKey, Fortune} from './tuvi'

export type Chot = {head: string; duoc: string; tranh: string; mung1: string}

const HEAD: Record<AspectKey, string> = {
  cong: 'Năm của công danh: cứ làm đều tay, người cần thấy sẽ thấy.',
  tai: 'Năm của túi tiền: lộc có, chỉ cần giữ cho khéo.',
  tinh: 'Năm của tình thân: người thương ở gần, chuyện vui ở nhà.',
  khoe: 'Năm của sức khoẻ: giữ nhịp ăn ngủ là lộc tự tới.',
}
// Mặt cao nhất chỉ 3 sao trở xuống
const HEAD_DEU = 'Năm chậm mà chắc: giữ nhịp, việc gì cũng qua.'
const DUOC: Record<AspectKey, string> = {
  cong: 'được ghi nhận, việc mới cứ mạnh dạn nhận',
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

const upper = (t: string) => t[0].toUpperCase() + t.slice(1)

export function chotOf(f: Fortune | null, loc: Loc): Chot {
  if (!f) {
    const [duoc, tranh] = ICON[loc.icon]
    return {head: HEAD_TIER[loc.tier], duoc: `${upper(duoc)}.`, tranh: `${upper(tranh)}.`, mung1: 'Xuất hành hướng Đông cầu tài, Tây Nam cầu vui, giờ Thìn 7–9h.'}
  }
  // Hoà sao: lấy mặt đứng trước (công danh, tài lộc, tình duyên, sức khoẻ)
  const best = f.aspects.reduce((a, b) => (b.stars > a.stars ? b : a))
  const worst = f.aspects.reduce((a, b) => (b.stars < a.stars ? b : a))
  const tranh =
    worst.stars <= 3 && worst.key !== best.key
      ? `${upper(TRANH[worst.key])} (${worst.label} ${worst.stars} sao).`
      : (f.han ?? f.nenTranh)
  return {
    head: best.stars <= 3 ? HEAD_DEU : HEAD[best.key],
    duoc: `${upper(DUOC[best.key])} (${best.label} ${best.stars} sao).`,
    tranh,
    mung1: `Mặc màu ${f.colors.split(',')[0].trim()}, xuất hành hướng Đông cầu tài, giờ Thìn 7–9h.`,
  }
}
