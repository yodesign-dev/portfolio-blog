'use client'

// Ngăn "Mướp chúc Tết" trong quán (nút 🧧 trên thanh trên cùng, Thực đơn › Khác, link ?tet=1).
// Cùng kiểu với Có gì mới (Changelog.tsx): điện thoại trượt từ dưới lên, máy tính là thẻ giữa màn.
// Đóng ngăn là đang ngồi trong quán, nhạc quán vẫn chạy.
import {useEffect, useRef} from 'react'
import {type TetFrom} from './TetComposer'
import {TetHub, type TetDoor} from './TetHub'
import {TetBlossoms, TetGarland, tetFocus, tetPanel} from './TetFrame'

// Trang mở thiệp cũng dùng ngăn này (nút "Gửi thiệp ngay"): truyền replyTo + onEnterCafe, bọc trong lớp fixed
// door: cửa mở sẵn (mặc định màn chọn hai cửa; /lixi → thiệp, /que → quẻ)
export function TetSheet({open, onClose, from, door, replyTo, onEnterCafe}: {open: boolean; onClose: () => void; from: TetFrom; door?: TetDoor; replyTo?: string; onEnterCafe?: () => void}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (open) closeRef.current?.focus({preventScroll: true})
  }, [open])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <section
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
      className={`absolute inset-x-0 bottom-0 z-40 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[26px] ${tetPanel} transition-all duration-300 ease-out lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:max-h-[min(820px,calc(100dvh-80px))] lg:w-[460px] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[26px] ${
        open ? 'translate-y-0 opacity-100 lg:scale-100' : 'pointer-events-none translate-y-6 opacity-0 lg:scale-95'
      }`}
    >
      <TetGarland reserveRight />
      <TetBlossoms />
      <div className="relative flex justify-end px-4 pt-4 pb-3">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[#f2c14e]/50 bg-black/20 text-[#fff4dc] transition hover:bg-black/30 ${tetFocus}`}
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="relative min-h-40 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
        {/* Mở lại là bắt đầu lại từ cửa đã chọn */}
        {open && <TetHub from={from} door={door} titleId="chill-tet-title" replyTo={replyTo} onEnterCafe={onEnterCafe} />}
      </div>
    </section>
  )
}
