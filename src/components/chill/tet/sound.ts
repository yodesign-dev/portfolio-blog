'use client'

// Âm thanh nhẹ của "Mướp chúc Tết" (duyệt 10/12/2026):
// - 4 tiếng khi soạn thiệp, tạo bằng code (không file, không nhạc cụ dân gian): tap (chọn nhóm),
//   paper (đổi câu), tick (chọn cảnh), chime (thiệp sẵn sàng để gửi).
// - Nhạc nền ở trang mở thiệp: một đoạn 40 giây cắt từ bài "Bicycle Basket" của quán (nhac-thiep.mp3).
// Dùng chung một AudioContext, tạo trong cú bấm đầu tiên (Safari chỉ cho phát tiếng sau thao tác).
// Đi qua Web Audio chứ không qua thẻ <audio> vì iPhone bỏ qua thuộc tính volume, không lên/tắt dần được.
// Nút loa trên thiệp tắt cả nhạc lẫn tiếng hiệu ứng, máy nhớ lựa chọn ở localStorage.

const OFF_KEY = 'chill:tet-sound'
let ctx: AudioContext | null = null

export function soundOff(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) === 'off'
  } catch {
    return false
  }
}

export function setSoundOff(off: boolean) {
  try {
    if (off) localStorage.setItem(OFF_KEY, 'off')
    else localStorage.removeItem(OFF_KEY)
  } catch {}
}

// Gọi trong lúc người dùng bấm. Trình duyệt không có Web Audio thì trả về null, thiệp vẫn chạy bình thường
export function tetAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  } catch {
    return null
  }
}

export type TetSfx = 'tap' | 'paper' | 'tick' | 'chime'

// Âm lượng chung: nhỏ hơn tiếng mở thiệp rõ rệt, nghe như phản hồi chứ không như thông báo
const SFX_GAIN = 0.32

function noise(c: AudioContext, sec: number, decay: number) {
  const len = Math.floor(c.sampleRate * sec)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, decay)
  return buf
}

function burst(c: AudioContext, out: AudioNode, t: number, sec: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass') {
  const src = c.createBufferSource()
  src.buffer = noise(c, sec, 5)
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = c.createGain()
  g.gain.value = vol
  src.connect(f).connect(g).connect(out)
  src.start(t)
}

// Một nốt chuông: sóng sin + họa âm bậc 3 nhỏ, đánh nhanh, ngân ngắn (kiểu glockenspiel)
function bell(c: AudioContext, out: AudioNode, t: number, freq: number, vol: number, len = 0.7) {
  for (const [mul, v] of [
    [1, vol],
    [3, vol * 0.18],
  ] as const) {
    const o = c.createOscillator()
    o.type = 'sine'
    o.frequency.value = freq * mul
    const g = c.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0008, t + len / mul)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + len + 0.05)
  }
}

export function playSfx(kind: TetSfx) {
  if (soundOff()) return
  const c = tetAudio()
  if (!c) return
  const t = c.currentTime + 0.01
  const out = c.createGain()
  out.gain.value = SFX_GAIN
  out.connect(c.destination)
  if (kind === 'tap') {
    // "Tách" gỗ nhỏ: tiếng gõ ngắn + thân trầm rất ngắn
    burst(c, out, t, 0.035, 1500, 5, 1)
    const o = c.createOscillator()
    o.frequency.setValueAtTime(420, t)
    o.frequency.exponentialRampToValueAtTime(240, t + 0.05)
    const g = c.createGain()
    g.gain.setValueAtTime(0.5, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.08)
  } else if (kind === 'paper') {
    // Giấy lật: ba tiếng sột soạt ngắn, sáng dần
    ;[0, 0.06, 0.13].forEach((d, k) => burst(c, out, t + d, 0.07, 2600 + k * 900, 0.9, 0.5 + k * 0.15, 'highpass'))
  } else if (kind === 'tick') {
    burst(c, out, t, 0.02, 3200, 6, 0.9)
  } else {
    // Hai nốt đi lên (Mi 6 → La 6): "xong rồi!"
    bell(c, out, t, 1318.5, 0.5)
    bell(c, out, t + 0.11, 1760, 0.55, 0.9)
  }
}

// ---- Nhạc nền trang mở thiệp ----

export const CARD_MUSIC = {src: '/chill/tet/nhac-thiep.mp3', title: 'Bicycle Basket'}
// Nhạc nhỏ hơn tiếng mở thiệp khoảng 8 dB (file đã chuẩn hoá −18 LUFS như tiếng mở thiệp)
const MUSIC_GAIN = 0.4

export type CardMusic = {
  // Gọi trong cú bấm "Mở thiệp". delay: giây, chờ tiếng mở thiệp kêu xong
  start: (delay: number) => void
  stop: (fade?: number) => void
  playing: () => boolean
}

export function cardMusic(onChange: (playing: boolean) => void): CardMusic & {prefetch: () => void} {
  let data: Promise<ArrayBuffer | null> | null = null
  let buffer: AudioBuffer | null = null
  let node: {src: AudioBufferSourceNode; gain: GainNode} | null = null
  // Mỗi lần bật/tắt tăng số này để lần giải mã cũ (đang chờ mạng) không phát chồng lên
  let gen = 0

  const prefetch = () => {
    data ??= fetch(CARD_MUSIC.src)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null)
  }

  const stop = (fade = 0.4) => {
    gen++
    const n = node
    node = null
    if (!n || !ctx) return
    const t = ctx.currentTime
    n.gain.gain.cancelScheduledValues(t)
    n.gain.gain.setValueAtTime(n.gain.gain.value, t)
    n.gain.gain.linearRampToValueAtTime(0, t + fade)
    n.src.onended = null
    n.src.stop(t + fade + 0.02)
    onChange(false)
  }

  const start = (delay: number) => {
    const c = tetAudio()
    if (!c) return
    stop(0.1)
    const my = ++gen
    const asked = c.currentTime
    prefetch()
    void (async () => {
      if (!buffer) {
        const raw = await data
        if (!raw) return
        try {
          buffer = await c.decodeAudioData(raw.slice(0))
        } catch {
          return
        }
      }
      // Mạng chậm quá 12 giây thì thôi, nhạc bỗng vang lên muộn dễ làm giật mình
      if (my !== gen || c.currentTime - asked > 12) return
      const t = Math.max(c.currentTime + 0.02, asked + delay)
      const src = c.createBufferSource()
      src.buffer = buffer
      const gain = c.createGain()
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(MUSIC_GAIN, t + 1.5)
      src.connect(gain).connect(c.destination)
      src.onended = () => {
        if (node?.src !== src) return
        node = null
        onChange(false)
      }
      src.start(t)
      node = {src, gain}
      onChange(true)
    })()
  }

  return {prefetch, start, stop, playing: () => node !== null}
}

// Ẩn tab hay chuyển app thì tạm dừng mọi tiếng, quay lại thì phát tiếp
export function pauseWhenHidden(): () => void {
  const on = () => {
    if (!ctx) return
    if (document.hidden) void ctx.suspend().catch(() => {})
    else void ctx.resume().catch(() => {})
  }
  document.addEventListener('visibilitychange', on)
  return () => document.removeEventListener('visibilitychange', on)
}
