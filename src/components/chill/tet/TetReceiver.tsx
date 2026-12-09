'use client'

// Trang mở thiệp /chill/thiep (khung xám N1 → N2).
// N1: phong bao "Bạn có thiệp Tết từ [tên]". Chạm "Mở thiệp" thì phát tiếng mở thiệp (bốp + ukulele):
//     trình duyệt chỉ cho phát tiếng sau một cú chạm, nên phải có bước này.
// N2: tấm thiệp, kèm mảnh giấy "Lộc của Mướp" rơi xuống dưới (lì xì tượng trưng, loc.ts). Nút chính "Gửi lại một thiệp" đưa vào quán và mở sẵn phần soạn thiệp
//     (điều hướng phía trình duyệt, không tải lại trang). Hết mùa Tết (Studio tắt) thì nút thành "Vào quán".
import {useRouter} from 'next/navigation'
import {useEffect, useRef, useState} from 'react'
import {trackEvent} from '@/lib/analytics'
import {TetButton, TetCard} from './TetCard'
import {LOC_ICONS, locFor} from './loc'
import {Pixels, TetBlossoms, TetGarland, tetFont, tetGoldBtn} from './TetFrame'
import {themeById, type TetThemeId} from './themes'
import {wishById} from './wishes'

const SOUND = '/chill/tet/mo-thiep.mp3'

// Nền đỏ rượu, quầng vàng sau phong bao (khung đỏ-vàng kim, TetFrame.tsx)
const PAGE_BG =
  'bg-[#3d070a] bg-[radial-gradient(55%_40%_at_50%_36%,rgba(255,200,90,0.24),transparent_70%),radial-gradient(130%_80%_at_50%_0%,#8a1419,#3d070a_72%)]'

// Phong bao pixel: thân đỏ, nắp gập bậc thang, dải vàng và nút tròn ở giữa (không có chữ, không dấu +)
function Envelope({className = ''}: {className?: string}) {
  const flap = Array.from({length: 9}, (_, i) => ({x: 2 + i * 2, w: 40 - (2 + i * 2) * 2, y: 4 + i}))
  return (
    <svg viewBox="0 0 44 56" aria-hidden className={`[shape-rendering:crispEdges] ${className}`}>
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
    </svg>
  )
}

// Mảnh giấy lộc: giấy kem viền vàng, nghiêng nhẹ như tờ giấy kẹp, đọc được trên mọi theme
function LocSlip({loc}: {loc: ReturnType<typeof locFor>}) {
  return (
    <aside aria-label="Lộc của Mướp" className="flex items-center gap-[3cqw] rounded-[10px] bg-[#fff3da] px-[3.5cqw] py-[2.6cqw] text-[#7a1218] shadow-[0_4px_0_#d9a441,0_14px_24px_-14px_rgba(0,0,0,0.7)]">
      <Pixels rows={[...LOC_ICONS[loc.icon]]} className="size-[max(34px,10cqw)] shrink-0" />
      <p className="min-w-0">
        <span className="block text-[max(10px,2.7cqw)] font-extrabold uppercase tracking-[0.2em] text-[#b3262c]">Lộc của Mướp</span>
        <span className="block text-pretty text-[max(14px,4cqw)] font-bold leading-snug">{loc.text}</span>
      </p>
    </aside>
  )
}

export function TetReceiver({wishId, themeId, name, tetOn}: {wishId: string | null; themeId: TetThemeId | null; name: string; tetOn: boolean}) {
  const router = useRouter()
  const wish = wishById(wishId)
  const theme = themeById(themeId)
  const [open, setOpen] = useState(false)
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

  const unwrap = () => {
    const a = audio.current
    if (a) {
      a.currentTime = 0
      // Trình duyệt chặn tiếng thì thiệp vẫn mở bình thường
      void a.play().catch(() => {})
    }
    setOpen(true)
    trackEvent({name: 'Chill Tet', props: {action: 'unwrap', group: wish.group, theme: theme.id}})
  }

  const reply = () => {
    trackEvent({name: 'Chill Tet', props: {action: 'reply', group: wish.group, theme: theme.id}})
    router.push(tetOn ? '/chill?ref=thiep&tet=1' : '/chill?ref=thiep')
  }

  return (
    <main className={`${tetFont.className} ${PAGE_BG} relative flex min-h-dvh justify-center overflow-hidden sm:items-center sm:py-6`}>
      <style>{`
        @keyframes tet-in{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
        @keyframes tet-out{to{opacity:0;transform:translateY(-40px) scale(.9)}}
        .tet-card-in{animation:tet-in .45s steps(6) both}
        @media (prefers-reduced-motion:reduce){.tet-card-in{animation:none}}
      `}</style>
      {!open ? (
        <section className="flex min-h-dvh w-full max-w-[420px] flex-col items-center justify-center gap-7 px-6 text-center sm:min-h-0 sm:py-16">
          <TetGarland />
          <TetBlossoms />
          <Envelope className="w-36 drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)] motion-safe:animate-[bounce_2.4s_steps(4)_infinite]" />
          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">Mướp chúc Tết</p>
            <h1 className="text-balance text-[28px] font-black leading-tight text-[#fff4dc] [text-shadow:0_3px_0_#5a0c10]">
              {name ? (
                <>
                  Bạn có thiệp Tết
                  <br />
                  từ <span className="text-[#ffd24d]">{name}</span>
                </>
              ) : (
                'Bạn có một thiệp Tết'
              )}
            </h1>
            <p className="text-[15px] font-semibold text-[#f6c9c0]">Bên trong có lộc của Mướp</p>
          </div>
          <button
            type="button"
            onClick={unwrap}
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
          slip={<LocSlip loc={locFor({wishId: wish.id, themeId: theme.id, name})} />}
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
    </main>
  )
}
