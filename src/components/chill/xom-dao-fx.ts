// Xóm đạo đêm Noel (sau công tắc Studio xomFxOpen, ?xomfx=1): giữ nguyên ảnh, chỉ cho đèn vẽ
// sẵn trong ảnh sống dậy và thêm không khí. Không thêm người: đông quá làm cảnh loãng.
//
//  - Đèn giăng mái hẻm: sóng sáng lan từ đèn chùm ra hai bên
//  - Đèn chùm giữa hẻm giữ nguyên như ảnh (user chê khi có vệt sáng chạy)
//  - Hai cây thông: đèn chảy từ đỉnh xuống, hai cây lệch nhịp
//  - Sao lớn thở quầng, sao nóc nhà thờ thỉnh thoảng lóe chữ thập
//  - Hang đá: quầng ấm như ánh nến, hắt xuống vỉa hè
//  - Vũng sáng nhiều màu dưới mái đèn, sáng lên khi sóng đi qua
//  - Tuyết rơi chậm cả ngày lẫn đêm, gió nhẹ thổi ngang, đọng dần trên mép mái, lan can, cột
//    cổng, hang đá và dọc vỉa hè; đêm bay qua đèn nào ửng màu đèn đó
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

// Mặt đất phủ tuyết (px ảnh): vỉa hè, bó vỉa, lòng đường (trừ vệt bánh xe ở hai làn), nền hẻm
const WALK_TOP = 404
const CURB = 436
const ROAD_TOP = 440
const TRACKS = [452, 470]
const ALLEY: [number, number][] = [
  [472, 405],
  [640, 405],
  [590, 338],
  [522, 338],
]
const PRINT_LIFE = 25
// Vật đặt trên vỉa hè: tuyết không phủ lên chân, chỉ bắt đầu từ y này trở xuống [x0, x1, y]
const BLOCKERS: [number, number, number][] = [
  [116, 266, 426],
  [6, 118, 422],
  [992, 1110, 422],
  [300, 330, 426],
  [786, 816, 426],
]

// Chỗ tuyết đọng (px ảnh 1120, đo trên ảnh): mép trên mái, lan can, gờ tường, đỉnh cột cổng, rào,
// mái hang đá. [x0, y0, x1, y1]: y0 ≠ y1 là mái nghiêng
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
  // Mái hang đá: hai nửa vòm
  [168, 344, 192, 334],
  [192, 334, 220, 344],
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
  private ground = new Map<string, HTMLCanvasElement>()
  private prints: {x: number; y: number; t: number}[] = []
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

  // Người đi bộ in dấu chân lên vỉa hè phủ tuyết (px ảnh 1120)
  footprint(x: number, y: number) {
    if (this.settled < 0.3 || y < WALK_TOP || y > CURB) return
    this.prints.push({x, y, t: this.t})
    if (this.prints.length > 180) this.prints.shift()
  }

  get wantsPrints() {
    return this.settled >= 0.3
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

  // Lớp tuyết phủ mặt đất theo giờ: vẽ một lần (px ảnh 1120×476), sau đó chỉ dán với độ đậm
  private groundLayer() {
    let c = this.ground.get(this.time)
    if (c) return c
    c = canvas(IMG_W, IMG_H)
    const g = c.getContext('2d')!
    const img = g.createImageData(IMG_W, IMG_H)
    const [hi, lo] = this.night ? [[196, 206, 236], [128, 140, 178]] : this.time === 'afternoon' ? [[255, 244, 230], [214, 196, 182]] : [[255, 255, 255], [196, 208, 228]]
    const hash = (x: number, y: number) => {
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
      return n - Math.floor(n)
    }
    // Nhiễu mượt (nội suy giữa các nút lưới, hai tầng): mảng tuyết có hình loang tự nhiên, không thành ô
    const smooth = (x: number, y: number, cx: number, cy: number) => {
      const gx = x / cx
      const gy = y / cy
      const x0 = Math.floor(gx)
      const y0 = Math.floor(gy)
      const fx = gx - x0
      const fy = gy - y0
      const sx = fx * fx * (3 - 2 * fx)
      const sy = fy * fy * (3 - 2 * fy)
      const a = hash(x0, y0) + (hash(x0 + 1, y0) - hash(x0, y0)) * sx
      const b = hash(x0, y0 + 1) + (hash(x0 + 1, y0 + 1) - hash(x0, y0 + 1)) * sx
      return a + (b - a) * sy
    }
    const blob = (x: number, y: number) => smooth(x, y, 22, 9) * 0.65 + smooth(x + 300, y, 8, 4) * 0.35
    const put = (x: number, y: number, a: number, shade: number) => {
      if (a <= 0) return
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 2; dx++) {
          const o = ((y + dy) * IMG_W + x + dx) * 4
          for (let k = 0; k < 3; k++) img.data[o + k] = lo[k] + (hi[k] - lo[k]) * shade
          img.data[o + 3] = Math.min(255, a * 255)
        }
    }
    const inAlley = (x: number, y: number) => {
      const [[ax0, ay0], [ax1], [bx1, by1], [bx0]] = ALLEY
      if (y < by1 || y >= ay0) return false
      const k = (y - by1) / (ay0 - by1)
      return x >= bx0 + (ax0 - bx0) * k && x <= bx1 + (ax1 - bx1) * k
    }
    // Mép trên lớp tuyết vỉa hè gồ ghề theo từng cột; chân hang đá, gốc cây thông thì lùi xuống
    // để tuyết không phủ lên vật đặt trên vỉa hè
    const topAt = (x: number) => {
      const base = 414 + Math.round(hash(Math.floor(x / 6), 3) * 3) * 2
      const blocked = BLOCKERS.some(([x0, x1, y]) => x >= x0 && x < x1 && base < y)
      return blocked ? Math.max(base, ...BLOCKERS.filter(([x0, x1]) => x >= x0 && x < x1).map(([, , y]) => y)) : base
    }
    for (let x = 0; x < IMG_W; x += 2) {
      const top = topAt(x)
      for (let y = 330; y < IMG_H; y += 2) {
        // Mảng lớn loang lổ + hạt nhỏ; tuyết đặc, chỗ thủng thì lộ hẳn nền chứ không mờ như sương
        const patch = blob(x, y)
        const fine = hash(x, y)
        let a = 0
        let shade = 0.62 + fine * 0.3
        if (y >= top && y < CURB) {
          const u = (y - top) / (CURB - top)
          a = patch > 0.3 + u * 0.1 ? 1 : 0
          if (y === top) shade = 1
          else if (u > 0.8) shade -= 0.12
        } else if (y >= CURB && y < ROAD_TOP) {
          // Bó vỉa: vệt trắng đọng trên mép, dưới là bóng
          a = 1
          shade = y === CURB ? 1 : 0.35
        } else if (y >= ROAD_TOP) {
          // Lòng đường: đọng thành mảng ở mép, giữa chỉ lấm tấm, vệt bánh xe sạch tuyết
          const edge = Math.min(y - ROAD_TOP, IMG_H - 1 - y)
          const track = Math.min(...TRACKS.map((t) => Math.abs(y - t)))
          if (track >= 4) a = edge < 6 ? (patch > 0.4 ? 1 : 0) : fine > 0.86 ? 0.8 : 0
        } else if (inAlley(x, y)) {
          // Nền hẻm: mảng thưa hơn, lối giữa người đi đã giẫm
          const mid = Math.min(1, Math.abs(x - 556) / 50)
          a = patch > 0.58 - mid * 0.22 ? 1 : 0
        }
        if (fine > 0.985) shade = 1
        put(x, y, a, shade)
      }
    }
    g.putImageData(img, 0, 0)
    this.ground.set(this.time, c)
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
    // Dấu chân mờ dần rồi bị tuyết lấp
    while (this.prints.length && this.t - this.prints[0].t > PRINT_LIFE) this.prints.shift()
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

  // Tuyết đọng trên mép mái, lan can, cột cổng, hang đá và dọc vỉa hè. Sau ảnh, trước người đi bộ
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
    // Mặt đất phủ tuyết, đậm dần theo độ đọng
    ctx.globalAlpha = prev * Math.min(1, k * 1.6)
    ctx.drawImage(this.groundLayer(), ox, oy)
    // Dấu chân: hai vết lệch nhau, mờ dần
    ctx.fillStyle = night ? '#4c557a' : this.time === 'afternoon' ? '#a8907e' : '#8a98b8'
    for (const p of this.prints) {
      const life = 1 - (this.t - p.t) / PRINT_LIFE
      ctx.globalAlpha = prev * 0.55 * life * k
      const X = Math.round((ox + p.x) / 2) * 2
      const Y = Math.round((oy + p.y) / 2) * 2
      ctx.fillRect(X, Y - 2, 2, 2)
      ctx.fillRect(X + 4, Y, 2, 2)
    }
    ctx.globalAlpha = prev
  }
}
