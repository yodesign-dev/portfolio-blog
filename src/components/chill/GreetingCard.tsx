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
// Màn dọc và máy tính: lật thẻ để đọc thư. Điện thoại xoay ngang (lowland): thư hiện sẵn cạnh hình, không lật.
// Nút đổi EN / VI nằm ngay trên thiệp vì nút của quán bị lớp thiệp che.
//
// Hình là tranh trọn bức + Mướp: .chill-video/thiep-2027/v4/art4.py

import {Be_Vietnam_Pro, Fraunces, Playpen_Sans} from 'next/font/google'
import {useEffect, useRef, useState} from 'react'
import {trackEvent} from '@/lib/analytics'
import {useBackClose} from './back-close'
import {setLang, useLang, useT, type Lang} from './i18n'

// Không preload: chỉ tải khi thiệp sắp hiện (loadCardArt)
const serif = Fraunces({subsets: ['latin', 'vietnamese'], axes: ['SOFT', 'opsz'], display: 'swap', preload: false})
const sans = Be_Vietnam_Pro({subsets: ['latin', 'vietnamese'], weight: ['500', '600'], display: 'swap', preload: false})
const hand = Playpen_Sans({subsets: ['latin', 'vietnamese'], weight: '400', display: 'swap', preload: false})

export type CardId = 'noel' | 'newyear'
type Card = {id: CardId; key: string; start: string; end: string; img: string; letter: string}

export const CARDS: Card[] = [
  {id: 'noel', key: 'noel-2026', start: '2026-12-24T00:00:00+07:00', end: '2026-12-27T00:00:00+07:00', img: '/chill/cards/noel-2026.webp', letter: '/chill/cards/noel-2026-letter.webp'},
  {id: 'newyear', key: 'new-year-2027', start: '2026-12-31T00:00:00+07:00', end: '2027-01-04T00:00:00+07:00', img: '/chill/cards/new-year-2027.webp', letter: '/chill/cards/new-year-2027-letter.webp'},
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

// Chờ tải xong hình và chữ tiêu đề rồi mới hiện, để thiệp không bật lên với ô trống hay nháy font. Mạng
// quá chậm thì sau 4 giây vẫn hiện: hình có nền tối giữ chỗ, chữ đọc được ngay
export function loadCardArt(id: CardId): Promise<void> {
  const card = CARDS.find((c) => c.id === id)!
  const load = (src: string) =>
    new Promise<void>((done) => {
      const img = new Image()
      img.onload = img.onerror = () => done()
      img.src = src
    })
  // Trang thư tải luôn cho kịp lúc lật, nhưng không bắt thiệp phải chờ
  void load(card.letter)
  const font = (face: {style: {fontFamily: string}}, weight: number) => document.fonts.load(`${weight} 20px ${face.style.fontFamily}`, 'aạ').catch(() => {})
  void font(hand, 400)
  return Promise.race([
    Promise.all([load(card.img), font(serif, 600), font(sans, 600)]).then(() => {}),
    new Promise<void>((done) => setTimeout(done, 4000)),
  ])
}

const LANGS: [Lang, string][] = [
  ['vi', 'Tiếng Việt'],
  ['en', 'English'],
]
const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd58a]'
const main = 'bg-[#ffe3ae] text-[#3a1d18] hover:bg-[#ffecc6]'
const quiet = 'bg-[#3a2d38] text-[#fff4e0] hover:bg-[#4b3b48]'
const btn = `h-12 min-w-0 flex-1 whitespace-nowrap rounded-[14px] px-1.5 text-[15px] font-semibold transition-colors max-[350px]:px-0.5 max-[350px]:text-[13px] max-[350px]:tracking-tight lowland:h-11 ${ring}`

const Paw = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-[1.5em] shrink-0">
    <ellipse cx="12" cy="16.6" rx="5.6" ry="4.6" />
    <ellipse cx="4.6" cy="11" rx="2.2" ry="3" transform="rotate(-24 4.6 11)" />
    <ellipse cx="9.2" cy="6.6" rx="2.2" ry="3.2" />
    <ellipse cx="14.8" cy="6.6" rx="2.2" ry="3.2" />
    <ellipse cx="19.4" cy="11" rx="2.2" ry="3" transform="rotate(24 19.4 11)" />
  </svg>
)

export function GreetingCard({id, onClose, onPlay}: {id: CardId; onClose: () => void; onPlay: () => void}) {
  const {card: t, common: {language}} = useT()
  const lang = useLang()
  const text = t[id]
  const card = CARDS.find((c) => c.id === id)!
  const ref = useRef<HTMLDialogElement>(null)
  const readRef = useRef<HTMLButtonElement>(null)
  const playRef = useRef<HTMLButtonElement>(null)
  const openedAt = useRef(0)
  const [back, setBack] = useState(false)

  useEffect(() => {
    const dlg = ref.current
    if (dlg && !dlg.open) dlg.showModal()
    // Trình duyệt tự focus nút đầu tiên (đổi ngôn ngữ) → đưa về nút chính. Xoay ngang không có nút đọc thư
    const first = readRef.current?.getClientRects().length ? readRef.current : playRef.current
    first?.focus({preventScroll: true})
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
  useBackClose(true, close)
  const flip = () => {
    if (!back) trackEvent({name: 'Chill Card', props: {card: id, action: 'read'}})
    setBack(!back)
  }
  const choose = (next: Lang) => {
    if (next === lang) return
    setLang(next)
    trackEvent({name: 'Chill Lang', props: {lang: next}})
  }
  const letter = (
    <>
      {text.letter.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </>
  )
  // Mặt khuất ẩn hẳn khi lật được nửa vòng: Safari đôi khi vẫn vẽ mặt sau dù có backface-visibility
  const face = 'absolute inset-0 overflow-hidden rounded-[18px] bg-[#1d1420] shadow-[0_24px_70px_-12px_rgba(0,0,0,0.8)] [backface-visibility:hidden] [container-type:inline-size] motion-safe:transition-[visibility] motion-safe:delay-[250ms] motion-safe:duration-0'
  const noel = id === 'noel'

  return (
    <dialog
      ref={ref}
      aria-label={text.title.join(' ')}
      lang={lang}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        // Bấm nền tối là đóng. Nửa giây đầu bỏ qua: khách đang bấm gì đó trong quán thì thiệp hiện lên
        if (e.target === e.currentTarget && performance.now() - openedAt.current > 500) close()
      }}
      className={`${sans.className} m-auto max-h-none max-w-none select-none overflow-visible bg-transparent p-0 text-left text-[#fff4e0] backdrop:bg-[#0c070c]/90 motion-safe:animate-[chill-card-in_0.35s_ease-out]`}
    >
      {/* Tỉ lệ thẻ 1024 × 1700 → rộng = cao × 0,6023; 140 px là hàng trên + hàng nút + lề */}
      <div className="grid w-[min(372px,calc(100vw-32px),calc((100dvh-140px)*0.6023))] grid-cols-[minmax(0,1fr)] gap-2.5 lowland:h-(--h) lowland:w-[min(620px,calc(100vw-40px))] lowland:grid-cols-[calc(var(--h)*0.6023)_minmax(0,1fr)] lowland:grid-rows-[44px_minmax(0,1fr)_44px] lowland:gap-x-6 lowland:gap-y-1.5 lowland:[--h:min(360px,calc(100dvh-24px))]">
        <div className="relative z-10 flex items-center justify-between lowland:col-start-2 lowland:row-start-1">
          <div role="group" aria-label={language} className="-ml-2.5 flex">
            {LANGS.map(([l, name]) => (
              <button
                key={l}
                type="button"
                lang={l}
                aria-pressed={lang === l}
                onClick={() => choose(l)}
                className={`relative h-11 rounded-lg px-2.5 text-sm font-semibold transition-colors ${ring} ${
                  lang === l ? 'after:absolute after:inset-x-2.5 after:bottom-2 after:h-0.5 after:rounded-full after:bg-[#ffd58a]' : 'text-[#fff4e0]/75 hover:text-[#fff4e0]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <button type="button" onClick={close} aria-label={t.close} className={`-mr-3.5 flex size-11 items-center justify-center rounded-lg text-[#fff4e0]/90 transition-colors hover:text-white ${ring}`}>
            <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden>
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="[perspective:1800px] lowland:col-start-1 lowland:row-span-3 lowland:row-start-1">
          <div className={`relative aspect-[1024/1700] w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-[600ms] motion-safe:ease-[cubic-bezier(0.3,0.7,0.2,1)] lowland:[transform:none] ${back ? '[transform:rotateY(180deg)]' : ''}`}>
            {/* Mặt trước: tranh + lời chúc hai thứ tiếng */}
            <div className={`${face} lowland:visible ${back ? 'invisible' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- hình pixel đã tối ưu sẵn, cần tải trước khi mở */}
              <img src={card.img} alt={text.alt} width={1024} height={1700} className="block size-full" />
              <div className={`absolute inset-x-0 text-center ${noel ? 'top-[7.8%] [text-shadow:0_1px_10px_#2a1512]' : 'top-[5.4%] [text-shadow:0_1px_14px_#0d0f34]'}`}>
                <h2
                  className={`${serif.className} tracking-[-0.015em] ${noel ? 'text-[10.4cqw] leading-[1.06]' : 'text-[13.2cqw] leading-[1.06]'}`}
                  style={{fontWeight: 600, fontVariationSettings: '"SOFT" 100, "opsz" 72'}}
                >
                  <span className="block">{text.title[0]}</span> <span className="block">{text.title[1]}</span>
                </h2>
                <p lang={lang === 'vi' ? 'en' : 'vi'} className="mt-[2.6cqw] text-[max(13px,4.1cqw)] font-medium leading-normal opacity-90">
                  {text.other}
                </p>
              </div>
            </div>

            {/* Mặt sau: thư của Mướp */}
            <div aria-hidden={!back} className={`${face} [transform:rotateY(180deg)] lowland:hidden ${back ? '' : 'invisible'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- như trên */}
              <img src={card.letter} alt="" width={1024} height={1700} className="block size-full" />
              <div className={`${hand.className} absolute left-[12.5%] right-[11%] top-[8.2%] flex flex-col gap-[0.75em] text-pretty leading-normal text-[#4a2a22] ${noel ? 'text-[max(14px,5.3cqw)]' : 'text-[max(13.5px,4.75cqw)]'}`}>
                {letter}
                <p className="flex items-center gap-[0.5em] text-[#9a3a2c]">
                  <Paw />
                  {t.sign}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Điện thoại xoay ngang: thư hiện sẵn cạnh hình */}
        <div className={`${hand.className} hidden min-h-0 flex-col justify-center gap-1.5 text-pretty text-sm leading-[1.42] lowland:col-start-2 lowland:row-start-2 lowland:flex`}>
          {letter}
          <p className="flex items-center gap-2 text-[#ffcf9a]">
            <Paw />
            {t.sign}
          </p>
        </div>

        <div className="relative z-10 flex gap-2.5 max-[350px]:gap-2 lowland:col-start-2 lowland:row-start-3">
          <button ref={readRef} type="button" onClick={flip} className={`${btn} lowland:hidden ${back ? quiet : main}`}>
            {back ? t.front : t.read}
          </button>
          <button
            ref={playRef}
            type="button"
            onClick={() => {
              trackEvent({name: 'Chill Card', props: {card: id, action: 'play'}})
              onPlay()
            }}
            className={`${btn} lowland:bg-[#ffe3ae] lowland:text-[#3a1d18] ${back ? main : quiet}`}
          >
            {text.play}
          </button>
        </div>
      </div>
    </dialog>
  )
}
