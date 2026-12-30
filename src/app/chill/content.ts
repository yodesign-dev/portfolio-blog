import {DESTINATIONS, type Destination} from '@/components/chill/destinations'
import {NEW_TRACK_DAYS, STATIONS, TRACKS, stationOf, type StationId, type Track} from '@/components/chill/tracks'
import {sanityFetch} from '@/sanity/lib/fetch'
import type {ChillUpdate} from '@/components/chill/Changelog'
import type {NeonSign} from '@/components/chill/facade'
import {ALL_LAYERS, NOEL_2026, TET_2027, activeSeason, tetCardState, type Season, type TetCardState, type SeasonLayers, type SeasonMoment} from '@/components/chill/season'
import {isLiveUrl, type ChillLive} from '@/components/chill/live'

// Nội dung của /chill và /chill/embed: nhạc, điểm đến, nhật ký thay đổi.
//
// Nhạc + điểm đến quản lý trong Sanity Studio. Code (tracks.ts / destinations.ts)
// chỉ còn vài bài + Hà Nội dự phòng, dùng khi Sanity không trả về gì.
// Chỉ lấy bản đã đủ file/ảnh và không bị "Ẩn khỏi trang" — máy dev
// bật CHILL_DEV_HIDDEN=1 thì lấy cả điểm đến lẫn bài nhạc đang ẩn để thử (vd cảnh mới, trạm
// nhạc mới chưa mở cho khách).
const CHILL_QUERY = `{
  "tracks": *[_type == "chillTrack" && ($showHidden || hidden != true) && (defined(audio.asset) || defined(localFile))]
    | order(select(station == "acoustic" => 0, station == "noel" => 1, station == "focus" => 2, station == "night" => 3, station == "sax" => 4, station == "throwback" => 5, station == "memories" => 6, station == "lofi" => 7, station == "study" => 8, 9) asc,
            coalesce(order, 9999) asc, _createdAt asc) {
    "id": coalesce(key.current, _id),
    title,
    mood,
    vocals,
    station,
    offSeasonStation,
    duration,
    _createdAt,
    "src": coalesce(audio.asset->url, localFile)
  },
  "destinations": *[_type == "chillDestination" && ($showHidden || hidden != true) && defined(slug.current)
    && defined(morning.asset) && defined(afternoon.asset) && defined(night.asset)]
    | order(coalesce(order, 9999) asc, _createdAt asc) {
    "id": slug.current,
    name,
    region,
    timeZone,
    tilt,
    laneShift,
    scenery,
    showFrom,
    showUntil,
    badge,
    "morning": morning.asset->url,
    "afternoon": afternoon.asset->url,
    "night": night.asset->url,
    "minWidth": math::min([morning.asset->metadata.dimensions.width, afternoon.asset->metadata.dimensions.width, night.asset->metadata.dimensions.width]),
    "signs": signs[defined(text)]{text, x, y, color, mode}
  },
  "updates": *[_type == "chillUpdate" && defined(title) && defined(date) && count(items) > 0]
    | order(date desc, _createdAt desc)[0...12] {
    "id": _id,
    title,
    titleEn,
    date,
    kind,
    version,
    announce,
    banner,
    action,
    actionLabel,
    actionLabelEn,
    "items": items[defined(text)]{icon, text, textEn},
    "image": image.asset->{url, mimeType, "w": metadata.dimensions.width, "h": metadata.dimensions.height},
    "imageAlt": image.alt,
    "imageAltEn": image.altEn
  },
  "shelfOpen": *[_id == "chillSettings"][0].shelfOpen,
  "playCountsOpen": *[_id == "chillSettings"][0].playCountsOpen,
  "questOpen": *[_id == "chillSettings"][0].questOpen,
  "catToyOpen": *[_id == "chillSettings"][0].catToyOpen,
  "seatPickOpen": *[_id == "chillSettings"][0].seatPickOpen,
  "streetMotionOpen": *[_id == "chillSettings"][0].streetMotionOpen,
  "stringLightsOpen": *[_id == "chillSettings"][0].stringLightsOpen,
  "sketchOpen": *[_id == "chillSettings"][0].sketchOpen,
  "miniPlayerOpen": *[_id == "chillSettings"][0].miniPlayerOpen,
  "facadeOpen": *[_id == "chillSettings"][0].facadeOpen,
  "highlandOpen": *[_id == "chillSettings"][0].highlandOpen,
  "xomFxOpen": *[_id == "chillSettings"][0].xomFxOpen,
  "marketOpen": *[_id == "chillSettings"][0].marketOpen,
  "sleepTimerOpen": *[_id == "chillSettings"][0].sleepTimerOpen,
  "realTimeOpen": *[_id == "chillSettings"][0].realTimeOpen,
  "favOpen": *[_id == "chillSettings"][0].favOpen,
  "musicPixelOpen": *[_id == "chillSettings"][0].musicPixelOpen,
  "stationGridOpen": *[_id == "chillSettings"][0].stationGridOpen,
  "brewDeskOpen": *[_id == "chillSettings"][0].brewDeskOpen,
  "welcomeObOpen": *[_id == "chillSettings"][0].welcomeObOpen,
  "compactOpen": *[_id == "chillSettings"][0].compactOpen,
  "focusLiteOpen": *[_id == "chillSettings"][0].focusLiteOpen,
  "focusTidyOpen": *[_id == "chillSettings"][0].focusTidyOpen,
  "donateNudgeOpen": *[_id == "chillSettings"][0].donateNudgeOpen,
  "tripOpen": *[_id == "chillSettings"][0].tripOpen,
  "tripPhins": *[_id == "chillSettings"][0].tripPhins,
  "catTalkOpen": *[_id == "chillSettings"][0].catTalkOpen,
  "ytInviteOpen": *[_id == "chillSettings"][0].ytInviteOpen,
  "phinMoodOpen": *[_id == "chillSettings"][0].phinMoodOpen,
  "tetCardOpen": *[_id == "chillSettings"][0].tetCardOpen,
  "greetCardOpen": *[_id == "chillSettings"][0].greetCardOpen,
  "tetRoomOpen": *[_id == "chillSettings"][0].tetRoomOpen,
  "seasonsOpen": *[_id == "chillSettings"][0].seasonsOpen,
  "seasons": *[_type == "chillSeason" && enabled == true && defined(start) && defined(end) && defined(key.current)] | order(start asc) {
    "id": key.current,
    pack,
    start,
    end,
    layers,
    "moments": moments[defined(kind) && defined(start) && defined(end)]{kind, start, end}
  },
  "liveOpen": *[_id == "chillSettings"][0].liveOpen,
  "lives": *[_type == "chillLive" && enabled == true && defined(url) && defined(start) && defined(end)] | order(start desc)[0...6] {
    "id": _id,
    url,
    start,
    end
  }
}`

type ChillContent = {
  tracks: {id: string; title: string; mood?: string; vocals?: boolean; station?: string; offSeasonStation?: string; duration?: number; _createdAt?: string; src: string}[]
  destinations: {
    id: string
    name: string
    region?: string
    timeZone?: string
    tilt?: number
    laneShift?: number
    scenery?: string
    morning: string
    afternoon: string
    night: string
    minWidth?: number | null
    showFrom?: string | null
    showUntil?: string | null
    badge?: string | null
    signs?: NeonSign[] | null
  }[]
  shelfOpen?: boolean | null
  playCountsOpen?: boolean | null
  questOpen?: boolean | null
  catToyOpen?: boolean | null
  seatPickOpen?: boolean | null
  streetMotionOpen?: boolean | null
  stringLightsOpen?: boolean | null
  sketchOpen?: boolean | null
  miniPlayerOpen?: boolean | null
  facadeOpen?: boolean | null
  highlandOpen?: boolean | null
  xomFxOpen?: boolean | null
  marketOpen?: boolean | null
  sleepTimerOpen?: boolean | null
  realTimeOpen?: boolean | null
  favOpen?: boolean | null
  musicPixelOpen?: boolean | null
  stationGridOpen?: boolean | null
  brewDeskOpen?: boolean | null
  welcomeObOpen?: boolean | null
  compactOpen?: boolean | null
  focusLiteOpen?: boolean | null
  focusTidyOpen?: boolean | null
  donateNudgeOpen?: boolean | null
  tripOpen?: boolean | null
  tripPhins?: number | null
  catTalkOpen?: boolean | null
  ytInviteOpen?: boolean | null
  phinMoodOpen?: boolean | null
  tetCardOpen?: boolean | null
  greetCardOpen?: boolean | null
  tetRoomOpen?: boolean | null
  seasonsOpen?: boolean | null
  seasons?: {id: string; pack?: string; start: string; end: string; layers?: Partial<SeasonLayers> | null; moments?: SeasonMoment[] | null}[] | null
  liveOpen?: boolean | null
  lives?: ChillLive[] | null
  updates: (Omit<ChillUpdate, 'image'> & {image?: {url: string; mimeType?: string; w?: number; h?: number} | null})[]
}

// Sanity CDN tự cắt/thu nhỏ ảnh về đúng khung phố của canvas (560×238)
const sceneUrl = (url: string) => `${url}?w=560&h=238&fit=crop&fm=webp&q=90`
// Bản nét (1120×476 = 4 px mỗi ô lưới, đúng mật độ sprite) — chỉ khi cả 3 ảnh gốc đủ
// lớn; ảnh gốc 560 px mà bắt CDN phóng lên thì chỉ nhoè thêm
const sceneHdUrl = (url: string) => `${url}?w=1120&h=476&fit=crop&fm=webp&q=90`
// Cảnh có ảnh gốc chỉ 560 px: bản vẽ lại 1120 px (Nano Banana 2.1, cùng bố cục, vạch vỉa hè /
// làn xe giữ nguyên) nằm trong /public, ưu tiên hơn ảnh Studio khi bật "Mặt phố sống động"
// Xóm đạo: ảnh Studio có đèn chùm cầu vồng giữa hẻm, bản trong /public đã xoá (sửa ảnh, ghép đúng vùng)
const LOCAL_HD = new Set(['saigon', 'hue', 'dalat', 'nhatrang', 'cantho', 'tiengiang', 'xom-dao'])
const localHd = (id: string) => ({
  morning: `/chill/scenes/hd/${id}-morning.webp`,
  afternoon: `/chill/scenes/hd/${id}-afternoon.webp`,
  night: `/chill/scenes/hd/${id}-night.webp`,
})

function isTimeZone(tz?: string): tz is string {
  if (!tz) return false
  try {
    new Intl.DateTimeFormat('en', {timeZone: tz})
    return true
  } catch {
    return false
  }
}

export async function getChillContent(revalidate: number) {
  const showHidden = process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_HIDDEN === '1'
  const content = await sanityFetch<ChillContent>({query: CHILL_QUERY, params: {showHidden}, revalidate}).catch(
    (): ChillContent => ({tracks: [], destinations: [], updates: []})
  )

  // Theme theo mùa: công tắc tổng + lịch trong "Chill · Mùa". Máy dev: CHILL_DEV_SEASON=1 dùng lịch Noel 2026 + Tết 2027
  const seasons: Season[] =
    process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_SEASON === '1'
      ? [NOEL_2026, TET_2027]
      : content.seasonsOpen === true
        ? (content.seasons ?? []).flatMap((s) =>
            s.pack === 'noel' || s.pack === 'tet' ? [{id: s.id, pack: s.pack, start: s.start, end: s.end, layers: {...ALL_LAYERS, ...s.layers}, moments: s.moments ?? []}] : []
          )
        : []
  // Trạm Noel chỉ có bài trong mùa, nên ngoài mùa không hiện tab (kể cả extension). Bài upload từ
  // trước nên nhãn "Mới" tính từ ngày vào mùa. Máy dev: CHILL_DEV_HIDDEN=1 thấy luôn để thử.
  // Hết mùa, bài có "Sau mùa chuyển sang trạm" nối vào cuối trạm đó; carol nghỉ tới mùa sau.
  // Trước mùa đầu tiên thì chưa bài nào đi đâu cả
  // Chỉ mùa Noel mới có trạm riêng (mùa Tết không mở trạm Noel, không đẩy carol đi đâu)
  const now = Date.now()
  const noelSeasons = seasons.filter((s) => s.pack === 'noel')
  const season = activeSeason(noelSeasons, now)
  const noelNew = season ? now - Date.parse(season.start) < NEW_TRACK_DAYS * 86_400_000 : false
  const seasonOver = !season && noelSeasons.some((s) => Date.parse(s.end) <= now)

  const toTrack = (t: ChillContent['tracks'][number]): Track => ({
    id: t.id,
    title: t.title,
    mood: t.mood ?? '',
    ...(t.vocals ? {vocals: true} : {}),
    duration: t.duration ?? 0,
    src: t.src,
    station: STATIONS.some((st) => st.id === t.station) ? (t.station as StationId) : undefined,
    isNew: t.station === 'noel' ? noelNew : t._createdAt ? now - Date.parse(t._createdAt) < NEW_TRACK_DAYS * 86_400_000 : undefined,
  })
  const regular = content.tracks.filter((t) => t.station !== 'noel' || season || (showHidden && !seasonOver)).map(toTrack)
  // Trạm đích chưa có bài nào (vd mọi bài đang ẩn) thì thôi, không dựng tab chỉ vì vài bài này
  const moved = seasonOver
    ? content.tracks
        .filter((t) => t.station === 'noel' && regular.some((r) => stationOf(r) === t.offSeasonStation))
        .map((t) => ({...toTrack(t), station: t.offSeasonStation as StationId, isNew: false}))
    : []
  const fromStudio: Track[] = [...regular, ...moved]
  // Sanity lỗi / chưa có bài nào → bộ dự phòng trong code
  const tracks: Track[] = fromStudio.length ? fromStudio : TRACKS

  const fromStudioDest: Destination[] = content.destinations.map((d) => ({
    id: d.id,
    name: d.name,
    region: d.region ?? '',
    timeZone: isTimeZone(d.timeZone) ? d.timeZone : 'Asia/Ho_Chi_Minh',
    tilt: d.tilt,
    laneShift: d.laneShift,
    scenery: d.scenery === 'countryside' || d.scenery === 'railway' || d.scenery === 'oldtown' ? d.scenery : 'street',
    streets: {morning: sceneUrl(d.morning), afternoon: sceneUrl(d.afternoon), night: sceneUrl(d.night)},
    streetsHd: LOCAL_HD.has(d.id) ? localHd(d.id) : (d.minWidth ?? 0) >= 1120 ? {morning: sceneHdUrl(d.morning), afternoon: sceneHdUrl(d.afternoon), night: sceneHdUrl(d.night)} : undefined,
    signs: d.signs?.length ? d.signs : undefined,
    showFrom: d.showFrom ?? undefined,
    showUntil: d.showUntil ?? undefined,
    badge: d.badge === 'noel' ? 'noel' : undefined,
  }))
  const destinations: Destination[] = [...(fromStudioDest.length ? fromStudioDest : DESTINATIONS)]
  // Chỉ máy dev: thêm cảnh đồng miền Tây (ảnh local, đang làm) để thử trước khi đưa lên Studio
  if (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_MIENTAY === '1') {
    const img = (t: string) => `/chill/scenes/mientay-${t}.webp`
    destinations.push({
      id: 'mientay-dev',
      name: 'Miền Tây (dev)',
      region: 'Việt Nam',
      timeZone: 'Asia/Ho_Chi_Minh',
      scenery: 'countryside',
      streets: {morning: img('morning'), afternoon: img('afternoon'), night: img('night')},
    })
  }
  // Chỉ máy dev: phố đường tàu Hà Nội (ảnh local) để thử trước khi đưa lên Studio
  if (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_RAILWAY === '1') {
    const img = (t: string) => `/chill/scenes/hanoi-tau-${t}.webp`
    destinations.unshift({
      id: 'railway-dev',
      name: 'Đường tàu (dev)',
      region: 'Việt Nam',
      timeZone: 'Asia/Ho_Chi_Minh',
      scenery: 'railway',
      streets: {morning: img('morning'), afternoon: img('afternoon'), night: img('night')},
    })
  }

  // Ảnh tĩnh: CDN thu về 800px webp · GIF giữ nguyên để còn chuyển động
  const updates: ChillUpdate[] = (content.updates ?? []).map(({image, ...u}) => ({
    ...u,
    image: image?.url
      ? {src: image.mimeType === 'image/gif' ? image.url : `${image.url}?w=800&fm=webp&q=85`, w: image.w ?? 16, h: image.h ?? 9}
      : null,
  }))

  // Kệ sưu tầm: bật ở Studio. Máy dev bật thử được bằng CHILL_DEV_SHELF=1 (không đụng Studio)
  const shelfOn = content.shelfOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_SHELF === '1')

  const playCountsOn = content.playCountsOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_PLAYS === '1')
  // Thử thách chung: API tự kiểm tra đủ lựa chọn chưa, trang chỉ cần biết có nên hỏi API
  const questOn = content.questOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_QUEST === '1')
  // Cần câu lông vũ trêu mèo. Máy dev: CHILL_DEV_CATTOY=1
  const catToyOn = content.catToyOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_CATTOY === '1')
  // Khách chọn người ngồi nam / nữ. Máy dev: CHILL_DEV_SEAT=1
  const seatPickOn = content.seatPickOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_SEAT === '1')
  // Người, xe, chó ngoài phố chuyển động mượt (nảy, nan quay, nhún bước). Máy dev: CHILL_DEV_MOTION=1
  const streetMotionOn = content.streetMotionOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_MOTION === '1')
  // Đèn dây trong phòng thở, chớp, đổi màu nhẹ. Máy dev: CHILL_DEV_LIGHTS=1
  const stringLightsOn = content.stringLightsOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_LIGHTS === '1')
  // Chị ký hoạ ở giá vẽ thay vì gõ laptop (Cửa sổ quán). Máy dev: CHILL_DEV_SKETCH=1
  const sketchOn = content.sketchOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_SKETCH === '1')
  // Thu nhỏ quán thành cửa sổ nổi (Document PiP) + Media Session. Máy dev: CHILL_DEV_MINI=1
  const miniPlayerOn = content.miniPlayerOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_MINI === '1')
  // Mặt phố sống động (ảnh nét, đèn đêm, neon, bóng mây). Máy dev: CHILL_DEV_FACADE=1
  const facadeOn = content.facadeOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_FACADE === '1')
  // Đà Lạt sương mù (ảnh mới, sương trôi, khói, kính mờ). Máy dev: CHILL_DEV_HIGHLAND=1
  const highlandOn = content.highlandOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_HIGHLAND === '1')
  // Xóm đạo đêm Noel (đèn hiệu ứng, tuyết bọt trong hẻm, chuông 0h 25/12). Máy dev: CHILL_DEV_XOMFX=1
  const xomFxOn = content.xomFxOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_XOMFX === '1')
  // Cần Thơ chợ nổi (bến sông, ghe, đèn cầu, bảng CHỢ NỔI). Máy dev: CHILL_DEV_MARKET=1
  const marketOn = content.marketOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_MARKET === '1')
  // Hẹn giờ tắt nhạc 15/30/60/90 phút. Máy dev: CHILL_DEV_SLEEP=1
  const sleepTimerOn = content.sleepTimerOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_SLEEP === '1')
  // Bài của tôi: thả tim bài, tab "Của tôi", phát lặp 1 bài. Máy dev: CHILL_DEV_FAV=1
  const favOn = content.favOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_FAV === '1')
  // Nhạc kiểu pixel: đĩa than quay, thanh tua cột sóng, tim pixel. Máy dev: CHILL_DEV_VINYL=1
  const musicPixelOn = content.musicPixelOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_VINYL === '1')
  // Lưới trạm nhạc: 4 cột, thấy hết mọi trạm, thay hàng chip cuộn ngang. Máy dev: CHILL_DEV_GRID=1
  const stationGridOn = content.stationGridOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_GRID === '1')
  // Bàn pha phin: tấm đồng hồ thay thanh nhạc, phin trong cảnh. Máy dev: CHILL_DEV_BREW=1
  const brewDeskOn = content.brewDeskOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_BREW === '1')
  // Màn chào kiểu onboarding (khách mới 2 bước, khách quay lại 1 chạm). Máy dev: CHILL_DEV_OB=1
  const welcomeObOn = content.welcomeObOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_OB === '1')
  // Quán gọn: màn hình mặc định gọn, khách tự bày thêm trong Thực đơn. Máy dev: CHILL_DEV_COMPACT=1
  const compactOn = content.compactOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_COMPACT === '1')
  // Tập trung một chạm (bảng chuẩn bị gọn, tấm đồng hồ hai hàng; cần Bàn pha phin). Máy dev: CHILL_DEV_FOCUS_LITE=1
  const focusLiteOn = content.focusLiteOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_FOCUS_LITE === '1')
  // Tự gọn khi pha (cần Quán gọn). Máy dev: CHILL_DEV_FOCUS_TIDY=1
  const focusTidyOn = content.focusTidyOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_FOCUS_TIDY === '1')
  // Mời Bin cà phê ra ngoài: nút ☕ cố định + lời mời lúc nghỉ phin. Máy dev: CHILL_DEV_DONATE=1
  const donateNudgeOn = content.donateNudgeOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_DONATE === '1')
  // Sáng / chiều / tối theo giờ máy khách. Máy dev: CHILL_DEV_CLOCK=1
  const realTimeOn = content.realTimeOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_CLOCK === '1')
  // Mèo đi chơi xa (cần Kệ sưu tầm). Máy dev: CHILL_DEV_TRIP=1
  const tripOn = content.tripOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_TRIP === '1')
  const tripPhins = Math.min(8, Math.max(1, Math.round(content.tripPhins ?? 3)))
  // Mèo trò chuyện: chào khách, dẫn đường cho lời mời làm quen, biểu cảm pixel. Máy dev: CHILL_DEV_CATTALK=1
  const catTalkOn = content.catTalkOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_CATTALK === '1')
  // Mướp mời xem kênh YouTube (cần Mèo trò chuyện) + thẻ trong Thực đơn. Máy dev: CHILL_DEV_YT=1
  const ytInviteOn = content.ytInviteOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_YT === '1')
  // Hỏi "Phin này thế nào?" trong tổng kết phin, một chạm là có mẩu trong sổ. Máy dev: CHILL_DEV_PHINMOOD=1
  const phinMoodOn = content.phinMoodOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_PHINMOOD === '1')
  // Mướp chúc Tết: nút 🧧 trong quán + tab trên màn chào. Công tắc ở Studio › Sự kiện, ngày mở / đóng theo
  // mùa Tết (Chill · Mùa). Đây là trạng thái lúc dựng trang, máy khách tự so giờ lại. Máy dev: CHILL_DEV_TET=1
  const tetCard: TetCardState = tetDev() ? 'always' : tetCardState(content.tetCardOpen === true, seasons, now)
  // Thiệp của Mướp (Giáng sinh, năm mới), ngày hiện ở GreetingCard.tsx. Máy dev: CHILL_DEV_GREET=1
  const greetCardOn = content.greetCardOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_GREET === '1')
  // Phòng Về quê ăn Tết trong bảng chọn phòng. Máy dev: CHILL_DEV_TETROOM=1
  const tetRoomOn = content.tetRoomOpen === true || (process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_TETROOM === '1')
  // Huy hiệu LIVE: công tắc tổng + lịch trong "Chill · Live". Xem trước bằng ?live=1 hoặc ?live=soon
  const lives: ChillLive[] = content.liveOpen === true ? (content.lives ?? []).filter((l) => isLiveUrl(l.url)) : []
  return {lives, seasons, tracks, destinations, updates, shelfOn, playCountsOn, questOn, catToyOn, seatPickOn, streetMotionOn, stringLightsOn, sketchOn, miniPlayerOn, facadeOn, highlandOn, xomFxOn, marketOn, sleepTimerOn, realTimeOn, favOn, musicPixelOn, stationGridOn, brewDeskOn, welcomeObOn, compactOn, focusLiteOn, focusTidyOn, donateNudgeOn, tripOn, tripPhins, catTalkOn, ytInviteOn, phinMoodOn, tetCard, tetRoomOn, greetCardOn}
}

const tetDev = () => process.env.NODE_ENV === 'development' && process.env.CHILL_DEV_TET === '1'

// /que, /lixi, /chill/thiep chỉ cần biết phần Tết đang mở không: công tắc bật VÀ đang trong mùa Tết.
// Trang dựng lại mỗi lượt vào nên giờ luôn mới; chỉ dữ liệu Studio là giữ `revalidate` giây
export async function getTetCardOn(revalidate: number): Promise<boolean> {
  const d = await sanityFetch<{tetCardOpen?: boolean | null; seasonsOpen?: boolean | null; seasons?: {pack: 'tet'; start: string; end: string}[] | null}>({
    query: `{
      "tetCardOpen": *[_id == "chillSettings"][0].tetCardOpen,
      "seasonsOpen": *[_id == "chillSettings"][0].seasonsOpen,
      "seasons": *[_type == "chillSeason" && enabled == true && pack == "tet" && defined(start) && defined(end) && defined(key.current)]{pack, start, end}
    }`,
    revalidate,
  }).catch(() => null)
  return tetDev() || tetCardState(d?.tetCardOpen === true, d?.seasonsOpen === true ? (d.seasons ?? []) : [], Date.now()) === 'open'
}
