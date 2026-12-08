'use client'

// Tự gọn khi pha (Studio "focusTidyOpen", cần Quán gọn; ?focustidy=1 / ?focustidy=0 ghi đè).
//
// Lúc phin đang chạy (kể cả tạm dừng) quán tạm cất Nhật ký, Bàn nhóm và lấp lánh / lời mời làm
// quen, như bấm "Gọn", nhưng KHÔNG ghi vào chill:layout: hết phin là màn hình về đúng như khách
// đã bày. Kệ vẫn để, vì đồ đứng yên không kéo mắt.
// Những thứ đáng lẽ gọi khách trong lúc pha (mèo chào, mèo đi chơi về, tin nhắn bàn nhóm, banner
// MỚI) thì để dành tới giờ nghỉ, mỗi lần nghỉ nhiều nhất 1 câu của mèo + 1 thông báo trên tấm
// đồng hồ. Phần nối vào quán nằm trong ChillRoom.tsx (tìm "tidy").
//
// Lựa chọn của khách lưu riêng ở chill:focus-tidy, không đụng tới các nhóm của Quán gọn.

import {useT} from './i18n'

const KEY = 'chill:focus-tidy'

// off = khách tắt "Tự gọn khi pha" · told = đã thấy dòng báo lần đầu
export type TidyPrefs = {off: boolean; told: boolean}

export function loadTidy(): TidyPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<TidyPrefs> | null
    return {off: raw?.off === true, told: raw?.told === true}
  } catch {
    return {off: false, told: false}
  }
}

export function saveTidy(p: TidyPrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // Chặn storage → lựa chọn chỉ có trong lần xem này
  }
}

// Phin tăng tốc để thử (chỉ ở dev): ?fastphin=3000 = 1 phút đếm trong 3 giây, phin 25′ xong sau
// 75 giây, nghỉ 5′ còn 15 giây. Số phút vẫn tính đủ nên vẫn có quà kệ, thẻ khách quen…
export function msPerMinute(): number {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') return 60_000
  const n = Number(new URLSearchParams(window.location.search).get('fastphin'))
  return Number.isFinite(n) && n >= 500 ? n : 60_000
}

const pill =
  'absolute inset-x-0 bottom-full mb-3 flex min-h-11 items-center gap-2 rounded-full border bg-[#1b1a21]/95 py-1 pl-3 pr-1 text-left shadow-[0_16px_40px_-12px_rgba(0,0,0,0.85)] backdrop-blur-md motion-safe:animate-[chill-pop_0.35s_ease-out] touch:min-h-[52px]'
const mainBtn =
  'flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 touch:h-11'

function CloseBtn({label, onClick}: {label: string; onClick: () => void}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#a79e94] transition hover:bg-white/10 hover:text-[#ede6dd] focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 touch:w-11"
    >
      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  )
}

// Dòng báo lần đầu quán tự gọn: nói quán vừa làm gì + một nút để lần sau giữ nguyên
export function TidyToldNotice({onKeep, onClose}: {onKeep: () => void; onClose: () => void}) {
  const t = useT()
  return (
    <div role="status" className={`${pill} border-white/15`}>
      <span aria-hidden className="shrink-0 text-sm leading-none">
        🧹
      </span>
      <span className="min-w-0 flex-1 text-[13px] leading-snug text-[#ede6dd] sm:truncate">{t.focusTidy.told}</span>
      <button type="button" onClick={onKeep} className={`${mainBtn} border border-[#e8b27d]/50 text-[#f3cfa8] hover:bg-[#e8b27d]/10 focus-visible:outline-[#e8b27d]`}>
        {t.focusTidy.keep}
      </button>
      <CloseBtn label={t.focusTidy.dismiss} onClick={onClose} />
    </div>
  )
}

// Giờ nghỉ sau phin đủ: mời Bin 1 ly (DonateNudge.tsx quyết định khi nào được hỏi)
export function DonateBreakNotice({onOpen, onClose}: {onOpen: () => void; onClose: () => void}) {
  const t = useT()
  return (
    <div role="status" className={`${pill} border-[#e8b27d]/45`}>
      <span aria-hidden className="shrink-0 text-sm leading-none">
        ☕
      </span>
      <span className="min-w-0 flex-1 text-[13px] leading-snug text-[#ede6dd] sm:truncate">{t.donateNudge.break}</span>
      <button type="button" onClick={onOpen} className={`${mainBtn} bg-[#e8b27d] text-[#2a1a10] hover:bg-[#f0c393] focus-visible:outline-[#e8b27d]`}>
        {t.donateNudge.open}
      </button>
      <CloseBtn label={t.donateNudge.later} onClick={onClose} />
    </div>
  )
}

// Giờ nghỉ: bạn cùng bàn đã nhắn trong lúc pha
export function TidyChatNotice({count, onOpen, onClose}: {count: number; onOpen: () => void; onClose: () => void}) {
  const t = useT()
  return (
    <div role="status" className={`${pill} border-[#9fd4a8]/45`}>
      <span aria-hidden className="shrink-0 text-sm leading-none">
        💬
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#ede6dd]">{t.focusTidy.chat(count)}</span>
      <button type="button" onClick={onOpen} className={`${mainBtn} bg-[#9fd4a8] text-[#14261a] hover:bg-[#b3dfba] focus-visible:outline-[#9fd4a8]`}>
        {t.focusTidy.openChat}
      </button>
      <CloseBtn label={t.focusTidy.dismiss} onClick={onClose} />
    </div>
  )
}
