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

type Box = [x: number, y: number, w: number, h: number]

const W = 1280
const H = 720

// Mặt sông (khung chứa nước, điểm ảnh nước lọc theo màu)
const RIVER: Box = [480, 266, 640, 214]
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
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (isWater(y * W + x)) water.push(y * W + x)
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
    this.glints = []
    this.petals = []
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
      HEADS.forEach(({box: [x, y], every, phase, dy, hold}, i) => {
        const local = (t + phase) % every
        if (local < hold) ctx.drawImage(this.heads[i], x, y + dy)
      })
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
    ctx.restore()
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
