'use client'

// Trang mở thiệp /chill/thiep (khung xám N1 → N2).
// N1: phong bao "Bạn có thiệp Tết từ [tên]". Chạm "Mở thiệp" thì phát tiếng mở thiệp (bốp + ukulele):
//     trình duyệt chỉ cho phát tiếng sau một cú chạm, nên phải có bước này.
//     0,8 giây sau tiếng mở thiệp, nhạc nền (40 giây của bài Bicycle Basket, sound.ts) lên dần; nút loa ở góc cảnh thiệp.
// N2: tấm thiệp, kèm mảnh giấy "Lộc của Mướp" rơi xuống dưới (lì xì tượng trưng, loc.ts). Nút chính "Gửi lại một thiệp" đưa vào quán và mở sẵn phần soạn thiệp
//     (điều hướng phía trình duyệt, không tải lại trang). Hết mùa Tết (Studio tắt) thì nút thành "Vào quán".
import dynamic from 'next/dynamic'
import {useRouter} from 'next/navigation'
import {useEffect, useId, useRef, useState} from 'react'
import {trackEvent} from '@/lib/analytics'
import {setLang, type Lang} from '../i18n'
import {TetButton, TetCard} from './TetCard'
import {locIndexFor} from './loc'
import {TetFortune} from './TetFortune'
import {CARD_MUSIC, cardMusic, pauseWhenHidden, setSoundOff, soundOff} from './sound'
import {TetBlossoms, TetGarland, tetFont, tetGoldBtn} from './TetFrame'
import {TetLangProvider, useTr} from './lang'
import {themeById, type TetThemeId} from './themes'
import {wishById} from './wishes'

const SOUND = '/chill/tet/mo-thiep.mp3'
// Nhạc nền vào sau tiếng mở thiệp (dài 1,8 giây) thêm 0,8 giây
const MUSIC_DELAY = 2.6

// Ngăn soạn thiệp chỉ tải khi bấm "Gửi thiệp ngay" (55 câu chúc + phần gửi), trang mở thiệp vẫn nhẹ
const TetSheet = dynamic(() => import('./TetSheet').then((m) => m.TetSheet), {ssr: false})

// Nền đỏ rượu, quầng vàng sau phong bao (khung đỏ-vàng kim, TetFrame.tsx)
const PAGE_BG =
  'bg-[#3d070a] bg-[radial-gradient(55%_40%_at_50%_36%,rgba(255,200,90,0.24),transparent_70%),radial-gradient(130%_80%_at_50%_0%,#8a1419,#3d070a_72%)]'

// Phong bao pixel: thân đỏ, nắp gập bậc thang, dải vàng và nút tròn ở giữa (không có chữ, không dấu +)
function EnvelopeArt() {
  const flap = Array.from({length: 9}, (_, i) => ({x: 2 + i * 2, w: 40 - (2 + i * 2) * 2, y: 4 + i}))
  return (
    <>
      <rect x="2" y="4" width="40" height="50" fill="#D22B32" />
      <rect x="2" y="4" width="40" height="2" fill="#E8474C" />
      <rect x="2" y="52" width="40" height="2" fill="#A01E24" />
      <rect x="40" y="6" width="2" height="46" fill="#B8232A" />
      {flap.map((f) => (
        <rect key={f.y} x={f.x} y={f.y} width={f.w} height={1} fill="#B8232A" />
      ))}
      <rect x="2" y="30" width="40" height="3" fill="#F2C14E" />
      <rect x="2" y="33" width="40" height="1" fill="#C9962E" />
      <rect x="18" y="26" width="8" height="10" fill="#F2C14E" />
      <rect x="19" y="27" width="6" height="8" fill="#FFE7A3" />
      <rect x="20" y="28" width="4" height="6" fill="#E9B949" />
    </>
  )
}

function Envelope({className = ''}: {className?: string}) {
  return (
    <svg viewBox="0 0 44 56" aria-hidden className={`[shape-rendering:crispEdges] ${className}`}>
      <EnvelopeArt />
    </svg>
  )
}

// Đường xé răng cưa ngang mép trên (y ≈ 15), mỗi răng 2 ô
const ZIG = Array.from({length: 21}, (_, i) => `${2 + i * 2},${i % 2 ? 16 : 14}`)
const TOP_CLIP = `0,0 44,0 44,15 ${[...ZIG].reverse().join(' ')} 0,15`
const BODY_CLIP = `0,15 ${ZIG.join(' ')} 44,15 44,56 0,56`
const TEAR_AT = 0.55

// Phong bao vuốt để xé (P1·6, duyệt 09/12/2026): vuốt ngang trên phong bao, mép trên rách theo đường
// răng cưa và bật ra theo ngón tay; vuốt đủ 55% bề ngang thì mép bay đi rồi thiệp mở. Thả sớm thì mép
// về chỗ cũ. Nút "Mở thiệp" vẫn là cách chính (bàn phím, trình đọc màn hình): phong bao chỉ là cách vui.
// touch-action: pan-y để trang vẫn cuộn dọc; vùng vuốt nằm trong phong bao, cách mép màn hình, kẻo đụng
// cử chỉ "quay lại" của trình duyệt trong app Zalo / Messenger.
function TearEnvelope({onTear, className = ''}: {onTear: () => void; className?: string}) {
  const id = useId().replace(/:/g, '')
  const [p, setP] = useState(0)
  const [torn, setTorn] = useState(false)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{x: number; w: number} | null>(null)

  const end = () => {
    if (!start.current) return
    start.current = null
    setDragging(false)
    if (p >= TEAR_AT) {
      setTorn(true)
      onTear()
    } else setP(0)
  }

  return (
    <div
      className={`relative touch-pan-y select-none ${torn || p > 0 ? '' : 'motion-safe:animate-[bounce_2.4s_steps(4)_infinite]'} ${className}`}
      onPointerDown={(e) => {
        if (torn) return
        start.current = {x: e.clientX, w: e.currentTarget.getBoundingClientRect().width}
        setDragging(true)
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!start.current) return
        setP(Math.min(1, Math.abs(e.clientX - start.current.x) / start.current.w))
      }}
      onPointerUp={end}
      onPointerCancel={() => {
        start.current = null
        setDragging(false)
        setP(0)
      }}
    >
      <svg viewBox="0 0 44 56" aria-hidden className="w-full overflow-visible drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)] [shape-rendering:crispEdges]">
        <defs>
          <clipPath id={`${id}t`}>
            <polygon points={TOP_CLIP} />
          </clipPath>
          <clipPath id={`${id}b`}>
            <polygon points={BODY_CLIP} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}b)`}>
          <EnvelopeArt />
        </g>
        {/* Mép trên: xoay quanh góc phải theo ngón tay, xé xong thì bay lên rồi mờ đi */}
        <g
          clipPath={`url(#${id}t)`}
          style={{
            transformOrigin: '42px 15px',
            transform: torn ? 'translate(-6px,-26px) rotate(-38deg)' : `rotate(${-p * 22}deg) translateY(${-p * 3}px)`,
            opacity: torn ? 0 : 1,
            transition: torn ? 'transform .4s ease-out, opacity .4s ease-out' : dragging ? 'none' : 'transform .25s ease-out',
          }}
        >
          <EnvelopeArt />
        </g>
      </svg>
    </div>
  )
}

// Mảnh giấy lộc: giấy kem viền vàng, nghiêng nhẹ như tờ giấy kẹp, đọc được trên mọi theme
type ReceiverProps = {wishId: string | null; themeId: TetThemeId | null; name: string; lang: Lang; tetOn: boolean}

// Cả trang theo ngôn ngữ của thiệp (người gửi chọn), không theo máy người nhận
export function TetReceiver(props: ReceiverProps) {
  return (
    <TetLangProvider value={props.lang}>
      <Receiver {...props} />
    </TetLangProvider>
  )
}

function Receiver({wishId, themeId, name, lang, tetOn}: ReceiverProps) {
  const tr = useTr()
  // Ngăn trả lời mở bằng ngôn ngữ của thiệp; người nhận bấm EN / VI thì đổi và quán cũng nhớ
  const [replyLang, setReplyLang] = useState(lang)
  const router = useRouter()
  const wish = wishById(wishId)
  const theme = themeById(themeId)
  const [open, setOpen] = useState(false)
  // Ngăn "Gửi lại một thiệp" ngay trên trang này (P1·4): loaded = đã tải, replyOpen = đang mở (để có hiệu ứng trượt lên)
  const [loaded, setLoaded] = useState(false)
  const [replyOpen, setReplyOpen] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  // Nhạc nền (đoạn 40 giây của quán, sound.ts): musicOn = đang phát, để nút loa đổi hình
  const [musicOn, setMusicOn] = useState(false)
  const [music] = useState(() => cardMusic(setMusicOn))
  // Tên bài chỉ hiện 6 giây đầu rồi nút thu về biểu tượng loa, đỡ che cảnh
  const [showTitle, setShowTitle] = useState(false)
  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- hiện tên bài khi nhạc bắt đầu, ẩn sau 6 giây */
    setShowTitle(musicOn)
    if (!musicOn) return
    const t = window.setTimeout(() => setShowTitle(false), 6000)
    return () => window.clearTimeout(t)
  }, [musicOn])

  useEffect(() => {
    if (!wish) return
    // Tải nhạc sau khi trang đã hiện để không làm chậm lúc mở trong Zalo; người đã tắt tiếng thì không tải
    const t = window.setTimeout(() => !soundOff() && music.prefetch(), 1500)
    const off = pauseWhenHidden()
    return () => {
      window.clearTimeout(t)
      off()
      // Rời trang (vào quán) thì nhạc thiệp tắt dần, không phát chồng lên nhạc quán
      music.stop(0.5)
    }
  }, [wish, music])

  useEffect(() => {
    if (!wish) return
    trackEvent({name: 'Chill Tet', props: {action: 'view', group: wish.group, theme: theme?.id}})
    // Tải sẵn tiếng mở thiệp (22 KB) để chạm là kêu ngay
    const a = new Audio(SOUND)
    a.preload = 'auto'
    a.volume = 0.8
    audio.current = a
  }, [wish, theme])

  if (!wish || !theme) {
    return (
      <main lang={lang} className={`${tetFont.className} ${PAGE_BG} flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center text-[#fff4dc]`}>
        <Envelope className="w-20 opacity-60" />
        <h1 className="text-xl font-extrabold">{tr('Link thiệp này bị hỏng', 'This card link is broken')}</h1>
        <p className="max-w-xs text-sm font-medium text-[#f6c9c0]">{tr('Có thể link bị cắt mất một đoạn khi gửi. Nhờ người gửi gửi lại nhé.', 'Part of it may have been cut off. Ask the sender to send it again.')}</p>
        <button type="button" onClick={() => router.push('/chill?ref=thiep')} className={`h-12 rounded-[14px] px-6 ${tetGoldBtn}`}>
          {tr('Vào quán Lofi Pixel Cafe', 'Visit Lofi Pixel Cafe')}
        </button>
      </main>
    )
  }

  // Phát tiếng ngay trong cú chạm (Safari chỉ cho phát trong lúc người dùng đang thao tác)
  const pop = () => {
    if (soundOff()) return
    music.start(MUSIC_DELAY)
    const a = audio.current
    if (!a) return
    a.currentTime = 0
    // Trình duyệt chặn tiếng thì thiệp vẫn mở bình thường
    void a.play().catch(() => {})
  }
  const unwrap = (how: 'tap' | 'tear') => {
    setOpen(true)
    trackEvent({name: 'Chill Tet', props: {action: 'unwrap', group: wish.group, theme: theme.id, channel: how}})
  }

  const isGroup = wish.group === 'ca-nhom'
  const cardKey = `${wish.id}|${theme.id}|${name}`
  const locIdx = locIndexFor({wishId: wish.id, themeId: theme.id, name})

  const enterCafe = () => {
    music.stop(0.5)
    router.push('/chill?ref=thiep')
  }
  // Nút loa: tắt thì tắt cả nhạc lẫn tiếng hiệu ứng và nhớ trên máy; bật lại thì phát lại đoạn nhạc từ đầu
  const toggleSound = () => {
    if (music.playing()) {
      music.stop(0.3)
      setSoundOff(true)
    } else {
      setSoundOff(false)
      music.start(0)
    }
  }
  const reply = () => {
    trackEvent({name: 'Chill Tet', props: {action: 'reply', group: wish.group, theme: theme.id}})
    // Hết mùa thiệp: chỉ mời vào quán
    if (!tetOn) return enterCafe()
    trackEvent({name: 'Chill Tet', props: {action: 'open', from: 'link'}})
    setLoaded(true)
    // Đợi một khung hình để ngăn trượt lên thay vì hiện ngay
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setReplyOpen(true)))
  }

  // Nút loa nằm ở góc trời của cảnh thiệp (không che câu chúc). Đang phát thì hiện tên bài
  const soundBtn = (
    <button
      type="button"
      onClick={toggleSound}
      aria-pressed={musicOn}
      aria-label={musicOn ? tr('Tắt nhạc', 'Turn music off') : tr(`Bật nhạc: ${CARD_MUSIC.title}, nhạc của quán Lofi Pixel Cafe`, `Play music: ${CARD_MUSIC.title}, from Lofi Pixel Cafe`)}
      title={musicOn ? `${tr('Đang phát', 'Now playing')}: ${CARD_MUSIC.title} · Lofi Pixel Cafe` : tr('Bật nhạc', 'Play music')}
      className="absolute right-3 top-3 z-10 flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-2.5 text-[11.5px] font-bold text-white backdrop-blur-sm transition before:absolute before:-inset-1 before:content-[''] hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd877]"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-[17px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {musicOn ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
      {showTitle && (
        <span className="max-w-[8.5rem] truncate">
          <span aria-hidden className="text-[#ffd877]">♪</span> {CARD_MUSIC.title}
        </span>
      )}
    </button>
  )

  return (
    <main lang={lang} className={`${tetFont.className} ${PAGE_BG} relative flex h-dvh justify-center overflow-hidden sm:items-center sm:py-6 [@media(orientation:landscape)_and_(max-height:520px)]:py-2.5`}>
      <style>{`
        @keyframes tet-in{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
        @keyframes tet-out{to{opacity:0;transform:translateY(-40px) scale(.9)}}
        @keyframes tet-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(-4px)}}
        .tet-card-in{animation:tet-in .45s steps(6) both}
        @media (prefers-reduced-motion:reduce){.tet-card-in{animation:none}}
      `}</style>
      {!open ? (
        <section className="flex min-h-dvh w-full max-w-[420px] flex-col items-center justify-center gap-7 px-6 text-center sm:min-h-0 sm:py-16 [@media(orientation:landscape)_and_(max-height:520px)]:min-h-0 [@media(orientation:landscape)_and_(max-height:520px)]:max-w-[720px] [@media(orientation:landscape)_and_(max-height:520px)]:flex-row [@media(orientation:landscape)_and_(max-height:520px)]:gap-10 [@media(orientation:landscape)_and_(max-height:520px)]:py-0 [@media(orientation:landscape)_and_(max-height:520px)]:text-left">
          {/* Điện thoại xoay ngang: phong bao bên trái, chữ + nút bên phải để vừa một màn */}
          <TetGarland />
          <TetBlossoms />
          <TearEnvelope
            className="w-36 [@media(orientation:landscape)_and_(max-height:520px)]:w-28 [@media(orientation:landscape)_and_(max-height:520px)]:shrink-0"
            onTear={() => {
              pop()
              window.setTimeout(() => unwrap('tear'), 420)
            }}
          />
          <div className="contents [@media(orientation:landscape)_and_(max-height:520px)]:flex [@media(orientation:landscape)_and_(max-height:520px)]:flex-col [@media(orientation:landscape)_and_(max-height:520px)]:items-start [@media(orientation:landscape)_and_(max-height:520px)]:gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">{tr('Mướp chúc Tết', 'Happy Tết from Mướp')}</p>
            <h1 className="text-balance text-[28px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[24px] font-black leading-tight text-[#fff4dc] [text-shadow:0_3px_0_#5a0c10]">
              {isGroup ? (
                name ? (
                  <>
                    {tr('Cả nhóm có thiệp Tết', 'A Tết card for all of you')}
                    <br />
                    {tr('từ', 'from')} <span className="text-[#ffd24d]">{name}</span>
                  </>
                ) : (
                  tr('Cả nhóm có một thiệp Tết', 'A Tết card for all of you')
                )
              ) : name ? (
                <>
                  {tr('Bạn có thiệp Tết', 'A Tết card for you')}
                  <br />
                  {tr('từ', 'from')} <span className="text-[#ffd24d]">{name}</span>
                </>
              ) : (
                tr('Bạn có một thiệp Tết', 'A Tết card for you')
              )}
            </h1>
            <p className="text-balance text-[15px] font-semibold text-[#f6c9c0]">{isGroup ? tr('Mỗi người xin thầy Mướp một quẻ riêng', 'Everyone draws their own fortune from Master Mướp') : tr('Bên trong có quẻ đầu năm của thầy Mướp', 'With a New Year fortune from Master Mướp inside')}</p>
          </div>
          <p aria-hidden className="-mt-3 flex items-center gap-2 [@media(orientation:landscape)_and_(max-height:520px)]:mt-0 text-[13px] font-semibold text-[#f6c9c0]">
            <span className="motion-safe:animate-[tet-nudge_1.6s_ease-in-out_infinite]">⟵</span>
            {tr('Vuốt ngang để xé bao', 'Swipe across to tear it open')}
            <span className="motion-safe:animate-[tet-nudge_1.6s_ease-in-out_infinite_reverse]">⟶</span>
          </p>
          <button
            type="button"
            onClick={() => {
              pop()
              unwrap('tap')
            }}
            autoFocus
            className={`h-16 w-full max-w-xs rounded-[18px] text-[18px] [@media(orientation:landscape)_and_(max-height:520px)]:h-13 ${tetGoldBtn}`}
          >
            {tr('Mở thiệp', 'Open the card')}
          </button>
          </div>
        </section>
      ) : (
        <TetCard
          theme={theme}
          wish={wish}
          name={name}
          className="tet-card-in h-dvh w-full max-w-[440px] sm:h-[min(820px,calc(100dvh-48px))] sm:rounded-[28px] sm:shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]"
          reveal
          fit
          corner={soundBtn}
          slip={
            <TetFortune
              cardKey={cardKey}
              fixedIndex={isGroup ? null : locIdx}
              color={theme.eb}
              onEvent={(e) => trackEvent({name: 'Chill Tet', props: {...e, group: wish.group, theme: theme.id}})}
            />
          }
          footer={
            // Một nút, chữ trên nút là lời mời (thiệp vừa một màn hình nên bỏ dòng hỏi phía trên). Hết mùa (Studio tắt) thì mời ghé quán
            <TetButton theme={theme} onClick={reply} className="truncate px-4">
              {tetOn
                ? name
                  ? tr(`🧧 Gửi lại thiệp cho ${name}`, `🧧 Send one back to ${name}`)
                  : tr('🧧 Gửi thiệp Tết cho bạn bè', '🧧 Send a Tết card to friends')
                : tr('Ghé quán Lofi Pixel Cafe nghe nhạc', 'Visit Lofi Pixel Cafe for music')}
            </TetButton>
          }
        />
      )}
      {loaded && (
        // Lớp phủ cố định: thiệp dài hơn màn hình vẫn thấy ngăn ở đáy. Bấm nền tối để đóng
        <div className={`fixed inset-0 z-50 ${replyOpen ? '' : 'pointer-events-none'}`}>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={() => setReplyOpen(false)}
            className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${replyOpen ? 'opacity-100' : 'opacity-0'}`}
          />
          <TetSheet
            lang={replyLang}
            onLang={(l) => {
              setReplyLang(l)
              setLang(l)
            }}
            open={replyOpen} onClose={() => setReplyOpen(false)} from="link" replyTo={name || undefined} onEnterCafe={enterCafe} />
        </div>
      )}
    </main>
  )
}
