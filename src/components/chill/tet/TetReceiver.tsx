'use client'

// Trang mở thiệp /chill/thiep (khung xám N1 → N2).
// N1: phong bao "Bạn có thiệp Tết từ [tên]". Chạm "Mở thiệp" thì phát tiếng mở thiệp (bốp + ukulele):
//     trình duyệt chỉ cho phát tiếng sau một cú chạm, nên phải có bước này.
// N2: tấm thiệp, kèm mảnh giấy "Lộc của Mướp" rơi xuống dưới (lì xì tượng trưng, loc.ts). Nút chính "Gửi lại một thiệp" đưa vào quán và mở sẵn phần soạn thiệp
//     (điều hướng phía trình duyệt, không tải lại trang). Hết mùa Tết (Studio tắt) thì nút thành "Vào quán".
import dynamic from 'next/dynamic'
import {useRouter} from 'next/navigation'
import {useCallback, useEffect, useId, useRef, useState, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {trackEvent} from '@/lib/analytics'
import {TetButton, TetCard} from './TetCard'
import {drawLocIndex, LOC_ICONS, LOC_TILE, LOCS, locIndexFor, TIER_LABEL} from './loc'
import {Pixels, TetBlossoms, TetGarland, tetFont, tetGoldBtn} from './TetFrame'
import {themeById, type TetThemeId} from './themes'
import {wishById} from './wishes'

const SOUND = '/chill/tet/mo-thiep.mp3'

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
// Bậc lộc: Bình an giữ như cũ; Cát ghi thêm chữ; Đại cát giấy viền vàng + vệt sáng lướt qua
function LocSlip({loc, className = ''}: {loc: (typeof LOCS)[number]; className?: string}) {
  const dai = loc.tier === 'dai-cat'
  return (
    <aside
      aria-label={`Lộc của Mướp, ${TIER_LABEL[loc.tier]}`}
      className={`relative flex items-center gap-[3cqw] overflow-hidden rounded-[10px] bg-[#fff3da] px-[3.5cqw] py-[2.6cqw] text-[#7a1218] shadow-[0_4px_0_#d9a441,0_14px_24px_-14px_rgba(0,0,0,0.7)] ${
        dai ? 'outline outline-[3px] -outline-offset-[3px] outline-[#e9b949]' : ''
      } ${className}`}
    >
      {dai && <span aria-hidden className="tet-shine pointer-events-none absolute inset-0" />}
      <span className="shrink-0 rounded-[8px] p-[1.4cqw]" style={{background: LOC_TILE}}>
        <Pixels rows={[...LOC_ICONS[loc.icon]]} className="block size-[max(30px,8.6cqw)]" />
      </span>
      <p className="min-w-0">
        <span className={`block text-[max(10px,2.7cqw)] font-extrabold uppercase tracking-[0.2em] ${dai ? 'text-[#a8650a]' : 'text-[#b3262c]'}`}>
          Lộc của Mướp{loc.tier !== 'binh-an' && ` · ${TIER_LABEL[loc.tier]}`}
        </span>
        <span className="block text-pretty text-[max(14px,4cqw)] font-bold leading-snug">{loc.text}</span>
      </p>
    </aside>
  )
}

// Ống quẻ pixel cho thiệp nhóm: thân đỏ hai đai vàng, que tre đầu đỏ ló lên
const ONG_QUE = [
  '...r...r....',
  '...Y.r.Y..r.',
  '.r.Y.Y.Y..Y.',
  '.Y.Y.Y.Y.rY.',
  '.Y.YYY.YYYY.',
  '.YYYYYYYYYY.',
  'RrrrrrrrrrrR',
  'RyyyyyyyyyyR',
  'RrrrrrrrrrrR',
  'RrrrryyrrrrR',
  'RrrryyyyrrrR',
  'RrrrryyrrrrR',
  'RrrrrrrrrrrR',
  'RrrrrrrrrrrR',
  'RyyyyyyyyyyR',
  'RrrrrrrrrrrR',
  'RRRRRRRRRRRR',
  '.RRRRRRRRRR.',
]

// Thiệp nhóm (P2·7): ai mở cũng tự gieo một lộc. Nhớ theo link trên máy này để tải lại vẫn ra lộc cũ
// (tab ẩn danh / máy khác thì gieo lại được: chấp nhận, lộc chỉ để vui)
const GIEO_MS = 1100

function GroupLoc({cardKey, onGieo, children}: {cardKey: string; onGieo: (index: number) => void; children: (index: number) => ReactNode}) {
  const storeKey = `chill-tet-loc:${cardKey}`
  // Chỉ chạy trên trình duyệt: phần này chỉ hiện sau khi mở thiệp
  const [index, setIndex] = useState<number | null>(() => {
    try {
      const v = Number(window.localStorage.getItem(storeKey))
      return window.localStorage.getItem(storeKey) !== null && Number.isInteger(v) && LOCS[v] ? v : null
    } catch {
      return null
    }
  })
  const [shaking, setShaking] = useState(false)

  useEffect(() => {
    if (!shaking) return
    const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = window.setTimeout(() => {
      const i = drawLocIndex()
      try {
        window.localStorage.setItem(storeKey, String(i))
      } catch {}
      setIndex(i)
      setShaking(false)
      onGieo(i)
    }, fast ? 150 : GIEO_MS)
    return () => window.clearTimeout(t)
  }, [shaking, storeKey, onGieo])

  if (index !== null) return <>{children(index)}</>

  return (
    <aside aria-label="Gieo quẻ lấy lộc" className="flex items-center gap-[3.5cqw] rounded-[10px] bg-[#fff3da] px-[3.5cqw] py-[3cqw] text-[#7a1218] shadow-[0_4px_0_#d9a441,0_14px_24px_-14px_rgba(0,0,0,0.7)]">
      <span className={`shrink-0 origin-bottom ${shaking ? 'tet-shake' : ''}`}>
        <Pixels rows={ONG_QUE} className="block h-[max(54px,15cqw)] w-auto" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[2cqw]">
        <p>
          <span className="block text-[max(10px,2.7cqw)] font-extrabold uppercase tracking-[0.2em] text-[#b3262c]">Lộc của Mướp</span>
          <span className="block text-pretty text-[max(13px,3.7cqw)] font-bold leading-snug">Mỗi người trong nhóm một lộc riêng. Gieo xem bạn được gì!</span>
        </p>
        <button type="button" disabled={shaking} onClick={() => setShaking(true)} className={`min-h-11 rounded-xl px-3 text-[max(14px,3.9cqw)] disabled:opacity-80 ${tetGoldBtn}`}>
          {shaking ? 'Đang gieo…' : 'Gieo quẻ lấy lộc'}
        </button>
      </div>
    </aside>
  )
}

// "Khoe lộc" (P1·5): ảnh dọc 4:5 vẽ ở máy chủ (/chill/thiep/loc?i=<số>), không có tên người gửi.
// Điện thoại có bảng chia sẻ nhận ảnh: chia sẻ thẳng ảnh (story, Zalo, nhóm chat). Còn lại (máy tính,
// trình duyệt trong app Zalo / Messenger): hiện ảnh to để nhấn giữ lưu, kèm nút tải về.
// Tải sẵn ảnh sau khi thiệp mở: Safari chỉ cho gọi bảng chia sẻ khi cú chạm còn "nóng", chờ tải ảnh
// xong mới gọi thì dễ bị chặn.
const KHOE_TEXT = 'Lộc đầu năm của mình từ Mướp 🧧 Bạn cũng bốc lộc ở applebin.me/lixi?ref=khoe-loc'

function KhoeLoc({index, color, label = 'Khoe lộc', onDone}: {index: number; color: string; label?: string; onDone: (channel: 'native' | 'preview') => void}) {
  const src = `/chill/thiep/loc?i=${index}`
  const file = useRef<File | null>(null)
  const [preview, setPreview] = useState(false)
  const [touch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  useEffect(() => {
    let alive = true
    const t = window.setTimeout(() => {
      fetch(src)
        .then((r) => (r.ok ? r.blob() : Promise.reject()))
        .then((b) => {
          if (alive) file.current = new File([b], 'loc-cua-muop.png', {type: 'image/png'})
        })
        .catch(() => {})
    }, 2500)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [src])

  const khoe = () => {
    const f = file.current
    if (f && navigator.canShare?.({files: [f]})) {
      onDone('native')
      void navigator.share({files: [f], text: KHOE_TEXT}).catch(() => {})
      return
    }
    onDone('preview')
    setPreview(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={khoe}
        className="flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[max(13px,3.5cqw)] font-bold transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{borderColor: color, color, outlineColor: color}}
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        {label}
      </button>
      {/* Portal ra body: mảnh giấy lộc đang xoay (transform) sẽ "nhốt" lớp fixed bên trong nó */}
      {preview &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Ảnh lộc của bạn" className={`${tetFont.className} fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/[0.88] p-5 text-center text-[#fff4dc]`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh PNG vẽ sẵn ở máy chủ, cần nhấn giữ để lưu */}
            <img src={src} alt="Lộc của Mướp" width={1080} height={1350} className="max-h-[68dvh] w-auto rounded-2xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]" />
            <p className="max-w-xs text-[14px] font-semibold text-[#f6c9c0]">
              {touch ? 'Nhấn giữ ảnh để lưu, rồi đăng story hoặc gửi vào nhóm chat.' : 'Tải ảnh về rồi đăng lên Facebook hoặc gửi vào nhóm chat.'}
            </p>
            <div className="flex gap-2">
              {!touch && (
                <a href={src} download="loc-cua-muop.png" className={`flex h-12 items-center rounded-xl px-5 text-[15px] ${tetGoldBtn}`}>
                  Tải ảnh
                </a>
              )}
              <button type="button" autoFocus onClick={() => setPreview(false)} className="h-12 rounded-xl border border-[#f2c14e]/60 px-5 text-[15px] font-bold">
                Đóng
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export function TetReceiver({wishId, themeId, name, tetOn}: {wishId: string | null; themeId: TetThemeId | null; name: string; tetOn: boolean}) {
  const router = useRouter()
  const wish = wishById(wishId)
  const theme = themeById(themeId)
  const [open, setOpen] = useState(false)
  // Ngăn "Gửi lại một thiệp" ngay trên trang này (P1·4): loaded = đã tải, replyOpen = đang mở (để có hiệu ứng trượt lên)
  const [loaded, setLoaded] = useState(false)
  const [replyOpen, setReplyOpen] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!wish) return
    trackEvent({name: 'Chill Tet', props: {action: 'view', group: wish.group, theme: theme?.id}})
    // Tải sẵn tiếng mở thiệp (22 KB) để chạm là kêu ngay
    const a = new Audio(SOUND)
    a.preload = 'auto'
    a.volume = 0.8
    audio.current = a
  }, [wish, theme])

  const onGieo = useCallback(
    (i: number) => trackEvent({name: 'Chill Tet', props: {action: 'gieo', group: wish?.group, theme: theme?.id, tier: LOCS[i].tier}}),
    [wish, theme],
  )

  if (!wish || !theme) {
    return (
      <main className={`${tetFont.className} ${PAGE_BG} flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center text-[#fff4dc]`}>
        <Envelope className="w-20 opacity-60" />
        <h1 className="text-xl font-extrabold">Link thiệp này bị hỏng</h1>
        <p className="max-w-xs text-sm font-medium text-[#f6c9c0]">Có thể link bị cắt mất một đoạn khi gửi. Nhờ người gửi gửi lại nhé.</p>
        <button type="button" onClick={() => router.push('/chill?ref=thiep')} className={`h-12 rounded-[14px] px-6 ${tetGoldBtn}`}>
          Vào quán Lofi Pixel Cafe
        </button>
      </main>
    )
  }

  // Phát tiếng ngay trong cú chạm (Safari chỉ cho phát trong lúc người dùng đang thao tác)
  const pop = () => {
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
  const locBlock = (i: number, label: string, drop = '') => (
    <div className={`flex flex-col items-end gap-[1.6cqw] ${drop}`}>
      <LocSlip loc={LOCS[i]} className="w-full" />
      <KhoeLoc
        index={i}
        color={theme.eb}
        label={label}
        onDone={(channel) => trackEvent({name: 'Chill Tet', props: {action: 'khoe', group: wish.group, theme: theme.id, channel, tier: LOCS[i].tier}})}
      />
    </div>
  )
  const enterCafe = () => router.push('/chill?ref=thiep')
  const reply = () => {
    trackEvent({name: 'Chill Tet', props: {action: 'reply', group: wish.group, theme: theme.id}})
    // Hết mùa thiệp: chỉ mời vào quán
    if (!tetOn) return enterCafe()
    trackEvent({name: 'Chill Tet', props: {action: 'open', from: 'link'}})
    setLoaded(true)
    // Đợi một khung hình để ngăn trượt lên thay vì hiện ngay
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setReplyOpen(true)))
  }

  return (
    <main className={`${tetFont.className} ${PAGE_BG} relative flex min-h-dvh justify-center overflow-hidden sm:items-center sm:py-6`}>
      <style>{`
        @keyframes tet-in{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
        @keyframes tet-out{to{opacity:0;transform:translateY(-40px) scale(.9)}}
        @keyframes tet-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(-4px)}}
        @keyframes tet-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
        @keyframes tet-shine{0%{background-position:150% 0}55%,100%{background-position:-60% 0}}
        .tet-shake{animation:tet-shake .22s ease-in-out 5}
        .tet-shine{background-image:linear-gradient(110deg,transparent 38%,rgba(255,222,130,.6) 50%,transparent 62%);background-size:250% 100%;animation:tet-shine 2.8s ease-in-out infinite}
        .tet-card-in{animation:tet-in .45s steps(6) both}
        @media (prefers-reduced-motion:reduce){.tet-card-in,.tet-shake,.tet-shine{animation:none}}
      `}</style>
      {!open ? (
        <section className="flex min-h-dvh w-full max-w-[420px] flex-col items-center justify-center gap-7 px-6 text-center sm:min-h-0 sm:py-16">
          <TetGarland />
          <TetBlossoms />
          <TearEnvelope
            className="w-36"
            onTear={() => {
              pop()
              window.setTimeout(() => unwrap('tear'), 420)
            }}
          />
          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">Mướp chúc Tết</p>
            <h1 className="text-balance text-[28px] font-black leading-tight text-[#fff4dc] [text-shadow:0_3px_0_#5a0c10]">
              {isGroup ? (
                name ? (
                  <>
                    Cả nhóm có thiệp Tết
                    <br />
                    từ <span className="text-[#ffd24d]">{name}</span>
                  </>
                ) : (
                  'Cả nhóm có một thiệp Tết'
                )
              ) : name ? (
                <>
                  Bạn có thiệp Tết
                  <br />
                  từ <span className="text-[#ffd24d]">{name}</span>
                </>
              ) : (
                'Bạn có một thiệp Tết'
              )}
            </h1>
            <p className="text-[15px] font-semibold text-[#f6c9c0]">{isGroup ? 'Mỗi người mở ra một lộc khác nhau' : 'Bên trong có lộc của Mướp'}</p>
          </div>
          <p aria-hidden className="-mt-3 flex items-center gap-2 text-[13px] font-semibold text-[#f6c9c0]">
            <span className="motion-safe:animate-[tet-nudge_1.6s_ease-in-out_infinite]">⟵</span>
            Vuốt ngang để xé bao
            <span className="motion-safe:animate-[tet-nudge_1.6s_ease-in-out_infinite_reverse]">⟶</span>
          </p>
          <button
            type="button"
            onClick={() => {
              pop()
              unwrap('tap')
            }}
            autoFocus
            className={`h-16 w-full max-w-xs rounded-[18px] text-[18px] ${tetGoldBtn}`}
          >
            Mở thiệp
          </button>
        </section>
      ) : (
        <TetCard
          theme={theme}
          wish={wish}
          name={name}
          className="tet-card-in min-h-dvh w-full max-w-[440px] sm:min-h-0 sm:h-[min(820px,calc(100dvh-48px))] sm:rounded-[28px] sm:shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]"
          reveal
          slip={
            isGroup ? (
              <GroupLoc cardKey={cardKey} onGieo={onGieo}>
                {(i) => locBlock(i, 'Khoe lộc vào nhóm', 'tet-drop')}
              </GroupLoc>
            ) : (
              locBlock(locIdx, 'Khoe lộc')
            )
          }
          footer={
            // Lời mời chủ động: hỏi trước, nút là việc làm ngay. Hết mùa (Studio tắt) thì mời ghé quán
            <div className="flex flex-col gap-[3cqw]">
              <div className="text-center">
                <p className="text-balance text-[max(15px,4.4cqw)] font-bold leading-snug">
                  {tetOn ? (name ? `Bạn có muốn gửi lại ${name} một thiệp Tết?` : 'Bạn có muốn gửi thiệp Tết cho bạn bè?') : 'Mướp đang đợi ở quán, ghé nghe nhạc nhé?'}
                </p>
                <p className="mt-0.5 text-[max(12px,3.3cqw)] opacity-75">
                  {tetOn ? 'Mướp viết sẵn lời chúc, bạn chỉ cần chọn người nhận.' : 'Nhạc lofi, tiếng phố và một chú mèo ngủ gật.'}
                </p>
              </div>
              <TetButton theme={theme} onClick={reply}>
                {tetOn ? '🧧 Gửi thiệp ngay' : 'Vào quán Lofi Pixel Cafe'}
              </TetButton>
            </div>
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
          <TetSheet open={replyOpen} onClose={() => setReplyOpen(false)} from="link" replyTo={name || undefined} onEnterCafe={enterCafe} />
        </div>
      )}
    </main>
  )
}
