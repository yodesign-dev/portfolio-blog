// Bản nháp thiệp đang soạn (duyệt 29/12/2026): lỡ đóng ngăn hay tải lại trang thì vẫn còn nhóm, câu, cảnh, tên và bước.
// sessionStorage: chỉ sống trong tab này, đóng tab là hết. Gửi hoặc chép link xong thì xoá (TetComposer).
import {cleanName} from './link'
import {themeById, type TetTheme} from './themes'
import {wishById, type TetWish} from './wishes'

export type TetDraft = {step: 'compose' | 'send'; wish: TetWish; theme: TetTheme; name: string}

// Thiệp trả lời (replyTo: tên người đã gửi) giữ nháp riêng, không lẫn với thiệp soạn trong quán
const key = (replyTo?: string) => `chill-tet-nhap${replyTo ? `:${replyTo}` : ''}`

export function readDraft(replyTo?: string): TetDraft | null {
  if (typeof window === 'undefined') return null
  try {
    const v = JSON.parse(window.sessionStorage.getItem(key(replyTo)) ?? 'null') as {step?: unknown; c?: string; t?: string; n?: string} | null
    const wish = wishById(v?.c)
    const theme = themeById(v?.t)
    return v && wish && theme ? {step: v.step === 'send' ? 'send' : 'compose', wish, theme, name: cleanName(v.n)} : null
  } catch {
    return null
  }
}

export function saveDraft(d: TetDraft | null, replyTo?: string) {
  try {
    if (d) window.sessionStorage.setItem(key(replyTo), JSON.stringify({step: d.step, c: d.wish.id, t: d.theme.id, n: d.name}))
    else window.sessionStorage.removeItem(key(replyTo))
  } catch {}
}
