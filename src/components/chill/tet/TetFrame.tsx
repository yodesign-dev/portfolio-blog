// Khung "sơn mài đỏ, vàng kim" của Mướp chúc Tết (hướng A, duyệt 08/12/2026): dùng cho 2 ô Tết trên màn
// chào, ngăn 🧧 trong quán và trang mở thiệp. Tấm thiệp (TetCard) giữ màu theo theme, không đổi ở đây.
// Đã so 3 hướng (A đỏ-vàng kim, B đêm giao thừa, C hoa đào sáng) trên mock, chọn A.
import {Be_Vietnam_Pro} from 'next/font/google'
import Image from 'next/image'
import type {ReactNode} from 'react'
import type {TetGroup} from './wishes'

// Chữ tiêu đề và nút: Be Vietnam Pro đậm (đủ dấu tiếng Việt), chỉ tải ở phần Tết
export const tetFont = Be_Vietnam_Pro({subsets: ['latin', 'vietnamese'], weight: ['500', '700', '800', '900'], display: 'swap'})

// Màu: đỏ sơn mài, vàng kim, giấy kem
export const TET = {
  red: '#9b1a20',
  redDeep: '#5a0c10',
  gold: '#f2c14e',
  goldLight: '#ffd877',
  cream: '#fff3da',
  ink: '#7a1218',
}

// Nền đỏ có quầng sáng phía trên, viền vàng đôi (viền ngoài đặc, viền trong mờ)
export const tetPanel =
  'bg-[radial-gradient(120%_60%_at_50%_0%,#c22a30_0%,#9b1a20_45%,#6e0f14_100%)] border-2 border-[#f2c14e] shadow-[inset_0_0_0_4px_#9b1a20,inset_0_0_0_6px_rgba(242,193,78,0.45),0_30px_80px_-20px_rgba(0,0,0,0.9)]'

export const tetFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd877]'

// Nút chính: khối vàng kim, bóng đặc phía dưới như nút pixel, nhấn thì lún xuống
export const tetGoldBtn = `${tetFont.className} bg-[linear-gradient(#ffd877,#e9a93a)] text-[#5a1206] font-extrabold shadow-[0_5px_0_#b9761f,0_16px_30px_-12px_rgba(0,0,0,0.6)] transition hover:brightness-105 active:translate-y-[3px] active:shadow-[0_2px_0_#b9761f] ${tetFocus}`

// Nút phụ trên nền đỏ: viền vàng, chữ kem
export const tetGhostBtn = `border border-[#f2c14e]/60 bg-black/15 text-[#fff4dc] font-bold transition hover:border-[#ffd877] hover:bg-black/25 ${tetFocus}`

// Vẽ ô pixel từ lưới chữ: mỗi ký tự 1 ô, '.' là trống
const PAL: Record<string, string> = {
  r: '#d22b32',
  R: '#a01e24',
  y: '#ffd24d',
  Y: '#e9a93a',
  o: '#ff9a3c',
  w: '#fff4dc',
  k: '#5a3220',
  // Thêm cho icon "Lộc của Mướp" (loc.ts): lá, bánh chưng, vỏ dưa, phin, quả quất
  g: '#3f9b4a',
  G: '#2a6e35',
  s: '#bdb4a6',
  O: '#d9711f',
}

export function Pixels({rows, className = '', style}: {rows: string[]; className?: string; style?: React.CSSProperties}) {
  const w = rows[0].length
  return (
    <svg viewBox={`0 0 ${w} ${rows.length}`} aria-hidden className={`[shape-rendering:crispEdges] ${className}`} style={style}>
      {rows.flatMap((r, y) => [...r].map((ch, x) => (ch === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={PAL[ch]} />)))}
    </svg>
  )
}

const ICONS: Record<TetGroup, string[]> = {
  'gia-dinh': ['...rr...', '..rRRr..', '.rRRRRr.', 'rRRRRRRr', '.wwwwww.', '.wwyywr.', '.wwyyww.', '.wwyyww.'],
  'nguoi-yeu': ['........', '.rr..rr.', 'rrrrrrrr', 'rrrwrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'],
  'ban-be': ['..w.w...', '...w.w..', '.yyyyyy.', '.yyyyyyy', '.yyyyy.y', '.yyyyyyy', '..yyyy..', '.RRRRRR.'],
  'anh-em': ['.yy..rr.', 'yyyyrrrr', 'yyyyrrrr', '.yy..rr.', '........', 'yyyyrrrr', 'yyyyrrrr', 'yyyyrrrr'],
  'dong-nghiep': ['...kk...', '..k..k..', 'rrrrrrrr', 'rRRRRRRr', 'rrryyrrr', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr'],
  // 3 cái đầu: giữa vàng cao hơn, hai bên đỏ
  'ca-nhom': ['...yy...', '..yyyy..', '.rryyrr.', 'rrrrrrrr', 'rrryyrrr', 'rRyyyyRr', 'rRyyyyRr', 'RRyyyyRR'],
}

export function GroupIcon({group, className = ''}: {group: TetGroup; className?: string}) {
  return <Pixels rows={ICONS[group]} className={className} />
}

const LANTERN = ['..yy..', '.rrrr.', 'rRrrRr', 'rRrrRr', 'rRrrRr', '.rrrr.', '..yy..', '..y...', '..y...']
const MAI = ['..y..', '.yYy.', 'yYoYy', '.yYy.', '..y..']

// Dây đèn lồng vắt ngang mép trên khung. Chừa bên phải cho nút đóng (ngăn trong quán)
export function TetGarland({reserveRight = false}: {reserveRight?: boolean}) {
  const lanterns: [string, number, number][] = [
    ['8%', 10, 3],
    ['24%', 4, 2],
    ['70%', 6, 2],
    ['86%', 12, 3],
  ]
  return (
    <div aria-hidden className={`pointer-events-none absolute left-0 top-0 h-12 ${reserveRight ? 'right-[9.5rem]' : 'right-0'}`}>
      <style>{'@keyframes tet-lantern{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}'}</style>
      {/* Dây: vàng kim, chấm ô như sợi chỉ */}
      <div className="absolute inset-x-4 top-2 h-[2px] bg-[repeating-linear-gradient(90deg,#f2c14e_0_4px,transparent_4px_6px)] opacity-70" />
      {lanterns.map(([left, drop, cell]) => (
        <div key={left} className="absolute top-2 flex flex-col items-center" style={{left}}>
          <span className="w-[2px] bg-[#f2c14e]/80" style={{height: drop}} />
          <Pixels rows={LANTERN} style={{width: 6 * cell, height: 9 * cell}} className="motion-safe:animate-[tet-lantern_3.2s_ease-in-out_infinite] origin-top" />
        </div>
      ))}
    </div>
  )
}

export function TetBlossoms() {
  return (
    <>
      {/* Sát góc, nhỏ: không đè lên chữ ở hàng cuối */}
      <Pixels rows={MAI} className="pointer-events-none absolute bottom-2.5 left-2.5 size-3.5 opacity-90" />
      <Pixels rows={MAI} className="pointer-events-none absolute bottom-2.5 left-7 size-2.5 opacity-70" />
      <Pixels rows={MAI} className="pointer-events-none absolute bottom-2.5 right-2.5 size-3 opacity-90" />
    </>
  )
}

// Khung đỏ-vàng đầy đủ: dây đèn lồng + hoa mai + nội dung (chừa chỗ trên cho dây)
export function TetPanel({children, className = '', reserveRight = false}: {children: ReactNode; className?: string; reserveRight?: boolean}) {
  return (
    <div className={`relative overflow-hidden rounded-[26px] text-[#fff4dc] ${tetPanel} ${tetFont.className} ${className}`}>
      <TetGarland reserveRight={reserveRight} />
      <TetBlossoms />
      <div className="relative">{children}</div>
    </div>
  )
}

// Mướp hoá thầy bói (khăn xếp, kính tròn) vẽ đè lên muop.png: dùng ở ô nhập tuổi và cửa "Xin quẻ" (TetHub)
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

export function MuopThay({className = ''}: {className?: string}) {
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

// Biểu tượng 2 ô Tết trên màn chào (Welcome.tsx): ống quẻ tre 3 que, phong bao lì xì. Lưới 16×16
const QUE_RECTS: [number, number, number, number, string][] = [
  [5, 1, 1, 7, '#e2b04a'], [5, 1, 1, 1, '#b3262c'],
  [8, 0, 1, 8, '#e9c46a'], [8, 0, 1, 1, '#b3262c'],
  [10, 2, 1, 6, '#e2b04a'], [10, 2, 1, 1, '#b3262c'],
  [3, 6, 10, 9, '#a8733a'], [3, 6, 10, 1, '#c98c4a'],
  [3, 9, 10, 2, '#b3262c'], [12, 6, 1, 9, '#7a4d22'],
  [3, 14, 10, 1, '#6b421d'],
]
const THIEP_RECTS: [number, number, number, number, string][] = [
  [1, 3, 14, 11, '#d22b32'], [1, 13, 14, 1, '#a01e24'],
  [2, 4, 12, 1, '#b8232a'], [4, 5, 8, 1, '#b8232a'], [6, 6, 4, 1, '#b8232a'],
  [1, 8, 14, 2, '#f2c14e'], [6, 7, 4, 4, '#ffe7a3'], [7, 8, 2, 2, '#e9b949'],
]
function RectIcon({rects, className}: {rects: [number, number, number, number, string][]; className: string}) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`[shape-rendering:crispEdges] ${className}`}>
      {rects.map(([x, y, w, h, fill], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </svg>
  )
}
export const QueIcon = ({className = ''}: {className?: string}) => <RectIcon rects={QUE_RECTS} className={className} />
export const ThiepIcon = ({className = ''}: {className?: string}) => <RectIcon rects={THIEP_RECTS} className={className} />

// Các lớp Tết (ngăn, ô nhập tuổi, tờ giấy quẻ, ảnh khoe) đều nghe Esc trên window: chỉ lớp trên cùng
// được đóng, để 1 lần Esc không đóng luôn lớp bên dưới. Lớp trên cùng = hộp thoại aria-modal đang mở
// nằm cuối cùng trong DOM (các lớp sau ngăn đều portal ra cuối body); lớp đã đóng thì inert
export function isTopModal(el: Element | null): boolean {
  if (!el) return false
  const open = [...document.querySelectorAll('[aria-modal="true"]')].filter((d) => !d.closest('[inert]'))
  return open[open.length - 1] === el
}
