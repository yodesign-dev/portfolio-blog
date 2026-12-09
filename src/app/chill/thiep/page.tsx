import {TetReceiver} from '@/components/chill/tet/TetReceiver'
import {readCard} from '@/components/chill/tet/link'
import type {Metadata, Viewport} from 'next'
import {getTetCardOn} from '../content'

// Trang mở thiệp "Mướp chúc Tết": /chill/thiep?c=<câu>&t=<theme>&n=<tên>
// Mọi thứ nằm trong link (không lưu gì trên máy chủ). Link đã gửi vẫn mở được cả khi Studio tắt mùa thiệp.
// Dòng xem trước trong Zalo / Messenger ghi tên người gửi; không lộ câu chúc để người nhận còn mở.

type Props = {searchParams: Promise<{c?: string | string[]; t?: string | string[]; n?: string | string[]}>}

const IMAGE = {url: '/chill/tet/og.jpg', width: 1200, height: 630}

export async function generateMetadata({searchParams}: Props): Promise<Metadata> {
  const card = readCard(await searchParams)
  const group = card?.wish.group === 'ca-nhom'
  const title = card?.name ? `${card.name} gửi ${group ? 'cả nhóm' : 'bạn'} một thiệp Tết` : group ? 'Cả nhóm có một thiệp Tết' : 'Bạn có một thiệp Tết'
  const description = group ? 'Mỗi người mở ra một lộc khác nhau. Mướp chúc Tết · Lofi Pixel Cafe.' : 'Mướp chúc Tết · Lofi Pixel Cafe. Chạm để mở thiệp.'
  return {
    title,
    description,
    // Thiệp là của riêng từng người: không cho máy tìm kiếm lập chỉ mục
    robots: {index: false, follow: false},
    openGraph: {type: 'website', siteName: 'Lofi Pixel Cafe', title, description, images: [IMAGE]},
    twitter: {card: 'summary_large_image', title, description, images: [IMAGE.url]},
  }
}

export const viewport: Viewport = {themeColor: '#16131a'}

export default async function TetCardPage({searchParams}: Props) {
  const card = readCard(await searchParams)
  const tetOn = await getTetCardOn(60)
  return <TetReceiver wishId={card?.wish.id ?? null} themeId={card?.theme.id ?? null} name={card?.name ?? ''} tetOn={tetOn} />
}
