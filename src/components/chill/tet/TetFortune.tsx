'use client'

// "Thầy Mướp phán quẻ" (P2·7b, duyệt 09/12/2026): phần dưới thiệp, chỗ mảnh giấy lộc.
// 1. Lời mời "Nhờ thầy Mướp phán" (hoặc "Chỉ gieo quẻ" cho ai không muốn nhập tuổi).
// 2. Ô nhập: tên gọi (không bắt buộc), ngày sinh dương lịch, Nam / Nữ / Không muốn nói.
// 3. Mướp hoá thân thầy (khăn xếp, kính tròn), lắc ống quẻ có tiếng que lách cách, que rơi "Quẻ số N".
// 4. Lá số trên thiệp: tuổi + mệnh, sao chiếu mệnh, tuổi với năm Mùi, mệnh với năm, màu và số hợp, quẻ lộc.
// Riêng tư: tuổi, giới tính, tên chỉ nằm trong localStorage máy này (tuvi.ts tính tại chỗ), có nút xoá.
// Không gửi lên máy chủ, không vào link, không vào số liệu đo. Ảnh khoe chỉ có con giáp, sao và quẻ.
// Thiệp 1–1: quẻ cố định theo link (fixedIndex). Thiệp nhóm: mỗi máy tự gieo một quẻ, nhớ theo link.
import Image from 'next/image'
import {useEffect, useId, useMemo, useRef, useState, type FormEvent} from 'react'
import {createPortal} from 'react-dom'
import {cleanName, NAME_MAX} from './link'
import {drawLocIndex, LOC_ICONS, LOC_TILE, LOCS, TIER_LABEL, type LocTier} from './loc'
import {Pixels, tetFont, tetGoldBtn, tetPanel} from './TetFrame'
import {CHI, fortuneOf, validDate, type Gender, type Profile} from './tuvi'

const PROFILE_KEY = 'chill-tet-tuoi'
const queKey = (cardKey: string) => `chill-tet-loc:${cardKey}`

type Saved = {i: number; tuvi: boolean}
export type FortuneEvent = {action: 'phan' | 'gieo' | 'khoe'; tier: LocTier; channel?: string}

function readSaved(cardKey: string): Saved | null {
  try {
    const raw = window.localStorage.getItem(queKey(cardKey))
    if (raw === null) return null
    const v: unknown = JSON.parse(raw)
    // Bản trước chỉ lưu số thứ tự quẻ
    const s: Saved | null = typeof v === 'number' ? {i: v, tuvi: false} : v && typeof v === 'object' && 'i' in v ? {i: Number(v.i), tuvi: 'tuvi' in v && v.tuvi === true} : null
    return s && Number.isInteger(s.i) && LOCS[s.i] ? s : null
  } catch {
    return null
  }
}

function readProfile(): Profile | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(PROFILE_KEY) ?? 'null') as Partial<Profile> | null
    if (!v || !validDate(Number(v.d), Number(v.m), Number(v.y)) || !['nam', 'nu', 'khac'].includes(String(v.g))) return null
    return {name: cleanName(String(v.name ?? '')), d: Number(v.d), m: Number(v.m), y: Number(v.y), g: v.g as Gender}
  } catch {
    return null
  }
}

function store(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

const CREAM = 'rounded-[10px] bg-[#fff3da] text-[#7a1218] shadow-[0_4px_0_#d9a441,0_14px_24px_-14px_rgba(0,0,0,0.7)]'
const LABEL = 'block text-[max(10px,2.7cqw)] font-extrabold uppercase tracking-[0.2em] text-[#b3262c]'

// Mảnh giấy quẻ. Bậc: Bình an giữ như cũ; Cát ghi thêm chữ; Đại cát giấy viền vàng + vệt sáng lướt qua
function LocSlip({i, className = ''}: {i: number; className?: string}) {
  const loc = LOCS[i]
  const dai = loc.tier === 'dai-cat'
  return (
    <aside
      aria-label={`Quẻ số ${i + 1}, ${TIER_LABEL[loc.tier]}`}
      className={`relative flex items-center gap-[3cqw] overflow-hidden px-[3.5cqw] py-[2.6cqw] ${CREAM} ${dai ? 'outline outline-[3px] -outline-offset-[3px] outline-[#e9b949]' : ''} ${className}`}
    >
      {dai && <span aria-hidden className="tet-shine pointer-events-none absolute inset-0" />}
      <span className="shrink-0 rounded-[8px] p-[1.4cqw]" style={{background: LOC_TILE}}>
        <Pixels rows={[...LOC_ICONS[loc.icon]]} className="block size-[max(30px,8.6cqw)]" />
      </span>
      <p className="min-w-0">
        <span className={`${LABEL} ${dai ? '!text-[#a8650a]' : ''}`}>
          Quẻ số {i + 1}
          {loc.tier !== 'binh-an' && ` · ${TIER_LABEL[loc.tier]}`}
        </span>
        <span className="block text-pretty text-[max(14px,4cqw)] font-bold leading-snug">{loc.text}</span>
      </p>
    </aside>
  )
}

// Ống quẻ pixel: thân đỏ hai đai vàng, que tre đầu đỏ ló lên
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

// Mướp hoá thân thầy: vẽ đè khăn xếp + kính tròn lên ảnh Mướp (57×89, cùng lưới điểm ảnh)
const TURBAN: [number, number, number][] = [
  [10, 17, 45],
  [11, 15, 47],
  [12, 14, 48],
  [13, 14, 48],
  [14, 14, 48],
  [15, 14, 48],
  [16, 14, 48],
  [17, 15, 47],
]

function MuopThay({className = ''}: {className?: string}) {
  const ring = (x: number) => (
    <g key={x}>
      <rect x={x + 1} y={22} width={8} height={6} fill="#ffffff" opacity={0.22} />
      <rect x={x + 1} y={21} width={8} height={1} fill="#3b2412" />
      <rect x={x + 1} y={28} width={8} height={1} fill="#3b2412" />
      <rect x={x} y={22} width={1} height={6} fill="#3b2412" />
      <rect x={x + 9} y={22} width={1} height={6} fill="#3b2412" />
    </g>
  )
  return (
    <div className={`relative ${className}`} style={{aspectRatio: '57 / 89'}}>
      <Image src="/chill/tet/muop.png" alt="" width={57} height={89} unoptimized className="absolute inset-0 size-full [image-rendering:pixelated]" />
      <svg viewBox="0 0 57 89" aria-hidden className="absolute inset-0 size-full [shape-rendering:crispEdges]">
        {TURBAN.map(([y, x1, x2]) => (
          <rect key={y} x={x1} y={y} width={x2 - x1 + 1} height={1} fill={y % 2 ? '#2f2b57' : '#46407a'} />
        ))}
        <rect x={29} y={12} width={5} height={5} fill="#5b5494" />
        <rect x={30} y={13} width={3} height={3} fill="#ffd24d" />
        {ring(19)}
        {ring(36)}
        <rect x={29} y={23} width={7} height={1} fill="#3b2412" />
      </svg>
    </div>
  )
}

// Tiếng que tre lách cách: nhiễu ngắn qua lọc dải, tạo bằng code (không cần file, không nhạc cụ)
function clacks(ctx: AudioContext, from: number, count: number, gap: number, final: boolean) {
  const len = Math.floor(ctx.sampleRate * 0.05)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let k = 0; k < len; k++) data[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 6)
  const hit = (t: number, freq: number, vol: number) => {
    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = freq
    bp.Q.value = 4
    const g = ctx.createGain()
    g.gain.value = vol
    src.connect(bp).connect(g).connect(ctx.destination)
    src.start(t)
  }
  const t0 = ctx.currentTime + from
  for (let k = 0; k < count; k++) hit(t0 + k * gap + Math.random() * 0.03, 1700 + Math.random() * 900, 0.5)
  if (final) hit(t0 + count * gap + 0.25, 900, 0.9)
}

type Phase = 'puff' | 'shake' | 'stick' | 'read'

function Ritual({i, onDone, audio}: {i: number; onDone: () => void; audio: AudioContext | null}) {
  const [phase, setPhase] = useState<Phase>('puff')
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const at: [Phase | 'done', number][] = fast
      ? [['stick', 100], ['done', 1100]]
      : [['shake', 550], ['stick', 2150], ['read', 2950], ['done', 4000]]
    if (audio && !fast) clacks(audio, 0.55, 13, 0.12, true)
    const timers = at.map(([p, ms]) => window.setTimeout(() => (p === 'done' ? done.current() : setPhase(p)), ms))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [audio])

  const caption = {puff: 'Mướp hoá thân thầy…', shake: 'Thầy đang lắc quẻ…', stick: `Quẻ số ${i + 1}!`, read: 'Để thầy xem nào…'}[phase]
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <div className="relative flex items-end justify-center gap-3">
        {phase === 'puff' && (
          <span aria-hidden className="tet-puff absolute inset-x-6 top-6 bottom-0 rounded-full bg-[radial-gradient(circle,#fff4dc_0%,#fff4dc_38%,transparent_70%)]" />
        )}
        <MuopThay className={`w-[132px] ${phase === 'puff' ? 'opacity-0' : 'tet-pop-in'}`} />
        <div className="relative mb-2">
          {(phase === 'stick' || phase === 'read') && (
            <span aria-hidden className="tet-stick absolute left-1/2 top-0 h-12 w-2 -translate-x-1/2 bg-[#e9a93a] shadow-[inset_0_6px_0_#d22b32]" />
          )}
          <span className={`block origin-bottom ${phase === 'shake' ? 'tet-shake-long' : ''}`}>
            <Pixels rows={ONG_QUE} className="block h-[92px] w-auto" />
          </span>
        </div>
      </div>
      <p aria-live="polite" className={`text-[22px] font-black text-[#ffd24d] [text-shadow:0_3px_0_#5a0c10] ${phase === 'stick' ? 'tet-pop-in' : ''}`}>
        {caption}
      </p>
    </div>
  )
}

function FortuneForm({initial, onSubmit, onSkip}: {initial: Profile | null; onSubmit: (p: Profile) => void; onSkip: () => void}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [d, setD] = useState(initial ? String(initial.d) : '')
  const [m, setM] = useState(initial ? String(initial.m) : '')
  const [y, setY] = useState(initial ? String(initial.y) : '')
  const [g, setG] = useState<Gender | null>(initial?.g ?? null)
  const [error, setError] = useState('')
  const errId = useId()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const [dd, mm, yy] = [d, m, y].map((v) => Number(v.trim()))
    if (!validDate(dd, mm, yy)) return setError('Ngày sinh chưa đúng, ví dụ 15 / 1 / 1990.')
    if (!g) return setError('Chọn Nam, Nữ hoặc Không muốn nói.')
    onSubmit({name: cleanName(name), d: dd, m: mm, y: yy, g})
  }
  const field =
    'h-12 w-full rounded-xl border border-[#f2c14e]/50 bg-black/20 px-3 text-[16px] font-bold text-[#fff4dc] placeholder:text-[#f6c9c0]/70 outline-none focus:border-[#ffd877] focus:bg-black/30'
  const num = (v: string) => v.replace(/\D/g, '')
  const GENDERS: [Gender, string][] = [
    ['nam', 'Nam'],
    ['nu', 'Nữ'],
    ['khac', 'Không muốn nói'],
  ]

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#f6c9c0]">
        Tên gọi (không bắt buộc)
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="nickname" placeholder="Lan" className={field} />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[13px] font-semibold text-[#f6c9c0]">Ngày sinh (dương lịch)</legend>
        <div className="grid grid-cols-[1fr_1fr_1.5fr] gap-2">
          <input aria-label="Ngày" inputMode="numeric" maxLength={2} placeholder="Ngày" value={d} onChange={(e) => (setD(num(e.target.value)), setError(''))} aria-describedby={error ? errId : undefined} autoFocus className={field} />
          <input aria-label="Tháng" inputMode="numeric" maxLength={2} placeholder="Tháng" value={m} onChange={(e) => (setM(num(e.target.value)), setError(''))} aria-describedby={error ? errId : undefined} className={field} />
          <input aria-label="Năm" inputMode="numeric" maxLength={4} placeholder="Năm" value={y} onChange={(e) => (setY(num(e.target.value)), setError(''))} aria-describedby={error ? errId : undefined} className={field} />
        </div>
      </fieldset>
      <div role="radiogroup" aria-label="Giới tính" className="grid grid-cols-[1fr_1fr_1.6fr] gap-2">
        {GENDERS.map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={g === v}
            onClick={() => (setG(v), setError(''))}
            className={`h-11 rounded-xl border text-[14px] font-bold transition ${g === v ? 'border-[#ffd877] bg-[#ffd877] text-[#5a1206]' : 'border-[#f2c14e]/50 bg-black/15 text-[#fff4dc]'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-[12px] font-medium leading-snug text-[#f6c9c0]">
        Sao chiếu mệnh tính riêng cho nam và nữ, nên chọn “Không muốn nói” thì thầy bỏ phần sao. Mướp chỉ tính trên máy bạn, không gửi đi đâu.
      </p>
      {error && (
        <p id={errId} role="alert" className="text-[13px] font-bold text-[#ffd877]">
          {error}
        </p>
      )}
      <button type="submit" className={`h-14 rounded-2xl text-[17px] ${tetGoldBtn}`}>
        Nhờ thầy phán
      </button>
      <button type="button" onClick={onSkip} className="min-h-11 text-[14px] font-bold text-[#f6c9c0] underline underline-offset-4">
        Chỉ gieo quẻ, không xem tuổi
      </button>
    </form>
  )
}

const KHOE_TEXT = 'Quẻ đầu năm của mình do thầy Mướp phán 🧧 Xin quẻ ở applebin.me/lixi?ref=khoe-loc'

// "Khoe quẻ" (P1·5): ảnh dọc 4:5 vẽ ở máy chủ (/chill/thiep/loc?i=<số>[&chi=&sao=]), không tên, không ngày sinh.
// Điện thoại có bảng chia sẻ nhận ảnh thì chia sẻ thẳng ảnh; còn lại hiện ảnh to để nhấn giữ lưu / tải về.
// Tải sẵn ảnh: Safari chỉ cho gọi bảng chia sẻ khi cú chạm còn "nóng".
function KhoeLoc({src, color, label, onDone}: {src: string; color: string; label: string; onDone: (channel: 'native' | 'preview') => void}) {
  const file = useRef<File | null>(null)
  const [preview, setPreview] = useState(false)
  const [touch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  useEffect(() => {
    let alive = true
    file.current = null
    const t = window.setTimeout(() => {
      fetch(src)
        .then((r) => (r.ok ? r.blob() : Promise.reject()))
        .then((b) => {
          if (alive) file.current = new File([b], 'que-cua-muop.png', {type: 'image/png'})
        })
        .catch(() => {})
    }, 1500)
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
      {/* Portal ra body: mảnh giấy đang xoay (transform) sẽ "nhốt" lớp fixed bên trong nó */}
      {preview &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Ảnh quẻ của bạn" className={`${tetFont.className} fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/[0.88] p-5 text-center text-[#fff4dc]`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh PNG vẽ sẵn ở máy chủ, cần nhấn giữ để lưu */}
            <img src={src} alt="Quẻ của Mướp" width={1080} height={1350} className="max-h-[68dvh] w-auto rounded-2xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]" />
            <p className="max-w-xs text-[14px] font-semibold text-[#f6c9c0]">
              {touch ? 'Nhấn giữ ảnh để lưu, rồi đăng story hoặc gửi vào nhóm chat.' : 'Tải ảnh về rồi đăng lên Facebook hoặc gửi vào nhóm chat.'}
            </p>
            <div className="flex gap-2">
              {!touch && (
                <a href={src} download="que-cua-muop.png" className={`flex h-12 items-center rounded-xl px-5 text-[15px] ${tetGoldBtn}`}>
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

const FORTUNE_CSS = `
@keyframes tet-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
@keyframes tet-shine{0%{background-position:150% 0}55%,100%{background-position:-60% 0}}
@keyframes tet-puff{0%{opacity:0;transform:scale(.4)}35%{opacity:1;transform:scale(1.1)}100%{opacity:.9;transform:scale(1.25)}}
@keyframes tet-pop-in{0%{opacity:0;transform:scale(.6)}70%{opacity:1;transform:scale(1.08)}100%{transform:none}}
@keyframes tet-stick{0%{transform:translate(-50%,10px);opacity:0}40%{opacity:1}100%{transform:translate(-50%,-46px) rotate(14deg)}}
.tet-shake-long{animation:tet-shake .24s ease-in-out 7}
.tet-shine{background-image:linear-gradient(110deg,transparent 38%,rgba(255,222,130,.6) 50%,transparent 62%);background-size:250% 100%;animation:tet-shine 2.8s ease-in-out infinite}
.tet-puff{animation:tet-puff .55s ease-out both}
.tet-pop-in{animation:tet-pop-in .4s cubic-bezier(.3,.8,.3,1.2) both}
.tet-stick{animation:tet-stick .5s cubic-bezier(.2,.9,.3,1.2) forwards}
@media (prefers-reduced-motion:reduce){.tet-shake-long,.tet-shine,.tet-puff,.tet-pop-in,.tet-stick{animation:none}}
`

export function TetFortune({cardKey, fixedIndex, color, onEvent}: {cardKey: string; fixedIndex: number | null; color: string; onEvent: (e: FortuneEvent) => void}) {
  // Chỉ chạy trên trình duyệt: phần này chỉ hiện sau khi mở thiệp
  const [saved, setSaved] = useState<Saved | null>(() => readSaved(cardKey))
  const [profile, setProfile] = useState<Profile | null>(() => readProfile())
  const [sheet, setSheet] = useState<'form' | 'ritual' | null>(null)
  const [pending, setPending] = useState<Saved | null>(null)
  const [audio, setAudio] = useState<AudioContext | null>(null)
  const titleId = useId()
  const fortune = useMemo(() => (profile ? fortuneOf(profile) : null), [profile])

  const startRitual = (tuvi: boolean) => {
    // Tạo AudioContext ngay trong cú bấm (Safari chỉ cho phát tiếng sau thao tác)
    try {
      const ctx = audio ?? new AudioContext()
      void ctx.resume()
      setAudio(ctx)
    } catch {}
    setPending({i: saved?.i ?? fixedIndex ?? drawLocIndex(), tuvi})
    setSheet('ritual')
  }
  const finish = () => {
    if (!pending) return
    store(queKey(cardKey), pending)
    setSaved(pending)
    setSheet(null)
    onEvent({action: pending.tuvi ? 'phan' : 'gieo', tier: LOCS[pending.i].tier})
  }
  const submitProfile = (p: Profile) => {
    store(PROFILE_KEY, p)
    setProfile(p)
    startRitual(true)
  }
  const forget = () => {
    store(PROFILE_KEY, null)
    setProfile(null)
    if (saved) {
      const next = {...saved, tuvi: false}
      store(queKey(cardKey), next)
      setSaved(next)
    }
  }

  // Esc đóng ô nhập (lúc đang gieo thì không)
  useEffect(() => {
    if (sheet !== 'form') return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet])

  const showTuvi = saved?.tuvi && fortune
  const khoeSrc = saved ? `/chill/thiep/loc?i=${saved.i}${showTuvi ? `&chi=${fortune.chi}${fortune.sao !== null ? `&sao=${fortune.sao}` : ''}` : ''}` : ''

  return (
    <>
      <style>{FORTUNE_CSS}</style>
      {!saved ? (
        <aside aria-label="Thầy Mướp xem quẻ đầu năm" className={`flex items-center gap-[3.5cqw] px-[3.5cqw] py-[3cqw] ${CREAM}`}>
          <Pixels rows={ONG_QUE} className="block h-[max(54px,15cqw)] w-auto shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-[2cqw]">
            <p>
              <span className={LABEL}>Thầy Mướp xem quẻ đầu năm</span>
              <span className="block text-pretty text-[max(13px,3.7cqw)] font-bold leading-snug">Tuổi, sao chiếu mệnh, màu hợp và một quẻ lộc.</span>
            </p>
            <button type="button" onClick={() => setSheet('form')} className={`min-h-11 rounded-xl px-3 text-[max(14px,3.9cqw)] ${tetGoldBtn}`}>
              Nhờ thầy Mướp phán
            </button>
            <button type="button" onClick={() => startRitual(false)} className="min-h-9 text-[max(12px,3.4cqw)] font-bold text-[#a5524a] underline underline-offset-4">
              Chỉ gieo quẻ
            </button>
          </div>
        </aside>
      ) : (
        <div className="tet-drop flex flex-col items-stretch gap-[2.4cqw]">
          {showTuvi && (
            <aside aria-label="Lá số đầu năm" className={`px-[4cqw] py-[3.5cqw] ${CREAM}`}>
              <span className={LABEL}>Thầy Mướp phán</span>
              <p className="mt-0.5 text-[max(17px,4.8cqw)] font-black leading-tight">{profile!.name ? `Cho ${profile!.name}` : 'Lá số đầu năm của bạn'}</p>
              <p className="text-[max(12px,3.4cqw)] font-semibold text-[#a5524a]">
                Tuổi {fortune.canChi} · mệnh {fortune.napAm}
              </p>
              <dl className="mt-[2.4cqw] flex flex-col gap-[1.8cqw] text-[max(13px,3.6cqw)] leading-snug">
                {[
                  ['Sao chiếu mệnh', fortune.saoText],
                  [`Tuổi ${CHI[fortune.chi]}`, fortune.tuoi],
                  ['Mệnh với năm', fortune.menh],
                  ['Màu và số hợp', `${fortune.colors} · số ${fortune.numbers}`],
                ]
                  .filter((r): r is [string, string] => !!r[1])
                  .map(([k, v]) => (
                    <div key={k} className="border-t border-[#e8c99a] pt-[1.6cqw]">
                      <dt className="text-[max(11px,3cqw)] font-extrabold uppercase tracking-[0.08em] text-[#b3262c]">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
              </dl>
              <p className="mt-[2.4cqw] text-[max(11px,3cqw)] font-medium text-[#a5524a]">
                Mướp phán cho vui. Tuổi bạn nhập chỉ nằm trên máy này.{' '}
                <button type="button" onClick={forget} className="font-bold underline underline-offset-2">
                  Xoá thông tin của tôi
                </button>
              </p>
            </aside>
          )}
          <LocSlip i={saved.i} />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!showTuvi && (
              <button type="button" onClick={() => setSheet('form')} className="min-h-10 px-1 text-[max(13px,3.5cqw)] font-bold underline underline-offset-4" style={{color}}>
                Nhờ thầy Mướp xem tuổi
              </button>
            )}
            <KhoeLoc src={khoeSrc} color={color} label="Khoe quẻ" onDone={(channel) => onEvent({action: 'khoe', tier: LOCS[saved.i].tier, channel})} />
          </div>
        </div>
      )}

      {sheet &&
        createPortal(
          <div className={`${tetFont.className} fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center`}>
            <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={`relative w-full max-w-[420px] rounded-t-[28px] px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 text-[#fff4dc] sm:rounded-[28px] ${tetPanel}`}>
              {sheet === 'form' ? (
                <>
                  <button type="button" aria-label="Đóng" onClick={() => setSheet(null)} className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border border-[#f2c14e]/60 text-[20px] font-bold">
                    ×
                  </button>
                  <div className="mb-4 flex items-end gap-3 pr-12">
                    <MuopThay className="w-[52px] shrink-0" />
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">Tết Đinh Mùi · 2027</p>
                      <h2 id={titleId} className="text-[22px] font-black leading-tight [text-shadow:0_3px_0_#5a0c10]">
                        Cho thầy xin tuổi nào
                      </h2>
                    </div>
                  </div>
                  <FortuneForm initial={profile} onSubmit={submitProfile} onSkip={() => startRitual(false)} />
                </>
              ) : (
                <>
                  <h2 id={titleId} className="sr-only">
                    Thầy Mướp đang gieo quẻ
                  </h2>
                  {pending && <Ritual i={pending.i} audio={audio} onDone={finish} />}
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

