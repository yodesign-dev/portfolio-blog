// Mặt thiệp (khung xám N2, phương án A "tấm thiệp"): dòng nhỏ + câu chúc ở trên, cảnh pixel có
// Mướp ở giữa, "Từ: tên" và nút ở dưới. Dùng chung cho thẻ xem trước khi soạn và trang mở thiệp;
// chữ co giãn theo bề rộng thẻ (container query).
import {Lora} from 'next/font/google'
import type {ReactNode} from 'react'
import {TetScene} from './TetScene'
import type {TetTheme} from './themes'
import type {TetWish} from './wishes'

// Câu chúc: Lora nghiêng (có đủ dấu tiếng Việt). Chữ giao diện dùng Mulish của quán
const lora = Lora({subsets: ['latin', 'vietnamese'], weight: ['500'], style: ['italic'], display: 'swap'})

// Hiệu ứng mở thiệp (trang mở thiệp): chữ câu chúc hiện lần lượt từng chữ, rồi dòng "Từ …", rồi lời mời + nút.
// Bắt đầu sau khi thẻ trượt vào (0.45 s). Máy bật "giảm chuyển động" thì hiện ngay.
const REVEAL_CSS = `
@keyframes tet-word{from{opacity:0;transform:translateY(.38em);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}
@keyframes tet-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes tet-drop{0%{opacity:0;transform:translateY(-18px) rotate(-7deg)}60%{opacity:1;transform:translateY(3px) rotate(.6deg)}100%{opacity:1;transform:rotate(-1.2deg)}}
.tet-word{display:inline-block;opacity:0;animation:tet-word .55s cubic-bezier(.2,.7,.2,1) forwards}
.tet-rise{opacity:0;animation:tet-rise .5s cubic-bezier(.2,.7,.2,1) forwards}
.tet-drop{opacity:0;transform:rotate(-1.2deg);animation:tet-drop .7s cubic-bezier(.3,.8,.3,1) forwards}
@media (prefers-reduced-motion:reduce){.tet-word,.tet-rise,.tet-drop{opacity:1;animation:none}}
`
const START = 0.45

// 2 câu chơi chữ năm Dê: in đậm "dê dàng" để người đọc thấy là cố ý (cau-chuc.md)
function WishText({text, reveal, step}: {text: string; reveal: boolean; step: number}) {
  const parts = text.split(/(dê dàng)/)
  if (!reveal) return parts.map((p, i) => (p === 'dê dàng' ? <strong key={i} className="font-semibold not-italic tracking-tight">dê dàng</strong> : p))
  // Tách thành từng chữ (cụm "dê dàng" giữ nguyên một khối), giữ dấu cách giữa các chữ để vẫn xuống dòng tự nhiên
  const words: {w: string; bold: boolean}[] = []
  parts.forEach((p) => {
    if (p === 'dê dàng') words.push({w: p, bold: true})
    else p.split(/\s+/).filter(Boolean).forEach((w) => words.push({w, bold: false}))
  })
  return words.map(({w, bold}, i) => (
    <span key={i}>
      <span className={`tet-word ${bold ? 'font-semibold not-italic tracking-tight' : ''}`} style={{animationDelay: `${START + i * step}s`}}>
        {w}
      </span>{' '}
    </span>
  ))
}

// Số chữ của câu chúc (để biết khi nào chữ hiện xong)
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length

export function TetCard({
  theme,
  wish,
  name,
  still = false,
  footer,
  slip,
  reveal = false,
  className = '',
}: {
  theme: TetTheme
  wish: TetWish
  name: string
  // Xem trước nhỏ khi soạn: tắt hạt rơi cho đỡ rối mắt
  still?: boolean
  footer?: ReactNode
  // Mảnh giấy "Lộc của Mướp" (trang mở thiệp): rơi xuống sau dòng "Từ …", trước lời mời
  slip?: ReactNode
  // Trang mở thiệp: chạy hiệu ứng chữ
  reveal?: boolean
  className?: string
}) {
  // Cả câu hiện trong khoảng 1.6 s, mỗi chữ cách nhau tối đa 0.08 s
  const n = wordCount(wish.text) + 2
  const step = Math.min(0.08, 1.6 / n)
  const after = START + n * step + 0.25
  return (
    <article
      className={`flex flex-col overflow-hidden [container-type:inline-size] ${className}`}
      style={{background: theme.bg, color: theme.fg}}
      aria-label="Thiệp Tết"
    >
      {reveal && <style>{REVEAL_CSS}</style>}
      <div className="px-[7cqw] pt-[8cqw]">
        <p className={`flex items-center gap-2 text-[max(10px,3cqw)] font-semibold uppercase tracking-[0.22em] ${reveal ? 'tet-rise' : ''}`} style={{color: theme.eb, ...(reveal ? {animationDelay: '0.25s'} : {})}}>
          <i aria-hidden className="inline-block size-1.5" style={{background: theme.dot}} />
          {theme.eyebrow}
        </p>
        <p className={`${lora.className} mt-[3.5cqw] text-pretty text-[clamp(15px,6.3cqw,24px)] italic leading-[1.42]`}>
          {reveal ? <WishText text={`“${wish.text}”`} reveal step={step} /> : <>“<WishText text={wish.text} reveal={false} step={0} />”</>}
        </p>
      </div>
      <TetScene theme={theme} still={still} className="mx-[4cqw] mt-[5cqw] min-h-[52cqw] flex-1" />
      <div className="px-[6cqw] pb-[6cqw] pt-[4cqw]">
        <div className={`flex items-center justify-between gap-3 text-[max(12px,3.6cqw)] ${reveal ? 'tet-rise' : ''}`} style={reveal ? {animationDelay: `${after}s`} : undefined}>
          {/* Tên người gửi được ưu tiên: thẻ hẹp thì dòng thương hiệu bị cắt trước */}
          <span className="max-w-[70%] shrink-0 truncate">
            {name ? (
              <>
                Từ <b className="font-semibold">{name}</b>
              </>
            ) : (
              <span className="opacity-60">Từ …</span>
            )}
          </span>
          <span className="min-w-0 truncate text-right text-[max(11px,3.3cqw)]" style={{color: theme.eb}}>
            Mướp chúc Tết · Lofi Pixel Cafe
          </span>
        </div>
        {slip && (
          <div className={`mt-[3.5cqw] ${reveal ? 'tet-drop' : ''}`} style={reveal ? {animationDelay: `${after + 0.3}s`} : undefined}>
            {slip}
          </div>
        )}
        {footer && (
          <div className={`mt-[4cqw] ${reveal ? 'tet-rise' : ''}`} style={reveal ? {animationDelay: `${after + (slip ? 1.1 : 0.3)}s`} : undefined}>
            {footer}
          </div>
        )}
      </div>
    </article>
  )
}

// Nút "khối" của thiệp: màu theo theme, bóng đặc phía dưới như nút pixel
export function TetButton({theme, onClick, children, className = ''}: {theme: TetTheme; onClick: () => void; children: ReactNode; className?: string}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-[52px] w-full text-[15px] font-bold tracking-[0.02em] transition active:translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-4 ${className}`}
      style={{background: theme.btn, color: theme.btnFg, boxShadow: `0 5px 0 ${theme.btnSh}`, outlineColor: theme.eb}}
    >
      {children}
    </button>
  )
}
