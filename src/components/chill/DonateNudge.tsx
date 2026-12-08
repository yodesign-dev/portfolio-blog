'use client'

// Mời Bin cà phê ra ngoài (Studio "donateNudgeOpen"; ?donate=1 / ?donate=0 ghi đè).
//
// Quán gọn cất lối mời cà phê vào Thực đơn › Khác (3 lần bấm), trong khi đây là nguồn tiền nuôi
// quán. Nên có 2 lối đi thẳng:
// 1. Nút ☕ cố định ở hàng nút góc phải dưới (máy tính có chữ, điện thoại chỉ icon). Đang có phin
//    (chạy, tạm dừng, nghỉ) thì gọn thành icon tròn mờ, không chữ; màn < xl nó đứng ngay trên góc
//    phải tấm đồng hồ vì cả hàng nút bị ẩn lúc đó. Khách vừa mời: nút thành "Cảm ơn bạn" trong 1 ngày (theo
//    ly trên bàn, loadCup), rồi ẩn tới hết GAVE_HIDE_DAYS ngày.
// 2. Lời mời trên tấm đồng hồ lúc nghỉ sau một phin đủ: lúc khách vừa xong việc, đang dễ chịu nhất.
//    Hỏi thưa (canBreakNudge): mỗi máy nhiều nhất 1 lần trong NUDGE_EVERY_DAYS ngày, khách bấm ✕
//    NUDGE_LATER_MAX lần thì thôi hẳn, đã mời thì GAVE_QUIET_DAYS ngày không hỏi. Phần nối vào quán
//    nằm trong ChillRoom.tsx (tìm "donateNudge").
//
// Nhớ trên máy ở chill:donate-nudge.

import {PixelIcon, TOKEN_CLASS} from './pixel-icons'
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

// mini = đang có phin: icon tròn, mờ, không chữ (rê chuột / focus thì rõ lại)
export function DonateButton({thanks, mini, dimmed, hidden, onClick}: {thanks: boolean; mini: boolean; dimmed: boolean; hidden: boolean; onClick: () => void}) {
  const t = useT()
  const label = thanks ? t.donateNudge.thanks : t.donateNudge.button
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      // Điện thoại (cả xoay ngang, lowland): nút tròn như các nút bên cạnh. Từ sm: thành viên thuốc
      // có chữ, luôn thấy chữ (nhãn trượt ra khi rê chuột như Góp ý thì không ai thấy)
      className={`${TOKEN_CLASS} ${mini ? 'border-white/[0.13]' : 'border-[#e8b27d]/45 sm:w-auto sm:gap-1.5 sm:pl-1.5 sm:pr-4 lg:w-auto lowland:w-11 lowland:p-0'} ${
        hidden
          ? 'pointer-events-none translate-y-2 opacity-0'
          : mini
            ? // Mờ như các nút khác lúc giao diện tự ẩn (opacity-60), lúc nào có phin cũng vậy
              'opacity-60 hover:opacity-100 focus-visible:opacity-100'
            : dimmed
              ? 'opacity-60 hover:opacity-100'
              : 'opacity-100'
      }`}
    >
      <PixelIcon name="mug" />
      {!mini && <span className="hidden whitespace-nowrap text-sm font-semibold text-[#f3cfa8] sm:inline lowland:hidden">{label}</span>}
    </button>
  )
}
