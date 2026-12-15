// Các "căn phòng" của trang /chill — cùng cảnh phố / điểm đến / giờ / thời tiết /
// xe cộ bên ngoài, chỉ khác chỗ người xem ngồi.
//
// Toạ độ: `view`, `panes`, `lamp`, `laptop`, `headphones`, `steam` theo lưới 320×180;
// `cat`, `notebook`, `tipJar`, `character.at` theo px gốc 640×360.
//
// - café: ảnh nội thất 640×360 + người ngồi là sprite sheet cắt từ video (scene.ts).
// - desk: ảnh AI 1280×720 (Nano Banana 2) + người ngồi là video loop Kling như quán.
// - balcony: ảnh AI 1280×720 (người đọc sách, không laptop) + video loop Kling như quán.
//
// Người ngồi nam (art gốc) hoặc nữ (`girl`, công tắc Studio seatPickOpen): bản nữ là ảnh
// nội thất + video riêng, cùng toạ độ với bản nam (scripts/chill-girl-cafe-art.py).
// Cả 3 phòng đều có bản nữ; phòng nào thiếu `girl` thì luôn là nam.

// Tranh sửa lại mà giữ tên file thì tăng `?v=` của đường dẫn đó: service worker của /chill
// (public/chill-sw.js) trả bản đã lưu trước rồi mới tải bản mới, nên không đổi URL thì khách cũ
// vẫn thấy tranh cũ ở lần mở đầu.

import type {PageQuad} from './sketch'
import type {Bulb} from './string-lights'
import type {ToySpot} from './wand'

export type ThemeId = 'cafe' | 'balcony' | 'desk' | 'tet'
export type Seat = 'boy' | 'girl'
export const SEATS: Seat[] = ['boy', 'girl']

type Rect = {x: number; y: number; w: number; h: number}
type Pt = {x: number; y: number}

// Người ngồi ở theme ảnh tĩnh: vùng `at` (px gốc) được khoét khỏi ảnh nội thất
// theo ô `mask`, rồi vẽ tư thế hiện tại vào đó (ngồi yên / gõ phím / uống) — như
// cách quán cà phê làm với video, nên đổi tư thế không để lại bóng ma.
export type SheetSpec = {src: string; scale: number; cols: number; frames: number; fps: number}

// Người ngồi là sprite sheet cắt từ 1 video loop (Kling): vùng `at` (px gốc) được
// khoét khỏi ảnh nội thất theo ô mặt nạ (ô cuối sheet), khung video vẽ vào đó.
// Bản `hi` (×2) khi màn đủ điểm ảnh thật (kể cả điện thoại @2x/@3x), `lo` cho cửa sổ nhỏ / máy ít RAM
// (ChillScene.pickSpec). Sheet đã làm sạch, lossless (scripts/chill-seat-clean.py).
export type CharacterVideo = {
  kind: 'video'
  at: Rect
  hi: SheetSpec
  lo: SheetSpec
  duration: number
  // Đoạn cầm ly uống trong video (giây); ngoài đoạn này là gõ phím, lặp nhiều vòng
  // rồi mới phát đoạn uống
  sip: [number, number]
  // Mùa Noel: sheet quàng khăn cùng cấu trúc hi / lo, và quầng đèn ban đêm cùng số khung với hi
  // (scripts/chill-noel-art.py)
  noel?: {hi: string; lo: string; glow: SheetSpec}
}

// thumb: ảnh thẻ phòng khi khách chọn Chị và bản ký hoạ đang bật (thay ảnh thẻ Chị gõ laptop)
export type SketchArt = {interior: string; thumb?: string; character: CharacterVideo; page: PageQuad}

export type CharacterFrames = {
  kind: 'frames'
  src: string
  at: Rect
  // Góc trái trên của từng ô trong atlas (px atlas = px gốc × 2)
  cells: {base: [number, number]; typing: [number, number]; sip: [number, number]; mask: [number, number]}
  // Hai bàn tay trên bàn phím (px gốc) — gõ phím = vùng này nhún lên 1px, tay
  // không rời bàn phím (ô `typing` AI vẽ tay giơ cao quá nên không dùng)
  hands: Rect
  // Phần trên của người (tỉ lệ chiều cao ô, từ trên xuống) nhô lên khi hít thở
  shoulders: number
}

export type Theme = {
  id: ThemeId
  name: string
  // Ảnh nội thất (vùng nhìn ra phố trong suốt) và số px ảnh cho mỗi px gốc
  interior: string
  interiorScale: 1 | 2
  // Ảnh thu nhỏ cho thẻ chọn trong bảng cài đặt
  thumb: string
  // Vùng thấy cảnh phố (clip) — theo lưới 320×180
  view: Rect
  // Ô kính (vệt phản chiếu, giọt mưa đọng). Ban công để trống = không có kính
  panes: {x: number; w: number}[]
  // Dời cả con phố (ảnh + làn xe) xuống — ban công tầng 2 nhìn xuống phố
  streetDy: number
  // Café: người ngồi là sprite sheet từ video + màn hình laptop vẽ bằng code
  character: CharacterVideo | CharacterFrames
  // Bản người ngồi nữ: ảnh nội thất + video riêng, cùng vị trí với bản nam
  girl?: {interior: string; thumb: string; character: CharacterVideo | CharacterFrames}
  // Bản chị ký hoạ (công tắc Studio sketchOpen, ?sketch=1): giá vẽ + sketchbook thay laptop, trang
  // giấy (px đệm 1280×720) do code vẽ dưới ảnh nội thất (sketch.ts). Có bản này thì không vẽ màn
  // laptop / quầng sáng laptop
  girlSketch?: SketchArt
  // Màn laptop vẽ app thiết kế bằng code (screen.ts), px gốc — nằm dưới lớp người ngồi,
  // đầu / vai che phía trước. null = không có màn hình
  screen: Rect | null
  // Vẽ màn dưới ảnh nội thất (ảnh tĩnh đã khoét lòng màn): người vẽ sẵn trong ảnh che lên
  screenBehind: boolean
  cat: Pt
  // Khoảng bậu mèo được đi lại khi chơi cần câu (mép trái → mép phải thân, px gốc)
  catRoom: [number, number]
  // Cần câu lông vũ dựng cạnh mèo (giữa khung, màn 4:3 vẫn thấy) — xem wand.ts
  toy: ToySpot
  notebook: Rect | null
  // Lọ tip (đáy, giữa lọ) — bấm vào mở bảng cảm ơn. Ly cà phê của người vừa mời
  // đặt cạnh lọ, lệch `cupDx`. Tránh vùng mèo (cat.x - 6 … cat.x + 90)
  tipJar: Pt & {cupDx: number}
  // Ô bày món sưu tầm (đáy giữa món, px gốc 640×360), ô đầu là chỗ dễ thấy nhất — xem shelf.ts
  shelf: Pt[]
  // Hơi nước bốc lên (lưới 320×180); `rise` = số nấc (mỗi nấc 2 px lưới, mặc định 12), `alpha` = độ đậm
  // tối đa (mặc định 0,25, trời lạnh 0,4)
  steam: (Pt & {rise?: number; alpha?: number}) | null
  // Ly thuỷ tinh dưới phin (px gốc 640×360): `hit` = vùng bấm để đổi món (cả phin lẫn ly),
  // `coffee` / `milk` = phần cà phê đen ở trên / lớp sữa đặc ở đáy trong tranh, để scene tô
  // lại theo món khách chọn. null = phòng không có ly trong (cốc sứ không thấy nước bên trong)
  // `sprites` = ảnh phủ lên ly, đặt tại (x, y) px ảnh 1280×720 (scripts/chill-glass-empty.py):
  // `empty` ly rỗng nhìn xuyên cho lúc đang pha phin, `den` / `bacxiu` đổi nước trong ly theo món
  drink: {hit: Rect; coffee: Rect; milk: Rect; sprites: {x: number; y: number; empty: string; den: string; bacxiu: string}} | null
  lamp: Pt
  // Đèn luôn sáng (đèn bàn, đèn lồng) hay chỉ bật khi chiều/tối/mưa (đèn thả của quán)
  lampAlways: boolean
  // Quầng sáng màn laptop (null = không có laptop)
  laptop: Pt | null
  // Nốt nhạc bay lên từ tai nghe khi phát nhạc (null = người ngồi không đeo tai nghe)
  headphones: Pt | null
  // Bóng đèn dây vẽ sẵn trong ảnh (tâm lõi sáng, px ảnh 1280×720): thở, chớp, đổi màu nhẹ
  // (string-lights.ts, công tắc Studio stringLightsOpen). Ảnh anh và chị chung toạ độ
  stringLights?: Bulb[]
  // Phòng vẽ sẵn ban đêm (Phòng Tết): không phủ màu theo giờ / thời tiết lên ảnh, không vẽ phố ngoài
  // cửa (`view` rỗng), không tia nắng / đèn thả, đèn dây luôn sáng. Giờ và thời tiết vẫn đổi nhạc nền
  fixedNight?: boolean
  // Mèo và đồ bày (lọ tip, ly mời, món kệ, đồ mèo đi chơi) vẽ nhỏ lại quanh điểm đặt (phòng nhìn xa,
  // người trong tranh nhỏ hơn quán). Có tỉ lệ này thì không có cần câu trêu mèo (cần câu và mèo đuổi
  // theo tính theo cỡ thật)
  spriteScale?: number
  // Màn dọc (cảnh phóng to, kéo ngang được): vừa vào phòng thì lia tới điểm này (px gốc, giữa khung).
  // Không có thì mở sát mép phải như mọi phòng (người ngồi ở bên phải)
  focusX?: number
}

export const THEMES: Theme[] = [
  {
    id: 'cafe',
    name: 'Café window',
    // 1280×720: bản 640×360 cũ phóng ×2 bằng Recraft Crisp Upscale (Weave), giữ nền trong suốt cũ
    interior: '/chill/scenes/interior.webp',
    interiorScale: 2,
    thumb: '/chill/scenes/room-cafe-thumb.webp',
    view: {x: 24, y: 15, w: 272, h: 109},
    panes: [
      {x: 25, w: 76},
      {x: 122, w: 77},
      {x: 219, w: 76},
    ],
    streetDy: 0,
    character: {
      kind: 'video',
      at: {x: 429, y: 116, w: 211, h: 220},
      hi: {src: '/chill/scenes/interior-loop@2x.webp?v=2', scale: 2, cols: 10, frames: 81, fps: 8},
      lo: {src: '/chill/scenes/interior-loop.webp?v=2', scale: 1, cols: 12, frames: 121, fps: 12},
      duration: 121 / 12,
      // Bỏ đoạn uống thì nhảy từ khung ngay trước sip[0] sang khung ở sip[1]: cặp này gần giống
      // nhau nhất (đo trên cả hi / lo, thường / Noel) nên vòng gõ không giật
      sip: [2 / 3, 7.375],
      noel: {
        hi: '/chill/scenes/interior-loop-noel@2x.webp?v=2',
        lo: '/chill/scenes/interior-loop-noel.webp?v=2',
        glow: {src: '/chill/scenes/interior-loop-glow.webp?v=2', scale: 1, cols: 10, frames: 81, fps: 8},
      },
    },
    // Nữ G2 (tóc dài buộc thấp, kính, cardigan tím): Nano Banana 2 + Kling O1 Pro, cùng động tác
    girl: {
      interior: '/chill/scenes/interior-girl.webp',
      // Ảnh thẻ chọn phòng khi khách chọn Chị (ảnh thẻ của anh, thay vùng người ngồi)
      thumb: '/chill/scenes/room-cafe-girl-thumb.webp',
      character: {
        kind: 'video',
        at: {x: 429, y: 116, w: 211, h: 220},
        hi: {src: '/chill/scenes/interior-girl-loop@2x.webp?v=3', scale: 2, cols: 10, frames: 81, fps: 8},
        lo: {src: '/chill/scenes/interior-girl-loop.webp?v=3', scale: 1, cols: 12, frames: 121, fps: 12},
        duration: 121 / 12,
        sip: [2.375, 8],
        noel: {
          hi: '/chill/scenes/interior-girl-loop-noel@2x.webp?v=4',
          lo: '/chill/scenes/interior-girl-loop-noel.webp?v=4',
          glow: {src: '/chill/scenes/interior-girl-loop-glow.webp?v=2', scale: 1, cols: 10, frames: 81, fps: 8},
        },
      },
    },
    // Chị ký hoạ ở giá vẽ (scripts/chill-girl-sketch-art.py), cùng ô với bản gõ laptop. Chưa có
    // sheet khăn Noel: mùa Noel không quàng khăn
    girlSketch: {
      interior: '/chill/scenes/interior-girl-sketch.webp',
      thumb: '/chill/scenes/room-cafe-girl-sketch-thumb.webp',
      character: {
        kind: 'video',
        at: {x: 429, y: 116, w: 211, h: 220},
        hi: {src: '/chill/scenes/interior-girl-sketch-loop@2x.webp?v=2', scale: 2, cols: 10, frames: 81, fps: 8},
        lo: {src: '/chill/scenes/interior-girl-sketch-loop.webp?v=2', scale: 1, cols: 12, frames: 121, fps: 12},
        duration: 121 / 12,
        // Video: vẽ (mặt nghiêng, không kính) → cầm ly cà phê đá trên quầy uống → vẽ tiếp → đặt ly lại.
        // 3,5 s nối êm với 9,67 s: vòng vẽ ~3,9 s, đoạn uống phát thỉnh thoảng
        sip: [3.5, 9.67],
      },
      // Lòng trang giấy trên giá vẽ (hình bình hành, giá ngả ra sau)
      page: {tl: {x: 853, y: 373}, tr: {x: 957, y: 370}, bl: {x: 883, y: 530}},
    },
    screen: {x: 436, y: 219, w: 88, h: 49},
    screenBehind: false,
    cat: {x: 112, y: 296},
    // Giữa chậu cây và phin
    catRoom: [66, 228],
    toy: {base: {x: 206, y: 294}, tip: {x: 216, y: 265}, hideY: 312},
    notebook: {x: 324, y: 264, w: 102, h: 44},
    // Cạnh trái cuốn sổ, ly của người mời đứng giữa phin và lọ
    tipJar: {x: 310, y: 294, cupDx: -22},
    // Gờ dưới khung cửa sổ: ô giữa (sau phin, trên cuốn sổ) rồi ô trái (trên đầu mèo)
    shelf: [296, 326, 356, 386, 86, 114, 142, 170].map((x) => ({x, y: 249})),
    steam: {x: 127, y: 113},
    drink: {hit: {x: 230, y: 226, w: 44, h: 72}, coffee: {x: 242, y: 274, w: 19, h: 10}, milk: {x: 242, y: 284, w: 21, h: 7}, sprites: {x: 470, y: 540, empty: '/chill/scenes/interior-glass-empty.webp', den: '/chill/scenes/interior-glass-den.webp', bacxiu: '/chill/scenes/interior-glass-bacxiu.webp'}},
    lamp: {x: 63, y: 42},
    lampAlways: false,
    laptop: {x: 235, y: 119},
    headphones: {x: 262, y: 90},
  },
  {
    // Ban công tầng 2 phố cổ: không kính, nhìn xuống phố qua lan can sắt
    id: 'balcony',
    name: 'Balcony',
    interior: '/chill/scenes/room-balcony.webp',
    interiorScale: 2,
    thumb: '/chill/scenes/room-balcony-thumb.webp',
    view: {x: 0, y: 0, w: 320, h: 156},
    panes: [],
    streetDy: 18,
    // Video loop Kling (O1 Pro, 10s): đọc sách, lật trang, cầm ly cà phê đá uống rồi đặt lại
    character: {
      kind: 'video',
      at: {x: 371, y: 118, w: 269, h: 239},
      hi: {src: '/chill/scenes/room-balcony-loop@2x.webp?v=2', scale: 2, cols: 10, frames: 81, fps: 8},
      lo: {src: '/chill/scenes/room-balcony-loop.webp?v=2', scale: 1, cols: 12, frames: 121, fps: 12},
      duration: 121 / 12,
      sip: [1.1, 9.1],
      noel: {
        hi: '/chill/scenes/room-balcony-loop-noel@2x.webp?v=2',
        lo: '/chill/scenes/room-balcony-loop-noel.webp?v=2',
        glow: {src: '/chill/scenes/room-balcony-loop-glow.webp?v=2', scale: 1, cols: 10, frames: 81, fps: 8},
      },
    },
    // Bản nữ (scripts/chill-girl-room-art.py), cùng ô với nam. Đoạn uống gồm cả lật trang (2,1 giây)
    // nên lúc ngồi đọc không lật trang liên tục.
    girl: {
      interior: '/chill/scenes/room-balcony-girl.webp',
      // Ảnh thẻ chọn phòng khi khách chọn Chị (ảnh thẻ của anh, thay vùng người ngồi)
      thumb: '/chill/scenes/room-balcony-girl-thumb.webp',
      character: {
        kind: 'video',
        at: {x: 371, y: 118, w: 269, h: 239},
        hi: {src: '/chill/scenes/room-balcony-girl-loop@2x.webp?v=2', scale: 2, cols: 10, frames: 81, fps: 8},
        lo: {src: '/chill/scenes/room-balcony-girl-loop.webp?v=2', scale: 1, cols: 12, frames: 121, fps: 12},
        duration: 121 / 12,
        sip: [2.0, 9.0],
        noel: {
          hi: '/chill/scenes/room-balcony-girl-loop-noel@2x.webp?v=2',
          lo: '/chill/scenes/room-balcony-girl-loop-noel.webp?v=2',
          glow: {src: '/chill/scenes/room-balcony-girl-loop-glow.webp?v=2', scale: 1, cols: 10, frames: 81, fps: 8},
        },
      },
    },
    screen: null,
    screenBehind: false,
    cat: {x: 60, y: 197},
    // Đầu lan can, tới trước bụi hoa giấy
    catRoom: [44, 186],
    // Cụm đồ trên lan can, sau đầu mèo (mèo 60–136): lọ tip, ly của người mời, cần câu
    toy: {base: {x: 190, y: 196}, tip: {x: 198, y: 172}, hideY: 199},
    notebook: null,
    // Trên lan can, sát đầu mèo; ly của người mời đứng ngay bên phải lọ. Trước đây lọ đứng trên
    // bàn nhỏ, đúng chỗ tay người ngồi đưa lên cầm ly nên đè lên bàn tay
    tipJar: {x: 151, y: 196, cupDx: 21},
    // Thanh trên lan can, chừa mèo nằm đầu lan can, cụm lọ tip + cần câu và 2 bụi hoa giấy
    shelf: [292, 322, 352, 214].map((x) => ({x, y: 196})),
    steam: null,
    drink: null,
    lamp: {x: 44, y: 28},
    lampAlways: false,
    laptop: null,
    headphones: {x: 256, y: 80},
  },
  {
    // Góc học trong phòng: đèn bàn luôn sáng, cửa sổ 2 ô nhìn ra phố
    id: 'desk',
    name: 'Night desk',
    interior: '/chill/scenes/room-desk.webp',
    interiorScale: 2,
    thumb: '/chill/scenes/room-desk-thumb.webp',
    view: {x: 121, y: 10, w: 181, h: 121},
    panes: [
      {x: 121, w: 79},
      {x: 216, w: 86},
    ],
    streetDy: 0,
    // Video loop Kling (O1 Pro, 10s): gõ phím, thở, cầm ly cà phê đá uống rồi đặt lại
    character: {
      kind: 'video',
      at: {x: 437, y: 136, w: 203, h: 202},
      hi: {src: '/chill/scenes/room-desk-loop@2x.webp?v=2', scale: 2, cols: 10, frames: 81, fps: 8},
      lo: {src: '/chill/scenes/room-desk-loop.webp?v=2', scale: 1, cols: 12, frames: 121, fps: 12},
      duration: 121 / 12,
      sip: [1.62, 8.3],
      noel: {
        hi: '/chill/scenes/room-desk-loop-noel@2x.webp?v=2',
        lo: '/chill/scenes/room-desk-loop-noel.webp?v=2',
        glow: {src: '/chill/scenes/room-desk-loop-glow.webp?v=2', scale: 1, cols: 10, frames: 81, fps: 8},
      },
    },
    // Bản nữ (scripts/chill-girl-room-art.py): ô cao hơn ô nam 10 px gốc cho đỉnh tóc, rộng hơn
    // 8 px bên trái cho bàn tay; lòng màn trong ảnh tĩnh và trong từng khung đều trong suốt
    girl: {
      interior: '/chill/scenes/room-desk-girl.webp?v=2',
      // Ảnh thẻ chọn phòng khi khách chọn Chị (ảnh thẻ của anh, thay vùng người ngồi)
      thumb: '/chill/scenes/room-desk-girl-thumb.webp',
      character: {
        kind: 'video',
        at: {x: 429, y: 131, w: 211, h: 207},
        hi: {src: '/chill/scenes/room-desk-girl-loop@2x.webp?v=3', scale: 2, cols: 10, frames: 81, fps: 8},
        lo: {src: '/chill/scenes/room-desk-girl-loop.webp?v=3', scale: 1, cols: 12, frames: 121, fps: 12},
        duration: 121 / 12,
        sip: [1.67, 8.5],
        noel: {
          hi: '/chill/scenes/room-desk-girl-loop-noel@2x.webp?v=4',
          lo: '/chill/scenes/room-desk-girl-loop-noel.webp?v=4',
          glow: {src: '/chill/scenes/room-desk-girl-loop-glow.webp?v=2', scale: 1, cols: 10, frames: 81, fps: 8},
        },
      },
    },
    // Lòng màn hình (đã khoét khỏi ảnh tĩnh, dải màn xám cũ trong video đã xoá). Vai người
    // vẽ sẵn trong ảnh tĩnh nên màn vẽ dưới ảnh, viền laptop che phần thừa
    screen: {x: 436, y: 219, w: 99, h: 51},
    screenBehind: true,
    cat: {x: 270, y: 283},
    // Giữa cốc cà phê và ô kệ đầu tiên
    catRoom: [268, 364],
    toy: {base: {x: 262, y: 250}, tip: {x: 270, y: 228}, hideY: 300},
    notebook: {x: 118, y: 258, w: 92, h: 28},
    // Mép trước bàn, giữa sổ mở và cốc cà phê nóng — ngay dưới ánh đèn bàn
    tipJar: {x: 222, y: 304, cupDx: 24},
    // Bậu cửa sổ, giữa chỗ mèo nằm (cat.x … cat.x + 90) và laptop
    shelf: [370, 395, 419].map((x) => ({x, y: 267})),
    steam: {x: 124, y: 126},
    drink: null,
    lamp: {x: 33, y: 106},
    lampAlways: true,
    laptop: {x: 233, y: 117},
    headphones: {x: 265, y: 89},
    // Dây trên kệ sách (trái → phải) rồi dây buông dọc mép kệ xuống góc trái
    stringLights: [[240, 107], [287, 103], [335, 91], [374, 72], [408, 44], [229, 150], [232, 206], [226, 261], [196, 312], [158, 332], [112, 350], [65, 360], [22, 360]],
  },
  {
    // Về quê ăn Tết (scripts/chill-tet-room-art.py): nhà sàn miền Tây đêm Tết, mâm cỗ thay bàn làm việc,
    // người ngồi quay lưng nhìn ra bến sông. Tranh AI 1280×720 đã chỉnh màu W4 và viết câu đối; sông,
    // đèn lồng, nến, khói nhang, ghe, hoa mai và ông bà động bằng code (tet-room.ts). Người ngồi chỉ có
    // 2 tư thế (ngồi yên / nâng chén trà), vùng che ôm sát nên không thở, không gõ phím
    id: 'tet',
    name: 'Tết at home',
    interior: '/chill/scenes/room-tet.webp',
    interiorScale: 2,
    thumb: '/chill/scenes/room-tet-thumb.webp',
    view: {x: 0, y: 0, w: 0, h: 0},
    panes: [],
    streetDy: 0,
    character: {
      kind: 'frames',
      src: '/chill/scenes/room-tet-pose.webp',
      at: {x: 435, y: 227, w: 71, h: 94},
      cells: {base: [0, 0], typing: [142, 0], sip: [284, 0], mask: [426, 0]},
      hands: {x: 0, y: 0, w: 0, h: 0},
      shoulders: 0,
    },
    girl: {
      interior: '/chill/scenes/room-tet-girl.webp',
      thumb: '/chill/scenes/room-tet-girl-thumb.webp',
      character: {
        kind: 'frames',
        src: '/chill/scenes/room-tet-girl-pose.webp',
        at: {x: 435, y: 215, w: 109, h: 126},
        cells: {base: [0, 0], typing: [218, 0], sip: [436, 0], mask: [654, 0]},
        hands: {x: 0, y: 0, w: 0, h: 0},
        shoulders: 0,
      },
    },
    screen: null,
    screenBehind: false,
    // Mướp nằm trên băng ghế tre sát chân ông, nhỏ một nửa cho hợp cỡ người trong tranh (sàn sát đáy
    // tranh bị cắt mất khi màn rộng hơn 16:9, vd điện thoại xoay ngang)
    cat: {x: 101, y: 298},
    catRoom: [96, 108],
    spriteScale: 0.5,
    // Màn dọc: mâm cỗ ở giữa, bé và người ngồi hai bên; ông bà kéo sang trái là thấy (sát phải như
    // phòng khác thì mất hết cảnh sum vầy)
    focusX: 355,
    // Không dùng làm cần câu (spriteScale); vẫn là chỗ để túi đồ / bưu thiếp khi mèo đi chơi xa (đầu ghế)
    toy: {base: {x: 104, y: 298}, tip: {x: 110, y: 280}, hideY: 310},
    notebook: null,
    // Góc trái mặt bàn, trước nồi kho
    tipJar: {x: 252, y: 306, cupDx: 16},
    // Ghế đẩu tre góc phải (không bày lên bàn thờ; băng ghế là chỗ mèo nằm)
    shelf: [614, 628].map((x) => ({x, y: 302})),
    // Tô canh giữa mâm (lưới 320×180). Bàn sát mép sông: hơi bay thấp, mờ, không kéo thành vệt sáng
    // qua cầu tàu và mặt nước
    steam: {x: 197, y: 128, rise: 5, alpha: 0.16},
    drink: null,
    lamp: {x: 0, y: 0},
    lampAlways: false,
    laptop: null,
    headphones: null,
    fixedNight: true,
    // Dây đèn dưới mái hiên và trên bàn thờ (tâm bóng tìm tự động trong script)
    stringLights: [[0, 78], [30, 83], [68, 73], [252, 80], [276, 98], [309, 109], [343, 108], [369, 94], [386, 110], [413, 119], [438, 121], [466, 115], [486, 114], [517, 128], [550, 129], [577, 122], [602, 108], [624, 99], [650, 108], [682, 115], [708, 114], [736, 106], [764, 91], [805, 88], [826, 97], [859, 100], [899, 92], [929, 75], [966, 62], [1001, 80], [1041, 87]],
  },
]

export const themeById = (id: string | undefined) => THEMES.find((t) => t.id === id) ?? THEMES[0]

// Ảnh nội thất + người ngồi của phòng theo lựa chọn nam / nữ
// sketch: công tắc chị ký hoạ (phòng có bản ký hoạ thì dùng, không thì bản gõ laptop)
export const seatArt = (theme: Theme, seat: Seat, sketch = false): {interior: string; character: Theme['character']; page?: PageQuad} =>
  (seat === 'girl' && sketch && theme.girlSketch) || (seat === 'girl' && theme.girl) || {interior: theme.interior, character: theme.character}

export const hasGirl = (id: ThemeId) => !!themeById(id).girl
