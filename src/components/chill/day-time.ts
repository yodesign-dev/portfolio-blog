// Buổi ngoài cửa sổ theo giờ thật, dùng chung cho quán (ChillRoom.tsx, công tắc Studio realTimeOpen),
// khung nhúng (ChillEmbed.tsx) và ô cửa ở trang chủ (TeaserWindow.tsx).
//
// "Chiều" bắt đầu lúc 15:00 chứ không phải trưa: ảnh phố buổi chiều vẽ cảnh hoàng hôn.

import type {TimeOfDay} from './scene'

export function dayTime(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 15) return 'morning'
  if (hour >= 15 && hour < 18) return 'afternoon'
  return 'night'
}

// Giờ (0–23) theo đồng hồ của một múi giờ
export const hourIn = (timeZone: string) => Number(new Intl.DateTimeFormat('en-GB', {hour: '2-digit', hourCycle: 'h23', timeZone}).format(new Date()))

// ?clock=0 / ?clock=1 tắt / bật để thử, ?clock=22h giả làm 22 giờ
export function clockParam(search: string): {on?: boolean; hour?: number} {
  const v = new URLSearchParams(search).get('clock')
  if (v === '0' || v === '1') return {on: v === '1'}
  const h = v?.match(/^(\d{1,2})h$/)
  return h && Number(h[1]) < 24 ? {on: true, hour: Number(h[1])} : {}
}
