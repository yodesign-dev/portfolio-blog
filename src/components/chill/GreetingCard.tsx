'use client'

// "Thiệp của Mướp": thiệp chào theo dịp (Giáng sinh, năm mới dương lịch), lật được, hiện khi khách vào
// quán. Khác thiệp Tết (tet/): đây là Mướp gửi khách, không phải khách gửi nhau.
//
// Công tắc Studio greetCardOpen; ngày hiện của từng thiệp nằm ở CARDS (giờ Việt Nam).
// Luật: khách đóng thiệp (✕, Esc, bấm ra ngoài hoặc nút nhạc) thì CARD_REST_MS sau mới hiện lại, nhớ
// theo từng thiệp trên từng máy. Chỉ xét lúc mở trang hoặc quay lại tab, không bật lên giữa lúc khách
// đang nhìn quán; còn ở màn chào, đang pha phin, ngồi bàn nhóm, mở bảng khác thì chờ (ở ChillRoom.tsx).
//
// Xem thử: ?card=noel / ?card=newyear hiện ngay khi vào quán, không theo ngày, không ghi nhớ · ?card=0 tắt ·
// ?at=2026-12-31T20:00 giả giờ (season.ts)
//
// Hình ghép từ cảnh thật của quán: .chill-video/thiep-2027/art.py

import {useEffect, useRef, useState} from 'react'
import {trackEvent} from '@/lib/analytics'
import {useLang, useT} from './i18n'

export type CardId = 'noel' | 'newyear'
type Card = {id: CardId; key: string; start: string; end: string; img: string}

export const CARDS: Card[] = [
  {id: 'noel', key: 'noel-2026', start: '2026-12-24T00:00:00+07:00', end: '2026-12-27T00:00:00+07:00', img: '/chill/cards/noel-2026.webp'},
  {id: 'newyear', key: 'new-year-2027', start: '2026-12-31T00:00:00+07:00', end: '2027-01-04T00:00:00+07:00', img: '/chill/cards/new-year-2027.webp'},
]
export const CARD_REST_MS = 8 * 60 * 60 * 1000
// Từ lúc khách vào quán tới lúc thiệp mở
export const CARD_WAIT_MS = 1500

const storeKey = (card: Card) => `chill:card:${card.key}`
// Chặn storage → vẫn nhớ trong lần mở trang này
const closedHere = new Map<string, number>()

function closedAt(card: Card) {
  let at = closedHere.get(card.key) ?? 0
  try {
    at = Math.max(at, Number(localStorage.getItem(storeKey(card))) || 0)
  } catch {}
  return at
}

export function rememberClosed(id: CardId, now: number) {
  const card = CARDS.find((c) => c.id === id)!
  closedHere.set(card.key, now)
  try {
    localStorage.setItem(storeKey(card), String(now))
  } catch {}
}

// Thiệp nên hiện lúc `now`. Mốc đóng nằm ở tương lai (đồng hồ máy bị chỉnh) thì coi như chưa đóng
export function dueCard(now: number): CardId | null {
  const card = CARDS.find((c) => Date.parse(c.start) <= now && now < Date.parse(c.end))
  if (!card) return null
  const at = closedAt(card)
  return at && at <= now && now - at < CARD_REST_MS ? null : card.id
}

// Chờ tải xong hình rồi mới hiện, để thiệp không bật lên với ô trống. Mạng quá chậm thì sau 4 giây
// vẫn hiện: hình có nền tối giữ chỗ, chữ đọc được ngay
export function loadCardArt(id: CardId): Promise<void> {
  return new Promise((done) => {
    const img = new Image()
    img.onload = img.onerror = () => done()
    setTimeout(done, 4000)
    img.src = CARDS.find((c) => c.id === id)!.img
  })
}

const btn =
  'flex h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-xl px-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c2320]'

export function GreetingCard({id, onClose, onPlay}: {id: CardId; onClose: () => void; onPlay: () => void}) {
  const t = useT().card
  const lang = useLang()
  const text = t[id]
  const card = CARDS.find((c) => c.id === id)!
  const ref = useRef<HTMLDialogElement>(null)
  const readRef = useRef<HTMLButtonElement>(null)
  const frontRef = useRef<HTMLButtonElement>(null)
  const openedAt = useRef(0)
  const [back, setBack] = useState(false)

  useEffect(() => {
    const dlg = ref.current
    if (dlg && !dlg.open) dlg.showModal()
    openedAt.current = performance.now()
    trackEvent({name: 'Chill Card', props: {card: id, action: 'show'}})
    // Phím tắt của quán (Space phát nhạc, S mở cài đặt…) nghe ở window: chặn lại khi thiệp đang mở.
    // Tab, Enter, Space trên nút và Esc là việc mặc định của trình duyệt nên vẫn chạy
    const hold = (e: KeyboardEvent) => e.stopPropagation()
    window.addEventListener('keydown', hold, true)
    return () => window.removeEventListener('keydown', hold, true)
  }, [id])

  const close = () => {
    trackEvent({name: 'Chill Card', props: {card: id, action: 'close'}})
    onClose()
  }
  const flip = (to: boolean) => {
    setBack(to)
    if (to) trackEvent({name: 'Chill Card', props: {card: id, action: 'read'}})
    // Mặt vừa lật đi thành inert → đưa focus sang nút cùng chỗ ở mặt kia
    requestAnimationFrame(() => (to ? frontRef : readRef).current?.focus({preventScroll: true}))
  }
  const play = (
    <button
      type="button"
      onClick={() => {
        trackEvent({name: 'Chill Card', props: {card: id, action: 'play'}})
        onPlay()
      }}
      className={`${btn} bg-[#a8322f] text-[#fff6ea] hover:bg-[#8f2826]`}
    >
      {text.play}
    </button>
  )
  const face = 'col-start-1 row-start-1 flex min-h-0 flex-col overflow-hidden rounded-2xl bg-[#f7ecd9] text-[#3a2320] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] [backface-visibility:hidden]'

  return (
    <dialog
      ref={ref}
      aria-label={text.title}
      lang={lang}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        // Bấm nền tối là đóng. Nửa giây đầu bỏ qua: khách đang bấm gì đó trong quán thì thiệp hiện lên
        if (e.target === e.currentTarget && performance.now() - openedAt.current > 500) close()
      }}
      className="m-auto max-h-none max-w-none select-none overflow-visible bg-transparent p-0 text-left backdrop:bg-black/70 motion-safe:animate-[chill-card-in_0.35s_ease-out]"
    >
      <div className="relative w-[min(400px,calc(100vw-32px),calc((100dvh-200px)*1.15))] [perspective:1400px] lowland:w-[min(620px,calc(100vw-120px))]">
        <div className={`grid [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-500 ${back ? '[transform:rotateY(180deg)]' : ''}`}>
          {/* Mặt trước: hình + lời chúc */}
          <div inert={back} className={`${face} lowland:grid lowland:grid-cols-2`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- hình pixel đã tối ưu sẵn, cần tải trước khi mở */}
            <img src={card.img} alt={text.alt} width={904} height={784} className="block aspect-[904/784] w-full bg-[#1a2342] object-cover lowland:row-span-2 lowland:h-full lowland:min-h-[min(300px,calc(100dvh-40px))]" />
            <div className="min-w-0 px-5 pt-5 text-center lowland:self-end lowland:px-4 lowland:pt-6">
              <h2 className="text-balance text-2xl font-bold leading-tight tracking-tight lowland:text-[22px]">{text.title}</h2>
              <p className="mt-1.5 text-[15px] leading-snug text-[#6b4a40]">{text.sub}</p>
            </div>
            <div className="flex min-w-0 gap-2.5 p-5 max-[359px]:p-4 lowland:self-start lowland:gap-2 lowland:p-4">
              <button ref={readRef} type="button" autoFocus onClick={() => flip(true)} className={`${btn} border border-[#b08a6c] hover:bg-[#efdfc6]`}>
                {t.read}
              </button>
              {play}
            </div>
          </div>

          {/* Mặt sau: thư của Mướp */}
          <div inert={!back} className={`${face} [transform:rotateY(180deg)]`}>
            <div className="flex flex-1 flex-col justify-center px-7 pb-1 pt-12 max-[359px]:px-5 lowland:pl-8 lowland:pr-16 lowland:pt-6">
              <div className="space-y-3 text-pretty text-base leading-relaxed lowland:space-y-1.5 lowland:text-[15px]">
                {text.letter.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <p className="mt-4 text-right text-[15px] font-semibold text-[#8a2a27] lowland:mt-2">{t.sign}</p>
            </div>
            <div className="flex gap-2.5 p-5 max-[359px]:p-4 lowland:pt-3">
              <button ref={frontRef} type="button" onClick={() => flip(false)} className={`${btn} border border-[#b08a6c] hover:bg-[#efdfc6]`}>
                {t.front}
              </button>
              {play}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t.close}
          className="group absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-[#fff6ea] outline-none"
        >
          {/* Vòng tròn nhỏ hơn vùng chạm 44 px để không che hình và chữ */}
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2a1518]/75 transition group-hover:bg-[#2a1518] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#a8322f]">
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden>
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
        </button>
      </div>
    </dialog>
  )
}
