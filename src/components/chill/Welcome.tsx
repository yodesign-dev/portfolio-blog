'use client'

// Màn chào kiểu onboarding của /chill (công tắc Studio welcomeObOpen, ?ob=1 / ?ob=0 ghi đè).
// Một bố cục cho mọi khách, vào quán bằng 1 chạm:
// - 1 nút chính: khách quay lại làm lại việc lần trước, khách mới thì Nghe nhạc (tên trạm + bài nằm
//   ngay trong nút)
// - 2 nút phụ: Tập trung (ChromoTime, bắt đầu ngay 1 phin với số phút đã lưu) và Ngắm cảnh
// - Người ngồi quầy là công tắc Anh/Chị (chỉ khi phòng có bản nữ), không phải câu hỏi
// Màn ngang: 1 thanh trên dải quầy gỗ dưới cùng, đúng chỗ máy nghe nhạc sẽ hiện sau khi vào quán.
// Màn dọc: chữ nằm trên cảnh, nút nằm dưới cảnh, không gì đè lên dải cảnh.
// Không hỏi tên ở đây: tên chỉ cần khi ngồi bàn nhóm hoặc viết sổ quán.
// Mùa Tết (Studio tetCardOpen), phương án PA1 "cùng hàng" (duyệt 11/12/2026, concept ở
// ~/Developer/Article/thiep-tet-2027/concept-loi-vao/v3.html): 2 ô đỏ Xin quẻ / Gửi thiệp nằm cùng hàng,
// cùng cỡ với 2 nút phụ, sau một vạch ngăn. Nút nghe nhạc vẫn rộng và sáng nhất. Bấm ô Tết là vào quán
// (không bật nhạc) và mở ngăn Tết đúng cửa. Anh/Chị lên hàng trên cùng để hàng nút đủ chỗ.
import {useEffect, useEffectEvent, useRef, useState, type ReactNode} from 'react'
import {trackEvent} from '@/lib/analytics'
import {CUSTOM_MAX, CUSTOM_MIN} from './BrewDesk'
import {QueIcon, ThiepIcon, tetFocus, tetFont} from './tet/TetFrame'
import {LOCS, readSelfQue, tierLabel} from './tet/loc'
import {EARLY_TAP_NOTE_ID} from './EarlyTap'
import {OPTIONS as FOCUS_OPTIONS} from './Focus'
import {DiscSleeve} from './MusicPixel'
import {useLang, useT} from './i18n'
import {SeatToggle} from './SeatToggle'
import type {Seat} from './themes'

export type WelcomeGoal = 'music' | 'focus' | 'look'

const GOAL_KEY = 'chill:welcome-goal'
const MINUTES_KEY = 'chill:focus-min'

const NoteIcon = ({className = ''}: {className?: string}) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </svg>
)
const TimerIcon = ({className = ''}: {className?: string}) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2 2M9 2h6" />
  </svg>
)
const EyeIcon = ({className = ''}: {className?: string}) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

// Xoá cú bấm sớm và dòng "Đang pha…" của EarlyTap.tsx
function dropEarlyTap() {
  window.__chillTap = null
  document.getElementById(EARLY_TAP_NOTE_ID)?.remove()
}

const ring = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8b27d]'
// Màn thấp (điện thoại xoay ngang, cửa sổ máy tính thấp): ẩn các dòng phụ
const short = '[@media(max-height:500px)]:hidden'

type Goal = {goal: WelcomeGoal; icon: (className: string) => ReactNode; title: string; sub: string; brief: string}
export type WelcomeTetDoor = 'que' | 'thiep'

// Nút chính: việc + dòng phụ (tên trạm và bài, hoặc ChromoTime)
// `compact`: thanh ngang mùa Tết, màn thấp: bỏ dòng phụ, chữ nhỏ lại để 5 nút đủ 1 hàng ở 667px
function PrimaryButton({item, busy, onChoose, compact = false, className = ''}: {item: Goal; busy: boolean; onChoose: (goal: WelcomeGoal) => void; compact?: boolean; className?: string}) {
  return (
    <button
      type="button"
      onClick={() => onChoose(item.goal)}
      // Trang chưa tải xong script: cú bấm vẫn được EarlyTap.tsx giữ lại (data-ob-goal), nên nút không
      // mờ đi nữa — trước đây nút mờ làm khách tưởng chưa bấm được và bỏ đi. Chỉ còn con trỏ chờ
      data-ob-goal={item.goal}
      aria-busy={busy}
      className={`group flex h-16 min-w-0 items-center gap-3.5 rounded-[18px] bg-[#e8b27d] pl-5 pr-7 text-left text-[#1a1410] shadow-[0_16px_40px_-12px_rgba(232,178,125,0.7)] transition hover:bg-[#f0c294] motion-safe:hover:-translate-y-0.5 ${ring} ${busy ? 'cursor-progress' : ''} ${className}`}
    >
      {item.icon(`size-[26px] shrink-0 ${compact ? '[@media(max-height:500px)]:size-[22px]' : ''}`)}
      <span className="flex min-w-0 flex-col">
        <span className={`truncate text-[17px] font-extrabold leading-tight ${compact ? '[@media(max-height:500px)]:text-[15px]' : ''}`}>{item.title}</span>
        <span className={`truncate text-[12.5px] font-semibold leading-snug text-[#4a3524] ${compact ? short : ''}`}>{item.sub}</span>
      </span>
    </button>
  )
}

// Lưới 4 ô màn dọc mùa Tết: điện thoại ≥ 360px thì biểu tượng trên, tên ngắn dưới (68px);
// điện thoại hẹp hơn 2 × 2, 1 hàng 52px; tablet 4 ô 1 hàng 64px, tên đủ
const cell =
  'h-[52px] justify-center gap-2 rounded-[14px] px-2 min-[360px]:max-sm:h-[68px] min-[360px]:max-sm:flex-col min-[360px]:max-sm:gap-1 sm:h-16 sm:rounded-[18px] sm:px-4'
// Thanh màn ngang mùa Tết, màn thấp: 5 nút 1 hàng → nút phụ bỏ biểu tượng, dùng tên ngắn
const lowIcon = '[@media(max-height:500px)]:hidden'
function Label({full, brief, cellMode, compact}: {full: string; brief: string; cellMode: boolean; compact: boolean}) {
  if (cellMode)
    return (
      <>
        <span className="truncate sm:hidden">{brief}</span>
        <span className="truncate max-sm:hidden">{full}</span>
      </>
    )
  if (compact)
    return (
      <>
        <span className="truncate [@media(max-height:500px)]:hidden">{full}</span>
        <span className="hidden truncate [@media(max-height:500px)]:inline">{brief}</span>
      </>
    )
  return <span className="truncate">{full}</span>
}

// Nút phụ. `tall` (thanh màn ngang): cao bằng nút chính, có dòng phụ. Màn dọc: 1 dòng.
// `cellMode`: 1 ô của lưới 4 ô màn dọc mùa Tết. `compact`: thanh ngang mùa Tết
function SecondaryButton({item, quiet = false, tall = false, cellMode = false, compact = false, busy, onChoose, className = ''}: {item: Goal; quiet?: boolean; tall?: boolean; cellMode?: boolean; compact?: boolean; busy: boolean; onChoose: (goal: WelcomeGoal) => void; className?: string}) {
  return (
    <button
      type="button"
      onClick={() => onChoose(item.goal)}
      data-ob-goal={item.goal}
      aria-busy={busy}
      className={`flex min-w-0 items-center gap-2.5 border-[1.5px] bg-black/60 text-left font-bold backdrop-blur transition ${ring} ${
        cellMode
          ? cell
          : tall
            ? `h-16 shrink-0 rounded-[18px] px-[18px] [@media(max-height:500px)]:h-[52px] ${compact ? '[@media(max-height:500px)]:px-3' : ''}`
            : 'h-[52px] shrink-0 justify-center rounded-[14px] px-2'
      } ${quiet ? 'border-white/20 hover:border-white/45' : 'border-[#e8b27d]/55 hover:border-[#e8b27d]'} ${busy ? 'cursor-progress' : ''} ${className}`}
    >
      {item.icon(`size-5 shrink-0 ${quiet ? 'text-[#c9bfb4]' : 'text-[#e8b27d]'} ${compact ? lowIcon : ''}`)}
      <span className={`flex min-w-0 flex-col ${cellMode ? 'max-w-full items-center sm:items-start' : ''}`}>
        <span className={`flex min-w-0 leading-tight ${cellMode ? 'text-[13px] sm:text-[15px]' : compact ? 'text-[15px] [@media(max-height:500px)]:text-[14px]' : 'text-[15px]'}`}>
          <Label full={item.title} brief={item.brief} cellMode={cellMode} compact={compact} />
        </span>
        {tall && <span className={`truncate text-[11.5px] font-semibold leading-snug text-[#b9aea2] ${short}`}>{item.sub}</span>}
      </span>
    </button>
  )
}

// Ô Tết (đỏ sơn mài, viền vàng), cùng cỡ nút phụ. Biểu tượng pixel trên ô giấy kem.
// Dòng phụ vàng: quẻ đã gieo ("Quẻ 36 · Bình an") hoặc lời mời; ẩn khi hàng chật
function TetTile({door, title, sub, onOpen, tall = false, cellMode = false}: {door: WelcomeTetDoor; title: string; sub: string; onOpen: (door: WelcomeTetDoor) => void; tall?: boolean; cellMode?: boolean}) {
  const Icon = door === 'que' ? QueIcon : ThiepIcon
  return (
    <button
      type="button"
      onClick={() => onOpen(door)}
      aria-haspopup="dialog"
      aria-label={`${title}: ${sub}`}
      className={`${tetFont.className} flex min-w-0 items-center gap-2.5 border border-[#f2c14e]/60 bg-[#8f1d22] text-left text-[#fff4dc] shadow-[inset_0_-3px_0_#5e0d11] transition hover:border-[#ffd877] hover:bg-[#a0232a] motion-safe:hover:-translate-y-0.5 ${tetFocus} ${
        cellMode ? cell : tall ? 'h-16 shrink-0 rounded-[18px] pl-2.5 pr-4 [@media(max-height:500px)]:h-[52px] [@media(max-height:500px)]:gap-2 [@media(max-height:500px)]:pl-2 [@media(max-height:500px)]:pr-3' : ''
      }`}
    >
      <span aria-hidden className={`grid shrink-0 place-items-center rounded-[11px] bg-[#fff3da] shadow-[inset_0_-2px_0_#d9a441] ${cellMode ? 'size-8 rounded-[9px] sm:size-[38px] sm:rounded-[11px]' : 'size-[38px] [@media(max-height:500px)]:size-7 [@media(max-height:500px)]:rounded-[8px]'}`}>
        <Icon className={cellMode ? 'size-[22px] sm:size-[26px]' : 'size-[26px] [@media(max-height:500px)]:size-5'} />
      </span>
      <span className={`flex min-w-0 flex-col ${cellMode ? 'items-center sm:items-start' : ''}`}>
        <span className={`truncate font-extrabold leading-tight ${cellMode ? 'text-[13px] sm:text-[15px]' : 'text-[15px] [@media(max-height:500px)]:text-[14px]'}`}>{title}</span>
        <span className={`truncate text-[11.5px] font-semibold leading-snug text-[#ffd877] ${cellMode ? 'max-sm:hidden' : `max-xl:hidden ${short}`}`}>{sub}</span>
      </span>
    </button>
  )
}

export function Welcome({
  entered,
  onGone,
  returning,
  visitDay,
  level,
  canPickSeat,
  seat,
  onSeat,
  onWarmSeat,
  seatLoading,
  station,
  track,
  customMinutes,
  pixelMusic,
  loaded,
  onGoal,
  top,
  lang,
  legal,
  onTet,
}: {
  entered: boolean
  onGone: () => void
  // null = chưa đọc xong localStorage
  returning: boolean | null
  visitDay: number
  level: string
  // Studio bật seatPickOpen và phòng đang chọn có bản nữ
  canPickSeat: boolean
  seat: Seat
  onSeat: (seat: Seat) => void
  onWarmSeat: (seat: Seat) => void
  seatLoading: Seat | null
  // Trạm và bài sẽ phát khi bấm nút nghe nhạc
  station: string
  track: string
  // Bàn pha phin đang bật: đồng hồ phin nhận số phút tuỳ chỉnh, không chỉ 15 / 25 / 45
  customMinutes: boolean
  // Nhạc kiểu pixel (musicPixelOpen): nút chính nghe nhạc có bao đĩa thay nốt nhạc
  pixelMusic: boolean
  loaded: boolean
  onGoal: (goal: WelcomeGoal) => void
  // Hàng trên cùng: bên trái (về trang Bin, ☕), bên phải EN/VI; dòng điều khoản
  top: ReactNode
  lang: ReactNode
  legal: ReactNode
  // Có = đang mùa Tết: 2 ô Xin quẻ / Gửi thiệp, bấm thì ChillRoom vào quán và mở ngăn Tết đúng cửa
  onTet?: (door: WelcomeTetDoor) => void
}) {
  const t = useT()
  const locale = useLang()
  const w = t.welcome.ob
  const tet = Boolean(onTet)
  // Quẻ của mình đã gieo (cửa Xin quẻ): ô Xin quẻ ghi số quẻ thay lời mời
  const [que, setQue] = useState<number | null>(null)
  const [last, setLast] = useState<WelcomeGoal | null>(null)
  const [minutes, setMinutes] = useState(25)
  useEffect(() => {
    try {
      /* eslint-disable react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate */
      const g = localStorage.getItem(GOAL_KEY)
      if (g === 'music' || g === 'focus' || g === 'look') setLast(g)
      // Cùng điều kiện với Focus.tsx, để số phút ghi trên nút đúng là số phút phin sẽ chạy
      const m = Number(localStorage.getItem(MINUTES_KEY))
      setMinutes(FOCUS_OPTIONS.includes(m) || (customMinutes && m >= CUSTOM_MIN && m <= CUSTOM_MAX) ? m : 25)
      setQue(readSelfQue())
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // Chặn storage → mặc định nghe nhạc, 25 phút
    }
  }, [customMinutes])

  const chosen = useRef(false)
  const choose = (goal: WelcomeGoal, early = false) => {
    if (chosen.current) return
    // React đã chạy (EarlyTap thôi bắt) nhưng quán chưa sẵn sàng: giữ cú bấm như EarlyTap, chạy khi
    // `loaded` đổi (effect bên dưới). Không có bước này thì cú bấm trong khoảng hở đó bị nuốt
    if (!loaded) {
      window.__chillTap ??= goal
      return
    }
    chosen.current = true
    dropEarlyTap()
    try {
      localStorage.setItem(GOAL_KEY, goal)
    } catch {
      // bỏ qua
    }
    trackEvent({name: 'Chill Welcome', props: {goal, visitor: returning ? 'returning' : 'new', ...(early ? {early} : {})}})
    onGoal(goal)
  }

  // Cú bấm lúc trang chưa chạy xong (EarlyTap.tsx): từ giờ React lo, rồi chạy đúng nút khách đã bấm
  // khi quán sẵn sàng (đã biết khách mới / cũ)
  useEffect(() => {
    window.__chillLive = true
  }, [])
  const runEarlyTap = useEffectEvent(() => {
    const goal = window.__chillTap
    if (goal === 'music' || goal === 'focus' || goal === 'look') choose(goal, true)
    else dropEarlyTap()
  })
  useEffect(() => {
    // Vào thẳng quán bằng đường khác (link bàn nhóm…) thì bỏ cú bấm sớm
    if (entered) dropEarlyTap()
    else if (loaded && returning !== null) runEarlyTap()
  }, [loaded, returning, entered])

  // Nút chính: khách quay lại lần trước hẹn giờ thì là Tập trung, còn lại là nghe nhạc
  const focusFirst = returning === true && last === 'focus'
  const music: Goal = {goal: 'music', icon: (c) => (pixelMusic && !focusFirst ? <DiscSleeve out={returning === true} /> : <NoteIcon className={c} />), title: returning && !focusFirst ? w.continueMusic : w.music, sub: focusFirst ? station : `${station} · ${track}`, brief: w.musicShort}
  const focus: Goal = {goal: 'focus', icon: (c) => <TimerIcon className={c} />, title: focusFirst ? w.continueFocus(minutes) : w.focusMin(minutes), sub: w.focus, brief: w.focusShort}
  const look: Goal = {goal: 'look', icon: (c) => <EyeIcon className={c} />, title: w.lookShort, sub: w.lookSub, brief: w.lookShort}
  const primary = focusFirst ? focus : music
  const second = focusFirst ? music : focus

  // Enter khi chưa có nút nào được focus = bấm nút chính (bàn phím cũng vào quán bằng 1 phím)
  const onEnterKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const active = document.activeElement
    if (active && active !== document.body) return
    choose(primary.goal)
  })
  useEffect(() => {
    if (entered || returning === null) return
    const onKey = (e: KeyboardEvent) => onEnterKey(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [entered, returning])

  const busy = !loaded
  const eyebrow = returning ? (visitDay >= 2 ? w.day(visitDay, level) : null) : 'Chill for work'
  const title = returning ? w.backNoName : t.welcome.title
  // Công tắc Anh / Chị kèm nhãn nhìn thấy được ("Người ngồi"), để 2 nút không bị đọc như thêm
  // một việc nữa cạnh Nghe nhạc / Tập trung. Màn thấp (xoay ngang) bỏ nhãn, chỉ còn mặt
  const seatToggle = (touch: boolean) =>
    canPickSeat && (
      <div className="flex shrink-0 items-center gap-2.5">
        <span aria-hidden className="text-[12.5px] font-semibold text-[#cfc5ba] [@media(max-height:500px)]:hidden">
          {t.room.seatTitle}
        </span>
        <SeatToggle seat={seat} onSeat={onSeat} onWarm={onWarmSeat} loading={seatLoading} label={t.welcome.seat} names={t.room.seats} variant={touch ? 'touch' : 'bar'} />
      </div>
    )

  const tetTiles = (mode: 'tall' | 'cell') =>
    onTet && (
      <>
        <TetTile door="que" title={t.welcome.tet.que} sub={que !== null ? t.welcome.tet.queNo(que + 1, tierLabel(LOCS[que].tier, locale)) : t.welcome.tet.queSub} onOpen={onTet} tall={mode === 'tall'} cellMode={mode === 'cell'} />
        <TetTile door="thiep" title={t.welcome.tet.thiep} sub={t.welcome.tet.thiepSub} onOpen={onTet} tall={mode === 'tall'} cellMode={mode === 'cell'} />
      </>
    )
  // Nhãn "Mùa Tết" giữa 2 ô Tết: thanh ngang 1 hàng (gắn trên mép khay), lưới 4 ô màn dọc
  const tetCap = (place: string) => (
    <span aria-hidden className={`${tetFont.className} pointer-events-none absolute z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-[#f2c14e]/70 bg-[#7a1218] px-2.5 py-px text-[10px] font-extrabold tracking-[0.2em] text-[#ffd877] ${place}`}>
      {t.welcome.tet.cap}
    </span>
  )

  return (
    <div
      inert={entered}
      onTransitionEnd={(e) => entered && e.target === e.currentTarget && onGone()}
      className={`absolute inset-0 z-50 bg-[linear-gradient(to_top,rgba(0,0,0,0.72),rgba(0,0,0,0.28)_16%,transparent_32%)] text-[#ede6dd] transition-opacity duration-500 portrait:bg-none ${
        entered ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3 sm:p-5">
        {top}
        <div className="flex items-center gap-2">
          {tet && canPickSeat && <SeatToggle seat={seat} onSeat={onSeat} onWarm={onWarmSeat} loading={seatLoading} label={t.welcome.seat} names={t.room.seats} variant="top" />}
          {lang}
        </div>
      </div>

      {/* Chưa đọc xong máy khách (returning === null, gồm cả HTML từ máy chủ) thì vẽ như khách mới,
          để trang vừa mở đã có tiêu đề và nút thay vì nền trống. Nút mờ tới khi trang tải xong */}
      {/* ——— Màn ngang: 1 thanh trên dải quầy. Hẹp hơn 1280px thì dòng chữ lên trên hàng nút.
          Màn thấp (điện thoại xoay ngang, cao ≤ 500px): tiêu đề lên giữa thanh trên cùng, thanh chỉ còn
          1 hàng nút cao 44–52px, Anh/Chị chỉ còn mặt, để cảnh quán không bị che quá 1/4 màn ——— */}
      <h2 className={`pointer-events-none absolute inset-x-0 top-0 hidden justify-center ${tet && canPickSeat ? 'pl-28 pr-[13.5rem]' : 'px-32'} pt-[max(1.125rem,env(safe-area-inset-top))] text-center text-[15px] font-extrabold leading-tight text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.9)] landscape:[@media(max-height:500px)]:flex`}>
        <span className="truncate">{title}</span>
      </h2>
      <div className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-2.5 px-4 pb-3 portrait:hidden [@media(max-height:500px)]:gap-1 [@media(max-height:500px)]:px-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] [@media(max-height:500px)]:pb-[max(0.375rem,env(safe-area-inset-bottom))]`}>
        {tet ? (
          // Mùa Tết: 5 nút. Từ 1440px tiêu đề nằm cùng hàng; hẹp hơn thì tiêu đề lên trên. Dưới 1280px
          // 2 ô Tết bỏ dòng phụ; dưới 1024px hàng nút xuống dòng
          <div className="flex w-fit max-w-full flex-col items-center gap-3 rounded-[26px] border border-white/10 bg-[#18120e]/90 p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.85)] backdrop-blur-md min-[1440px]:flex-row min-[1440px]:pl-6 [@media(max-height:500px)]:rounded-[20px] [@media(max-height:500px)]:p-1.5">
            <div className="flex flex-col gap-1 px-2 pt-1 text-center min-[1440px]:mr-2 min-[1440px]:p-0 min-[1440px]:text-left [@media(max-height:500px)]:hidden">
              <h2 className="text-balance text-[17px] font-extrabold leading-tight text-white min-[1440px]:whitespace-nowrap">{title}</h2>
              {returning ? (
                eyebrow && <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#e8b27d] min-[1440px]:whitespace-nowrap">{eyebrow}</p>
              ) : (
                <p className="text-[13px] text-[#cfc5ba] min-[1440px]:whitespace-nowrap">{w.sub}</p>
              )}
            </div>
            <div className="flex max-w-full flex-wrap items-center justify-center gap-3 lg:flex-nowrap [@media(max-height:500px)]:w-full [@media(max-height:500px)]:flex-nowrap [@media(max-height:500px)]:gap-1.5">
              <PrimaryButton item={primary} compact busy={busy} onChoose={choose} className="max-w-[20rem] [@media(max-height:500px)]:h-[52px] [@media(max-height:500px)]:gap-2.5 [@media(max-height:500px)]:pl-3.5 [@media(max-height:500px)]:pr-4" />
              <SecondaryButton item={second} tall compact busy={busy} onChoose={choose} />
              <SecondaryButton item={look} quiet tall compact busy={busy} onChoose={choose} />
              <span aria-hidden className="mx-0.5 hidden h-10 w-px bg-white/15 lg:block [@media(max-height:500px)]:hidden" />
              <div role="group" aria-label="Mùa Tết" className="relative flex shrink-0 gap-3 [@media(max-height:500px)]:gap-1.5">
                {tetCap('left-1/2 top-[-23px] min-[1440px]:block')}
                {tetTiles('tall')}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex w-fit max-w-full flex-col items-center gap-3 rounded-[26px] border border-white/10 bg-[#18120e]/90 p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.85)] backdrop-blur-md xl:flex-row xl:pl-6 [@media(max-height:500px)]:rounded-[22px] [@media(max-height:500px)]:p-2">
            <div className="flex flex-col gap-1 px-2 pt-1 text-center xl:mr-2 xl:p-0 xl:text-left [@media(max-height:500px)]:hidden">
              <h2 className="text-balance text-[17px] font-extrabold leading-tight text-white xl:whitespace-nowrap">{title}</h2>
              {returning ? (
                eyebrow && <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#e8b27d] xl:whitespace-nowrap">{eyebrow}</p>
              ) : (
                <p className="text-[13px] text-[#cfc5ba] xl:whitespace-nowrap">{w.sub}</p>
              )}
            </div>
            <div className="flex max-w-full flex-wrap items-center justify-center gap-3 xl:flex-nowrap [@media(max-height:500px)]:w-full [@media(max-height:500px)]:flex-nowrap [@media(max-height:500px)]:gap-2">
              <PrimaryButton item={primary} busy={busy} onChoose={choose} className="max-w-[20rem] [@media(max-height:500px)]:h-[52px] [@media(max-height:500px)]:pl-4 [@media(max-height:500px)]:pr-5" />
              <SecondaryButton item={second} tall busy={busy} onChoose={choose} />
              <SecondaryButton item={look} quiet tall busy={busy} onChoose={choose} />
              {canPickSeat && <span aria-hidden className="mx-1 hidden h-10 w-px bg-white/15 xl:block" />}
              {seatToggle(false)}
            </div>
          </div>
        )}
        <div className="text-[11px] text-white/60">{legal}</div>
      </div>

      {/* ——— Màn dọc: khung này trùng đúng khung cảnh (xem ChillRoom: cảnh 16:9 nằm giữa khoảng
          top-[6.5rem]…bottom-[11rem]). Hàng giữa để trống cho cảnh, chữ ở trên, nút ở dưới ——— */}
      <div className={`absolute inset-x-0 bottom-[11rem] hidden grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] portrait:grid top-[6.5rem] max-sm:top-[5.25rem]`}>
        <div className="flex min-h-0 flex-col items-center justify-end gap-2 px-5 pb-4 text-center">
          {eyebrow && <p className={`font-mono text-[11px] uppercase tracking-[0.2em] text-[#e8b27d] ${returning ? '' : '[@media(max-height:700px)]:hidden'}`}>{eyebrow}</p>}
          {/* Màn rất thấp (điện thoại 320×568): chữ nhỏ lại và bỏ dòng mô tả, để không chạm thanh trên */}
          <h2 className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl [@media(max-height:600px)]:text-xl">{title}</h2>
          {!returning && <p className="text-pretty text-sm text-[#ded5cb] sm:text-base [@media(max-height:600px)]:hidden">{w.sub}</p>}
        </div>
        <div aria-hidden className="aspect-video w-full" />
        <div className="flex min-h-0 flex-col items-center px-4 pt-[clamp(0.75rem,5dvh,3.5rem)]">
          {/* Màn dọc mà rộng (tablet, cửa sổ hẹp trên máy tính): 3 nút nằm 1 hàng cho đỡ cao.
              Dòng điều khoản đi liền dưới cùng trong luồng, để không bao giờ bị nút đè lên */}
          <div className="flex w-full max-w-md flex-col gap-3 sm:max-w-2xl [@media(max-height:600px)]:gap-2">
            {tet ? (
              // Mùa Tết: nút nghe nhạc cả hàng, dưới là lưới 4 ô (2 nút phụ + 2 ô Tết)
              <>
                <PrimaryButton item={primary} busy={busy} onChoose={choose} className="w-full justify-center" />
                <div className="relative grid grid-cols-2 gap-2 min-[360px]:mt-1.5 min-[360px]:grid-cols-4 sm:gap-3">
                  <SecondaryButton item={second} cellMode busy={busy} onChoose={choose} />
                  <SecondaryButton item={look} quiet cellMode busy={busy} onChoose={choose} />
                  {tetCap('left-3/4 top-[-17px] min-[360px]:block')}
                  <div role="group" aria-label="Mùa Tết" className="contents">
                    {tetTiles('cell')}
                  </div>
                </div>
              </>
            ) : (
            <div className="flex flex-col gap-3 sm:flex-row [@media(max-height:600px)]:gap-2">
              <PrimaryButton item={primary} busy={busy} onChoose={choose} className="w-full justify-center sm:w-auto sm:flex-1" />
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
                <SecondaryButton item={second} busy={busy} onChoose={choose} className="sm:h-16 sm:rounded-[18px] sm:px-[18px]" />
                <SecondaryButton item={look} quiet busy={busy} onChoose={choose} className="sm:h-16 sm:rounded-[18px] sm:px-[18px]" />
              </div>
            </div>
            )}
            {!tet && canPickSeat && <div className="flex justify-center">{seatToggle(true)}</div>}
            <div className="text-center text-[11px] text-white/60">{legal}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
