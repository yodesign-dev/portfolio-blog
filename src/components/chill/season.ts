// Mùa của /chill (Noel, Tết…): Studio giữ ngày bắt đầu / kết thúc ("Chill · Mùa"), trang gửi
// cấu hình xuống máy khách và máy khách tự so giờ mỗi phút. Giờ bật / tắt vì thế không phụ
// thuộc cache của trang: đúng giờ là đổi, kể cả tab đang mở, không cần deploy.
//
// Ngày lưu dạng thời điểm tuyệt đối, Studio nhập theo giờ Việt Nam: quán ở Việt Nam nên mùa
// đến theo giờ của quán, mọi khách cùng một lúc.
//
// Xem trước trên link (cả /chill lẫn /chill/record): ?season=noel bật, ?season=0 tắt,
// &at=2026-12-24T20:00 giả giờ (giờ Việt Nam) để thử khoảnh khắc, &fx=fast sao băng dày để soi.
// Tết: ?season=tet&at=2027-02-05T23:58 (lời mời về quê), &at=2027-02-06T00:05 (chúc mừng năm mới).
//
// Mỗi gói (pack) chỉ dùng lớp của mình: Noel bỏ qua các lớp Tết và ngược lại.

export type SeasonPack = 'noel' | 'tet'
// giaothua: pháo hoa dày, qua 00:00 (giờ Việt Nam) hiện chúc mừng năm mới · fireworks: pháo hoa thưa
export type SeasonMomentKind = 'foam' | 'meteors' | 'giaothua' | 'fireworks'
export type SeasonMoment = {kind: SeasonMomentKind; start: string; end: string}

export type SeasonLayers = {
  lights: boolean
  roomLights: boolean
  snow: boolean
  meteors: boolean
  tree: boolean
  catHat: boolean // tên cũ: nay là khăn len của mèo
  seat: boolean
  santa: boolean
  trainLights: boolean
  shelf: boolean
  // Tết
  tetRoom: boolean // Phòng "Về quê ăn Tết" có trong bảng chọn phòng + lời mời về quê đêm giao thừa
  fireworks: boolean // Pháo hoa ngoài sông (Phòng Tết) + chúc mừng năm mới lúc 00:00
  lixi: boolean // Mỗi phin xong treo một bao lì xì lên cây mai
}

export type Season = {
  id: string
  pack: SeasonPack
  start: string
  end: string
  layers: SeasonLayers
  moments: SeasonMoment[]
}

export const ALL_LAYERS: SeasonLayers = {lights: true, roomLights: true, snow: true, meteors: true, tree: true, catHat: true, seat: true, santa: true, trainLights: true, shelf: true, tetRoom: true, fireworks: true, lixi: true}

// Bật sau Lễ Tạ ơn của Mỹ, cùng ngày video Noel 2 giờ lên YouTube, tắt sau Noel 1 tuần:
// 27/11/2026 00:00 → hết 1/1/2027 (giờ Việt Nam).
// Tuyết bọt tối 24–25/12, mưa sao băng đêm 13–14/12 (đỉnh Song Tử)
export const NOEL_2026: Season = {
  id: 'noel-2026',
  pack: 'noel',
  start: '2026-11-27T00:00:00+07:00',
  end: '2027-01-02T00:00:00+07:00',
  layers: ALL_LAYERS,
  moments: [
    {kind: 'meteors', start: '2026-12-13T19:00:00+07:00', end: '2026-12-14T05:00:00+07:00'},
    {kind: 'meteors', start: '2026-12-14T19:00:00+07:00', end: '2026-12-15T05:00:00+07:00'},
    {kind: 'foam', start: '2026-12-24T19:00:00+07:00', end: '2026-12-24T22:00:00+07:00'},
    {kind: 'foam', start: '2026-12-25T19:00:00+07:00', end: '2026-12-25T22:00:00+07:00'},
  ],
}

// Tết Đinh Mùi: mùng 1 là thứ Bảy 6/2/2027. Mở từ 16/1 (3 tuần trước mùng 1, sau mùa Noel), tắt hết 15/2 (qua rằm tháng Giêng
// còn xa, nhưng sau mùng 10 là đã đi làm lại). Giao thừa 23:30 → 00:30, tối mùng 1–3 pháo hoa thưa
export const TET_2027: Season = {
  id: 'tet-2027',
  pack: 'tet',
  start: '2027-01-16T00:00:00+07:00',
  end: '2027-02-16T00:00:00+07:00',
  layers: ALL_LAYERS,
  moments: [
    {kind: 'giaothua', start: '2027-02-05T23:30:00+07:00', end: '2027-02-06T00:30:00+07:00'},
    {kind: 'fireworks', start: '2027-02-06T19:00:00+07:00', end: '2027-02-06T22:00:00+07:00'},
    {kind: 'fireworks', start: '2027-02-07T19:00:00+07:00', end: '2027-02-07T22:00:00+07:00'},
    {kind: 'fireworks', start: '2027-02-08T19:00:00+07:00', end: '2027-02-08T22:00:00+07:00'},
  ],
}

// Bộ art có trong code. Mùa mới cần deploy một lần cho bộ art, sau đó chỉ đổi ở Studio
const PREVIEW: Record<string, Season> = {noel: NOEL_2026, tet: TET_2027}

export function activeSeason(seasons: Season[], now: number) {
  return seasons.find((s) => Date.parse(s.start) <= now && now < Date.parse(s.end)) ?? null
}

// Mướp chúc Tết (Xin quẻ + Gửi thiệp) mở theo mùa Tết trong Studio, công tắc tetCardOpen để cho phép / tắt gấp.
// off: công tắc tắt · wait: đã bật, chưa tới (hoặc đã qua) mùa · open: đang trong mùa · always: máy dev, bỏ qua lịch
export type TetCardState = 'off' | 'wait' | 'open' | 'always'

export function tetCardState(allowed: boolean, seasons: Pick<Season, 'pack' | 'start' | 'end'>[], now: number): 'off' | 'wait' | 'open' {
  if (!allowed) return 'off'
  return seasons.some((s) => s.pack === 'tet' && Date.parse(s.start) <= now && now < Date.parse(s.end)) ? 'open' : 'wait'
}

export const momentOn = (season: Season, kind: SeasonMomentKind, now: number) =>
  season.moments.some((m) => m.kind === kind && Date.parse(m.start) <= now && now < Date.parse(m.end))

// 00:00 giờ Việt Nam ngay trước `t`
const vnMidnight = (t: number) => t - ((t + 7 * 3_600_000) % 86_400_000)

export type TetMoment = {fireworks: 'dense' | 'sparse' | null; invite: boolean; greeting: boolean}

// Khoảnh khắc Tết lúc `now`: pháo hoa (dày lúc giao thừa, thưa tối mùng 1–3), lời mời về quê
// (10 phút cuối năm cũ → hết giao thừa), chúc mừng năm mới (từ 00:00 tới hết giao thừa)
export function tetMoment(season: Season, now: number): TetMoment {
  const eve = season.moments.find((m) => m.kind === 'giaothua' && Date.parse(m.start) <= now && now < Date.parse(m.end))
  const midnight = eve ? vnMidnight(Date.parse(eve.end)) : 0
  return {
    fireworks: eve ? 'dense' : momentOn(season, 'fireworks', now) ? 'sparse' : null,
    invite: !!eve && now >= midnight - 10 * 60_000,
    greeting: !!eve && now >= midnight,
  }
}

export type SeasonPreview = {season: Season | null | undefined; at: number | null; fast: boolean}

// undefined = không ép, theo lịch · null = ép tắt
export function readSeasonPreview(search: string): SeasonPreview {
  const p = new URLSearchParams(search)
  const key = p.get('season')
  const raw = p.get('at')
  // Không ghi múi giờ thì hiểu là giờ Việt Nam
  const at = raw ? Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(raw) ? raw : `${raw}+07:00`) : NaN
  return {
    season: key === null ? undefined : key && PREVIEW[key] ? PREVIEW[key] : null,
    at: Number.isFinite(at) ? at : null,
    fast: p.get('fx') === 'fast',
  }
}

// Khách tự chọn: Bật / Yên tĩnh (trang trí đứng yên) / Tắt. Lưu theo mùa trên máy, tắt Noel
// không kéo theo tắt Tết
export type SeasonPref = 'on' | 'quiet' | 'off'
const prefKey = (id: string) => `chill:season:${id}:pref`
const treeKey = (id: string) => `chill:season:${id}:tree`

export function loadSeasonPref(id: string): SeasonPref {
  try {
    const v = localStorage.getItem(prefKey(id))
    return v === 'quiet' || v === 'off' ? v : 'on'
  } catch {
    return 'on'
  }
}

export function saveSeasonPref(id: string, pref: SeasonPref) {
  try {
    localStorage.setItem(prefKey(id), pref)
  } catch {
    // Chặn storage — lựa chọn chỉ giữ trong lần xem này
  }
}

// Số món đã treo lên cây trong mùa này (mỗi phin xong thêm một món)
export const TREE_MAX = 8

export function loadTree(id: string) {
  try {
    const n = Number(localStorage.getItem(treeKey(id)))
    return Number.isFinite(n) ? Math.min(TREE_MAX, Math.max(0, Math.floor(n))) : 0
  } catch {
    return 0
  }
}

export function saveTree(id: string, n: number) {
  try {
    localStorage.setItem(treeKey(id), String(n))
  } catch {
    // Chặn storage — cây chỉ giữ trong lần xem này
  }
}
