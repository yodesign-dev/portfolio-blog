// Đếm khách quay lại /chill: phần dùng chung của trình duyệt (cohort.ts), API (/api/chill-return)
// và bảng số trong Studio (sanity/components/ReturnPane.tsx).
//
// Mỗi khách thuộc về TUẦN họ đến lần đầu (khoá = ngày thứ Hai của tuần đó, giờ máy khách). Máy khách
// tự nhớ và báo "thêm 1 người vào tuần X đạt mốc Y"; máy chủ chỉ cộng dồn, không biết ai với ai.

// tripListen = tiễn mèo vào ngày chưa pha phin nào (chỉ nghe nhạc / ngắm cảnh), nằm trong trip
export const COHORT_EVENTS = ['new', 'old', 'stay', 'phin', 'trip', 'tripListen', 'back7', 'card', 'back28'] as const
export type CohortEvent = (typeof COHORT_EVENTS)[number]

// Danh sách đóng: mỗi giá trị thành 1 trường trong Sanity (có giới hạn số trường), nên chữ lạ
// trên link không được tạo thêm trường
export const COHORT_SOURCES = ['youtube', 'facebook', 'google', 'social', 'producthunt', 'extension', 'share', 'direct', 'other'] as const
export type CohortSource = (typeof COHORT_SOURCES)[number]
export const COHORT_BROWSERS = ['app', 'inapp', 'apple', 'other'] as const
export type CohortBrowser = (typeof COHORT_BROWSERS)[number]

// Quay lại trong 7 ngày đầu · rồi tuần 2–4. Các mốc khác cũng chỉ tính trong 7 ngày đầu, để tuần
// cũ không cộng thêm mãi và các tuần so được với nhau
export const FIRST_DAYS = 7
export const LATE_DAYS = 28
// Quay lại phải cách lần đầu ít nhất bấy lâu: tải lại trang lúc qua nửa đêm không tính
export const MIN_GAP_MS = 4 * 3_600_000
// Nghe / ngồi đủ bấy phút trong một lần mở trang thì tính "ở đủ 15 phút"
export const COHORT_STAY_MINUTES = 15
// Tuần cũ nhất còn nhận số: 28 ngày + 6 ngày trong tuần + 1 ngày lệch múi giờ
const OPEN_DAYS = LATE_DAYS + 7

export const COHORT_TYPE = 'chillCohort'
// _id có dấu chấm = tài liệu riêng tư của Sanity: chỉ đọc được khi đăng nhập Studio (hoặc có token)
export const cohortId = (week: string) => `${COHORT_TYPE}.${week}`

const DAY_MS = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
// Ngày (không giờ) → mốc UTC, để trừ ngày không vướng giờ mùa hè
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`)
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY_MS)
export const addDays = (day: string, n: number) => new Date(utc(day) + n * DAY_MS).toISOString().slice(0, 10)
export const weekOf = (day: string) => addDays(day, -((new Date(utc(day)).getUTCDay() + 6) % 7))

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
export const isDay = (v: unknown): v is string => typeof v === 'string' && DAY_RE.test(v) && Number.isFinite(utc(v)) && addDays(v, 0) === v

export function isOpenWeek(week: unknown, now = Date.now()): week is string {
  if (!isDay(week) || weekOf(week) !== week) return false
  const age = daysBetween(week, new Date(now).toISOString().slice(0, 10))
  // -1: khách ở múi giờ đi trước UTC đã sang thứ Hai
  return age >= -1 && age <= OPEN_DAYS
}

// ?ref= / ?utm_source= trước, rồi tới trang dẫn sang
export function sourceOf({ref, referrer, ads}: {ref: string; referrer: string; ads?: boolean}): CohortSource {
  if (ads) return 'google'
  const r = ref.toLowerCase()
  if (r && r !== 'none') {
    if (/^(yt|youtube)/.test(r)) return 'youtube'
    if (/^(fb|facebook|messenger)/.test(r)) return 'facebook'
    if (/^google/.test(r)) return 'google'
    if (/^(ext|extension|chrome)/.test(r)) return 'extension'
    if (/^producthunt/.test(r)) return 'producthunt'
    if (/^(thiep|lixi|khoe)/.test(r)) return 'share'
    if (/^(x|twitter|threads|instagram|ig|tiktok|reddit|linkedin|zalo)$/.test(r)) return 'social'
    // Mở từ biểu tượng ứng dụng đã cài
    if (r === 'app') return 'direct'
    return 'other'
  }
  let host = ''
  try {
    host = referrer ? new URL(referrer).hostname.toLowerCase() : ''
  } catch {
    // Trang dẫn sang không phải URL đọc được
  }
  if (!host) return 'direct'
  const at = (...domains: string[]) => domains.some((d) => host === d || host.endsWith(`.${d}`))
  if (at('youtube.com', 'youtu.be')) return 'youtube'
  if (at('facebook.com', 'messenger.com', 'fb.com')) return 'facebook'
  if (/(^|\.)google\.[a-z.]+$/.test(host)) return 'google'
  if (at('producthunt.com')) return 'producthunt'
  if (at('x.com', 't.co', 'twitter.com', 'threads.net', 'threads.com', 'instagram.com', 'tiktok.com', 'reddit.com', 'linkedin.com', 'zalo.me')) return 'social'
  return 'other'
}
