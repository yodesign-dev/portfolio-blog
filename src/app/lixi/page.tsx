import {lixiTarget} from '@/components/chill/tet/link'
import {tetFont} from '@/components/chill/tet/TetFrame'
import type {Metadata, Viewport} from 'next'
import {getTetCardOn} from '../chill/content'

// Link ngắn applebin.me/lixi → phần soạn thiệp "Mướp chúc Tết" trong quán (mùa thiệp tắt thì chỉ vào quán).
// Không chuyển hướng ở máy chủ: Zalo / Facebook sẽ đi theo tới /chill và hiện ảnh "Chill for work".
// Trang này có tiêu đề + ảnh Tết riêng cho máy đọc link; trình duyệt của khách tự chuyển ngay bằng script.

type Props = {searchParams: Promise<{ref?: string | string[]}>}

const TITLE = 'Mướp chúc Tết · Gửi thiệp Tết miễn phí'
const DESCRIPTION = 'Chọn người nhận, Mướp viết sẵn lời chúc. Gửi qua Zalo, Messenger, không cần cài app. Lofi Pixel Cafe.'
const IMAGE = {url: '/chill/tet/og.jpg', width: 1200, height: 630}

export const metadata: Metadata = {
  // absolute: không gắn " · Bin Nguyen" của mẫu tiêu đề chung (giống ảnh xem trước của thiệp)
  title: {absolute: TITLE},
  description: DESCRIPTION,
  alternates: {canonical: '/lixi'},
  openGraph: {type: 'website', siteName: 'Lofi Pixel Cafe', title: TITLE, description: DESCRIPTION, url: '/lixi', images: [IMAGE]},
  twitter: {card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [IMAGE.url]},
}

export const viewport: Viewport = {themeColor: '#3d070a'}

export default async function LixiPage({searchParams}: Props) {
  const to = lixiTarget(await getTetCardOn(60), (await searchParams).ref)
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
