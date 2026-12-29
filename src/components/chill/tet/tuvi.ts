// "Thầy Mướp phán quẻ" (P2·7b, duyệt 09/12/2026, ~/Developer/Article/thiep-tet-2027/thay-muop-phan-que.md).
// Tử vi dân gian cho năm Đinh Mùi 2027, tính hoàn toàn trên máy người dùng: ngày sinh, giới tính, tên gọi
// KHÔNG gửi lên máy chủ, không vào link, không vào số liệu đo.
// - Năm âm lịch: thuật toán âm lịch Việt Nam của Hồ Ngọc Đức, múi giờ +7. Đã kiểm 14 ngày Tết 1950–2027,
//   gồm 1968, 1985 (Tết 21/1), 2007 là các năm Việt Nam lệch Trung Quốc.
// - Sao chiếu mệnh (Cửu Diệu): tuổi mụ 2027 = 2028 − năm sinh âm, chia 9 lấy dư, bảng riêng nam / nữ.
//   Đã khớp 18 năm sinh × 2 giới với bảng sao 2027 của Điện máy Xanh (04/12/2026).
// - Can Chi, nạp âm (Lục thập hoa giáp), tam hợp / lục hợp / xung / hại với Mùi, Tam Tai, màu ngũ hành, số Hà Đồ.
// - Hạn (Bát hạn): tuổi mụ, tuổi tròn chục lặp hạn năm trước, nam đi xuôi, nữ đi ngược. Đã khớp 71 năm sinh
//   (1946–2016) × 2 giới với bảng hạn 2027 của ngaydep.com (09/12/2026).
// - Kim Lâu: tuổi mụ chia 9 dư 1, 3, 6, 8. Hoang Ốc: 6 cung, mốc chục 10 → Nhất Cát … 60 → Lục Hoang Ốc,
//   mỗi năm lẻ bước 1 cung (dienmayxanh.com, ví dụ 33 tuổi → Lục Hoang Ốc).
// - Mùng 1 Tết Đinh Mùi: thứ Bảy 6/2/2027, ngày Bính Thìn: Hỷ thần Tây Nam, Tài thần chính Đông.
// - Bốn mặt (công danh, tài lộc, tình duyên, sức khoẻ): không có bảng truyền thống, là lời Mướp ghép từ sao,
//   hạn, tuổi và mệnh (2–5 sao, không cho 1 sao). Nội dung: thay-muop-phan-que.md, mục "Lá số 3 tab".
// Tử vi là tín ngưỡng dân gian: giao diện luôn ghi "Mướp phán cho vui". Câu xấu nói nhẹ, không doạ.

const PI = Math.PI, F = Math.floor
function jd(dd: number, mm: number, yy: number) { const a = F((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3; let j = dd + F((153 * m + 2) / 5) + 365 * y + F(y / 4) - F(y / 100) + F(y / 400) - 32045; if (j < 2299161) j = dd + F((153 * m + 2) / 5) + 365 * y + F(y / 4) - 32083; return j }
function newMoon(k: number, tz: number) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180
  let J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
  J += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
  const Mp = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
  const Fa = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
  let C = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M)
  C = C - 0.4068 * Math.sin(Mp * dr) + 0.0161 * Math.sin(dr * 2 * Mp) - 0.0004 * Math.sin(dr * 3 * Mp)
  C = C + 0.0104 * Math.sin(dr * 2 * Fa) - 0.0051 * Math.sin(dr * (M + Mp)) - 0.0074 * Math.sin(dr * (M - Mp)) + 0.0004 * Math.sin(dr * (2 * Fa + M))
  C = C - 0.0004 * Math.sin(dr * (2 * Fa - M)) - 0.0006 * Math.sin(dr * (2 * Fa + Mp)) + 0.001 * Math.sin(dr * (2 * Fa - Mp)) + 0.0005 * Math.sin(dr * (2 * Mp + M))
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2
  return F(J + C - dt + 0.5 + tz / 24)
}
function sunLong(jdn: number, tz: number) {
  const T = (jdn - 2451545.5 - tz / 24) / 36525, T2 = T * T, dr = PI / 180
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  const DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M)
  let L = (L0 + DL) * dr; L -= PI * 2 * F(L / (PI * 2)); return F((L / PI) * 6)
}
function month11(yy: number, tz: number) { const k = F((jd(31, 12, yy) - 2415021) / 29.530588853); let nm = newMoon(k, tz); if (sunLong(nm, tz) >= 9) nm = newMoon(k - 1, tz); return nm }
function leapOffset(a11: number, tz: number) { const k = F((a11 - 2415021.076998695) / 29.530588853 + 0.5); let last = 0, i = 1, arc = sunLong(newMoon(k + i, tz), tz); do { last = arc; i++; arc = sunLong(newMoon(k + i, tz), tz) } while (arc !== last && i < 14); return i - 1 }
function solar2lunar(dd: number, mm: number, yy: number, tz = 7) {
  const day = jd(dd, mm, yy), k = F((day - 2415021.076998695) / 29.530588853)
  let ms = newMoon(k + 1, tz); if (ms > day) ms = newMoon(k, tz)
  let a11 = month11(yy, tz), b11 = a11, ly: number
  if (a11 >= ms) { ly = yy; a11 = month11(yy - 1, tz) } else { ly = yy + 1; b11 = month11(yy + 1, tz) }
  const ld = day - ms + 1, diff = F((ms - a11) / 29); let leap = 0, lm = diff + 11
  if (b11 - a11 > 365) { const lo = leapOffset(a11, tz); if (diff >= lo) { lm = diff + 10; if (diff === lo) leap = 1 } }
  if (lm > 12) lm -= 12
  if (lm >= 11 && diff < 4) ly -= 1
  return {day: ld, month: lm, year: ly, leap}
}

const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý']
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi']
const NAP_AM = [
  'Hải Trung Kim', 'Lô Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim',
  'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy',
]

export type Element = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ'

// Mệnh gặp năm Thiên Hà Thủy (2027) · màu theo ngũ hành tương sinh · số theo Hà Đồ
const MENH: Record<Element, {text: string; colors: string; numbers: string}> = {
  Mộc: {text: 'Cây gặp mưa: năm sinh sôi, gieo gì gặt nấy.', colors: 'xanh lá, xanh dương, đen', numbers: '3, 8'},
  Kim: {text: 'Kim sinh Thủy: cho đi nhiều, nhớ giữ lại phần mình.', colors: 'trắng, ánh kim, vàng đất', numbers: '4, 9'},
  Thủy: {text: 'Nước gặp nước: bình hoà, êm như dòng sông.', colors: 'xanh dương, đen, trắng', numbers: '1, 6'},
  Hỏa: {text: 'Lửa gặp nước: giữ bình tĩnh là thắng.', colors: 'đỏ, hồng, tím, xanh lá', numbers: '2, 7'},
  Thổ: {text: 'Thổ chặn được Thủy: năm nay bạn làm chủ cuộc chơi.', colors: 'vàng, nâu, đỏ cam', numbers: '5, 0'},
}

// Tuổi (theo con giáp) với năm Đinh Mùi
const TAM_TAI = ' Đây cũng là năm cuối Tam Tai, qua năm là nhẹ.'
const BINH_HOA = 'Bình hoà với năm Mùi: năm nay mình tự vẽ đường đi.'
const TUOI: string[] = [
  'Lục hại với năm Mùi: cẩn thận lời ngọt, việc gì cũng kiểm lại một lần.',
  'Xung với năm Mùi: đừng vội đổi việc lớn, làm chắc từng bước.',
  BINH_HOA,
  'Tam hợp với năm Mùi: người giúp nhiều hơn người cản.' + TAM_TAI,
  'Tứ hành xung với năm Mùi: va chạm nhỏ thôi, nhường một câu là êm.',
  BINH_HOA,
  'Lục hợp với năm Mùi: năm của những cái bắt tay đẹp.',
  'Năm tuổi của bạn! Năm của mình thì cứ tự tin, chỉ cần chậm mà chắc.' + TAM_TAI,
  BINH_HOA,
  BINH_HOA,
  'Tứ hành xung với năm Mùi: va chạm nhỏ thôi, nhường một câu là êm.',
  'Tam hợp với năm Mùi: người giúp nhiều hơn người cản.' + TAM_TAI,
]

// Cửu Diệu: số thứ tự dùng trong ảnh khoe (?sao=)
export const SAO = ['La Hầu', 'Thổ Tú', 'Thủy Diệu', 'Thái Bạch', 'Thái Dương', 'Vân Hớn', 'Kế Đô', 'Thái Âm', 'Mộc Đức'] as const
const SAO_TEXT: string[] = [
  'năm nên giữ lời, tránh thị phi. Sống tử tế là qua, có Mướp canh rồi.',
  'hơi nhiều việc lặt vặt. Việc gì cũng chốt rõ ràng là êm.',
  'tài lộc khá, chỉ cần cẩn thận lời nói. Nói ít, nghe nhiều là thắng.',
  'ví dễ mỏng. Món gì muốn mua cứ để qua một đêm, sáng ra vẫn muốn thì mua.',
  'năm sáng nước, việc đi xa, việc ngoài trời đều thuận.',
  'dễ nóng, dễ va chạm. Uống trà nhiều hơn cà phê, nói chậm lại một nhịp.',
  'chuyện buồn vặt có thể ghé, nhưng đi xa làm ăn lại hay gặp may.',
  'êm đềm, tình cảm và tiền bạc đều khá, nhất là nửa cuối năm.',
  'lành tính, có quý nhân, chuyện vui về nhà cửa, học hành.',
]
// tuổi mụ % 9 → sao (0 là chia hết)
const SAO_NAM = [8, 0, 1, 2, 3, 4, 5, 6, 7]
const SAO_NU = [2, 6, 5, 8, 7, 1, 0, 4, 3]

// Bát hạn theo thứ tự nam đi xuôi (nữ đi ngược)
export const HAN = ['Huỳnh Tuyền', 'Tam Kheo', 'Ngũ Mộ', 'Thiên Tinh', 'Toán Tận', 'Thiên La', 'Địa Võng', 'Diêm Vương'] as const
const HAN_TEXT: string[] = [
  'để ý sức khoẻ, việc lớn đừng ôm một mình.',
  'tay chân dễ va quẹt, đi đường chậm lại một nhịp.',
  'dễ hao tiền vặt, giữ ví chặt hơn một chút.',
  'dễ dính thị phi, giấy tờ đọc kỹ rồi hãy ký.',
  'tiền vào rồi dễ ra, đừng đầu tư theo phong trào.',
  'hay lo vặt, việc gì xong việc nấy là nhẹ đầu.',
  'tránh chuyện giấy tờ mập mờ, thẳng thắn là qua.',
  'người thân ở xa, nhớ gọi điện hỏi thăm nhiều hơn.',
]
function hanOf(tuoiMu: number, g: 'nam' | 'nu'): number {
  const n = tuoiMu - Math.floor(tuoiMu / 10)
  return (((g === 'nam' ? n - 1 : 69 - n) % 8) + 8) % 8
}

const KIM_LAU: Record<number, string> = {1: 'Kim Lâu Thân', 3: 'Kim Lâu Thê', 6: 'Kim Lâu Tử', 8: 'Kim Lâu Lục Súc'}
const HOANG_OC = ['Nhất Cát', 'Nhì Nghi', 'Tam Địa Sát', 'Tứ Tấn Tài', 'Ngũ Thọ Tử', 'Lục Hoang Ốc']
const HOANG_OC_TOT = [true, true, false, true, false, false]
function hoangOc(tuoiMu: number): number {
  return (Math.floor(tuoiMu / 10) - 1 + (tuoiMu % 10)) % 6
}

// Bốn mặt: mỗi mặt 4 mức (2–5 sao)
export type AspectKey = 'cong' | 'tai' | 'tinh' | 'khoe'
const ASPECT_LABEL: Record<AspectKey, string> = {cong: 'Công danh', tai: 'Tài lộc', tinh: 'Tình duyên', khoe: 'Sức khoẻ'}
const ASPECT_TEXT: Record<AspectKey, [string, string, string, string]> = {
  cong: [
    'Năm giữ ghế: chưa vội nhảy việc, làm chắc từng bước là qua.',
    'Bình bình mà chắc: giữ nhịp, học thêm một nghề tay trái là đẹp.',
    'Đường thuận: làm đều tay là có tiếng, cuối năm dễ có tin vui.',
    'Năm bứt tốc: việc mới cứ nhận, người cần thấy đều đang nhìn.',
  ],
  tai: [
    'Ví dễ mỏng: món gì muốn mua cứ để qua một đêm, khoan cho vay lớn.',
    'Đủ tiêu, dư chút ít. Ghi lại chi tiêu là ví tự dày lên.',
    'Thu nhập khá, có khoản bất ngờ. Để dành một phần cho Tết sau.',
    'Tiền vào cửa trước, lộc vào cửa sau. Nhớ mua thêm heo đất.',
  ],
  tinh: [
    'Dễ hiểu lầm vặt: nói chậm, nghe nhiều, đừng nhắn tin lúc đang giận.',
    'Êm êm: mỗi ngày hỏi han nhau một câu là đủ ấm.',
    'Tình cảm êm, nhà cửa vui. Hẹn nhau cuối tuần đều đặn là thêm điểm.',
    'Duyên tới tận cửa: ai một mình thì mở lòng, ai có đôi thì ngọt như mứt.',
  ],
  khoe: [
    'Để ý giấc ngủ và tay chân, khám tổng quát đầu năm cho yên tâm.',
    'Giữ nhịp ăn ngủ là ổn. Đi bộ 20 phút mỗi ngày là quà cho mình.',
    'Sức khoẻ ổn, chỉ cần ngủ đủ giấc và bớt trà sữa.',
    'Khoẻ như Mướp sau bữa cá: năm hợp bắt đầu một môn thể thao mới.',
  ],
}
// Sao: tốt +1 (Thái Dương, Thái Âm, Mộc Đức), vừa 0, cần giữ −1 (La Hầu, Kế Đô, Thái Bạch). Thứ tự như SAO
const SAO_DIEM = [-1, 0, 0, -1, 1, 0, -1, 1, 1]
// Sao, hạn nghiêng riêng từng mặt
const SAO_MAT: Partial<Record<AspectKey, number>>[] = [
  {cong: -1}, {}, {tai: 1}, {tai: -1}, {cong: 1, khoe: 1}, {tinh: -1}, {tinh: -1, cong: 1}, {tinh: 1}, {tinh: 1, khoe: 1},
]
const HAN_MAT: Partial<Record<AspectKey, number>>[] = [{khoe: -1}, {khoe: -1}, {tai: -1}, {cong: -1}, {tai: -1}, {cong: -1}, {cong: -1}, {tinh: -1}]
// Tuổi với năm Mùi theo con giáp: hợp +1, xung / hại −1
const TUOI_DIEM = [-1, -1, 0, 1, -1, 0, 1, 0, 0, 0, -1, 1]
const MENH_DIEM: Record<Element, number> = {Mộc: 1, Thổ: 1, Kim: 0, Thủy: 0, Hỏa: -1}

const NEN_LAM: Record<Element, string> = {
  Mộc: 'Bắt đầu việc mới, trồng một cái cây, học thêm một kỹ năng.',
  Kim: 'Giúp người nhưng nhớ giữ phần mình, mở thêm một khoản tiết kiệm.',
  Thủy: 'Đi đây đi đó, kết thêm bạn mới, đi biển một chuyến.',
  Hỏa: 'Uống trà, đi bộ buổi sáng. Việc lớn chờ đầu óc nguội rồi quyết.',
  Thổ: 'Nhận vai cầm trịch việc nhóm, mua sắm đồ bền dùng lâu.',
}
// Theo con giáp với năm Mùi
const NEN_TRANH: string[] = [
  'Ký giấy tờ khi chưa đọc kỹ, tin lời ngọt quá nhanh.',
  'Đổi việc lớn, chuyển nhà vội trong nửa đầu năm.',
  'Ngồi chờ thời: năm nay tự chủ động thì mới có.',
  'Hứa với quá nhiều người cùng lúc.',
  'Cãi tay đôi, nhất là trên mạng.',
  'Ngồi chờ thời: năm nay tự chủ động thì mới có.',
  'Hứa với quá nhiều người cùng lúc.',
  'Vội vàng việc lớn đầu năm. Năm tuổi cứ chậm mà chắc.',
  'Ngồi chờ thời: năm nay tự chủ động thì mới có.',
  'Ngồi chờ thời: năm nay tự chủ động thì mới có.',
  'Cãi tay đôi, nhất là trên mạng.',
  'Hứa với quá nhiều người cùng lúc.',
]

// Mùng 1 Tết: giống nhau cho mọi người
export const XUAT_HANH = {
  ngay: 'Mùng 1 Tết (thứ Bảy 6/2/2027) là ngày Bính Thìn.',
  huong: 'Hỷ thần ở Tây Nam, Tài thần ở chính Đông.',
  gio: 'Giờ đẹp: Thìn 7–9h, Tỵ 9–11h, Thân 15–17h, Dậu 17–19h.',
}

export type Gender = 'nam' | 'nu' | 'khac'
export type Profile = {name: string; d: number; m: number; y: number; g: Gender}

export type Fortune = {
  lunarYear: number
  canChi: string
  chi: number
  napAm: string
  element: Element
  sao: number | null
  saoText: string | null
  tuoi: string
  menh: string
  colors: string
  numbers: string
  tuoiMu: number
  han: string | null
  // Số thứ tự hạn trong HAN (bản tiếng Anh tra lời theo số này)
  hanSo: number | null
  aspects: {key: AspectKey; label: string; stars: number; text: string}[]
  // Cưới hỏi, làm nhà theo lệ xem tuổi (Kim Lâu, Hoang Ốc, Tam Tai); null khi chưa tới tuổi
  cuoi: {ok: boolean; text: string} | null
  nha: {ok: boolean; text: string} | null
  nenLam: string
  nenTranh: string
}

const YEAR = 2027

export function validDate(d: number, m: number, y: number): boolean {
  if (![d, m, y].every(Number.isInteger) || y < 1920 || m < 1 || m > 12 || d < 1) return false
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCDate() === d && dt.getUTCMonth() === m - 1 && dt.getTime() <= Date.now()
}

export function fortuneOf(p: Profile): Fortune {
  const ly = solar2lunar(p.d, p.m, p.y).year
  const chi = (ly + 8) % 12
  const napAm = NAP_AM[Math.floor((((ly - 4) % 60) + 60) % 60 / 2)]
  const element = napAm.split(' ').pop() as Element
  const tuoiMu = YEAR - ly + 1
  const sao = p.g === 'khac' ? null : (p.g === 'nam' ? SAO_NAM : SAO_NU)[tuoiMu % 9]
  // Hạn tính từ 10 tuổi mụ, cần giới tính như sao
  const han = p.g === 'khac' || tuoiMu < 10 ? null : hanOf(tuoiMu, p.g)
  // Mốc giữa 4 sao: thiệp Tết nghiêng về vui, sao/hạn/tuổi xấu kéo xuống tối đa còn 2
  const base = {cong: 4, tai: 4, tinh: 4, khoe: 4}
  const sd = sao === null ? 0 : SAO_DIEM[sao]
  base.cong += sd + TUOI_DIEM[chi]
  base.tai += sd + MENH_DIEM[element]
  base.tinh += TUOI_DIEM[chi]
  base.khoe += MENH_DIEM[element]
  for (const bonus of [sao === null ? {} : SAO_MAT[sao], han === null ? {} : HAN_MAT[han]])
    for (const [k, v] of Object.entries(bonus) as [AspectKey, number][]) base[k] += v
  const aspects = (Object.keys(base) as AspectKey[]).map((k) => {
    const stars = Math.min(5, Math.max(2, base[k]))
    return {key: k, label: ASPECT_LABEL[k], stars, text: ASPECT_TEXT[k][stars - 2]}
  })
  const kimLau = KIM_LAU[tuoiMu % 9] ?? null
  const tamTai = chi === 11 || chi === 3 || chi === 7
  const oc = hoangOc(tuoiMu)
  const flags = (list: (string | null)[]) => list.filter(Boolean).join(', ')
  // Lệ cũ hay xem Kim Lâu theo tuổi cô dâu; nam thì ghi chú thêm
  const cuoiBad = flags([kimLau ? `phạm ${kimLau}` : null, tamTai ? 'đang Tam Tai' : null])
  const cuoi =
    tuoiMu < 18
      ? null
      : {
          ok: !cuoiBad,
          text:
            (cuoiBad ? `Tuổi mụ ${tuoiMu}: ${cuoiBad}. Nhiều nhà vẫn cưới, chỉ chọn ngày kỹ hơn.` : `Tuổi mụ ${tuoiMu}: không phạm Kim Lâu, không Tam Tai. Hợp cưới hỏi.`) +
            (p.g === 'nam' ? ' Lệ cũ thường xem theo tuổi cô dâu.' : ''),
        }
  const nhaBad = flags([kimLau ? `phạm ${kimLau}` : null, HOANG_OC_TOT[oc] ? null : `cung ${HOANG_OC[oc]}`, tamTai ? 'đang Tam Tai' : null])
  const nha =
    tuoiMu < 18
      ? null
      : {
          ok: !nhaBad,
          text: nhaBad ? `${nhaBad[0].toUpperCase()}${nhaBad.slice(1)}. Lệ cũ hay mượn tuổi người khác đứng ra động thổ.` : `Cung ${HOANG_OC[oc]}, không phạm Kim Lâu, không Tam Tai. Hợp làm nhà.`,
        }
  return {
    lunarYear: ly,
    canChi: `${CAN[(ly + 6) % 10]} ${CHI[chi]}`,
    chi,
    napAm,
    element,
    sao,
    saoText: sao === null ? null : `Sao ${SAO[sao]} chiếu: ${SAO_TEXT[sao]}`,
    tuoi: TUOI[chi],
    menh: `Mệnh ${element}. ${MENH[element].text}`,
    colors: MENH[element].colors,
    numbers: MENH[element].numbers,
    tuoiMu,
    han: han === null ? null : `Hạn ${HAN[han]}: ${HAN_TEXT[han]}`,
    hanSo: han,
    aspects,
    cuoi,
    nha,
    nenLam: NEN_LAM[element],
    nenTranh: NEN_TRANH[chi],
  }
}
