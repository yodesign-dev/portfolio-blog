'use client'

// Ngăn "Mướp chúc Tết" trong quán (nút 🧧 trên thanh trên cùng, Thực đơn › Khác, link ?tet=1).
// Cùng kiểu với Có gì mới (Changelog.tsx): điện thoại trượt từ dưới lên, máy tính là thẻ giữa màn.
// Đóng ngăn là đang ngồi trong quán, nhạc quán vẫn chạy.
import {useEffect, useLayoutEffect, useRef} from 'react'
import {trackEvent} from '@/lib/analytics'
import type {Lang} from '../i18n'
import {useBackClose} from '../back-close'
import {TetLangProvider} from './lang'
import {type TetFrom} from './TetComposer'
import {TetHub, type TetDoor} from './TetHub'
import {isTopModal, TetBlossoms, TetGarland, tetFocus, tetPanel} from './TetFrame'

// Trang mở thiệp cũng dùng ngăn này (nút "Gửi thiệp ngay"): truyền replyTo + onEnterCafe, bọc trong lớp fixed
// door: cửa mở sẵn (mặc định màn chọn hai cửa; /lixi → thiệp, /que → quẻ)
// lang, onLang: nút EN / VI nằm ngay trên ngăn vì nút của quán bị ngăn che. Thiệp gửi đi theo ngôn ngữ đang chọn
export function TetSheet({lang, onLang, open, onClose, from, door, replyTo, onEnterCafe, onListen}: {lang: Lang; onLang: (l: Lang) => void; open: boolean; onClose: () => void; from: TetFrom; door?: TetDoor; replyTo?: string; onEnterCafe?: () => void; onListen?: () => void}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  // Đóng ngăn thì trả focus về nút đã mở nó. Nút đó biến mất (ô ở màn chào, mục trong Thực đơn) thì về
  // nút 🧧 trên thanh (data-tet-entry). Không trả thì focus kẹt trong ngăn đã inert, rơi ra đầu trang
  // Ghi nút mở ở layout effect: chạy trước effect của phần trong ngăn (tiêu đề tự lấy focus khi hiện)
  const opener = useRef<HTMLElement | null>(null)
  const wasOpen = useRef(false)
  useLayoutEffect(() => {
    if (!open) return
    wasOpen.current = true
    const a = document.activeElement
    if (!rootRef.current?.contains(a)) opener.current = a instanceof HTMLElement ? a : null
  }, [open])
  useEffect(() => {
    if (open) {
      closeRef.current?.focus({preventScroll: true})
      return
    }
    if (!wasOpen.current) return // mới tải trang, chưa từng mở
    wasOpen.current = false
    const from = opener.current
    opener.current = null
    const now = document.activeElement
    // Khách đã tự bấm chỗ khác thì thôi
    if (now && now !== document.body && !rootRef.current?.contains(now)) return
    const usable = (el: HTMLElement | null) => !!el && el.isConnected && el.getClientRects().length > 0 && !el.closest('[inert]')
    const target = usable(from) ? from : document.querySelector<HTMLElement>('[data-tet-entry]')
    if (usable(target)) target?.focus({preventScroll: true})
  }, [open])
  // Esc: listener gắn 1 lần mỗi lần mở (onClose đọc qua ref). Gắn lại theo onClose (hàm mới mỗi lần
  // quán vẽ lại) thì Esc đầu tiên sau lúc giao diện tự ẩn bị nuốt: phím đánh thức giao diện → quán vẽ
  // lại ngay giữa lúc phát sự kiện → listener cũ bị gỡ trước khi tới lượt
  useBackClose(open, onClose)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopModal(rootRef.current) && close.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <section
      lang={lang}
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chill-tet-title"
      inert={!open}
      onKeyDown={(e) => {
        // Giữ Tab trong ngăn khi đang mở
        if (e.key !== 'Tab') return
        const items = e.currentTarget.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])')
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }}
      className={`absolute inset-x-0 bottom-0 z-40 flex max-h-[92dvh] flex-col lowland:max-h-[calc(100dvh-8px)] overflow-hidden rounded-t-[26px] ${tetPanel} transition-all duration-300 ease-out lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:max-h-[min(820px,calc(100dvh-80px))] lg:w-[460px] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[26px] ${
        open ? 'translate-y-0 opacity-100 lg:scale-100' : 'pointer-events-none translate-y-6 opacity-0 lg:scale-95'
      }`}
    >
      <TetGarland reserveRight />
      <TetBlossoms />
      <div className="relative flex items-center justify-end gap-2 px-4 pt-4 pb-3 lowland:pb-1.5 lowland:pt-2">
        <div role="group" aria-label={lang === 'en' ? 'Language' : 'Ngôn ngữ'} className="flex h-9 items-center gap-0.5 rounded-xl border border-[#f2c14e]/50 bg-black/20 p-0.5">
          {(['en', 'vi'] as const).map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              aria-label={l === 'en' ? 'English' : 'Tiếng Việt'}
              aria-pressed={lang === l}
              onClick={() => {
                if (l === lang) return
                onLang(l)
                trackEvent({name: 'Chill Lang', props: {lang: l}})
              }}
              className={`relative h-full min-w-9 rounded-[9px] px-2 text-[12px] font-extrabold uppercase tracking-[0.08em] transition before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] ${lang === l ? 'bg-[#ffd877] text-[#5a1206]' : 'text-[#fff4dc]/80 hover:text-[#fff4dc]'} ${tetFocus}`}
            >
              {l}
            </button>
          ))}
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={lang === 'en' ? 'Close' : 'Đóng'}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[#f2c14e]/50 bg-black/20 text-[#fff4dc] transition hover:bg-black/30 ${tetFocus}`}
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="relative min-h-40 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
        {/* Mở lại là bắt đầu lại từ cửa đã chọn */}
        {open && (
          <TetLangProvider value={lang}>
            <TetHub from={from} door={door} titleId="chill-tet-title" replyTo={replyTo} onEnterCafe={onEnterCafe} onListen={onListen} />
          </TetLangProvider>
        )}
      </div>
    </section>
  )
}
