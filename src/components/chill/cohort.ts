// Đếm khách quay lại /chill, phần trên máy khách (xem cohort-shared.ts).
//
// localStorage `chill:cohort` nhớ ngày đến đầu tiên, nguồn, loại trình duyệt và những mốc đã đạt / đã
// báo. Mỗi mốc báo đúng 1 lần; gửi hỏng thì lần ghé sau gửi lại. Không có mã nhận dạng nào được gửi đi.

import {isStandalone} from './install'
import {notTracked} from '@/lib/notrack'
import {
  COHORT_BROWSERS,
  COHORT_EVENTS,
  COHORT_SOURCES,
  FIRST_DAYS,
  LATE_DAYS,
  MIN_GAP_MS,
  dayOf,
  daysBetween,
  isDay,
  sourceOf,
  weekOf,
  type CohortBrowser,
  type CohortEvent,
  type CohortSource,
} from './cohort-shared'

const KEY = 'chill:cohort'
const RETRY_WAIT_MS = 3000

export type CohortState = {
  // Lần đầu: ngày theo giờ máy + thời điểm. Khách cũ từ trước khi có bộ đếm: old = true, chỉ báo 1 lần
  day: string
  at: number
  old?: true
  src: CohortSource
  br: CohortBrowser
  hit: CohortEvent[]
  sent: CohortEvent[]
}

const events = (v: unknown) => COHORT_EVENTS.filter((e) => Array.isArray(v) && v.includes(e))

export function parseCohort(raw: unknown): CohortState | null {
  const s = raw as Partial<CohortState> | null
  if (!s || typeof s !== 'object' || !isDay(s.day) || !Number.isFinite(s.at)) return null
  return {
    day: s.day,
    at: Number(s.at),
    ...(s.old === true ? {old: true as const} : {}),
    src: COHORT_SOURCES.includes(s.src!) ? s.src! : 'other',
    br: COHORT_BROWSERS.includes(s.br!) ? s.br! : 'other',
    hit: events(s.hit),
    sent: events(s.sent),
  }
}

// Lần ghé này có tính là quay lại không: khác ngày, cách lần đầu đủ lâu, còn trong hạn
export function backEvent(s: CohortState, now: Date): CohortEvent | null {
  if (s.old) return null
  const days = daysBetween(s.day, dayOf(now))
  if (days < 1 || now.getTime() - s.at < MIN_GAP_MS) return null
  return days <= FIRST_DAYS ? 'back7' : days <= LATE_DAYS ? 'back28' : null
}

// Đạt một mốc: null = không đổi gì (khách cũ, đã tính, hoặc quá 7 ngày đầu)
export function withHit(s: CohortState, event: CohortEvent, now: Date): CohortState | null {
  if (s.old || s.hit.includes(event)) return null
  if (event !== 'back28' && daysBetween(s.day, dayOf(now)) > FIRST_DAYS) return null
  return {...s, hit: [...s.hit, event]}
}

const load = () => parseCohort(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
const save = (s: CohortState) => localStorage.setItem(KEY, JSON.stringify(s))

function browserOf(): CohortBrowser {
  const ua = navigator.userAgent
  if (isStandalone()) return 'app'
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Instagram|Zalo|musical_ly|BytedanceWebview|TikTok|\bLine\//i.test(ua)) return 'inapp'
  // Mọi trình duyệt trên iPhone / iPad đều là Safari bên trong, cùng luật xoá dữ liệu sau 7 ngày
  if (/iPhone|iPad|iPod/.test(ua) || (ua.includes('Safari') && !/Chrome|Chromium|Edg|Android/.test(ua))) return 'apple'
  return 'other'
}

// Gửi những mốc chưa báo. Ghi "đã báo" trước khi gửi để hai tab không báo trùng (và gửi lúc đóng
// trang thì không chờ được trả lời); hỏng thì gỡ ra để lần sau gửi lại
function flush() {
  const s = load()
  if (!s) return
  const due = s.hit.filter((e) => !s.sent.includes(e))
  if (!due.length) return
  save({...s, sent: [...s.sent, ...due]})
  const undo = () => {
    try {
      const now = load()
      if (now) save({...now, sent: now.sent.filter((e) => !due.includes(e))})
    } catch {
      // Storage bị chặn giữa chừng → bỏ
    }
  }
  // Khách tải lại / rời trang lúc chưa có trả lời: trình duyệt báo hỏng nhưng tin vẫn tới máy chủ
  // (keepalive). Nên đợi một chút, trang còn đó mới coi là hỏng thật — không thì một khách bị đếm 2 lần
  const failed = () => {
    const id = window.setTimeout(undo, RETRY_WAIT_MS)
    window.addEventListener('pagehide', () => window.clearTimeout(id), {once: true})
  }
  fetch('/api/chill-return', {
    method: 'POST',
    keepalive: true,
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({week: weekOf(s.day), events: due, src: s.src, br: s.br}),
  })
    // 400 = máy chủ không nhận tuần này nữa: gửi lại cũng vậy, coi như xong
    .then((res) => (res.ok || res.status === 400 ? undefined : failed()))
    .catch(failed)
}

// Mở quán, hoặc quay lại tab đang để sẵn (điện thoại hay giữ trang cả tuần không tải lại).
// `old` = máy đã từng ghé quán trước khi có bộ đếm
export function cohortVisit({old, ref}: {old: boolean; ref: string}) {
  try {
    if (notTracked()) return
    const now = new Date()
    let s = load()
    if (!s) {
      const ads = new URLSearchParams(window.location.search).has('gclid')
      s = {
        day: dayOf(now),
        at: now.getTime(),
        ...(old ? {old: true as const} : {}),
        src: sourceOf({ref, referrer: document.referrer, ads}),
        br: browserOf(),
        hit: [old ? 'old' : 'new'],
        sent: [],
      }
      save(s)
    } else {
      const back = backEvent(s, now)
      const next = back && withHit(s, back, now)
      if (next) save(next)
    }
    flush()
  } catch {
    // Chặn storage → không nhớ được thì không đếm (nếu không mỗi lần mở lại là một khách mới)
  }
}

export function cohortHit(...events: ('stay' | 'phin' | 'trip' | 'tripListen' | 'card')[]) {
  try {
    if (notTracked()) return
    const s = load()
    if (!s) return
    const now = new Date()
    const next = events.reduce((acc, e) => withHit(acc, e, now) ?? acc, s)
    if (next === s) return
    save(next)
    flush()
  } catch {
    // Như trên
  }
}
