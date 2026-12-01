// Xóm đạo đêm Noel (sau công tắc Studio xomFxOpen, ?xomfx=1): giữ nguyên ảnh, chỉ cho đèn vẽ
// sẵn trong ảnh sống dậy và thêm không khí. Không thêm người: đông quá làm cảnh loãng.
//
//  - Đèn giăng mái hẻm: sóng sáng lan từ đèn chùm ra hai bên
//  - Đèn chùm giữa hẻm giữ nguyên như ảnh (user chê khi có vệt sáng chạy)
//  - Hai cây thông: đèn chảy từ đỉnh xuống, hai cây lệch nhịp
//  - Sao lớn thở quầng, sao nóc nhà thờ thỉnh thoảng lóe chữ thập
//  - Hang đá: quầng ấm như ánh nến, hắt xuống vỉa hè
//  - Vũng sáng nhiều màu dưới mái đèn, sáng lên khi sóng đi qua
//  - Tuyết rơi nhẹ cả ngày lẫn đêm (tuyết bọt của xóm), đêm bay qua đèn nào nhuốm màu đèn đó
//  - 0:00 ngày 25/12: chuông nhà thờ 12 tiếng, đèn lóe đồng loạt, bọt phun dày một phút
//
// Ban ngày chỉ còn tuyết rơi nhẹ, đèn để yên như ảnh. Vừa chuyển sang đêm (hoặc vừa tới xóm lúc đêm): đèn bật dần trong 4 giây.
// Điểm đèn tách thẳng từ ảnh đêm lúc chạy (sáng hơn hẳn xung quanh), nên hiệu ứng đi theo vị
// trí, không cần biết bóng nào thuộc dây nào. Toạ độ theo px ảnh 1120.

import {XOM_DAO_BULBS} from './xom-dao-bulbs'

type Rect = [number, number, number, number] // x, y, w, h

const IMG_W = 1120
const IMG_H = 476
// Mái đèn giăng trên miệng hẻm và tâm sóng (chỗ treo đèn chùm)
const CANOPY: Rect = [392, 52, 372, 202]
const CANOPY_HUB: [number, number] = [554, 66]
const CHAND: Rect = [524, 104, 56, 116]
const TREES: {r: Rect; tip: number; base: number; lag: number}[] = [
  {r: [8, 178, 108, 244], tip: 186, base: 418, lag: 0},
  {r: [994, 178, 114, 244], tip: 186, base: 418, lag: 0.5},
]
// Sao giấy lớn: tâm, bán kính, màu
const STARS: [number, number, number, string][] = [
  [382, 142, 30, '#ff5a4c'],
  [470, 104, 28, '#ffc94d'],
  [418, 86, 16, '#ff5a4c'],
  [642, 104, 28, '#5fd77a'],
  [696, 88, 16, '#ffc94d'],
  [735, 142, 30, '#5aa0ff'],
  [440, 210, 10, '#ffc94d'],
  [469, 233, 9, '#6ee39a'],
  [492, 252, 8, '#ff5a4c'],
  [671, 209, 10, '#6ee39a'],
  [642, 232, 9, '#ff5a4c'],
  [620, 252, 8, '#ffc94d'],
]
const CHURCH_STAR: [number, number] = [556, 244]
const CRECHE = {x: 190, y: 390, rx: 44, ry: 30, floor: 424}
// Hang đá theo lưới phố 320 (người đi bộ dừng ngắm): STREET_IMG.x + x / 4
export const CRECHE_GRID_X = 20 + CRECHE.x / 4
// Vũng sáng trên vỉa hè dưới mái đèn và trên nền hẻm
const POOLS: [number, number, number, string][] = [
  [468, 422, 34, '#ff6a55'],
  [522, 424, 30, '#ffd98a'],
  [590, 424, 30, '#6ee39a'],
  [644, 422, 34, '#7ab8ff'],
  [556, 392, 40, '#ffd98a'],
]
const FLASH_COLORS = ['#ffd98a', '#ff5a4c', '#6ee39a', '#7ab8ff']

const BELL_STROKES = 12
const BELL_GAP = 2.4
const MIDNIGHT_FX = 60
// Bật dần khi vào đêm
const WARMUP = 4

type FxCanvas = {lit: HTMLCanvasElement; off: HTMLCanvasElement}
type Flake = {x: number; y: number; z: 0 | 1 | 2; v: number; f: number; p: number; a: number}

export type XomFrame = {
  night: boolean
  // Đèn đứng yên (đang pha phin, Yên tĩnh, tạm dừng): sáng đều, không sóng
  steady: boolean
  // Tuyết bọt đứng hẳn (Yên tĩnh, tạm dừng)
  frozen: boolean
  brewing: boolean
  rain: boolean
  // Giờ tuyết bọt của mùa (tối 24–25/12)
  foam: boolean
  // Giờ thật (ms), đã tính ?at= xem trước
  now: number
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const rgbOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

function rng(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

// 0:00 ngày 25/12 giờ Việt Nam của năm đang xét
function midnightOf(now: number) {
  const y = new Date(now + 7 * 3600_000).getUTCFullYear()
  return Date.UTC(y, 11, 24, 17, 0, 0)
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

export class XomDaoFx {
  // Tiếng chuông nhà thờ (scene nối vào âm thanh phố)
  onBell: (() => void) | null = null
  private src = ''
  private ready = false
  private canopy: FxCanvas | null = null
  private trees: FxCanvas[] = []
  // Màu đèn trung bình theo ô 16 px: bông bọt bay qua nhuốm màu
  private field: Uint8ClampedArray | null = null
  private fieldW = 0
  private fieldH = 0
  private tmp = canvas(8, 8)
  private bloom = canvas(8, 8)
  private glows = new Map<string, HTMLCanvasElement>()
  private t = 0
  private warm = 1
  private wasNight = false
  private night = false
  private steady = false
  private foam = 0
  private flakes: Flake[] = []
  private nextCross = 4
  private cross = -1
  private midnight = 0 // giây còn lại của màn lóe nửa đêm
  private strokes = 0 // số tiếng chuông đã gõ đêm nay
  private bellNight = 0
  private nowBase = 0
  private nowAt = 0

  constructor() {
    const r = rng(2412)
    // Ba lớp xa gần: xa nhỏ chậm, gần to, sát kính là cụm bọt lớn rơi nhanh hơn
    const k2 = (u: number): 0 | 1 | 2 => (u < 0.55 ? 0 : u < 0.88 ? 1 : 2)
    // Máy yếu / màn nhỏ: bớt bông
    const lite = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4
    const n = lite ? 90 : 150
    for (let i = 0; i < n; i++) {
      // Dồn bông về miệng hẻm và quanh hang đá, chỗ có máy phun
      const k = r()
      const x = k < 0.4 ? 420 + r() * 290 : k < 0.6 ? 110 + r() * 180 : r() * IMG_W
      this.flakes.push({x, y: r() * IMG_H, z: k2(r()), v: 9 + r() * 9, f: 0.3 + r() * 0.5, p: r() * 6.28, a: 0.65 + r() * 0.35})
    }
    this.flakes.sort((a, b) => a.p - b.p)
  }

  // Dò điểm đèn từ ảnh đêm (tải lại có CORS để đọc được pixel, như mặt nạ trời của sao băng)
  prepare(img: HTMLImageElement) {
    if (this.src === img.src) return
    this.src = img.src
    this.ready = false
    const want = img.src
    const cors = new Image()
    cors.crossOrigin = 'anonymous'
    cors.onload = () => {
      if (this.src !== want) return
      const c = canvas(IMG_W, IMG_H)
      const g = c.getContext('2d', {willReadFrequently: true})!
      g.drawImage(cors, 0, 0, IMG_W, IMG_H)
      let data: Uint8ClampedArray
      try {
        data = g.getImageData(0, 0, IMG_W, IMG_H).data
      } catch {
        return
      }
      this.build(data)
      this.ready = true
    }
    cors.src = img.src
  }

  private build(data: Uint8ClampedArray) {
    const W = IMG_W
    const H = IMG_H
    const lum = new Float32Array(W * H)
    for (let p = 0; p < W * H; p++) lum[p] = data[p * 4] * 0.3 + data[p * 4 + 1] * 0.59 + data[p * 4 + 2] * 0.11
    // Trung bình ô 7×7 qua bảng cộng dồn: điểm đèn = sáng hơn hẳn xung quanh
    const sum = new Float64Array((W + 1) * (H + 1))
    for (let y = 0; y < H; y++) {
      let row = 0
      for (let x = 0; x < W; x++) {
        row += lum[y * W + x]
        sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row
      }
    }
    const R = 3
    const mask = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - R)
      const y1 = Math.min(H, y + R + 1)
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - R)
        const x1 = Math.min(W, x + R + 1)
        const s = sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]
        const mean = s / ((x1 - x0) * (y1 - y0))
        const l = lum[y * W + x]
        if ((l > 150 && l - mean > 18) || l > 215) mask[y * W + x] = 1
      }
    }
    const cut = (r: Rect, skip?: (x: number, y: number) => boolean): FxCanvas => {
      const [rx, ry, rw, rh] = r
      const lit = canvas(rw, rh)
      const g = lit.getContext('2d')!
      const out = g.createImageData(rw, rh)
      for (let y = 0; y < rh; y++)
        for (let x = 0; x < rw; x++) {
          const p = (ry + y) * W + rx + x
          if (!mask[p] || skip?.(rx + x, ry + y)) continue
          const o = (y * rw + x) * 4
          out.data[o] = data[p * 4]
          out.data[o + 1] = data[p * 4 + 1]
          out.data[o + 2] = data[p * 4 + 2]
          out.data[o + 3] = 255
        }
      g.putImageData(out, 0, 0)
      // Bản "chưa bật": cùng điểm, màu đục tối, phủ lên lúc đèn đang bật dần
      const off = canvas(rw, rh)
      const og = off.getContext('2d')!
      og.drawImage(lit, 0, 0)
      og.globalCompositeOperation = 'source-atop'
      og.fillStyle = 'rgba(38,32,44,0.82)'
      og.fillRect(0, 0, rw, rh)
      return {lit, off}
    }
    // Sao giấy có quầng riêng, đèn chùm để yên: bỏ cả hai khỏi lớp mái đèn
    const inStar = (x: number, y: number) =>
      STARS.some(([sx, sy, sr]) => (x - sx) ** 2 + (y - sy) ** 2 < (sr + 3) ** 2) ||
      (x >= CHAND[0] && x < CHAND[0] + CHAND[2] && y >= CHAND[1] && y < CHAND[1] + CHAND[3])
    this.canopy = cut(CANOPY, inStar)
    this.trees = TREES.map((t) => cut(t.r))

    // Trường màu đèn: trung bình màu các điểm đèn theo ô 16 px, kèm độ đậm
    const S = 16
    const fw = Math.ceil(W / S)
    const fh = Math.ceil(H / S)
    const field = new Uint8ClampedArray(fw * fh * 4)
    for (let cy = 0; cy < fh; cy++)
      for (let cx = 0; cx < fw; cx++) {
        let r = 0
        let gg = 0
        let b = 0
        let n = 0
        for (let y = cy * S; y < Math.min(H, cy * S + S); y++)
          for (let x = cx * S; x < Math.min(W, cx * S + S); x++) {
            const p = y * W + x
            if (!mask[p]) continue
            r += data[p * 4]
            gg += data[p * 4 + 1]
            b += data[p * 4 + 2]
            n++
          }
        const o = (cy * fw + cx) * 4
        if (n) {
          field[o] = r / n
          field[o + 1] = gg / n
          field[o + 2] = b / n
        }
        field[o + 3] = Math.min(255, (n / (S * S)) * 255 * 5)
      }
    this.field = field
    this.fieldW = fw
    this.fieldH = fh
  }

  // Người đi bộ dừng ngắm hang đá: chỉ ban đêm
  get crecheOpen() {
    return this.night
  }

  update(dt: number, f: XomFrame) {
    this.night = f.night
    this.steady = f.steady
    if (!f.frozen) this.t += dt
    // Giờ chạy liên tục giữa hai lần cập nhật mỗi phút (và khi ?at= đứng yên)
    if (f.now !== this.nowBase) {
      this.nowBase = f.now
      this.nowAt = this.t
    }
    const now = this.nowBase + (this.t - this.nowAt) * 1000

    if (f.night && !this.wasNight) this.warm = 0
    this.wasNight = f.night
    if (f.night) this.warm = Math.min(1, this.warm + dt / WARMUP)

    // 0:00 25/12: 12 tiếng chuông, đèn lóe, bọt dày một phút
    const mid = midnightOf(now)
    const since = (now - mid) / 1000
    if (since >= 0 && since < MIDNIGHT_FX) {
      if (this.bellNight !== mid) {
        this.bellNight = mid
        // Mở trang giữa chừng: chỉ gõ những tiếng còn lại
        this.strokes = Math.min(BELL_STROKES, Math.floor(since / BELL_GAP))
      }
      while (this.strokes < BELL_STROKES && since >= this.strokes * BELL_GAP) {
        this.strokes++
        if (!f.frozen) this.onBell?.()
      }
      this.midnight = MIDNIGHT_FX - since
    } else this.midnight = 0

    // Tuyết: ngày 35%, đêm 45%, giờ bọt của mùa và nửa đêm 25/12 dày
    let target = 0
    if (!f.rain) {
      target = this.midnight > 0 || f.foam ? 1 : f.night ? 0.45 : 0.35
      if (f.brewing) target *= 0.33
    }
    this.foam += (target - this.foam) * Math.min(1, dt / 2.5)
    if (!f.frozen && this.foam > 0.005) {
      const speed = f.brewing ? 0.5 : 1
      // Gió giật: thỉnh thoảng bông gần bị cuốn ngược lên
      const gust = Math.max(0, Math.sin(this.t * 0.17 + 1.3)) ** 8
      for (const s of this.flakes) {
        const lift = gust * [0.9, 1.7, 2.1][s.z]
        s.y += s.v * [1, 1.15, 1.6][s.z] * (1 - lift) * speed * dt
        s.x += [3, 6, 9][s.z] * gust * dt * speed
        if (s.y > IMG_H + 6) {
          s.y = -6
          s.x = Math.random() < 0.45 ? 420 + Math.random() * 290 : Math.random() * IMG_W
        }
        if (s.y < -10) s.y = IMG_H
        if (s.x > IMG_W + 10) s.x -= IMG_W + 20
      }
    }

    // Sao nóc nhà thờ lóe chữ thập
    if (f.night && !f.steady) {
      if (this.cross >= 0) {
        this.cross += dt
        if (this.cross > 0.9) this.cross = -1
      } else {
        this.nextCross -= dt
        if (this.nextCross <= 0) {
          this.cross = 0
          this.nextCross = 6 + Math.random() * 4
        }
      }
    } else this.cross = -1
  }

  private glow(color: string) {
    let c = this.glows.get(color)
    if (!c) {
      c = canvas(64, 64)
      const g = c.getContext('2d')!
      const [r, gr, b] = rgbOf(color)
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      grad.addColorStop(0, `rgba(${r},${gr},${b},1)`)
      grad.addColorStop(0.35, `rgba(${r},${gr},${b},0.42)`)
      grad.addColorStop(1, `rgba(${r},${gr},${b},0)`)
      g.fillStyle = grad
      g.fillRect(0, 0, 64, 64)
      this.glows.set(color, c)
    }
    return c
  }

  // Lấy các điểm đèn của `fx` ở chỗ `paint` tô (độ đậm = alpha), vẽ lên ctx kiểu cộng sáng
  // kèm một lớp quầng mềm. off = true: phủ bản tối (đèn chưa bật) bằng source-over
  private through(ctx: CanvasRenderingContext2D, fx: FxCanvas, r: Rect, ox: number, oy: number, alpha: number, paint: (g: CanvasRenderingContext2D) => void, off = false) {
    if (alpha <= 0.01) return
    const [x, y, w, h] = r
    const tmp = this.tmp
    if (tmp.width !== w || tmp.height !== h) {
      tmp.width = w
      tmp.height = h
    }
    const g = tmp.getContext('2d')!
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, w, h)
    paint(g)
    g.globalCompositeOperation = 'source-in'
    g.drawImage(off ? fx.off : fx.lit, 0, 0)
    const prev = ctx.globalAlpha
    if (off) {
      ctx.globalAlpha = prev * alpha
      ctx.drawImage(tmp, ox + x, oy + y)
      ctx.globalAlpha = prev
      return
    }
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = prev * alpha
    ctx.drawImage(tmp, ox + x, oy + y)
    // Quầng: thu ¼ rồi phóng lại có làm mịn
    const bw = Math.ceil(w / 4)
    const bh = Math.ceil(h / 4)
    const bloom = this.bloom
    if (bloom.width !== bw || bloom.height !== bh) {
      bloom.width = bw
      bloom.height = bh
    }
    const bg = bloom.getContext('2d')!
    bg.clearRect(0, 0, bw, bh)
    bg.imageSmoothingEnabled = true
    bg.drawImage(tmp, 0, 0, bw, bh)
    const smooth = ctx.imageSmoothingEnabled
    ctx.imageSmoothingEnabled = true
    ctx.globalAlpha = prev * alpha * 0.35
    ctx.drawImage(bloom, ox + x - 2, oy + y - 2, w + 4, h + 4)
    ctx.imageSmoothingEnabled = smooth
    ctx.globalAlpha = prev
    ctx.globalCompositeOperation = 'source-over'
  }

  // Sau ảnh phố, trước người đi bộ / xe: đèn, hang đá, vũng sáng. ox, oy = góc ảnh 1120 trên canvas
  drawBack(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    if (!this.night) return
    const t = this.steady ? 0 : this.t
    const warm = this.warm
    const flash = this.midnight > 0 ? Math.max(0, (this.midnight - (MIDNIGHT_FX - 8)) / 8) ** 0.7 * (0.6 + 0.4 * Math.abs(Math.sin(this.t * 6))) : 0
    const [hx, hy] = CANOPY_HUB
    const maxR = 360

    if (this.ready && this.canopy) {
      // Đèn đang bật dần: phủ bản tối lên chỗ sóng "bật" chưa tới
      if (warm < 1) {
        const on = warm * (maxR + 40)
        this.through(ctx, this.canopy, CANOPY, ox, oy, 1, (g) => {
          const grad = g.createRadialGradient(hx - CANOPY[0], hy - CANOPY[1], Math.max(0, on - 30), hx - CANOPY[0], hy - CANOPY[1], on + 1)
          grad.addColorStop(0, 'rgba(0,0,0,0)')
          grad.addColorStop(1, 'rgba(0,0,0,1)')
          g.fillStyle = grad
          g.fillRect(0, 0, CANOPY[2], CANOPY[3])
        }, true)
        TREES.forEach((tr, i) => {
          const y = tr.base - clamp01(warm * 1.25 - i * 0.12) * (tr.base - tr.tip + 10) - tr.r[1]
          this.through(ctx, this.trees[i], tr.r, ox, oy, 1, (g) => {
            g.fillStyle = '#000'
            g.fillRect(0, 0, tr.r[2], Math.max(0, y))
          }, true)
        })
      }

      // Mái đèn: hai vòng sóng lan từ đèn chùm ra hai bên
      const period = 4.2
      this.through(ctx, this.canopy, CANOPY, ox, oy, (this.steady ? 0.22 : 0.8) * warm + flash, (g) => {
        g.fillStyle = 'rgba(0,0,0,0.08)'
        g.fillRect(0, 0, CANOPY[2], CANOPY[3])
        if (this.steady) return
        for (const k of [0, 0.5]) {
          const r = (((t / period + k) % 1) * (maxR + 60)) | 0
          const grad = g.createRadialGradient(hx - CANOPY[0], hy - CANOPY[1], Math.max(0, r - 22), hx - CANOPY[0], hy - CANOPY[1], r + 10)
          grad.addColorStop(0, 'rgba(0,0,0,0)')
          grad.addColorStop(0.7, 'rgba(0,0,0,1)')
          grad.addColorStop(1, 'rgba(0,0,0,0)')
          g.fillStyle = grad
          g.fillRect(0, 0, CANOPY[2], CANOPY[3])
        }
      })

      // Cây thông: đèn chảy từ đỉnh xuống
      TREES.forEach((tr, i) => {
        this.through(ctx, this.trees[i], tr.r, ox, oy, (this.steady ? 0.25 : 0.75) * warm + flash, (g) => {
          if (this.steady) {
            g.fillStyle = '#000'
            g.fillRect(0, 0, tr.r[2], tr.r[3])
            return
          }
          const span = tr.base - tr.tip + 50
          for (const k of [0, 0.5]) {
            const y = tr.tip - tr.r[1] + ((t / 3.4 + tr.lag + k) % 1) * span - 20
            const grad = g.createLinearGradient(0, y - 30, 0, y + 6)
            grad.addColorStop(0, 'rgba(0,0,0,0)')
            grad.addColorStop(0.8, 'rgba(0,0,0,1)')
            grad.addColorStop(1, 'rgba(0,0,0,0)')
            g.fillStyle = grad
            g.fillRect(0, y - 30, tr.r[2], 36)
          }
        })
      })
    }

    ctx.globalCompositeOperation = 'lighter'
    const prev = ctx.globalAlpha
    // Sao giấy thở lệch nhịp, bật lần lượt lúc vào đêm
    STARS.forEach(([sx, sy, sr, c], i) => {
      const on = clamp01(warm * 1.6 - i * 0.05)
      const breath = this.steady ? 0.7 : 0.55 + 0.45 * Math.sin(t * 0.9 + i * 1.7)
      ctx.globalAlpha = prev * Math.min(1, (0.1 + 0.16 * breath) * on + flash * 0.5)
      const R = sr * 3.4
      ctx.drawImage(this.glow(c), ox + sx - R, oy + sy - R, R * 2, R * 2)
    })
    // Viền đèn mái nhà: một vệt sáng quét ngang chậm
    if (!this.steady) {
      for (const [x, y, c] of XOM_DAO_BULBS) {
        if (TREES.some((tr) => x >= tr.r[0] && x < tr.r[0] + tr.r[2] && y >= tr.r[1])) continue
        const w = Math.max(0, Math.sin(x / 46 - t * 1.6)) ** 12
        if (w < 0.05) continue
        ctx.globalAlpha = prev * 0.5 * w * warm
        ctx.drawImage(this.glow(FLASH_COLORS[c] ?? FLASH_COLORS[0]), ox + x - 9, oy + y - 9, 18, 18)
      }
    }
    // Hang đá: quầng ấm như ánh nến (hai nhịp lắc chồng nhau nên không đều)
    const flick = this.steady ? 0.85 : 0.8 + 0.12 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 13.1 + 1.7)
    ctx.globalAlpha = prev * 0.42 * flick * warm
    ctx.drawImage(this.glow('#ffc070'), ox + CRECHE.x - CRECHE.rx * 1.6, oy + CRECHE.y - CRECHE.ry * 1.9, CRECHE.rx * 3.2, CRECHE.ry * 3.6)
    ctx.globalAlpha = prev * 0.3 * flick * warm
    ctx.drawImage(this.glow('#ffd98a'), ox + CRECHE.x - CRECHE.rx * 2, oy + CRECHE.floor - 10, CRECHE.rx * 4, 22)

    // Vũng sáng: mỗi vũng sáng lên khi sóng mái đèn đi qua trên đầu
    POOLS.forEach(([px, py, pr, c]) => {
      const d = Math.hypot(px - hx, (py - hy) * 0.5)
      const wave = this.steady ? 0.5 : Math.max(...[0, 0.5].map((k) => Math.max(0, 1 - Math.abs((((t / 4.2 + k) % 1) * 420 - d) / 70))))
      ctx.globalAlpha = prev * (0.1 + 0.22 * wave) * warm + flash * 0.3
      ctx.drawImage(this.glow(c), ox + px - pr * 1.6, oy + py - pr * 0.45, pr * 3.2, pr * 0.9)
    })

    // Sao nóc nhà thờ: chữ thập dài ra rồi tắt dần
    const [cx, cy] = CHURCH_STAR
    ctx.globalAlpha = prev * (0.35 + flash * 0.6) * warm
    ctx.drawImage(this.glow('#fff1c0'), ox + cx - 14, oy + cy - 14, 28, 28)
    const k = this.cross >= 0 ? Math.sin((this.cross / 0.9) * Math.PI) : flash
    if (k > 0.02) {
      const len = Math.round(4 + k * 14) & ~1
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = prev * Math.min(1, k * 1.3)
      ctx.fillStyle = '#fffbe8'
      ctx.fillRect(ox + cx - len, oy + cy - 1, len * 2, 2)
      ctx.fillRect(ox + cx - 1, oy + cy - len, 2, len * 2)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = prev
  }

  // Trong khung phố, trước người đi bộ (sau kính): tuyết bọt của xóm
  drawFront(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    if (this.foam < 0.01) return
    const n = Math.round(this.flakes.length * this.foam)
    const field = this.field
    const prev = ctx.globalAlpha
    for (let i = 0; i < n; i++) {
      const s = this.flakes[i]
      const sway = [4, 7, 11][s.z]
      const px = s.x + Math.sin(this.t * s.f + s.p) * sway + Math.sin(this.t * s.f * 0.41 + s.p * 2) * sway * 0.5
      const x = Math.round((ox + px) / 2) * 2
      const y = Math.round((oy + s.y) / 2) * 2
      // Nhuốm màu đèn quanh chỗ bông đang bay
      let r = 236
      let g = 240
      let b = 252
      if (field && this.night) {
        const fx = Math.max(0, Math.min(this.fieldW - 1, Math.floor(px / 16)))
        const fy = Math.max(0, Math.min(this.fieldH - 1, Math.floor(s.y / 16)))
        const o = (fy * this.fieldW + fx) * 4
        const k = (field[o + 3] / 255) * 0.75
        r = r * (1 - k) + field[o] * k
        g = g * (1 - k) + field[o + 1] * k
        b = b * (1 - k) + field[o + 2] * k
      }
      const col = `rgb(${r | 0},${g | 0},${b | 0})`
      if (s.z === 2) {
        // Cụm bọt sát kính: quầng mờ + khối tròn 6 px
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = prev * 0.22 * s.a
        ctx.drawImage(this.glow('#ffffff'), x - 11, y - 11, 28, 28)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = prev * s.a
        // Ban ngày nền sáng: bóng xanh xám dưới bông cho khỏi chìm vào trời
        if (!this.night) {
          ctx.fillStyle = 'rgba(96,110,140,0.55)'
          ctx.fillRect(x, y + 6, 4, 2)
          ctx.fillRect(x + 6, y + 2, 2, 2)
        }
        ctx.fillStyle = col
        ctx.fillRect(x, y - 2, 4, 8)
        ctx.fillRect(x - 2, y, 8, 4)
      } else if (s.z === 1) {
        // Bọt to, méo: không phải bông tuyết sáu cánh
        ctx.globalAlpha = prev * s.a * 0.95
        if (!this.night) {
          ctx.fillStyle = 'rgba(96,110,140,0.55)'
          ctx.fillRect(x + 2, y + 4, 2, 2)
        }
        ctx.fillStyle = col
        ctx.fillRect(x, y, 4, 4)
        if (s.p > 3) ctx.fillRect(x + 4, y + 2, 2, 2)
      } else {
        ctx.globalAlpha = prev * s.a * 0.85
        ctx.fillStyle = col
        ctx.fillRect(x, y, 2, 2)
      }
    }
    ctx.globalAlpha = prev
  }
}
