// Mặt thiệp (khung xám N2, phương án A "tấm thiệp"): dòng nhỏ + câu chúc ở trên, cảnh pixel có
// Mướp ở giữa, "Từ: tên" và nút ở dưới. Dùng chung cho thẻ xem trước khi soạn và trang mở thiệp;
// chữ co giãn theo bề rộng thẻ (container query).
import {Lora} from 'next/font/google'
import type {ReactNode} from 'react'
import {THEME_EN, wishText} from './en'
import {useTetLang, useTr} from './lang'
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

// Điện thoại xoay ngang (màn thấp): hai cột, cảnh bên trái, chữ + quẻ + nút bên phải, vẫn vừa một màn.
// Đầu và chân thẻ là container riêng nên chữ co theo bề rộng cột, không theo cả thẻ
const FIT_CSS = `
@media (orientation:landscape) and (max-height:520px){
.tet-fit{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-rows:auto minmax(0,1fr);max-width:min(800px,calc(100vw - 24px))!important;height:calc(100dvh - 20px)!important;margin:auto;border-radius:24px}
.tet-fit>.tet-fit-head{grid-column:2;grid-row:1;padding:16px 22px 0!important}
.tet-fit>.tet-fit-scene{grid-column:1;grid-row:1/span 2;margin:14px 0 14px 14px!important;min-height:0!important}
.tet-fit>.tet-fit-foot{grid-column:2;grid-row:2;align-self:end;padding:8px 18px max(14px,env(safe-area-inset-bottom))!important}
}
`

// Câu chơi chữ năm Dê: in đậm "dê dàng" (tiếng Anh: "G.O.A.T.") để người đọc thấy là cố ý (cau-chuc.md)
const PUN = /(dê dàng|G\.O\.A\.T\.)/
const isPun = (p: string) => p === 'dê dàng' || p === 'G.O.A.T.'

function WishText({text, reveal, step}: {text: string; reveal: boolean; step: number}) {
  const parts = text.split(PUN)
  if (!reveal) return parts.map((p, i) => (isPun(p) ? <strong key={i} className="font-semibold not-italic tracking-tight">{p}</strong> : p))
  // Tách thành từng chữ (cụm "dê dàng" giữ nguyên một khối), giữ dấu cách giữa các chữ để vẫn xuống dòng tự nhiên
  const words: {w: string; bold: boolean}[] = []
  parts.forEach((p) => {
    if (isPun(p)) words.push({w: p, bold: true})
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
  fit = false,
  corner,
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
  // Trang mở thiệp: thẻ cao đúng một màn hình, cảnh co giãn lấp chỗ còn lại, chữ co theo chiều cao màn
  fit?: boolean
  // Góc trên bên phải của cảnh (trang mở thiệp: nút loa), nằm trên nền trời để không che chữ
  corner?: ReactNode
  className?: string
}) {
  // Cả câu hiện trong khoảng 1.6 s, mỗi chữ cách nhau tối đa 0.08 s
  const lang = useTetLang()
  const tr = useTr()
  const text = wishText(wish, lang)
  const n = wordCount(text) + 2
  const step = Math.min(0.08, 1.6 / n)
  const after = START + n * step + 0.25
  return (
    <article
      className={`flex flex-col overflow-hidden [container-type:inline-size] ${fit ? 'tet-fit' : ''} ${className}`}
      style={{background: theme.bg, color: theme.fg}}
      aria-label={tr('Thiệp Tết', 'Tết card')}
    >
      {reveal && <style>{REVEAL_CSS}</style>}
      {fit && <style>{FIT_CSS}</style>}
      <div className={`px-[7cqw] ${fit ? 'tet-fit-head shrink-0 pt-[min(8cqw,4.5dvh)] [container-type:inline-size]' : 'pt-[8cqw]'}`}>
        <p className={`flex items-center gap-2 text-[max(10px,3cqw)] font-semibold uppercase tracking-[0.22em] ${reveal ? 'tet-rise' : ''}`} style={{color: theme.eb, ...(reveal ? {animationDelay: '0.25s'} : {})}}>
          <i aria-hidden className="inline-block size-1.5" style={{background: theme.dot}} />
          {lang === 'en' ? THEME_EN[theme.id].eyebrow : theme.eyebrow}
        </p>
        <p className={`${lora.className} text-pretty italic leading-[1.42] ${fit ? 'mt-[min(3.5cqw,2dvh)] text-[clamp(14px,min(6.3cqw,3.15dvh),24px)]' : 'mt-[3.5cqw] text-[clamp(15px,6.3cqw,24px)]'}`}>
          {reveal ? <WishText text={`“${text}”`} reveal step={step} /> : <>“<WishText text={text} reveal={false} step={0} />”</>}
        </p>
      </div>
      <TetScene theme={theme} still={still} className={`mx-[4cqw] flex-1 ${fit ? 'tet-fit-scene mt-[min(5cqw,2.5dvh)] min-h-[110px]' : 'mt-[5cqw] min-h-[52cqw]'}`}>
        {corner}
      </TetScene>
      <div className={`px-[6cqw] ${fit ? 'tet-fit-foot shrink-0 [container-type:inline-size] pb-[max(min(6cqw,3dvh),env(safe-area-inset-bottom))] pt-[min(4cqw,2dvh)]' : 'pb-[6cqw] pt-[4cqw]'}`}>
        <div className={`flex items-center justify-between gap-3 text-[max(12px,3.6cqw)] ${reveal ? 'tet-rise' : ''}`} style={reveal ? {animationDelay: `${after}s`} : undefined}>
          {/* Tên người gửi được ưu tiên: thẻ hẹp thì dòng thương hiệu bị cắt trước */}
          <span className="max-w-[70%] shrink-0 truncate">
            {name ? (
              <>
                {tr('Từ', 'From')} <b className="font-semibold">{name}</b>
              </>
            ) : (
              <span className="opacity-60">{tr('Từ', 'From')} …</span>
            )}
          </span>
          <span className="min-w-0 truncate text-right text-[max(11px,3.3cqw)]" style={{color: theme.eb}}>
            {tr('Mướp chúc Tết', 'Happy Tết')} · Lofi Pixel Cafe
          </span>
        </div>
        {slip && (
          <div className={`${fit ? 'mt-[min(3.5cqw,1.8dvh)]' : 'mt-[3.5cqw]'} ${reveal ? 'tet-drop' : ''}`} style={reveal ? {animationDelay: `${after + 0.3}s`} : undefined}>
            {slip}
          </div>
        )}
        {footer && (
          <div className={`${fit ? 'mt-[min(4cqw,2.2dvh)]' : 'mt-[4cqw]'} ${reveal ? 'tet-rise' : ''}`} style={reveal ? {animationDelay: `${after + (slip ? 1.1 : 0.3)}s`} : undefined}>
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
