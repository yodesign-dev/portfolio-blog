import type {Metadata} from 'next'
import {ChillRecord} from '@/components/chill/ChillRecord'
import {getChillContent} from '../content'

export const revalidate = 60

// Trang quay video cho YouTube / Shorts: chỉ có cảnh, không nút. Tham số xem ChillRecord.tsx.
export const metadata: Metadata = {
  title: 'Chill for work · Record',
  robots: {index: false},
}

export default async function ChillRecordPage() {
  const {destinations, streetMotionOn, stringLightsOn, sketchOn, facadeOn, highlandOn, xomFxOn, marketOn} = await getChillContent(revalidate)
  return <ChillRecord destinations={destinations} streetMotionOn={streetMotionOn} stringLightsOn={stringLightsOn} sketchOn={sketchOn} facadeOn={facadeOn} highlandOn={highlandOn} marketOn={marketOn} xomFxOn={xomFxOn} />
}
