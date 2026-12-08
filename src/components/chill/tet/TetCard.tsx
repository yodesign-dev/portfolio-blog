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

// 2 câu chơi chữ năm Dê: in đậm "dê dàng" để người đọc thấy là cố ý (cau-chuc.md)
function WishText({text}: {text: string}) {
  const parts = text.split(/(dê dàng)/)
  return parts.map((p, i) => (p === 'dê dàng' ? <strong key={i} className="font-semibold not-italic tracking-tight">dê dàng</strong> : p))
}

export function TetCard({
  theme,
  wish,
  name,
  still = false,
  footer,
  className = '',
}: {
  theme: TetTheme
  wish: TetWish
  name: string
  // Xem trước nhỏ khi soạn: tắt hạt rơi cho đỡ rối mắt
  still?: boolean
  footer?: ReactNode
  className?: string
}) {
  return (
    <article
      className={`flex flex-col overflow-hidden [container-type:inline-size] ${className}`}
      style={{background: theme.bg, color: theme.fg}}
      aria-label="Thiệp Tết"
    >
      <div className="px-[7cqw] pt-[8cqw]">
        <p className="flex items-center gap-2 text-[max(10px,3cqw)] font-semibold uppercase tracking-[0.22em]" style={{color: theme.eb}}>
          <i aria-hidden className="inline-block size-1.5" style={{background: theme.dot}} />
          {theme.eyebrow}
        </p>
        <p className={`${lora.className} mt-[3.5cqw] text-pretty text-[clamp(15px,6.3cqw,24px)] italic leading-[1.42]`}>
          “<WishText text={wish.text} />”
        </p>
      </div>
      <TetScene theme={theme} still={still} className="mx-[4cqw] mt-[5cqw] min-h-[52cqw] flex-1" />
      <div className="px-[6cqw] pb-[6cqw] pt-[4cqw]">
        <div className="flex items-center justify-between gap-3 text-[max(12px,3.6cqw)]">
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
        {footer && <div className="mt-[4cqw]">{footer}</div>}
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
