// Xóm đạo đêm Noel (sau công tắc Studio xomFxOpen, ?xomfx=1): giữ nguyên ảnh, chỉ cho đèn vẽ
// sẵn trong ảnh sống dậy và thêm không khí. Không thêm người: đông quá làm cảnh loãng.
//
//  - Đèn giăng mái hẻm: sóng sáng lan từ đèn chùm ra hai bên
//  - Đèn chùm giữa hẻm giữ nguyên như ảnh (user chê khi có vệt sáng chạy)
//  - Hai cây thông: đèn chảy từ đỉnh xuống, hai cây lệch nhịp
//  - Sao lớn thở quầng, sao nóc nhà thờ thỉnh thoảng lóe chữ thập
//  - Hang đá: quầng ấm như ánh nến, hắt xuống vỉa hè; kim tuyến vàng bạc vắt trên vòm, lóe sáng
//  - Bảng neon MERRY CHRISTMAS gác trên cổng hẻm (ngày: chữ sơn trên gỗ)
//  - Vũng sáng nhiều màu dưới mái đèn, sáng lên khi sóng đi qua
//  - Tuyết rơi chậm cả ngày lẫn đêm, gió nhẹ thổi ngang, đọng dần trên mép mái, lan can, cột
//    cổng (hang đá và mặt đất không phủ: user chê, hang đá để kim tuyến); đêm bay qua đèn nào ửng màu đèn đó
//  - 0:00 ngày 25/12: chuông nhà thờ 12 tiếng, đèn lóe đồng loạt, bọt phun dày một phút
//
// Ban ngày chỉ còn tuyết rơi nhẹ, đèn để yên như ảnh. Vừa chuyển sang đêm (hoặc vừa tới xóm lúc đêm): đèn bật dần trong 4 giây.
// Điểm đèn tách thẳng từ ảnh đêm lúc chạy (sáng hơn hẳn xung quanh), nên hiệu ứng đi theo vị
// trí, không cần biết bóng nào thuộc dây nào. Toạ độ theo px ảnh 1120.

import {XOM_DAO_BULBS} from './xom-dao-bulbs'
import {layout, NEON_RGB} from './facade'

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

// Kim tuyến vắt trên vòm đá của hang (không đè lên tượng): elip (tâm, bán trục, px ảnh), móc mỗi
// 35°, võng sâu giữa hai móc cho ra hình chữ U (võng nông trên vòm cong trông như răng cưa); vàng và
// đỏ xen kẽ (bạc lẫn với tuyết)
const TINSEL = {cx: 193, cy: 416, rx: 62, ry: 82, from: 200, to: 340, step: 35, sag: 12}

// Bảng neon MERRY CHRISTMAS gác trên hai trụ đèn cổng hẻm (user chọn, che mái nhà thờ là chấp nhận):
// tâm ngang, mép trên hàng chữ, cỡ 1 pixel chữ (px ảnh)
const SIGN = {cx: 557, y: 268, u: 3}
const SIGN_TEXT = 'MERRY CHRISTMAS'
const SIGN_SPLIT = 5 // 5 chữ đầu đỏ, còn lại xanh lá
// M 3 ô chỉ khác H một hàng, nhìn xa đọc thành HERRY CHRISTHAS: bảng dùng M rộng 5
const SIGN_GLYPHS = {M: '#...# ##.## #.#.# #...# #...#'}
// Chân bảng gác xuống đỉnh hai trụ: lệch so với tâm bảng (px ảnh), không theo bề rộng bảng
const SIGN_LEGS = [-90, 86]

const BELL_STROKES = 12
const BELL_GAP = 2.4
const MIDNIGHT_FX = 60
// Bật dần khi vào đêm
const WARMUP = 4

type FxCanvas = {lit: HTMLCanvasElement; off: HTMLCanvasElement}
// Bông tuyết: z xa → gần, v tốc rơi (px ảnh/giây), amp/f biên độ và nhịp đung đưa, a độ đậm
type Flake = {x: number; y: number; z: Layer; v: number; amp: number; f: number; p: number; a: number}
// 0 màn tuyết xa (sau người đi bộ) · 1, 2 bông tròn 4 / 6 px · 3 bông tuyết cánh to, trước kính
type Layer = 0 | 1 | 2 | 3
const LAYER_COUNT: [number, number][] = [
  [240, 140],
  [80, 50],
  [36, 24],
  [8, 6],
]

// Bông tuyết cánh (ô 1 = lõi trắng, 2 = đầu cánh xanh nhạt). Hai khung: cánh thẳng / cánh chéo có
// nhánh, đổi qua lại như bông đang xoay
const CRYSTALS: string[][] = [
  ['...2...', '.2.1.2.', '..111..', '2111112', '..111..', '.2.1.2.', '...2...'],
  ['2..1..2', '.1.1.1.', '..111..', '1111111', '..111..', '.1.1.1.', '2..1..2'],
]
const CRYSTALS_BIG: string[][] = [
  ['....2....', '.2..1..2.', '..1.1.1..', '...111...', '211111112', '...111...', '..1.1.1..', '.2..1..2.', '....2....'],
  ['2...1...2', '.1..1..1.', '..1.1.1..', '...111...', '111111111', '...111...', '..1.1.1..', '.1..1..1.', '2...1...2'],
]

// Chỗ tuyết đọng (px ảnh 1120, đo trên ảnh): mép trên mái, lan can, gờ tường, đỉnh cột cổng, rào
// (hang đá để trống cho kim tuyến). [x0, y0, x1, y1]: y0 ≠ y1 là mái nghiêng
const LEDGES: [number, number, number, number][] = [
  [0, 74, 90, 74],
  [102, 70, 222, 70],
  [232, 84, 395, 84],
  [102, 200, 220, 200],
  [100, 248, 222, 248],
  [236, 248, 402, 248],
  [200, 299, 235, 299],
  [350, 304, 428, 304],
  [429, 295, 452, 295],
  [365, 252, 470, 278],
  [740, 13, 870, 13],
  [760, 75, 885, 75],
  [895, 68, 1018, 68],
  [1025, 98, 1120, 98],
  [895, 202, 1018, 202],
  [760, 235, 885, 235],
  [895, 247, 1020, 247],
  [1020, 247, 1120, 247],
  [662, 295, 685, 295],
  [685, 305, 765, 305],
  [765, 300, 785, 300],
  [805, 305, 885, 305],
  [908, 305, 980, 305],
  [982, 300, 1005, 300],
  [640, 278, 750, 252],
]

export type XomFrame = {
  night: boolean
  time: 'morning' | 'afternoon' | 'night'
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
  private layers: Flake[][] = [[], [], [], []]
  private crystals: HTMLCanvasElement[] = []
  private bumps: number[] = []
  // Độ dày tuyết đọng 0…1: dày dần khi tuyết rơi, mưa thì tan
  private settled = 0
  private time: 'morning' | 'afternoon' | 'night' = 'night'
  private nextCross = 4
  private cross = -1
  private midnight = 0 // giây còn lại của màn lóe nửa đêm
  private strokes = 0 // số tiếng chuông đã gõ đêm nay
  private bellNight = 0
  private nowBase = 0
  private nowAt = 0

  constructor() {
    const r = rng(2412)
    // Máy yếu / màn nhỏ: bớt bông
    const lite = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4
    LAYER_COUNT.forEach(([full, few], z) => {
      for (let i = 0; i < (lite ? few : full); i++) {
        this.layers[z].push({
          x: r() * IMG_W,
          y: r() * IMG_H,
          z: z as Layer,
          v: [4, 8, 11, 12][z] + r() * [3, 4, 4, 5][z],
          amp: [2, 5, 8, 16][z] + r() * [2, 4, 5, 10][z],
          f: z === 3 ? 0.5 + r() * 0.4 : 0.9 + r() * 1.5,
          p: r() * 6.28,
          a: 0.6 + r() * 0.4,
        })
      }
    })
    // Mép tuyết đọng gồ ghề: mỗi ô 2 px một độ dày riêng, cố định để tuyết không "sôi"
    for (let i = 0; i < 2048; i++) this.bumps.push(r())
  }

  // Bông tuyết cánh dựng sẵn: [khung][nhỏ/to] → canvas, ô 2 px (nhỏ) / 3 px (to, gần kính hơn)
  private crystal(frame: number, big: boolean, dark = false) {
    const key = frame * 4 + (big ? 2 : 0) + (dark ? 1 : 0)
    let c = this.crystals[key]
    if (!c) {
      const rows = (big ? CRYSTALS_BIG : CRYSTALS)[frame]
      const u = big ? 3 : 2
      c = canvas(rows.length * u + u, rows.length * u + u)
      const g = c.getContext('2d')!
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '.') continue
          g.fillStyle = dark ? '#5c6a8a' : row[i] === '1' ? '#ffffff' : '#cfe2ff'
          g.fillRect(i * u, j * u, u, u)
        }
      })
      this.crystals[key] = c
    }
    return c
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
    this.time = f.time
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
      // Gió nhẹ đổi chiều rất chậm, thỉnh thoảng một cơn mạnh hơn làm bông rơi chậm lại, trôi ngang
      const gust = Math.max(0, Math.sin(this.t * 0.11 + 1.3)) ** 10
      const wind = 2.5 * Math.sin(this.t * 0.045) + gust * 9
      for (const layer of this.layers)
        for (const s of layer) {
          const depth = [0.4, 0.8, 1, 1.4][s.z]
          s.y += s.v * (1 - gust * 0.45) * speed * dt
          s.x += wind * depth * speed * dt
          if (s.y > IMG_H + 24) {
            s.y = -24 - Math.random() * 30
            s.x = Math.random() * IMG_W
          }
          if (s.x > IMG_W + 30) s.x -= IMG_W + 60
          else if (s.x < -30) s.x += IMG_W + 60
        }
    }
    // Tuyết đọng: vào xóm đã thấy một lớp mỏng, rơi càng lâu càng dày (khoảng 3 phút là đầy)
    if (f.rain) this.settled = Math.max(0, this.settled - dt / 60)
    else if (this.foam > 0.05) this.settled = Math.min(1, Math.max(this.settled, 0.45) + (dt / 180) * this.foam * 2)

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
    this.drawSettled(ctx, ox, oy)
    this.drawTinsel(ctx, ox, oy)
    this.drawSign(ctx, ox, oy)
    if (this.foam > 0.01) this.drawFar(ctx, ox, oy)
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
  // Kim tuyến vàng đỏ vắt thành từng võng trên vòm hang, thỉnh thoảng một điểm lóe sáng
  private drawTinsel(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    const {cx, cy, rx, ry, from, to, step, sag} = TINSEL
    const at = (deg: number): [number, number] => [cx + Math.cos((deg * Math.PI) / 180) * rx, cy + Math.sin((deg * Math.PI) / 180) * ry]
    const prev = ctx.globalAlpha
    const t = this.steady ? 0 : this.t
    let n = 0
    for (let a = from; a < to; a += step) {
      const [x0, y0] = at(a)
      const [x1, y1] = at(Math.min(to, a + step))
      const len = Math.hypot(x1 - x0, y1 - y0)
      for (let d = 0; d <= len; d += 2) {
        const u = d / len
        const x = Math.round((ox + x0 + (x1 - x0) * u) / 2) * 2
        const y = Math.round((oy + y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag) / 2) * 2
        const k = n++
        // Sợi xù: dải dày 6 px, mỗi ô một sắc, mép trên sáng, mép dưới tối
        const red = Math.round((a - from) / step) % 2 === 1
        const pal = red ? ['#ffb4a4', '#ec4a3a', '#b52a22', '#6e1814'] : ['#fff3b0', '#ffd34d', '#e0a020', '#9c6a12']
        const h1 = this.bumps[(k * 7) & 2047]
        const h2 = this.bumps[(k * 13 + 5) & 2047]
        ctx.globalAlpha = prev
        ctx.fillStyle = pal[h1 < 0.4 ? 0 : 1]
        ctx.fillRect(x, y - 2, 2, 2)
        ctx.fillStyle = pal[h2 < 0.5 ? 1 : 2]
        ctx.fillRect(x, y, 2, 2)
        ctx.fillStyle = pal[3]
        ctx.fillRect(x, y + 2, 2, 2)
        // Sợi tua lòi ra trên / dưới cho xù
        if (h1 > 0.8) {
          ctx.fillStyle = pal[0]
          ctx.fillRect(x, y - 4, 2, 2)
        }
        if (h2 > 0.85) {
          ctx.fillStyle = pal[2]
          ctx.fillRect(x, y + 4, 2, 2)
        }
        // Lóe: mỗi điểm một nhịp riêng, sáng chớp rồi tắt
        const g = Math.sin(t * 2.3 + k * 1.91) * Math.sin(t * 0.7 + k * 0.37) - 0.9
        if (g > 0) {
          const s = g / 0.1
          const L = 2 + Math.round(s) * 2
          ctx.globalAlpha = prev * Math.min(1, s * 1.4)
          ctx.fillStyle = '#fffbe8'
          ctx.fillRect(x - L + 1, y, L * 2, 2)
          ctx.fillRect(x, y - L + 1, 2, L * 2)
          if (this.night) {
            ctx.globalCompositeOperation = 'lighter'
            ctx.globalAlpha = prev * 0.35 * s
            ctx.drawImage(this.glow('#ffe7a0'), x - 8, y - 8, 18, 18)
            ctx.globalCompositeOperation = 'source-over'
          }
        }
      }
    }
    ctx.globalAlpha = prev
  }

  // Bảng neon MERRY CHRISTMAS trên tấm bảng tối có viền bóng đèn chạy. Ban ngày: chữ sơn trên gỗ
  private drawSign(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    const {cx, y, u} = SIGN
    const {px, width} = layout(SIGN_TEXT, SIGN_GLYPHS)
    const left = Math.round((cx - (width * u) / 2) / 2) * 2
    const X = ox + left
    const Y = oy + y
    const pad = u * 3
    const bw = width * u + pad * 2
    const bh = 5 * u + pad * 2
    const night = this.night
    const prev = ctx.globalAlpha
    const t = this.steady ? 0 : this.t
    // Chân gác xuống đỉnh trụ
    ctx.fillStyle = night ? '#16121c' : '#3a2c22'
    for (const dx of SIGN_LEGS) ctx.fillRect(ox + cx + dx, Y - pad + bh, 4, 6)
    // Bảng: viền tối, lòng bảng
    ctx.fillStyle = night ? '#100c14' : '#3e2a1d'
    ctx.fillRect(X - pad - 2, Y - pad - 2, bw + 4, bh + 4)
    ctx.fillStyle = night ? '#1d1724' : this.time === 'afternoon' ? '#7d5233' : '#6b4a33'
    ctx.fillRect(X - pad, Y - pad, bw, bh)
    // Bóng đèn viền bảng chạy vòng (đêm), ngày là đui kem
    const bulbs: [number, number][] = []
    for (let bx = 0; bx < bw; bx += 8) bulbs.push([X - pad + bx + 2, Y - pad - 1], [X - pad + bx + 2, Y - pad + bh - 1])
    bulbs.forEach(([bx, by], i) => {
      const on = night && this.warm > 0.5 && (this.steady || Math.floor(t * 6 - i / 2) % 3 !== 0)
      ctx.globalAlpha = prev
      ctx.fillStyle = on ? '#ffe2a0' : '#8a7a60'
      ctx.fillRect(bx, by, 2, 2)
      if (on) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = prev * 0.3
        ctx.drawImage(this.glow('#ffcf86'), bx - 6, by - 6, 14, 14)
        ctx.globalCompositeOperation = 'source-over'
      }
    })
    ctx.globalAlpha = prev
    const colorOf = (i: number) => NEON_RGB[i < SIGN_SPLIT ? 'red' : 'green']
    if (!night) {
      // Chữ sơn: đỏ / xanh trầm trên gỗ
      for (const [x, yy, i] of px) {
        ctx.fillStyle = i < SIGN_SPLIT ? '#d94a3c' : '#4c9a5e'
        ctx.fillRect(X + x * u, Y + yy * u, u, u)
      }
      return
    }
    // Neon: bật từng chữ khi vào đêm / mỗi vòng, sáng đều, thỉnh thoảng một chữ chập chờn
    const letters = SIGN_TEXT.replace(/ /g, '').length
    const cyc = t % 12
    const shown = this.steady ? letters : cyc < 2.4 ? Math.floor((cyc / 2.4) * (letters + 1)) : letters
    const flick = !this.steady && t % 17 < 0.6 ? Math.floor(t / 17) % letters : -1
    const lit = (i: number) => this.warm > 0.3 && i < shown && (i !== flick || Math.floor(t * 14) % 2 === 0)
    for (const [x, yy, i] of px) {
      const [r, g, b] = colorOf(i)
      if (lit(i)) continue
      ctx.fillStyle = `rgb(${Math.round(r * 0.3)},${Math.round(g * 0.25)},${Math.round(b * 0.3)})`
      ctx.fillRect(X + x * u, Y + yy * u, u, u)
    }
    // Quầng chung nằm dưới chữ (không loang từng điểm: nét sát nhau, loang ra là nhoè thành mảng)
    if (shown > 0) {
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = prev * 0.32 * this.warm
      ctx.drawImage(this.glow('#ff6a5a'), X - pad - 16, Y - pad - 18, bw / 2 + 24, bh + 36)
      ctx.drawImage(this.glow('#5aff9a'), X - pad + bw / 2 - 8, Y - pad - 18, bw / 2 + 24, bh + 36)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = prev
    }
    // Ống neon: viền màu đậm, lõi sáng gần trắng ở giữa mỗi điểm chữ
    for (const [x, yy, i] of px) {
      if (!lit(i)) continue
      const [r, g, b] = colorOf(i)
      ctx.fillStyle = `rgb(${r},${g},${b})`
      ctx.fillRect(X + x * u, Y + yy * u, u, u)
    }
    const core = Math.max(1, u - 2)
    for (const [x, yy, i] of px) {
      if (!lit(i)) continue
      ctx.fillStyle = i < SIGN_SPLIT ? '#ffe4e0' : '#e6fff0'
      ctx.fillRect(X + x * u + (u - core) / 2, Y + yy * u + (u - core) / 2, core, core)
    }
    ctx.globalAlpha = prev
  }

  // Màu bông theo giờ; ban đêm ửng nhẹ màu đèn quanh chỗ bông đang bay
  private flakeColor(px: number, py: number): [number, number, number, number] {
    let r = 244
    let g = 247
    let b = 255
    let lit = 0
    const field = this.field
    if (field && this.night) {
      const fx = Math.max(0, Math.min(this.fieldW - 1, Math.floor(px / 16)))
      const fy = Math.max(0, Math.min(this.fieldH - 1, Math.floor(py / 16)))
      const o = (fy * this.fieldW + fx) * 4
      lit = field[o + 3] / 255
      const k = lit * 0.35
      r = r * (1 - k) + field[o] * k
      g = g * (1 - k) + field[o + 1] * k
      b = b * (1 - k) + field[o + 2] * k
    } else if (this.time === 'afternoon') {
      g -= 6
      b -= 16
    }
    return [r | 0, g | 0, b | 0, lit]
  }

  // Bông chao lượn: một nhịp chính và một nhịp chậm chồng lên
  private sway(s: Flake) {
    return s.x + Math.sin(this.t * s.f + s.p) * s.amp + Math.sin(this.t * s.f * 0.37 + s.p * 2) * s.amp * 0.4
  }

  // Màn tuyết xa: bông 2 px mờ, sau người đi bộ
  private drawFar(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    const list = this.layers[0]
    const n = Math.round(list.length * this.foam)
    const prev = ctx.globalAlpha
    ctx.fillStyle = this.night ? '#d4dcf2' : this.time === 'afternoon' ? '#fff1e2' : '#ffffff'
    for (let i = 0; i < n; i++) {
      const s = list[i]
      ctx.globalAlpha = prev * s.a * (this.night ? 0.55 : 0.75)
      ctx.fillRect(Math.round((ox + this.sway(s)) / 2) * 2, Math.round((oy + s.y) / 2) * 2, 2, 2)
    }
    ctx.globalAlpha = prev
  }

  // Trong khung phố, trước người đi bộ: bông tròn và vài bông tuyết cánh lớn sát kính
  drawFront(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    if (this.foam < 0.01) return
    const prev = ctx.globalAlpha
    const shade = this.night ? null : 'rgba(92,106,138,0.5)'
    for (const z of [1, 2] as const) {
      const list = this.layers[z]
      const n = Math.round(list.length * this.foam)
      for (let i = 0; i < n; i++) {
        const s = list[i]
        const px = this.sway(s)
        const x = Math.round((ox + px) / 2) * 2
        const y = Math.round((oy + s.y) / 2) * 2
        const [r, g, b] = this.flakeColor(px, s.y)
        const col = `rgb(${r},${g},${b})`
        const d = z === 1 ? 4 : 6
        if (shade) {
          ctx.globalAlpha = prev * s.a
          ctx.fillStyle = shade
          ctx.fillRect(x, y + d, d, 2)
        }
        if (z === 2) {
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = prev * 0.14 * s.a
          ctx.drawImage(this.glow('#ffffff'), x - 10, y - 10, 26, 26)
          ctx.globalCompositeOperation = 'source-over'
        }
        ctx.fillStyle = col
        ctx.globalAlpha = prev * s.a * (z === 1 ? 0.85 : 1)
        ctx.fillRect(x, y, d, d)
        // Viền nhạt bốn phía cho tròn
        ctx.globalAlpha = prev * s.a * 0.35
        ctx.fillRect(x - 2, y + 2, 2, d - 4 || 2)
        ctx.fillRect(x + d, y + 2, 2, d - 4 || 2)
        ctx.fillRect(x + 2, y - 2, d - 4 || 2, 2)
        ctx.fillRect(x + 2, y + d, d - 4 || 2, 2)
      }
    }
    // Bông tuyết cánh: ít thôi, chậm, khung đổi qua lại như đang xoay, lóe sáng khi bay qua đèn
    const list = this.layers[3]
    const n = Math.round(list.length * Math.min(1, this.foam * 1.6))
    for (let i = 0; i < n; i++) {
      const s = list[i]
      const big = i % 3 === 0
      const frame = Math.floor(this.t * 0.7 + s.p) % 2
      const img = this.crystal(frame, big)
      const px = this.sway(s)
      const x = Math.round(ox + px)
      const y = Math.round(oy + s.y)
      const [, , , lit] = this.flakeColor(px, s.y)
      if (shade) {
        // Bóng xanh xám lệch xuống để bông trắng nổi trên trời sáng
        ctx.globalAlpha = prev * 0.45
        ctx.drawImage(this.crystal(frame, big, true), x + 2, y + 2)
      }
      if (lit > 0.25 || big) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = prev * (0.12 + lit * 0.35) * (0.7 + 0.3 * Math.sin(this.t * 3 + s.p))
        const R = img.width * 1.4
        ctx.drawImage(this.glow('#e8f0ff'), x + img.width / 2 - R / 2, y + img.height / 2 - R / 2, R, R)
        ctx.globalCompositeOperation = 'source-over'
      }
      ctx.globalAlpha = prev * s.a
      ctx.drawImage(img, x, y)
    }
    ctx.globalAlpha = prev
  }

  // Tuyết đọng trên mép mái, lan can, cột cổng. Sau ảnh, trước người đi bộ
  drawSettled(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    if (this.settled < 0.02) return
    const k = this.settled
    const night = this.night
    // Màu tuyết theo giờ: đêm xanh lam nhạt, chiều ửng vàng
    const [top, body, under] = night ? ['#c9d3ee', '#a9b5d6', '#6c7699'] : this.time === 'afternoon' ? ['#fff6ea', '#f1e3d2', '#b9a99a'] : ['#ffffff', '#eef3fb', '#aab6cc']
    const prev = ctx.globalAlpha
    let seed = 0
    for (const [x0, y0, x1, y1] of LEDGES) {
      for (let x = x0; x < x1; x += 2) {
        const bump = this.bumps[(seed++ * 7) & 2047]
        const yy = y0 + ((y1 - y0) * (x - x0)) / Math.max(1, x1 - x0)
        // Dày 2–6 px theo độ đọng, mép hai đầu mỏng dần
        const edge = Math.min(1, (x - x0) / 8, (x1 - x) / 8)
        const h = Math.round(((2 + bump * 4) * k * edge) / 2) * 2
        if (h <= 0) continue
        const X = ox + x
        const Y = Math.round((oy + yy) / 2) * 2
        ctx.globalAlpha = prev
        ctx.fillStyle = under
        ctx.fillRect(X, Y, 2, 2)
        ctx.fillStyle = body
        ctx.fillRect(X, Y - h, 2, h)
        ctx.fillStyle = top
        ctx.fillRect(X, Y - h, 2, 2)
      }
    }
    ctx.globalAlpha = prev
  }
}
