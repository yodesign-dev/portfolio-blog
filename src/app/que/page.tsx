import {lixiTarget} from '@/components/chill/tet/link'
import {tetFont} from '@/components/chill/tet/TetFrame'
import type {Metadata, Viewport} from 'next'
import {getTetCardOn} from '../chill/content'

// Link ngắn applebin.me/que → cửa "Xin quẻ đầu năm" của Mướp chúc Tết trong quán (mùa thiệp tắt thì chỉ vào quán).
// Câu kèm ảnh "Khoe quẻ" dẫn về đây (?ref=khoe), nên người thấy ảnh bấm vào là xin được quẻ của mình ngay.
// Cùng cách làm với /lixi (src/app/lixi/page.tsx):
// Không chuyển hướng ở máy chủ: Zalo / Facebook sẽ đi theo tới /chill và hiện ảnh "Chill for work".
// Trang này có tiêu đề + ảnh Tết riêng cho máy đọc link; trình duyệt của khách tự chuyển ngay bằng script.

type Props = {searchParams: Promise<{ref?: string | string[]}>}

const TITLE = 'Thầy Mướp phán quẻ đầu năm Đinh Mùi'
const DESCRIPTION = 'Lắc ống quẻ, xem tuổi, sao chiếu mệnh, màu và số hợp năm 2027. Cho vui, miễn phí, không cần cài app. Lofi Pixel Cafe.'
// Ảnh riêng của cửa xin quẻ: og.jpg là ảnh "Bạn có một thiệp Tết", chỉ dùng cho /lixi và /chill/thiep
const IMAGE = {url: '/chill/tet/og-que.jpg', width: 1200, height: 630}

export const metadata: Metadata = {
  // absolute: không gắn " · Bin Nguyen" của mẫu tiêu đề chung (giống ảnh xem trước của thiệp)
  title: {absolute: TITLE},
  description: DESCRIPTION,
  alternates: {canonical: '/que'},
  openGraph: {type: 'website', siteName: 'Lofi Pixel Cafe', title: TITLE, description: DESCRIPTION, url: '/que', images: [IMAGE]},
  twitter: {card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [IMAGE.url]},
}

export const viewport: Viewport = {themeColor: '#3d070a'}

export default async function QuePage({searchParams}: Props) {
  const to = lixiTarget(await getTetCardOn(60), (await searchParams).ref, 'que')
  return (
    <main className={`${tetFont.className} flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#3d070a] px-6 text-center text-[#fff4dc]`}>
      {/* Chuyển ngay khi HTML tới (trước cả khi React chạy); location.replace để nút Quay lại không kẹt ở trang này */}
      <script dangerouslySetInnerHTML={{__html: `location.replace(${JSON.stringify(to)})`}} />
      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">Mướp chúc Tết</p>
      <p className="text-lg font-bold">Đang mở quán…</p>
      <a href={to} className="text-sm font-semibold text-[#ffd877] underline underline-offset-4">
        Bấm vào đây nếu trang chưa tự mở
      </a>
    </main>
  )
}
