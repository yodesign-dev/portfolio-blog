'use client'

// "Thầy Mướp phán quẻ" (P2·7b, duyệt 09/12/2026): phần dưới thiệp, chỗ mảnh giấy lộc.
// 1. Lời mời "Nhờ thầy Mướp phán" (hoặc "Chỉ gieo quẻ" cho ai không muốn nhập tuổi).
// 2. Ô nhập: tên gọi (không bắt buộc), ngày sinh dương lịch, Nam / Nữ / Không muốn nói.
// 3. Mướp hoá thân thầy (khăn xếp, kính tròn), lắc ống quẻ có tiếng que lách cách, que rơi "Quẻ số N".
// 4. Lá số trên thiệp: tuổi + mệnh, sao chiếu mệnh, tuổi với năm Mùi, mệnh với năm, màu và số hợp, quẻ lộc.
// Riêng tư: tuổi, giới tính, tên chỉ nằm trong localStorage máy này (tuvi.ts tính tại chỗ), có nút xoá.
// Không gửi lên máy chủ, không vào link, không vào số liệu đo. Ảnh khoe chỉ có con giáp, sao và quẻ.
// Thiệp nào cũng vậy (duyệt 29/12/2026): mỗi máy tự gieo một quẻ, nhớ theo link. Trước đó thiệp 1–1 cố định quẻ theo
// link, gửi một link cho nhiều người thì ai cũng ra cùng một quẻ.
// Quẻ cất ngay lúc que lật ra số (onReveal), không đợi bấm "Xong": thoát hay tải lại trang vẫn còn đúng quẻ đó.
// Cửa "Xin quẻ đầu năm" (TetQue, phương án A 09/12): quẻ của chính mình, khoá SELF_QUE, gieo một lần trên máy.
import Image from 'next/image'
import {useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode, type Ref} from 'react'
import {createPortal} from 'react-dom'
import {CHI_EN, CHOT_EN, fortuneEn, locText, tuoiMenhEn} from './en'
import {useBackClose} from '../back-close'
import {useTetLang, useTr} from './lang'
import {cleanName, NAME_MAX} from './link'
import {drawLocIndex, LOC_ICONS, LOC_TILE, locGiai, LOCS, locSource, QUE_PREFIX, rememberQue, tierLabel, type LocTier} from './loc'
import {isTopModal, MuopThay, Pixels, tetFont, tetGhostBtn, tetGoldBtn, tetPanel} from './TetFrame'
import {chotOf, type Chot} from './chot'
import {soundOff} from './sound'
import {CHI, fortuneOf, validDate, XUAT_HANH, type Fortune, type Gender, type Profile} from './tuvi'

const PROFILE_KEY = 'chill-tet-tuoi'
const queKey = (cardKey: string) => QUE_PREFIX + cardKey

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
// Chữ trên tờ quẻ (29/12): nội dung nâu đậm, nét vừa để tách khỏi nhãn đỏ; chỉ câu quẻ, câu chốt và nhãn in đậm.
// Cỡ px cố định, nhỏ nhất 12px. Hàng quẻ thu gọn trên thiệp vẫn dùng LABEL và màu của CREAM
const INK = 'text-[#3b1710]'
const SUB = 'text-[#7a4a3a]'
const PAPER_LABEL = 'text-[12px] font-bold uppercase tracking-[0.1em] text-[#b3262c]'

// Mảnh giấy quẻ. Bậc: Bình an giữ như cũ; Cát ghi thêm chữ; Đại cát giấy viền vàng + vệt sáng lướt qua.
// Câu có nguồn (18/12): nhãn ghi loại (Tục ngữ / Kiều); full (tờ giấy cuộn) hiện đủ câu, dòng nguồn và lời giải của sách
// (màn thấp ≤360px như điện thoại nhỏ xoay ngang: bỏ lời giải để nút Đóng không bị đẩy khỏi màn)
function LocSlip({i, className = '', trail, full = false}: {i: number; className?: string; trail?: ReactNode; full?: boolean}) {
  const lang = useTetLang()
  const tr = useTr()
  const loc = LOCS[i]
  const dai = loc.tier === 'dai-cat'
  const source = locSource(loc, lang)
  // Bản tiếng Anh: câu dịch nghĩa ở trên, câu gốc nguyên văn ở dưới thay cho "Sách giải"
  const goc = full && lang === 'en' && loc.src ? loc.text : null
  const giai = full && lang === 'vi' ? locGiai(loc) : null
  const kind = loc.src ? (loc.src.kind === 'kieu' ? tr('Kiều', 'Kiều') : tr('Tục ngữ', 'Proverb')) : null
  return (
    <aside
      aria-label={`${tr('Quẻ số', 'Fortune no.')} ${i + 1}, ${tierLabel(loc.tier, lang)}${source ? `, ${source}` : ''}`}
      className={`relative flex items-center gap-[3cqw] overflow-hidden px-[3.5cqw] py-[2.6cqw] ${CREAM} ${dai ? 'outline outline-[3px] -outline-offset-[3px] outline-[#e9b949]' : ''} ${className}`}
    >
      {dai && <span aria-hidden className="tet-shine pointer-events-none absolute inset-0" />}
      <span className={`shrink-0 rounded-[8px] p-[1.4cqw] ${full && loc.src ? 'self-start' : ''}`} style={{background: LOC_TILE}}>
        <Pixels rows={[...LOC_ICONS[loc.icon]]} className="block size-[max(30px,8.6cqw)]" />
      </span>
      <p className="min-w-0 flex-1">
        <span className={`${full ? `block ${PAPER_LABEL}` : LABEL} ${dai ? '!text-[#8a5200]' : ''}`}>
          {tr('Quẻ số', 'Fortune no.')} {i + 1} · {tierLabel(loc.tier, lang)}
          {kind && !full && ` · ${kind}`}
        </span>
        <span className={`${full ? `text-[17px] ${INK}` : 'line-clamp-2 text-[max(14px,4cqw)]'} block whitespace-pre-line text-pretty font-bold leading-snug`}>{locText(i, lang)}</span>
        {goc && (
          <span lang="vi" className={`mt-[0.8cqw] block whitespace-pre-line text-pretty text-[15px] font-medium italic leading-snug ${INK}`}>
            {goc}
          </span>
        )}
        {full && source && <span className={`mt-[0.8cqw] block text-[13px] font-medium ${SUB}`}>{source}</span>}
        {giai && (
          <span className={`mt-[1.2cqw] block border-t border-dashed border-[#d9a441] pt-[1.2cqw] text-pretty text-[15px] font-medium leading-[1.45] ${INK} [@media(max-height:360px)]:hidden`}>
            <span className="font-bold">Sách giải:</span> {giai}
          </span>
        )}
      </p>
      {trail}
    </aside>
  )
}

// Lá số: tuổi + mệnh, sao, tuổi với năm Mùi, mệnh với năm, màu và số hợp. bare: nằm trong tờ giấy cuộn (không nền riêng)
// Que xăm thật (10/12): thẻ tre dẹt, đầu sơn son có đai vàng, thớ tre, chuôi mòn tay; chữ mực dọc kiểu chùa
// "第二十五籤" (quẻ thứ 25). Vẽ lưới pixel 24×160 cho hợp quán, chữ Hán để mượt cho dễ đọc
const HAN_SO = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']
// 1–999. Từ 100: hàng chục luôn ghi số (一百一十), chục bằng 0 thì đệm 零 (一百零一)
function hanNum(n: number) {
  const h = Math.floor(n / 100)
  const t = Math.floor(n / 10) % 10
  const u = n % 10
  const tens = t ? `${t > 1 || h ? HAN_SO[t] : ''}十` : h && u ? '零' : ''
  return (h ? `${HAN_SO[h]}百` : '') + tens + HAN_SO[u]
}
const HAN_FONT = '"Noto Serif TC","Noto Serif CJK TC","Songti TC","STSong","PMingLiU","SimSun",serif'

function QueStick({i, className = '', style}: {i: number; className?: string; style?: CSSProperties}) {
  const chars = [...`第${hanNum(i + 1)}籤`]
  const step = 16
  const y0 = 30 + (116 - chars.length * step) / 2 + 13
  // Thớ tre: vệt dọc đứt quãng
  const grain = [
    [8, 30, 38],
    [8, 84, 30],
    [15, 36, 52],
    [12, 100, 34],
    [16, 104, 28],
    [10, 60, 18],
  ]
  return (
    <svg viewBox="0 0 24 160" aria-hidden className={className} style={style}>
      <g shapeRendering="crispEdges">
        <path fill="#4a1f08" d="M3 0h18v1h1v149h-1v4h-2v3h-3v3H8v-3H5v-3H3v-4H2V1h1z" />
        <path fill="#e0b066" d="M3 1h18v149h-1v3h-2v3h-3v2H9v-2H6v-3H4v-3H3z" />
        <rect x="4" y="2" width="2" height="146" fill="#f4d796" />
        <rect x="18" y="2" width="3" height="147" fill="#c08a42" />
        {grain.map(([x, y, h]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height={h} fill="#c99448" opacity="0.7" />
        ))}
        {/* Chuôi mòn tay */}
        <path fill="#a8733a" opacity="0.55" d="M3 138h18v12h-1v3h-2v3h-3v2H9v-2H6v-3H4v-3H3z" />
        {/* Đầu sơn son + đai vàng */}
        <rect x="3" y="1" width="18" height="23" fill="#c4232b" />
        <rect x="4" y="2" width="2" height="21" fill="#e85a5a" />
        <rect x="18" y="2" width="3" height="22" fill="#8c1218" />
        <rect x="3" y="24" width="18" height="2" fill="#e9b949" />
        <rect x="3" y="26" width="18" height="1" fill="#9c6a1e" />
      </g>
      {chars.map((c, k) => (
        <text key={k} x="12" y={y0 + k * step} textAnchor="middle" fontSize="13" fontWeight="700" fill="#2a1208" fontFamily={HAN_FONT}>
          {c}
        </text>
      ))}
    </svg>
  )
}

// Dấu son đóng lên que: 平安 Bình an · 吉 Cát · 大吉 Đại cát. Mép răng cưa + loang màu như mực son thật
const SEAL: Record<LocTier, string[]> = {'binh-an': ['平', '安'], cat: ['吉'], 'dai-cat': ['大', '吉']}
function QueSeal({tier, className = ''}: {tier: LocTier; className?: string}) {
  const t = SEAL[tier]
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={className}>
      <g shapeRendering="crispEdges">
        <path fill="#c4232b" d="M2 1h7v1h9V1h12v1h8v7h1v12h-1v8h1v9h-8v1H20v-1H9v1H2v-8H1V18h1V9H1V2h1z" />
        {[
          [6, 5, 3],
          [27, 8, 2],
          [31, 26, 3],
          [8, 30, 2],
          [18, 34, 3],
          [33, 14, 2],
        ].map(([x, y, w]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height="1" fill="#e2585c" opacity="0.8" />
        ))}
        <rect x="4" y="4" width="32" height="32" fill="none" stroke="#fde7d4" strokeWidth="1.4" />
      </g>
      {t.length === 1 ? (
        <text x="20" y="29" textAnchor="middle" fontSize="24" fontWeight="700" fill="#fde7d4" fontFamily={HAN_FONT}>
          {t[0]}
        </text>
      ) : (
        t.map((c, k) => (
          <text key={c} x="20" y={19 + k * 13} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fde7d4" fontFamily={HAN_FONT}>
            {c}
          </text>
        ))
      )}
    </svg>
  )
}

// Thầy nói khi lật que: Bình an (65% lượt) phải nghe như quẻ quý, không như rút trượt
const REVEAL_LINE: Record<LocTier, [vi: string, en: string]> = {
  'binh-an': ['An lành cả năm mới là lộc lớn nhất đó!', 'A peaceful year is the biggest luck of all!'],
  cat: ['Quẻ tốt! Năm nay thuận buồm xuôi gió nha.', 'A good one! Fair winds all year.'],
  'dai-cat': ['Trời ơi, Đại cát! Cả năm thầy mới thấy một quẻ cỡ này.', 'Oh my, Super lucky! I see one like this maybe once a year.'],
}

function ChotCard({chot, tier, className = ''}: {chot: Chot; tier: LocTier; className?: string}) {
  const lang = useTetLang()
  const tr = useTr()
  return (
    <section aria-label={tr('Thầy chốt', 'In short')} className={`rounded-xl border border-[#d9a441] bg-[#fbe6bd] px-[3.2cqw] py-[2.4cqw] ${className}`}>
      <p className="flex items-center justify-between gap-2">
        <span className={PAPER_LABEL}>{tr('Thầy chốt', 'In short')}</span>
        <span className="rounded-full bg-[#b3262c] px-2 py-px text-[12px] font-bold text-[#fff4dc]">{lang === 'en' ? tierLabel(tier, lang) : `Quẻ ${tierLabel(tier, lang)}`}</span>
      </p>
      <p className={`mt-0.5 text-pretty text-[16px] font-bold leading-snug ${INK}`}>{chot.head}</p>
      <ul className={`mt-[1.4cqw] flex flex-col gap-[0.8cqw] text-[15px] font-medium leading-[1.45] ${INK}`}>
        <li>
          <b className="font-bold text-[#2f6b3a]">{tr('Được', 'Good')}: </b>
          {chot.duoc}
        </li>
        <li>
          <b className="font-bold text-[#b3262c]">{tr('Tránh', 'Avoid')}: </b>
          {chot.tranh}
        </li>
        {chot.mung1 && (
          <li>
            <b className="font-bold text-[#8a5200]">Mùng 1: </b>
            {chot.mung1}
          </li>
        )}
      </ul>
    </section>
  )
}

// Lá số 3 tab (duyệt 09/12): Tổng quan · Bốn mặt · Bí kíp. Nằm dưới thẻ quẻ, cuộn chung với cả tờ giấy
// (29/12; trước đó tab cuộn riêng bên trong, quẻ bị chìm ở cuối). Tab theo mẫu WAI-ARIA: mũi tên trái/phải đổi tab.
const LASO_TABS: [vi: string, en: string][] = [
  ['Tổng quan', 'Overview'],
  ['Bốn mặt', 'Four sides'],
  ['Bí kíp', 'Tips'],
]

function Row({k, children}: {k: ReactNode; children: ReactNode}) {
  return (
    <div className="border-t border-[#e8c99a] pt-[1.6cqw] first:border-t-0 first:pt-0">
      <dt className={PAPER_LABEL}>{k}</dt>
      <dd className={`font-medium ${INK}`}>{children}</dd>
    </div>
  )
}

function Stars({n}: {n: number}) {
  const tr = useTr()
  return (
    <span role="img" aria-label={tr(`${n} trên 5 sao`, `${n} out of 5 stars`)} className="ml-2 whitespace-nowrap text-[14px] tracking-[0.08em]">
      <span className="text-[#b87400]">{'★'.repeat(n)}</span>
      <span className="text-[#d8bd8f]">{'★'.repeat(5 - n)}</span>
    </span>
  )
}

function Verdict({ok}: {ok: boolean}) {
  return (
    <span className={`ml-2 rounded-full px-2 py-px align-[1px] text-[12px] font-bold normal-case tracking-normal ${ok ? 'bg-[#2f7d4a]/15 text-[#2f6b3a]' : 'bg-[#b3262c]/12 text-[#b3262c]'}`}>
      {ok ? 'Hợp' : 'Xem kỹ'}
    </span>
  )
}

function LaSoTabs({i, fortune, name, onForget, className = '', style}: {i: number; fortune: Fortune; name: string; onForget: () => void; className?: string; style?: CSSProperties}) {
  const lang = useTetLang()
  const tr = useTr()
  const [tab, setTab] = useState(0)
  const uid = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const pick = (n: number, focus = false) => {
    setTab(n)
    if (focus) tabRefs.current[n]?.focus()
  }
  const f = lang === 'en' ? fortuneEn(fortune) : fortune
  return (
    <div className={`flex flex-col ${className}`} style={style}>
      <p className={`mt-0.5 text-center text-[18px] font-extrabold leading-tight ${INK}`}>{name ? `${tr('Cho', 'For')} ${name}` : tr('Lá số đầu năm của bạn', 'Your New Year reading')}</p>
      <p className={`text-center text-[14px] font-medium ${SUB}`}>
        {lang === 'en' ? tuoiMenhEn(f) : `Tuổi ${f.canChi} · mệnh ${f.napAm}`}
      </p>
      <div
        role="tablist"
        aria-label={tr('Lá số đầu năm', 'New Year reading')}
        className="mt-[2.4cqw] grid shrink-0 grid-cols-3 gap-1 rounded-xl bg-[#f1d9ad] p-1"
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
          e.preventDefault()
          pick((tab + (e.key === 'ArrowRight' ? 1 : LASO_TABS.length - 1)) % LASO_TABS.length, true)
        }}
      >
        {LASO_TABS.map(([vi, en], n) => (
          <button
            key={vi}
            ref={(el) => {
              tabRefs.current[n] = el
            }}
            type="button"
            role="tab"
            id={`${uid}-t${n}`}
            aria-selected={tab === n}
            aria-controls={`${uid}-p`}
            tabIndex={tab === n ? 0 : -1}
            onClick={() => pick(n)}
            className={`min-h-9 rounded-lg px-1 text-[14px] font-bold transition ${tab === n ? 'bg-[#b3262c] text-[#fff4dc] shadow-[0_2px_0_#7a1218]' : 'text-[#7a3b2e] hover:bg-[#fff3da]/60'}`}
          >
            {tr(vi, en)}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${uid}-p`}
        aria-labelledby={`${uid}-t${tab}`}
        tabIndex={0}
        className="tet-laso-panel mt-[2.4cqw] text-[15px] leading-[1.45] outline-none"
      >
        {tab === 0 && <ChotCard chot={chotOf(f, LOCS[i], i, lang === 'en' ? CHOT_EN : undefined)} tier={LOCS[i].tier} className="mb-[2.4cqw]" />}
        <dl className="flex flex-col gap-[1.8cqw]">
          {tab === 0 && (
            <>
                <Row k={tr('Sao chiếu mệnh', 'Guiding star')}>
                  {f.saoText ??
                    tr(
                      'Chọn Nam hoặc Nữ ở ô nhập tuổi để thầy xem sao và hạn (sao tính riêng nam, nữ).',
                      'Pick Male or Female in the birthday form to see your star. By tradition it differs for men and women.',
                    )}
                </Row>
                {f.han && <Row k={tr('Hạn năm', 'Watch out for')}>{f.han}</Row>}
                <Row k={tr(`Tuổi ${CHI[f.chi]}`, `Year of the ${CHI_EN[f.chi]}`)}>{f.tuoi}</Row>
                <Row k={tr('Mệnh với năm', 'Your element this year')}>{f.menh}</Row>
              </>
            )}
            {tab === 1 &&
              f.aspects.map((a) => (
                <Row
                  key={a.label}
                  k={
                    <>
                      {a.label}
                      <Stars n={a.stars} />
                    </>
                  }
                >
                  {a.text}
                </Row>
              ))}
            {tab === 2 && (
              <>
                {f.cuoi && (
                  <Row
                    k={
                      <>
                        Cưới hỏi
                        <Verdict ok={f.cuoi.ok} />
                      </>
                    }
                  >
                    {f.cuoi.text}
                  </Row>
                )}
                {f.nha && (
                  <Row
                    k={
                      <>
                        Làm nhà
                        <Verdict ok={f.nha.ok} />
                      </>
                    }
                  >
                    {f.nha.text}
                  </Row>
                )}
                {lang === 'vi' && (
                  <Row k="Xuất hành mùng 1">
                    {XUAT_HANH.ngay} {XUAT_HANH.huong} {XUAT_HANH.gio}
                  </Row>
                )}
                <Row k={tr('Màu và số hợp', 'Lucky colors and numbers')}>
                  {f.colors} · {tr('số ', '')}
                  {f.numbers}
                </Row>
                <Row k={tr('Nên làm', 'Do')}>{f.nenLam}</Row>
                <Row k={tr('Nên tránh', 'Avoid')}>{f.nenTranh}</Row>
              </>
            )}
          </dl>
          <p className={`mt-[2.4cqw] text-[13px] font-medium leading-snug ${SUB}`}>
            {tr('Mướp phán cho vui. Tuổi bạn nhập chỉ nằm trên máy này.', 'All in good fun. Your birthday stays on this device.')}{' '}
            <button type="button" onClick={onForget} className="font-bold underline underline-offset-2">
              {tr('Xoá thông tin của tôi', 'Delete my info')}
            </button>
          </p>
        </div>
      </div>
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

  // Ba dáng thầy Mướp lúc gieo (vẽ bằng Nano Banana 2.1 trên Weave từ muop.png, thu về lưới pixel và bảng màu
  // của sprite gốc): 1 giơ que lấy đà, 2 vung tay ném, 3 cười đắc ý. Kích thước tính theo cùng cỡ pixel với muop.png
  const POSES = [
    {src: '/chill/tet/muop-thay-1.png', w: 61, h: 103},
    {src: '/chill/tet/muop-thay-2.png', w: 63, h: 96},
    {src: '/chill/tet/muop-thay-3.png', w: 61, h: 96},
  ]

  function PoseImg({n, className = '', imgRef}: {n: 1 | 2 | 3; className?: string; imgRef?: Ref<HTMLImageElement>}) {
    const p = POSES[n - 1]
    return (
      <Image
        ref={imgRef}
        src={p.src}
        alt=""
        width={p.w}
        height={p.h}
        unoptimized
        className={`pointer-events-none absolute bottom-0 left-1/2 h-auto max-w-none -translate-x-1/2 [image-rendering:pixelated] ${className}`}
        style={{width: `${(p.w / 57) * 100}%`}}
      />
    )
  }

  // Âm thanh tạo bằng code (không cần file, không nhạc cụ): que tre lách cách, "cạch" khi rớt,
  // "vút" khi ném, "bộp" khi trúng. Đi qua một nút âm lượng chung để bỏ qua là tắt được ngay
  function noiseBuf(ctx: AudioContext, sec: number, decay: number) {
    const len = Math.floor(ctx.sampleRate * sec)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let k = 0; k < len; k++) data[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, decay)
    return buf
  }

  function playRitualSfx(ctx: AudioContext): GainNode {
    const out = ctx.createGain()
    out.connect(ctx.destination)
    const t0 = ctx.currentTime + 0.05
    const click = noiseBuf(ctx, 0.05, 6)
    const hit = (t: number, freq: number, vol: number) => {
      const src = ctx.createBufferSource()
      src.buffer = click
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = freq
      bp.Q.value = 4
      const g = ctx.createGain()
      g.gain.value = vol
      src.connect(bp).connect(g).connect(out)
      src.start(t)
    }
    // Lắc: nhặt dần như lắc mạnh dần
    for (let k = 0; k < 8; k++) hit(t0 + k * 0.095 + Math.random() * 0.02, 1700 + Math.random() * 900, 0.4 + k * 0.06)
    // Ném: "vút"
    const swoosh = ctx.createBufferSource()
    swoosh.buffer = noiseBuf(ctx, 0.4, 1.5)
    const lp = ctx.createBiquadFilter()
    lp.type = 'bandpass'
    lp.Q.value = 1.2
    const tw = t0 + RITUAL.throw / 1000 + 0.15
    lp.frequency.setValueAtTime(500, tw)
    lp.frequency.exponentialRampToValueAtTime(3500, tw + 0.34)
    const sg = ctx.createGain()
    sg.gain.value = 0.7
    swoosh.connect(lp).connect(sg).connect(out)
    swoosh.start(tw)
    // Trúng: "bộp" trầm
    const tb = t0 + RITUAL.bop / 1000
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(150, tb)
    osc.frequency.exponentialRampToValueAtTime(55, tb + 0.2)
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.9, tb)
    og.gain.exponentialRampToValueAtTime(0.001, tb + 0.25)
    osc.connect(og).connect(out)
    osc.start(tb)
    osc.stop(tb + 0.3)
    hit(tb, 420, 1)
    // Que tuột khỏi kính rơi "cạch"
    hit(t0 + RITUAL.laugh / 1000 + 0.45, 850, 0.8)
    return out
  }

  // Dấu son đóng "cộp" (gỗ trầm). Đại cát thêm ba tiếng ngân sáng (sóng sin, không phải nhạc cụ dân tộc)
  function playStamp(ctx: AudioContext, dai: boolean) {
    const t = ctx.currentTime + 0.02
    const out = ctx.createGain()
    out.connect(ctx.destination)
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf(ctx, 0.08, 4)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 320
    bp.Q.value = 3
    src.connect(bp).connect(out)
    src.start(t)
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(110, t)
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.12)
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.7, t)
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
    osc.connect(og).connect(out)
    osc.start(t)
    osc.stop(t + 0.2)
    if (!dai) return
    ;[1318.5, 1568, 2093].forEach((f, k) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      const g = ctx.createGain()
      const s0 = t + 0.18 + k * 0.11
      g.gain.setValueAtTime(0, s0)
      g.gain.linearRampToValueAtTime(0.16, s0 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.001, s0 + 0.9)
      o.connect(g).connect(out)
      o.start(s0)
      o.stop(s0 + 1)
    })
  }

  // Kịch bản (ms): lắc → thầy vứt quẻ vào mặt → BỘP → que tuột khỏi kính, thầy cười đắc ý → lật que (số + dấu son
  // theo bậc, chờ bấm "Mở lời phán", duyệt 1A 10/12) → tờ giấy cuộn
  const RITUAL = {throw: 800, bop: 1300, laugh: 1800, reveal: 2600}
  const STAMP_AT = 600
  type Beat = 'shake' | 'throw' | 'bop' | 'laugh' | 'reveal' | 'scroll'

  // Vết nứt màn hình quanh chỗ trúng (còn lại mờ mờ sau khi que tuột xuống)
  function CrackPaths() {
    return (
      <>
        <path d="M6 -8 L22 -30 L18 -46 L34 -70 M22 -30 L44 -36" />
        <path d="M10 6 L38 14 L52 36 L80 44 M38 14 L60 6" />
        <path d="M-6 8 L-18 34 L-12 52 L-30 84" />
        <path d="M-8 -4 L-36 -10 L-50 -34 L-78 -40 M-36 -10 L-60 4" />
      </>
    )
  }

  // Sao choáng quanh chỗ trúng
  const STAR = ['..y..', '.yyy.', 'yyYyy', '.yyy.', '..y..']

  function Ritual({
    i,
    fortune,
    name,
    audio,
    onReveal,
    onCancel,
    onDone,
    onForget,
    instant = false,
    khoe,
    onAskTuvi,
    doneLabel,
    note,
  }: {
    i: number
    fortune: Fortune | null
    name: string
    audio: AudioContext | null
    // Que vừa lật ra số: cất quẻ
    onReveal: () => void
    // Bấm Back lúc thầy còn đang lắc: coi như chưa gieo
    onCancel: () => void
    onDone: () => void
    onForget: () => void
    // Xem lại lá số từ thiệp: mở thẳng tờ giấy, không ném, không tiếng
    instant?: boolean
    khoe?: ReactNode
    onAskTuvi?: () => void
    doneLabel?: string
    // Dòng nhỏ dưới thẻ quẻ (gieo cho người khác: quẻ không lưu)
    note?: string
  }) {
    const lang = useTetLang()
    const tr = useTr()
    const [beat, setBeat] = useState<Beat>(instant ? 'scroll' : 'shake')
    const [from, setFrom] = useState({x: 0, y: 0})
    const stage = useRef<HTMLDivElement>(null)
    const paw = useRef<HTMLImageElement>(null)
    const timers = useRef<number[]>([])
    const sfx = useRef<GainNode | null>(null)
    const head = useRef<HTMLHeadingElement>(null)

    const stop = () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      timers.current = []
    }
    // Chạm để bỏ qua: nhảy tới lúc lật que (không bỏ qua phần xem số quẻ)
    const toReveal = () => {
      stop()
      if (sfx.current && audio) sfx.current.gain.setTargetAtTime(0, audio.currentTime, 0.02)
      setBeat('reveal')
    }

    useEffect(() => {
      if (instant) return
      const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (fast) {
        timers.current = [window.setTimeout(() => setBeat('reveal'), 200)]
        return stop
      }
      if (audio) sfx.current = playRitualSfx(audio)
      const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
      at(RITUAL.throw, () => {
        // Que bay ra từ tay thầy đang giơ cao (dáng 1), về giữa màn hình
        const g = paw.current?.getBoundingClientRect()
        const st = stage.current?.getBoundingClientRect()
        if (g && st) setFrom({x: g.left + g.width * 0.29 - (st.left + st.width / 2), y: g.top + g.height * 0.18 - (st.top + st.height / 2)})
        setBeat('throw')
      })
      at(RITUAL.bop, () => {
        setBeat('bop')
        navigator.vibrate?.(70)
      })
      at(RITUAL.laugh, () => setBeat('laugh'))
      at(RITUAL.reveal, () => setBeat('reveal'))
      return stop
      // Chạy một lần khi mở màn gieo
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Tờ giấy đã mở: đưa tiêu điểm vào, Esc để đóng
    const done = useRef(onDone)
    useEffect(() => {
      done.current = onDone
    })
    useEffect(() => {
      if (beat !== 'scroll') return
      head.current?.focus({preventScroll: true})
      const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopModal(stage.current) && done.current()
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }, [beat])

    const tier = LOCS[i].tier
    // Lật que: dấu son đóng xuống kèm tiếng "cộp" và rung; tiêu điểm vào nút mở
    const openBtn = useRef<HTMLButtonElement>(null)
    useEffect(() => {
      if (beat !== 'reveal') return
      onReveal()
      openBtn.current?.focus({preventScroll: true})
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const t = window.setTimeout(() => {
        if (audio) playStamp(audio, tier === 'dai-cat')
        navigator.vibrate?.(tier === 'dai-cat' ? [50, 60, 140] : 40)
      }, STAMP_AT)
      return () => window.clearTimeout(t)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [beat])

    const caption = {shake: tr('Thầy đang lắc quẻ…', 'Shaking the sticks…'), throw: tr('Cầm lấy nè!', 'Here, catch!'), bop: '', laugh: '', reveal: '', scroll: ''}[beat]
    const preScroll = beat === 'shake' || beat === 'throw' || beat === 'bop' || beat === 'laugh'
    useBackClose(true, preScroll ? onCancel : onDone)

    return (
      <div
        ref={stage}
        role="dialog"
        aria-modal="true"
        aria-label={tr('Thầy Mướp gieo quẻ', 'Master Mướp draws a fortune')}
        lang={lang}
        onClick={preScroll ? toReveal : undefined}
        className={`${tetFont.className} fixed inset-0 z-50 overflow-hidden bg-[#3d070a] bg-[radial-gradient(60%_45%_at_50%_40%,rgba(255,200,90,0.22),transparent_70%),radial-gradient(130%_80%_at_50%_0%,#8a1419,#3d070a_72%)] text-[#fff4dc] ${
          beat === 'bop' ? 'tet-quake' : ''
        }`}
      >
        {preScroll && (
          <>
            <div className={`absolute inset-x-0 top-[16%] flex flex-col items-center transition-[filter,opacity,transform] duration-200 ${beat === 'bop' ? 'scale-95 opacity-45 blur-[3px]' : ''}`}>
              <div className="relative flex items-end gap-4">
                {beat === 'laugh' && (
                  <span className="tet-pop-in absolute -right-3 -top-[78px] z-10 whitespace-nowrap rounded-xl rounded-bl-none bg-[#fff4dc] px-3 py-1.5 text-[17px] font-black text-[#7a1218] shadow-[0_3px_0_#d9a441]">
                    {tr('Hé hé, trúng chưa?', 'Hehe, got you!')}
                  </span>
                )}
                <div className={`relative w-[150px] origin-bottom ${beat === 'shake' ? 'tet-jiggle' : ''} ${beat === 'laugh' ? 'tet-laugh' : ''}`}>
                  <MuopThay className={`w-full ${beat === 'shake' ? '' : 'invisible'}`} />
                  {beat === 'shake' && <span aria-hidden className="tet-glint absolute left-[30%] top-[23%] h-[7%] w-[44%]" />}
                  {/* Giơ que rồi vung tay: đổi dáng giữa chừng bằng CSS, ảnh đã tải sẵn từ đầu */}
                  <PoseImg n={1} imgRef={paw} className={beat === 'throw' ? 'tet-swap-out' : 'invisible'} />
                  <PoseImg n={2} className={beat === 'throw' ? 'tet-swap-in' : beat === 'bop' ? '' : 'invisible'} />
                  <PoseImg n={3} className={beat === 'laugh' ? '' : 'invisible'} />
                </div>
                <div className="relative mb-3">
                  <span className={`block origin-bottom ${beat === 'shake' ? 'tet-shake-hard' : ''}`}>
                    <Pixels rows={ONG_QUE} className="block h-[96px] w-auto" />
                  </span>
                </div>
              </div>
              <p aria-live="polite" className="mt-6 min-h-8 text-[24px] font-black text-[#ffd24d] [text-shadow:0_3px_0_#5a0c10]">
                {caption}
              </p>
            </div>
            {(beat === 'throw' || beat === 'bop' || beat === 'laugh') && (
              <span
                aria-hidden
                className={`absolute left-1/2 top-1/2 flex h-14 w-3 flex-col items-center bg-[#e9a93a] pt-[9px] shadow-[inset_0_8px_0_#d22b32,inset_-2px_0_0_#b9761f] outline outline-1 outline-[#5a0c10] ${beat === 'laugh' ? 'tet-slide' : 'tet-fly'}`}
                style={{'--sx': `${from.x}px`, '--sy': `${from.y}px`} as CSSProperties}
              >
                <span className="text-[6px] font-black leading-none text-[#7a1218] [writing-mode:vertical-rl]">{i + 1}</span>
              </span>
            )}
            {beat === 'laugh' && (
              <svg aria-hidden viewBox="-100 -100 200 200" className="pointer-events-none absolute left-1/2 top-1/2 size-[300px] -translate-x-1/2 -translate-y-1/2" fill="none" stroke="#fff4dc" strokeOpacity=".5" strokeWidth="2" strokeLinejoin="bevel">
                <CrackPaths />
              </svg>
            )}
            {beat === 'bop' && (
              <>
                <span aria-hidden className="tet-flash pointer-events-none absolute inset-0 bg-[#fff4dc]" />
                {/* Vết nứt màn hình quanh chỗ trúng */}
                <svg aria-hidden viewBox="-100 -100 200 200" className="tet-pop-in pointer-events-none absolute left-1/2 top-1/2 size-[300px] -translate-x-1/2 -translate-y-1/2" fill="none" stroke="#fff4dc" strokeOpacity=".75" strokeWidth="2" strokeLinejoin="bevel">
                  <CrackPaths />
                </svg>
                <div aria-hidden className="tet-spin pointer-events-none absolute left-1/2 top-1/2 size-0">
                  {[0, 120, 240].map((deg) => (
                    <span key={deg} className="absolute" style={{transform: `rotate(${deg}deg) translate(150px) rotate(-${deg}deg) translate(-50%,-50%)`}}>
                      <Pixels rows={STAR} className="block size-7" />
                    </span>
                  ))}
                </div>
                <p aria-live="polite" className="tet-bop pointer-events-none absolute inset-x-0 top-[68%] text-center text-[72px] font-black tracking-tight text-[#ffd24d] [text-shadow:0_6px_0_#5a0c10,0_0_30px_rgba(0,0,0,0.5)]">
                  {tr('BỘP!', 'BONK!')}
                </p>
              </>
            )}
            <p className="absolute inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] text-center text-[12px] font-semibold text-[#f6c9c0]/80">{tr('Chạm để bỏ qua', 'Tap to skip')}</p>
        </>
      )}

      {beat === 'reveal' && (
        <div className="tet-reveal absolute inset-0 flex flex-col items-center justify-center gap-[3dvh] px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
          {tier === 'dai-cat' && <span aria-hidden className="tet-rays pointer-events-none absolute left-1/2 top-[38%] size-[min(140vw,760px)]" />}
          <div className="tet-r-fig relative">
            <QueStick i={i} className="tet-stick-in block h-[min(46dvh,340px)] w-auto [filter:drop-shadow(0_14px_18px_rgba(0,0,0,0.55))]" />
            <QueSeal tier={tier} className="tet-stamp absolute bottom-[6%] left-[78%] w-[min(14dvh,104px)] [filter:drop-shadow(0_4px_6px_rgba(0,0,0,0.4))]" />
            {tier === 'dai-cat' && (
              <div aria-hidden className="tet-spin pointer-events-none absolute left-1/2 top-1/2 size-0">
                {[0, 120, 240].map((deg) => (
                  <span key={deg} className="absolute" style={{transform: `rotate(${deg}deg) translate(min(24dvh,170px)) rotate(-${deg}deg) translate(-50%,-50%)`}}>
                    <Pixels rows={STAR} className="block size-6" />
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="tet-r-side flex w-full max-w-[340px] flex-col items-center gap-[2dvh] text-center">
            <div className="tet-line" style={{animationDelay: '0.8s'}} aria-live="polite">
              <p className="text-[13px] font-extrabold uppercase tracking-[0.3em] text-[#f6c9c0]">{tr('Quẻ số', 'Fortune no.')} {i + 1}</p>
              <p className={`text-[34px] font-black leading-tight [text-shadow:0_3px_0_#5a0c10] ${tier === 'dai-cat' ? 'text-[#ffe08a]' : 'text-[#ffd24d]'}`}>{tierLabel(tier, lang)}</p>
              <p className="mt-1 text-[15px] font-bold text-[#fff4dc]">
                <span className="text-[#f6c9c0]">{tr('Thầy Mướp', 'Master Mướp')}: </span>“{tr(...REVEAL_LINE[tier])}”
              </p>
            </div>
            <button
              ref={openBtn}
              type="button"
              onClick={() => setBeat('scroll')}
              className={`tet-line h-14 w-full rounded-2xl text-[17px] [@media(max-height:620px)]:h-12 ${tetGoldBtn}`}
              style={{animationDelay: '1s'}}
            >
              {tr('Mở lời phán', 'Open the reading')}
            </button>
          </div>
        </div>
      )}

      {beat === 'scroll' && (
        // Cả tờ giấy cuộn chung một mạch, hai nút luôn nằm ở đáy màn
        <div className="flex h-full flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,black_calc(100%-18px),transparent)]">
            <div className="flex min-h-full flex-col items-center justify-center px-4 pb-5 pt-[max(72px,env(safe-area-inset-top))] [@media(max-height:620px)]:pt-3">
              {/* Tờ giấy cuộn: thanh gỗ trên, giấy kem viền đỏ mở dần xuống, thanh gỗ dưới đi theo mép giấy */}
              <div className="tet-scroll-wrap relative w-full max-w-[400px] [container-type:inline-size]">
                {/* Mướp ngồi vắt vẻo trên thanh gỗ khoe công (không che nút ở dưới) */}
                <div aria-hidden className="tet-peek pointer-events-none absolute -top-[60px] right-[6%] z-20 flex items-end gap-1 [@media(max-height:620px)]:hidden">
                  <span className="mb-8 rounded-xl rounded-br-none bg-[#fff4dc] px-2.5 py-1.5 text-[12px] font-extrabold text-[#7a1218] shadow-[0_3px_0_#d9a441]">{tr('Thầy phán rồi đó!', 'The master has spoken!')}</span>
                  <div className="relative w-[40px]" style={{aspectRatio: '57 / 96'}}>
                    <PoseImg n={3} />
                  </div>
                </div>
                <div aria-hidden className="tet-rod relative z-10 shrink-0 mx-auto h-4 w-[104%] -translate-x-[2%] rounded-full bg-[#8a4b1c] shadow-[inset_0_3px_0_#b06a2c,0_4px_8px_rgba(0,0,0,0.5)] before:absolute before:-left-1 before:top-[-3px] before:size-[22px] before:rounded-full before:bg-[#e9a93a] after:absolute after:-right-1 after:top-[-3px] after:size-[22px] after:rounded-full after:bg-[#e9a93a]" />
                <div className="tet-unroll overflow-hidden">
                  <div className="tet-paper border-x-4 border-[#b3262c] bg-[#fff3da] px-[5cqw] pb-[5cqw] pt-[4cqw] text-[#7a1218]">
                    <h2 ref={head} tabIndex={-1} className="tet-line text-center text-[max(11px,3cqw)] font-extrabold uppercase tracking-[0.3em] text-[#b3262c] outline-none" style={{animationDelay: '0.35s'}}>
                      {tr('Thầy Mướp phán', 'Master Mướp says')}
                    </h2>
                    {/* Thẻ quẻ đứng đầu: thứ khách tới để xin. Lá số nằm dưới */}
                    <div className="tet-line tet-p-slip mt-[2.4cqw]" style={{animationDelay: '0.5s'}}>
                      <LocSlip i={i} full />
                    </div>
                    {note && (
                      <p className={`tet-line tet-p-note mt-[3cqw] text-center text-[13px] font-medium ${SUB}`} style={{animationDelay: '0.6s'}}>
                        {note}
                      </p>
                    )}
                    {fortune ? (
                      <LaSoTabs i={i} fortune={fortune} name={name} onForget={onForget} className="tet-line tet-p-laso mt-[4cqw]" style={{animationDelay: '0.75s'}} />
                    ) : (
                      <div className="tet-line tet-p-laso mt-[4cqw]" style={{animationDelay: '0.75s'}}>
                        <ChotCard chot={chotOf(null, LOCS[i], i, lang === 'en' ? CHOT_EN : undefined)} tier={LOCS[i].tier} />
                      </div>
                    )}
                    {!fortune && onAskTuvi && (
                      <button type="button" onClick={onAskTuvi} className="tet-line tet-p-ask mt-[2cqw] block min-h-11 w-full text-center text-[14px] font-bold text-[#7a3b2e] underline underline-offset-4" style={{animationDelay: '0.85s'}}>
                        {tr('Nhờ thầy Mướp xem tuổi', 'Ask Master Mướp about my year')}
                      </button>
                    )}
                  </div>
                </div>
                <div aria-hidden className="tet-rod relative z-10 shrink-0 mx-auto h-4 w-[104%] -translate-x-[2%] rounded-full bg-[#8a4b1c] shadow-[inset_0_3px_0_#b06a2c,0_4px_8px_rgba(0,0,0,0.5)] before:absolute before:-left-1 before:top-[-3px] before:size-[22px] before:rounded-full before:bg-[#e9a93a] after:absolute after:-right-1 after:top-[-3px] after:size-[22px] after:rounded-full after:bg-[#e9a93a]" />
              </div>
            </div>
          </div>
          <div className="shrink-0 px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 [@media(max-height:620px)]:pb-[max(10px,env(safe-area-inset-bottom))]">
            <div className="tet-line mx-auto flex w-full max-w-[400px] items-center gap-3 [container-type:inline-size]" style={{animationDelay: '1s'}}>
              {khoe}
              <button type="button" onClick={onDone} className={`h-14 flex-1 rounded-2xl text-[17px] [@media(max-height:620px)]:h-12 ${tetGoldBtn}`}>
                {instant ? tr('Đóng', 'Close') : (doneLabel ?? tr('Cất vào thiệp', 'Keep it in the card'))}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Chữ đang gõ dở trong ô khai tuổi: lỡ đóng rồi mở lại thì vẫn còn. Chỉ nằm trong bộ nhớ của trang này, gieo xong là xoá.
// Tách phần của mình và của người gieo ké
type FormDraft = {name: string; d: string; m: string; y: string; g: Gender | null}
const formDrafts = new Map<'me' | 'guest', FormDraft>()

function FortuneForm({who, initial, onSubmit, onSkip}: {who: 'me' | 'guest'; initial: Profile | null; onSubmit: (p: Profile) => void; onSkip: () => void}) {
  const tr = useTr()
  const [{name, d, m, y, g}, setForm] = useState<FormDraft>(
    () => formDrafts.get(who) ?? (initial ? {name: initial.name, d: String(initial.d), m: String(initial.m), y: String(initial.y), g: initial.g} : {name: '', d: '', m: '', y: '', g: null}),
  )
  const [error, setError] = useState('')
  const set = (p: Partial<FormDraft>) => {
    const next = {name, d, m, y, g, ...p}
    formDrafts.set(who, next)
    setForm(next)
    setError('')
  }
  const dayRef = useRef<HTMLInputElement>(null)
  const monthRef = useRef<HTMLInputElement>(null)
  const yearRef = useRef<HTMLInputElement>(null)
  // Máy có chuột thì đặt sẵn con trỏ vào ô ngày. Điện thoại thì không: bàn phím bật lên che nửa form và lối "Chỉ gieo quẻ"
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) dayRef.current?.focus()
  }, [])
  const errId = useId()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const [dd, mm, yy] = [d, m, y].map((v) => Number(v.trim()))
    if (!validDate(dd, mm, yy)) return setError(tr('Ngày sinh chưa đúng, ví dụ 15 / 1 / 1990.', 'That date does not look right. Try 15 / 1 / 1990 (day first).'))
    // Giới tính không bắt buộc: bỏ trống thì lá số không có phần sao
    onSubmit({name: cleanName(name), d: dd, m: mm, y: yy, g: g ?? 'khac'})
  }
  const field =
    'h-12 w-full rounded-xl border border-[#f2c14e]/50 bg-black/20 px-3 text-[16px] font-bold text-[#fff4dc] placeholder:text-[#f6c9c0]/70 outline-none focus:border-[#ffd877] focus:bg-black/30'
  const num = (v: string) => v.replace(/\D/g, '')
  // Gõ đủ ngày thì nhảy sang tháng, đủ tháng thì sang năm (ngày 4–9, tháng 2–9 một chữ số là đủ). Chỉ khi đang gõ thêm, không phải lúc xoá
  const typeDay = (v: string) => {
    set({d: v})
    if (v.length > d.length && (v.length === 2 || Number(v) > 3)) monthRef.current?.focus()
  }
  const typeMonth = (v: string) => {
    set({m: v})
    if (v.length > m.length && (v.length === 2 || Number(v) > 1)) yearRef.current?.focus()
  }
  const GENDERS: [Gender, string][] = [
    ['nam', tr('Nam', 'Male')],
    ['nu', tr('Nữ', 'Female')],
    ['khac', tr('Không muốn nói', 'Rather not say')],
  ]

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 lowland:grid lowland:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lowland:gap-2.5 lowland:[&>*]:col-span-2 lowland:[&>*:nth-child(-n+2)]:col-span-1">
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#f6c9c0]">
        {tr('Tên gọi (không bắt buộc)', 'Your name (optional)')}
        <input value={name} onChange={(e) => set({name: e.target.value})} maxLength={NAME_MAX} autoComplete={who === 'me' ? 'nickname' : 'off'} placeholder="Lan" className={field} />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[13px] font-semibold text-[#f6c9c0]">{tr('Ngày sinh (dương lịch)', 'Date of birth')}</legend>
        {/* Backspace ở ô trống thì lùi về ô trước */}
        <div className="grid grid-cols-[1fr_1fr_1.5fr] gap-2 max-[359px]:[&>input]:px-2 lowland:gap-1.5 lowland:[&>input]:px-1.5 lowland:[&>input]:text-center">
          <input aria-label={tr('Ngày', 'Day')} inputMode="numeric" maxLength={2} placeholder={tr('Ngày', 'Day')} value={d} ref={dayRef} onChange={(e) => typeDay(num(e.target.value))} aria-describedby={error ? errId : undefined} className={field} />
          <input aria-label={tr('Tháng', 'Month')} inputMode="numeric" maxLength={2} placeholder={tr('Tháng', 'Month')} value={m} ref={monthRef} onChange={(e) => typeMonth(num(e.target.value))} onKeyDown={(e) => e.key === 'Backspace' && !m && (e.preventDefault(), dayRef.current?.focus())} aria-describedby={error ? errId : undefined} className={field} />
          <input aria-label={tr('Năm', 'Year')} inputMode="numeric" maxLength={4} placeholder={tr('Năm', 'Year')} value={y} ref={yearRef} onChange={(e) => set({y: num(e.target.value)})} onKeyDown={(e) => e.key === 'Backspace' && !y && (e.preventDefault(), monthRef.current?.focus())} aria-describedby={error ? errId : undefined} className={field} />
        </div>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <p id={`${errId}-g`} className="text-[13px] font-semibold text-[#f6c9c0]">{tr('Giới tính (để xem sao, không bắt buộc)', 'Gender (for your star, optional)')}</p>
        <div role="radiogroup" aria-labelledby={`${errId}-g`} className="grid grid-cols-[1fr_1fr_1.6fr] gap-2">
          {GENDERS.map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={g === v}
              onClick={() => set({g: v})}
              className={`h-11 rounded-xl border text-[14px] font-bold transition ${g === v ? 'border-[#ffd877] bg-[#ffd877] text-[#5a1206]' : 'border-[#f2c14e]/50 bg-black/15 text-[#fff4dc]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[12px] font-medium leading-snug text-[#f6c9c0]">
        {tr(
          'Sao chiếu mệnh tính riêng cho nam và nữ, nên chọn “Không muốn nói” thì thầy bỏ phần sao. Mướp chỉ tính trên máy bạn, không gửi đi đâu.',
          'By tradition the guiding star differs for men and women, so with “Rather not say” that part is left out. Your birthday is only used on this device.',
        )}
      </p>
      {error && (
        <p id={errId} role="alert" className="text-[13px] font-bold text-[#ffd877]">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3 lowland:sticky lowland:-bottom-2 lowland:z-10 lowland:-mt-1 lowland:bg-[linear-gradient(transparent,#6e0f14_40%)] lowland:pb-2 lowland:pt-2 lowland:flex-row-reverse lowland:items-center">
        <button type="submit" className={`h-14 rounded-2xl text-[17px] lowland:h-12 lowland:flex-1 ${tetGoldBtn}`}>
          {tr('Nhờ thầy phán', 'Read my year')}
        </button>
        <button type="button" onClick={onSkip} className="min-h-11 text-[14px] font-bold text-[#f6c9c0] underline underline-offset-4 lowland:flex-1 lowland:text-[13px]">
          {tr('Chỉ gieo quẻ, không xem tuổi', 'Just draw a stick')}
        </button>
      </div>
    </form>
  )
}

// Ảnh khoe được CDN giữ 7 ngày: đổi hình vẽ trong route.tsx thì tăng số này để khách nhận ảnh mới ngay
const KHOE_V = 2
// Link dẫn thẳng cửa "Xin quẻ" (src/app/que), không phải phần soạn thiệp
const KHOE_TEXT = 'Quẻ đầu năm của mình do thầy Mướp phán 🧧 Xin quẻ ở applebin.me/que?ref=khoe'
const KHOE_TEXT_EN = 'My New Year fortune, read by Master Mướp the cat 🧧 Draw yours at applebin.me/que?ref=khoe'

// "Khoe quẻ" (P1·5): ảnh dọc 4:5 vẽ ở máy chủ (/chill/thiep/loc?i=<số>[&chi=&sao=]), không tên, không ngày sinh.
// Điện thoại có bảng chia sẻ nhận ảnh thì chia sẻ thẳng ảnh; còn lại hiện ảnh to để nhấn giữ lưu / tải về.
// Tải sẵn ảnh: Safari chỉ cho gọi bảng chia sẻ khi cú chạm còn "nóng".
function KhoeLoc({src, color, label, onDone}: {src: string; color: string; label: string; onDone: (channel: 'native' | 'preview') => void}) {
  const lang = useTetLang()
  const tr = useTr()
  const file = useRef<File | null>(null)
  const [preview, setPreview] = useState(false)
  useBackClose(preview, () => setPreview(false))
  // Esc đóng ảnh (chỉ ảnh, tờ giấy bên dưới còn nguyên)
  const previewRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!preview) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopModal(previewRef.current) && setPreview(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [preview])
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
      void navigator.share({files: [f], text: tr(KHOE_TEXT, KHOE_TEXT_EN)}).catch(() => {})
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
          <div ref={previewRef} role="dialog" aria-modal="true" lang={lang} aria-label={tr('Ảnh quẻ của bạn', 'Picture of your fortune')} className={`${tetFont.className} fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/[0.88] p-5 text-center text-[#fff4dc]`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh PNG vẽ sẵn ở máy chủ, cần nhấn giữ để lưu */}
            <img src={src} alt={tr('Quẻ của Mướp', 'Fortune from Mướp')} width={1080} height={1350} className="max-h-[68dvh] w-auto rounded-2xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]" />
            <p className="max-w-xs text-[14px] font-semibold text-[#f6c9c0]">
              {touch
                ? tr('Nhấn giữ ảnh để lưu, rồi đăng story hoặc gửi vào nhóm chat.', 'Press and hold the picture to save it, then post it or send it to a chat.')
                : tr('Tải ảnh về rồi đăng lên Facebook hoặc gửi vào nhóm chat.', 'Save the picture, then post it or send it to a chat.')}
            </p>
            <div className="flex gap-2">
              {!touch && (
                <a href={src} download="que-cua-muop.png" className={`flex h-12 items-center rounded-xl px-5 text-[15px] ${tetGoldBtn}`}>
                  {tr('Tải ảnh', 'Save picture')}
                </a>
              )}
              <button type="button" autoFocus onClick={() => setPreview(false)} className="h-12 rounded-xl border border-[#f2c14e]/60 px-5 text-[15px] font-bold">
                {tr('Đóng', 'Close')}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

const FORTUNE_CSS = `
@keyframes tet-shine{0%{background-position:150% 0}55%,100%{background-position:-60% 0}}
@keyframes tet-pop-in{0%{opacity:0;transform:scale(.6)}70%{opacity:1;transform:scale(1.08)}100%{transform:none}}
@keyframes tet-shake-hard{0%,100%{transform:rotate(0)}8%{transform:rotate(-6deg)}16%{transform:rotate(6deg)}24%{transform:rotate(-8deg)}32%{transform:rotate(8deg)}40%{transform:rotate(-10deg)}48%{transform:rotate(10deg)}56%{transform:rotate(-13deg)}64%{transform:rotate(13deg)}72%{transform:rotate(-15deg)}80%{transform:rotate(15deg)}88%{transform:rotate(-17deg) translateY(-4px)}96%{transform:rotate(17deg) translateY(-4px)}}
@keyframes tet-jiggle{0%,100%{transform:none}25%{transform:translateX(-2px) rotate(-1deg)}75%{transform:translateX(2px) rotate(1deg)}}
@keyframes tet-glint{0%,40%{opacity:0;transform:translateX(-30%) skewX(-20deg)}55%{opacity:.95}75%,100%{opacity:0;transform:translateX(60%) skewX(-20deg)}}
@keyframes tet-slide{0%{transform:translate(-50%,-50%) rotate(18deg) scale(4.2)}45%{transform:translate(-50%,-38%) rotate(22deg) scale(4.2)}100%{transform:translate(-30%,140vh) rotate(110deg) scale(4.2)}}
@keyframes tet-laugh{0%,100%{transform:none}25%{transform:translateY(-6px) scale(.97,1.04)}50%{transform:translateY(0) scale(1.04,.95)}75%{transform:translateY(-4px) rotate(2deg)}}
@keyframes tet-fly{0%{transform:translate(calc(var(--sx) - 50%),calc(var(--sy) - 50%)) rotate(40deg) scale(1)}100%{transform:translate(-50%,-50%) rotate(738deg) scale(4.2)}}
@keyframes tet-quake{0%,100%{transform:none}15%{transform:translate(-9px,5px)}30%{transform:translate(8px,-6px)}45%{transform:translate(-6px,-3px)}60%{transform:translate(5px,4px)}80%{transform:translate(-2px,1px)}}
@keyframes tet-flash{0%{opacity:.55}100%{opacity:0}}
@keyframes tet-bop{0%{opacity:0;transform:scale(2.4) rotate(-14deg)}45%{opacity:1;transform:scale(.92) rotate(-8deg)}100%{transform:scale(1) rotate(-8deg)}}
@keyframes tet-spin{to{transform:rotate(360deg)}}
@keyframes tet-unroll{from{max-height:0}to{max-height:1600px}}
@keyframes tet-line{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes tet-peek{0%,50%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:none}}
.tet-shine{background-image:linear-gradient(110deg,transparent 38%,rgba(255,222,130,.6) 50%,transparent 62%);background-size:250% 100%;animation:tet-shine 2.8s ease-in-out infinite}
.tet-pop-in{animation:tet-pop-in .35s cubic-bezier(.3,.8,.3,1.2) both}
.tet-shake-hard{animation:tet-shake-hard .8s linear both}
.tet-jiggle{animation:tet-jiggle .21s linear infinite}
.tet-glint{background:linear-gradient(90deg,transparent,#fff 50%,transparent);animation:tet-glint .8s ease-out both}
@keyframes tet-swap-out{0%,37%{visibility:visible}38%,100%{visibility:hidden}}
@keyframes tet-swap-in{0%,37%{visibility:hidden}38%,100%{visibility:visible}}
.tet-swap-out{animation:tet-swap-out .4s step-end forwards}
.tet-swap-in{animation:tet-swap-in .4s step-end forwards}
.tet-slide{animation:tet-slide .75s cubic-bezier(.5,0,.9,.6) forwards}
.tet-laugh{animation:tet-laugh .32s ease-in-out 3}
.tet-fly{animation:tet-fly .35s .15s cubic-bezier(.55,0,.85,.55) both,tet-swap-in .4s step-end both}
.tet-quake{animation:tet-quake .4s linear}
.tet-flash{animation:tet-flash .3s ease-out forwards}
.tet-bop{animation:tet-bop .35s cubic-bezier(.3,.8,.3,1.2) both}
.tet-spin{animation:tet-spin 1.1s linear infinite}
.tet-unroll{animation:tet-unroll 1s cubic-bezier(.4,0,.6,1) both}
.tet-line{animation:tet-line .4s ease-out both}
.tet-peek{animation:tet-peek 1.4s cubic-bezier(.3,.8,.3,1.2) both}
@keyframes tet-stick-in{0%{opacity:0;transform:translateY(-38dvh) rotate(-220deg) scale(.45)}70%{opacity:1;transform:translateY(0) rotate(-2deg) scale(1.06)}100%{opacity:1;transform:rotate(-6deg)}}
.tet-stick-in{transform:rotate(-6deg);transform-origin:50% 60%;animation:tet-stick-in .65s cubic-bezier(.2,.9,.3,1) both}
@keyframes tet-stamp{0%{opacity:0;transform:scale(2.6) rotate(-26deg)}80%{opacity:1;transform:scale(.93) rotate(-9deg)}100%{opacity:1;transform:rotate(-10deg)}}
.tet-stamp{transform:rotate(-10deg);animation:tet-stamp .26s cubic-bezier(.55,0,.9,.6) .6s both}
@keyframes tet-rays{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}
.tet-rays{transform:translate(-50%,-50%);border-radius:50%;background:repeating-conic-gradient(rgba(255,216,119,.2) 0 7deg,transparent 7deg 20deg);-webkit-mask-image:radial-gradient(circle,#000 18%,transparent 66%);mask-image:radial-gradient(circle,#000 18%,transparent 66%);animation:tet-rays 22s linear infinite}
@media (orientation:landscape) and (max-height:520px){
.tet-reveal{flex-direction:row!important;gap:12vw!important}
.tet-reveal .tet-stick-in{height:min(70dvh,260px)!important}
.tet-reveal .tet-stamp{width:min(24dvh,96px)!important}
.tet-reveal .tet-spin{display:none}
.tet-scroll-wrap{max-width:min(780px,calc(100vw - 32px))!important}
.tet-paper{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);grid-template-rows:auto auto auto auto 1fr;border-radius:6px;border-top:4px solid #8a4b1c;border-bottom:4px solid #8a4b1c;column-gap:18px;align-items:start;padding:10px 18px 12px!important}
.tet-paper>h2{grid-column:1/-1;font-size:12px!important;line-height:1.2!important}
.tet-rod{display:none!important}
.tet-p-slip{grid-column:1;grid-row:2;container-type:inline-size;margin-top:8px!important}
.tet-p-note{grid-column:1;grid-row:3;margin-top:8px!important}
.tet-p-ask{grid-column:1;grid-row:4;margin-top:4px!important}
.tet-p-laso{grid-column:2;grid-row:2/span 4;container-type:inline-size;margin-top:8px!important}
}
@media (prefers-reduced-motion:reduce){.tet-shine,.tet-pop-in,.tet-shake-hard,.tet-jiggle,.tet-glint,.tet-slide,.tet-laugh,.tet-fly,.tet-quake,.tet-flash,.tet-bop,.tet-spin,.tet-unroll,.tet-line,.tet-peek,.tet-stick-in,.tet-stamp,.tet-rays{animation:none}}
`

// entry: thay hàng "Xin quẻ" trên thiệp bằng lời mời riêng (cửa Xin quẻ). doneLabel: nút cuối tờ giấy lần gieo đầu
export function TetFortune({
  cardKey,
  color,
  onEvent,
  entry,
  doneLabel,
  forOthers = false,
}: {
  cardKey: string
  color: string
  onEvent: (e: FortuneEvent) => void
  entry?: (open: () => void) => ReactNode
  doneLabel?: string
  // Hiện nút "Gieo cho người khác" dưới quẻ đã gieo (cửa Xin quẻ)
  forOthers?: boolean
}) {
  // Chỉ chạy trên trình duyệt: phần này chỉ hiện sau khi mở thiệp
  const lang = useTetLang()
  const tr = useTr()
  const [saved, setSaved] = useState<Saved | null>(() => readSaved(cardKey))
  const [profile, setProfile] = useState<Profile | null>(() => readProfile())
  const [sheet, setSheet] = useState<'form' | 'ritual' | 'review' | null>(null)
  const formRef = useRef<HTMLDivElement>(null)
  const formHead = useRef<HTMLHeadingElement>(null)
  const [pending, setPending] = useState<Saved | null>(null)
  const [audio, setAudio] = useState<AudioContext | null>(null)
  const titleId = useId()
  // Gieo cho người khác (Tết cả nhà chuyền tay một điện thoại): khai tên tuổi riêng, quẻ và ngày sinh của họ
  // không lưu, không đè lên quẻ của chủ máy (máy chỉ nhớ số quẻ đã ra để người sau khỏi trùng, xem rememberQue). guest.i: quẻ đã lật của người này, để xem tuổi sau vẫn đúng quẻ đó
  const [guest, setGuest] = useState<{i: number | null; profile: Profile | null} | null>(null)
  const who = guest ? 'guest' : 'me'
  const myFortune = useMemo(() => (profile ? fortuneOf(profile) : null), [profile])
  const guestProfile = guest?.profile ?? null
  const guestFortune = useMemo(() => (guestProfile ? fortuneOf(guestProfile) : null), [guestProfile])
  const person = guest ? guestProfile : profile
  const fortune = guest ? guestFortune : myFortune

  const startRitual = (tuvi: boolean) => {
    formDrafts.delete(who)
    // Tạo AudioContext ngay trong cú bấm (Safari chỉ cho phát tiếng sau thao tác).
    // Đã tắt tiếng bằng nút loa trên thiệp (sound.ts) thì lễ xin quẻ cũng im
    if (soundOff()) setAudio(null)
    else
      try {
        const ctx = audio ?? new AudioContext()
        void ctx.resume()
        setAudio(ctx)
      } catch {}
    setPending({i: (guest ? guest.i : saved?.i) ?? drawLocIndex(), tuvi})
    setSheet('ritual')
  }
  // Que vừa lật ra số
  const reveal = () => {
    if (!pending) return
    rememberQue(pending.i)
    if (guest) setGuest({...guest, i: pending.i})
    else store(queKey(cardKey), pending)
  }
  const close = () => {
    setSheet(null)
    setGuest(null)
  }
  const finish = () => {
    if (!pending) return
    if (!guest) {
      store(queKey(cardKey), pending)
      setSaved(pending)
    }
    close()
    onEvent({action: pending.tuvi ? 'phan' : 'gieo', tier: LOCS[pending.i].tier})
  }
  // Đóng ô khai tuổi. Người gieo ké đã có quẻ thì về lại tờ quẻ, vì quẻ của họ không lưu ở đâu khác
  const closeForm = () => (guest && guest.i !== null ? setSheet('review') : close())
  const submitProfile = (p: Profile) => {
    if (guest) setGuest({...guest, profile: p})
    else {
      store(PROFILE_KEY, p)
      setProfile(p)
    }
    startRitual(true)
  }
  const forget = () => {
    formDrafts.delete(who)
    if (guest) return setGuest({...guest, profile: null})
    store(PROFILE_KEY, null)
    setProfile(null)
    if (saved) {
      const next = {...saved, tuvi: false}
      store(queKey(cardKey), next)
      setSaved(next)
    }
  }

  // Ô khai tuổi vừa mở: đưa tiêu điểm vào tiêu đề (điện thoại không tự bật bàn phím, xem FortuneForm)
  useEffect(() => {
    if (sheet === 'form' && !formRef.current?.contains(document.activeElement)) formHead.current?.focus({preventScroll: true})
  }, [sheet])
  useBackClose(sheet === 'form', closeForm)
  // Esc đóng ô nhập (lúc đang gieo thì không)
  const closeEsc = useRef(closeForm)
  useEffect(() => {
    closeEsc.current = closeForm
  })
  useEffect(() => {
    if (sheet !== 'form') return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopModal(formRef.current) && closeEsc.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet])

  const showTuvi = !!(saved?.tuvi && myFortune)
  // Ảnh khoe chỉ mang số quẻ, con giáp, sao (không tên, không ngày sinh)
  const khoeFor = (q: Saved) => {
    const f = q.tuvi ? fortune : null
    const src = `/chill/thiep/loc?i=${q.i}${f ? `&chi=${f.chi}${f.sao !== null ? `&sao=${f.sao}` : ''}` : ''}${lang === 'en' ? '&l=en' : ''}&v=${KHOE_V}`
    return <KhoeLoc src={src} color="#ffd877" label={tr('Khoe quẻ', 'Share')} onDone={(channel) => onEvent({action: 'khoe', tier: LOCS[q.i].tier, channel})} />
  }
  const review = () => {
    if (!saved) return
    setPending({i: saved.i, tuvi: showTuvi})
    setSheet('review')
  }

  return (
    <>
      <style>{FORTUNE_CSS}</style>
      {!saved && entry ? (
        entry(() => setSheet('form'))
      ) : !saved ? (
        // Một hàng cho thiệp vừa một màn hình. "Chỉ gieo quẻ, không xem tuổi" nằm trong ô nhập
        <aside aria-label={tr('Thầy Mướp xem quẻ đầu năm', 'A New Year fortune from Master Mướp')} className={`flex items-center gap-[3cqw] px-[3cqw] py-[2.4cqw] ${CREAM}`}>
          <Pixels rows={ONG_QUE} className="block h-[max(40px,11cqw)] w-auto shrink-0" />
          <p className="min-w-0 flex-1">
            <span className={LABEL}>{tr('Thầy Mướp xem quẻ', 'Master Mướp')}</span>
            <span className="block text-pretty text-[max(13px,3.6cqw)] font-bold leading-snug">{tr('Tuổi, sao, màu hợp và một quẻ lộc', 'Your zodiac, your star and a lucky fortune')}</span>
          </p>
          <button type="button" onClick={() => setSheet('form')} className={`min-h-11 shrink-0 rounded-xl px-[4.5cqw] text-[max(14px,3.9cqw)] ${tetGoldBtn}`}>
            {tr('Xin quẻ', 'Draw')}
          </button>
        </aside>
      ) : (
        // Đã gieo: chỉ còn hàng quẻ, bấm để mở lại tờ giấy (lá số + khoe quẻ)
        <>
        <button type="button" onClick={review} aria-label={`${tr('Quẻ số', 'Fortune no.')} ${saved.i + 1}. ${showTuvi ? tr('Xem lại lá số', 'See the reading again') : tr('Xem lại quẻ', 'See it again')}`} className="tet-drop block w-full text-left">
          <LocSlip
            i={saved.i}
            trail={
              <span aria-hidden className="shrink-0 whitespace-nowrap text-[max(12px,3.3cqw)] font-extrabold" style={{color}}>
                {showTuvi ? tr('Lá số ›', 'Reading ›') : tr('Xem ›', 'View ›')}
              </span>
            }
          />
        </button>
        {forOthers && (
          <button
            type="button"
            onClick={() => {
              setGuest({i: null, profile: null})
              setSheet('form')
            }}
            className={`-mt-1 flex h-12 w-full items-center justify-center rounded-[16px] px-4 text-[15px] ${tetGhostBtn}`}
          >
            {tr('Gieo cho người khác', 'Draw for someone else')}
          </button>
        )}
        </>
      )}

      {(sheet === 'ritual' || sheet === 'review') &&
        pending &&
        createPortal(
          <Ritual
            key={sheet}
            i={pending.i}
            fortune={pending.tuvi ? fortune : null}
            name={person?.name ?? ''}
            note={guest ? tr('Quẻ này không lưu lại. Muốn giữ thì bấm Khoe quẻ.', 'This one is not saved. Tap Share to keep it.') : undefined}
            audio={audio}
            onReveal={reveal}
            onCancel={close}
            instant={sheet === 'review'}
            doneLabel={doneLabel}
            khoe={khoeFor(pending)}
            onAskTuvi={() => {
              // Lần gieo đầu: cất quẻ trước, để xem tuổi xong vẫn đúng quẻ này (người gieo ké: guest.i đã giữ)
              if (sheet === 'ritual' && !guest) finish()
              setSheet('form')
            }}
            onDone={sheet === 'review' ? close : finish}
            onForget={() => {
              forget()
              if (sheet === 'review') setPending({...pending, tuvi: false})
            }}
          />,
          document.body,
        )}
      {sheet === 'form' &&
        createPortal(
          <div className={`${tetFont.className} fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center`}>
            <div ref={formRef} role="dialog" aria-modal="true" aria-labelledby={titleId} lang={lang} className={`relative max-h-dvh w-full max-w-[420px] overflow-y-auto overscroll-contain rounded-t-[28px] px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 text-[#fff4dc] sm:rounded-[28px] lowland:grid lowland:max-w-[780px] lowland:grid-cols-[auto_minmax(0,1fr)] lowland:gap-x-4 lowland:px-5 lowland:pb-2 lowland:pt-3 ${tetPanel}`}>
              {
                <>
                  <button type="button" aria-label={tr('Đóng', 'Close')} onClick={closeForm} className="absolute right-4 top-4 lowland:left-4 lowland:right-auto lowland:top-3 grid size-10 place-items-center rounded-full border border-[#f2c14e]/60 text-[20px] font-bold">
                    ×
                  </button>
                  <div className="mb-4 flex items-end gap-3 pr-12 lowland:mb-0 lowland:w-[110px] lowland:flex-col lowland:items-start lowland:gap-2 lowland:pr-0 lowland:pt-12 lowland:sm:w-[170px]">
                    <MuopThay className="w-[52px] shrink-0" />
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">{tr('Tết Đinh Mùi · 2027', 'Year of the Goat')}</p>
                      <h2 ref={formHead} tabIndex={-1} id={titleId} className="text-[22px] font-black leading-tight outline-none lowland:text-[18px] [text-shadow:0_3px_0_#5a0c10]">
                        {tr('Cho thầy xin tuổi nào', 'When were you born?')}
                      </h2>
                    </div>
                  </div>
                  <FortuneForm key={who} who={who} initial={guest ? null : profile} onSubmit={submitProfile} onSkip={() => startRitual(false)} />
                </>
              }
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

