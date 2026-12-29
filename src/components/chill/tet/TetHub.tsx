'use client'

// "Mướp chúc Tết" hai cửa ngang hàng (phương án A, duyệt 09/12/2026):
//   Cửa "Xin quẻ đầu năm" (TetQue): thầy Mướp gieo quẻ của chính mình → xong mời "Gửi thiệp cho bạn bè".
//   Cửa "Gửi thiệp Tết" (TetComposer): soạn, gửi → bước gửi mời "Còn bạn thì sao? Xin quẻ".
// Màn chọn hai cửa chỉ hiện khi vào chung chung (tab màn chào, nút 🧧, Thực đơn). Link riêng vào thẳng một cửa:
// /lixi → cửa thiệp, /que (ảnh Khoe quẻ) → cửa quẻ. Mời chéo là thẻ nằm sẵn trong màn, không bật popup.
// Quẻ của mình tách khỏi quẻ trong thiệp nhận được (khoá SELF_QUE trong TetFortune), chỉ nằm trên máy này.
import dynamic from 'next/dynamic'
import Image from 'next/image'
import {useEffect, useRef, useState} from 'react'
import {trackEvent} from '@/lib/analytics'
import {readDraft} from './draft'
import {useTetLang, useTr} from './lang'
import {LOCS, readSelfQue, SELF_QUE, tierLabel} from './loc'
import {TetComposer, type TetFrom} from './TetComposer'
import {MuopThay, tetFocus, tetFont, tetGoldBtn} from './TetFrame'

// Nghi lễ gieo quẻ (âm thanh, 3 dáng thầy Mướp, tờ giấy) chỉ tải khi mở cửa "Xin quẻ": quán không phải gánh
const TetFortune = dynamic(() => import('./TetFortune').then((m) => m.TetFortune), {ssr: false})

export type TetDoor = 'hub' | 'thiep' | 'que'

const heading = `${tetFont.className} text-balance text-[22px] font-black leading-tight tracking-[-0.01em] text-[#fff4dc] outline-none [text-shadow:0_3px_0_#5a0c10]`
const eyebrow = 'text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd877]'
const backBtn = `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f2c14e]/50 bg-black/20 text-[#fff4dc] transition hover:bg-black/30 ${tetFocus}`
const cream = 'rounded-2xl bg-[#fff3da] text-[#7a1218] shadow-[0_4px_0_#d9a441,0_10px_18px_-8px_rgba(0,0,0,0.65)]'
// Nút phụ trên giấy kem: viền đỏ, không tranh với nút vàng chính
const paperBtn = `flex min-h-11 items-center justify-center rounded-xl border-2 border-[#b3262c] px-4 text-[14px] font-extrabold text-[#b3262c] transition hover:bg-[#b3262c]/10 ${tetFocus}`

function Back({onClick, label}: {onClick: () => void; label: string}) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={backBtn}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-[#b3262c]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

function CafeLink({onClick}: {onClick: () => void}) {
  const tr = useTr()
  return (
    <button type="button" onClick={onClick} className={`-mt-1 self-center rounded-md px-1 py-2 text-sm font-bold text-[#ffd877] underline-offset-4 hover:underline ${tetFocus}`}>
      {tr('Vào quán nghe nhạc →', 'Just the café and the music →')}
    </button>
  )
}

// Quẻ của mình đã gieo chưa: đọc localStorage sau khi hydrate (màn chào có thể dựng sẵn ở máy chủ)
function useSelfQue(): [number | null, (i: number | null) => void] {
  const [que, setQue] = useState<number | null>(null)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
    setQue(readSelfQue())
  }, [])
  return [que, setQue]
}

function Pick({titleId, onPick, onEnterCafe}: {titleId?: string; onPick: (d: 'thiep' | 'que') => void; onEnterCafe?: () => void}) {
  const headRef = useRef<HTMLHeadingElement>(null)
  const tr = useTr()
  const [que] = useSelfQue()
  const drawn = que !== null
  // Màn này chỉ dựng sau khi mở ngăn nên đọc thẳng được bản nháp
  const [dangDo] = useState(() => readDraft() !== null)
  useEffect(() => headRef.current?.focus({preventScroll: true}), [])
  const door = `flex min-h-[96px] items-center gap-3.5 px-4 py-3 text-left transition hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[0_2px_0_#d9a441] ${cream} ${tetFocus}`
  return (
    <>
      <div>
        <p className={eyebrow}>{tr('Tết Đinh Mùi · 2027', 'Tết 2027 · Year of the Goat')}</p>
        <h2 ref={headRef} tabIndex={-1} id={titleId} className={`mt-2 ${heading} text-[27px]`}>
          {tr('Đầu năm, bạn muốn…', 'New year! Would you like to…')}
        </h2>
      </div>
      <div className="flex flex-col gap-3 lowland:grid lowland:grid-cols-2">
        <button type="button" onClick={() => onPick('que')} className={door}>
          <MuopThay className="w-[46px] shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[17px] font-black">{tr('Xin quẻ đầu năm', 'Draw a New Year fortune')}</span>
            <span className="text-[13px] font-medium leading-snug text-[#a5524a]">{drawn ? tr('Bạn đã có quẻ, bấm để xem lại', 'You have one already. Tap to see it again') : tr('Thầy Mướp lắc ống, phán tuổi và một quẻ lộc', 'Master Mướp shakes the sticks and reads your year')}</span>
          </span>
          <Chevron />
        </button>
        <button type="button" onClick={() => onPick('thiep')} className={door}>
          <Image src="/chill/tet/muop.png" alt="" width={57} height={89} unoptimized className="w-[46px] shrink-0 [image-rendering:pixelated]" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[17px] font-black">{tr('Gửi thiệp Tết', 'Send a Tết card')}</span>
            <span className="text-[13px] font-medium leading-snug text-[#a5524a]">{dangDo ? tr('Bạn có thiệp đang soạn dở, bấm để làm tiếp', 'You have an unfinished card. Tap to continue') : tr('Mướp viết sẵn lời chúc, gửi qua Zalo, Messenger', 'Mướp has written the wishes, you share the link')}</span>
          </span>
          <Chevron />
        </button>
      </div>
      <p className="-mt-1 text-center text-[13px] font-medium text-[#f6c9c0]">{tr('Miễn phí, không cần cài app hay đăng nhập.', 'Free. No app, no sign-in.')}</p>
      {onEnterCafe && <CafeLink onClick={onEnterCafe} />}
    </>
  )
}

// Cửa "Xin quẻ đầu năm": quẻ của chính mình (gieo một lần trên máy), xong mời gửi thiệp
function TetQue({titleId, from, onBack, onThiep, onEnterCafe, onListen}: {titleId?: string; from: TetFrom; onBack: () => void; onThiep: () => void; onEnterCafe?: () => void; onListen?: () => void}) {
  const tr = useTr()
  const [que, setQue] = useSelfQue()
  const drawn = que !== null
  const headRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headRef.current?.focus({preventScroll: true}), [drawn])
  return (
    <>
      <div className="flex items-center gap-3">
        <Back onClick={onBack} label={tr('Về chọn quẻ hay thiệp', 'Back to fortune or card')} />
        <p className={eyebrow}>{tr('Tết Đinh Mùi · 2027', 'Tết 2027 · Year of the Goat')}</p>
      </div>
      {drawn && (
        <h2 ref={headRef} tabIndex={-1} id={titleId} className={heading}>
          {tr('Quẻ đầu năm của bạn', 'Your New Year fortune')}
        </h2>
      )}
      {/* Tờ giấy, ô nhập và nghi lễ của TetFortune mở đè cả màn; ở đây chỉ là lời mời hoặc hàng quẻ đã gieo */}
      {/* Xoay ngang: quẻ bên trái, lời mời gửi thiệp bên phải. Khung đo riêng cho cột quẻ, chữ không phình theo cả màn */}
      <div className={`flex flex-col gap-5 ${drawn ? 'lowland:grid lowland:grid-cols-2 lowland:items-start' : ''}`}>
        <div className="flex min-w-0 flex-col gap-5 [container-type:inline-size]">
          <TetFortune
            cardKey={SELF_QUE}
            color="#b3262c"
            doneLabel={tr('Xong', 'Done')}
            forOthers
            onEvent={(e) => {
              if (e.action !== 'khoe') setQue(readSelfQue())
              trackEvent({name: 'Chill Tet', props: {...e, from: 'que'}})
            }}
            entry={(open) => (
              <div className="flex flex-col items-center gap-4 text-center lowland:grid lowland:grid-cols-[auto_minmax(0,1fr)] lowland:gap-x-6 lowland:gap-y-3 lowland:px-2 lowland:text-left">
                <MuopThay className="w-[92px] lowland:row-span-3 lowland:w-[104px]" />
                <div>
                  <h2 ref={headRef} tabIndex={-1} id={titleId} className={heading}>
                    {tr('Thầy Mướp phán quẻ đầu năm', 'Master Mướp reads your New Year')}
                  </h2>
                  <p className="mt-2 text-pretty text-sm font-medium text-[#f6c9c0]">{tr('Lắc ống quẻ, xem tuổi, sao chiếu mệnh, màu và số hợp năm Đinh Mùi. Cho vui thôi, miễn phí.', 'Shake the fortune sticks and see your zodiac animal, guiding star, lucky colors and numbers for the Goat year. Free, and just for fun.')}</p>
                </div>
                <button type="button" onClick={open} className={`h-14 w-full rounded-[18px] text-[17px] ${tetGoldBtn}`}>
                  {tr('Xin quẻ', 'Draw a fortune')}
                </button>
                <p className="-mt-1 text-[12px] font-medium text-[#f6c9c0]/90 lowland:mt-1">{tr('Ngày sinh bạn nhập chỉ nằm trên máy này. Không muốn nhập thì chỉ gieo quẻ.', 'Your birthday stays on this device. Prefer not to share it? Just draw a stick.')}</p>
              </div>
            )}
          />
        </div>
        {drawn && (
          <div className={`flex flex-col gap-3 px-4 py-4 ${cream}`}>
              <div>
                <p className="text-[16px] font-black">{tr('Lộc này chia cho ai?', 'Who will you share the luck with?')}</p>
                <p className="text-[13.5px] font-medium leading-snug text-[#a5524a]">{tr('Gửi thiệp Tết cho bạn bè, mỗi người mở ra một quẻ của riêng mình.', 'Send your friends a Tết card. Each one opens with a fortune of its own.')}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  trackEvent({name: 'Chill Tet', props: {action: 'cross', door: 'thiep', from}})
                  onThiep()
                }}
                className={`h-13 rounded-[16px] text-[16px] ${tetGoldBtn}`}
              >
                {tr('Gửi thiệp cho bạn bè', 'Send a card to friends')}
              </button>
          </div>
        )}
      </div>
      {onEnterCafe ? <CafeLink onClick={onEnterCafe} /> : drawn && onListen && <CafeLink onClick={onListen} />}
    </>
  )
}

// Thẻ ở bước gửi thiệp: mời xin quẻ cho chính mình (đã có thì xem lại)
function QueNudge({onClick}: {onClick: () => void}) {
  const lang = useTetLang()
  const tr = useTr()
  const [i] = useSelfQue()
  const drawn = i !== null
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${cream}`}>
      <MuopThay className="w-[38px] shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-black leading-tight">{drawn ? tr('Quẻ đầu năm của bạn', 'Your New Year fortune') : tr('Còn bạn thì sao?', 'And what about you?')}</p>
        <p className="text-[13px] font-medium leading-snug text-[#a5524a]">
          {i !== null ? `${tr('Quẻ số', 'Fortune no.')} ${i + 1} · ${tierLabel(LOCS[i].tier, lang)}` : tr('Xin thầy Mướp một quẻ cho chính mình', 'Ask Master Mướp for a fortune of your own')}
        </p>
      </div>
      <button type="button" onClick={onClick} className={`shrink-0 ${paperBtn}`}>
        {drawn ? tr('Xem', 'View') : tr('Xin quẻ', 'Draw')}
      </button>
    </div>
  )
}

// replyTo: mở từ nút trả lời trên thiệp nhận được: chỉ soạn thiệp, không có màn chọn (người nhận đã có quẻ trong thiệp)
export function TetHub({
  from,
  door: initial = 'hub',
  onEnterCafe,
  onListen,
  titleId,
  replyTo,
}: {
  from: TetFrom
  door?: TetDoor
  onEnterCafe?: () => void
  // Đang ở trong quán mà nhạc chưa chạy: lối "Vào quán nghe nhạc" sau khi gieo xong (đóng ngăn, bật nhạc)
  onListen?: () => void
  titleId?: string
  replyTo?: string
}) {
  const [door, setDoor] = useState<TetDoor>(replyTo ? 'thiep' : initial)
  const rootRef = useRef<HTMLDivElement>(null)
  const go = (d: TetDoor, how: 'door' | 'cross' | 'back') => {
    setDoor(d)
    if (how !== 'back') trackEvent({name: 'Chill Tet', props: {action: how, door: d, from}})
    // Sang cửa khác: cuộn ngăn về đầu
    const scroller = rootRef.current?.closest<HTMLElement>('.overflow-y-auto')
    scroller?.scrollTo({top: 0})
  }

  return (
    <div ref={rootRef} className={`${tetFont.className} flex flex-col gap-5 text-[#fff4dc]`}>
      {door === 'hub' && <Pick titleId={titleId} onPick={(d) => go(d, 'door')} onEnterCafe={onEnterCafe} />}
      {door === 'que' && <TetQue titleId={titleId} from={from} onBack={() => go('hub', 'back')} onThiep={() => go('thiep', 'back')} onEnterCafe={onEnterCafe} onListen={onListen} />}
      {door === 'thiep' && (
        <TetComposer
          from={from}
          titleId={titleId}
          replyTo={replyTo}
          onEnterCafe={onEnterCafe}
          onBack={replyTo ? undefined : () => go('hub', 'back')}
          after={replyTo ? undefined : <QueNudge onClick={() => go('que', 'cross')} />}
        />
      )}
    </div>
  )
}
