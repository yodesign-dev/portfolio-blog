'use client'

import {useCallback, useEffect, useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {PixelIcon, TOKEN_CLASS, TokenChip, TokenLabel, TokenNewDot} from './pixel-icons'
import {trackEvent} from '@/lib/analytics'
import {CHARACTERS, SEATS, arrangeFriends, type TableMember} from './table-view'
import {tServer, useLang, useT} from './i18n'
import {useBackClose} from './back-close'
import type {Seat} from './themes'

// Bàn nhóm (thử nghiệm) — phía quầy cửa sổ: nút "Mời bạn" trên thanh trên,
// chọn nhân vật, danh sách bạn đang ở bàn. Backend: /api/chill-table.
//
// Studio tắt "Mở bàn nhóm" → GET trả {open: false} → component không hiện gì,
// không gửi nhịp, link `?table=` mở như trang thường.
//
// Bàn vẽ 4 ghế; ai vào sau 4 người đầu là "+n". Người xem luôn ngồi ở quầy nên
// trong danh sách "bạn bè" không tính chính mình.

const ME_KEY = 'chill:table-me'
const INVITE_SEEN_KEY = 'chill:invite-seen'
const TABLE_KEY = 'chill:table-id'
const CHAT_ME_KEY = 'chill:chat-me'
const POLL_MS = 20_000
// Bạn áo tím tóc dài (CHARACTERS[2]) — gần với người ngồi nữ G2 nhất
const GIRL_CHARACTER = 2
// Thông báo nhỏ: mã (dịch theo t.table) hoặc nguyên văn câu lỗi server trả về
const NOTICES = ['gone', 'full', 'joinFailed', 'createFailed', 'disbanded'] as const
type NoticeKey = (typeof NOTICES)[number]
const BEAT_MS = 60_000

const NAMES = ['Mây Chiều', 'Phin Đen', 'Bạc Xỉu', 'Hoa Sữa', 'Mưa Phùn', 'Lá Me', 'Trà Đá', 'Sương Sớm', 'Hẻm Nhỏ', 'Nắng Nhạt']

type Me = {uid: string; name: string; character: number | null}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Chặn storage — vẫn ngồi bàn được, chỉ không nhớ khi tải lại trang
  }
}

const post = async (body: Record<string, unknown>) => {
  const res = await fetch('/api/chill-table', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
  return {status: res.status, data: (await res.json().catch(() => ({}))) as Record<string, unknown>}
}

const inviteUrl = (id: string) => `${window.location.origin}/chill?table=${id}`

// onTable: thành viên bàn (null = không ở bàn nào) → cảnh vẽ dây đèn + bàn nhóm
// onView: người xem bấm "Xem bàn nhóm" (lia máy vào trong quán)
export function GroupTable({
  visible,
  slot,
  dimmed = false,
  hidden = false,
  onTable,
  onView,
  openSignal = 0,
  onAvailable,
  seat = 'boy',
}: {
  visible: boolean
  // Ô giữa trong hàng nút góc phải dưới (Wishlist · Mời bạn · Chat) — nút được đặt vào đây
  slot: HTMLElement | null
  // Giao diện đang tự ẩn → mờ đi như Chat / Wishlist; bảng cài đặt đang mở → nhường chỗ
  dimmed?: boolean
  hidden?: boolean
  onTable?: (members: TableMember[] | null) => void
  onView?: () => void
  // Tăng lên 1 = mở từ ngoài (nút "Thử ngay" ở Có gì mới): chưa ở bàn → màn tạo bàn,
  // đang ở bàn → menu bàn nhóm
  openSignal?: number
  // Studio có đang mở bàn nhóm không (để Thực đơn trên điện thoại biết có nên hiện dòng "Mời bạn")
  onAvailable?: (available: boolean) => void
  // Người ngồi khách chọn: chọn nữ mà chưa từng chọn nhân vật bàn nhóm → chọn sẵn bạn áo tím
  seat?: Seat
}) {
  const t = useT()
  const lang = useLang()
  const [available, setAvailable] = useState(false)
  const [me, setMe] = useState<Me | null>(null)
  const [tableId, setTableId] = useState<string | null>(null)
  const [members, setMembers] = useState<TableMember[]>([])
  const [open, setOpen] = useState(false)
  // Mở màn chọn nhân vật để làm gì: tạo bàn mới hay vào bàn được mời
  const [picker, setPicker] = useState<null | {mode: 'create'} | {mode: 'join'; id: string; host?: string}>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Tính năng có bật không + đọc link mời / bàn đang ngồi
  useEffect(() => {
    let alive = true
    void (async () => {
      const res = await fetch('/api/chill-table').then((r) => r.json()).catch(() => ({open: false}))
      if (!alive || !res.open) return
      setAvailable(true)
      let saved = load<Me | null>(ME_KEY, null)
      if (!saved || !/^[a-z0-9]{8,32}$/i.test(saved.uid)) {
        const chat = load<{uid?: string; name?: string} | null>(CHAT_ME_KEY, null)
        saved = {
          uid: chat?.uid && /^[a-z0-9]{8,32}$/i.test(chat.uid) ? chat.uid : crypto.randomUUID().replace(/-/g, '').slice(0, 20),
          name: chat?.name || NAMES[Math.floor(Math.random() * NAMES.length)],
          character: null,
        }
        save(ME_KEY, saved)
      }
      // Bàn nhóm và chat phải dùng chung 1 uid để tin nhắn nhận ra đúng người ở bàn
      // (bong bóng lời thoại). Lệch nhau → theo uid của chat; chưa có chat → tạo sẵn
      const chatMe = load<{uid?: string; name?: string; color?: number} | null>(CHAT_ME_KEY, null)
      if (chatMe?.uid && /^[a-z0-9]{8,32}$/i.test(chatMe.uid)) {
        if (chatMe.uid !== saved.uid) {
          saved = {...saved, uid: chatMe.uid}
          save(ME_KEY, saved)
        }
      } else {
        save(CHAT_ME_KEY, {uid: saved.uid, name: saved.name, color: Math.floor(Math.random() * 8)})
      }
      setMe(saved)

      const params = new URLSearchParams(window.location.search)
      const invited = params.get('table')
      if (invited) {
        params.delete('table')
        const q = params.toString()
        window.history.replaceState(null, '', `${window.location.pathname}${q ? `?${q}` : ''}`)
      }
      const current = load<string | null>(TABLE_KEY, null)
      if (invited && /^[a-z0-9]{8}$/.test(invited) && invited !== current) {
        const peek = await fetch(`/api/chill-table?id=${invited}`).then((r) => r.json()).catch(() => null)
        if (!alive) return
        if (!peek?.members) return setNotice('gone')
        if (peek.members.length >= peek.max) return setNotice('full')
        setPicker({mode: 'join', id: invited, host: peek.members[0]?.name})
      } else if (current) {
        setTableId(current)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const leaveLocal = useCallback((message?: string) => {
    save(TABLE_KEY, null)
    setTableId(null)
    setMembers([])
    if (message) setNotice(message)
  }, [])

  const join = useCallback(
    async (id: string, who: Me) => {
      const {status, data} = await post({action: 'join', id, uid: who.uid, name: who.name, character: who.character ?? 0})
      if (status === 200 && Array.isArray(data.members)) {
        save(TABLE_KEY, id)
        setTableId(id)
        setMembers(data.members as TableMember[])
        return true
      }
      leaveLocal(typeof data.error === 'string' ? data.error : 'joinFailed')
      return false
    },
    [leaveLocal],
  )

  // Xem ai đang ở bàn + gửi nhịp giữ ghế
  useEffect(() => {
    if (!tableId || !me) return
    let alive = true
    const refresh = async () => {
      const res = await fetch(`/api/chill-table?id=${tableId}&uid=${me.uid}`).then((r) => r.json()).catch(() => null)
      if (!alive || !res) return
      if (!res.open) return leaveLocal()
      if (res.gone) return leaveLocal('disbanded')
      if (Array.isArray(res.members)) setMembers(res.members)
    }
    const beat = async () => {
      const {status, data} = await post({action: 'beat', id: tableId, uid: me.uid, status: document.hidden ? 'away' : 'work'}).catch(() => ({status: 0, data: {} as Record<string, unknown>}))
      if (!alive) return
      // Máy ngủ quá lâu nên bị tính là đã rời → vào lại
      if (status === 410) await join(tableId, me)
      else if (status === 403) leaveLocal()
      else if (Array.isArray(data.members)) setMembers(data.members as TableMember[])
    }
    void beat()
    const poll = window.setInterval(() => void refresh(), POLL_MS)
    const pulse = window.setInterval(() => void beat(), BEAT_MS)
    return () => {
      alive = false
      window.clearInterval(poll)
      window.clearInterval(pulse)
    }
  }, [tableId, me, join, leaveLocal])

  useEffect(() => {
    if (!openSignal || !available || !me) return
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    if (tableId) setOpen(true)
    else setPicker({mode: 'create'})
  }, [openSignal]) // eslint-disable-line react-hooks/exhaustive-deps

  const friends = members.filter((m) => !m.you)

  // Nút mời vừa chuyển từ thanh trên xuống cạnh Chat → chấm cam + viền cam tới lần bấm đầu
  const [inviteSeen, setInviteSeen] = useState(true)
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
      setInviteSeen(localStorage.getItem(INVITE_SEEN_KEY) === '1')
    } catch {
      // Chặn storage → không làm phiền
    }
  }, [])
  const markInviteSeen = () => {
    setInviteSeen(true)
    try {
      localStorage.setItem(INVITE_SEEN_KEY, '1')
    } catch {
      // bỏ qua
    }
  }
  const {seated, rest} = arrangeFriends(members)
  useEffect(() => onTable?.(tableId ? members : null), [tableId, members, onTable])

  useBackClose(open, () => setOpen(false))
  // Đóng menu khi bấm ra ngoài / Esc
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(t)
  }, [notice])

  useEffect(() => {
    onAvailable?.(available && Boolean(me) && visible)
  }, [available, me, visible, onAvailable])

  if (!available || !me) return null

  const confirmPicker = async (name: string, character: number) => {
    if (!picker) return
    const next = {...me, name, character}
    save(ME_KEY, next)
    setMe(next)
    setBusy(true)
    if (picker.mode === 'create') {
      const {status, data} = await post({action: 'create', uid: next.uid, name, character})
      if (status === 200 && typeof data.id === 'string') {
        save(TABLE_KEY, data.id)
        setTableId(data.id)
        setMembers(data.members as TableMember[])
        setOpen(true)
        trackEvent({name: 'Chill Table', props: {action: 'create'}})
      } else setNotice(typeof data.error === 'string' ? data.error : 'createFailed')
    } else {
      // Đang ngồi bàn khác mà mở link mời mới → rời bàn cũ cho khỏi giữ ghế
      if (tableId && tableId !== picker.id) void post({action: 'leave', id: tableId, uid: next.uid}).catch(() => {})
      if (await join(picker.id, next)) trackEvent({name: 'Chill Table', props: {action: 'join'}})
    }
    setBusy(false)
    setPicker(null)
  }

  const copy = () => {
    if (!tableId) return
    void navigator.clipboard?.writeText(inviteUrl(tableId)).then(() => {
      setCopied(true)
      trackEvent({name: 'Chill Table', props: {action: 'copy'}})
      setTimeout(() => setCopied(false), 1500)
    })
  }

  const leave = async () => {
    if (!tableId) return
    void post({action: 'leave', id: tableId, uid: me.uid}).catch(() => {})
    trackEvent({name: 'Chill Table', props: {action: 'leave'}})
    leaveLocal()
    setOpen(false)
  }

  const onButton = () => {
    markInviteSeen()
    if (tableId) setOpen((o) => !o)
    else setPicker({mode: 'create'})
  }

  return (
    <>
      {visible &&
        slot &&
        createPortal(
          <div ref={ref} className="relative">
            <button
              type="button"
              onClick={onButton}
              aria-label={tableId ? t.table.tableAria(friends.length) : t.table.invite}
              aria-expanded={tableId ? open : undefined}
              title={tableId ? t.table.title : t.table.invite}
              className={`${TOKEN_CLASS} ${inviteSeen && !open ? 'border-white/[0.13]' : 'border-[#e8b27d]/60'} ${
                hidden ? 'pointer-events-none translate-y-2 opacity-0' : dimmed && !open ? 'opacity-60 hover:opacity-100' : 'opacity-100'
              }`}
            >
              <PixelIcon name="cups" />
              {tableId && friends.length > 0 && <TokenChip>{friends.length}</TokenChip>}
              {!inviteSeen && <TokenNewDot />}
              <TokenLabel>{tableId ? t.table.label(friends.length) : t.table.inviteLabel}</TokenLabel>
            </button>

            {open && tableId && (
              // Điện thoại: nút ở hàng đáy → menu bung lên trên. Máy tính: nút nằm giữa cột dọc
              // (Wishlist ở trên) → menu bung sang trái, đáy ngang đáy nút
              <div className="absolute bottom-full right-0 z-50 mb-2 w-[min(16rem,calc(100vw-24px))] lg:bottom-0 lg:right-full lg:mb-0 lg:mr-2 rounded-xl border border-white/10 bg-[#1b1a21]/95 p-3 text-sm text-[#ede6dd] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#a79e94]">
                  {friends.length ? t.table.friendsHere(friends.length) : t.table.waiting}
                </p>
                {friends.length === 0 && <p className="mt-2 text-[13px] text-[#a79e94]">{t.table.sendLink}</p>}
                <ul className="mt-2 space-y-1.5">
                  {[...seated, ...rest].map((f, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Avatar character={f.character} size={22} />
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="text-[11px] text-[#a79e94]">{i >= seated.length ? t.table.nextTable : t.room.status[f.status] ?? ''}</span>
                    </li>
                  ))}
                </ul>
                {rest.length > 0 && (
                  <p className="mt-2 text-[11px] text-[#a79e94]">{t.table.overflow(SEATS, rest.length)}</p>
                )}
                {friends.length > 0 && onView && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      onView()
                      trackEvent({name: 'Chill Table', props: {action: 'view'}})
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-[#e8b27d]/45 px-3 py-2 text-xs font-medium text-[#f6dcbd] transition hover:border-[#e8b27d]/80 hover:bg-white/[0.06]"
                  >
                    {t.table.view} <span aria-hidden>→</span>
                  </button>
                )}
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={copy}
                    className="flex-1 rounded-md bg-[#e8b27d] px-3 py-2 text-xs font-semibold text-[#2a1a10] transition hover:bg-[#f0c08f]"
                  >
                    {copied ? t.table.copied : t.table.copy}
                  </button>
                  <button type="button" onClick={leave} className="rounded-md px-3 py-2 text-xs text-[#a79e94] transition hover:bg-white/[0.08] hover:text-white">
                    {t.table.leave}
                  </button>
                </div>
              </div>
            )}
          </div>,
          slot,
        )}

      {picker && (
        <CharacterPicker
          key={picker.mode}
          title={picker.mode === 'join' ? (picker.host ? t.table.invitedBy(picker.host) : t.table.invited) : t.table.createTitle}
          action={picker.mode === 'join' ? t.table.join : t.table.create}
          name={me.name}
          character={me.character ?? (seat === 'girl' ? GIRL_CHARACTER : null)}
          busy={busy}
          onConfirm={confirmPicker}
          onClose={() => setPicker(null)}
        />
      )}

      {notice && (
        <div role="status" className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-lg bg-black/75 px-4 py-2 text-sm text-[#f6dcbd] backdrop-blur">
          {NOTICES.includes(notice as NoticeKey) ? t.table[notice as NoticeKey] : tServer(notice, lang)}
        </div>
      )}
    </>
  )
}

// Tạm thời: đầu + vai bằng khối màu. Khi có sprite chính diện sẽ thay bằng ảnh cắt từ sheet.
function Avatar({character, size, ring}: {character: number; size: number; ring?: boolean}) {
  const c = CHARACTERS[character] ?? CHARACTERS[0]
  return (
    <span
      className={`relative inline-block overflow-hidden rounded-full ${ring ? 'ring-2 ring-[#2a1f18]' : ''}`}
      style={{width: size, height: size, background: '#4a3426'}}
    >
      <span className="absolute left-1/2 -translate-x-1/2 rounded-t-full" style={{bottom: 0, width: size * 0.8, height: size * 0.36, background: c.shirt}} />
      <span className="absolute left-1/2 -translate-x-1/2 rounded-full" style={{top: size * 0.16, width: size * 0.46, height: size * 0.46, background: c.skin}} />
      <span className="absolute left-1/2 -translate-x-1/2 rounded-t-full" style={{top: size * 0.12, width: size * 0.5, height: size * 0.2, background: c.hair}} />
    </span>
  )
}

function CharacterPicker({
  title,
  action,
  name: initialName,
  character: initialCharacter,
  busy,
  onConfirm,
  onClose,
}: {
  title: string
  action: string
  name: string
  character: number | null
  busy: boolean
  onConfirm: (name: string, character: number) => void
  onClose: () => void
}) {
  const t = useT()
  const [name, setName] = useState(initialName)
  const [character, setCharacter] = useState(() => initialCharacter ?? Math.floor(Math.random() * CHARACTERS.length))
  const [error, setError] = useState('')

  useBackClose(true, onClose)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const n = name.replace(/\s+/g, ' ').trim()
    if (!n) return setError(t.table.nameFirst)
    onConfirm(n.slice(0, 24), character)
  }

  const random = () => {
    setCharacter((c) => (c + 1 + Math.floor(Math.random() * (CHARACTERS.length - 1))) % CHARACTERS.length)
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={submit}
        // Phím tắt của quán (S cài đặt, C chat…) không được bật khi đang chọn nhân vật
        onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#1b1a21] p-5 text-[#ede6dd] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
      >
        <h2 className="text-lg font-semibold tracking-tight text-[#f3ece4]">{title}</h2>
        <p className="mt-1 text-[13px] text-[#a79e94]">{t.table.pickerHint}</p>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#a79e94]">{t.table.character}</span>
          <button type="button" onClick={random} className="rounded-md px-2 py-1 text-xs text-[#f6dcbd] transition hover:bg-white/[0.08]">
            {t.table.random}
          </button>
        </div>
        <div className="mt-2 grid grid-cols-6 gap-2" role="radiogroup" aria-label={t.table.character}>
          {CHARACTERS.map((c, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={character === i}
              aria-label={t.table.characters[i] ?? c.name}
              onClick={() => setCharacter(i)}
              className={`flex aspect-square items-center justify-center rounded-lg border transition ${
                character === i ? 'border-[#e8b27d] bg-[#e8b27d]/15' : 'border-white/10 hover:border-white/30'
              }`}
            >
              <Avatar character={i} size={34} />
            </button>
          ))}
        </div>

        <label className="mt-4 block text-[11px] uppercase tracking-[0.14em] text-[#a79e94]" htmlFor="table-name">
          {t.table.displayName}
        </label>
        <input
          id="table-name"
          value={name}
          maxLength={24}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          className="mt-1.5 h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-[#f3ece4] outline-none focus:border-[#e8b27d]/70"
        />
        {error && <p className="mt-1 text-xs text-[#f09595]">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-sm text-[#a79e94] transition hover:bg-white/[0.08] hover:text-white">
            {t.table.later}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-[#e8b27d] px-4 py-2 text-sm font-semibold text-[#2a1a10] transition hover:bg-[#f0c08f] disabled:opacity-60"
          >
            {busy ? '…' : action}
          </button>
        </div>
      </form>
    </div>
  )
}
