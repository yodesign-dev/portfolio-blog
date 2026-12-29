'use client'

// Soạn thiệp "Mướp chúc Tết" (khung xám G1–G3, duyệt 04/12/2026; bỏ giọng đọc 08/12):
// G1 chọn 1 trong 6 nhóm → G2 một màn: câu ngẫu nhiên + ‹ Câu 3/11 › và danh sách câu, 6 theme, ô tên, "Xem lại thiệp"
// → G3 gửi đi (phương án A, 09/12/2026): thiệp lớn + dòng ký tên, một nút "Gửi thiệp" (bảng chia sẻ
//   của máy) trên điện thoại; máy tính là Zalo / Messenger / Facebook + "Chép link" (xem TetShare).
// Dùng trong ngăn 🧧 (TetSheet: nút trên thanh, ô "Gửi thiệp" của màn chào, trang mở thiệp), qua cửa "Gửi thiệp Tết" của TetHub.
// onBack: nút quay về màn chọn hai cửa. after: thẻ mời sang cửa "Xin quẻ" ở bước gửi.
import Image from 'next/image'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {trackEvent} from '@/lib/analytics'
import {useBackClose} from '../back-close'
import {readDraft, saveDraft} from './draft'
import {GROUP_EN, THEME_EN, wishText} from './en'
import {useTetLang, useTr} from './lang'
import {cardLink, cleanName, NAME_MAX} from './link'
import {TetCard} from './TetCard'
import {TetShare, type ShareChannel} from './TetShare'
import {playSfx} from './sound'
import {GroupIcon, tetFocus, tetFont, tetGhostBtn, tetGoldBtn} from './TetFrame'
import {defaultThemeFor, TET_THEMES, type TetTheme} from './themes'
import {TET_GROUPS, wishesOf, type TetGroup, type TetWish} from './wishes'

const NAME_KEY = 'chill:tet-name'
// link: đến từ nút "Gửi thiệp ngay" của thiệp nhận được (?ref=thiep&tet=1) · lixi: link ngắn /lixi
// que: link ngắn /que (ảnh Khoe quẻ) vào thẳng cửa Xin quẻ
export type TetFrom = 'welcome' | 'topbar' | 'menu' | 'link' | 'lixi' | 'que' | 'mai'

type Step = 'group' | 'compose' | 'send'

// Câu đầu tiên lấy ngẫu nhiên, sau đó khách lật từng câu bằng ‹ › hoặc mở cả danh sách
function pickWish(group: TetGroup): TetWish {
  const list = wishesOf(group)
  return list[Math.floor(Math.random() * list.length)]
}

const chip = tetFocus
// Nút quay lại: ô vuông viền vàng trên nền đỏ
const backBtn = `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f2c14e]/50 bg-black/20 text-[#fff4dc] transition hover:bg-black/30 ${tetFocus}`

// replyTo: mở từ nút "Gửi thiệp ngay" trên thiệp nhận được (tên người đã gửi), để tiêu đề thành "Gửi lại X một thiệp Tết"
export function TetComposer({
  from,
  onEnterCafe,
  titleId,
  replyTo,
  onBack,
  after,
}: {
  from: TetFrom
  onEnterCafe?: () => void
  titleId?: string
  replyTo?: string
  onBack?: () => void
  after?: ReactNode
}) {
  const lang = useTetLang()
  const tr = useTr()
  // Thiệp soạn dở (draft.ts): mở lại là vào đúng bước đang làm. Phần này chỉ dựng sau khi mở ngăn, không render trên server
  const [draft] = useState(() => readDraft(replyTo))
  const [step, setStep] = useState<Step>(draft?.step ?? 'group')
  const [group, setGroup] = useState<TetGroup | null>(draft?.wish.group ?? null)
  const [wish, setWish] = useState<TetWish | null>(draft?.wish ?? null)
  const [theme, setTheme] = useState<TetTheme>(draft?.theme ?? TET_THEMES[0])
  const [name, setName] = useState(draft?.name ?? '')
  // Đã gửi hoặc chép link: thiệp này xong, không còn là bản nháp cho tới khi sửa tiếp
  const [sent, setSent] = useState(false)
  // Mở lại thiệp dở ở bước gửi mà chưa có tên thì ô ký tên mở sẵn, như lúc bấm "Xem lại thiệp"
  const [editName, setEditName] = useState(draft ? !draft.name : false)
  const [listOpen, setListOpen] = useState(false)
  // Đã nhắc ký tên một lần: bấm gửi lần nữa thì gửi luôn
  const [nudged, setNudged] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    saveDraft(wish && !sent ? {step: step === 'send' ? 'send' : 'compose', wish, theme, name} : null, replyTo)
  }, [wish, theme, name, step, sent, replyTo])

  // Nút Back của điện thoại lùi từng bước: gửi → soạn → chọn nhóm, rồi mới đóng ngăn. Đăng ký sau một nhịp để
  // nằm trên ngăn (TetSheet): mở lại thiệp dở thì hai bên dựng cùng lúc, ngăn đăng ký sau sẽ giành mất cú Back
  const [ready, setReady] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- cần đúng một nhịp sau khi dựng
  useEffect(() => setReady(true), [])
  useBackClose(ready && step !== 'group', () => setStep(step === 'send' ? 'compose' : 'group'))

  useEffect(() => {
    if (draft?.name) return
    try {
      /* eslint-disable react-hooks/set-state-in-effect -- đọc localStorage / khả năng của máy sau khi hydrate */
      setName(cleanName(localStorage.getItem(NAME_KEY)))
    } catch {}
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [draft])

  // Đổi bước: đưa focus về tiêu đề cho trình đọc màn hình và bàn phím
  useEffect(() => {
    headRef.current?.focus({preventScroll: true})
  }, [step])

  const track = (action: 'group' | 'shuffle' | 'theme' | 'send' | 'copy' | 'share', extra: {group?: string; theme?: string; channel?: ShareChannel} = {}) =>
    trackEvent({name: 'Chill Tet', props: {action, from, ...extra}})

  const chooseGroup = (g: TetGroup) => {
    playSfx('tap')
    // Chọn lại đúng nhóm đang soạn thì giữ nguyên câu và cảnh
    if (g !== group || !wish) {
      setGroup(g)
      setWish(pickWish(g))
      setTheme(defaultThemeFor(g))
      setSent(false)
      setNudged(false)
    }
    setListOpen(false)
    setStep('compose')
    track('group', {group: g})
  }

  const typeName = (v: string) => {
    setName(Array.from(v).slice(0, NAME_MAX).join(''))
    setSent(false)
  }

  // Lật câu trong nhóm: danh sách cố định nên lùi lại được câu vừa thích
  const wishes = group ? wishesOf(group) : []
  const at = wish ? wishes.findIndex((w) => w.id === wish.id) : 0
  const chooseWish = (w: TetWish) => {
    playSfx('paper')
    setWish(w)
    setSent(false)
    track('shuffle', {group: w.group})
  }
  const turn = (by: 1 | -1) => chooseWish(wishes[(at + by + wishes.length) % wishes.length])

  const saveName = () => {
    const clean = cleanName(name)
    try {
      localStorage.setItem(NAME_KEY, clean)
    } catch {}
    setName(clean)
    return clean
  }

  const send = () => {
    if (!wish) return
    // Chưa có tên: mở sẵn ô ký tên ở bước gửi để thiệp không đi mà không biết ai gửi
    setEditName(!saveName())
    playSfx('chime')
    setStep('send')
    track('send', {group: wish.group, theme: theme.id})
  }

  const signed = cleanName(name)
  // Chưa ký tên thì chặn lần gửi đầu để nhắc, người nhận khỏi thấy một link lạ không rõ của ai
  const holdUnsigned = () => {
    if (signed || nudged) return false
    setNudged(true)
    setEditName(true)
    nameRef.current?.focus()
    return true
  }
  // Link tính theo tên đang ký: sửa tên ở bước gửi là link đổi theo (bước gửi chỉ có sau cú bấm, không chạy trên server)
  const link = step === 'send' && wish ? cardLink(window.location.origin, {wish, theme, name: signed, lang}) : ''
  const shareText =
    wish?.group === 'ca-nhom'
      ? tr(
          `${signed ? `${signed} gửi` : 'Gửi'} cả nhóm một thiệp Tết 🧧 Mỗi người mở ra một lộc khác nhau, xem ai hên nhất!`,
          `${signed ? `${signed} sent us all a Tết card` : 'A Tết card for all of us'} 🧧 Everyone opens a different fortune. Who is the luckiest?`,
        )
      : signed
        ? tr(`${signed} gửi bạn một thiệp Tết 🧧`, `${signed} sent you a Tết card 🧧`)
        : tr('Bạn có một thiệp Tết 🧧', 'A Tết card for you 🧧')

  const heading = `${tetFont.className} text-[22px] font-black leading-tight tracking-[-0.01em] text-[#fff4dc] outline-none [text-shadow:0_3px_0_#5a0c10]`

  return (
    <div className={`${tetFont.className} flex flex-col gap-5 text-[#fff4dc]`}>
      {/* Xoay ngang (lowland): hình hoặc tiêu đề bên trái, lựa chọn và nút chính bên phải */}
      {step === 'group' && (
        <div className="flex flex-col gap-5 lowland:grid lowland:items-start lowland:gap-x-5 lowland:gap-y-3 lowland:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)]">
          <div className="relative pr-20 lowland:pr-0">
            {/* Mướp cầm phong bao đứng cạnh tiêu đề */}
            <Image src="/chill/tet/muop.png" alt="" width={57} height={89} unoptimized className="absolute bottom-0 right-1 w-[62px] lowland:bottom-auto lowland:top-0 lowland:w-[36px] [image-rendering:pixelated]" />
            {onBack && (
              <button type="button" onClick={onBack} aria-label={tr('Về chọn quẻ hay thiệp', 'Back to fortune or card')} className={`${backBtn} mb-3`}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
            )}
            <p className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd877] lowland:pr-12">{tr('Tết Đinh Mùi · 2027', 'Tết 2027 · Year of the Goat')}</p>
            <h2 ref={headRef} tabIndex={-1} id={titleId} className={`mt-2 ${heading} text-[27px]`}>
              {lang === 'en' ? (
                replyTo ? (
                  <>
                    Send <span className="text-[#ffd24d]">{replyTo}</span>
                    <br />a Tết card back
                  </>
                ) : (
                  <>
                    Who is your
                    <br />
                    <span className="text-[#ffd24d]">Tết</span> card for?
                  </>
                )
              ) : replyTo ? (
                <>
                  Gửi lại <span className="text-[#ffd24d]">{replyTo}</span>
                  <br />
                  một thiệp Tết
                </>
              ) : (
                <>
                  Gửi thiệp <span className="text-[#ffd24d]">Tết</span>
                  <br />
                  cho ai?
                </>
              )}
            </h2>
            <p className="mt-2 text-sm font-medium text-[#f6c9c0]">
              {replyTo
                ? tr(`${replyTo} là gia đình, bạn bè hay đồng nghiệp? Mướp viết sẵn lời chúc hợp với từng người.`, `Is ${replyTo} family, a friend or a coworker? Mướp has a wish ready for each.`)
                : tr('Mướp viết sẵn lời chúc, bạn chỉ cần chọn người nhận.', 'Mướp has written the wishes. Just pick who it is for.')}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lowland:gap-2">
            {TET_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => chooseGroup(g.id)}
                className={`flex min-h-[88px] flex-col justify-between gap-2 lowland:min-h-[62px] lowland:flex-row lowland:items-center lowland:justify-start lowland:py-2 rounded-2xl bg-[#fff3da] px-3.5 py-3 text-left text-[#7a1218] shadow-[0_4px_0_#d9a441,0_10px_18px_-8px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[0_2px_0_#d9a441] ${chip}`}
              >
                <GroupIcon group={g.id} className="size-7 shrink-0" />
                <span className="flex flex-col">
                  <span className="text-[15px] font-extrabold">{lang === 'en' ? GROUP_EN[g.id].label : g.label}</span>
                  <span className="text-[12px] font-medium text-[#a5524a]">{lang === 'en' ? GROUP_EN[g.id].hint : g.hint}</span>
                </span>
              </button>
            ))}
          </div>
          {/* Nói trước kết quả: làm xong có link để gửi bạn bè, gửi qua đâu */}
          <p className="-mt-1 text-balance text-center text-[13px] lowland:col-span-2 font-medium leading-relaxed text-[#f6c9c0]">
            {tr('Làm xong, bạn có một link thiệp để gửi bạn bè qua', 'You get a link to share on')}{' '}
            <b className="font-bold text-[#ffe7b8]">Zalo, Messenger, Facebook, LinkedIn</b> {tr('hoặc', 'or')} <b className="font-bold text-[#ffe7b8]">email</b>.
          </p>
        </div>
      )}

      {step === 'compose' && group && wish && (
        <div className="flex flex-col gap-5 lowland:grid lowland:items-start lowland:gap-x-5 lowland:gap-y-3 lowland:grid-cols-[auto_minmax(0,1fr)] lowland:[&>*]:col-start-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStep('group')}
              aria-label={tr('Chọn lại người nhận', 'Pick someone else')}
              className={backBtn}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <h2 ref={headRef} tabIndex={-1} id={titleId} className={heading}>
              {lang === 'en' ? `A card for ${GROUP_EN[group].to}` : `Thiệp cho ${TET_GROUPS.find((g) => g.id === group)?.label.toLowerCase()}`}
            </h2>
          </div>

          {/* Thẻ đặt trên "giấy kem" viền vàng để theme đỏ (Phong bao) không chìm vào nền đỏ */}
          <div ref={cardRef} className="lowland:sticky lowland:top-0 lowland:row-start-1 lowland:row-end-7 lowland:mx-0 lowland:!col-start-1 lowland:w-[276px] lowland:[zoom:0.7] lowland:[@media(max-height:370px)]:[zoom:0.58] mx-auto w-full max-w-[276px] rounded-[14px] bg-[#fff3da] p-2 shadow-[0_5px_0_#d9a441,0_24px_50px_-20px_rgba(0,0,0,0.9)]">
            <TetCard theme={theme} wish={wish} name={cleanName(name)} still className="h-[400px] rounded-lg" />
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="mx-auto flex w-full max-w-[276px] items-stretch gap-2 lowland:max-w-none">
              <button type="button" onClick={() => turn(-1)} aria-label={tr('Câu trước', 'Previous wish')} className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tetGhostBtn}`}>
                <svg viewBox="0 0 24 24" className="size-4 text-[#ffd877]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button type="button" onClick={() => setListOpen((v) => !v)} aria-expanded={listOpen} aria-controls="tet-wishes" className={`flex h-11 min-w-0 flex-1 items-center justify-center rounded-xl px-2 text-sm ${tetGhostBtn}`}>
                {tr(`Câu ${at + 1}/${wishes.length} · Xem hết`, `Wish ${at + 1}/${wishes.length} · See all`)}
              </button>
              <button type="button" onClick={() => turn(1)} aria-label={tr('Câu sau', 'Next wish')} className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tetGhostBtn}`}>
                <svg viewBox="0 0 24 24" className="size-4 text-[#ffd877]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            {listOpen && (
              <ul id="tet-wishes" className="flex flex-col gap-1.5">
                {wishes.map((w) => (
                  <li key={w.id}>
                    <button
                      type="button"
                      aria-pressed={w.id === wish.id}
                      onClick={() => {
                        chooseWish(w)
                        setListOpen(false)
                        // Danh sách đóng lại thì đưa thiệp vừa đổi câu về giữa mắt
                        cardRef.current?.scrollIntoView({block: 'nearest'})
                      }}
                      className={`min-h-11 w-full rounded-xl border px-3.5 py-2.5 text-left text-[14px] font-medium leading-snug transition ${chip} ${w.id === wish.id ? 'border-[#ffd877] bg-[#fff3da] text-[#7a1218]' : 'border-[#f2c14e]/35 bg-black/15 text-[#fff4dc] hover:border-[#f2c14e]/80'}`}
                    >
                      {wishText(w, lang)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <fieldset>
            <legend className="mb-2 text-[13px] font-bold text-[#ffe7b8]">{tr('Cảnh thiệp', 'Scene')}</legend>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={tr('Cảnh thiệp', 'Scene')}>
              {TET_THEMES.map((t) => {
                const on = t.id === theme.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      if (!on) playSfx('tick')
                      setTheme(t)
                      setSent(false)
                      track('theme', {theme: t.id})
                    }}
                    className={`flex min-h-[58px] flex-col items-start justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[12.5px] font-bold leading-tight transition ${chip} ${on ? 'border-[#ffd877] bg-[#fff3da] text-[#7a1218] shadow-[0_3px_0_#d9a441]' : 'border-[#f2c14e]/35 bg-black/15 text-[#fff4dc] hover:border-[#f2c14e]/80'}`}
                  >
                    <span aria-hidden className="size-4 shrink-0 border border-[#5a0c10]/40" style={{background: `linear-gradient(135deg, ${t.bg} 50%, ${t.btn} 50%)`}} />
                    <span className="line-clamp-2">{lang === 'en' ? THEME_EN[t.id].name : t.name}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-bold text-[#ffe7b8]">{tr('Tên bạn (hiện ở cuối thiệp)', 'Your name (shown on the card)')}</span>
            <input
              value={name}
              onChange={(e) => typeName(e.target.value)}
              maxLength={NAME_MAX * 2}
              placeholder={tr('Ví dụ: Lan', 'For example: Lan')}
              autoComplete="given-name"
              enterKeyHint="next"
              onKeyDown={(e) => e.key === 'Enter' && send()}
              className="h-12 rounded-xl border-2 border-[#f2c14e]/60 bg-[#fff3da] px-4 text-[15px] font-semibold text-[#7a1218] placeholder:font-medium placeholder:text-[#b9796a] focus:border-[#ffd877] focus:outline-none focus:ring-2 focus:ring-[#ffd877]/50"
            />
            <span className="text-right font-mono text-[10px] text-[#f6c9c0]/80">
              {Array.from(name).length}/{NAME_MAX}
            </span>
          </label>

          <div className="lowland:sticky lowland:bottom-[calc(-1*max(1.5rem,env(safe-area-inset-bottom)))] lowland:z-10 lowland:-mt-2 lowland:bg-[linear-gradient(transparent,#76121a_25%)] lowland:pb-[max(1.25rem,env(safe-area-inset-bottom))] lowland:pt-3">
            <button type="button" onClick={send} className={`h-14 w-full rounded-[18px] text-[16px] lowland:h-12 ${tetGoldBtn}`}>
              {tr('Xem lại thiệp', 'Review card')}
            </button>
          </div>
        </div>
      )}

      {step === 'send' && wish && (
        <div className="flex flex-col gap-5 lowland:grid lowland:items-start lowland:gap-x-5 lowland:gap-y-3 lowland:grid-cols-[auto_minmax(0,1fr)] lowland:[&>*]:col-start-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStep('compose')}
              aria-label={tr('Sửa thiệp', 'Edit the card')}
              className={backBtn}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div>
              <h2 ref={headRef} tabIndex={-1} id={titleId} className={heading}>
                {tr('Thiệp đã sẵn sàng', 'Your card is ready')}
              </h2>
              <p className="text-sm font-medium text-[#f6c9c0]">{tr('Xem lại tên rồi gửi cho bạn bè nhé.', 'Check your name, then send it.')}</p>
            </div>
          </div>

          <div className="lowland:sticky lowland:top-0 lowland:row-start-1 lowland:row-end-8 lowland:mx-0 lowland:!col-start-1 lowland:w-[236px] lowland:[zoom:0.85] lowland:[@media(max-height:370px)]:[zoom:0.7] mx-auto w-full max-w-[236px] rounded-[12px] bg-[#fff3da] p-1.5 shadow-[0_4px_0_#d9a441,0_20px_40px_-18px_rgba(0,0,0,0.9)]">
            <TetCard theme={theme} wish={wish} name={signed} still className="h-[330px] rounded-md" />
          </div>

          {/* Ký tên: thẻ có tên thì gọn một dòng "Sửa"; chưa có tên thì mở sẵn ô nhập */}
          {signed && !editName ? (
            <div className="-mt-1 flex items-center justify-between gap-3 rounded-xl border border-[#f2c14e]/45 bg-black/20 py-1 pl-3.5 pr-1">
              <p className="min-w-0 truncate text-[14px] font-medium text-[#f6c9c0]">
                {tr('Ký tên', 'Signed')}: <b className="font-extrabold text-[#fff4dc]">{signed}</b>
              </p>
              <button type="button" onClick={() => setEditName(true)} className={`flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-bold text-[#ffd877] hover:bg-black/20 ${chip}`}>
                <svg viewBox="0 0 24 24" aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                </svg>
                {tr('Sửa', 'Edit')}
              </button>
            </div>
          ) : (
            <label className="-mt-1 flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#ffe7b8]">{tr('Ký tên', 'Your name')} {!signed && <span className="font-medium text-[#f6c9c0]">· {tr('để bạn bè biết thiệp của ai', 'so they know who it is from')}</span>}</span>
              <input
                ref={nameRef}
                value={name}
                onChange={(e) => typeName(e.target.value)}
                // Rời ô chỉ lưu tên, không thu ô lại: ô co lúc đang chạm nút Gửi thì nút chạy chỗ khác, cú chạm bị hụt
                onBlur={() => saveName()}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.currentTarget.blur()
                  if (signed) setEditName(false)
                }}
                aria-describedby={nudged && !signed && !sent ? 'tet-name-nudge' : undefined}
                autoFocus={editName && !!signed}
                maxLength={NAME_MAX * 2}
                placeholder={tr('Tên bạn, ví dụ: Lan', 'For example: Lan')}
                autoComplete="given-name"
                enterKeyHint="done"
                className="h-12 rounded-xl border-2 border-[#ffd877] bg-[#fff3da] px-4 text-[15px] font-semibold text-[#7a1218] placeholder:font-medium placeholder:text-[#b9796a] focus:outline-none focus:ring-2 focus:ring-[#ffd877]/50"
              />
              {nudged && !signed && !sent && (
                <span id="tet-name-nudge" role="alert" className="text-[13px] font-bold leading-snug text-[#ffd877]">
                  {tr('Thiệp chưa có tên, người nhận sẽ không biết của ai. Bấm lần nữa để gửi luôn.', "No name yet, so they won't know who sent it. Tap again to send anyway.")}
                </span>
              )}
            </label>
          )}

          <TetShare
            hold={holdUnsigned}
            link={link}
            text={shareText}
            onShare={(channel) => {
              saveName()
              if (channel === 'copy') track('copy', {group: wish.group, theme: theme.id})
              else track('share', {group: wish.group, theme: theme.id, channel})
            }}
            onSent={() => setSent(true)}
            onAnother={() => {
              // Thiệp cho người khác là thiệp mới: câu và cảnh chọn lại từ đầu, tên vẫn giữ
              setGroup(null)
              setWish(null)
              setSent(false)
              setNudged(false)
              setStep('group')
            }}
          />
          <p className="-mt-2 text-center text-[12px] font-medium text-[#f6c9c0]">{tr('Bạn bè bấm link là mở thiệp, không cần cài app hay đăng nhập.', 'One tap on the link opens the card. No app, no sign-in.')}</p>
          {after}
          {onEnterCafe && (
            <button type="button" onClick={onEnterCafe} className={`-mt-1 self-center rounded-md px-1 py-2 text-sm font-bold text-[#ffd877] underline-offset-4 hover:underline ${chip}`}>
              {tr('Vào quán nghe nhạc →', 'Just the café and the music →')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
