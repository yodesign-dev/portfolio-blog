'use client'

// Mời Bin cà phê ra ngoài (Studio "donateNudgeOpen"; ?donate=1 / ?donate=0 ghi đè).
//
// Quán gọn cất lối mời cà phê vào Thực đơn › Khác (3 lần bấm), trong khi đây là nguồn tiền nuôi
// quán. Nên có 2 lối đi thẳng:
// 1. Nút ☕ cố định ngay cạnh nút quay lại ở góc trái trên (màn chào và trong quán; nút quay lại
//    bỏ chữ "Bin Nguyen" cho gọn). Chỉ icon, cùng cỡ các nút thanh trên. Khách vừa mời: nút thành
//    "Cảm ơn bạn" trong 1 ngày (theo ly trên bàn, loadCup), rồi ẩn tới hết GAVE_HIDE_DAYS ngày.
// 2. Lời mời trên tấm đồng hồ lúc nghỉ sau một phin đủ: lúc khách vừa xong việc, đang dễ chịu nhất.
//    Hỏi thưa (canBreakNudge): mỗi máy nhiều nhất 1 lần trong NUDGE_EVERY_DAYS ngày, khách bấm ✕
//    NUDGE_LATER_MAX lần thì thôi hẳn, đã mời thì GAVE_QUIET_DAYS ngày không hỏi. Phần nối vào quán
//    nằm trong ChillRoom.tsx (tìm "donateNudge").
//
// Nhớ trên máy ở chill:donate-nudge.

import {PixelIcon} from './pixel-icons'
import {useT} from './i18n'

const KEY = 'chill:donate-nudge'
const DAY = 24 * 60 * 60 * 1000
export const NUDGE_EVERY_DAYS = 7
export const NUDGE_LATER_MAX = 3
export const GAVE_QUIET_DAYS = 60
export const GAVE_HIDE_DAYS = 30

// shown = lần cuối lời mời lúc nghỉ hiện · later = số lần khách bấm ✕ · gave = lần cuối khách mời
export type NudgeState = {shown?: number; later?: number; gave?: number}

export function loadNudge(): NudgeState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as NudgeState | null
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

export function saveNudge(s: NudgeState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // Chặn storage → chỉ nhớ trong lần xem này
  }
}

const within = (at: number | undefined, days: number, now: number) => at !== undefined && now - at < days * DAY

// Lời mời lúc nghỉ có được hiện lần này không
export function canBreakNudge(s: NudgeState, now: number) {
  return !within(s.gave, GAVE_QUIET_DAYS, now) && (s.later ?? 0) < NUDGE_LATER_MAX && !within(s.shown, NUDGE_EVERY_DAYS, now)
}

// Nút ☕: ẩn khi khách đã mời trong GAVE_HIDE_DAYS ngày (trừ ngày đầu, lúc nút thành "Cảm ơn bạn")
export function gaveRecently(s: NudgeState, now: number) {
  return within(s.gave, GAVE_HIDE_DAYS, now)
}

// Cạnh nút quay lại ở góc trái trên (màn chào và trong quán), cùng cỡ, cùng nền với các nút thanh
// trên. Icon pixel ly cà phê có màu nên tự nổi giữa các icon nét trắng, không cần chữ; tên nằm
// trong aria-label + title. Thanh trên mờ đi lúc có phin / giao diện tự ẩn thì nút mờ theo
export function DonateButton({thanks, onClick}: {thanks: boolean; onClick: () => void}) {
  const t = useT()
  const label = thanks ? t.donateNudge.thanks : t.donateNudge.button
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e8b27d]/35 bg-black/45 backdrop-blur transition hover:border-[#e8b27d]/70 hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 touch:w-11"
    >
      <PixelIcon name="mug" size={32} />
    </button>
  )
}
