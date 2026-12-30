// Mướp mời khách xem kênh YouTube của quán (công tắc Studio ytInviteOpen): luật khi nào được mời.
// Hàm thuần, không React — test bằng node --test scripts/chill-yt-invite.test.mjs
//
// Mời sau khi khách đã nghe đủ lâu (đã thích quán), tối đa 2 ngày khác nhau trên mỗi máy. Khách
// bấm một trong hai nút thì thôi hẳn; bong bóng tự lui mà khách không bấm gì thì còn 1 lần nữa

export const YT_AFTER_MS = 5 * 60_000
// Bong bóng nằm lại bấy lâu (chỉ tính lúc khách đang mở tab, không rê chuột / focus vào nó)
export const YT_SHOW_MS = 20_000
export const YT_MAX = 2

export type YtState = {seen: number; day: string; done: boolean}
export const YT_NONE: YtState = {seen: 0, day: '', done: false}

export function parseYt(raw: unknown): YtState {
  const s = raw as Partial<YtState> | null
  if (!s || typeof s !== 'object') return YT_NONE
  const seen = Number(s.seen)
  return {seen: Number.isFinite(seen) && seen > 0 ? Math.floor(seen) : 0, day: typeof s.day === 'string' ? s.day : '', done: s.done === true}
}

export const canInvite = (s: YtState, today: string) => !s.done && s.seen < YT_MAX && s.day !== today
export const invited = (s: YtState, today: string): YtState => ({...s, seen: s.seen + 1, day: today})
export const answered = (s: YtState): YtState => ({...s, done: true})

const KEY = 'chill:yt-invite'
export function loadYt(): YtState {
  try {
    return parseYt(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    // Chặn storage: không nhớ được đã mời hay chưa → thà không mời còn hơn mời hoài
    return {...YT_NONE, done: true}
  }
}
export function saveYt(s: YtState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // Chặn storage — loadYt lần sau cũng trả về "thôi"
  }
}
