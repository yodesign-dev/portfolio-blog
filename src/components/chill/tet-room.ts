// Phòng Tết (về quê miền Tây): các lớp động vẽ bằng code lên tranh tĩnh room-tet[-girl].webp.
//
// - Sông lấp lánh: đốm sáng hiện rồi tắt trên đúng điểm ảnh mặt nước (lấy từ màu của tranh).
// - Ghe nhấp nhô: cắt ghe khỏi tranh (điểm ảnh không phải nước trong khung ghe), dời 1 px ảnh.
// - Ông, bà gật gù, bé nhún: cắt vùng đầu hình bầu dục, thỉnh thoảng dời xuống / lên 1 px ảnh.
// - Nến lập loè, lồng đèn thở sáng (cộng sáng), khói nhang bay lên, hoa mai rụng lác đác.
//
// Toạ độ theo px ảnh 1280×720 (= px đệm của canvas). Dời 1 px ảnh = nửa px gốc: đủ thấy, mép cắt
// gần như không lộ. Anh và chị chung toạ độ (hai tranh chỉ khác người ngồi).
// `still` (Yên tĩnh / giảm chuyển động / dừng cảnh): giữ ánh đèn, nến, tắt mọi thứ di chuyển.
//
// Mùa Tết (season.ts, pack tet):
// - Pháo hoa: nở trên khoảng trời ngoài mái hiên (điểm ảnh trời lấy theo màu, nên nở sau mái, sau
//   tán dừa), loé sáng mặt sông. Dày lúc giao thừa, thưa (từng đợt 4–7 chùm, 2–3 phút một đợt) tối
//   mùng 1–3. `still` thì không có pháo.
// - Lì xì: mỗi phin xong treo một bao lên cây mai (viền vàng, khác bao vẽ sẵn trong tranh), bao
//   mới lấp lánh vài giây.
//
// Cả nhà cử động (room-tet-family.webp, script chill-tet-room-art.py): cứ 30–45 giây một lượt bé reo
// vỗ tay → ông chìa bao lì xì → bé chắp tay cảm ơn; mỗi phin xong (treo bao mới) cũng chạy một lượt.
// Người làng đi lại trên đường làng và qua cầu (sprite pixel cùng nét tranh, tranh đã xoá người đứng
// trên đường): tối đa hai tốp cùng lúc, đi sau tay vịn cầu, khuất sau hai cột cửa sổ.

type Box = [x: number, y: number, w: number, h: number]

const W = 1280
const H = 720

// Mặt sông (khung chứa nước, điểm ảnh nước lọc theo màu)
const RIVER: Box = [480, 266, 640, 214]
// Trong khung sông nhưng không phải nước dù màu xanh: bụi cây, cỏ bờ làng bên trái; áo xanh của chú
// ngồi xuồng. Lấp lánh không hiện ở đây
const NOT_WATER: Box[] = [[480, 266, 290, 50], [734, 290, 48, 34]]
// Ghe: các khung ôm thân ghe (né cỏ bờ sông, ván cầu tàu phía trước), chu kỳ nhấp nhô (giây), lệch pha
const BOATS: {parts: Box[]; period: number; phase: number}[] = [
  // Ghe chú câu: người ngồi + thân ghe
  {parts: [[740, 298, 36, 22], [702, 318, 138, 34]], period: 2.7, phase: 0},
  // Ghe chở dưa hấu
  {parts: [[588, 400, 168, 46]], period: 3.2, phase: 1.4},
  // Ghe chở mai: cây mai + thân, mũi ghe phải dừng trước cầu tàu
  {parts: [[755, 340, 200, 92], [755, 432, 102, 40]], period: 2.9, phase: 2.3},
]

const boundsOf = (parts: Box[]): Box => {
  const x = Math.min(...parts.map((p) => p[0]))
  const y = Math.min(...parts.map((p) => p[1]))
  return [x, y, Math.max(...parts.map((p) => p[0] + p[2])) - x, Math.max(...parts.map((p) => p[1] + p[3])) - y]
}
// Đầu ông, bà (gật gù) và bé (nhún lên): khung bầu dục nằm gọn trong đầu (không chạm nền phía sau, nên
// lá sách cửa / lu nước không lệch theo), mỗi bao lâu một lần, lệch, hướng dời
const HEADS: {box: Box; every: number; phase: number; dy: 1 | -1; hold: number}[] = [
  {box: [344, 318, 58, 78], every: 6.5, phase: 0.8, dy: 1, hold: 0.7},
  {box: [434, 322, 62, 80], every: 7.7, phase: 4.1, dy: 1, hold: 0.8},
  {box: [528, 410, 54, 50], every: 3.4, phase: 1.9, dy: -1, hold: 0.35},
]
// Ngọn nến bàn thờ (đầu ngọn lửa)
const CANDLES: [number, number][] = [[99, 22], [226, 40], [118, 208], [253, 208]]
// Đầu que nhang
const INCENSE: [number, number][] = [[186, 193], [196, 183], [207, 203]]
// Lồng đèn: tâm, bán kính quầng
const LANTERNS: [number, number, number][] = [[1131, 112, 58], [1233, 103, 56]]
// Tán mai (hoa rụng từ điểm ảnh vàng trong khung này)
const MAI: Box = [0, 225, 225, 340]
// Khoảng trời ngoài mái hiên (lọc tiếp theo màu) và vùng tâm pháo nở
const SKY: Box = [486, 96, 614, 140]
const BURST: Box = [540, 120, 500, 66]
// Chỗ treo bao lì xì (điểm treo trên cành), bao thứ nhất ở chỗ dễ thấy nhất
const LIXI: [number, number][] = [[200, 338], [150, 418], [60, 298], [206, 452], [112, 468], [80, 428], [40, 446], [98, 502]]
const LIXI_MAX = LIXI.length
const FIREWORK_COLORS = ['#ffd36b', '#ff6b5a', '#ff9ad5', '#8fe3ff', '#b6ff8a', '#fff4d6']

// Cả nhà: atlas các ô ngang cùng cỡ (thứ tự theo FAMILY trong script), đặt tại FAMILY_AT
const FAMILY_SRC = '/chill/scenes/room-tet-family.webp'
const FAMILY_AT: Box = [316, 302, 296, 244]
const CHEER = 0 // bé reo vỗ tay, bà mở tay
const OFFER = 1 // ông chìa bao lì xì
const BOW = 2 // bé chắp tay cảm ơn
// Một lượt: [ô, giây]
const FAMILY_SEQ: [number, number][] = [[CHEER, 1.5], [OFFER, 2.6], [BOW, 2]]
const FAMILY_LEN = FAMILY_SEQ.reduce((a, [, d]) => a + d, 0)

// Người làng: đường đi (chân chạm đất) từ cột cửa sổ trái qua cầu tới cột phải
const PATH: [number, number][] = [
  [478, 317], [600, 314], [700, 309], [770, 302], [808, 291], [880, 269], [985, 269], [1060, 290], [1080, 283], [1110, 275],
]
const VILLAGE_CLIP: Box = [484, 190, 618, 140]
// Tay vịn, cột, mặt cầu: điểm ảnh gỗ trong khung này vẽ lại đè lên người đi trên cầu
const BRIDGE: Box = [800, 236, 276, 64]
// Người làng: atlas room-tet-villagers.webp (script chill-tet-room-art.py, bảng sprite vẽ theo nét
// người làng trong tranh, lưới px gốc 640 phóng đôi). 3 cỡ theo độ sâu × 6 người × 4 khung bước,
// ô VILLAGER_CELL, chân chạm đáy ô, hướng sang phải (đi sang trái thì lật)
const VILLAGERS_SRC = '/chill/scenes/room-tet-villagers.webp'
const VILLAGER_CELL: [number, number] = [30, 48]
// Hàng trong atlas = chỉ số người. Chú xách quà chỉ cầm hộp ở khung 1 và 3
const PEOPLE: {kid?: boolean; frames?: number[]}[] = [
  {}, // 0 mẹ áo bà ba đỏ
  {kid: true}, // 1 bé gái áo vàng
  {frames: [0, 2]}, // 2 chú áo trắng xách quà
  {}, // 3 chú áo xanh đội nón lá
  {}, // 4 cô áo tím đội nón lá
  {kid: true}, // 5 bé trai áo đỏ
]
// Tốp người: [người, khoảng cách sau người dẫn (px)], tốc độ (px/giây)
const GROUPS: {members: [number, number][]; speed: number}[] = [
  {members: [[0, 0], [1, 15]], speed: 14},
  {members: [[2, 0]], speed: 17},
  {members: [[3, 0], [4, 17]], speed: 13},
  {members: [[5, 0], [1, 20]], speed: 30},
]
type Walker = {g: number; s: number; dir: 1 | -1}

const hash = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return s - Math.floor(s)
}

// Nhiễu mượt 1 chiều (lập loè của nến)
function noise(x: number, seed: number) {
  const i = Math.floor(x)
  const f = x - i
  const a = hash(i, seed)
  const b = hash(i + 1, seed)
  return a + (b - a) * f * f * (3 - 2 * f)
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

type Glint = {i: number; age: number; life: number; big: boolean}
type Burst = {x: number; y: number; r: number; color: string; age: number; rise: number; n: number; seed: number; ring: boolean}
export type Fireworks = 'dense' | 'sparse' | null
type Petal = {x: number; y: number; vy: number; sway: number; land: number; age: number; down: number}

export class TetRoom {
  private src = ''
  private water: Uint32Array = new Uint32Array(0)
  private yellow: Uint32Array = new Uint32Array(0)
  private boats: HTMLCanvasElement[] = []
  private heads: HTMLCanvasElement[] = []
  private glints: Glint[] = []
  private petals: Petal[] = []
  private nextPetal = 1
  private last = 0
  private sky: HTMLCanvasElement | null = null
  private fx: HTMLCanvasElement | null = null
  private bursts: Burst[] = []
  private fireworks: Fireworks = null
  private nextBurst = 2
  private volley = 0
  private flash = 0
  private lixi = 0
  private lixiNew = -1
  private lixiAt = 0
  private seq = 0
  private family: HTMLImageElement | null = null
  private famStart = -99
  private nextFamily = -1
  private villagers: HTMLImageElement | null = null
  private rail: HTMLCanvasElement | null = null
  private walkers: Walker[] = []
  private nextWalker = 0
  private pathLen: number[] = []
  // Tiếng pháo nổ: x trong khung (0–1) để đặt loa trái / phải
  onBurst: ((x: number) => void) | null = null

  setFireworks(mode: Fireworks) {
    if (mode === this.fireworks) return
    this.fireworks = mode
    this.nextBurst = mode === 'dense' ? 0.8 : 6
    this.volley = 0
  }

  // Số bao lì xì đã treo; `animate`: bao mới vừa treo (lấp lánh)
  setLixi(n: number, animate = false) {
    const next = Math.max(0, Math.min(LIXI_MAX, n))
    if (animate && next > this.lixi) {
      this.lixiNew = next - 1
      this.lixiAt = this.last
      // Bao mới treo lên: cả nhà mừng một lượt (nếu đang không giữa lượt)
      if (this.last - this.famStart > FAMILY_LEN) this.nextFamily = this.last + 0.8
    }
    this.lixi = next
  }

  // Vùng bấm cây mai (px gốc 640×360)
  static readonly maiBox = {x: MAI[0] / 2, y: MAI[1] / 2, w: MAI[2] / 2, h: MAI[3] / 2}

  // Cắt sprite và lấy điểm ảnh nước / hoa từ tranh (một lần cho mỗi tranh)
  setSource(img: HTMLImageElement) {
    if (img.src === this.src || !img.naturalWidth) return
    this.src = img.src
    const c = canvas(W, H)
    const g = c.getContext('2d', {willReadFrequently: true})!
    g.drawImage(img, 0, 0, W, H)
    const px = g.getImageData(0, 0, W, H).data
    const isWater = (i: number) => {
      const r = px[i * 4]
      const gr = px[i * 4 + 1]
      const b = px[i * 4 + 2]
      return b > r + 28 && b > 70 && b + 30 >= gr
    }

    const water: number[] = []
    const [rx, ry, rw, rh] = RIVER
    const dry = (x: number, y: number) => NOT_WATER.some(([bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh)
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) if (!dry(x, y) && isWater(y * W + x)) water.push(y * W + x)
    }
    this.water = Uint32Array.from(water)

    const yellow: number[] = []
    const [mx, my, mw, mh] = MAI
    for (let y = my; y < my + mh; y += 2) {
      for (let x = mx; x < mx + mw; x += 2) {
        const i = (y * W + x) * 4
        if (px[i] > 215 && px[i + 1] > 160 && px[i + 2] < 110) yellow.push(y * W + x)
      }
    }
    this.yellow = Uint32Array.from(yellow)

    // Ghe: giữ điểm ảnh không phải nước trong các khung (nước quanh ghe đứng yên)
    this.boats = BOATS.map(({parts}) => {
      const [x, y, w, h] = boundsOf(parts)
      const s = canvas(w, h)
      const sg = s.getContext('2d')!
      const d = sg.createImageData(w, h)
      for (const [px0, py0, pw, ph] of parts) {
        for (let j = py0; j < py0 + ph; j++) {
          for (let k = px0; k < px0 + pw; k++) {
            const i = j * W + k
            if (isWater(i)) continue
            d.data.set(px.subarray(i * 4, i * 4 + 4), ((j - y) * w + k - x) * 4)
          }
        }
      }
      sg.putImageData(d, 0, 0)
      return s
    })

    // Đầu: bầu dục nội tiếp khung
    this.heads = HEADS.map(({box: [x, y, w, h]}) => {
      const s = canvas(w, h)
      const sg = s.getContext('2d')!
      sg.beginPath()
      sg.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
      sg.clip()
      sg.drawImage(c, x, y, w, h, 0, 0, w, h)
      return s
    })
    // Trời: điểm ảnh tối, ngả lam / tím (không phải lá dừa, mái lá, đèn)
    const [sx, sy, sw, sh] = SKY
    const sky = canvas(sw, sh)
    const sg = sky.getContext('2d')!
    const sd = sg.createImageData(sw, sh)
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const i = ((sy + y) * W + sx + x) * 4
        const r = px[i]
        const gr = px[i + 1]
        const b = px[i + 2]
        if (b >= r + 8 && b >= gr + 10 && r + gr + b < 330) sd.data[(y * sw + x) * 4 + 3] = 255
      }
    }
    sg.putImageData(sd, 0, 0)
    this.sky = sky
    this.fx = canvas(sw, sh)

    // Gỗ cầu (tím nâu hoặc rất tối) đè lên người đi trên cầu; nước, cỏ giữa các nan thì không
    const [bx, by, bw, bh] = BRIDGE
    const rail = canvas(bw, bh)
    const rg = rail.getContext('2d')!
    const rd = rg.createImageData(bw, bh)
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const i = ((by + y) * W + bx + x) * 4
        const r = px[i]
        const gr = px[i + 1]
        const b = px[i + 2]
        if (r > gr + 8 || r + gr + b < 70) rd.data.set(px.subarray(i, i + 4), (y * bw + x) * 4)
      }
    }
    rg.putImageData(rd, 0, 0)
    this.rail = rail
    if (!this.family) {
      this.family = new Image()
      this.family.src = FAMILY_SRC
    }
    if (!this.villagers) {
      this.villagers = new Image()
      this.villagers.src = VILLAGERS_SRC
    }
    if (!this.pathLen.length) {
      let acc = 0
      this.pathLen = PATH.map((p, i) => (acc += i ? Math.hypot(p[0] - PATH[i - 1][0], p[1] - PATH[i - 1][1]) : 0))
    }
    // Vào phòng đã có một tốp đang đi giữa đường
    this.walkers = [{g: 0, s: this.pathLen[this.pathLen.length - 1] * 0.3, dir: 1}]
    this.nextWalker = 9
    this.glints = []
    this.petals = []
    this.bursts = []
  }

  // Vẽ ngay sau tranh nội thất (trước người ngồi), t = đồng hồ cảnh (giây)
  draw(ctx: CanvasRenderingContext2D, t: number, still: boolean) {
    if (!this.src) return
    const dt = Math.max(0, Math.min(0.1, t - this.last))
    this.last = t
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false

    if (!still) {
      BOATS.forEach(({parts, period, phase}, i) => {
        const dy = Math.sin((t / period) * Math.PI * 2 + phase) > 0.35 ? 1 : 0
        const [x, y] = boundsOf(parts)
        if (dy) ctx.drawImage(this.boats[i], x, y + dy)
      })
      this.drawVillagers(ctx, dt)
      // Cả nhà: lượt đầu sau ~7 giây, rồi cứ 30–45 giây
      if (this.nextFamily < 0) this.nextFamily = t + 7
      if (t >= this.nextFamily) {
        this.famStart = t
        this.nextFamily = t + FAMILY_LEN + 30 + hash(Math.floor(t), 21) * 15
      }
      const cell = this.familyCell(t)
      if (cell >= 0) {
        const [fx, fy, fw, fh] = FAMILY_AT
        ctx.drawImage(this.family!, cell * fw, 0, fw, fh, fx, fy, fw, fh)
      } else {
        // Gật gù chỉ khi không có khung cử động (khung đầu lấy từ tranh gốc)
        HEADS.forEach(({box: [x, y], every, phase, dy, hold}, i) => {
          const local = (t + phase) % every
          if (local < hold) ctx.drawImage(this.heads[i], x, y + dy)
        })
      }
      this.drawRiver(ctx, dt)
      this.drawPetals(ctx, dt)
    }

    ctx.globalCompositeOperation = 'lighter'
    // Lồng đèn: thở sáng chậm, hai chiếc lệch nhịp
    LANTERNS.forEach(([x, y, r], i) => {
      const a = 0.13 + (still ? 0 : 0.05 * Math.sin(t * 1.3 + i * 2.1) + 0.03 * (noise(t * 3, 20 + i) - 0.5))
      const gr = ctx.createRadialGradient(x, y, 4, x, y, r)
      gr.addColorStop(0, `rgba(255,120,60,${a.toFixed(3)})`)
      gr.addColorStop(1, 'rgba(255,120,60,0)')
      ctx.fillStyle = gr
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    })
    // Nến: lập loè nhanh, mỗi ngọn một nhịp
    CANDLES.forEach(([x, y], i) => {
      const f = still ? 0.5 : noise(t * 9 + i * 7.3, 40 + i)
      const r = 11 + f * 4
      const gr = ctx.createRadialGradient(x, y + 2, 1, x, y + 2, r)
      gr.addColorStop(0, `rgba(255,200,110,${(0.22 + f * 0.2).toFixed(3)})`)
      gr.addColorStop(1, 'rgba(255,200,110,0)')
      ctx.fillStyle = gr
      ctx.fillRect(x - r, y + 2 - r, r * 2, r * 2)
      // Lõi lửa nhảy 1 px
      if (!still && f > 0.62) {
        ctx.fillStyle = 'rgba(255,236,180,0.55)'
        ctx.fillRect(x, y - 2, 1, 2)
      }
    })
    ctx.globalCompositeOperation = 'source-over'

    if (!still) this.drawIncense(ctx, t)
    if (!still && this.fireworks) this.drawFireworks(ctx, dt)
    else this.bursts = []
    this.drawLixi(ctx, t, still)
    ctx.restore()
  }

  // Ô cả nhà đang hiện (-1: tranh gốc)
  private familyCell(t: number) {
    if (!this.family?.complete || !this.family.naturalWidth) return -1
    let e = t - this.famStart
    if (e < 0) return -1
    for (const [cell, d] of FAMILY_SEQ) {
      if (e < d) return cell
      e -= d
    }
    return -1
  }

  private at(s: number): [number, number] {
    const L = this.pathLen
    const i = Math.max(1, L.findIndex((l) => l >= s))
    const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1)
    const [x0, y0] = PATH[i - 1]
    const [x1, y1] = PATH[i]
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]
  }

  private drawVillagers(ctx: CanvasRenderingContext2D, dt: number) {
    const img = this.villagers
    if (!this.pathLen.length || !img?.complete || !img.naturalWidth) return
    const len = this.pathLen[this.pathLen.length - 1]
    this.nextWalker -= dt
    if (this.nextWalker <= 0 && this.walkers.length < 2) {
      const n = Math.floor(this.last * 7)
      const busy = new Set(this.walkers.map((w) => w.g))
      const free = GROUPS.map((_, i) => i).filter((i) => !busy.has(i))
      const g = free[Math.floor(hash(n, 31) * free.length)]
      const dir = hash(n, 32) > 0.5 ? 1 : -1
      this.walkers.push({g, s: dir > 0 ? -10 : len + 10, dir})
      this.nextWalker = 14 + hash(n, 33) * 22
    }
    ctx.save()
    const [cx, cy, cw, ch] = VILLAGE_CLIP
    ctx.beginPath()
    ctx.rect(cx, cy, cw, ch)
    ctx.clip()
    for (const w of this.walkers) {
      const {members, speed} = GROUPS[w.g]
      w.s += w.dir * speed * dt
      for (const [who, off] of members) {
        const s = w.s - w.dir * off
        if (s < 0 || s > len) continue
        const [x, y] = this.at(s)
        const p = PEOPLE[who]
        // Cỡ theo độ sâu: bờ gần, chân cầu, trên cầu
        const tier = y >= 300 ? 0 : y >= 284 ? 1 : 2
        const frames = p.frames ?? [0, 1, 2, 3]
        const f = frames[Math.floor(s / (p.kid ? 4 : 5.5)) % frames.length]
        const [cw, ch] = VILLAGER_CELL
        const sx = f * cw
        const sy = (tier * PEOPLE.length + who) * ch
        const px0 = Math.round(x)
        const py0 = Math.round(y - ch + 1)
        ctx.fillStyle = 'rgba(10,8,16,0.3)'
        const sw = tier ? 8 : 12
        ctx.fillRect(px0 - sw / 2, Math.round(y) - 1, sw, 2)
        if (w.dir > 0) ctx.drawImage(img, sx, sy, cw, ch, px0 - cw / 2, py0, cw, ch)
        else {
          ctx.save()
          ctx.translate(px0, 0)
          ctx.scale(-1, 1)
          ctx.drawImage(img, sx, sy, cw, ch, -cw / 2, py0, cw, ch)
          ctx.restore()
        }
      }
    }
    if (this.rail) ctx.drawImage(this.rail, BRIDGE[0], BRIDGE[1])
    ctx.restore()
    this.walkers = this.walkers.filter((w) => (w.dir > 0 ? w.s < len + 60 : w.s > -60))
  }

  private spawnBurst() {
    const n = ++this.seq
    const [bx, by, bw, bh] = BURST
    const big = hash(n, 11) > 0.55
    this.bursts.push({
      x: bx + hash(n, 12) * bw,
      y: by + hash(n, 13) * bh,
      r: big ? 34 + hash(n, 14) * 14 : 20 + hash(n, 14) * 10,
      color: FIREWORK_COLORS[Math.floor(hash(n, 15) * FIREWORK_COLORS.length)],
      age: 0,
      rise: 0.7 + hash(n, 16) * 0.4,
      n: big ? 30 : 20,
      seed: n,
      ring: hash(n, 17) > 0.6,
    })
  }

  private drawFireworks(ctx: CanvasRenderingContext2D, dt: number) {
    if (!this.sky || !this.fx) return
    // Nhịp bắn: dày = 0,5–1,5 s một chùm; thưa = từng đợt 4–7 chùm cách nhau ~0,8 s, đợt sau 2–3 phút
    this.nextBurst -= dt
    if (this.nextBurst <= 0 && this.bursts.length < 7) {
      const n = this.seq + 1
      this.spawnBurst()
      if (this.fireworks === 'dense') this.nextBurst = 0.5 + hash(n, 18) * 1
      else if (this.volley > 1) {
        this.volley--
        this.nextBurst = 0.5 + hash(n, 18) * 0.7
      } else if (this.volley === 1) {
        this.volley = 0
        this.nextBurst = 120 + hash(n, 19) * 60
      } else {
        this.volley = 3 + Math.floor(hash(n, 20) * 4)
        this.nextBurst = 0.6
      }
    }

    const [sx, sy, sw, sh] = SKY
    const g = this.fx.getContext('2d')!
    g.clearRect(0, 0, sw, sh)
    g.imageSmoothingEnabled = false
    let flash = 0
    for (const b of this.bursts) {
      b.age += dt
      const x0 = Math.round(b.x - sx)
      const y0 = Math.round(b.y - sy)
      if (b.age < b.rise) {
        // Đuôi pháo bay lên từ sau rặng dừa
        const k = b.age / b.rise
        const y = Math.round(y0 + (1 - k) * 70)
        g.fillStyle = '#ffe2a8'
        g.globalAlpha = 0.9
        g.fillRect(x0, y, 1, 2)
        g.globalAlpha = 0.4
        g.fillRect(x0, y + 3, 1, 3)
        continue
      }
      const a = b.age - b.rise
      if (a < dt + 0.001) this.onBurst?.(b.x / W)
      const life = 2.2
      const k = Math.min(1, a / life)
      const spread = b.r * (1 - Math.pow(1 - Math.min(1, a / 0.9), 3))
      const drop = a * a * 6
      const fade = 1 - k
      if (a < 0.25) flash = Math.max(flash, (0.25 - a) / 0.25)
      g.fillStyle = b.color
      for (let i = 0; i < b.n; i++) {
        const ang = (i / b.n) * Math.PI * 2 + hash(b.seed, i) * 0.2
        const d = spread * (b.ring ? 1 : 0.55 + hash(b.seed, i + 40) * 0.45)
        const x = Math.round(x0 + Math.cos(ang) * d)
        const y = Math.round(y0 + Math.sin(ang) * d * 0.9 + drop)
        // Lấp lánh lúc tàn
        if (k > 0.55 && hash(b.seed + Math.floor(a * 12), i) > 0.6) continue
        g.globalAlpha = fade
        g.fillRect(x, y, 2, 2)
        // Vệt sáng mờ phía sau hạt
        g.globalAlpha = fade * 0.35
        g.fillRect(Math.round(x0 + Math.cos(ang) * d * 0.8), Math.round(y0 + Math.sin(ang) * d * 0.72 + drop), 1, 1)
      }
      // Lõi chớp lúc vừa nở
      if (a < 0.18) {
        g.globalAlpha = 1 - a / 0.18
        g.fillStyle = '#fffbe8'
        g.fillRect(x0 - 2, y0 - 2, 5, 5)
      }
    }
    g.globalAlpha = 1
    this.bursts = this.bursts.filter((b) => b.age < b.rise + 2.2)
    // Chỉ giữ phần nằm trên trời (sau mái, sau tán dừa)
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(this.sky, 0, 0)
    g.globalCompositeOperation = 'source-over'
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(this.fx, sx, sy)
    // Loé sáng nhẹ cả trời và mặt sông lúc pháo nở
    this.flash = Math.max(flash, this.flash - dt * 3)
    if (this.flash > 0.02) {
      ctx.globalAlpha = this.flash * 0.08
      ctx.drawImage(this.sky, sx, sy)
      ctx.globalAlpha = this.flash * 0.1
      ctx.fillStyle = '#ffd9a0'
      const [rx, ry, rw, rh] = RIVER
      ctx.fillRect(rx, ry, rw, rh)
      ctx.globalAlpha = 1
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  // Bao lì xì treo trên cây mai: dây vàng, bao đỏ viền vàng, chữ Lộc vàng nhỏ
  private drawLixi(ctx: CanvasRenderingContext2D, t: number, still: boolean) {
    for (let i = 0; i < this.lixi; i++) {
      const [x, y] = LIXI[i]
      // Đung đưa 1 px theo gió (bao mới đung đưa mạnh hơn lúc vừa treo)
      const fresh = i === this.lixiNew ? Math.max(0, 1 - (t - this.lixiAt) / 4) : 0
      const sway = still ? 0 : Math.round(Math.sin(t * 1.6 + i * 1.3) * (0.6 + fresh * 2))
      ctx.fillStyle = '#f2c14e'
      ctx.fillRect(x, y, 1, 7)
      const bx = x - 6 + sway
      const by = y + 7
      ctx.fillStyle = '#7a1410'
      ctx.fillRect(bx - 1, by - 1, 14, 20)
      ctx.fillStyle = '#e8b94a'
      ctx.fillRect(bx, by, 12, 18)
      ctx.fillStyle = '#d4281f'
      ctx.fillRect(bx + 1, by + 1, 10, 16)
      ctx.fillStyle = '#b81d17'
      ctx.fillRect(bx + 1, by + 1, 10, 4)
      ctx.fillStyle = '#ffd86b'
      ctx.fillRect(bx + 4, by + 8, 4, 4)
      ctx.fillStyle = '#d4281f'
      ctx.fillRect(bx + 5, by + 9, 2, 2)
      // Bao mới: lấp lánh quanh bao vài giây
      if (fresh > 0 && !still) {
        ctx.globalCompositeOperation = 'lighter'
        for (let s = 0; s < 6; s++) {
          const ph = t * 5 + s * 1.7
          if (Math.sin(ph) < 0.3) continue
          ctx.globalAlpha = fresh * 0.9
          ctx.fillStyle = '#fff2b0'
          const ox = bx + 6 + Math.round(Math.cos(s * 1.05) * 12)
          const oy = by + 9 + Math.round(Math.sin(s * 1.05) * 14)
          ctx.fillRect(ox, oy - 1, 1, 3)
          ctx.fillRect(ox - 1, oy, 3, 1)
        }
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
      }
    }
  }

  private drawRiver(ctx: CanvasRenderingContext2D, dt: number) {
    if (!this.water.length) return
    // ~28 đốm cùng lúc, mỗi đốm sống 1,2–2,8 giây
    while (this.glints.length < 28) {
      const n = this.glints.length + Math.floor(this.last * 10)
      this.glints.push({i: this.water[Math.floor(hash(n, 1) * this.water.length)], age: 0, life: 1.2 + hash(n, 2) * 1.6, big: hash(n, 3) > 0.75})
    }
    ctx.fillStyle = '#fff1c8'
    for (const g of this.glints) {
      g.age += dt
      const k = Math.sin(Math.min(1, g.age / g.life) * Math.PI)
      if (k <= 0.05) continue
      const x = g.i % W
      const y = Math.floor(g.i / W)
      ctx.globalAlpha = k * (g.big ? 0.75 : 0.5)
      ctx.fillRect(x, y, g.big ? 4 : 2, 1)
      // Vệt sáng trôi ngang theo dòng
      if (g.big) ctx.fillRect(x + 1 + Math.round(g.age * 3), y + 1, 2, 1)
    }
    ctx.globalAlpha = 1
    this.glints = this.glints.filter((g) => g.age < g.life)
  }

  private drawPetals(ctx: CanvasRenderingContext2D, dt: number) {
    this.nextPetal -= dt
    if (this.nextPetal <= 0 && this.yellow.length && this.petals.length < 7) {
      const n = Math.floor(this.last * 13)
      const at = this.yellow[Math.floor(hash(n, 5) * this.yellow.length)]
      const x = at % W
      const y = Math.floor(at / W)
      this.petals.push({x, y, vy: 12 + hash(n, 6) * 10, sway: hash(n, 7) * 6.283, land: Math.min(706, y + 90 + hash(n, 8) * 160), age: 0, down: 0})
      this.nextPetal = 1.1 + hash(n, 9) * 1.6
    }
    for (const p of this.petals) {
      p.age += dt
      if (p.y < p.land) p.y = Math.min(p.land, p.y + p.vy * dt)
      else p.down += dt
      const fall = p.y < p.land
      const x = Math.round(p.x + (fall ? Math.sin(p.age * 2.2 + p.sway) * 5 : Math.sin(p.sway) * 5))
      const y = Math.round(p.y)
      ctx.globalAlpha = Math.max(0, Math.min(1, p.age * 2, 1 - (p.down - 2.5) / 1.2))
      ctx.fillStyle = '#ffd24a'
      // Cánh lật: ngang 3×1 ↔ vuông 2×2
      if (fall && Math.floor(p.age * 4 + p.sway) % 2) ctx.fillRect(x, y, 3, 1)
      else ctx.fillRect(x, y, 2, 2)
      ctx.fillStyle = '#e09a1e'
      ctx.fillRect(x + 1, y + 1, 1, 1)
    }
    ctx.globalAlpha = 1
    this.petals = this.petals.filter((p) => p.down < 3.7)
  }

  // Khói nhang: sợi mảnh uốn lượn, nhạt dần khi lên cao
  private drawIncense(ctx: CanvasRenderingContext2D, t: number) {
    INCENSE.forEach(([x0, y0], i) => {
      for (let s = 0; s < 34; s++) {
        const rise = s * 2 + ((t * 9 + i * 3) % 2)
        const x = x0 + Math.round(Math.sin(s * 0.22 - t * 1.1 + i * 1.7) * (s * 0.18))
        const a = (1 - s / 34) * 0.32
        ctx.fillStyle = `rgba(236,226,214,${a.toFixed(3)})`
        ctx.fillRect(x, Math.round(y0 - 2 - rise), 1, 2)
      }
    })
  }
}
