import {TetReceiver} from '@/components/chill/tet/TetReceiver'
import {readCard} from '@/components/chill/tet/link'
import type {Metadata, Viewport} from 'next'
import {getTetCardOn} from '../content'

// Trang mở thiệp "Mướp chúc Tết": /chill/thiep?c=<câu>&t=<theme>&n=<tên>[&l=en]
// Mọi thứ nằm trong link (không lưu gì trên máy chủ). Link đã gửi vẫn mở được cả khi Studio tắt mùa thiệp.
// Dòng xem trước trong Zalo / Messenger ghi tên người gửi; không lộ câu chúc để người nhận còn mở.

type Props = {searchParams: Promise<{c?: string | string[]; t?: string | string[]; n?: string | string[]; l?: string | string[]}>}

const IMAGE = {url: '/chill/tet/og.jpg', width: 1200, height: 630}

export async function generateMetadata({searchParams}: Props): Promise<Metadata> {
  const card = readCard(await searchParams)
  const group = card?.wish.group === 'ca-nhom'
  const en = card?.lang === 'en'
  const title = en
    ? card.name
      ? `${card.name} sent ${group ? 'you all' : 'you'} a Tết card`
      : `A Tết card for ${group ? 'all of you' : 'you'}`
    : card?.name ? `${card.name} gửi ${group ? 'cả nhóm' : 'bạn'} một thiệp Tết` : group ? 'Cả nhóm có một thiệp Tết' : 'Bạn có một thiệp Tết'
  const description = en
    ? group
      ? 'Everyone opens a different fortune. Happy Tết from Mướp · Lofi Pixel Cafe.'
      : 'Happy Tết from Mướp · Lofi Pixel Cafe. Tap to open.'
    : group ? 'Mỗi người mở ra một lộc khác nhau. Mướp chúc Tết · Lofi Pixel Cafe.' : 'Mướp chúc Tết · Lofi Pixel Cafe. Chạm để mở thiệp.'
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
  const params = await searchParams
  const card = readCard(params)
  const tetOn = await getTetCardOn(60)
  return <TetReceiver wishId={card?.wish.id ?? null} themeId={card?.theme.id ?? null} name={card?.name ?? ''} lang={card?.lang ?? (params.l === 'en' ? 'en' : 'vi')} tetOn={tetOn} />
}
