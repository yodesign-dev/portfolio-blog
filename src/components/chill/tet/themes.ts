// 6 theme thiệp "Mướp chúc Tết" (bản 2, duyệt 04/12/2026). Mỗi theme là một cảnh pixel vẽ bằng code:
// lưới 83 × 105 ô, cảnh xa → Mướp → món đồ tiền cảnh (nhóm `fg`, vẽ đè lên Mướp).
// Nguồn: ~/Developer/Article/thiep-tet-2027/thu-theme/6-theme.html — chuyển nguyên từng ô, chỉ đổi
// cách lưu (cây nút thay vì DOM) để vẽ được bằng React và giống hệt giữa máy chủ với trình duyệt.
// id nằm trong link thiệp (?t=dao): KHÔNG đổi id đã phát hành.
import type {TetGroup} from './wishes'

export type TetThemeId = 'dao' | 'giao-thua' | 'mai' | 'phong-bao' | 'la-dong' | 'gach-bong'

export type Rect = {x: number; y: number; w: number; h: number; fill: string; cls?: string}
export type Group = {cls?: string; delay?: number; children: Node[]}
export type Node = Rect | Group
// Hạt rơi / hơi bốc lên, toạ độ theo ô của cảnh
export type Particle = {x: number; y: number; size: number; color: string; kind: 'fall' | 'rise'; dur: number; delay: number}
export type Scene = {back: Node[]; front: Node[]; particles: Particle[]}

export type TetTheme = {
  id: TetThemeId
  name: string
  // Màu nền thẻ, chữ, dòng nhỏ trên cùng, chấm, nút
  bg: string
  fg: string
  eb: string
  dot: string
  eyebrow: string
  btn: string
  btnFg: string
  btnSh: string
  // Vị trí ngang của Mướp trong cảnh (%)
  cat: number
  // Nhóm người nhận mà theme này được chọn sẵn
  groups: TetGroup[]
  scene: () => Scene
}

export const isGroup = (n: Node): n is Group => 'children' in n

// Bộ vẽ: giữ đúng thứ tự vẽ của bản HTML (ô vẽ sau đè ô vẽ trước)
function painter(seed: number) {
  let s = seed
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const root: Group = {children: []}
  const R = (p: Group, x: number, y: number, w: number, h: number, fill: string, cls?: string) => {
    p.children.push(cls ? {x, y, w, h, fill, cls} : {x, y, w, h, fill})
  }
  const G = (p: Group, cls?: string, delay?: number): Group => {
    const g: Group = {cls, delay, children: []}
    p.children.push(g)
    return g
  }
  const bands = (p: Group, list: [number, string][]) => {
    let y = 0
    list.forEach(([h, c], i) => {
      R(p, 0, y, 83, h, c)
      if (i < list.length - 1) for (let x = i % 2; x < 83; x += 2) R(p, x, y + h - 1, 1, 1, list[i + 1][1])
      y += h
    })
  }
  const blossom = (p: Group, x: number, y: number, petal: string, light: string, core: string) => {
    R(p, x, y, 3, 3, petal)
    R(p, x + 1, y - 1, 1, 1, light)
    R(p, x - 1, y + 1, 1, 1, light)
    R(p, x + 3, y + 1, 1, 1, light)
    R(p, x + 1, y + 3, 1, 1, light)
    R(p, x + 1, y + 1, 1, 1, core)
  }
  const particles: Particle[] = []
  // box: [x, y, rộng, cao] theo ô
  const scatter = (n: number, colors: string[], kind: 'fall' | 'rise', box: [number, number, number, number]) => {
    for (let i = 0; i < n; i++) {
      const x = box[0] + rnd() * box[2]
      const y = box[1] + rnd() * box[3]
      const size = kind === 'rise' ? 1 + Math.floor(rnd() * 2) * 0.5 : 1.5
      const dur = kind === 'fall' ? 6 + rnd() * 5 : 2.5 + rnd() * 2
      particles.push({x, y, size, color: colors[i % colors.length], kind, dur, delay: -rnd() * 8})
    }
  }
  // Nhóm tiền cảnh: tách ra một lớp riêng vẽ đè lên Mướp
  const done = (): Scene => {
    const front: Node[] = []
    const back = root.children.filter((n) => {
      if (isGroup(n) && n.cls === 'fg') {
        front.push(...n.children)
        return false
      }
      return true
    })
    return {back, front, particles}
  }
  return {rnd, root, R, G, bands, blossom, scatter, done}
}

export const TET_THEMES: TetTheme[] = [
  {
    id: 'dao',
    name: 'Đào Hà Nội',
    bg: '#FBF1E4', fg: '#5A1F2B', eb: '#B03A55', dot: '#E0607E', eyebrow: 'Xuân Đinh Mùi · 2027',
    btn: '#C2405C', btnFg: '#FFF6EE', btnSh: '#7E2238',
    cat: 50,
    groups: ['nguoi-yeu'],
    scene: () => {
      const {rnd, root: s, R, G, bands, blossom, scatter, done} = painter(7)
      bands(s, [[18, '#F9D9C6'], [16, '#F6C6B4'], [14, '#F2B3A4'], [12, '#EDA096'], [45, '#E68E87']])
      ;[[0, 5], [1, 7], [2, 9], [3, 9], [4, 9], [5, 7], [6, 5]].forEach(([dy, w]) => R(s, 56 - (w - 5) / 2, 22 + dy, w, 1, '#FFE9CF'))
      R(s, 6, 18, 14, 2, '#FBE3D3'); R(s, 9, 16, 7, 2, '#FBE3D3'); R(s, 64, 38, 12, 2, '#F7D2C2')
      ;[[0, 52, 10], [10, 47, 9], [19, 54, 8], [27, 44, 11], [38, 50, 9], [47, 46, 10], [57, 53, 8], [65, 43, 10], [75, 49, 8]].forEach(([x, y, w]) => {
        R(s, x, y, w, 100 - y, '#B9636C'); R(s, x - 1, y - 2, w + 2, 2, '#8F3F4D'); R(s, x, y - 3, w, 1, '#8F3F4D')
        for (let wy = y + 3; wy < y + 22; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) R(s, wx, wy, 2, 2, rnd() > 0.35 ? '#FFD58A' : '#9E4E5A')
      })
      R(s, 0, 72, 83, 33, '#A9525F')
      for (let x = 0; x < 83; x++) {
        const y = Math.round(42 - Math.pow((x - 41) / 41, 2) * 6)
        R(s, x, y, 1, 1, '#6B2A36')
        if (x % 11 === 5) { R(s, x - 1, y + 1, 3, 1, '#E9B949'); R(s, x - 2, y + 2, 5, 4, '#D6333C', 'tw'); R(s, x - 1, y + 2, 1, 4, '#F05A5F'); R(s, x - 1, y + 6, 3, 1, '#E9B949'); R(s, x, y + 7, 1, 2, '#E9B949') }
      }
      R(s, 0, 90, 83, 15, '#6E3626'); R(s, 0, 90, 83, 2, '#A65A43'); R(s, 0, 92, 83, 1, '#8A4632'); for (let x = 3; x < 83; x += 9) R(s, x, 95, 6, 1, '#5A2A1E')
      const b = G(s, 'fg')
      for (let i = 0; i <= 20; i++) R(b, i, 6 + Math.floor(i * 0.6), 1, 2, '#4A2A2A')
      ;[[8, 10], [9, 9], [10, 8], [11, 7], [12, 6], [13, 6]].forEach(([x, y]) => R(b, x, y, 1, 1, '#4A2A2A'))
      ;[[3, 4], [8, 7], [13, 4], [6, 11], [12, 11], [18, 13], [16, 20], [22, 16], [21, 20], [2, 9], [10, 15]].forEach(([x, y]) => blossom(b, x, y, '#EC6F8E', '#F59AB0', '#FFE3EA'))
      scatter(9, ['#F59AB0', '#EC6F8E'], 'fall', [5, -3, 80, 0])
      return done()
    },
  },
  {
    id: 'giao-thua',
    name: 'Giao thừa',
    bg: '#10162E', fg: '#F4EBD8', eb: '#F2C14E', dot: '#F2C14E', eyebrow: 'Giao thừa · Đinh Mùi',
    btn: '#F2C14E', btnFg: '#1A1A2E', btnSh: '#9A7316',
    cat: 50,
    groups: ['ban-be'],
    scene: () => {
      const {rnd, root: s, R, G, bands, done} = painter(11)
      bands(s, [[22, '#0B1130'], [18, '#101839'], [14, '#162045'], [12, '#1D2A57'], [39, '#0E1532']])
      for (let i = 0; i < 34; i++) R(s, Math.floor(rnd() * 83), Math.floor(rnd() * 58), 1, 1, rnd() > 0.5 ? '#F4EBD8' : '#9FB0E8', rnd() > 0.6 ? 'tw' : undefined)
      const burst = (cx: number, cy: number, r: number, c1: string, c2: string, d: number) => {
        const g = G(s, 'burst', d)
        for (let a = 0; a < 16; a++) {
          const t = (a / 16) * Math.PI * 2
          R(g, Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1, c1)
          R(g, Math.round(cx + Math.cos(t) * r * 0.6), Math.round(cy + Math.sin(t) * r * 0.6), 1, 1, c2)
        }
        R(g, cx, cy, 1, 1, '#FFF6D8')
      }
      burst(60, 16, 9, '#F2C14E', '#FFE7A3', -0.4); burst(24, 22, 7, '#F07A97', '#FFC2D1', -0.9); burst(70, 38, 5, '#7FD6E0', '#D6F6FA', -1.6)
      R(s, 0, 62, 83, 4, '#0A0F26'); for (let x = 0; x < 83; x += 6) R(s, x, 58 + (x % 12 ? 1 : 0), 5, 4, '#0C1430')
      R(s, 14, 54, 14, 8, '#080C20'); R(s, 16, 48, 10, 6, '#080C20'); R(s, 18, 44, 6, 4, '#080C20'); R(s, 20, 41, 2, 3, '#080C20'); R(s, 13, 53, 16, 1, '#080C20'); R(s, 15, 47, 12, 1, '#080C20'); R(s, 17, 43, 8, 1, '#080C20'); R(s, 12, 61, 18, 2, '#080C20')
      ;[16, 20, 24].forEach((x) => R(s, x, 57, 2, 3, '#1A2450'))
      R(s, 19, 50, 1, 2, '#F2C14E', 'tw'); R(s, 22, 50, 1, 2, '#F2C14E')
      R(s, 0, 66, 83, 24, '#111A3E')
      for (let y = 68; y < 90; y += 3) for (let i = 0; i < 4; i++) { const x = Math.floor(rnd() * 80); R(s, x, y, 2 + Math.floor(rnd() * 4), 1, rnd() > 0.5 ? '#F2C14E' : '#33406F', rnd() > 0.7 ? 'tw' : undefined) }
      R(s, 0, 90, 83, 15, '#4E2219')
      for (let y = 90; y < 105; y += 4) for (let x = ((y / 4) % 2) * 4; x < 83; x += 8) { R(s, x, y, 7, 3, '#6B2E22'); R(s, x, y, 7, 1, '#8A3F2E') }
      R(s, 0, 89, 83, 2, '#2E120D')
      return done()
    },
  },
  {
    id: 'mai',
    name: 'Mai vàng',
    bg: '#FFF6DF', fg: '#4F2C00', eb: '#9A5A00', dot: '#E5A400', eyebrow: 'Mùng Một · Đinh Mùi',
    btn: '#E9A913', btnFg: '#3A2200', btnSh: '#9C6A08',
    cat: 38,
    groups: ['ca-nhom'],
    scene: () => {
      const {root: s, R, G, bands, blossom, scatter, done} = painter(21)
      bands(s, [[16, '#BFE3F2'], [14, '#CDE9F2'], [12, '#DCEFEF'], [63, '#EAF2E6']])
      R(s, 8, 10, 10, 2, '#F3FAFC'); R(s, 11, 8, 5, 2, '#F3FAFC'); R(s, 58, 16, 13, 2, '#EEF7F8')
      ;[[2, 38, 7], [9, 30, 6], [16, 40, 8], [26, 34, 5], [33, 26, 4], [37, 20, 3], [42, 36, 8], [51, 31, 6], [58, 39, 9], [68, 33, 7], [76, 37, 7]].forEach(([x, y, w]) => {
        R(s, x, y, w, 50 - y, '#A8C8D8')
        for (let wy = y + 2; wy < 48; wy += 3) for (let wx = x + 1; wx < x + w - 1; wx += 2) R(s, wx, wy, 1, 1, '#C4DCE6')
      })
      R(s, 36, 17, 1, 3, '#A8C8D8')
      // tường vàng có gạch thông gió
      R(s, 0, 48, 83, 42, '#F2CF72'); R(s, 0, 48, 83, 2, '#E3B54F')
      for (let y = 54; y < 70; y += 8) for (let x = 4; x < 83; x += 10) { R(s, x, y, 7, 7, '#E0B04A'); R(s, x + 1, y + 1, 5, 5, '#C99536'); R(s, x + 3, y + 1, 1, 5, '#E0B04A'); R(s, x + 1, y + 3, 5, 1, '#E0B04A') }
      R(s, 0, 74, 83, 16, '#EBC261'); R(s, 0, 74, 83, 1, '#D9A845')
      // sân gạch tàu
      R(s, 0, 90, 83, 15, '#B5563A'); for (let x = 0; x < 83; x += 8) R(s, x, 90, 1, 15, '#9A4430'); for (let y = 94; y < 105; y += 5) R(s, 0, y, 83, 1, '#9A4430'); R(s, 0, 90, 83, 1, '#CE6E50')
      // chậu mai tiền cảnh bên phải
      const m = G(s, 'fg')
      R(m, 58, 76, 22, 14, '#2F5D96'); R(m, 57, 75, 24, 2, '#E8E4DA'); R(m, 60, 79, 18, 1, '#E8E4DA'); R(m, 60, 86, 18, 1, '#E8E4DA')
      ;[[62, 81], [67, 82], [72, 81], [76, 82]].forEach(([x, y]) => R(m, x, y, 2, 2, '#E8E4DA'))
      ;[[69, 75], [69, 72], [68, 69], [68, 66], [67, 63], [66, 60], [66, 57], [65, 54], [64, 51], [63, 48], [62, 45], [61, 42]].forEach(([x, y]) => R(m, x, y, 2, 3, '#4A3020'))
      ;[[70, 64, 74, 58], [67, 56, 60, 50], [66, 60, 72, 49], [64, 48, 70, 40], [62, 44, 56, 38]].forEach(([x1, y1, x2, y2]) => {
        const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))
        for (let i = 0; i <= n; i++) R(m, Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), 1, 1, '#4A3020')
      })
      ;[[73, 56], [76, 60], [58, 48], [60, 52], [72, 46], [69, 38], [55, 37], [64, 40], [78, 52], [67, 52], [61, 58], [74, 64]].forEach(([x, y]) => blossom(m, x, y, '#F7C21A', '#FBDA5C', '#D9731A'))
      ;[[71, 59], [63, 53], [75, 48]].forEach(([x, y]) => { const g = G(m, 'sway'); R(g, x, y, 1, 2, '#B8862A'); R(g, x - 1, y + 2, 3, 5, '#D22B32'); R(g, x - 1, y + 4, 3, 1, '#F2C14E') })
      scatter(6, ['#F7C21A', '#FBDA5C'], 'fall', [45, -3, 40, 0])
      return done()
    },
  },
  {
    id: 'phong-bao',
    name: 'Phong bao đỏ',
    bg: '#7C161D', fg: '#FFF1D6', eb: '#F2C14E', dot: '#F2C14E', eyebrow: 'Lì xì đầu năm',
    btn: '#F2C14E', btnFg: '#4A0D10', btnSh: '#A77A14',
    cat: 50,
    groups: ['anh-em'],
    scene: () => {
      const {root: s, R, G, bands, scatter, done} = painter(31)
      bands(s, [[30, '#5E1418'], [30, '#681619'], [30, '#721A1D'], [15, '#5A1215']])
      for (let y = 4; y < 86; y += 8) for (let x = ((y / 8) % 2) * 6 + 2; x < 83; x += 12) { R(s, x, y, 2, 2, '#7E2226'); R(s, x + 1, y + 1, 1, 1, '#8A2A2D') }
      // hai dải trang trí hai bên (hoa văn hình thoi, không có chữ)
      ;[[4, 8], [70, 8]].forEach(([x, y]) => {
        R(s, x, y, 9, 62, '#C8262E'); R(s, x, y, 9, 1, '#F2C14E'); R(s, x, y + 61, 9, 1, '#F2C14E'); R(s, x, y, 1, 62, '#E0A93A'); R(s, x + 8, y, 1, 62, '#E0A93A')
        for (let k = 0; k < 5; k++) { const yy = y + 5 + k * 11; R(s, x + 4, yy, 1, 1, '#F2C14E'); R(s, x + 3, yy + 1, 3, 1, '#F2C14E'); R(s, x + 2, yy + 2, 5, 1, '#F2C14E'); R(s, x + 3, yy + 3, 3, 1, '#F2C14E'); R(s, x + 4, yy + 4, 1, 1, '#F2C14E'); R(s, x + 4, yy + 2, 1, 1, '#C8262E'); R(s, x + 4, yy + 7, 1, 1, '#E0A93A') }
      })
      // chùm bao lì xì treo
      ;[[26, 0, 18], [34, 0, 26], [42, 0, 14], [50, 0, 22], [58, 0, 17]].forEach(([x, y, l], i) => {
        const g = G(s, 'sway', -i * 0.6)
        R(g, x, y, 1, l, '#D9A33A'); R(g, x - 2, y + l, 5, 7, '#E23B3F'); R(g, x - 2, y + l + 1, 5, 1, '#F2C14E'); R(g, x, y + l + 4, 1, 1, '#F2C14E'); R(g, x - 2, y + l + 6, 5, 1, '#B8232A')
      })
      // sàn gỗ
      R(s, 0, 85, 83, 20, '#3E1A12'); for (let y = 86; y < 105; y += 4) R(s, 0, y, 83, 1, '#2E120C')
      for (let y = 86, k = 0; y < 105; y += 4, k++) for (let x = (k % 2) * 10; x < 83; x += 20) R(s, x, y, 1, 4, '#2E120C')
      R(s, 0, 85, 83, 1, '#5A2A1C')
      // bàn trà với khay mứt (tiền cảnh trái)
      const t = G(s, 'fg')
      R(t, 0, 78, 26, 3, '#5A2416'); R(t, 0, 81, 26, 2, '#3A140C'); R(t, 2, 83, 2, 10, '#3A140C'); R(t, 22, 83, 2, 10, '#3A140C')
      R(t, 4, 74, 18, 4, '#D22B32'); R(t, 3, 73, 20, 1, '#F2C14E'); R(t, 3, 78, 20, 1, '#A01E24')
      ;([[6, 72, '#F28C28'], [9, 72, '#7BC16A'], [12, 71, '#FFF1D6'], [15, 72, '#E85A9A'], [18, 72, '#F2C14E'], [8, 70, '#E85A9A'], [14, 69, '#F28C28'], [11, 69, '#7BC16A']] as [number, number, string][]).forEach(([x, y, c]) => R(t, x, y, 2, 2, c))
      // phong bao nằm cạnh Mướp
      R(t, 57, 87, 8, 5, '#E23B3F'); R(t, 57, 87, 8, 1, '#F2C14E'); R(t, 60, 89, 2, 1, '#F2C14E')
      scatter(5, ['#F2C14E', '#FFE7A3'], 'fall', [15, -3, 60, 0])
      return done()
    },
  },
  {
    id: 'la-dong',
    name: 'Lá dong',
    bg: '#16211A', fg: '#EEF2E2', eb: '#F2A65A', dot: '#F28C28', eyebrow: 'Đêm 30 · Nồi bánh chưng',
    btn: '#F08A3C', btnFg: '#2A1608', btnSh: '#A3561D',
    cat: 36,
    groups: ['gia-dinh'],
    scene: () => {
      const {rnd, root: s, R, G, bands, scatter, done} = painter(41)
      bands(s, [[20, '#0C1614'], [18, '#101C18'], [16, '#14221D'], [51, '#182A22']])
      for (let i = 0; i < 26; i++) R(s, Math.floor(rnd() * 83), Math.floor(rnd() * 40), 1, 1, '#DDE6CF', rnd() > 0.6 ? 'tw' : undefined)
      R(s, 66, 8, 5, 5, '#F1EBC8'); R(s, 65, 9, 1, 3, '#F1EBC8'); R(s, 71, 9, 1, 3, '#F1EBC8'); R(s, 68, 9, 3, 3, '#D9D2A8')
      // lũy tre
      for (let x = 0; x < 83; x += 3) { const h = 10 + Math.floor(rnd() * 12); R(s, x, 52 - h, 1, h, '#0A1310'); R(s, x - 1, 52 - h + 2, 3, 1, '#0A1310') }
      R(s, 0, 50, 83, 8, '#0A1310')
      // nhà quê mái ngói
      R(s, 2, 44, 30, 4, '#20140E'); R(s, 4, 40, 26, 4, '#2A1A12'); R(s, 6, 37, 22, 3, '#20140E'); R(s, 5, 48, 24, 14, '#2E2418'); R(s, 10, 52, 5, 6, '#F2A65A', 'tw'); R(s, 19, 52, 5, 6, '#C9783A'); R(s, 15, 54, 3, 8, '#1A120C')
      // sân đất
      R(s, 0, 62, 83, 28, '#2E2519'); for (let i = 0; i < 30; i++) R(s, Math.floor(rnd() * 83), 62 + Math.floor(rnd() * 28), 2, 1, '#3A2F20')
      R(s, 0, 90, 83, 15, '#4A3826'); R(s, 0, 90, 83, 1, '#5E4A33'); for (let x = 4; x < 83; x += 10) R(s, x, 94, 5, 1, '#3A2C1D')
      // quầng lửa
      R(s, 52, 70, 30, 20, '#2F2A1A'); R(s, 55, 72, 24, 18, '#3A3020')
      // bếp + nồi bánh chưng (tiền cảnh phải)
      const k = G(s, 'fg')
      R(k, 56, 84, 4, 6, '#7A6A5A'); R(k, 74, 84, 4, 6, '#7A6A5A'); R(k, 65, 86, 4, 4, '#7A6A5A')
      ;([[60, 85, '#F2A65A'], [62, 84, '#FFD36A'], [64, 85, '#F28C28'], [69, 85, '#F2A65A'], [71, 84, '#FFD36A'], [66, 83, '#FFE9A0']] as [number, number, string][]).forEach(([x, y, c], i) => R(k, x, y, 2, 4, c, i % 2 ? 'fl' : undefined))
      R(k, 57, 70, 20, 14, '#3C4242'); R(k, 56, 69, 22, 2, '#626A6A'); R(k, 58, 72, 18, 1, '#4C5353'); R(k, 55, 74, 2, 3, '#626A6A'); R(k, 77, 74, 2, 3, '#626A6A')
      // chồng bánh chưng (tiền cảnh trái)
      ;[[4, 82], [12, 82], [8, 75]].forEach(([x, y]) => { R(k, x, y, 8, 7, '#3F7A36'); R(k, x, y, 8, 1, '#5C9A4C'); R(k, x + 3, y, 1, 7, '#D9C48A'); R(k, x, y + 3, 8, 1, '#D9C48A') })
      R(k, 2, 89, 20, 1, '#2B5A26')
      // hơi nước bốc lên từ nồi
      scatter(8, ['rgba(238,242,226,.55)', 'rgba(238,242,226,.35)'], 'rise', [59, 60, 15, 6])
      return done()
    },
  },
  {
    id: 'gach-bong',
    name: 'Gạch bông quán',
    bg: '#F4E9D8', fg: '#3E2A1E', eb: '#1F6764', dot: '#2F7D7A', eyebrow: 'Mùng 6 · Quán mở cửa',
    btn: '#276B68', btnFg: '#F7F1E6', btnSh: '#17413F',
    cat: 44,
    groups: ['dong-nghiep'],
    scene: () => {
      const {rnd, root: s, R, G, blossom, scatter, done} = painter(51)
      R(s, 0, 0, 83, 62, '#EFE2C9'); for (let y = 0; y < 62; y += 6) for (let x = ((y / 6) % 2) * 3; x < 83; x += 6) R(s, x, y, 1, 1, '#E6D6B8')
      R(s, 0, 62, 83, 28, '#2F7D7A'); R(s, 0, 62, 83, 2, '#256663'); for (let x = 0; x < 83; x += 7) R(s, x, 64, 1, 26, '#28706D')
      // cửa sổ vòm nhìn ra phố
      R(s, 8, 10, 30, 44, '#5A3A26'); R(s, 10, 12, 26, 40, '#BFE0EA'); R(s, 10, 12, 26, 4, '#5A3A26'); R(s, 12, 10, 22, 2, '#5A3A26'); R(s, 14, 8, 18, 2, '#5A3A26')
      R(s, 10, 30, 26, 22, '#D9ECEF'); R(s, 12, 34, 6, 18, '#E8C77A'); R(s, 20, 38, 7, 14, '#F0A96A'); R(s, 29, 33, 6, 19, '#B9D4A8'); for (let i = 0; i < 6; i++) R(s, 13 + i * 4, 40, 1, 2, '#8A6A4A')
      R(s, 22, 12, 1, 40, '#5A3A26'); R(s, 10, 31, 26, 1, '#5A3A26'); R(s, 7, 54, 32, 2, '#7A4E30')
      // bình đào trên bậu cửa
      R(s, 28, 47, 5, 7, '#2F7D7A'); R(s, 29, 46, 3, 1, '#2F7D7A')
      ;[[30, 45], [29, 42], [31, 39], [28, 36], [33, 37], [34, 34]].forEach(([x, y]) => R(s, x, y, 1, 3, '#4A2A2A'))
      ;[[26, 35], [32, 32], [34, 38], [28, 40]].forEach(([x, y]) => blossom(s, x, y, '#EC6F8E', '#F59AB0', '#FFE3EA'))
      // bảng phấn menu
      R(s, 48, 10, 26, 18, '#2B2B28'); R(s, 47, 9, 28, 1, '#8A6A4A'); R(s, 47, 28, 28, 1, '#8A6A4A')
      for (let r = 0; r < 4; r++) { R(s, 51, 13 + r * 4, 10 + Math.floor(rnd() * 8), 1, '#E9E4D6'); R(s, 68, 13 + r * 4, 3, 1, '#F2C14E') }
      // kệ ly
      R(s, 46, 36, 32, 2, '#7A4E30')
      ;([[49, '#E9E4D6'], [55, '#C0523A'], [61, '#E9E4D6'], [67, '#2F7D7A'], [73, '#E9E4D6']] as [number, string][]).forEach(([x, c]) => { R(s, x, 31, 4, 5, c); R(s, x + 4, 32, 1, 2, c) })
      // đèn treo
      R(s, 60, 0, 1, 4, '#3E2A1E'); R(s, 57, 4, 7, 3, '#3E2A1E'); R(s, 58, 7, 5, 2, '#FFD58A', 'tw')
      // sàn gạch bông
      R(s, 0, 90, 83, 15, '#EFE6D4')
      for (let y = 90; y < 105; y += 8) for (let x = 0; x < 83; x += 8) { R(s, x + 3, y + 1, 2, 2, '#2F7D7A'); R(s, x + 1, y + 3, 2, 2, '#C0523A'); R(s, x + 5, y + 3, 2, 2, '#C0523A'); R(s, x + 3, y + 5, 2, 2, '#2F7D7A'); R(s, x + 3, y + 3, 2, 2, '#E9B949'); R(s, x, y, 8, 1, '#D9CDB6'); R(s, x, y, 1, 8, '#D9CDB6') }
      // bàn với ly phin (tiền cảnh phải)
      const t = G(s, 'fg')
      R(t, 58, 80, 25, 3, '#7A4E30'); R(t, 58, 83, 25, 1, '#5A3A26'); R(t, 62, 84, 2, 6, '#5A3A26'); R(t, 78, 84, 2, 6, '#5A3A26')
      R(t, 66, 72, 8, 8, '#F1ECE0'); R(t, 67, 75, 6, 5, '#5B3420'); R(t, 67, 74, 6, 1, '#E9DCC0'); R(t, 65, 70, 10, 2, '#B8B8B0'); R(t, 67, 66, 6, 4, '#C8C8C0'); R(t, 68, 65, 4, 1, '#9A9A92'); R(t, 69, 72, 1, 1, '#3A2214', 'tw')
      R(t, 75, 74, 2, 1, '#F1ECE0'); R(t, 76, 75, 1, 3, '#F1ECE0')
      // hơi cà phê
      scatter(5, ['rgba(255,255,255,.7)', 'rgba(255,255,255,.45)'], 'rise', [67, 60, 5, 3])
      return done()
    },
  },
]

export const themeById = (id: string | null | undefined): TetTheme | undefined => TET_THEMES.find((t) => t.id === id)
export const defaultThemeFor = (group: TetGroup): TetTheme => TET_THEMES.find((t) => t.groups.includes(group)) ?? TET_THEMES[0]
