'use client'

import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {YOUTUBE_URL} from '@/lib/site'
import {useT} from './i18n'
import {YT_SHOW_MS} from './yt-invite'

// Kênh YouTube của quán: bong bóng Mướp mời (có 2 nút) và thẻ cố định trong Thực đơn › Khác.
// Luật khi nào mời ở yt-invite.ts, chỗ gọi ở ChillRoom.tsx

const HANDLE = `@${YOUTUBE_URL.split('@')[1]}`

// Tivi pixel của quán, 16×15 (không dùng logo YouTube: đổi màu / vẽ lại logo là trái luật thương hiệu)
const TV = [
  '....k......k....',
  '.....k....k.....',
  '......k..k......',
  'kkkkkkkkkkkkkkkk',
  'kwwwwwwwwwwwwwwk',
  'kwggggggggggwwwk',
  'kwgggoogggggwowk',
  'kwgggoooggggwwwk',
  'kwgggoooogggwowk',
  'kwgggoooggggwwwk',
  'kwgggoogggggwwwk',
  'kwggggggggggwwwk',
  'kwwwwwwwwwwwwwwk',
  'kkkkkkkkkkkkkkkk',
  '..kk........kk..',
]
const TV_COLORS: Record<string, string> = {k: '#2a1a10', w: '#c98a55', g: '#fffaf0', o: '#d85a30'}

function PixelTv() {
  return (
    <svg aria-hidden viewBox="0 0 16 15" width={32} height={30} shapeRendering="crispEdges" className="shrink-0">
      {TV.flatMap((row, y) => [...row].map((c, x) => (TV_COLORS[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={TV_COLORS[c]} /> : null)))}
    </svg>
  )
}

const LINK = {href: YOUTUBE_URL, target: '_blank', rel: 'noopener noreferrer'} as const

// `anchor` = mép trái bong bóng khi neo mặc định (px màn hình), như CatBubble. `onTimeout` = hết giờ
// mà khách không bấm gì
export function YoutubeBubble({anchor, onOpen, onLater, onTimeout}: {anchor: number; onOpen: () => void; onLater: () => void; onTimeout: () => void}) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const left = Math.max(8, Math.min(anchor, window.innerWidth - 8 - el.offsetWidth))
    setShift(Math.round(left - anchor))
  }, [anchor, t])

  // Đếm giờ nằm lại: tab đang ẩn, đang rê chuột hoặc đang focus vào nút thì không đếm
  const timeout = useRef(onTimeout)
  useEffect(() => {
    timeout.current = onTimeout
  })
  useEffect(() => {
    let left = YT_SHOW_MS
    const id = window.setInterval(() => {
      const el = ref.current
      if (document.hidden || el?.matches(':hover') || el?.querySelector(':focus-visible')) return
      left -= 500
      if (left > 0) return
      window.clearInterval(id)
      timeout.current()
    }, 500)
    return () => window.clearInterval(id)
  }, [])

  const button = 'flex min-h-9 items-center whitespace-nowrap rounded-lg text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6a45] touch:min-h-11'
  return (
    <div
      ref={ref}
      role="group"
      aria-label={t.youtube.aria}
      style={shift ? {marginLeft: shift} : undefined}
      className={`pointer-events-auto absolute bottom-full left-[62%] mb-2 w-max max-w-[calc(100vw-16px)] origin-bottom-left cursor-auto rounded-2xl border-2 ${shift < -24 ? '' : 'rounded-bl-sm'} border-[#2a1a10] bg-[#fbf1d2] px-3 py-2.5 text-left text-sm font-semibold leading-snug text-[#2a1a10] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.7)] motion-safe:animate-[chill-pop_0.35s_ease-out]`}
    >
      <div className="flex items-start gap-2.5">
        <PixelTv />
        <p>
          {t.youtube.invite[0]}
          <br />
          {t.youtube.invite[1]}
        </p>
      </div>
      <div className="mt-2 flex gap-2">
        <a {...LINK} onClick={onOpen} className={`${button} bg-[#2a1a10] px-3 font-bold text-[#fbf1d2] hover:bg-[#4a3020]`}>
          {t.youtube.go}
          <span className="sr-only"> ({t.youtube.newTab})</span>
          <span aria-hidden>&nbsp;↗</span>
        </a>
        <button type="button" onClick={onLater} className={`${button} border-2 border-[#2a1a10]/40 px-3 hover:bg-[#e8b27d]/30`}>
          {t.youtube.later}
        </button>
      </div>
    </div>
  )
}

export function YoutubeCard({onOpen}: {onOpen: () => void}) {
  const t = useT()
  return (
    <a
      {...LINK}
      onClick={onOpen}
      className="mt-2 flex w-full items-center gap-2.5 rounded-xl border-2 border-[#2a1a10] p-2.5 text-left transition hover:bg-[#e8b27d]/30 focus-visible:outline-2 focus-visible:outline-[#9a6a45]"
    >
      <PixelTv />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-snug">
          {t.youtube.card}
          <span className="sr-only"> ({t.youtube.newTab})</span>
        </span>
        <span className="block text-xs leading-snug text-[#2a1a10]/70">{HANDLE}</span>
      </span>
      <span aria-hidden className="text-sm text-[#8e623f]">
        ↗
      </span>
    </a>
  )
}
