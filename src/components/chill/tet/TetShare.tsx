'use client'

// Khối gửi thiệp ở bước "Thiệp đã sẵn sàng" (phương án A + hướng dẫn của B, duyệt 09/12/2026):
// - Điện thoại có bảng chia sẻ của máy: MỘT nút chính "Gửi thiệp" → bảng chia sẻ (Zalo, Messenger
//   thường nằm đầu vì máy xếp theo app hay dùng). Phụ: "Chép link", "Gửi cho người khác".
// - Máy tính (hoặc trình duyệt trong app không có bảng chia sẻ): ô lớn Zalo / Messenger / "Khác"
//   (bấm "Khác" mở Facebook · WhatsApp · Telegram · LinkedIn · Email, duyệt 09/12), "Chép link" là nút chính.
//   Bấm xong mới hiện hướng dẫn đúng việc cần làm tiếp (vd. Zalo: chọn người nhận rồi ⌘V để dán).
// Zalo, Messenger: web không điền sẵn tin nhắn được (Zalo cần Official Account, Messenger cần app_id),
// nên luôn chép link trước rồi mở Zalo Web / messenger.com.
// window.open phải gọi ngay trong cú bấm (không đứng sau await) kẻo Safari chặn cửa sổ mới.
import {useState, type ReactNode} from 'react'
import {useTr} from './lang'
import {SOCIAL_PATHS} from './socialIcons'
import {tetFocus, tetGhostBtn, tetGoldBtn} from './TetFrame'

export type ShareChannel = 'native' | 'copy' | 'zalo' | 'messenger' | 'facebook' | 'whatsapp' | 'telegram' | 'linkedin' | 'email'

type Guide = {channel: ShareChannel; ok: boolean}

function Logo({path, className = 'size-6'}: {path: string; className?: string}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`${className} fill-white`}>
      <path d={path} />
    </svg>
  )
}

const MAIL_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="#b3262c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
)

// Ô app lớn (Zalo, Messenger, Khác)
const TILE = `group flex h-[86px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border bg-black/20 transition hover:bg-black/30 ${tetFocus}`
const TILE_ICON = 'flex size-10 items-center justify-center rounded-xl shadow-[0_3px_0_rgba(0,0,0,0.35)] transition'

const NAMES: Partial<Record<ShareChannel, string>> = {zalo: 'Zalo', messenger: 'Messenger', facebook: 'Facebook', whatsapp: 'WhatsApp', telegram: 'Telegram', linkedin: 'LinkedIn'}

// Khả năng của máy: khối này chỉ hiện sau khi khách bấm "Gửi thiệp" (không render trên server),
// nên đọc thẳng lúc khởi tạo để điện thoại không nháy bố cục máy tính một khung hình
function detect() {
  if (typeof window === 'undefined') return {native: false, touch: false, mac: false}
  const touch = window.matchMedia('(pointer: coarse)').matches
  return {
    touch,
    native: touch && typeof navigator.share === 'function',
    mac: /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
  }
}

export function TetShare({
  hold,
  link,
  text,
  onShare,
  onSent,
  onAnother,
}: {
  // Trả về true: khoan gửi (chưa ký tên, nhắc một lần), không mở app, không chép link
  hold: () => boolean
  link: string
  text: string
  onShare: (channel: ShareChannel) => void
  // Link đã rời tay khách: bảng chia sẻ báo xong, hoặc đã chép được link
  onSent: () => void
  onAnother: () => void
}) {
  const tr = useTr()
  const [{native, touch, mac}] = useState(detect)
  const [guide, setGuide] = useState<Guide | null>(null)
  const [more, setMore] = useState(false)

  // Chép link (không chờ trước khi mở cửa sổ): báo lại nếu trình duyệt chặn clipboard
  const copyThen = (channel: ShareChannel) => {
    setGuide({channel, ok: true})
    const p = navigator.clipboard?.writeText(link)
    if (!p) return setGuide({channel, ok: false})
    p.then(onSent, () => setGuide({channel, ok: false}))
  }
  const open = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')
  const go = (channel: ShareChannel, run: () => void) => {
    if (hold()) return
    run()
    onShare(channel)
  }

  const u = encodeURIComponent(link)
  const msg = encodeURIComponent(`${text} ${link}`)
  const paste = mac ? '⌘V' : 'Ctrl+V'

  const chat = (channel: 'zalo' | 'messenger') => () => {
    copyThen(channel)
    // Điện thoại không có bảng chia sẻ (thường là trình duyệt trong app): chỉ chép, khách tự quay lại khung chat
    if (!touch) open(channel === 'zalo' ? 'https://chat.zalo.me/' : 'https://www.messenger.com/')
  }
  const runs: Record<Exclude<ShareChannel, 'native'>, () => void> = {
    copy: () => copyThen('copy'),
    zalo: chat('zalo'),
    messenger: chat('messenger'),
    facebook: () => {
      open(`https://www.facebook.com/sharer/sharer.php?u=${u}`)
      copyThen('facebook')
    },
    whatsapp: () => {
      open(`https://wa.me/?text=${msg}`)
      copyThen('whatsapp')
    },
    telegram: () => {
      open(`https://t.me/share/url?url=${u}&text=${encodeURIComponent(text)}`)
      copyThen('telegram')
    },
    linkedin: () => {
      open(`https://www.linkedin.com/sharing/share-offsite/?url=${u}`)
      copyThen('linkedin')
    },
    email: () => {
      copyThen('email')
      // mailto mở app thư của máy ngay trong tab này (không mở cửa sổ mới)
      window.location.assign(`mailto:?subject=${encodeURIComponent(tr('Thiệp Tết cho bạn 🧧', 'A Tết card for you 🧧'))}&body=${encodeURIComponent(`${text}\n\n${tr('Mở thiệp', 'Open the card')}: ${link}`)}`)
    },
  }

  const nativeShare = () => {
    setGuide(null)
    void navigator.share({title: tr('Mướp chúc Tết', 'Happy Tết from Mướp'), text, url: link}).then(
      () => {
        setGuide({channel: 'native', ok: true})
        onSent()
      },
      () => {}, // khách đóng bảng chia sẻ: chưa gửi, không báo gì
    )
  }

  // Hướng dẫn sau khi bấm: nói đúng bước tiếp theo của app vừa chọn
  const guideText = (g: Guide): ReactNode => {
    const name = NAMES[g.channel]
    if (g.channel === 'zalo' || g.channel === 'messenger')
      return touch ? (
        tr(
          <>Mở {name}, vào khung chat với người nhận, giữ ngón tay ở ô nhập tin rồi chọn <b>Dán</b>.</>,
          <>Open {name}, go to your chat, hold your finger on the message box and choose <b>Paste</b>.</>,
        )
      ) : (
        <>
          {tr(<>{name} vừa mở ở tab mới. Chọn người nhận, bấm vào ô nhập tin rồi nhấn</>, <>{name} just opened in a new tab. Pick a person, click the message box and press</>)} <kbd className="rounded border border-[#f2c14e]/60 bg-black/25 px-1 font-sans text-[11.5px]">{paste}</kbd> {tr('để dán và gửi.', 'to paste, then send.')}
        </>
      )
    if (g.channel === 'facebook') return tr('Facebook mở ở tab mới với link thiệp điền sẵn. Viết vài chữ chúc rồi đăng nhé.', 'Facebook opened in a new tab with your card link filled in. Add a few words and post.')
    if (g.channel === 'email') return tr('Đang mở app thư, link thiệp đã nằm sẵn trong thư. Chỉ cần điền người nhận.', 'Opening your mail app with the card link inside. Just add who it is for.')
    if (name) return tr(`${name} mở ở tab mới, link thiệp đã điền sẵn.`, `${name} opened in a new tab with your card link filled in.`)
    return touch
      ? tr(<>Mở app chat, giữ ngón tay ở ô nhập tin rồi chọn <b>Dán</b>.</>, <>Open your chat app, hold your finger on the message box and choose <b>Paste</b>.</>)
      : tr(`Dán vào tin nhắn hay email bất kỳ (${paste}) để gửi.`, `Paste it into any message or email (${paste}).`)
  }

  const another = (
    <button type="button" onClick={onAnother} className={`flex h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-[14px] ${tetGhostBtn}`}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-4 text-[#ffd877]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
      {tr('Gửi người khác', 'Send another')}
    </button>
  )
  const copyBtn = (primary: boolean) => (
    <button
      type="button"
      onClick={() => go('copy', runs.copy)}
      className={`flex h-12 items-center justify-center gap-2 rounded-xl px-3 text-[14px] ${primary ? tetGoldBtn : tetGhostBtn}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden className={`size-4 ${primary ? '' : 'text-[#ffd877]'}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
      {guide?.channel === 'copy' && guide.ok ? tr('Đã chép ✓', 'Copied ✓') : tr('Chép link', 'Copy link')}
    </button>
  )

  return (
    <div className="flex flex-col gap-3">
      {native ? (
        <button type="button" onClick={() => go('native', nativeShare)} className={`flex h-14 items-center justify-center gap-2 rounded-[18px] text-[17px] ${tetGoldBtn}`}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
          {tr('Gửi thiệp', 'Send card')}
        </button>
      ) : (
        <>
          {/* Hiện sẵn 2 app chúc Tết phổ biến nhất; app khác gom vào ô "Khác" để màn gọn */}
          <ul className="grid grid-cols-3 gap-2" aria-label={tr('Gửi qua', 'Send with')}>
            {(
              [
                ['zalo', '#0068FF', <Logo key="z" path={SOCIAL_PATHS.zalo} />],
                ['messenger', 'linear-gradient(45deg,#0866FF 10%,#A033FF 60%,#FF5C87)', <Logo key="m" path={SOCIAL_PATHS.messenger} />],
              ] as const
            ).map(([id, bg, icon]) => (
              <li key={id}>
                <button type="button" onClick={() => go(id, runs[id])} aria-pressed={guide?.channel === id} className={`${TILE} ${guide?.channel === id ? 'border-[#ffd877]' : 'border-[#f2c14e]/35 hover:border-[#f2c14e]/80'}`}>
                  <span className={`${TILE_ICON} group-active:translate-y-[2px]`} style={{background: bg}}>
                    {icon}
                  </span>
                  <span className="text-[13px] font-bold text-[#fff4dc]">{NAMES[id]}</span>
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => setMore((v) => !v)}
                aria-expanded={more}
                aria-controls="tet-share-more"
                className={`${TILE} ${more ? 'border-[#ffd877] bg-black/30' : 'border-[#f2c14e]/35 hover:border-[#f2c14e]/80'}`}
              >
                <span className={`${TILE_ICON} bg-[linear-gradient(#ffd877,#e9a93a)]`}>
                  <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="#5a1206">
                    <circle cx="5" cy="12" r="2.2" />
                    <circle cx="12" cy="12" r="2.2" />
                    <circle cx="19" cy="12" r="2.2" />
                  </svg>
                </span>
                <span className="flex items-center gap-1 text-[13px] font-bold text-[#fff4dc]">
                  {tr('Khác', 'More')}
                  <svg viewBox="0 0 24 24" aria-hidden className={`size-3.5 text-[#ffd877] transition-transform ${more ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>
            </li>
          </ul>
          {more && (
            <ul id="tet-share-more" className="grid grid-cols-5 gap-1 rounded-2xl border border-[#f2c14e]/35 bg-black/20 px-1.5 py-2.5" aria-label={tr('App khác', 'More apps')}>
              {(
                [
                  ['facebook', '#0866FF', <Logo key="f" path={SOCIAL_PATHS.facebook} className="size-5" />],
                  ['whatsapp', '#25D366', <Logo key="w" path={SOCIAL_PATHS.whatsapp} className="size-5" />],
                  ['telegram', '#26A5E4', <Logo key="t" path={SOCIAL_PATHS.telegram} className="size-5" />],
                  ['linkedin', '#0A66C2', <span key="l" className="font-sans text-[16px] font-black leading-none text-white">in</span>],
                  ['email', '#fff3da', MAIL_ICON],
                ] as const
              ).map(([id, bg, icon]) => (
                <li key={id}>
                  <button type="button" onClick={() => go(id, runs[id])} className={`group flex w-full flex-col items-center gap-1.5 rounded-xl py-1 ${tetFocus}`}>
                    <span className={`flex size-11 items-center justify-center rounded-xl shadow-[0_3px_0_rgba(0,0,0,0.35)] transition group-hover:-translate-y-0.5 group-active:translate-y-[2px] ${guide?.channel === id ? 'ring-2 ring-[#ffd877] ring-offset-2 ring-offset-[#7d1318]' : ''}`} style={{background: bg}}>
                      {icon}
                    </span>
                    <span className="text-[11px] font-bold text-[#fff4dc]">{id === 'email' ? 'Email' : NAMES[id]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Hướng dẫn hiện SAU cú bấm, ở ngay dưới nút vừa bấm; giữ nguyên tới lần bấm sau */}
      <div aria-live="polite">
        {guide && (
          <div className="rounded-2xl border border-[#ffd877]/70 bg-[#fff3da]/10 px-3.5 py-3 text-[13px] leading-relaxed text-[#fff4dc]">
            {guide.channel === 'native' ? (
              // Web chỉ biết thiệp đã sang app khách chọn, không biết khách có bấm gửi trong đó không
              <p className="font-extrabold text-[#ffd877]">{tr('✓ Đã chuyển thiệp sang app bạn chọn', '✓ Card handed to the app you picked')}</p>
            ) : guide.ok ? (
              <>
                <p className="font-extrabold text-[#ffd877]">{tr('✓ Đã chép link thiệp', '✓ Card link copied')}</p>
                <p className="mt-0.5 font-medium">{guideText(guide)}</p>
                {!touch && (guide.channel === 'zalo' || guide.channel === 'messenger') && (
                  <button type="button" onClick={() => go(guide.channel, runs[guide.channel as 'zalo' | 'messenger'])} className={`mt-2 h-9 rounded-lg px-3 text-[12.5px] ${tetGhostBtn}`}>
                    {tr('Mở lại', 'Open again:')} {NAMES[guide.channel]}
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="font-extrabold text-[#ffd877]">{tr('Máy không cho chép tự động', 'Your device blocked the copy')}</p>
                <p className="mt-0.5 font-medium">{touch
                    ? tr('Giữ ngón tay vào link dưới đây để chép:', 'Hold your finger on the link below to copy it:')
                    : tr(`Link đã được chọn sẵn, nhấn ${mac ? '⌘C' : 'Ctrl+C'} để chép:`, `The link is selected. Press ${mac ? '⌘C' : 'Ctrl+C'} to copy:`)}</p>
                <input
                  readOnly
                  autoFocus
                  value={link}
                  aria-label={tr('Link thiệp', 'Card link')}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-2 h-10 w-full rounded-lg border border-[#f2c14e]/45 bg-black/25 px-3 font-mono text-[12px] text-[#ffe7b8] focus:border-[#ffd877] focus:outline-none"
                />
              </>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {copyBtn(!native)}
        {another}
      </div>
    </div>
  )
}
