'use client'

// Soạn thiệp "Mướp chúc Tết" (khung xám G1–G3, duyệt 04/12/2026; bỏ giọng đọc 08/12):
// G1 chọn 1 trong 5 nhóm → G2 một màn: câu ngẫu nhiên + "Đổi câu", 6 theme, ô tên, "Gửi thiệp"
// → G3 gửi đi: "Sao chép link" là nút chính, kèm bảng chia sẻ của máy (Zalo, Messenger…) và Facebook.
// Dùng ở 2 chỗ: tab "Mướp chúc Tết" trên màn chào và ngăn 🧧 trong quán (TetSheet).
import Image from 'next/image'
import {useEffect, useRef, useState} from 'react'
import {trackEvent} from '@/lib/analytics'
import {cardLink, cleanName, NAME_MAX} from './link'
import {TetCard} from './TetCard'
import {GroupIcon, tetFocus, tetFont, tetGhostBtn, tetGoldBtn} from './TetFrame'
import {defaultThemeFor, TET_THEMES, type TetTheme} from './themes'
import {TET_GROUPS, wishesOf, type TetGroup, type TetWish} from './wishes'

const NAME_KEY = 'chill:tet-name'
export type TetFrom = 'welcome' | 'topbar' | 'menu' | 'link'

type Step = 'group' | 'compose' | 'send'

function pickWish(group: TetGroup, not?: TetWish): TetWish {
  const list = wishesOf(group).filter((w) => w.id !== not?.id)
  return list[Math.floor(Math.random() * list.length)]
}

const chip = tetFocus
// Nút quay lại: ô vuông viền vàng trên nền đỏ
const backBtn = `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f2c14e]/50 bg-black/20 text-[#fff4dc] transition hover:bg-black/30 ${tetFocus}`

export function TetComposer({from, onEnterCafe, titleId}: {from: TetFrom; onEnterCafe?: () => void; titleId?: string}) {
  const [step, setStep] = useState<Step>('group')
  const [group, setGroup] = useState<TetGroup | null>(null)
  const [wish, setWish] = useState<TetWish | null>(null)
  const [theme, setTheme] = useState<TetTheme>(TET_THEMES[0])
  const [name, setName] = useState('')
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const headRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    try {
      /* eslint-disable react-hooks/set-state-in-effect -- đọc localStorage / khả năng của máy sau khi hydrate */
      setName(cleanName(localStorage.getItem(NAME_KEY)))
    } catch {}
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  // Đổi bước: đưa focus về tiêu đề cho trình đọc màn hình và bàn phím
  useEffect(() => {
    headRef.current?.focus({preventScroll: true})
  }, [step])

  const track = (action: 'group' | 'shuffle' | 'theme' | 'send' | 'copy' | 'share' | 'facebook', extra: {group?: string; theme?: string} = {}) =>
    trackEvent({name: 'Chill Tet', props: {action, from, ...extra}})

  const chooseGroup = (g: TetGroup) => {
    setGroup(g)
    setWish(pickWish(g))
    setTheme(defaultThemeFor(g))
    setStep('compose')
    track('group', {group: g})
  }

  const send = () => {
    if (!wish) return
    const clean = cleanName(name)
    try {
      localStorage.setItem(NAME_KEY, clean)
    } catch {}
    setName(clean)
    setLink(cardLink(window.location.origin, {wish, theme, name: clean}))
    setCopied(false)
    setStep('send')
    track('send', {group: wish.group, theme: theme.id})
  }

  const shareText = cleanName(name) ? `${cleanName(name)} gửi bạn một thiệp Tết 🧧` : 'Bạn có một thiệp Tết 🧧'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      // Trình duyệt chặn clipboard (một số trình duyệt trong app): chọn sẵn ô link để khách tự sao chép
      document.getElementById('tet-link')?.focus()
      ;(document.getElementById('tet-link') as HTMLInputElement | null)?.select()
      return
    }
    setCopied(true)
    track('copy', {group: wish?.group, theme: theme.id})
    window.setTimeout(() => setCopied(false), 2000)
  }

  const share = async () => {
    try {
      await navigator.share({title: 'Mướp chúc Tết', text: shareText, url: link})
      track('share', {group: wish?.group, theme: theme.id})
    } catch {
      // Khách đóng bảng chia sẻ: không làm gì
    }
  }

  const heading = `${tetFont.className} text-[22px] font-black leading-tight tracking-[-0.01em] text-[#fff4dc] outline-none [text-shadow:0_3px_0_#5a0c10]`

  return (
    <div className={`${tetFont.className} flex flex-col gap-5 text-[#fff4dc]`}>
      {step === 'group' && (
        <>
          <div className="relative pr-20">
            {/* Mướp cầm phong bao đứng cạnh tiêu đề */}
            <Image src="/chill/tet/muop.png" alt="" width={57} height={89} unoptimized className="absolute bottom-0 right-1 w-[62px] [image-rendering:pixelated]" />
            <p className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd877]">Tết Đinh Mùi · 2027</p>
            <h2 ref={headRef} tabIndex={-1} id={titleId} className={`mt-2 ${heading} text-[27px]`}>
              Gửi thiệp <span className="text-[#ffd24d]">Tết</span>
              <br />
              cho ai?
            </h2>
            <p className="mt-2 text-sm font-medium text-[#f6c9c0]">Mướp viết sẵn lời chúc, bạn chỉ cần chọn người nhận.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {TET_GROUPS.map((g, i) => (
              <button
                key={g.id}
                type="button"
                onClick={() => chooseGroup(g.id)}
                className={`flex rounded-2xl bg-[#fff3da] px-3.5 py-3 text-left text-[#7a1218] shadow-[0_4px_0_#d9a441,0_10px_18px_-8px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[0_2px_0_#d9a441] ${chip} ${
                  i === TET_GROUPS.length - 1 ? 'col-span-2 min-h-16 flex-row items-center gap-3' : 'min-h-[100px] flex-col justify-between gap-2'
                }`}
              >
                <GroupIcon group={g.id} className="size-7 shrink-0" />
                <span className="flex flex-col">
                  <span className="text-[15px] font-extrabold">{g.label}</span>
                  <span className="text-[12px] font-medium text-[#a5524a]">{g.hint}</span>
                </span>
              </button>
            ))}
          </div>
          {/* Nói trước kết quả: làm xong có link để gửi bạn bè, gửi qua đâu */}
          <p className="-mt-1 text-balance text-center text-[13px] font-medium leading-relaxed text-[#f6c9c0]">
            Làm xong, bạn có một link thiệp để gửi bạn bè qua{' '}
            <b className="font-bold text-[#ffe7b8]">Zalo, Messenger, Facebook, LinkedIn</b> hoặc <b className="font-bold text-[#ffe7b8]">email</b>.
          </p>
        </>
      )}

      {step === 'compose' && group && wish && (
        <>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStep('group')}
              aria-label="Chọn lại người nhận"
              className={backBtn}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <h2 ref={headRef} tabIndex={-1} id={titleId} className={heading}>
              Thiệp cho {TET_GROUPS.find((g) => g.id === group)?.label.toLowerCase()}
            </h2>
          </div>

          {/* Thẻ đặt trên "giấy kem" viền vàng để theme đỏ (Phong bao) không chìm vào nền đỏ */}
          <div className="mx-auto w-full max-w-[276px] rounded-[14px] bg-[#fff3da] p-2 shadow-[0_5px_0_#d9a441,0_24px_50px_-20px_rgba(0,0,0,0.9)]">
            <TetCard theme={theme} wish={wish} name={cleanName(name)} still className="h-[400px] rounded-lg" />
          </div>

          <button
            type="button"
            onClick={() => {
              setWish(pickWish(group, wish))
              track('shuffle', {group})
            }}
            className={`mx-auto flex h-11 items-center gap-2 rounded-xl px-4 text-sm ${tetGhostBtn}`}
          >
            <svg viewBox="0 0 24 24" className="size-4 text-[#ffd877]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
            </svg>
            Đổi câu
          </button>

          <fieldset>
            <legend className="mb-2 text-[13px] font-bold text-[#ffe7b8]">Cảnh thiệp</legend>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Cảnh thiệp">
              {TET_THEMES.map((t) => {
                const on = t.id === theme.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      setTheme(t)
                      track('theme', {theme: t.id})
                    }}
                    className={`flex min-h-[58px] flex-col items-start justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[12.5px] font-bold leading-tight transition ${chip} ${on ? 'border-[#ffd877] bg-[#fff3da] text-[#7a1218] shadow-[0_3px_0_#d9a441]' : 'border-[#f2c14e]/35 bg-black/15 text-[#fff4dc] hover:border-[#f2c14e]/80'}`}
                  >
                    <span aria-hidden className="size-4 shrink-0 border border-[#5a0c10]/40" style={{background: `linear-gradient(135deg, ${t.bg} 50%, ${t.btn} 50%)`}} />
                    <span className="line-clamp-2">{t.name}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-bold text-[#ffe7b8]">Tên bạn (hiện ở cuối thiệp)</span>
            <input
              value={name}
              onChange={(e) => setName(Array.from(e.target.value).slice(0, NAME_MAX).join(''))}
              maxLength={NAME_MAX * 2}
              placeholder="Ví dụ: Lan"
              autoComplete="given-name"
              enterKeyHint="send"
              onKeyDown={(e) => e.key === 'Enter' && send()}
              className="h-12 rounded-xl border-2 border-[#f2c14e]/60 bg-[#fff3da] px-4 text-[15px] font-semibold text-[#7a1218] placeholder:font-medium placeholder:text-[#b9796a] focus:border-[#ffd877] focus:outline-none focus:ring-2 focus:ring-[#ffd877]/50"
            />
            <span className="text-right font-mono text-[10px] text-[#f6c9c0]/80">
              {Array.from(name).length}/{NAME_MAX}
            </span>
          </label>

          <button
            type="button"
            onClick={send}
            className={`h-14 rounded-[18px] text-[16px] ${tetGoldBtn}`}
          >
            Gửi thiệp
          </button>
        </>
      )}

      {step === 'send' && wish && (
        <>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStep('compose')}
              aria-label="Sửa thiệp"
              className={backBtn}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div>
              <h2 ref={headRef} tabIndex={-1} id={titleId} className={heading}>
                Thiệp đã sẵn sàng
              </h2>
              <p className="text-sm font-medium text-[#f6c9c0]">Còn một bước: gửi link này cho bạn bè.</p>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[214px] rounded-[12px] bg-[#fff3da] p-1.5 shadow-[0_4px_0_#d9a441,0_20px_40px_-18px_rgba(0,0,0,0.9)]">
            <TetCard theme={theme} wish={wish} name={cleanName(name)} still className="h-[300px] rounded-md" />
          </div>

          {/* Hướng dẫn gửi theo từng bước: khách lớn tuổi không quen "chia sẻ link" vẫn làm theo được */}
          <div id="tet-link-hint" className="rounded-xl border border-[#f2c14e]/35 bg-black/20 px-4 py-3.5 text-[13.5px] leading-relaxed">
            <p className="font-extrabold text-[#ffd877]">Cách gửi thiệp cho bạn bè</p>
            <ol className="mt-1.5 flex flex-col gap-1.5 text-[#fff4dc]">
              <li className="flex gap-2">
                <span aria-hidden className="font-extrabold text-[#ffd877]">1.</span>
                <span>
                  Bấm nút <b className="font-extrabold">Sao chép link</b> ở dưới.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden className="font-extrabold text-[#ffd877]">2.</span>
                <span>
                  Mở <b className="font-extrabold">Zalo, Messenger, Facebook, LinkedIn</b> hoặc <b className="font-extrabold">email</b>, dán link vào tin nhắn rồi gửi cho bạn bè.
                </span>
              </li>
            </ol>
            <p className="mt-2 text-[12.5px] text-[#f6c9c0]">Bạn bè bấm vào link là thấy thiệp, không cần cài app hay đăng nhập.</p>
          </div>
          <input
            id="tet-link"
            readOnly
            value={link}
            aria-label="Link thiệp"
            aria-describedby="tet-link-hint"
            onFocus={(e) => e.currentTarget.select()}
            className="h-11 truncate rounded-xl border border-[#f2c14e]/45 bg-black/25 px-3 font-mono text-[12px] text-[#ffe7b8] focus:border-[#ffd877] focus:outline-none"
          />
          <button
            type="button"
            onClick={copy}
            className={`h-14 rounded-[18px] text-[16px] ${tetGoldBtn}`}
          >
            <span aria-live="polite">{copied ? 'Đã sao chép ✓' : 'Sao chép link'}</span>
          </button>
          <div className={`grid gap-2.5 ${canShare ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {canShare && (
              <button type="button" onClick={share} className={`h-12 rounded-xl text-sm ${tetGhostBtn}`}>
                Gửi qua Zalo, Messenger…
              </button>
            )}
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('facebook', {group: wish.group, theme: theme.id})}
              className={`flex h-12 items-center justify-center rounded-xl text-sm ${tetGhostBtn}`}
            >
              Đăng lên Facebook
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm">
            <button type="button" onClick={() => setStep('group')} className={`rounded-md px-1 py-2 text-[#ffe7b8] underline-offset-4 hover:underline ${chip}`}>
              Làm thiệp khác
            </button>
            {onEnterCafe && (
              <button type="button" onClick={onEnterCafe} className={`rounded-md px-1 py-2 font-bold text-[#ffd877] underline-offset-4 hover:underline ${chip}`}>
                Vào quán nghe nhạc →
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
