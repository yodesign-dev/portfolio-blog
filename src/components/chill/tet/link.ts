// Link thiệp "Mướp chúc Tết": mọi thứ nằm trong link, không lưu gì trên máy chủ.
//   /chill/thiep?c=<id câu>&t=<id theme>&n=<tên người gửi>[&l=en]
// l=en: thiệp tiếng Anh (người gửi soạn bằng giao diện EN). Không có l là tiếng Việt, như mọi link đã gửi trước đó.
// Câu chúc chỉ đi bằng id (không cho gõ câu tự do) → link không chở được nội dung lạ.
// Tên người gửi là chữ tự do: cắt còn NAME_MAX ký tự, bỏ ký tự điều khiển; React tự escape khi hiện.
import type {Lang} from '../i18n'
import {wishById, type TetWish} from './wishes'
import {defaultThemeFor, themeById, type TetTheme} from './themes'

export const NAME_MAX = 20
export const TET_PATH = '/chill/thiep'

export function cleanName(raw: string | null | undefined): string {
  return Array.from((raw ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim())
    .slice(0, NAME_MAX)
    .join('')
}

export type TetCardData = {wish: TetWish; theme: TetTheme; name: string; lang: Lang}

export function cardLink(origin: string, d: TetCardData): string {
  const q = new URLSearchParams({c: d.wish.id, t: d.theme.id})
  const name = cleanName(d.name)
  if (name) q.set('n', name)
  if (d.lang === 'en') q.set('l', 'en')
  return `${origin}${TET_PATH}?${q.toString()}`
}

// Đọc link: câu sai id → null (trang báo thiệp hỏng); theme sai → theme mặc định của nhóm
export function readCard(params: {c?: string | string[]; t?: string | string[]; n?: string | string[]; l?: string | string[]}): TetCardData | null {
  const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)
  const wish = wishById(one(params.c))
  if (!wish) return null
  return {wish, theme: themeById(one(params.t)) ?? defaultThemeFor(wish.group), name: cleanName(one(params.n)), lang: one(params.l) === 'en' ? 'en' : 'vi'}
}

// Link ngắn cho bài đăng, video: applebin.me/lixi (src/app/lixi/page.tsx). Đưa vào quán với ?ref=lixi để đo.
// /lixi?ref=yt → ref=lixi-yt (tách được khách từ video / bài đăng). Mùa thiệp tắt (Studio) thì chỉ vào quán:
// ?tet=1 đè công tắc, nên không được gắn khi chưa tới mùa kẻo thiệp lộ ra trước.
export const LIXI_REF = 'lixi'

export const QUE_REF = 'que'

// door: 'thiep' (/lixi, mở phần soạn thiệp) hoặc 'que' (/que, mở cửa Xin quẻ). ?tet=1 / ?tet=que
export function lixiTarget(tetOn: boolean, ref?: string | string[], door: 'thiep' | 'que' = 'thiep'): string {
  const base = door === 'que' ? QUE_REF : LIXI_REF
  const raw = (Array.isArray(ref) ? ref[0] : ref ?? '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 20)
  const q = new URLSearchParams({ref: raw ? `${base}-${raw}` : base})
  if (tetOn) q.set('tet', door === 'que' ? 'que' : '1')
  return `/chill?${q.toString()}`
}
