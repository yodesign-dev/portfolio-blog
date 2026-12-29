'use client'

// Ngôn ngữ của phần "Mướp chúc Tết". Trong quán: theo nút EN / VI của khách (TetSheet). Trang mở thiệp: theo ngôn
// ngữ người gửi đã chọn (&l=en trong link), để lời chúc và chữ xung quanh cùng một thứ tiếng.
// tr('chữ Việt', 'chữ Anh'): hai bản nằm cạnh nhau ngay tại chỗ dùng. Lời chúc, quẻ, lá số tiếng Anh ở en.ts.
import {createContext, useContext, type ReactNode} from 'react'
import type {Lang} from '../i18n'

const TetLang = createContext<Lang>('vi')
export const TetLangProvider = TetLang.Provider
export const useTetLang = () => useContext(TetLang)

export function useTr() {
  const lang = useTetLang()
  return <T extends ReactNode>(vi: T, en: T): T => (lang === 'en' ? en : vi)
}
