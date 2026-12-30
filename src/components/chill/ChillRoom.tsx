'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import {useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {ChillAudio, type Ambience} from './audio'
import {ChillScene, SCENE_H, SCENE_W, type GroupWall, type TimeOfDay, type Weather} from './scene'
import {DESTINATIONS, destOpen, type Destination} from './destinations'
import {withRiverArt} from './river'
import {STATIONS, TRACKS, VOCAL_STATIONS, newStations, stationName, stationNameOf, stationOf, type StationId, type Track} from './tracks'
import {secBucket, trackEvent} from '@/lib/analytics'
import {Wishlist} from './Wishlist'
import {Diary} from './Diary'
import {ShareButton, shareChill} from './ShareButton'
import {GroupTable} from './GroupTable'
import {arrangeFriends, type TableMember} from './table-view'
import {SupporterBoard, type Board} from './SupporterBoard'
import {hasDonate, loadCup} from './donate-config'
import {SEATS, THEMES, hasGirl, themeById, type Seat, type ThemeId} from './themes'
import {Changelog, WhatsNewButton, useUpdatesSeen, type ChillUpdate} from './Changelog'
import {ChillChat, type ChatMessage} from './ChillChat'
import {setLang, useLang, useT, type Lang} from './i18n'
import {DRINKS, chooseDrink, useDrink, type Drink} from './drink'
import {GUIDE_FIRST_MS, GUIDE_GAP_MS, GUIDE_HOLD_MS, GUIDE_ORDER, GUIDE_PER_VISIT, GUIDE_POINT_MS, GUIDE_SHOW_MS, loadTried, saveTried, type GuideStep} from './guide'
import {PixelGlass} from './pixel-icons'
import {Shelf} from './ShelfBook'
import {useChillApp, useInstall} from './install'
import {MIX_CHANNELS, MIX_PRESETS, SILENT, parseMix, presetOf, sceneMix, type Mix, type MixChannel, type MixPreset} from './mix'
import {addItem, loadShelf, markSeen, pickGift, toggleShown, type ShelfState} from './shelf'
import {TREE_MAX, activeSeason, loadSeasonPref, loadTree, momentOn, readSeasonPreview, saveSeasonPref, saveTree, tetMoment, type Season, type SeasonPref, type TetCardState} from './season'
import {Focus} from './Focus'
import {MIN_FULL_PHIN, type BrewControls, type BrewInfo} from './BrewDesk'
import {Welcome} from './Welcome'
import {type TetFrom} from './tet/TetComposer'
import type {TetDoor} from './tet/TetHub'
import {SeatToggle} from './SeatToggle'
import {useBackClose} from './back-close'
import {onRadioKey} from './radio-keys'
import {AddTrackButton, MusicChooser, MusicPicker, notifyBrew, useBrewMusic} from './BrewMusic'
import {buildSearch, letterOf, searchTracks, stationsAz} from './track-search'
import {addSkip, loadQueue, loadRecent, loadSkips, pushRecent, saveQueue, suggestQueue, totalSeconds, type MusicQueue} from './playlist'
import {MiniPlayer, canMiniPlayer, openMiniWindow} from './MiniPlayer'
import {favList, loadFavs, markPlayed, saveFavs, toggleFav, type Favs} from './favs'
import {PixelHeart, VinylDisc, WaveSeek} from './MusicPixel'
import {PhinMood} from './PhinMood'
import {MiniVideo, canVideoPiP, type MiniVideoTimer} from './MiniVideo'
import {QuestCard} from './QuestCard'
import {NameField} from './NameField'
import {InAppHint} from './InAppHint'
import {CHAT_AFTER_MS, GREET_WAIT_MS, canSpeak, loadCatQuiet, pickChat, saveCatQuiet, emptyLog, forcedGreeting, greetStyle, guideWait, loadLastSeen, logSpoken, pickGreeting, saveLastSeen, speakMs, type GreetId, type VoiceKind, type VoiceLog} from './cat-voice'
import type {Emote} from './cat'
import {UpdateBanner} from './UpdateBanner'
import {CARDS, CARD_WAIT_MS, GreetingCard, dueCard, loadCardArt, rememberClosed, type CardId} from './GreetingCard'
import {LiveBadge} from './LiveBadge'
import {LAYOUT_ALL, LAYOUT_GROUPS, LAYOUT_MIN, LAYOUT_NEW, autoOpen, loadLayout, saveLayout, setAll, setGroup, type Layout, type LayoutGroup, type LayoutState} from './layout'
import {DonateBreakNotice, TidyChatNotice, TidyToldNotice, loadTidy, saveTidy, type TidyPrefs} from './FocusTidy'
import {clockParam, dayTime} from './day-time'
import {DonateButton, canBreakNudge, gaveRecently, loadNudge, saveNudge, type NudgeState} from './DonateNudge'
import type {ChillLive} from './live'
import {loadMe, onMeChange} from './identity'
import type {QuestState} from './quest-shared'
import {BookSparkles, TodayBook} from './TodayBook'
import {EqualizerIcon, HotBadge, NewBadge, NewStationBadge, PlayMeter, playStats, VocalBadge} from './PlayMeter'
import {ScrollRow} from './ScrollRow'
import {addMinutes, addPhin, levelOf, loadRegular, stampToday, streakOf, todayOf, visitDayOf, type Regular} from './regular'
import {PostcardAlbum, PostcardDialog, TripOffer, TripStrip} from './TripPostcard'
import {cohortHit, cohortVisit} from './cohort'
import {COHORT_STAY_MINUTES, dayOf, sourceOf} from './cohort-shared'
import {YoutubeBubble, YoutubeCard} from './YoutubeInvite'
import {YT_AFTER_MS, answered, canInvite, invited, loadYt, saveYt} from './yt-invite'
import {TRIP_PHINS_DEFAULT, backLabel, canOffer, collectTrip, declineTrip, forceBack, loadSeen, loadTrip, markPlaceSeen, pickPlace, sendTrip, souvenirFor, tripMode, tripModeNow, type Postcard, type TripState} from './trip'

// Ngăn thiệp Tết + xin quẻ (lời chúc, quẻ hai thứ tiếng): chỉ tải trong mùa Tết (tetFlag)
const TetSheet = dynamic(() => import('./tet/TetSheet').then((m) => m.TetSheet), {ssr: false})

const PREFS_KEY = 'chill:prefs'
// Đã từng bấm vào mèo → thôi hiện bong bóng gợi ý
const CAT_PETTED_KEY = 'chill:cat-petted'
// Đã mở bảng cài đặt lần nào chưa — chưa thì nút Settings sáng lên + gợi ý
const SETTINGS_SEEN_KEY = 'chill:settings-seen'
// Mã mục "Có gì mới" đã hiện banner trên thanh nhạc (UpdateBanner.tsx)
const BANNER_KEY = 'chill:update-banner'
const BANNER_DELAY = 5000
// Tự gọn khi pha: giờ nghỉ bắt đầu bao lâu thì mèo mới nói câu để dành (để khách xem tổng kết phin trước)
const BREAK_TALK_DELAY_MS = 8000
// …và thông báo trên tấm đồng hồ ra sau câu đó, hoặc sau chừng này nữa nếu mèo không có gì để nói
const BREAK_NOTICE_LATE_MS = 6000
// Đã bật Zen lần nào chưa (chưa → công tắc có chấm cam + vòng sáng), đã hiện gợi ý chưa
const ZEN_SEEN_KEY = 'chill:zen-seen'
// Từ ngần này người (tính cả mình) mới nêu số người đang ở quán. Từng là 2, nhưng "2 người ở quán"
// làm quán trông vắng hơn là không nói gì (12/2026). Cùng ngưỡng ở TeaserWindow.tsx và ChillChat.tsx
const MIN_ONLINE_SHOWN = 5
const ZEN_HINT_KEY = 'chill:zen-hint'
const ZEN_HINT_DELAY_MS = 4000
const ZEN_HINT_MS = 9000
// Vách kính (bàn nhóm): đã thử đổi tường lần nào chưa (chưa → chấm cam ở tab Atmosphere
// khi đang ngồi bàn), đã hiện bong bóng gợi ý trong cảnh bàn nhóm chưa
const WALL_SEEN_KEY = 'chill:wall-seen'
const WALL_HINT_KEY = 'chill:wall-hint'
const WALL_HINT_DELAY_MS = 1600
const WALL_HINT_MS = 9000
// Gợi ý hiện sau khi bấm Play bao lâu, và tự ẩn sau bao lâu
// Mèo nói cảm ơn (t.room.catThanks) sau khi người xem bấm "I've sent it" ở mục donate
const CAT_SAY_MS = 4500
// Giữ tay trên mèo bao lâu thì tính là vuốt ve (gừ gừ) thay vì 1 cú chạm
const CAT_HOLD_MS = 350
// Mèo chơi cần câu tới hết sức thì ngủ bù chừng này mới chơi tiếp
const TOY_REST_MS = 20_000
const TOY_TIP_MS = 3500
// Đã cầm cần câu lần nào chưa (chưa → sao lấp lánh quanh cần câu tới khi cầm, nhãn "Trêu
// mèo" tự hiện một lúc, mèo liếc sang — cần câu mảnh, chìm vào khung cửa, khách không tự thấy)
const TOY_SEEN_KEY = 'chill:toy-seen'
const TOY_HINT_DELAY_MS = 3000
const TOY_HINT_MS = 6000
// Hẹn giờ tắt nhạc: các mốc chọn được · giây nhỏ dần cuối cùng · đã tự mở gợi ý ở trạm Night & Sleep chưa
const SLEEP_MINUTES = [15, 30, 60, 90]
const SLEEP_FADE_S = 60
const SLEEP_HINT_KEY = 'chill:sleep-hint'
// Đã mở bảng hẹn giờ lần nào chưa (chưa → vòng cam quanh nút trăng)
const SLEEP_SEEN_KEY = 'chill:sleep-seen'
// Thẻ gợi ý lúc trời tối (cảnh đang là Đêm, hoặc đồng hồ máy 21:00–4:00): nghe liền chừng này
// mà chưa hẹn giờ thì mời 1 lần / tối, thẻ nằm chừng này (rê chuột lên thì giữ nguyên)
const SLEEP_NUDGE_KEY = 'chill:sleep-nudge'
const SLEEP_NUDGE_AFTER_MS = 2 * 60_000
const SLEEP_NUDGE_MS = 20_000
const SLEEP_NUDGE_PICKS = [30, 60]
// Trạm đã xem lứa bài mới nào (chấm bạc hà trên tab trạm, xem newKeys)
const NEW_SEEN_KEY = 'chill:new-seen'
// Lần ghé trước (ms) — để biết khách quay lại sau bao lâu (event Chill Visit)
const LAST_VISIT_KEY = 'chill:last-visit'
// Đã mở cuốn sổ "Việc hôm nay" trên quầy lần nào chưa (chưa → sao lấp lánh + nhãn gợi ý)
const BOOK_SEEN_KEY = 'chill:book-seen'
// Nhãn gợi ý cạnh cuốn sổ cho khách chưa mở: hiện sau khi vào quán bấy lâu, rồi tự tắt
const BOOK_TIP_DELAY_MS = 4000
const BOOK_TIP_MS = 9000

// Nguồn khách cho event Chill Visit: ?ref= (vd yt, ext), không có thì utm_source
function visitRef() {
  const p = new URLSearchParams(window.location.search)
  const raw = (p.get('ref') || p.get('utm_source') || '').toLowerCase()
  return raw.replace(/[^a-z0-9._-]/g, '').slice(0, 32) || 'none'
}
// Mốc phút đã nghe nhạc trong 1 lần mở trang (event Chill Listen)
const LISTEN_MINUTES = [1, 5, 15, 30, 60]
// Tiễn mèo từ thanh nhạc xong, lời báo giờ về nằm lại bấy lâu
const TRIP_SENT_MS = 9000
// Phút đầu yên tĩnh (quietStart): nghe đủ bấy lâu thì quán mới bắt đầu mời làm quen. Nhớ trên máy
const QUIET_LISTEN_MS = 5 * 60_000
const WARM_KEY = 'chill:warm'
// Lượt nghe: phát đủ 30 giây mới tính (như Spotify); cách hiện trên danh sách xem PlayMeter.tsx
const PLAY_COUNT_MS = 30_000
// Thử thách chung: mã máy, phin đã góp / phiếu đã bỏ trong mùa (theo mã mùa)
const QUEST_UID_KEY = 'chill:quest-uid'
const QUEST_MINE_KEY = 'chill:quest-mine'
const QUEST_VOTE_KEY = 'chill:quest-vote'

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Chặn storage — thử thách vẫn chạy, chỉ không nhớ được số phin của mình
  }
}
// Mốc phút ngồi ở 1 cảnh (event Chill Stay) — dưới 5 phút coi như đang lướt xem
const STAY_MINUTES = [5, 15, 30, 60]
// Màn dọc: đã kéo ngang cảnh lần nào chưa (chưa → gợi ý "kéo để nhìn quanh")
const PAN_SEEN_KEY = 'chill:pan-seen'
const PAN_HINT_DELAY_MS = 1500
const PAN_HINT_MS = 8000
// Màn dọc: vào quán đứng ở người ngồi một lúc (700ms phóng cảnh + 1,5 giây) rồi tự lia sang mèo
const CAT_PAN_DELAY_MS = 2200
// Mèo chào khách quen sau khi vào quán bao lâu
const CAT_GREET_DELAY_MS = 2500
// Không đụng chuột/phím bao lâu thì giấu giao diện
const IDLE_MS = 3500
// Điện thoại xoay ngang: nút nằm đè lên cảnh nên vẫn giấu, nhưng cho lâu hơn vì phải chạm mới gọi lại được
const IDLE_LOW_MS = 6000
// Lần chạm đánh thức giao diện: các nút vừa hiện chưa nhận chạm cho tới khi cú chạm đó xong hẳn
const WAKE_TAP_MS = 350
// Màn thấp nằm ngang (biến thể Tailwind `lowland:` trong globals.css): thanh nhạc 1 hàng cao 58 px,
// cách đáy 8 px, lề 2 bên 12 px. Mèo (+ cần câu) thò xuống dưới mép trên thanh thì thanh né sang bên
// rộng hơn; bên đó hẹp hơn LOW_DOCK_MIN (không đủ chỗ cho các nút + tên bài) thì thanh ở giữa như cũ
const LOWLAND_QUERY = '(orientation: landscape) and (max-height: 500px) and (max-width: 1023.98px)'
const LOW_DOCK_TOP = 58 + 8 + 4
const LOW_DOCK_PAD = 12
const LOW_DOCK_MIN = 340
// Ô đồng hồ Bàn pha phin cần rộng hơn: dưới 400px hàng nhạc của nó ép nút còn 21px
const LOW_PLATE_MIN = 400
// Điện thoại: hàng thông tin dưới thanh trên là chữ trơn, các mục cách nhau bằng dấu chấm giữa
const INFO_ROW =
  'max-sm:text-white/65 max-sm:[&>span]:h-auto max-sm:[&>span]:rounded-none max-sm:[&>span]:bg-transparent max-sm:[&>span]:px-0 max-sm:[&>span]:text-inherit max-sm:[&>span]:backdrop-blur-none max-sm:[&>span+span]:before:mr-2 max-sm:[&>span+span]:before:content-["·"]'

type Box = {left: number; top: number; width: number; height: number}

type Prefs = {
  trackId: string
  volume: number
  ambience: number
  // Bản trộn âm nền riêng (mix.ts); null / chưa có = theo cảnh
  mix?: Mix | null
  // Buổi khách tự chọn. Quán theo giờ thật (realTimeOpen) thì timeAuto = có đi theo giờ không; chưa có
  // timeAuto (lưu trước khi có tính năng) thì chỉ Chiều / Tối là chắc chắn khách đã tự chọn
  time: TimeOfDay
  timeAuto?: boolean
  weather: Weather
  // Phát lặp 1 bài (chỉ dùng khi bật Bài của tôi — favOpen)
  repeat?: boolean
  station: StationId
  destination: string
  travel: number
  theme: ThemeId
  // Người ngồi nam / nữ (chỉ dùng khi Studio bật seatPickOpen)
  seat?: Seat
  panelTab: PanelTab
  zen: boolean
  groupWall: GroupWall
}

// Thực đơn của quán gọn: Có gì (lời mời làm quen, thẻ khách quen) · Màn hình (bật tắt) · Khác
const MENU_TABS = ['explore', 'screen', 'more'] as const
type MenuTab = (typeof MENU_TABS)[number]

// Bảng cài đặt chia 3 tab để khỏi cuộn dài — tab cuối cùng mở được nhớ lại
type PanelTab = 'music' | 'scene' | 'atmosphere'

const PANEL_TABS: {id: PanelTab; label: string; icon: React.ReactNode}[] = [
  {id: 'music', label: 'Music', icon: <MusicIcon />},
  {id: 'scene', label: 'Scene', icon: <MapIcon />},
  {id: 'atmosphere', label: 'Atmosphere', icon: <CloudIcon />},
]

// Tự chuyển điểm đến sau N phút (0 = tắt)
const TRAVEL_OPTIONS = [
  {value: 0, label: 'Off'},
  {value: 3, label: '3 min'},
  {value: 5, label: '5 min'},
  {value: 10, label: '10 min'},
]

const TIMES: {value: TimeOfDay; label: string; icon: React.ReactNode}[] = [
  {value: 'morning', label: 'Morning', icon: <SunriseIcon />},
  {value: 'afternoon', label: 'Afternoon', icon: <SunsetIcon />},
  {value: 'night', label: 'Night', icon: <MoonIcon />},
]

const WEATHERS: {value: Weather; label: string; icon: React.ReactNode}[] = [
  {value: 'clear', label: 'Clear', icon: <SunIcon />},
  {value: 'rain', label: 'Rain', icon: <RainIcon />},
  {value: 'mist', label: 'Mist', icon: <MistIcon />},
]

// Phía sau bàn nhóm (chỉ quán cà phê có bàn nhóm)
const WALLS: {value: GroupWall; label: string; icon: React.ReactNode}[] = [
  {value: 'brick', label: 'Brick', icon: <BrickIcon />},
  {value: 'glass', label: 'Glass', icon: <GlassIcon />},
]

const MIX_ICONS: Record<MixChannel, string> = {rain: '🌧', street: '🛵', cafe: '☕', purr: '🐱'}

const AMBIENCE_FOR: Record<Weather, {kind: Ambience; label: string}> = {
  clear: {kind: 'street', label: 'Street sounds'},
  rain: {kind: 'rain', label: 'Rain on the awning'},
  mist: {kind: 'quiet', label: 'Quiet room'},
}

function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function readPrefs(): Partial<Prefs> {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>
  } catch {
    return {}
  }
}

// Mặc định dùng bộ có sẵn trong code; page.tsx truyền thêm nội dung từ Sanity
export function ChillRoom({
  tracks = TRACKS,
  destinations: rawDestinations = DESTINATIONS,
  updates = [],
  shelfOn: shelfStudio = false,
  playCountsOn = false,
  questOn = false,
  catToyOn = false,
  seatPickOn = false,
  streetMotionOn = false,
  stringLightsOn = false,
  sketchOn = false,
  miniPlayerOn = false,
  facadeOn = false,
  highlandOn = false,
  marketOn = false,
  xomFxOn = false,
  sleepTimerOn = false,
  realTimeOn = false,
  favOn = false,
  musicPixelOn = false,
  stationGridOn = false,
  phinMoodOn = false,
  tetCard = 'off',
  greetCardOn = false,
  tetRoomOn = false,
  brewDeskOn = false,
  welcomeObOn = false,
  compactOn = false,
  focusLiteOn = false,
  focusTidyOn = false,
  donateNudgeOn = false,
  tripOn = false,
  tripPhins = TRIP_PHINS_DEFAULT,
  catTalkOn = false,
  ytInviteOn = false,
  seasons = [],
  lives = [],
}: {
  tracks?: Track[]
  destinations?: Destination[]
  updates?: ChillUpdate[]
  // Kệ sưu tầm (Studio "Chill · Cài đặt"), mặc định tắt
  shelfOn?: boolean
  // Lượt nghe từng bài (Studio "Chill · Cài đặt"), mặc định tắt
  playCountsOn?: boolean
  // Thử thách chung "Cả quán cùng pha phin" (Studio "Chill · Cài đặt"), mặc định tắt
  questOn?: boolean
  // Cần câu lông vũ trêu mèo (Studio "Chill · Cài đặt"), mặc định tắt
  catToyOn?: boolean
  // Khách chọn người ngồi nam / nữ (Studio "Chill · Cài đặt"), mặc định tắt = luôn nam
  seatPickOn?: boolean
  // Người, xe, chó ngoài phố chuyển động mượt (Studio "Chill · Cài đặt"), mặc định tắt.
  // ?motion=1 / ?motion=0 trên URL ghi đè để so trước / sau
  streetMotionOn?: boolean
  // Đèn dây vẽ sẵn trong phòng thở, chớp, đổi màu nhẹ (Studio "Chill · Cài đặt"), mặc định tắt.
  // ?lights=1 / ?lights=0 trên URL ghi đè
  stringLightsOn?: boolean
  // Chị ký hoạ ở giá vẽ thay vì gõ laptop (Studio "Chill · Cài đặt"), mặc định tắt. ?sketch=1 / ?sketch=0 ghi đè
  sketchOn?: boolean
  // Thu nhỏ quán thành cửa sổ nổi (Document PiP) + tên trạm / ảnh / tua trên màn hình khoá
  // (Studio "Chill · Cài đặt"), mặc định tắt. ?mini=1 / ?mini=0 trên URL ghi đè
  miniPlayerOn?: boolean
  // Mặt phố sống động: ảnh nét, đèn đêm, neon, bóng mây (Studio "Chill · Cài đặt"), mặc
  // định tắt. ?facade=1 / ?facade=0 trên URL ghi đè để so trước / sau
  facadeOn?: boolean
  // Đà Lạt sương mù: ảnh mới, sương trôi, khói ống khói, kính mờ (Studio "Chill · Cài đặt"),
  // mặc định tắt. ?highland=1 / ?highland=0 trên URL ghi đè để so trước / sau
  highlandOn?: boolean
  // Cần Thơ chợ nổi: bến sông, ghe đi ngang, đèn cầu đổi màu, bảng CHỢ NỔI (Studio "Chill · Cài
  // đặt"), mặc định tắt. ?market=1 / ?market=0 trên URL ghi đè để so trước / sau
  marketOn?: boolean
  // Xóm đạo đêm Noel: đèn hiệu ứng, tuyết bọt trong hẻm, hang đá, chuông 0h 25/12 (Studio "Chill ·
  // Cài đặt"), mặc định tắt. ?xomfx=1 / ?xomfx=0 trên URL ghi đè
  xomFxOn?: boolean
  // Hẹn giờ tắt nhạc 15/30/60/90 phút (Studio "Chill · Cài đặt"), mặc định tắt.
  // ?sleep=1 / ?sleep=0 trên URL ghi đè để thử
  sleepTimerOn?: boolean
  // Buổi sáng / chiều / tối theo giờ máy khách (công tắc Studio realTimeOpen; ?clock=1 / 0 / 22h)
  realTimeOn?: boolean
  // Bài của tôi: thả tim bài, tab "Của tôi", phát lặp 1 bài (Studio "Chill · Cài đặt"), mặc
  // định tắt. ?fav=1 / ?fav=0 trên URL ghi đè. Xem favs.ts
  favOn?: boolean
  // Nhạc kiểu pixel: đĩa than quay, thanh tua cột sóng, tim pixel (Studio "Chill · Cài đặt"), mặc
  // định tắt. ?vinyl=1 / ?vinyl=0 trên URL ghi đè. Xem MusicPixel.tsx
  musicPixelOn?: boolean
  // Lưới trạm nhạc 4 cột thay hàng chip cuộn ngang (Studio "Chill · Cài đặt"), mặc định tắt.
  // ?grid=1 / ?grid=0 trên URL ghi đè
  stationGridOn?: boolean
  // Hỏi "Phin này thế nào?" trong tổng kết phin (Studio "Chill · Cài đặt", cần Bảng nhật ký), mặc
  // định tắt. ?phinmood=1 / ?phinmood=0 trên URL ghi đè. Xem PhinMood.tsx
  phinMoodOn?: boolean
  // Mướp chúc Tết (thiệp Tết, xem tet/): Studio "Chill · Cài đặt" › Sự kiện, mặc định tắt.
  // ?tet=1 bật thử và mở sẵn phần soạn thiệp (nút "Gửi lại một thiệp" ở trang mở thiệp dẫn về đây), ?tet=0 tắt
  tetCard?: TetCardState
  // Thiệp của Mướp: dialog chúc Giáng sinh / năm mới lúc khách vào quán (Studio "Chill · Cài đặt" › Sự
  // kiện), mặc định tắt. ?card=noel / ?card=newyear xem thử, ?card=0 tắt. Xem GreetingCard.tsx
  greetCardOn?: boolean
  // Phòng "Về quê ăn Tết" (Studio "Chill · Cài đặt" tetRoomOpen, máy dev CHILL_DEV_TETROOM=1): tắt thì
  // không có trong bảng chọn phòng, khách đã chọn từ trước quay về Cửa sổ quán
  tetRoomOn?: boolean
  brewDeskOn?: boolean
  // Màn chào kiểu onboarding: khách mới 2 bước, khách quay lại 1 chạm (Studio "Chill · Cài đặt"),
  // mặc định tắt. ?ob=1 / ?ob=0 trên URL ghi đè. Xem Welcome.tsx
  welcomeObOn?: boolean
  // Quán gọn: màn hình mặc định gọn, khách tự bày thêm trong Thực đơn (Studio "Chill · Cài đặt"),
  // mặc định tắt. ?compact=1 / ?compact=0 trên URL ghi đè. Xem layout.ts
  compactOn?: boolean
  // Tập trung một chạm: bảng chuẩn bị gọn, tấm đồng hồ 2 hàng, nút "Pha 25′" cho khách quen (Studio
  // "Chill · Cài đặt", cần Bàn pha phin), mặc định tắt. ?focus=lite / ?focus=full trên URL ghi đè
  focusLiteOn?: boolean
  // Tự gọn khi pha: lúc phin chạy tạm cất bớt đồ, dồn tin tới giờ nghỉ (Studio "Chill · Cài đặt",
  // cần Quán gọn), mặc định tắt. ?focustidy=1 / ?focustidy=0 trên URL ghi đè. Xem FocusTidy.tsx
  focusTidyOn?: boolean
  // Mời Bin cà phê ra ngoài: nút ☕ cố định + lời mời lúc nghỉ phin (Studio "Chill · Cài đặt"),
  // mặc định tắt. ?donate=1 / ?donate=0 trên URL ghi đè. Xem DonateNudge.tsx
  donateNudgeOn?: boolean
  // Mèo đi chơi xa (Studio "Chill · Cài đặt", cần bật Kệ sưu tầm), mặc định tắt. ?trip=1 / ?trip=0
  // ghi đè, ?trip=back cho mèo về ngay để thử. tripPhins = số phin trong ngày để mèo muốn đi
  tripOn?: boolean
  tripPhins?: number
  // Mèo trò chuyện (Studio "Chill · Cài đặt", cat-voice.ts), mặc định tắt. ?cattalk=1 / ?cattalk=0
  // ghi đè, ?catgreet=new|lv3|lv7|lv30|card|gap|same để xem từng câu chào
  catTalkOn?: boolean
  // Kênh YouTube: Mướp mời xem sau 5 phút nghe (cần Mèo trò chuyện) + thẻ trong Thực đơn › Khác.
  // ?yt=1: mời ngay, không tính vào số lần · ?yt=0: tắt
  ytInviteOn?: boolean
  // Lịch mùa (Noel…) từ Studio, máy khách tự so giờ, xem season.ts
  seasons?: Season[]
  // Lịch live YouTube từ Studio, máy khách tự so giờ, xem live.ts
  lives?: ChillLive[]
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Quán gọn (layout.ts). Công tắc tắt → mọi thứ hiện như cũ (LAYOUT_ALL). Trước khi đọc máy
  // khách thì dùng bản của khách mới, đọc xong mới bật thêm những gì khách đang dùng
  const [compact, setCompact] = useState(compactOn)
  const [layoutState, setLayoutState] = useState<LayoutState>({on: LAYOUT_NEW, touched: []})
  // Lưu + ghi sự kiện chỉ sau khi đã đọc máy khách (trước đó state chỉ là bản tạm)
  const layoutLoaded = useRef<Layout | null>(null)
  const layoutBy = useRef<'user' | 'auto' | 'preset'>('user')
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('compact')
    const on = param ? param === '1' : compactOn
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL + bộ nhớ máy sau khi hydrate
    setCompact(on)
    if (!on) return
    const loaded = loadLayout()
    layoutLoaded.current = loaded.on
    setLayoutState(loaded)
  }, [compactOn])
  useEffect(() => {
    const prev = layoutLoaded.current
    if (!prev || prev === layoutState.on) return
    saveLayout(layoutState)
    for (const g of LAYOUT_GROUPS) {
      if (layoutState.on[g] !== prev[g]) trackEvent({name: 'Chill Layout', props: {group: g, on: layoutState.on[g], by: layoutBy.current}})
    }
    layoutLoaded.current = layoutState.on
  }, [layoutState])
  const changeLayout = useCallback((fn: (prev: LayoutState) => LayoutState, by: 'user' | 'auto' | 'preset') => {
    if (!layoutLoaded.current) return
    layoutBy.current = by
    setLayoutState(fn)
  }, [])
  const layBase: Layout = compact ? layoutState.on : LAYOUT_ALL
  const initialSeasons = useRef(seasons)
  // Công tắc chọn người ngồi lúc mở trang (cảnh chỉ tạo một lần)
  const initialSeatPick = useRef(seatPickOn)
  const initialSketch = useRef(sketchOn)
  const initialWelcomeOb = useRef(welcomeObOn)
  const obAtMount = () => {
    const param = new URLSearchParams(window.location.search).get('ob')
    return param ? param === '1' : initialWelcomeOb.current
  }
  // Cần Thơ chợ nổi: thay bộ ảnh Cần Thơ ngay trong danh sách điểm đến, nên cảnh, thẻ chọn cảnh,
  // bưu thiếp đều dùng ảnh mới. Lúc render trên server theo công tắc, ?market= đọc sau khi gắn
  const [market, setMarket] = useState(marketOn)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('market')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tham số chỉ đọc được trên trình duyệt
    setMarket(param ? param === '1' : marketOn)
  }, [marketOn])
  const allDestinations = useMemo(() => withRiverArt(rawDestinations, market), [rawDestinations, market])
  // Điểm đến theo lịch (Xóm đạo): máy khách so giờ mỗi phút, ?at= để xem trước. Danh sách chỉ đổi
  // khi có cảnh mở hoặc đóng, nên các effect theo danh sách không chạy lại mỗi phút
  const [placeClock, setPlaceClock] = useState(0)
  useEffect(() => {
    const at = readSeasonPreview(window.location.search).at
    const tick = () => setPlaceClock(at ?? Date.now())
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])
  const openPlaces = allDestinations.filter((d) => destOpen(d, placeClock)).map((d) => d.id).join()
  const destinations = useMemo(() => {
    const open = openPlaces.split(',')
    return allDestinations.filter((d) => open.includes(d.id))
  }, [allDestinations, openPlaces])
  // Khung chứa cảnh. Màn dọc: khung nằm giữa thanh trên và thanh nhạc; cảnh phóng to cho
  // cao bằng khung (cắt 2 bên) và kéo ngang được. zoom = đã phóng to · pan = 0 (mép trái)
  // … 1 (mép phải, chỗ người ngồi) · panMax = quãng kéo tối đa mỗi bên (px)
  const wrapRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef(false)
  const panRef = useRef(1)
  const panMaxRef = useRef(0)
  const dragRef = useRef<{id: number; x: number; pan: number} | null>(null)
  const dragRaf = useRef(0)
  const sceneRef = useRef<ChillScene | null>(null)
  const audioRef = useRef<ChillAudio | null>(null)
  const scenePausedRef = useRef(false)
  // Vẽ 1 khung cảnh (giới hạn ~30fps, true = vừa vẽ) — vòng lặp của trang hoặc của cửa sổ nổi gọi
  const drawRef = useRef<(now: number) => boolean>(() => false)
  // Cửa sổ nổi đang mở thì nó giữ nhịp vẽ (rAF của tab gốc đứng khi tab bị ẩn)
  const miniRef = useRef(false)
  // Tính lại vùng bấm (mèo, cuốn sổ) — gán trong effect dựng cảnh
  const fitRef = useRef<() => void>(() => {})
  // Toạ độ màn hình (clientX/Y) → px gốc 640×360 của cảnh — tính lại mỗi lần `fit`
  const toSceneRef = useRef<(x: number, y: number) => {x: number; y: number}>((x, y) => ({x, y}))
  const t = useT()
  const lang = useLang()

  const [loaded, setLoaded] = useState(false)
  // Buổi ngoài cửa sổ: theo giờ thật của máy khách (day-time.ts), hoặc buổi khách chọn trong Cài đặt
  const [timePick, setTimePick] = useState<TimeOfDay>('morning')
  const [timeAuto, setTimeAuto] = useState<boolean | undefined>(undefined)
  const [clockFlag, setClockFlag] = useState(false)
  const [timeReal, setTimeReal] = useState<TimeOfDay>('morning')
  const timeFollows = clockFlag && (timeAuto ?? timePick === 'morning')
  const time = timeFollows ? timeReal : timePick
  useEffect(() => {
    const {on, hour} = clockParam(window.location.search)
    const read = () => setTimeReal(dayTime(hour ?? new Date().getHours()))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL và đồng hồ sau khi hydrate
    setClockFlag(on ?? realTimeOn)
    read()
    // Qua mốc giờ lúc khách đang ngồi, hoặc mở lại tab để sẵn từ sáng → cảnh tự chuyển
    const id = window.setInterval(read, 30_000)
    document.addEventListener('visibilitychange', read)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', read)
    }
  }, [realTimeOn])
  const [weather, setWeather] = useState<Weather>('clear')
  const [index, setIndex] = useState(0)
  const [started, setStarted] = useState(false)
  // Màn chào: chưa "bước vào quán" thì chỉ có cảnh + 1 nút lớn, mọi nút khác ẩn
  const [entered, setEntered] = useState(false)
  const [welcomeGone, setWelcomeGone] = useState(false)
  const startFrom = useRef<'welcome' | 'player' | 'resume' | 'banner' | 'card'>('player')
  // Khách cũ vào thẳng quán, bỏ qua màn chào → mời bấm 1 lần để bật nhạc (trình duyệt
  // chỉ cho phát tiếng sau 1 cú bấm, nên không tự phát được)
  const [resumeOffer, setResumeOffer] = useState(false)
  const startTracked = useRef(false)
  // Cho Chill Leave (đọc lúc pagehide nên giữ trong ref): đã vào quán chưa, lần phát đầu có ra tiếng
  // chưa, và mốc quán chạy được (performance.now) để tính số giây khách ở lại
  const enteredRef = useRef(false)
  const soundRef = useRef<'none' | 'ok' | 'failed'>('none')
  const readyAt = useRef(0)
  const [canPan, setCanPan] = useState(false)
  // Màn dọc: thanh trên và thanh nhạc nằm ở hai dải trống ngoài cảnh → để yên cũng không giấu
  const [upright, setUpright] = useState(false)
  const [panSeen, setPanSeen] = useState(true)
  const [panHint, setPanHint] = useState(false)
  // Thẻ khách quen + đồng hồ phin
  const [regular, setRegular] = useState<Regular>({days: [], total: 0, phins: 0})
  // Phút đầu yên tĩnh: ngày ghé đầu tiên, quán chưa mời làm quen (guide), chưa hiện banner "Mới" (và
  // vì vậy mèo cũng chưa hỏi thăm — câu hỏi thăm chờ lời mời xong) cho tới khi khách đã nghe đủ
  // QUIET_LISTEN_MS hoặc tự mở đồng hồ phin. Lời chào của mèo vẫn có. Từ ngày ghé thứ 2 như cũ.
  // Lý do: số liệu 11/2026 — nửa số khách bấm phát rời đi trước 1 phút, mà phút đầu có tới 4 lần chen
  // ngang (mèo chào, banner Mới, lời mời phin, nhãn trên nút); banner Mới 13 người thấy, 0 người bấm
  const [warm, setWarm] = useState(false)
  const quietStart = visitDayOf(regular) <= 1 && !warm
  const markWarm = useCallback(() => {
    setWarm(true)
    try {
      localStorage.setItem(WARM_KEY, '1')
    } catch {
      // Chặn storage → chỉ trong lần mở trang này
    }
  }, [])
  // Quán gọn: nhật ký tự hiện từ ngày ghé thứ hai (lần đầu khách chưa có gì để viết), trừ khi
  // khách đã tự tắt
  useEffect(() => {
    if (compact && regular.total >= 2) changeLayout((st) => autoOpen(st, 'diary'), 'auto')
  }, [compact, regular.total, changeLayout])
  const stamped = useRef(false)
  const [focusLabel, setFocusLabel] = useState<string | null>(null)
  // Khách cho phép báo khi hết giờ (đọc qua ref vì các hàm báo xong phin khai báo trước)
  const brewNotifyOn = useRef(false)
  // Tải lại lúc đang pha: Focus báo trước khi có cảnh, nên giữ lại để cảnh nhận khi vừa tạo
  const brewState = useRef<{level: number | null; paused: boolean}>({level: null, paused: false})
  const [focusOpen, setFocusOpen] = useState(false)
  // Phin đang chạy (kể cả tạm dừng) hay đang nghỉ giữa 2 phin. Nhãn của Focus: "☕ mm:ss" lúc nghỉ
  const focusPhase: 'phin' | 'break' | null = focusLabel === null ? null : focusLabel.startsWith('☕') ? 'break' : 'phin'

  // ---------- Tự gọn khi pha (FocusTidy.tsx) ----------
  const [tidyFlag, setTidyFlag] = useState(false)
  const [tidyPrefs, setTidyPrefs] = useState<TidyPrefs>({off: false, told: false})
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('focustidy')
    /* eslint-disable react-hooks/set-state-in-effect -- đọc URL + bộ nhớ máy sau khi hydrate */
    setTidyFlag(param ? param === '1' : focusTidyOn)
    setTidyPrefs(loadTidy())
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [focusTidyOn])
  const changeTidy = useCallback((fn: (p: TidyPrefs) => TidyPrefs) => {
    setTidyPrefs((p) => {
      const next = fn(p)
      saveTidy(next)
      return next
    })
  }, [])
  // Cần Quán gọn: công tắc của khách nằm trong Thực đơn › Màn hình, chỉ có khi quán gọn
  const tidyActive = tidyFlag && compact && !tidyPrefs.off
  const tidyNow = tidyActive && focusPhase === 'phin'
  // Nhóm khách tự bật lại trong Thực đơn ngay lúc đang pha → tôn trọng cho tới hết chuỗi phin
  const [tidyKeep, setTidyKeep] = useState<LayoutGroup[]>([])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hết chuỗi phin thì quên
    if (focusPhase === null) setTidyKeep([])
  }, [focusPhase])
  const lay: Layout = tidyNow
    ? {
        shelf: layBase.shelf,
        diary: layBase.diary && tidyKeep.includes('diary'),
        table: layBase.table && tidyKeep.includes('table'),
        hints: layBase.hints && tidyKeep.includes('hints'),
      }
    : layBase
  // Kệ sưu tầm: Studio bật và khách không cất đi
  const shelfOn = shelfStudio && lay.shelf
  // Phin này quán có cất thứ gì không (để báo lần đầu + ghi sự kiện)
  const tidyHid = tidyNow && (['diary', 'table', 'hints'] as const).some((g) => layBase[g] && !lay[g])
  const tidyLogged = useRef(false)
  useEffect(() => {
    if (focusPhase !== 'phin') {
      tidyLogged.current = false
      return
    }
    if (!tidyHid || tidyLogged.current) return
    tidyLogged.current = true
    trackEvent({name: 'Chill Focus Tidy', props: {action: 'hide'}})
  }, [focusPhase, tidyHid])
  // Dòng báo lần đầu: hiện ~9 giây trên tấm đồng hồ, chỉ khi quán thật sự cất gì đó
  const [tidyTold, setTidyTold] = useState(false)
  useEffect(() => {
    if (!tidyHid || tidyPrefs.told) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 1 lần mỗi máy
    setTidyTold(true)
    changeTidy((p) => ({...p, told: true}))
  }, [tidyHid, tidyPrefs.told, changeTidy])
  useEffect(() => {
    if (!tidyTold) return
    const id = window.setTimeout(() => setTidyTold(false), 9000)
    return () => window.clearTimeout(id)
  }, [tidyTold])
  const setTidyOff = useCallback(
    (off: boolean, by: 'notice' | 'menu') => {
      changeTidy((p) => ({...p, off, told: true}))
      setTidyTold(false)
      trackEvent({name: 'Chill Focus Tidy', props: {action: off ? 'off' : 'on', by}})
    },
    [changeTidy],
  )
  // Giờ nghỉ: mèo được nói 1 câu đã để dành từ lúc pha, sau BREAK_TALK_DELAY_MS và khi bảng Tập
  // trung đã đóng. Nói xong (takeBreakTurn) thì hết lượt cho tới lần nghỉ sau. Thông báo trên tấm
  // đồng hồ ra sau câu đó (breakSpoke), hoặc sau BREAK_NOTICE_LATE_MS nếu mèo không có gì để nói
  const [breakTurn, setBreakTurn] = useState(false)
  const [breakSpoke, setBreakSpoke] = useState(false)
  const [breakLate, setBreakLate] = useState(false)
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- mỗi lần nghỉ mới tính lại lượt */
    setBreakTurn(false)
    setBreakSpoke(false)
    setBreakLate(false)
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!tidyActive || focusPhase !== 'break') return
    const turn = window.setTimeout(() => setBreakTurn(true), BREAK_TALK_DELAY_MS)
    const late = window.setTimeout(() => setBreakLate(true), BREAK_TALK_DELAY_MS + BREAK_NOTICE_LATE_MS)
    return () => {
      window.clearTimeout(turn)
      window.clearTimeout(late)
    }
  }, [tidyActive, focusPhase])
  const breakTalk = breakTurn && !focusOpen
  // Lúc này có đang giữ tin lại không (phin đang chạy, hoặc đang nghỉ mà chưa tới lượt)
  const tidyHold = tidyActive && focusPhase !== null && !breakTalk
  const takeBreakTurn = useCallback(() => {
    setBreakTurn(false)
    setBreakSpoke(true)
  }, [])
  // Thông báo trên tấm đồng hồ lúc nghỉ: mỗi lần nghỉ 1 cái (tin nhắn bàn trước, banner MỚI sau)
  const [breakNoticeDone, setBreakNoticeDone] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mỗi lần nghỉ mới có 1 lượt
    setBreakNoticeDone(false)
  }, [focusPhase])
  const visitTracked = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.7)
  const [ambience, setAmbience] = useState(0.35)
  const [mix, setMix] = useState<Mix | null>(null)
  const lastVolume = useRef(volume)
  // Cài quán thành ứng dụng (install.ts): cách cài của trình duyệt này + hướng dẫn tay đang mở
  const {mode: installMode, install} = useInstall()
  const [installHelp, setInstallHelp] = useState(false)
  useChillApp()
  const [station, setStation] = useState<StationId>('acoustic')
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(tracks[0].duration)
  const [scenePaused, setScenePaused] = useState(false)
  const [clock, setClock] = useState('')
  const [destIndex, setDestIndex] = useState(0)
  const savedPlace = useRef<string | null>(null)
  const placeNow = useRef<string | null>(null)
  const [travel, setTravel] = useState(5)
  const [theme, setTheme] = useState<ThemeId>('cafe')
  // Tiếng nền theo thời tiết; Phòng Tết luôn là đêm quang (không mưa), tiếng phố thành tiếng sông
  const ambWeather: Weather = theme === 'tet' ? 'clear' : weather
  // Người ngồi khách chọn (lưu trong prefs); Studio tắt thì cảnh luôn là nam
  const [seat, setSeat] = useState<Seat>('boy')
  // Chị hiện chỉ có ở phòng có bản nữ. Chọn người ngồi KHÔNG BAO GIỜ đổi phòng: ở phòng chưa có
  // chị vẫn bấm Chị được, cảnh tạm là anh kèm 1 dòng giải thích; về phòng có chị thì chị ngồi
  const girlHere = hasGirl(theme)
  const shownSeat: Seat = seatPickOn && seat === 'girl' && girlHere ? 'girl' : 'boy'
  // Người ngồi đang tải (chưa sẵn lúc bấm) → vòng xoay trên nút chọn
  const [seatLoading, setSeatLoading] = useState<Seat | null>(null)
  // Chế độ Zen: giấu hết nút, chỉ còn cảnh động + nhạc. Bật / tắt bằng công tắc trên
  // thanh trên (hoặc phím H); trong Zen công tắc chỉ hiện lại khi nhích chuột / chạm
  const [zen, setZen] = useState(false)
  // "Thử ngay" bàn nhóm → mở màn tạo bàn / menu bàn nhóm trong GroupTable
  const [tableSignal, setTableSignal] = useState(0)
  // Tăng 1 = mở bảng đồng hồ phin (nút "Thử ngay" trong Có gì mới)
  const [focusSignal, setFocusSignal] = useState(0)
  // Thẻ ChromoTime ở màn chào: tăng 1 = bắt đầu ngay 1 phin
  const [focusStart, setFocusStart] = useState(0)
  const [obFlag, setObFlag] = useState(welcomeObOn)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('ob')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setObFlag(param ? param === '1' : welcomeObOn)
  }, [welcomeObOn])
  // Kệ sưu tầm (shelf.ts): món đã có + đang bày, món mèo vừa mang ra cho phin vừa xong,
  // sổ sưu tầm đang mở + món đang chọn trong sổ, vùng bấm từng món trên kệ
  const [shelf, setShelf] = useState<ShelfState>({owned: [], shown: []})
  const [gift, setGift] = useState<string | null>(null)
  // Mèo đi chơi xa (trip.ts): tripNow = 0 lúc chưa hydrate → coi như mèo ở nhà
  const [tripFlag, setTripFlag] = useState(false)
  const [trip, setTrip] = useState<TripState>({cards: []})
  const [tripNow, setTripNow] = useState(0)
  const [tripOffer, setTripOffer] = useState<string | null>(null)
  // Khách chỉ nghe nhạc (TripStrip): đã ngồi đủ 15 phút · nơi mèo muốn đi · vừa tiễn, đang báo giờ về
  const [stayed, setStayed] = useState(false)
  const [listenOffer, setListenOffer] = useState<string | null>(null)
  const [listenSent, setListenSent] = useState(false)
  const [postcard, setPostcard] = useState<{card: Postcard; fresh: boolean} | null>(null)
  const [tripBox, setTripBox] = useState<Box | null>(null)
  const tripActive = tripFlag && shelfOn
  // Sự kiện Chill Visit gắn trạng thái mèo (đã tiễn / đã về) khi Studio bật Mèo đi chơi xa
  const tripVisit = useRef(tripOn && shelfOn)
  const catTrip = tripActive && tripNow ? tripMode(trip, tripNow) : 'home'
  const placeOf = useCallback((id: string) => allDestinations.find((d) => d.id === id)?.name ?? id, [allDestinations])
  const tripImg = useCallback((id: string, at: TimeOfDay) => allDestinations.find((d) => d.id === id)?.streets[at] ?? null, [allDestinations])
  const [shelfOpen, setShelfOpen] = useState(false)
  const [shelfPick, setShelfPick] = useState<string | null>(null)
  const [shelfBoxes, setShelfBoxes] = useState<{id: string; box: Box}[]>([])
  // Ô đầu của kệ — kệ chưa bày món nào thì đây là lối vào kệ (và chỗ lời mời chỉ vào)
  const [shelfStartBox, setShelfStartBox] = useState<Box | null>(null)
  const [panelTab, setPanelTab] = useState<PanelTab>('music')
  const [travelElapsed, setTravelElapsed] = useState(0)
  // Vị trí con mèo trên màn hình (px CSS) để đặt nút bấm + bong bóng gợi ý
  const [catBox, setCatBox] = useState<Box | null>(null)
  // Cần câu lông vũ dựng cạnh mèo: đang cầm (toyOut) · mèo vừa hết sức, ngủ bù (toyRest)
  const [toyBox, setToyBox] = useState<Box | null>(null)
  // Kích thước khung khi màn thấp nằm ngang (LOWLAND_QUERY), null = màn khác → thanh nhạc như thường
  const [lowView, setLowView] = useState<{w: number; h: number} | null>(null)
  // Phòng đang cầm cần câu (đổi phòng là cần câu về chỗ dựng của phòng mới)
  const [toyIn, setToyIn] = useState<ThemeId | null>(null)
  const [toyRest, setToyRest] = useState(false)
  // Nhãn "Đung đưa lông vũ · Esc để cất": chỉ hiện chốc lát lúc vừa cầm lên, khỏi che lông vũ
  const [toyTip, setToyTip] = useState(false)
  const [toySeen, setToySeen] = useState(true)
  const [toyHint, setToyHint] = useState(false)
  const toyOutRef = useRef(false)
  const [headBox, setHeadBox] = useState<Box | null>(null)
  const [bookBox, setBookBox] = useState<Box | null>(null)
  const [jarBox, setJarBox] = useState<Box | null>(null)
  // Cây mai của Phòng Tết: bấm để xin quẻ (cần thiệp Tết đang bật)
  const [maiBox, setMaiBox] = useState<Box | null>(null)
  // Phin + ly trên quầy: bấm để chọn món, nước trong ly đổi theo (xem drink.ts)
  const [drinkBox, setDrinkBox] = useState<Box | null>(null)
  const [drinkOpen, setDrinkOpen] = useState(false)
  // Phòng này có ly trên quầy không (drinkBox còn là null khi ly nằm ngoài khung ở màn dọc)
  const [hasGlass, setHasGlass] = useState(false)
  const drinkRef = useRef<HTMLDivElement>(null)
  const drinkMenuRef = useRef<HTMLDivElement>(null)
  // Ly nằm sát mép màn hình (mobile kéo cảnh) → đẩy bảng chọn món vào trong, mũi tên vẫn chỉ vào ly
  const [drinkShift, setDrinkShift] = useState(0)
  const drink = useDrink()
  // Bàn nhóm (thử nghiệm): thành viên bàn mình đang ngồi + đang xem bàn nhóm hay quầy
  const [tableMembers, setTableMembers] = useState<TableMember[] | null>(null)
  const [groupView, setGroupView] = useState(false)
  // Phía sau bàn nhóm: tường gạch / vách kính (mỗi người tự chọn, lưu trong prefs)
  const [groupWall, setGroupWall] = useState<GroupWall>('brick')
  const [seatBoxes, setSeatBoxes] = useState<(Box | null)[]>([])
  const [moreBox, setMoreBox] = useState<Box | null>(null)
  const [wishOpen, setWishOpen] = useState(false)
  const [todayOpen, setTodayOpen] = useState(false)
  // Mặc định coi như đã mở để khỏi nháy sao lúc hydrate; đọc storage xong mới biết
  const [bookSeen, setBookSeen] = useState(true)
  // Vừa xong 1 phin → sổ lấp lánh lại tới khi khách mở (nhắc gạch việc)
  const [bookNudge, setBookNudge] = useState(false)
  const [bookTip, setBookTip] = useState(false)
  const [diaryOpen, setDiaryOpen] = useState(false)
  // Lọ tip + bảng cảm ơn: số ly Bin đã xác nhận, người đồng ý hiện tên
  const [board, setBoard] = useState<Board | null>(null)
  const [boardOpen, setBoardOpen] = useState(false)
  const [myCup, setMyCup] = useState(false)
  // Nơi khác muốn mở thẳng bước mời cà phê; from = lối vào (ghi vào sự kiện Chill Donate Open)
  const [donateRequest, setDonateRequest] = useState<{n: number; from: string}>({n: 0, from: ''})
  const askDonate = useCallback((from: string) => setDonateRequest((r) => ({n: r.n + 1, from})), [])
  // ---------- Mời Bin cà phê ra ngoài (DonateNudge.tsx) ----------
  // Khởi tạo theo Studio ngay từ lúc render trên máy chủ để nút quay lại không nháy chữ "Bin Nguyen"
  // rồi mới co lại; ?donate= trên URL chỉ đọc được sau khi hydrate
  const [donateFlag, setDonateFlag] = useState(() => donateNudgeOn && hasDonate())
  // Khách đã mời trong 30 ngày → nút ☕ ẩn (đọc 1 lần lúc vào trang; mời ngay trong lần này thì
  // nút thành "Cảm ơn bạn" theo myCup)
  const [gaveHide, setGaveHide] = useState(false)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('donate')
    /* eslint-disable react-hooks/set-state-in-effect -- đọc URL + bộ nhớ máy sau khi hydrate */
    setDonateFlag((param ? param === '1' : donateNudgeOn) && hasDonate())
    setGaveHide(gaveRecently(loadNudge(), Date.now()))
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [donateNudgeOn])
  // Chỉ ghi bộ nhớ máy: lần hỏi kế tiếp đọc lại từ đó (canBreakNudge)
  const changeNudge = useCallback((fn: (s: NudgeState) => NudgeState) => saveNudge(fn(loadNudge())), [])
  // Phin vừa xong có đủ dài không (onFocusDone ghi, lúc vào giờ nghỉ đọc)
  const lastPhinFull = useRef(false)
  // Lần nghỉ này được mời 1 ly không: chốt 1 lần lúc vào giờ nghỉ, để lúc lời mời vừa hiện (ghi
  // shown) nó không tự biến mất. Từ phin đủ thứ 2 của khách, không vào ngày ghé đầu
  const [donateDue, setDonateDue] = useState(false)
  const phinsNow = useRef(0)
  useEffect(() => {
    phinsNow.current = regular.phins
  }, [regular.phins])
  useEffect(() => {
    // Mỗi lần đổi pha mới tính lại
    setDonateDue(donateFlag && focusPhase === 'break' && lastPhinFull.current && phinsNow.current >= 2 && !quietStart && canBreakNudge(loadNudge(), Date.now()))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chốt lúc đổi pha, không theo quietStart
  }, [focusPhase, donateFlag])
  // Nhật ký thay đổi. `returning` = máy này đã từng vào /chill (có prefs từ trước)
  const [updatesOpen, setUpdatesOpen] = useState(false)
  // Phòng chat (góc phải, chung chỗ với Wishlist) — Studio có thể tắt
  const [chatOpen, setChatOpen] = useState(false)
  const [, setChatAvailable] = useState(false)
  // Số người đang ở quán (tính cả mình), lấy từ nhịp "đang ở quán" của phòng chat
  const [online, setOnline] = useState(0)
  // 3 ô của hàng nút góc phải dưới (Wishlist · Mời bạn · Chat)
  const [diarySlot, setDiarySlot] = useState<HTMLDivElement | null>(null)
  const [wishSlot, setWishSlot] = useState<HTMLDivElement | null>(null)
  const [inviteSlot, setInviteSlot] = useState<HTMLDivElement | null>(null)
  const [chatSlot, setChatSlot] = useState<HTMLDivElement | null>(null)
  const [returning, setReturning] = useState<boolean | null>(null)
  const [catPetted, setCatPetted] = useState(true)
  // Bong bóng lời nói của mèo: chờ hiện (khung donate đang che mèo trên điện thoại) → hiện → mờ dần
  const [catSay, setCatSay] = useState<{text: string; show: boolean; kind?: VoiceKind} | null>(null)
  const catSayQueued = useRef<string | null>(null)
  const catSayTimers = useRef<number[]>([])
  // Mèo trò chuyện (cat-voice.ts): công tắc, sổ nhịp độ của lần ghé này, câu cho trình đọc màn
  // hình (1 vùng đọc riêng, bong bóng nhìn thấy thì aria-hidden), câu chào đang chờ
  const [catTalkFlag, setCatTalkFlag] = useState(false)
  const catTalkRef = useRef(false)
  const catVoice = useRef<VoiceLog>(emptyLog())
  const [catAnnounce, setCatAnnounce] = useState('')
  const catHover = useRef(false)
  const [catGreet, setCatGreet] = useState<{id: GreetId; streak: number; at: number} | null>(null)
  const [inAppOn, setInAppOn] = useState(false)
  // Kênh YouTube (yt-invite.ts): công tắc, đã nghe đủ lâu, bong bóng mời đang mở
  const [ytFlag, setYtFlag] = useState(false)
  const [ytReady, setYtReady] = useState(false)
  const [ytOpen, setYtOpen] = useState(false)
  const [ytPreview, setYtPreview] = useState(false)
  // Khách tự tắt lời mèo (Cài đặt › Không khí): mèo vẫn diễn, vẫn biểu cảm, chỉ thôi nói
  const [catMuted, setCatMuted] = useState(false)

  const track = tracks[index]
  // Bài của tôi (favOpen): bài đã thả tim, tab "Của tôi" đang mở, phát lặp 1 bài.
  // favsLoaded: đã đọc tim trên máy — trước đó không được dọn hàng đợi "fav" (tim còn rỗng)
  const [favFlag, setFavFlag] = useState(false)
  const [favs, setFavs] = useState<Favs>({})
  const [favsLoaded, setFavsLoaded] = useState(false)
  const [mineTab, setMineTab] = useState(false)
  const [repeatOne, setRepeatOne] = useState(false)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('fav')
    const on = param ? param === '1' : favOn
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL + bộ nhớ máy sau khi hydrate
    setFavFlag(on)
    if (!on) return
    setFavs(loadFavs())
    setFavsLoaded(true)
    // Lần trước đang nghe bộ "Của tôi" thì mở sẵn tab đó
    if (loadQueue()?.key === 'fav') setMineTab(true)
  }, [favOn])
  // Nhạc kiểu pixel (musicPixelOpen). mineReveal: đếm lần thả tim đầu tiên, để dãy trạm cuộn về
  // đầu cho khách thấy tab "Của tôi" vừa sinh ra (ScrollRow)
  const [pixelFlag, setPixelFlag] = useState(false)
  const [mineReveal, setMineReveal] = useState(0)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('vinyl')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setPixelFlag(param ? param === '1' : musicPixelOn)
  }, [musicPixelOn])
  // ?tet= đè công tắc và lịch (null = theo Studio, xem tetFlag ở phần theme theo mùa)
  const [tetForce, setTetForce] = useState<boolean | null>(null)
  const [tetOpen, setTetOpen] = useState(false)
  const [tetFrom, setTetFrom] = useState<TetFrom>('topbar')
  // Cửa mở sẵn của ngăn Tết: màn chọn hai cửa (🧧, Thực đơn), thiệp (/lixi, trả lời thiệp), quẻ (/que)
  const [tetDoor, setTetDoor] = useState<TetDoor>('hub')
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('tet')
    /* eslint-disable react-hooks/set-state-in-effect -- đọc URL sau khi hydrate */
    if (param) setTetForce(param === '1' || param === 'que')
    // ?tet=1: link /lixi hoặc "Gửi thiệp ngay" từ thiệp nhận được → mở sẵn phần soạn thiệp
    // ?tet=que: link /que (ảnh Khoe quẻ) → mở sẵn cửa Xin quẻ
    if (param === '1' || param === 'que') {
      // Link ngắn /lixi gắn ref=lixi hoặc lixi-<nguồn>; còn lại là "Gửi thiệp ngay" từ thiệp nhận được
      const from: TetFrom = param === 'que' ? 'que' : /^lixi(-|$)/.test(visitRef()) ? 'lixi' : 'link'
      setTetFrom(from)
      setTetDoor(param === 'que' ? 'que' : 'thiep')
      setTetOpen(true)
      trackEvent({name: 'Chill Tet', props: {action: 'open', from}})
      // Bỏ ?tet=1 khỏi thanh địa chỉ: tải lại hay chép link quán gửi bạn thì không tự mở ngăn nữa
      const url = new URL(window.location.href)
      url.searchParams.delete('tet')
      window.history.replaceState(window.history.state, '', url)
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])
  const [phinMoodFlag, setPhinMoodFlag] = useState(false)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('phinmood')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setPhinMoodFlag(param ? param === '1' : phinMoodOn)
  }, [phinMoodOn])
  const [gridFlag, setGridFlag] = useState(false)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('grid')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setGridFlag(param ? param === '1' : stationGridOn)
  }, [stationGridOn])
  const favIds = useMemo(() => (favFlag ? favList(favs, tracks.map((tr) => tr.id)) : []), [favFlag, favs, tracks])
  const favRows = useMemo(
    () => favIds.map((id) => ({tr: tracks.find((tr) => tr.id === id)!, i: tracks.findIndex((tr) => tr.id === id)})),
    [favIds, tracks]
  )
  const showMine = favFlag && mineTab && favIds.length > 0
  const isFav = (id: string) => favFlag && Object.hasOwn(favs, id)
  // Hàng đợi của Bàn pha phin (Quán chọn giúp / danh sách tự chọn). Bài đang phát nằm trong
  // hàng đợi thì bài tiếp, bài trước, Media Session, cửa sổ nổi đều đi theo nó; không thì theo trạm
  const [queue, setQueue] = useState<MusicQueue | null>(null)
  const queueIdx = useMemo(() => (queue ? queue.ids.map((id) => tracks.findIndex((tr) => tr.id === id)).filter((i) => i >= 0) : []), [queue, tracks])
  const queueOn = queueIdx.includes(index)
  // Bộ "new:" (nghe từ tag Mới) vẫn là nhạc của trạm, nên ghi tên trạm như thường
  const queueLabel = !queueOn || queue!.key.startsWith('new:') ? null : queue!.key === 'fav' ? t.room.favLabel : queue!.label
  // Playlist của trạm đang chọn (index vẫn là vị trí trong toàn bộ `tracks`)
  // `station` chỉ là tab đang xem — bài đang phát giữ nguyên trạm của nó cho tới khi chọn bài khác
  // Mỗi trạm xếp A–Z (track-search.ts); bài tiếp / bài trước đi đúng thứ tự khách nhìn thấy
  const az = useMemo(() => stationsAz(tracks), [tracks])
  const stationList = (az.get(station) ?? []).map((i) => ({tr: tracks[i], i}))
  const freshStations = useMemo(() => newStations(tracks), [tracks])
  // Tag "Mới" trong danh sách trạm: chỉ xem bài mới. Trạm mà bài nào cũng mới thì lọc là thừa
  const [newOnly, setNewOnly] = useState(false)
  const newCount = showMine || freshStations.has(station) ? 0 : stationList.filter(({tr}) => tr.isNew).length
  const showNew = newOnly && newCount > 0
  // Ô tìm bài: tìm trong mọi trạm, có chữ là thay cả dãy trạm lẫn danh sách
  const [search, setSearch] = useState('')
  const searching = search.trim() !== ''
  const searchIndex = useMemo(() => buildSearch(tracks), [tracks])
  const foundRows = useMemo(() => (searching ? searchTracks(searchIndex, search).map((i) => ({tr: tracks[i], i})) : []), [searching, searchIndex, search, tracks])
  // Danh sách đang xem: kết quả tìm, tab "Của tôi", hoặc trạm đang chọn
  const shownList = searching ? foundRows : showMine ? favRows : showNew ? stationList.filter(({tr}) => tr.isNew) : stationList
  const playingStation = stationOf(track)
  const playingList = queueOn ? queueIdx.map((i) => tracks[i]) : (az.get(playingStation) ?? []).map((i) => tracks[i])
  const playingPos = playingList.indexOf(track)
  // Chip nào mang sóng nhạc: nơi bài đang kêu thuộc về (bộ "Của tôi" hoặc trạm của bài)
  const playingFrom: StationId | 'mine' | null = !started || !playing ? null : queueOn && queue?.key === 'fav' ? 'mine' : playingStation
  const dest = destinations[destIndex] ?? destinations[0]
  const nextDest = destinations[(destIndex + 1) % destinations.length]

  // Khôi phục lựa chọn lần trước (chạy sau hydrate để HTML server/client khớp nhau)
  useEffect(() => {
    const prefs = readPrefs()
    let hadPrefs = false
    try {
      hadPrefs = localStorage.getItem(PREFS_KEY) !== null
    } catch {
      // Chặn storage → coi như khách mới
    }
    const saved = tracks.findIndex((t) => t.id === prefs.trackId)
    /* eslint-disable react-hooks/set-state-in-effect */
    if (saved >= 0) {
      setIndex(saved)
      setDuration(tracks[saved].duration)
    }
    if (typeof prefs.volume === 'number') setVolume(prefs.volume)
    if (typeof prefs.ambience === 'number') setAmbience(prefs.ambience)
    setMix(parseMix(prefs.mix))
    if (prefs.time && ['morning', 'afternoon', 'night'].includes(prefs.time)) setTimePick(prefs.time)
    if (typeof prefs.timeAuto === 'boolean') setTimeAuto(prefs.timeAuto)
    if (prefs.weather && ['clear', 'rain', 'mist'].includes(prefs.weather)) setWeather(prefs.weather)
    if (typeof prefs.repeat === 'boolean') setRepeatOne(prefs.repeat)
    // Trạm đã lưu mà giờ không còn bài (mọi bài bị ẩn trong Studio) → như chưa chọn
    const savedStation = STATIONS.find((st) => st.id === prefs.station && tracks.some((t) => stationOf(t) === st.id))?.id
    // ?station=<id> trên link (mô tả YouTube, bài đăng) thắng lựa chọn cũ: mở đúng trạm đó, bài
    // đầu của trạm thành bài chờ. Bài đã lưu thuộc sẵn trạm đó thì giữ bài. Trạm không có bài
    // (vd noel ngoài mùa, id gõ sai) thì bỏ qua như không có tham số
    const linkParam = new URLSearchParams(window.location.search).get('station')
    const linkStation = STATIONS.find((st) => st.id === linkParam && tracks.some((t) => stationOf(t) === st.id))?.id
    const fromLink = linkStation !== undefined && !(saved >= 0 && stationOf(tracks[saved]) === linkStation)
    // Không có lựa chọn cũ thì mở trạm có bài đầu tiên (ưu tiên Café Acoustic)
    const firstStation = linkStation ?? savedStation ?? STATIONS.find((st) => st.id !== 'noel' && tracks.some((t) => stationOf(t) === st.id))?.id ?? 'lofi'
    setStation(saved >= 0 && !fromLink ? stationOf(tracks[saved]) : firstStation)
    if (saved < 0 || fromLink) {
      const first = tracks.findIndex((t) => stationOf(t) === firstStation)
      if (first >= 0) {
        setIndex(first)
        setDuration(tracks[first].duration)
      }
    }
    savedPlace.current = prefs.destination ?? null
    if (TRAVEL_OPTIONS.some((o) => o.value === prefs.travel)) setTravel(prefs.travel!)
    // Phòng Tết: có khi bật công tắc tetRoomOn hoặc đang mùa Tết (tính ngay ở đây, mùa trong state chưa có)
    const tetAtMount = (() => {
      const p = readSeasonPreview(window.location.search)
      const s = p.season !== undefined ? p.season : activeSeason(initialSeasons.current, p.at ?? Date.now())
      return s?.pack === 'tet' && s.layers.tetRoom
    })()
    if (THEMES.some((t) => t.id === prefs.theme) && (prefs.theme !== 'tet' || tetRoomOn || tetAtMount)) setTheme(prefs.theme!)
    if (SEATS.includes(prefs.seat!)) setSeat(prefs.seat!)
    if (PANEL_TABS.some((t) => t.id === prefs.panelTab)) setPanelTab(prefs.panelTab!)
    if (prefs.zen === true) setZen(true)
    if (prefs.groupWall === 'glass') setGroupWall('glass')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setScenePaused(true)
    try {
      setCatPetted(localStorage.getItem(CAT_PETTED_KEY) === '1')
    } catch {
      setCatPetted(false)
    }
    setReturning(hadPrefs)
    const savedRegular = loadRegular()
    setRegular(savedRegular)
    try {
      setPanSeen(localStorage.getItem(PAN_SEEN_KEY) === '1')
      setWarm(localStorage.getItem(WARM_KEY) === '1')
    } catch {
      // Chặn storage → không gợi ý
    }
    // Link mời vào bàn nhóm → vào thẳng màn chọn nhân vật, khỏi qua màn chào
    if (new URLSearchParams(window.location.search).has('table')) setEntered(true)
    // Khách đã từng bước vào quán (có dấu trên thẻ khách quen) đã biết quán → vào thẳng, khỏi qua
    // màn chào. Không dùng prefs để đoán: prefs lưu ngay khi trang tải xong, nên người chỉ mở trang
    // rồi đi cũng có prefs, lần sau vẫn cần màn chào.
    // Màn chào mới (welcomeObOpen): khách cũ thấy màn 1 chạm, trừ khi đang có phin chạy dở
    else if (savedRegular.total > 0 && (!obAtMount() || focusRunningAtMount())) {
      setEntered(true)
      setResumeOffer(true)
    }
    setLoaded(true)
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!visitTracked.current) {
      visitTracked.current = true
      let visitor: 'new' | 'returning' | 'same-day' | 'within-week' | 'later' = hadPrefs ? 'returning' : 'new'
      try {
        const last = Number(localStorage.getItem(LAST_VISIT_KEY))
        cohortVisit({old: hadPrefs || last > 0, ref: visitRef()})
        if (last) {
          const days = (Date.now() - last) / 86_400_000
          visitor = days < 1 ? 'same-day' : days < 7 ? 'within-week' : 'later'
        }
        localStorage.setItem(LAST_VISIT_KEY, String(Date.now()))
      } catch {
        // Chặn storage → chỉ biết khách mới / cũ theo prefs
      }
      readyAt.current = performance.now()
      // performance.now() tính từ lúc tải trang đầu tiên: khách bấm link từ trang khác của site sang
      // (router của Next, không tải lại) thì số này là thời gian ở cả site → ghi "nav" thay vì số giây
      const nav = performance.getEntriesByType('navigation')[0]
      const hardLoad = !nav || new URL(nav.name).pathname === window.location.pathname
      const ready = hardLoad ? secBucket(readyAt.current / 1000, [2, 4, 8, 15]) : 'nav'
      trackEvent({name: 'Chill Visit', props: {visitor, ref: visitRef(), ready, ...(tripVisit.current ? {trip: tripModeNow()} : {})}})
    }
  }, [tracks, allDestinations, tetRoomOn])

  // Khách quay lại (cohort.ts): tab để sẵn từ hôm trước, mở lại không tải trang → vẫn là một lần ghé
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === 'visible' && visitTracked.current) cohortVisit({old: true, ref: 'none'})
    }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])

  // Khách rời trang khi chưa nghe đủ 1 phút → Chill Leave, để biết họ rơi ở bước nào (xem analytics.ts).
  // Chỉ pagehide (đóng tab, tải lại, sang trang khác), không dùng visibilitychange vì quán nhạc hay
  // được để ở tab nền. Bắn 1 lần mỗi lần mở trang
  useEffect(() => {
    enteredRef.current = entered
  }, [entered])
  useEffect(() => {
    let sent = false
    const onLeave = () => {
      if (sent || !readyAt.current || listenedMs.current >= 60_000) return
      sent = true
      const stage = !startTracked.current ? (enteredRef.current ? 'look' : 'welcome') : soundRef.current === 'ok' ? 'listening' : 'silent'
      const sec = secBucket((performance.now() - readyAt.current) / 1000, [10, 30, 60, 180])
      trackEvent({name: 'Chill Leave', props: {stage, sec}})
    }
    window.addEventListener('pagehide', onLeave)
    return () => window.removeEventListener('pagehide', onLeave)
  }, [])

  // Danh sách đổi khi cảnh theo lịch mở / đóng: giữ khách ở đúng cảnh đang ngồi; cảnh vừa đóng thì
  // về cảnh đầu. Lựa chọn đã lưu cũng đi qua đây, vì lúc đầu trang chưa biết giờ
  useEffect(() => {
    const want = savedPlace.current ?? placeNow.current
    if (placeClock > 0) savedPlace.current = null
    if (!want) return
    const i = destinations.findIndex((d) => d.id === want)
    if (i >= 0) setDestIndex(i)
    else if (placeClock > 0) setDestIndex(0)
  }, [destinations, placeClock, loaded])
  useEffect(() => {
    placeNow.current = dest?.id ?? null
  }, [dest?.id])

  useEffect(() => {
    if (!loaded) return
    const prefs: Prefs = {
      trackId: track.id,
      volume,
      ambience,
      mix,
      time: timePick,
      timeAuto,
      weather,
      repeat: repeatOne,
      station,
      destination: dest.id,
      travel,
      theme,
      seat,
      panelTab,
      zen,
      groupWall,
    }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // Chế độ ẩn danh / chặn storage — bỏ qua, trang vẫn chạy bình thường
    }
  }, [loaded, track.id, volume, ambience, mix, timePick, timeAuto, weather, repeatOne, station, dest.id, travel, theme, seat, panelTab, zen, groupWall])

  // Vòng lặp vẽ cảnh, giới hạn ~30fps cho nhẹ máy
  useEffect(() => {
    // Đang trong mùa: tải thẳng sheet người quàng khăn
    const preview = readSeasonPreview(window.location.search)
    const nowSeason = preview.season !== undefined ? preview.season : activeSeason(initialSeasons.current, preview.at ?? Date.now())
    // Khách đã chọn chị lần trước (và phòng đã lưu có bản nữ): tải thẳng ảnh của chị, không
    // vẽ anh trong lúc chờ khôi phục lựa chọn
    const prefs = readPrefs()
    const seat: Seat = initialSeatPick.current && prefs.seat === 'girl' && hasGirl(prefs.theme ?? 'cafe') ? 'girl' : 'boy'
    // Chị ký hoạ đang bật (Studio hoặc ?sketch=): tải thẳng ảnh + sheet ký hoạ, không tải bản
    // gõ laptop (~1,5 MB) rồi mới đổi
    const sketchParam = new URLSearchParams(window.location.search).get('sketch')
    const sketch = sketchParam ? sketchParam === '1' : initialSketch.current
    const scene = new ChillScene(canvasRef.current!, {noelSeat: nowSeason?.pack === 'noel' && nowSeason.layers.seat && loadSeasonPref(nowSeason.id) !== 'off', seat, sketch})
    sceneRef.current = scene
    scene.setBrew(brewState.current.level, brewState.current.paused)
    // Tiếng xe chạy qua, còi, chó sủa ngoài phố → phát qua bộ âm thanh (theo thanh Ambience)
    scene.onSound = (kind, pan, dir, len) => audioRef.current?.streetSound(kind, pan, dir, len)
    // Đổi xong người ngồi: cảnh đang dừng (giảm chuyển động) thì vẽ lại một lần, không mờ dần
    scene.onSeatLoading = (s) => {
      setSeatLoading(s)
      if (s === null && scenePausedRef.current) {
        scene.endSeatFade()
        scene.frame(performance.now())
      }
    }
    // ?train=now: gọi tàu tới ngay khi đang ở phố đường tàu (quay clip khỏi phải chờ)
    if (new URLSearchParams(window.location.search).get('train') === 'now') scene.callTrain()
    if (new URLSearchParams(window.location.search).get('santa') === 'now') scene.callSanta()
    let raf = 0
    let lastDraw = 0
    scene.frame(performance.now())
    drawRef.current = (now: number) => {
      if (scenePausedRef.current || now - lastDraw < 33) return false
      lastDraw = now
      scene.frame(now)
      return true
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!miniRef.current) drawRef.current(now)
    }
    raf = requestAnimationFrame(loop)
    // Canvas vẽ ở bội số nguyên của 640×360 vừa đủ phủ khung hiển thị (px thiết bị)
    const canvas = canvasRef.current!
    const wrap = wrapRef.current!
    const fit = () => {
      const dpr = window.devicePixelRatio || 1
      const portrait = window.matchMedia('(orientation: portrait)').matches
      const cw = wrap.clientWidth
      const ch = wrap.clientHeight
      const bw = SCENE_W * 2
      const bh = SCENE_H * 2
      // Ngang: cảnh phủ kín khung (object-cover). Dọc: canvas rộng bằng màn hình (thấy trọn
      // cảnh, dùng ở màn chào + bàn nhóm); đã vào quán thì phóng to bằng transform cho cao
      // bằng khung, phần tràn 2 bên kéo ngang để xem
      let k = Math.max(cw / bw, ch / bh)
      let tx = 0
      if (portrait) {
        const k0 = cw / bw
        const kZoom = Math.max(k0, ch / bh)
        k = zoomRef.current ? kZoom : k0
        const maxTx = Math.max(0, (bw * k - cw) / 2)
        tx = (0.5 - panRef.current) * 2 * maxTx
        panMaxRef.current = maxTx
        canvas.style.transform = `translateX(${tx}px) scale(${k / k0})`
        // Luôn giữ độ nét của mức phóng to → lúc phóng không phải cấp lại canvas
        scene.resize(bw * kZoom * dpr, bh * kZoom * dpr)
        setCanPan(maxTx > 0)
      } else {
        panMaxRef.current = 0
        canvas.style.transform = ''
        scene.resize(cw * dpr, ch * dpr)
        setCanPan(false)
      }
      const toBox = (hit: {x: number; y: number; w: number; h: number}): Box | null => {
        const left = wrap.offsetLeft + cw / 2 + tx - (bw * k) / 2 + hit.x * k
        const top = wrap.offsetTop + (ch - bh * k) / 2 + hit.y * k
        return left + hit.w * k < 0 || left > cw ? null : {left, top, width: hit.w * k, height: hit.h * k}
      }
      setCatBox(toBox(scene.catHitBox))
      setLowView(window.matchMedia(LOWLAND_QUERY).matches ? {w: cw, h: ch} : null)
      setUpright(portrait)
      const tripHit = scene.tripHitBox
      setTripBox(tripHit ? toBox(tripHit) : null)
      setToyBox(toBox(scene.toyPropBox))
      toSceneRef.current = (x, y) => {
        const r = wrap.getBoundingClientRect()
        return {x: (x - r.left - cw / 2 - tx + (bw * k) / 2) / k, y: (y - r.top - (ch - bh * k) / 2) / k}
      }
      setHeadBox(toBox(scene.headBox))
      const book = scene.notebookHitBox
      setBookBox(book ? toBox(book) : null)
      setJarBox(hasDonate() ? toBox(scene.tipJarHitBox) : null)
      const mai = scene.maiHitBox
      setMaiBox(mai ? toBox(mai) : null)
      setShelfBoxes(scene.shelfHitBoxes.flatMap(({id, box}) => {
        const b = toBox(box)
        return b ? [{id, box: b}] : []
      }))
      const slot = scene.shelfFirstSlotBox
      setShelfStartBox(slot ? toBox(slot) : null)
      const glass = scene.drinkHitBox
      setDrinkBox(glass ? toBox(glass) : null)
      setHasGlass(glass !== null)
      setSeatBoxes([0, 1, 2, 3].map((i) => toBox(scene.groupSeatBox(i))))
      setMoreBox(toBox(scene.groupMoreBox))
    }
    fitRef.current = fit
    const ro = new ResizeObserver(fit)
    ro.observe(wrap)
    fit()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  // Đổi căn phòng → mèo / cuốn sổ ở chỗ khác, tính lại vùng bấm
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setTheme(theme)
    fitRef.current()
    scene.frame(performance.now())
  }, [theme])

  // Người ngồi nam / nữ (phòng chưa có bản nữ thì cảnh tự giữ bản nam). Chờ khôi phục lựa
  // chọn lần trước: cảnh đã tạo đúng người, lượt render đầu (seat còn mặc định) không được đè
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || !loaded) return
    scene.setSeat(shownSeat)
    scene.frame(performance.now())
  }, [shownSeat, loaded])

  // Tải sẵn người ngồi còn lại khi trình duyệt rảnh (vài giây sau khi quán mở) → bấm đổi là
  // đổi ngay. Chỉ khi công tắc chọn người bật và phòng có bản nữ
  useEffect(() => {
    if (!loaded || !seatPickOn || !hasGirl(theme)) return
    const other: Seat = shownSeat === 'girl' ? 'boy' : 'girl'
    const warm = () => sceneRef.current?.preloadSeat(other)
    let idle = 0
    const timer = window.setTimeout(() => {
      // Safari chưa có requestIdleCallback → chạy luôn sau quãng chờ
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(warm, {timeout: 4000})
      else warm()
    }, 3000)
    return () => {
      clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [loaded, seatPickOn, theme, shownSeat])
  const warmSeat = useCallback((s: Seat) => sceneRef.current?.preloadSeat(s), [])

  useEffect(() => {
    const motion = new URLSearchParams(window.location.search).get('motion')
    sceneRef.current?.setStreetMotion(motion ? motion === '1' : streetMotionOn)
  }, [streetMotionOn])

  useEffect(() => {
    const lights = new URLSearchParams(window.location.search).get('lights')
    sceneRef.current?.setStringLights(lights ? lights === '1' : stringLightsOn)
  }, [stringLightsOn])

  // Chị ký hoạ đang bật thật (Studio hoặc ?sketch=): ảnh thẻ phòng Cửa sổ quán đổi theo
  const [sketchShown, setSketchShown] = useState(sketchOn)
  useEffect(() => {
    const sketch = new URLSearchParams(window.location.search).get('sketch')
    const page = Number(new URLSearchParams(window.location.search).get('page'))
    const on = sketch ? sketch === '1' : sketchOn
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tham số chỉ đọc được trên trình duyệt
    setSketchShown(on)
    sceneRef.current?.setSketch(on, page > 0 && page <= 1 ? page : null)
  }, [sketchOn])

  // Mũi tên / Home / End trong mọi nhóm radio của quán (radio-keys.ts)
  useEffect(() => {
    window.addEventListener('keydown', onRadioKey, true)
    return () => window.removeEventListener('keydown', onRadioKey, true)
  }, [])

  useEffect(() => {
    const facade = new URLSearchParams(window.location.search).get('facade')
    sceneRef.current?.setFacade(facade ? facade === '1' : facadeOn)
  }, [facadeOn])

  useEffect(() => {
    const highland = new URLSearchParams(window.location.search).get('highland')
    sceneRef.current?.setHighland(highland ? highland === '1' : highlandOn)
  }, [highlandOn])

  // ---------- Theme theo mùa ----------
  const [seasonList, setSeasonList] = useState(seasons)
  const [season, setSeason] = useState<Season | null>(null)
  const [seasonNow, setSeasonNow] = useState(0)
  const [seasonPref, setSeasonPref] = useState<SeasonPref>('on')
  const [treeCount, setTreeCount] = useState(0)
  const seasonFast = useRef(false)

  // So giờ mỗi phút: đúng giờ là đổi, kể cả tab đang mở. ?season= / ?at= để xem trước
  useEffect(() => {
    const preview = readSeasonPreview(window.location.search)
    seasonFast.current = preview.fast
    const tick = () => {
      const now = preview.at ?? Date.now()
      setSeasonNow(now)
      setSeason(preview.season !== undefined ? preview.season : activeSeason(seasonList, now))
    }
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [seasonList])

  // Tab mở nhiều ngày: 30 phút hỏi lại lịch một lần để nút tắt khẩn cấp trong Studio có tác dụng
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return
      fetch('/api/chill-season')
        .then((r) => (r.ok ? r.json() : null))
        .then((d: {seasons?: Season[]} | null) => {
          if (d?.seasons) setSeasonList(d.seasons)
        })
        .catch(() => {})
    }, 30 * 60_000)
    return () => clearInterval(id)
  }, [])

  const seasonId = season?.id
  useEffect(() => {
    if (!seasonId) return
    /* eslint-disable react-hooks/set-state-in-effect -- lựa chọn của khách chỉ đọc được trên trình duyệt */
    setSeasonPref(loadSeasonPref(seasonId))
    setTreeCount(loadTree(seasonId))
    /* eslint-enable react-hooks/set-state-in-effect */
    trackEvent({name: 'Chill Season', props: {season: seasonId, action: 'view'}})
  }, [seasonId])

  const seasonOn = !!season && seasonPref !== 'off'
  // Mỗi gói chỉ bật lớp của mình: Noel (tuyết, cây thông…) / Tết (pháo hoa, lì xì, Phòng Tết)
  const noelSeason = season?.pack === 'noel' ? season : null
  const tetSeason = season?.pack === 'tet' ? season : null
  // Mướp chúc Tết mở theo mùa Tết, không phụ thuộc khách có tắt trang trí. Trước khi máy khách so giờ
  // (seasonNow = 0) lấy trạng thái máy chủ, để 2 ô Tết trên màn chào có ngay khi trang hiện (không nhảy bố cục)
  const tetFlag = tetForce ?? (tetCard === 'always' || (tetCard !== 'off' && (seasonNow ? !!tetSeason : tetCard === 'open')))
  const tetNow = tetSeason ? tetMoment(tetSeason, seasonNow) : null
  const tetFx = seasonOn && seasonPref !== 'quiet' && tetSeason?.layers.fireworks ? (tetNow?.fireworks ?? null) : null

  // Phòng khách chọn được: Phòng Tết có khi công tắc tetRoomOn bật, hoặc trong mùa Tết
  const tetRoomHere = tetRoomOn || !!tetSeason?.layers.tetRoom
  const rooms = useMemo(() => THEMES.filter((th) => th.id !== 'tet' || tetRoomHere), [tetRoomHere])
  // Hết mùa Tết khi tab còn mở (hoặc Studio tắt) mà khách đang ở Phòng Tết → về quán
  useEffect(() => {
    if (!seasonNow || !loaded || rooms.some((r) => r.id === theme)) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- phòng không còn trong danh sách
    setTheme('cafe')
  }, [rooms, theme, seasonNow, loaded])
  // ?xomfx=1 / ?xomfx=0 ghi đè công tắc Studio (đọc sau khi gắn, tránh lệch lúc hydrate)
  const [xomFx, setXomFx] = useState<boolean | undefined>(undefined)
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('xomfx')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tham số URL chỉ đọc được trên trình duyệt
    if (v) setXomFx(v === '1')
  }, [])
  useEffect(() => {
    const scene = sceneRef.current
    // Chưa tính mùa (lần vẽ đầu, season còn null mặc định): đừng tắt Noel. Cảnh đã tạo đúng bản
    // quàng khăn; tắt rồi bật lại là tải thừa cả sheet người ngồi bản thường (~1,2 MB)
    if (!scene || !seasonNow) return
    if (!noelSeason || seasonPref === 'off') {
      scene.setNoel(null)
      return
    }
    scene.setNoel({
      layers: noelSeason.layers,
      quiet: seasonPref === 'quiet',
      foam: momentOn(noelSeason, 'foam', seasonNow),
      shower: momentOn(noelSeason, 'meteors', seasonNow),
      fast: seasonFast.current,
      xomFx: xomFx ?? xomFxOn,
      now: seasonNow,
    })
    scene.setNoelTree(treeCount)
  }, [noelSeason, seasonPref, seasonNow, treeCount, xomFx, xomFxOn])

  // Mùa Tết: pháo hoa ngoài sông (Yên tĩnh thì không bắn), bao lì xì trên cây mai (Phòng Tết)
  const tetLixi = seasonOn && tetSeason?.layers.lixi ? treeCount : 0
  useEffect(() => {
    sceneRef.current?.setTetFireworks(tetFx)
  }, [tetFx])
  useEffect(() => {
    sceneRef.current?.setTetLixi(tetLixi)
  }, [tetLixi])

  // Đêm giao thừa: mời về quê xem pháo hoa (khách đang ở phòng khác), qua 00:00 chúc mừng năm mới
  const [tetInviteClosed, setTetInviteClosed] = useState(false)
  const [newYearClosed, setNewYearClosed] = useState(false)
  const tetGreeting = seasonOn && !!tetSeason?.layers.fireworks && !!tetNow?.greeting
  // Chỉ hiện sau màn chào; 90 giây tính từ lúc khách thấy
  const tetOverlayOk = entered && (!obFlag || welcomeGone)
  useEffect(() => {
    if (!tetGreeting || newYearClosed || !tetOverlayOk) return
    const id = setTimeout(() => setNewYearClosed(true), 90_000)
    return () => clearTimeout(id)
  }, [tetGreeting, newYearClosed, tetOverlayOk])

  // Đang pha phin: đèn đứng yên, không sao băng, tuyết thưa (giờ nghỉ hiện "☕")
  useEffect(() => {
    sceneRef.current?.setNoelBrewing(focusLabel !== null && !focusLabel.startsWith('☕'))
  }, [focusLabel, seasonOn])

  // Bàn pha phin: tấm đồng hồ thay thanh nhạc, phin trong cảnh đầy dần (?brew=1/0 ghi đè Studio)
  const [brewFlag, setBrewFlag] = useState(false)
  const [brewSlot, setBrewSlot] = useState<HTMLDivElement | null>(null)
  const brewing = brewFlag && focusLabel !== null
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('brew')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setBrewFlag(param ? param === '1' : brewDeskOn)
  }, [brewDeskOn])
  const [focusLiteFlag, setFocusLiteFlag] = useState(false)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('focus')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setFocusLiteFlag(param ? param === 'lite' : focusLiteOn)
  }, [focusLiteOn])
  const focusLite = brewFlag && focusLiteFlag
  // Tăng 1 = mở Thẻ khách quen (dòng trong Thực đơn, vì bảng phin gọn không còn tab)
  const [regularsSignal, setRegularsSignal] = useState(0)
  const [brewInfo, setBrewInfo] = useState<BrewInfo | null>(null)
  const brewControls = useRef<BrewControls | null>(null)
  const onBrewControls = useCallback((c: BrewControls) => {
    brewControls.current = c
  }, [])
  const brewMusicApi = useBrewMusic({enabled: brewFlag, tracks, time, weather, playing})
  // Tiếng nền riêng cho phiên + giờ nghỉ, không đụng vào bản trộn khách đã lưu
  const brewPhase = !brewing ? null : focusLabel!.startsWith('☕') ? 'break' : 'phin'
  const effectiveMix = useMemo(() => {
    if (!brewPhase) return mix
    const choice = brewMusicApi.prefs.mix
    const base = choice === 'scene' ? mix : MIX_PRESETS[choice]
    if (brewPhase !== 'break' || brewMusicApi.prefs.breakMode === 'keep') return base
    const from = base ?? sceneMix(ambience, AMBIENCE_FOR[ambWeather].kind)
    return {...from, street: Math.min(1, from.street + 0.3)}
  }, [brewPhase, mix, ambience, ambWeather, brewMusicApi.prefs.mix, brewMusicApi.prefs.breakMode])
  const effectiveVolume = brewPhase === 'break' ? (brewMusicApi.prefs.breakMode === 'duck' ? volume * 0.6 : brewMusicApi.prefs.breakMode === 'ambient' ? 0 : volume) : volume
  useEffect(() => {
    if (!brewFlag && !favFlag) return
    const saved = loadQueue()
    // Tắt Bàn pha phin thì chỉ nhận lại hàng đợi "Của tôi", bỏ qua bộ nhạc của phin
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc hàng đợi đã lưu sau khi hydrate
    setQueue(brewFlag || saved?.key === 'fav' ? saved : null)
  }, [brewFlag, favFlag])
  const applyQueue = useCallback((next: MusicQueue | null) => {
    setQueue(next)
    // Bộ "new:" không nhớ sang lần sau: hết tuần thì bài hết mới, bộ cũ thành sai
    saveQueue(next?.key.startsWith('new:') ? null : next)
  }, [])
  // Sửa danh sách lúc đang phát: hàng đợi đi theo
  const activeListKey = `list:${brewMusicApi.prefs.active}`
  const activeListIds = brewMusicApi.prefs.lists[brewMusicApi.prefs.active].ids
  useEffect(() => {
    if (queue?.key !== activeListKey) return
    const ids = activeListIds.filter((id) => tracks.some((tr) => tr.id === id))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- giữ hàng đợi khớp danh sách
    if (ids.length && ids.join() !== queue.ids.join()) applyQueue({...queue, ids})
  }, [activeListIds, activeListKey, queue, tracks, applyQueue])
  useEffect(() => {
    brewNotifyOn.current = brewFlag && brewMusicApi.prefs.notify
  }, [brewFlag, brewMusicApi.prefs.notify])
  const onBrew = useCallback((level: number | null, paused: boolean) => {
    brewState.current = {level, paused}
    sceneRef.current?.setBrew(level, paused)
  }, [])

  const chooseSeasonPref = useCallback((pref: SeasonPref) => {
    if (!seasonId) return
    setSeasonPref(pref)
    saveSeasonPref(seasonId, pref)
    trackEvent({name: 'Chill Season', props: {season: seasonId, action: pref}})
  }, [seasonId])

  // Màn dọc: vào quán rồi thì phóng to cảnh; bàn nhóm cần thấy đủ 4 ghế nên thu về như cũ
  // Phòng có focusX (Phòng Tết) mở khung ở đó; phòng khác mở sát mép phải như cũ. Đổi phòng thì về
  // khung mặc định của phòng mới (khung đã kéo ở phòng cũ có thể làm mất người ngồi của phòng mới)
  useEffect(() => {
    zoomRef.current = entered && !groupView
    panRef.current = 1
    fitRef.current()
    const focusX = themeById(theme).focusX
    const maxTx = panMaxRef.current
    const wrap = wrapRef.current
    if (focusX === undefined || !maxTx || !wrap) return
    const f = focusX / (SCENE_W * 2) - 0.5
    panRef.current = Math.min(1, Math.max(0, 0.5 + (f * (2 * maxTx + wrap.clientWidth)) / (2 * maxTx)))
    fitRef.current()
  }, [entered, groupView, theme])

  const markPanSeen = () => {
    setPanHint(false)
    if (panSeen) return
    setPanSeen(true)
    try {
      localStorage.setItem(PAN_SEEN_KEY, '1')
    } catch {
      // bỏ qua
    }
  }
  const onPanDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Đang cầm cần câu: kéo ngón tay là đung đưa lông vũ, không lia cảnh
    if (!panMaxRef.current || !zoomRef.current || toyOutRef.current) return
    dragRef.current = {id: e.pointerId, x: e.clientX, pan: panRef.current}
    e.currentTarget.setPointerCapture(e.pointerId)
    // Đang kéo thì cảnh bám theo ngón tay, không chạy hiệu ứng phóng
    if (canvasRef.current) canvasRef.current.style.transition = 'none'
  }
  const onPanMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId || !panMaxRef.current) return
    panRef.current = Math.min(1, Math.max(0, d.pan - (e.clientX - d.x) / (2 * panMaxRef.current)))
    if (!dragRaf.current) {
      dragRaf.current = requestAnimationFrame(() => {
        dragRaf.current = 0
        fitRef.current()
      })
    }
    if (Math.abs(e.clientX - d.x) > 12) markPanSeen()
  }
  const onPanUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id !== e.pointerId) return
    dragRef.current = null
    if (canvasRef.current) canvasRef.current.style.transition = ''
  }
  // Màn dọc: tự lia cảnh tới 1 chỗ (lời mời chỉ vào thứ đang nằm ngoài khung)
  const panTo = useCallback((hit: {x: number; w: number}) => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    const maxTx = panMaxRef.current
    if (!canvas || !wrap || !maxTx || !zoomRef.current || dragRef.current) return
    // Đưa tâm vùng `hit` (px gốc của cảnh) ra giữa khung, trong giới hạn kéo được
    const f = (hit.x + hit.w / 2) / (SCENE_W * 2) - 0.5
    const to = Math.min(1, Math.max(0, 0.5 + (f * (2 * maxTx + wrap.clientWidth)) / (2 * maxTx)))
    const from = panRef.current
    if (Math.abs(from - to) < 0.05) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panRef.current = to
      return fitRef.current()
    }
    const t0 = performance.now()
    canvas.style.transition = 'none'
    const step = (now: number) => {
      // Khách tự kéo giữa chừng → nhường
      if (dragRef.current) return
      const p = Math.min(1, (now - t0) / 1100)
      panRef.current = from + (to - from) * (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)
      fitRef.current()
      if (p < 1) requestAnimationFrame(step)
      else canvas.style.transition = ''
    }
    requestAnimationFrame(step)
  }, [])

  // Gợi ý kéo ngang: hiện 1 lúc sau khi cảnh phóng xong, tới khi người xem kéo thử
  useEffect(() => {
    if (!canPan || panSeen || !entered || groupView) return
    const on = window.setTimeout(() => setPanHint(true), PAN_HINT_DELAY_MS)
    const off = window.setTimeout(() => setPanHint(false), PAN_HINT_DELAY_MS + PAN_HINT_MS)
    return () => {
      window.clearTimeout(on)
      window.clearTimeout(off)
      setPanHint(false)
    }
  }, [canPan, panSeen, entered, groupView])

  useEffect(() => {
    scenePausedRef.current = scenePaused
    sceneRef.current?.setPaused(scenePaused)
  }, [scenePaused])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setAtmosphere(time, weather, dest)
    scene.preload(nextDest)
    // Vẽ ngay 1 frame — không chờ rAF (bị dừng khi tab chạy nền / cảnh đang pause)
    scene.frame(performance.now())
  }, [time, weather, dest, nextDest])

  // ---------- Lọ tip + bảng cảm ơn ----------

  const loadBoard = useCallback(() => {
    fetch('/api/chill-support')
      .then((r) => r.json())
      .then((d: Board) => setBoard({cups: d.cups ?? 0, supporters: d.supporters ?? []}))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!hasDonate()) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMyCup(loadCup())
    loadBoard()
  }, [loadBoard])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setTipJar(board?.cups ?? 0, myCup)
    scene.frame(performance.now())
  }, [board, myCup])

  // Món khách chọn → nước trong ly dưới phin
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setDrink(drink)
    scene.frame(performance.now())
  }, [drink])

  useEffect(() => {
    if (!drinkOpen) return
    const onDown = (e: PointerEvent) => !drinkRef.current?.contains(e.target as Node) && setDrinkOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [drinkOpen])

  useLayoutEffect(() => {
    const anchor = drinkRef.current
    const menu = drinkMenuRef.current
    if (!drinkOpen || !anchor || !menu) return
    const r = anchor.getBoundingClientRect()
    const center = r.left + r.width / 2
    const half = menu.offsetWidth / 2
    const edge = 8
    setDrinkShift(Math.max(edge + half - center, Math.min(0, window.innerWidth - edge - half - center)))
  }, [drinkOpen, drinkBox])

  const pickDrink = (d: Drink) => {
    chooseDrink(d)
    setDrinkOpen(false)
    trackEvent({name: 'Chill Drink', props: {drink: d}})
  }

  // Bàn nhóm: mỗi người bạn đang ở bàn sáng 1 bóng trên dây đèn của quán,
  // bạn bè ngồi vào 4 ghế ở cảnh bàn nhóm
  const onTable = useCallback((members: TableMember[] | null) => {
    setTableMembers(members)
    if (!members) setGroupView(false)
    const scene = sceneRef.current
    if (!scene) return
    scene.setFriendLights(members ? members.filter((m) => !m.you).length : null)
    scene.setSeated(members ? arrangeFriends(members).seated : [])
    scene.frame(performance.now())
  }, [])
  const table = tableMembers ? arrangeFriends(tableMembers) : null

  // Bong bóng lời thoại: bạn cùng bàn vừa nhắn trong phòng chat → tin hiện trên đầu
  // nhân vật của họ ở bàn nhóm ~6 giây, bóng đèn của họ ở quầy nháy sáng. Chỉ tin mới
  // từ lúc mở trang (bỏ qua lịch sử), chỉ của người cùng bàn (khớp mã ẩn danh `who`)
  // ts = lúc nhận (để tự tắt), sent = lúc gửi (để biết tin nào mới nhất)
  const [bubbles, setBubbles] = useState<Record<string, {name: string; text: string; ts: number; sent: number}>>({})
  const lastChatTs = useRef<number | null>(null)
  const membersRef = useRef<TableMember[] | null>(null)
  useEffect(() => {
    membersRef.current = tableMembers
  }, [tableMembers])
  // Bạn cùng bàn đang gõ (mã `who`) → "• • •" trên đầu họ
  const [typingWho, setTypingWho] = useState<string[]>([])
  // Tự gọn khi pha: tin của bạn cùng bàn lúc đang pha không hiện bong bóng, không nháy đèn, chỉ
  // đếm lại để báo lúc nghỉ (ChillChat vẫn giữ số chưa đọc của nó)
  const tidyNowRef = useRef(false)
  useEffect(() => {
    tidyNowRef.current = tidyNow
  })
  const [chatHeld, setChatHeld] = useState(0)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hết chuỗi phin hoặc đã mở chat → thôi báo
    if (focusPhase === null || chatOpen) setChatHeld(0)
  }, [focusPhase, chatOpen])
  const onChatMessages = useCallback((messages: ChatMessage[], typing: string[]) => {
    setTypingWho((prev) => (prev.join() === typing.join() ? prev : typing))
    const latest = messages.reduce((t, m) => Math.max(t, m.ts), 0)
    if (lastChatTs.current === null) {
      lastChatTs.current = latest
      return
    }
    const since = lastChatTs.current
    lastChatTs.current = Math.max(since, latest)
    const friends = (membersRef.current ?? []).filter((m) => !m.you)
    const fresh = messages.filter((m) => m.kind === 'msg' && m.ts > since && m.who && friends.some((f) => f.who === m.who))
    if (!fresh.length) return
    if (tidyNowRef.current) {
      setChatHeld((n) => n + fresh.length)
      return
    }
    setBubbles((prev) => {
      const next = {...prev}
      for (const m of fresh) next[m.who!] = {name: m.name ?? '', text: m.text, ts: Date.now(), sent: m.ts}
      return next
    })
    for (const m of fresh) sceneRef.current?.flashBulb(friends.findIndex((f) => f.who === m.who))
  }, [])
  // Tự tắt sau ~6,5 giây
  useEffect(() => {
    const ids = Object.keys(bubbles)
    if (!ids.length) return
    const t = window.setTimeout(() => {
      const now = Date.now()
      setBubbles((prev) => Object.fromEntries(Object.entries(prev).filter(([, b]) => now - b.ts < 6500)))
    }, 1000)
    return () => window.clearTimeout(t)
  }, [bubbles])
  const latestBubble = Object.values(bubbles).sort((a, b) => b.sent - a.sent)[0]

  // Bong bóng của chính mình trên đầu người ngồi ở quầy. Đang mở chat thì bảng chat
  // che mất nhân vật → để dành, hiện lúc đóng chat (nếu tin vừa gửi trong 30 giây)
  const [myBubble, setMyBubble] = useState<{text: string; sentAt: number; shownAt: number | null} | null>(null)
  const onSentText = useCallback((text: string) => setMyBubble({text, sentAt: Date.now(), shownAt: null}), [])
  useEffect(() => {
    if (!myBubble) return
    if (myBubble.shownAt === null) {
      if (chatOpen) {
        const t = window.setTimeout(() => setMyBubble(null), Math.max(0, 30_000 - (Date.now() - myBubble.sentAt)))
        return () => window.clearTimeout(t)
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- chat vừa đóng → hiện bong bóng
      setMyBubble({...myBubble, shownAt: Date.now()})
      return
    }
    const t = window.setTimeout(() => setMyBubble(null), 6000)
    return () => window.clearTimeout(t)
  }, [myBubble, chatOpen])
  const clip = (text: string, n = 60) => (text.length > n ? `${text.slice(0, n - 1)}…` : text)

  // Bàn nhóm chỉ có ở quán cà phê
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (theme !== 'cafe') setGroupView(false)
  }, [theme])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setGroupView(groupView)
    scene.frame(performance.now())
  }, [groupView])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setGroupWall(groupWall)
    scene.frame(performance.now())
  }, [groupWall])

  // Chưa qua màn chào thì chưa báo "Có gì mới" (nút đang ẩn)
  const updatesSeen = useUpdatesSeen(updates, entered ? returning : null)

  // Banner 1 lần trên thanh nhạc: mục "Có gì mới" mới nhất bật "Hiện banner trong quán" (UpdateBanner.tsx).
  // Hiện 5 giây sau khi vào quán, trừ phút đầu yên tĩnh (quietStart: với khách ngày đầu chẳng có gì là
  // "mới"); ghi nhớ ngay lúc hiện để không lặp lại
  const bannerUpdate = useMemo(() => updates.find((u) => u.banner && u.action) ?? null, [updates])
  const [bannerOn, setBannerOn] = useState(false)
  // Tự gọn khi pha: đang pha thì chưa đếm giờ (cũng chưa ghi là đã xem), tới giờ nghỉ mới hiện
  // trên tấm đồng hồ (thanh nhạc ẩn suốt lúc pha + nghỉ)
  useEffect(() => {
    if (!entered || !bannerUpdate || quietStart || tidyNow) return
    try {
      if (localStorage.getItem(BANNER_KEY) === bannerUpdate.id) return
    } catch {
      return
    }
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(BANNER_KEY, bannerUpdate.id)
      } catch {}
      setBannerOn(true)
      trackEvent({name: 'Chill Update Banner', props: {act: 'show', action: bannerUpdate.action ?? ''}})
    }, BANNER_DELAY)
    return () => window.clearTimeout(timer)
  }, [entered, bannerUpdate, quietStart, tidyNow])
  // Mèo trò chuyện: tới giờ hiện banner mà mèo đang chào khách → banner đợi mèo nói xong. Đã hiện
  // rồi thì thôi, không ẩn đi hiện lại
  const [bannerLive, setBannerLive] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chốt 1 lần khi banner được hiện
    if (bannerOn && !bannerLive && catSay?.kind !== 'greet') setBannerLive(true)
  }, [bannerOn, bannerLive, catSay])
  const closeBanner = (act: 'close' | 'more') => {
    setBannerOn(false)
    trackEvent({name: 'Chill Update Banner', props: {act, action: bannerUpdate?.action ?? ''}})
  }

  // Mướp chúc Tết: ngăn soạn thiệp đè lên quán, đóng các bảng khác. `door`: mở sẵn cửa nào (2 ô Tết
  // trên màn chào mở thẳng Xin quẻ / Gửi thiệp; mở ngăn là vào quán, không bật nhạc)
  const openTet = (from: TetFrom, door: TetDoor = 'hub') => {
    setMenuOpen(false)
    setPanelOpen(false)
    setWishOpen(false)
    setBoardOpen(false)
    setUpdatesOpen(false)
    setChatOpen(false)
    setTetFrom(from)
    setTetDoor(door)
    setTetOpen(true)
    // Mở từ màn chào: lớp quán (chứa ngăn) đang inert tới khi vào quán. Vào quán cùng lượt render với
    // mở ngăn, để ngăn nhận được focus (nút Đóng) ngay khi hiện; đợi effect bên dưới thì focus rơi ra body
    setEntered(true)
    trackEvent({name: 'Chill Tet', props: {action: 'open', from, ...(door === 'hub' ? {} : {door})}})
  }
  const openUpdates = (from: 'button' | 'toast' | 'banner') => {
    setTetOpen(false)
    setPanelOpen(false)
    setWishOpen(false)
    setBoardOpen(false)
    setUpdatesOpen(true)
    updatesSeen.markSeen()
    trackEvent({name: 'Chill Updates Open', props: {from}})
  }

  const openBoard = () => {
    setUpdatesOpen(false)
    setPanelOpen(false)
    setWishOpen(false)
    setBoardOpen(true)
    loadBoard()
    trackEvent({name: 'Chill Board Open'})
  }

  // ---------- Mèo ----------

  // Đã chạm vào mèo lần nào (bấm hoặc nhấn giữ) → thôi gợi ý "Pet me"
  const markPetted = useCallback(() => {
    if (catPetted) return
    setCatPetted(true)
    trackEvent({name: 'Chill Pet Cat'})
    try {
      localStorage.setItem(CAT_PETTED_KEY, '1')
    } catch {
      // Chặn storage — lần sau lại hiện gợi ý, không sao
    }
  }, [catPetted])

  const petCat = useCallback((part: 'head' | 'body' = 'body') => {
    const kind = sceneRef.current?.petCat(part)
    if (!kind) return
    audioRef.current?.catSound(kind)
    // Cảnh đang pause vẫn vẽ lại 1 frame cho thấy mèo ngẩng lên
    sceneRef.current?.frame(performance.now())
    markPetted()
  }, [markPetted])

  // Nhấn giữ vào mèo → gừ gừ tới khi thả tay (tiếng gừ dài ~2,3 giây nên phát nối nhau).
  // Cú "click" trình duyệt bắn ra lúc thả tay không được tính thêm 1 lần vuốt
  const purrTimers = useRef<{wait?: number; loop?: number}>({})
  const purrHeld = useRef(false)
  const startPurrHold = (e: React.PointerEvent) => {
    if (e.button > 0 || catTrip === 'away') return
    purrHeld.current = false
    window.clearTimeout(purrTimers.current.wait)
    purrTimers.current.wait = window.setTimeout(() => {
      purrHeld.current = true
      sceneRef.current?.purrCat(true)
      audioRef.current?.catSound('purr')
      purrTimers.current.loop = window.setInterval(() => audioRef.current?.catSound('purr'), 2100)
      markPetted()
    }, CAT_HOLD_MS)
  }
  const stopPurrHold = useCallback(() => {
    window.clearTimeout(purrTimers.current.wait)
    window.clearInterval(purrTimers.current.loop)
    if (!purrHeld.current) return
    sceneRef.current?.purrCat(false)
    window.setTimeout(() => (purrHeld.current = false), 0)
  }, [])
  useEffect(() => stopPurrHold, [stopPurrHold])
  // Mèo trò chuyện: vừa kéo tay dọc lưng mèo → cú "click" lúc thả tay không tính là 1 lần vuốt
  const catStroke = useRef<{x: number; done: boolean; at: number} | null>(null)
  const onCatMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = catStroke.current
    if (!catTalkRef.current || !s || s.done || Math.abs(e.clientX - s.x) < 24) return
    s.done = true
    s.at = e.timeStamp
    window.clearTimeout(purrTimers.current.wait)
    if (sceneRef.current?.strokeCat()) {
      audioRef.current?.catSound('purr')
      markPetted()
    }
  }
  const onCatClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Chỉ bỏ cú click ngay sau khi vuốt (kéo tay trượt ra ngoài mèo thì không có click → không nuốt
    // mất lần bấm / Enter kế tiếp)
    const s = catStroke.current
    const stroked = !!s?.done && e.timeStamp - s.at < 600
    catStroke.current = null
    if (purrHeld.current || stroked) return
    // Mèo đi vắng: bấm vào mẩu giấy trên gối → đọc lời nhắn
    if (catTrip === 'away' && trip.trip) {
      const left = trip.trip.backAt - tripNow
      const at = new Date(trip.trip.backAt).toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {hour: '2-digit', minute: '2-digit'})
      sayCat(t.trip.away(placeOf(trip.trip.place), left < 3_600_000 ? null : at))
      return
    }
    // Mèo trò chuyện: chạm đúng vùng đầu (40% bên phải, đủ rộng ≥ 44 px) = gãi cằm. Bàn phím
    // (Enter, detail = 0) luôn là vuốt thường
    const r = e.currentTarget.getBoundingClientRect()
    const head = catTalkRef.current && e.detail > 0 && r.width * 0.4 >= 44 && e.clientX - r.left > r.width * 0.6
    petCat(head ? 'head' : 'body')
  }

  // ---------- Cần câu lông vũ (wand.ts) ----------

  // Bày cần câu khi đang ở quầy, cảnh không tạm dừng — kể cả lúc chạy phin (khách vào quán
  // chủ yếu để làm việc, ẩn lúc Focus thì gần như không ai thấy)
  // Phòng vẽ mèo thu nhỏ (spriteScale, Phòng Tết) không có cần câu: cần câu và mèo đuổi tính theo cỡ thật
  const toyAvailable = catToyOn && !groupView && !scenePaused && catTrip === 'home' && !themeById(theme).spriteScale
  const toyOut = toyAvailable && toyIn === theme
  // Màn thấp nằm ngang: lề để né mèo và món dựng cạnh mèo (xem LOW_DOCK_TOP).
  // dockDodge: cho thanh nhạc và thanh Ngắm cảnh (thấp, mèo ở cao hơn mép trên thanh thì khỏi né).
  // plateDodge: cho ô đồng hồ Bàn pha phin (cao không cố định, tới 224px → luôn né khi đủ chỗ)
  const [dockDodge, plateDodge] = useMemo(() => {
    if (!lowView || !catBox || groupView) return [null, null]
    let left = catBox.left
    let right = catBox.left + catBox.width
    let bottom = catBox.top + catBox.height
    // Cạnh mèo: cần câu dựng chờ, hoặc mẩu giấy / ba lô + bưu thiếp lúc mèo đi chơi xa
    for (const b of [toyAvailable ? toyBox : null, catTrip !== 'home' ? tripBox : null]) {
      if (!b) continue
      left = Math.min(left, b.left)
      right = Math.max(right, b.left + b.width)
      bottom = Math.max(bottom, b.top + b.height)
    }
    const roomRight = lowView.w - right - 4 - LOW_DOCK_PAD
    const roomLeft = left - 4 - LOW_DOCK_PAD
    const room = Math.max(roomLeft, roomRight)
    if (room < LOW_DOCK_MIN) return [null, null]
    const dodge = roomRight >= roomLeft ? {paddingLeft: Math.round(right + 4)} : {paddingRight: Math.round(lowView.w - left + 4)}
    return [bottom <= lowView.h - LOW_DOCK_TOP ? null : dodge, room < LOW_PLATE_MIN ? null : dodge]
  }, [lowView, catBox, toyBox, toyAvailable, tripBox, catTrip, groupView])
  // Thanh Ngắm cảnh (rộng tối đa 420px, canh giữa bằng left-1/2) → canh giữa trong phần còn lại sau khi né
  const zenDodge = useMemo(() => {
    if (!dockDodge || !lowView) return undefined
    const from = dockDodge.paddingLeft ?? LOW_DOCK_PAD
    const to = lowView.w - (dockDodge.paddingRight ?? LOW_DOCK_PAD)
    const width = Math.min(420, to - from)
    return {left: Math.round(from + (to - from - width) / 2), width, translate: 'none'}
  }, [dockDodge, lowView])
  useEffect(() => {
    sceneRef.current?.setToyProp(toyAvailable)
  }, [toyAvailable])

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setToySeen(localStorage.getItem(TOY_SEEN_KEY) === '1')
    } catch {
      // Chặn storage → coi như đã thấy, khỏi nhắc mãi
    }
  }, [])

  // Chưa cầm lần nào: nhãn tự hiện (cả điện thoại, nơi không rê chuột được), mèo liếc sang.
  // Đang chạy phin thì chỉ còn sao lấp lánh, khỏi làm khách xao nhãng
  // Mèo trò chuyện: mèo đang nói thì nhãn đợi mèo nói xong (không 2 lời cùng lúc)
  const toyHintOn = entered && !toySeen && toyAvailable && !toyOut && !toyRest && !focusLabel && !(catTalkFlag && catSay) && !ytOpen
  useEffect(() => {
    if (!toyHintOn) return
    const show = window.setTimeout(() => {
      setToyHint(true)
      sceneRef.current?.noticeCat()
    }, TOY_HINT_DELAY_MS)
    const hide = window.setTimeout(() => setToyHint(false), TOY_HINT_DELAY_MS + TOY_HINT_MS)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
      setToyHint(false)
    }
  }, [toyHintOn])

  // Mèo trò chuyện: câu lúc chơi (đặt ở dưới, cần state khai báo sau) — gọi qua ref
  const catEventRef = useRef<(e: string) => void>(() => {})
  const toyRestTimer = useRef(0)
  const toyTipTimer = useRef(0)
  useEffect(() => () => window.clearTimeout(toyTipTimer.current), [])
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.onCatToy = (e) => {
      catEventRef.current(e)
      if (e === 'catch') audioRef.current?.catSound('meow')
      if (e !== 'tired') return
      // Mèo hết sức nhả cần câu: cần câu về chỗ dựng, mèo ngủ bù 20 giây mới chơi tiếp
      setToyIn(null)
      setToyRest(true)
      window.clearTimeout(toyRestTimer.current)
      toyRestTimer.current = window.setTimeout(() => setToyRest(false), TOY_REST_MS)
    }
    return () => {
      scene.onCatToy = undefined
      window.clearTimeout(toyRestTimer.current)
    }
  }, [])

  // Cầm cần câu: tay người xem (chuột / ngón tay) là đầu dây câu, Esc để cất
  useEffect(() => {
    toyOutRef.current = toyOut
    const scene = sceneRef.current
    if (!scene) return
    if (!toyOut) {
      scene.stopToy()
      return
    }
    scene.startToy()
    const move = (e: PointerEvent) => {
      const p = toSceneRef.current(e.clientX, e.clientY)
      scene.moveToy(p.x, p.y)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToyIn(null)
    }
    window.addEventListener('pointermove', move, {passive: true})
    window.addEventListener('pointerdown', move, {passive: true})
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('keydown', key)
    }
  }, [toyOut])

  const toggleToy = () => {
    if (toyRest) return
    if (!toyOut) {
      trackEvent({name: 'Chill Cat Toy'})
      setToySeen(true)
      try {
        localStorage.setItem(TOY_SEEN_KEY, '1')
      } catch {
        // Chặn storage — lần sau lại nhắc, không sao
      }
      setToyTip(true)
      window.clearTimeout(toyTipTimer.current)
      toyTipTimer.current = window.setTimeout(() => setToyTip(false), TOY_TIP_MS)
      // Màn dọc: mèo hay nằm ngoài khung → lia cảnh tới chỗ mèo
      const hit = sceneRef.current?.catHitBox
      if (hit) panTo(hit)
    }
    setToyIn(toyOut ? null : theme)
  }

  // `kind` cho luật nhịp độ (cat-voice.ts), `quiet` = không đọc lên trình đọc màn hình (câu lúc
  // chơi). Mèo trò chuyện bật: bong bóng nằm lâu theo độ dài câu, rê chuột / focus vào mèo thì giữ lại
  const sayCat = useCallback(
    (text: string, {kind = 'reply', quiet = false}: {kind?: VoiceKind; quiet?: boolean} = {}) => {
      catSayTimers.current.forEach(clearTimeout)
      setCatSay({text, show: true, kind})
      setCatAnnounce(quiet ? '' : `${t.room.cat}: ${text}`)
      catVoice.current = logSpoken(catVoice.current, kind, Date.now())
      const talk = catTalkRef.current
      const hide = () => {
        if (talk && catHover.current) {
          catSayTimers.current = [window.setTimeout(hide, 800)]
          return
        }
        setCatSay((c) => (c ? {...c, show: false} : c))
        catSayTimers.current = [
          window.setTimeout(() => {
            setCatSay(null)
            setCatAnnounce('')
            catVoice.current = {...catVoice.current, lastEnd: Date.now()}
          }, 600),
        ]
      }
      catSayTimers.current = [window.setTimeout(hide, talk ? speakMs(text) : CAT_SAY_MS)]
    },
    [t],
  )
  useEffect(() => () => catSayTimers.current.forEach(clearTimeout), [])

  // Người xem báo đã mời cafe → mèo ngẩng lên, kêu, tim bay + nói cảm ơn.
  // Màn nhỏ: khung donate là bottom sheet che mèo → để dành câu nói tới lúc đóng khung.
  const thankCat = useCallback(() => {
    // Đồng xu rơi vào lọ, ly cà phê của người mời hiện trên bàn
    sceneRef.current?.dropCoin()
    setMyCup(true)
    changeNudge((s) => ({...s, gave: Date.now()}))
    petCat()
    if (window.matchMedia('(min-width: 1024px)').matches) sayCat(t.room.catThanks)
    else catSayQueued.current = t.room.catThanks
  }, [petCat, sayCat, t, changeNudge])

  useEffect(() => {
    if (wishOpen || !catSayQueued.current) return
    const text = catSayQueued.current
    catSayQueued.current = null
    // Chờ khung trượt xuống xong
    const id = window.setTimeout(() => sayCat(text), 350)
    return () => clearTimeout(id)
  }, [wishOpen, sayCat])

  // ---------- Khách quen + đồng hồ phin ----------

  // Vào quán (qua màn chào) = 1 dấu cho hôm nay. Khách cũ ghé lần đầu trong ngày thì mèo
  // ngẩng lên chào (lần ghé đầu tiên trong đời thì chưa quen, không chào)
  useEffect(() => {
    if (!entered || !loaded || stamped.current) return
    stamped.current = true
    const before = loadRegular()
    const {regular: next, fresh} = stampToday(before)
    setRegular(next)
    // Mèo trò chuyện: chọn câu chào theo ngữ cảnh (cả khách lần đầu), nói khi quán yên (xem dưới)
    if (catTalkWanted(catTalkOn)) {
      const id = forcedGreeting(window.location.search) ?? pickGreeting(before, new Date(), streakOf(next), loadLastSeen())
      saveLastSeen()
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 1 lần mỗi lần ghé, đọc localStorage
      if (id) setCatGreet({id, streak: Math.max(2, streakOf(next)), at: Date.now()})
      return
    }
    if (!fresh || before.total === 0) return
    const id = window.setTimeout(() => {
      sceneRef.current?.noticeCat()
      sayCat(t.room.catBack(streakOf(next)))
    }, CAT_GREET_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [entered, loaded, sayCat, t, catTalkOn])

  // ---------- Kệ sưu tầm ----------

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (shelfOn) setShelf(loadShelf())
  }, [shelfOn])

  // Món đang bày → vẽ lên kệ của phòng, tính lại vùng bấm
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setShelf(shelfOn ? shelf.shown : [])
    fitRef.current()
    scene.frame(performance.now())
  }, [shelf, shelfOn, theme])

  // ---------- Mèo đi chơi xa (trip.ts) ----------

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('trip')
    /* eslint-disable react-hooks/set-state-in-effect -- đọc URL sau khi hydrate */
    setTripFlag(param ? param !== '0' : tripOn)
    // Thử lời mời lúc nghe nhạc, khỏi đợi 15 phút
    if (param === 'listen') setStayed(true)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [tripOn])

  // Nạp chuyến đi, đếm giờ mèo về (30 giây một lần), nghe tab khác tiễn / nhận
  useEffect(() => {
    if (!tripActive) return
    let s = loadTrip()
    if (new URLSearchParams(window.location.search).get('trip') === 'back') s = forceBack(s, 'hue', 'afternoon')
    /* eslint-disable react-hooks/set-state-in-effect */
    setTrip(s)
    setTripNow(Date.now())
    /* eslint-enable react-hooks/set-state-in-effect */
    const tick = window.setInterval(() => setTripNow(Date.now()), 30_000)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'chill:trip') return
      setTrip(loadTrip())
      setTripNow(Date.now())
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.clearInterval(tick)
      window.removeEventListener('storage', onStorage)
    }
  }, [tripActive])

  // Cảnh vẽ gối + mẩu giấy (vắng) hoặc ba lô + bưu thiếp (về), tính lại vùng bấm
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.setTrip(catTrip)
    fitRef.current()
    scene.frame(performance.now())
  }, [catTrip, theme])

  // Nơi khách đã ngồi → mèo ưu tiên rủ đi nơi khác
  useEffect(() => {
    if (tripActive && entered && dest?.id) markPlaceSeen(dest.id)
  }, [tripActive, entered, dest?.id])

  // Mèo về: chào khách một lần trong lần ghé này
  const tripGreeted = useRef(false)
  const tripBackPlace = catTrip === 'back' ? trip.trip?.place : undefined
  // Tự gọn khi pha: đang pha thì đợi tới giờ nghỉ mới chào (lượt nói duy nhất của lần nghỉ đó)
  useEffect(() => {
    if (!tripBackPlace || !entered || tripGreeted.current || tidyHold) return
    const id = window.setTimeout(() => {
      tripGreeted.current = true
      sceneRef.current?.noticeCat()
      sayCat(t.trip.backHello(placeOf(tripBackPlace)))
      if (breakTalk) trackEvent({name: 'Chill Focus Tidy', props: {action: 'deliver', kind: 'trip'}})
      takeBreakTurn()
    }, breakTalk ? 0 : CAT_GREET_DELAY_MS * 2)
    return () => window.clearTimeout(id)
  }, [tripBackPlace, entered, sayCat, t, placeOf, tidyHold, breakTalk, takeBreakTurn])

  const sendCat = useCallback(
    (place: string, from: 'phin' | 'listen') => {
      const phins = todayOf(regular).phins
      setTrip((s) => sendTrip(s, place, time, phins))
      setTripNow(Date.now())
      setListenOffer(null)
      setListenSent(from === 'listen')
      trackEvent({name: 'Chill Trip', props: {action: 'send', place, from}})
      if (phins > 0) cohortHit('trip')
      else cohortHit('trip', 'tripListen')
    },
    [time, regular],
  )

  const declineCat = useCallback((place: string, from: 'phin' | 'listen') => {
    trackEvent({name: 'Chill Trip', props: {action: 'later', place, from}})
    setTrip((s) => declineTrip(s))
    setTripOffer(null)
    setListenOffer(null)
  }, [])

  // Ngồi đủ 15 phút mà hôm nay chưa đi, chưa từ chối → mời trên thanh nhạc. Đang pha / nghỉ phin thì
  // thôi: tổng kết phin có lời mời riêng (khách bỏ qua lời đó thì dải này mời lại đúng nơi ấy)
  useEffect(() => {
    if (!stayed || !tripActive || !tripNow || focusLabel !== null || listenOffer) return
    if (!canOffer(trip, 0, 0, new Date(tripNow))) return
    const place = tripOffer ?? pickPlace(trip, destinations.map((d) => d.id), dest?.id, loadSeen())
    if (!place) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chốt nơi đến 1 lần, không đổi theo từng lượt render
    setListenOffer(place)
  }, [stayed, tripActive, tripNow, focusLabel, listenOffer, trip, tripOffer, destinations, dest?.id])
  // Lời báo giờ về tự ẩn
  useEffect(() => {
    if (!listenSent) return
    const id = window.setTimeout(() => setListenSent(false), TRIP_SENT_MS)
    return () => window.clearTimeout(id)
  }, [listenSent])

  // Bấm bưu thiếp trên bậu: nhận bưu thiếp (+ món kệ của nơi đó nếu chưa có), mở ra xem
  const openTripCard = () => {
    const tr = trip.trip
    if (!tr) return
    const item = shelfOn ? souvenirFor(tr.place, shelf) : null
    if (item) setShelf(addItem(shelf, item.id, new Date(), {place: tr.place, time: tr.time}))
    const hours = Math.max(0, Math.round((Date.now() - tr.backAt) / 3_600_000))
    const next = collectTrip(trip, item?.id ?? null)
    setTrip(next)
    setPostcard({card: next.cards[next.cards.length - 1], fresh: true})
    trackEvent({name: 'Chill Trip', props: {action: 'collect', place: tr.place, hours}})
    cohortHit('card')
  }

  const closePostcard = useCallback(() => setPostcard(null), [])


  // Lời mời làm quen (guide.ts): những món khách đã thử — khai báo sớm vì mở kệ cũng tính
  const [guideTried, setGuideTried] = useState<GuideStep[]>([])
  const markTried = useCallback((step: GuideStep) => {
    setGuideTried((tried) => {
      if (tried.includes(step)) return tried
      const next = [...tried, step]
      saveTried(next)
      return next
    })
  }, [])

  const openShelf = useCallback(
    (id?: string) => {
      setShelfPick(id ?? null)
      setShelfOpen(true)
      markTried('shelf')
      trackEvent({name: 'Chill Shelf', props: {action: 'open'}})
    },
    [markTried],
  )

  // ---------- Thử thách chung "Cả quán cùng pha phin" (/api/chill-quest) ----------
  // Mã máy riêng cho thử thách, phin đã góp và phiếu đã bỏ của mùa hiện tại — chỉ lưu trên máy
  const [quest, setQuest] = useState<QuestState | null>(null)
  const [questMine, setQuestMine] = useState(0)
  const [questVote, setQuestVote] = useState<string | null>(null)
  const [questJust, setQuestJust] = useState(false)
  const [questVoteErr, setQuestVoteErr] = useState<'voted' | 'retry' | null>(null)
  const questUid = useCallback(() => {
    try {
      let uid = localStorage.getItem(QUEST_UID_KEY)
      if (!uid || !/^[a-z0-9]{12,32}$/i.test(uid)) {
        uid = crypto.randomUUID().replace(/-/g, '').slice(0, 20)
        localStorage.setItem(QUEST_UID_KEY, uid)
      }
      return uid
    } catch {
      return null
    }
  }, [])
  const questPost = useCallback(
    async (payload: Record<string, string>) => {
      const uid = questUid()
      if (!uid) return null
      try {
        const res = await fetch('/api/chill-quest', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...payload, uid}), keepalive: true})
        return res.ok ? ((await res.json()) as {ok?: boolean; counted?: boolean; mine?: number; state?: QuestState; voted?: string; code?: string}) : null
      } catch {
        return null
      }
    },
    [questUid],
  )
  useEffect(() => {
    if (!questOn) return
    fetch('/api/chill-quest')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: QuestState | {open: false} | null) => {
        if (!data || !data.open) return
        setQuest(data)
        const mine = readJson<{season?: string; n?: number}>(QUEST_MINE_KEY)
        setQuestMine(mine?.season === data.season ? Number(mine.n) || 0 : 0)
        const vote = readJson<{season?: string; option?: string}>(QUEST_VOTE_KEY)
        setQuestVote(vote?.season === data.season && vote.option ? vote.option : null)
      })
      .catch(() => {})
  }, [questOn])
  const onQuestStart = useCallback(() => {
    setQuestJust(false)
    if (quest) void questPost({action: 'start'})
  }, [quest, questPost])
  const onQuestDone = useCallback(async () => {
    if (!quest) return
    const res = await questPost({action: 'done', name: loadMe().name})
    if (!res?.counted || !res.state) return
    setQuest(res.state)
    setQuestJust(true)
    setQuestMine((n) => {
      const mine = res.mine ?? n + 1
      writeJson(QUEST_MINE_KEY, {season: res.state!.season, n: mine})
      return mine
    })
  }, [quest, questPost])
  // Đổi tên ở đâu trong quán thì bảng góp phin cũng đổi (chỉ khi máy này đã góp phin)
  useEffect(() => {
    if (!quest || questMine <= 0) return
    return onMeChange((me) => void questPost({action: 'name', name: me.name}))
  }, [quest, questMine, questPost])
  const onQuestVote = useCallback(
    async (option: string) => {
      if (!quest) return
      setQuestVoteErr(null)
      const res = await questPost({action: 'vote', option})
      if (res?.ok && res.voted) {
        setQuestVote(res.voted)
        writeJson(QUEST_VOTE_KEY, {season: quest.season, option: res.voted})
        trackEvent({name: 'Chill Quest', props: {action: 'vote', option}})
      } else setQuestVoteErr(res?.code === 'voted' || res?.code === 'ip' ? 'voted' : 'retry')
    },
    [quest, questPost],
  )

  const primeAudio = useCallback(() => audioRef.current?.prime(), [])
  const destId = dest?.id
  const onFocusDone = useCallback((minutes: number) => {
    audioRef.current?.chime()
    lastPhinFull.current = minutes >= MIN_FULL_PHIN
    const away = catTrip === 'away'
    setTripOffer(null)
    if (!away) {
      sceneRef.current?.noticeCat()
      sayCat(t.room.catPhin)
    }
    // Phin ngắn (độ dài tuỳ chỉnh) chỉ cộng phút: không quà kệ, không thử thách, không treo cây
    if (brewNotifyOn.current) notifyBrew(t.brew.notifyDone(minutes), t.brew.notifyDoneBody)
    if (minutes < MIN_FULL_PHIN) {
      setRegular((r) => addMinutes(r, minutes))
      setGift(null)
      return
    }
    setRegular((r) => addPhin(r, minutes))
    cohortHit('phin')
    setBookNudge(true)
    void onQuestDone()
    // Mùa: tuyết rơi 20 giây đúng lúc nghỉ, treo thêm một món lên cây
    if (seasonOn && seasonId && season?.pack === 'noel') {
      if (season.layers.snow) sceneRef.current?.celebrateNoel()
      if (season.layers.tree && treeCount < TREE_MAX) {
        const n = treeCount + 1
        sceneRef.current?.setNoelTree(n, true)
        setTreeCount(n)
        saveTree(seasonId, n)
        trackEvent({name: 'Chill Season', props: {season: seasonId, action: 'tree'}})
      }
    }
    // Tết: Mướp treo một bao lì xì lên cây mai ở quê (thấy ở Phòng Tết)
    if (seasonOn && seasonId && season?.pack === 'tet' && season.layers.lixi && treeCount < TREE_MAX) {
      const n = treeCount + 1
      sceneRef.current?.setTetLixi(n, true)
      setTreeCount(n)
      saveTree(seasonId, n)
      if (rooms.some((r) => r.id === 'tet')) sayCat(t.room.lixiHung(theme === 'tet'))
      trackEvent({name: 'Chill Season', props: {season: seasonId, action: 'lixi'}})
    }
    // Đủ phin trong ngày → mời tiễn mèo đi chơi xa (hiện trong tổng kết phin)
    if (tripActive && canOffer(trip, todayOf(regular).phins + 1, tripPhins)) {
      const place = pickPlace(trip, destinations.map((d) => d.id), destId, loadSeen())
      if (place) {
        setTripOffer(place)
        trackEvent({name: 'Chill Trip', props: {action: 'offer', place, from: 'phin'}})
      }
    }
    // Mèo đi vắng thì không có món kệ — về sẽ mang quà bù
    if (!shelfOn || away) return
    // Mèo mang ra 1 món cho kệ (nếu tới lượt) — hiện trong bảng tổng kết phin
    const item = pickGift(shelf, {phins: regular.phins + 1, place: destId, weather, time, season: seasonOn && season?.layers.shelf ? season.pack : undefined})
    if (!item) return
    if (!shelf.owned.length) sayCat(t.shelf.firstGift)
    setShelf(addItem(shelf, item.id, new Date(), {place: destId, weather, time, phin: regular.phins + 1}))
    setGift(item.id)
    trackEvent({name: 'Chill Shelf', props: {action: 'gift'}})
  }, [sayCat, t, shelfOn, shelf, regular, destId, weather, time, onQuestDone, seasonOn, seasonId, season, treeCount, catTrip, tripActive, trip, tripPhins, destinations, rooms, theme])

  // Hết giờ nghỉ giữa 2 phin: chuông khác + mèo gọi pha tiếp (không tính gì thêm)
  const onBreakDone = useCallback(() => {
    audioRef.current?.breakChime()
    if (brewNotifyOn.current) notifyBrew(t.brew.notifyBreak, t.brew.notifyBreakBody)
    sceneRef.current?.noticeCat()
    sayCat(t.room.catBreak)
  }, [sayCat, t])

  // ---------- Cuốn sổ "Việc hôm nay" ----------
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBookSeen(localStorage.getItem(BOOK_SEEN_KEY) === '1')
    } catch {
      // Chặn storage → coi như đã thấy, không lấp lánh mãi
    }
  }, [])

  useEffect(() => {
    if (!entered || bookSeen || !lay.hints) return
    const show = window.setTimeout(() => setBookTip(true), BOOK_TIP_DELAY_MS)
    const hide = window.setTimeout(() => setBookTip(false), BOOK_TIP_DELAY_MS + BOOK_TIP_MS)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [entered, bookSeen, lay.hints])

  const openTodayBook = useCallback(() => {
    setTodayOpen(true)
    setBookTip(false)
    setBookNudge(false)
    setBookSeen(true)
    try {
      localStorage.setItem(BOOK_SEEN_KEY, '1')
    } catch {
      // Chặn storage — lần sau lấp lánh lại, không sao
    }
    trackEvent({name: 'Chill Todo', props: {action: 'book'}})
  }, [])
  const closeTodayBook = useCallback(() => setTodayOpen(false), [])

  // ---------- Điểm đến ----------

  const travelRef = useRef(0)

  const goTo = useCallback((i: number) => {
    setDestIndex((i + destinations.length) % destinations.length)
    travelRef.current = 0
    setTravelElapsed(0)
  }, [destinations.length])

  // Nút "Ghé … ngay" trên bưu thiếp (Mèo đi chơi xa)
  const visitTripPlace = (place: string) => {
    const i = destinations.findIndex((d) => d.id === place)
    setPostcard(null)
    if (i < 0) return
    setShelfOpen(false)
    if (destinations[i].id !== dest?.id) {
      trackEvent({name: 'Chill Trip', props: {action: 'visit-place', place}})
      goTo(i)
    }
  }

  // Tự chuyển ga: đếm từng giây, đủ N phút thì sang điểm đến tiếp theo
  useEffect(() => {
    if (!travel) return
    const id = setInterval(() => {
      travelRef.current += 1
      if (travelRef.current >= travel * 60) {
        travelRef.current = 0
        setDestIndex((d) => (d + 1) % destinations.length)
      }
      setTravelElapsed(travelRef.current)
    }, 1000)
    return () => clearInterval(id)
  }, [travel, destinations.length])

  // Mốc thời gian ngồi ở từng cảnh (event Chill Stay), cộng dồn theo cảnh trong 1 lần mở
  // trang. Chỉ tính khi khách tự ở lại: chuyển ga tắt, tab đang hiện, nhìn thấy phố
  // (bàn nhóm tường gạch che phố). Đồng hồ thật như Chill Listen, máy ngủ tối đa ~1 phút
  const stayMs = useRef(new Map<string, number>())
  const stayMark = useRef(new Map<string, number>())
  const staying = entered && !travel && (!groupView || groupWall === 'glass')
  useEffect(() => {
    if (!staying) return
    const place = dest.id
    let last = Date.now()
    const tick = () => {
      const now = Date.now()
      if (document.visibilityState === 'visible') {
        stayMs.current.set(place, (stayMs.current.get(place) ?? 0) + Math.min(now - last, 65_000))
      }
      last = now
      const mark = stayMark.current.get(place) ?? 0
      const minutes = STAY_MINUTES[mark]
      if (minutes && (stayMs.current.get(place) ?? 0) >= minutes * 60_000) {
        stayMark.current.set(place, mark + 1)
        trackEvent({name: 'Chill Stay', props: {place, minutes}})
      }
    }
    const id = setInterval(tick, 5000)
    return () => {
      clearInterval(id)
      tick()
    }
  }, [staying, dest.id])

  useEffect(() => {
    sceneRef.current?.setMusic(playing)
  }, [playing])

  useEffect(() => {
    const audio = new ChillAudio()
    audioRef.current = audio
    return () => audio.destroy()
  }, [])

  // Phố đường tàu: tải sẵn file còi + tiếng tàu để chuyến đầu đã có tiếng thật
  useEffect(() => {
    if (dest.scenery === 'railway') audioRef.current?.preloadTrain()
    // Phòng Tết (nhà sàn bên sông): tiếng sông nước thay tiếng phố
    audioRef.current?.setOldtown(dest.scenery === 'oldtown' || theme === 'tet')
  }, [dest.scenery, theme])

  useEffect(() => {
    // Vào / ra giờ nghỉ thì nhạc nhỏ dần; khách kéo thanh thì theo tay ngay
    const byHand = lastVolume.current !== volume
    lastVolume.current = volume
    audioRef.current?.setVolume(effectiveVolume, byHand ? 0.05 : 0.8)
  }, [volume, effectiveVolume])

  useEffect(() => {
    audioRef.current?.setAmbience(ambience, AMBIENCE_FOR[ambWeather].kind)
  }, [ambience, ambWeather])

  useEffect(() => {
    audioRef.current?.setMix(effectiveMix)
  }, [effectiveMix])

  // Giờ địa phương của điểm đến
  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: dest.timeZone,
      }).format(new Date())
    const tick = () => setClock(format())
    tick()
    const id = setInterval(tick, 15000)
    return () => clearInterval(id)
  }, [dest.timeZone])

  // ---------- Điều khiển nhạc ----------

  // Hẹn giờ tắt nhạc: nút trăng cạnh Cài đặt, chọn 15/30/60/90 phút. 60 giây cuối nhạc + tiếng
  // nền nhỏ dần (lên lịch trên Web Audio nên tab chạy nền vẫn đúng giờ), hết giờ thì dừng nhạc
  // và im hẳn tới khi bấm phát lại (`slept`). Lần đầu vào trạm Night & Sleep tự mở bảng chọn
  const [sleepFlag, setSleepFlag] = useState(false)
  const [sleepEnd, setSleepEnd] = useState<number | null>(null)
  const [sleepLeft, setSleepLeft] = useState(0)
  const [sleepOpen, setSleepOpen] = useState(false)
  const slept = useRef(false)
  const [sleepSeen, setSleepSeen] = useState(true)
  const [sleepNudge, setSleepNudge] = useState(false)
  const [sleepNudgeHover, setSleepNudgeHover] = useState(false)
  // Giờ tắt nhạc dạng 23:40 — tính lúc bấm chọn để render không phải đọc đồng hồ
  const [sleepEndLabel, setSleepEndLabel] = useState('')
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
      setSleepSeen(localStorage.getItem(SLEEP_SEEN_KEY) === '1')
    } catch {}
  }, [])
  const openSleep = () => {
    setSleepOpen(true)
    setSleepNudge(false)
    setSleepSeen(true)
    try {
      localStorage.setItem(SLEEP_SEEN_KEY, '1')
    } catch {}
  }
  // Thẻ gợi ý lúc trời tối: đếm từ lúc bắt đầu phát liền mạch (hoặc lúc cảnh chuyển sang Đêm),
  // nửa phút xem 1 lần đã đủ lâu + trời tối chưa
  useEffect(() => {
    if (!sleepFlag || !playing || sleepEnd !== null) return
    const since = Date.now()
    const id = window.setInterval(() => {
      const now = new Date()
      const h = now.getHours()
      // Cảnh tự sang Tối từ 18 giờ thì chưa tính là khuya, đợi 21 giờ. Khách tự chọn Tối thì tính
      const dark = (time === 'night' && !timeFollows) || h >= 21 || h < 4
      // Tự gọn khi pha: đang pha thì thanh nhạc ẩn, nhắc lúc này là phí lượt của đêm nay
      if (now.getTime() - since < SLEEP_NUDGE_AFTER_MS || !dark || tidyNowRef.current) return
      // "Tối nay" kéo tới 4 giờ sáng
      const night = new Date(now.getTime() - 4 * 3_600_000).toDateString()
      try {
        if (localStorage.getItem(SLEEP_NUDGE_KEY) === night) return
        localStorage.setItem(SLEEP_NUDGE_KEY, night)
      } catch {}
      window.clearInterval(id)
      setSleepNudge(true)
    }, 30_000)
    return () => window.clearInterval(id)
  }, [sleepFlag, playing, sleepEnd, time, timeFollows])
  useEffect(() => {
    if (!sleepNudge || sleepNudgeHover) return
    const id = window.setTimeout(() => setSleepNudge(false), SLEEP_NUDGE_MS)
    return () => window.clearTimeout(id)
  }, [sleepNudge, sleepNudgeHover])
  // Điện thoại chật: nút trăng chỉ hiện khi đang nghe trạm Night & Sleep hoặc đang hẹn giờ,
  // và lúc đó nhường chỗ nút "bài trước" cho tên bài
  const sleepOnPhone = playingStation === 'night' || sleepEnd !== null || sleepOpen || sleepNudge
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('sleep')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setSleepFlag(param ? param === '1' : sleepTimerOn)
  }, [sleepTimerOn])
  // AudioContext chỉ có sau lần phát đầu → lên lịch lại khi bắt đầu phát
  useEffect(() => {
    if (sleepEnd === null || !started) return
    const left = (sleepEnd - Date.now()) / 1000
    audioRef.current?.sleep(left - SLEEP_FADE_S, Math.min(SLEEP_FADE_S, Math.max(left, 0)))
  }, [sleepEnd, started])
  useEffect(() => {
    if (sleepEnd === null) return
    const id = window.setInterval(() => {
      const left = sleepEnd - Date.now()
      if (left > 0) return setSleepLeft(Math.ceil(left / 60_000))
      audioRef.current?.pause()
      setPlaying(false)
      slept.current = true
      setSleepEnd(null)
    }, 1000)
    return () => window.clearInterval(id)
  }, [sleepEnd])
  // `at` = giờ bấm (ms), lấy từ sự kiện bấm để render không gọi Date.now()
  const startSleep = (minutes: number, at: number) => {
    const end = new Date(at + minutes * 60_000)
    setSleepEnd(end.getTime())
    setSleepEndLabel(`${end.getHours()}:${String(end.getMinutes()).padStart(2, '0')}`)
    setSleepLeft(minutes)
    setSleepOpen(false)
    setSleepNudge(false)
    setSleepSeen(true)
    try {
      localStorage.setItem(SLEEP_SEEN_KEY, '1')
    } catch {}
    trackEvent({name: 'Chill Sleep Timer', props: {minutes}})
  }
  const cancelSleep = () => {
    setSleepEnd(null)
    setSleepOpen(false)
    audioRef.current?.wake()
  }
  // Hết giờ rồi bấm phát lại → mở lại tiếng
  const wakeIfSlept = (audio: ChillAudio) => {
    if (!slept.current) return
    slept.current = false
    audio.wake()
  }

  // Lần phát đầu có ra tiếng thật không (Chill Sound). Trước đây play() lỗi thì bị bỏ qua: nút vẫn
  // hiện "đang phát" mà quán im lặng. Giờ không ra tiếng thì dừng lại để nút phát hiện cho khách bấm
  // lại (cú bấm đó mở được tiếng). AbortError = khách đổi bài trước khi bài cũ kịp phát → chờ lần sau
  const soundTry = useRef(0)
  const watchFirstSound = (audio: ChillAudio, started: Promise<void> | null) => {
    const attempt = ++soundTry.current
    const t0 = performance.now()
    const report = (result: 'ok' | 'blocked' | 'muted' | 'error') => {
      if (attempt !== soundTry.current || soundRef.current !== 'none') return
      soundRef.current = result === 'ok' ? 'ok' : 'failed'
      trackEvent({name: 'Chill Sound', props: result === 'ok' ? {result, sec: secBucket((performance.now() - t0) / 1000, [1, 3, 6, 10])} : {result}})
      if (result !== 'ok') {
        audio.pause()
        setPlaying(false)
      }
    }
    // Phần tử đã phát nhưng tiếng đi qua AudioContext: context vừa tạo có thể cần một nhịp để chạy
    const checkContext = () => {
      if (audio.contextRunning) return report('ok')
      window.setTimeout(() => report(audio.contextRunning ? 'ok' : 'muted'), 1000)
    }
    if (!started) return checkContext()
    started.then(checkContext, (err: unknown) => {
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'AbortError') return
      report(name === 'NotAllowedError' ? 'blocked' : 'error')
    })
  }

  // crossfade: bài đang phát nhỏ dần, bài mới to dần (chuyển bài tự động / đổi trạm)
  const playAt = useCallback((i: number, crossfade = false) => {
    const audio = audioRef.current
    if (!audio) return
    wakeIfSlept(audio)
    const next = tracks[i]
    const started = audio.play(next, crossfade)
    if (soundRef.current === 'none') watchFirstSound(audio, started)
    setIndex(i)
    setStarted(true)
    setPlaying(true)
    setPosition(0)
    setDuration(next.duration)
    const again = markPlayed(next.id)
    trackEvent({name: 'Chill Play', props: again === null ? {track: next.id} : {track: next.id, again}})
    if (!startTracked.current) {
      startTracked.current = true
      trackEvent({name: 'Chill Start', props: {from: startFrom.current}})
    }
  }, [tracks])

  // Bài kế tiếp trong CÙNG trạm (vòng lại đầu trạm khi hết)
  const nextIndex = useCallback(
    (from: number) => {
      const list = queueIdx.includes(from) ? queueIdx : (az.get(stationOf(tracks[from])) ?? [])
      if (list.length < 2) return list[0] ?? from
      return list[(list.indexOf(from) + 1) % list.length]
    },
    [az, tracks, queueIdx]
  )

  // Bài tự hết thì sang bài tiếp, không tính là bỏ qua
  // Lặp 1 bài: hết bài thì phát lại chính nó (bấm "bài tiếp" vẫn sang bài khác)
  const loopOne = favFlag && repeatOne
  const nextAuto = useCallback(() => playAt(loopOne ? index : nextIndex(index)), [index, nextIndex, playAt, loopOne])
  const next = useCallback(() => {
    // Khách bỏ qua sớm 1 bài quán chọn → lần sau ít gợi ý bài đó hơn
    const audio = audioRef.current
    if (queueOn && queue?.key.startsWith('suggest:') && audio && started && audio.position() < 30) addSkip(tracks[index].id)
    playAt(nextIndex(index))
  }, [index, nextIndex, playAt, queueOn, queue, started, tracks])
  // Khách tự chọn 1 bài ngoài hàng đợi → thôi hàng đợi, về nghe theo trạm
  const pickTrack = useCallback(
    (i: number) => {
      if (queue && !queueIdx.includes(i)) applyQueue(null)
      playAt(i)
    },
    [queue, queueIdx, applyQueue, playAt]
  )
  // Bài của tôi: bấm một bài trong tab "Của tôi" → nghe cả bộ theo thứ tự trong tab (hàng đợi "fav").
  // Bấm bài ở tab trạm → thôi bộ "Của tôi", về nghe theo trạm như thường
  const pickRow = (i: number) => {
    // Bấm một kết quả tìm: phát bài đó rồi nghe tiếp trong trạm của nó. Xoá chữ tìm là thấy đúng trạm ấy
    if (searching) {
      setMineTab(false)
      setNewOnly(false)
      setStation(stationOf(tracks[i]))
      if (queue?.key === 'fav' || queue?.key.startsWith('new:')) applyQueue(null)
      playAt(i)
      return
    }
    // Đang lọc bài mới: nghe hết các bài mới rồi đi tiếp cả trạm, để trạm có 2–3 bài mới không lặp mãi
    if (showNew) {
      const fresh = shownList.map(({tr}) => tr.id)
      const rest = stationList.filter(({tr}) => !tr.isNew).map(({tr}) => tr.id)
      applyQueue({key: `new:${station}`, label: `${stationNameOf(station, lang, 'short')} · ${t.room.newTrack}`, ids: [...fresh, ...rest]})
      playAt(i)
      return
    }
    if (showMine) {
      const fresh = queue?.key !== 'fav' || !queueOn
      applyQueue({key: 'fav', label: t.room.favLabel, ids: favIds})
      playAt(i)
      if (fresh) trackEvent({name: 'Chill Fav', props: {action: 'play', count: favIds.length}})
      return
    }
    if (queue?.key === 'fav' || queue?.key.startsWith('new:')) applyQueue(null)
    playAt(i)
  }
  const toggleFavId = (id: string, from: 'list' | 'bar') => {
    const adding = !Object.hasOwn(favs, id)
    const next = toggleFav(favs, id)
    setFavs(next)
    saveFavs(next)
    if (adding && pixelFlag && favIds.length === 0) setMineReveal((n) => n + 1)
    // Đang nghe bộ "Của tôi": bài mới thả tim vào đầu bộ (giống thứ tự trong tab)
    if (adding && queue?.key === 'fav') applyQueue({...queue, ids: [id, ...queue.ids.filter((x) => x !== id)]})
    // Bỏ tim bài cuối cùng → tab "Của tôi" biến mất, về tab trạm
    if (!adding && Object.keys(next).length === 0) setMineTab(false)
    trackEvent({name: 'Chill Fav', props: {action: adding ? 'add' : 'remove', from, count: Object.keys(next).length}})
  }
  // Bỏ tim lúc đang nghe bộ "Của tôi": bài khác rời bộ ngay, bài đang phát thì phát hết rồi mới rời
  useEffect(() => {
    if (!favFlag || !favsLoaded || queue?.key !== 'fav') return
    const keep = queue.ids.filter((id) => Object.hasOwn(favs, id) || id === track.id)
    if (keep.length === queue.ids.length) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- giữ hàng đợi khớp bài đã thả tim
    applyQueue(keep.length ? {...queue, ids: keep} : null)
  }, [favFlag, favsLoaded, favs, queue, track.id, applyQueue])
  useEffect(() => {
    if (brewFlag && started) pushRecent(track.id)
  }, [brewFlag, started, track.id])
  // Bắt đầu phin: phát bộ nhạc đã chọn. Vẫn đang nghe đúng bộ đó thì đi tiếp, không đổi bài
  const onBrewBegin = useCallback(
    (manual: boolean, minutes: number) => {
      const {source, prefs, suggestion, byId} = brewMusicApi
      if (manual && prefs.mix !== 'scene') audioRef.current?.setMix(MIX_PRESETS[prefs.mix], true)
      trackEvent({name: 'Chill Focus', props: {action: 'music-start', music: source, ...(source === 'suggest' ? {mood: prefs.mood} : {})}})
      if (source === 'current') {
        // "Nhạc đang nghe" mà nhạc chưa phát / đang dừng (vd khách quen vào thẳng quán, chưa bấm
        // "Bật nhạc lên") → bấm bắt đầu phin là phát tiếp bài đang chờ, kể cả bộ "Bài của tôi"
        const audio = audioRef.current
        if (manual && !playing && audio) {
          if (!started) playAt(index)
          else {
            wakeIfSlept(audio)
            audio.resume()
            setPlaying(true)
          }
        }
        return
      }
      const key = source === 'suggest' ? `suggest:${prefs.mood}` : `list:${prefs.active}`
      if (queue?.key === key && queueOn && playing) {
        if (source !== 'suggest') return
        const rest = queue.ids.slice(queue.ids.indexOf(track.id))
        if (totalSeconds(rest, byId) >= minutes * 60) return
        const more = suggestQueue({tracks, mood: prefs.mood, minutes, exclude: queue.ids, recent: loadRecent(), skips: loadSkips(), time, weather})
        applyQueue({...queue, ids: [...queue.ids, ...more]})
        return
      }
      const ids = (source === 'suggest' ? suggestion : prefs.lists[prefs.active].ids).filter((id) => byId.has(id))
      if (!ids.length) return
      const list = prefs.lists[prefs.active]
      applyQueue({key, label: source === 'suggest' ? t.brew.queueLabel(t.brew.moods[prefs.mood]) : list.name, ids})
      if (manual) playAt(tracks.findIndex((tr) => tr.id === ids[0]), playing)
    },
    [brewMusicApi, queue, queueOn, playing, started, index, track.id, tracks, time, weather, applyQueue, playAt, t]
  )
  // Đổi bộ khác lúc đang pha: bài đang phát chạy nốt, các bài sau đổi hết
  const rerollPlaying = useCallback(() => {
    if (!queue || !queueOn) return
    const {prefs, minutes} = brewMusicApi
    const more = suggestQueue({tracks, mood: prefs.mood, minutes, exclude: queue.ids, recent: loadRecent(), skips: loadSkips(), time, weather})
    applyQueue({...queue, ids: [track.id, ...more.filter((id) => id !== track.id)]})
    trackEvent({name: 'Chill Focus', props: {action: 'music-reroll'}})
  }, [queue, queueOn, brewMusicApi, tracks, time, weather, track.id, applyQueue])
  const nextSmooth = useCallback(() => playAt(loopOne ? index : nextIndex(index), true), [index, nextIndex, playAt, loopOne])

  const prev = useCallback(() => {
    const audio = audioRef.current
    if (audio && started && audio.position() > 3) {
      audio.seek(0)
      setPosition(0)
      return
    }
    const list = queueOn ? queueIdx : (az.get(stationOf(tracks[index])) ?? [])
    const pos = list.indexOf(index)
    playAt(list[(pos - 1 + list.length) % list.length])
  }, [index, playAt, started, tracks, queueOn, queueIdx, az])

  // Đổi tab trạm chỉ đổi danh sách đang xem; bài đang phát / tạm dừng vẫn giữ nguyên. Chưa
  // phát bài nào thì bài đầu của trạm thành bài chờ, bấm Play là nghe trạm đó
  // Bấm tab trạm: rời tab "Của tôi" (nếu đang mở) rồi đổi trạm như thường
  const pickStation = (id: StationId) => {
    setMineTab(false)
    changeStation(id)
  }
  const changeStation = (id: StationId) => {
    if (id === station) return
    setStation(id)
    setNewOnly(false)
    if (id === 'night' && sleepFlag && sleepEnd === null) {
      try {
        if (!localStorage.getItem(SLEEP_HINT_KEY)) {
          localStorage.setItem(SLEEP_HINT_KEY, '1')
          openSleep()
        }
      } catch {}
    }
    if (started) return
    const first = tracks.findIndex((t) => stationOf(t) === id)
    if (first < 0) return
    setIndex(first)
    setPosition(0)
    setDuration(tracks[first].duration)
  }

  // Nút chính của banner: tin về trạm nhạc thì chuyển trạm và phát luôn bài đầu, tin khác như "Thử ngay"
  const tryBanner = () => {
    const action = bannerUpdate?.action
    setBannerOn(false)
    if (!action) return
    trackEvent({name: 'Chill Update Banner', props: {act: 'try', action}})
    const [kind, id] = action.split(':')
    const first = kind === 'station' ? tracks.findIndex((tr) => stationOf(tr) === id) : -1
    if (first < 0) return runAction(action)
    setMineTab(false)
    setStation(id as StationId)
    if (!started) startFrom.current = 'banner'
    playAt(first)
  }

  // Nút "Thử ngay" trong nhật ký: đưa người xem tới đúng tính năng
  const runAction = (action: string) => {
    setUpdatesOpen(false)
    trackEvent({name: 'Chill Update Try', props: {action}})
    const [kind, id] = action.split(':')
    if (kind === 'room' && rooms.some((t) => t.id === id)) {
      setTheme(id as ThemeId)
      setPanelTab('scene')
    } else if (kind === 'station' && STATIONS.some((st) => st.id === id)) {
      changeStation(id as StationId)
      setPanelTab('music')
    }
    else if (kind === 'board') openBoard()
    else if (kind === 'wishlist') {
      setChatOpen(false)
      setWishOpen(true)
    } else if (kind === 'settings') {
      setChatOpen(false)
      setPanelOpen(true)
    } else if (kind === 'chat') setChatOpen(true)
    else if (kind === 'zen' && !zen) toggleZen()
    else if (kind === 'sleep' && sleepFlag) {
      // Nút trăng nằm trên thanh nhạc → tắt Ngắm cảnh; có trạm Night & Sleep thì chuyển sang luôn
      if (zen) toggleZen()
      if (tracks.some((tr) => stationOf(tr) === 'night')) changeStation('night')
      openSleep()
    }
    else if (kind === 'mini' && canMini && !miniOpen) openMini('update')
    else if (kind === 'phin') {
      // Ngắm cảnh giấu cả thanh trên → tắt trước rồi mới mở bảng phin
      if (zen) toggleZen()
      setChatOpen(false)
      setFocusSignal((n) => n + 1)
    }
    else if (kind === 'table') {
      // Bàn nhóm chỉ có ở quán cà phê
      setTheme('cafe')
      setTableSignal((n) => n + 1)
    } else if (kind === 'glass') {
      // Đang ngồi bàn → sang bàn nhóm, bật vách kính; chưa có bàn → mở màn tạo bàn
      setTheme('cafe')
      if (tableMembers) {
        chooseWall('glass')
        setGroupView(true)
      } else setTableSignal((n) => n + 1)
    }
  }

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!started) return playAt(index)
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      wakeIfSlept(audio)
      audio.resume()
      setPlaying(true)
    }
  }, [index, playAt, playing, started])

  // Sắp hết bài → chồng mờ sang bài tiếp theo (liền mạch như 1 bản mix);
  // onEnded chỉ là dự phòng khi trình duyệt không báo kịp
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.onNearEnd = nextSmooth
    audio.onEnded = nextAuto
  }, [nextAuto, nextSmooth])

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const audio = audioRef.current
      if (!audio) return
      setPosition(audio.position())
      setDuration(audio.duration())
    }, 250)
    return () => clearInterval(id)
  }, [playing])

  // Lượt nghe từng bài (/api/chill-plays): số chung của cả quán, CDN giữ 5 phút
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({})
  // Mức nghe + nhãn "Nghe nhiều" từng bài (so trong trạm); tắt công tắc thì không có gì
  const plays = useMemo(() => (playCountsOn ? playStats(tracks, playCounts) : undefined), [playCountsOn, tracks, playCounts])
  useEffect(() => {
    if (!playCountsOn) return
    fetch('/api/chill-plays')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {counts?: Record<string, number>} | null) => data?.counts && setPlayCounts(data.counts))
      .catch(() => {})
  }, [playCountsOn])

  // Bài đang phát đủ PLAY_COUNT_MS (đồng hồ thật, như Chill Listen) → báo +1 lượt. Mỗi lần
  // chuyển sang bài khác thì đếm lại; máy chủ bỏ qua nếu máy này đã nghe bài đó trong 24h
  const playCount = useRef({id: '', ms: 0, sent: false})
  const currentId = tracks[index]?.id
  useEffect(() => {
    if (!playing || !playCountsOn || !currentId) return
    if (playCount.current.id !== currentId) playCount.current = {id: currentId, ms: 0, sent: false}
    let last = Date.now()
    const tick = () => {
      const now = Date.now()
      const c = playCount.current
      c.ms += Math.min(now - last, 65_000)
      last = now
      if (c.sent || c.ms < PLAY_COUNT_MS) return
      c.sent = true
      fetch('/api/chill-plays', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({id: c.id}),
        keepalive: true,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: {counted?: boolean} | null) => {
          if (data?.counted) setPlayCounts((prev) => ({...prev, [c.id]: (prev[c.id] ?? 0) + 1}))
        })
        .catch(() => {})
    }
    const id = setInterval(tick, 2000)
    return () => {
      clearInterval(id)
      tick()
    }
  }, [playing, playCountsOn, currentId])

  // Mốc thời gian nghe (cộng dồn lúc đang phát, tính theo đồng hồ thật vì timer bị
  // bóp khi tab chạy nền; máy ngủ thì mỗi nhịp tính tối đa ~1 phút)
  const listenedMs = useRef(0)
  const listenMark = useRef(0)
  const warmMarked = useRef(false)
  const ytMarked = useRef(false)
  useEffect(() => {
    if (!playing) return
    let last = Date.now()
    const tick = () => {
      const now = Date.now()
      listenedMs.current += Math.min(now - last, 65_000)
      last = now
      const minutes = LISTEN_MINUTES[listenMark.current]
      if (minutes && listenedMs.current >= minutes * 60_000) {
        listenMark.current += 1
        trackEvent({name: 'Chill Listen', props: {minutes}})
      }
      if (!warmMarked.current && listenedMs.current >= QUIET_LISTEN_MS) {
        warmMarked.current = true
        markWarm()
      }
      if (!ytMarked.current && listenedMs.current >= YT_AFTER_MS) {
        ytMarked.current = true
        setYtReady(true)
      }
    }
    const id = setInterval(tick, 5000)
    return () => {
      clearInterval(id)
      tick()
    }
  }, [playing, markWarm])

  // Ở đủ 15 phút (cohort.ts): đang nghe nhạc, hoặc đang mở quán trước mặt (pha phin không nhạc, ngắm
  // cảnh). Máy ngủ / tab nền bị bóp nhịp thì mỗi nhịp tính tối đa ~1 phút, như Chill Listen
  const stayedMs = useRef(0)
  useEffect(() => {
    if (!entered) return
    let last = Date.now()
    const id = window.setInterval(() => {
      const now = Date.now()
      if (playing || document.visibilityState === 'visible') stayedMs.current += Math.min(now - last, 65_000)
      last = now
      if (stayedMs.current < COHORT_STAY_MINUTES * 60_000) return
      window.clearInterval(id)
      setStayed(true)
      cohortHit('stay')
    }, 15_000)
    return () => window.clearInterval(id)
  }, [entered, playing])

  // ---------- Cửa sổ nổi (MiniPlayer.tsx) ----------

  // Công tắc Studio (?mini=1 / ?mini=0 ghi đè) · trình duyệt có Document PiP không.
  // Không có (Safari) → cửa sổ nổi dạng video (MiniVideo.ts): miniVideoOn thay cho miniWin.
  // ?mini=video: ép bản video trên Chrome để thử
  const [miniFlag, setMiniFlag] = useState(false)
  const [canMini, setCanMini] = useState(false)
  const [miniWin, setMiniWin] = useState<Window | null>(null)
  const [miniVideoOn, setMiniVideoOn] = useState(false)
  const miniVideoRef = useRef<MiniVideo | null>(null)
  const miniOpen = miniWin !== null || miniVideoOn
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('mini')
    const on = param ? param === '1' || param === 'video' : miniPlayerOn
    /* eslint-disable react-hooks/set-state-in-effect -- đọc URL + khả năng trình duyệt sau khi hydrate */
    setMiniFlag(on)
    // Nút Thu nhỏ chỉ có trên màn rộng (thanh trên điện thoại đã chật)
    setCanMini(on && (docPiP() || canVideoPiP()) && window.matchMedia('(min-width: 640px)').matches)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [miniPlayerOn])

  // Phím media trên bàn phím / màn hình khoá điều khiển được nhạc
  useEffect(() => {
    if (!('mediaSession' in navigator) || !started) return
    // Công tắc cửa sổ nổi bật: thêm trạm, điểm đến và ảnh quán
    const stationTitle = queueLabel ?? stationNameOf(stationOf(track), lang)
    // Đang pha phin: màn hình khoá hiện giờ còn lại, đổi mỗi phút
    const brewLine = !brewInfo?.running ? null : brewInfo.paused ? t.brew.lockPaused : brewInfo.rest ? t.brew.lockBreak(brewInfo.leftMin) : t.brew.lockLeft(brewInfo.leftMin)
    navigator.mediaSession.metadata = new MediaMetadata(
      miniFlag
        ? {
            title: track.title,
            artist: brewLine ? `${brewLine} · ${stationTitle}` : `${stationTitle} · Lofi Pixel Cafe`,
            album: destinations[destIndex]?.name,
            artwork: [
              {src: '/chill/app/icon-192.png', sizes: '192x192', type: 'image/png'},
              {src: '/chill/app/icon-512.png', sizes: '512x512', type: 'image/png'},
            ],
          }
        : {title: track.title, artist: brewLine ? `${brewLine} · ${stationTitle}` : 'Chill for work', album: track.mood}
    )
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
    navigator.mediaSession.setActionHandler('play', togglePlay)
    navigator.mediaSession.setActionHandler('pause', togglePlay)
    navigator.mediaSession.setActionHandler('nexttrack', next)
    navigator.mediaSession.setActionHandler('previoustrack', prev)
  }, [started, playing, track, togglePlay, next, prev, miniFlag, destinations, destIndex, queueLabel, brewInfo?.running, brewInfo?.paused, brewInfo?.rest, brewInfo?.leftMin, t, lang])

  const closeMini = useCallback(() => {
    miniRef.current = false
    setMiniWin(null)
    setMiniVideoOn(false)
  }, [])
  // Bản video: dựng sẵn khi rê chuột / chạm nút (Safari chỉ mở được ngay trong lúc bấm)
  const prepareMini = useCallback(() => {
    if (docPiP() || !canVideoPiP()) return
    if (!miniVideoRef.current) {
      const mv = new MiniVideo(canvasRef, drawRef)
      mv.onClose = closeMini
      miniVideoRef.current = mv
    }
    miniVideoRef.current.prepare()
  }, [closeMini])
  const openMini = useCallback(
    (from: 'button' | 'auto' | 'guide' | 'update' | 'brew') => {
      const opened = () => {
        miniRef.current = true
        markTried('mini')
        trackEvent({name: 'Chill Mini', props: {from}})
      }
      if (!docPiP()) {
        prepareMini()
        void miniVideoRef.current?.show().then((ok) => {
          if (!ok) return
          setMiniVideoOn(true)
          opened()
        })
        return
      }
      openMiniWindow()
        .then((win) => {
          if (!win) return
          setMiniWin(win)
          opened()
        })
        .catch(() => {})
    },
    [markTried, prepareMini]
  )
  const closeAnyMini = useCallback(() => {
    if (miniWin) miniWin.close()
    else miniVideoRef.current?.close()
  }, [miniWin])
  // Bấm 1 bài trong danh sách của cửa sổ nổi: bài đang phát thì phát/dừng
  const pickMini = useCallback((i: number) => (i === index && started ? togglePlay() : pickTrack(i)), [index, started, togglePlay, pickTrack])
  // Rời trang khi cửa sổ nổi còn mở → đóng luôn
  useEffect(() => () => miniWin?.close(), [miniWin])
  useEffect(() => () => miniVideoRef.current?.destroy(), [])

  // Màn hình khoá / thông báo / Control Center: thanh tua. Chrome còn tự mở cửa sổ nổi khi
  // khách chuyển tab lúc nhạc đang phát (nếu khách cho phép)
  useEffect(() => {
    if (!miniFlag || !('mediaSession' in navigator) || !started) return
    const ms = navigator.mediaSession
    const set = (action: string, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action as MediaSessionAction, handler)
      } catch {
        // Trình duyệt chưa biết hành động này
      }
    }
    set('seekto', (d) => {
      const audio = audioRef.current
      if (!audio || d.seekTime === undefined) return
      audio.seek(d.seekTime)
      setPosition(d.seekTime)
    })
    if (canMini && docPiP()) set('enterpictureinpicture', () => openMini('auto'))
    return () => {
      set('seekto', null)
      set('enterpictureinpicture', null)
    }
  }, [miniFlag, canMini, started, openMini])

  // Vị trí bài cho thanh tua — trình duyệt tự chạy tiếp, chỉ cần báo lại khi đổi bài / dừng / tua
  useEffect(() => {
    if (!miniFlag || !('mediaSession' in navigator) || !started) return
    const audio = audioRef.current
    const d = audio?.duration() ?? duration
    if (!audio || !Number.isFinite(d) || d <= 0) return
    try {
      navigator.mediaSession.setPositionState({duration: d, position: Math.min(d, audio.position()), playbackRate: 1})
    } catch {
      // position > duration lúc vừa đổi bài
    }
  }, [miniFlag, started, playing, index, duration])

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current
    if (!audio || !started) return
    const rect = e.currentTarget.getBoundingClientRect()
    const sec = ((e.clientX - rect.left) / rect.width) * duration
    audio.seek(sec)
    setPosition(sec)
  }
  // Thanh tua bằng bàn phím: ←/→ lùi/tới 5 giây, Home/End về đầu/cuối bài
  const seekKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const audio = audioRef.current
    if (!audio || !started || !duration) return
    const to = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? position - 5 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? position + 5 : e.key === 'Home' ? 0 : e.key === 'End' ? duration - 1 : null
    if (to === null) return
    e.preventDefault()
    // Phím ←/→ trên thanh tua không được lọt ra phím tắt của quán
    e.stopPropagation()
    const sec = Math.min(Math.max(0, to), Math.max(0, duration - 1))
    audio.seek(sec)
    setPosition(sec)
  }

  // Kéo 1 thanh trong bộ trộn: bắt đầu từ mức đang nghe (theo cảnh hoặc bản trộn cũ), từ
  // đó là bản trộn riêng. Kéo thanh / bấm nút là thao tác người dùng → được phép bật âm thanh
  const changeChannel = (channel: MixChannel, value: number) => {
    const next = {...(mix ?? sceneMix(ambience, AMBIENCE_FOR[ambWeather].kind)), [channel]: value}
    if (!mix) trackEvent({name: 'Chill Mix', props: {preset: 'custom'}})
    setMix(next)
    if (brewing) brewMusicApi.setMix('scene')
    audioRef.current?.setMix(next, true)
  }
  const choosePreset = (id: MixPreset | 'scene' | 'mute') => {
    const next = id === 'scene' ? null : id === 'mute' ? SILENT : MIX_PRESETS[id]
    trackEvent({name: 'Chill Mix', props: {preset: id}})
    setMix(next)
    if (brewing) brewMusicApi.setMix('scene')
    audioRef.current?.setMix(next, true)
  }

  const toggleFullscreen = useCallback(() => {
    // Cả trang (không chỉ canvas) vào fullscreen để dock + bảng cài đặt vẫn dùng được
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])

  // ---------- Chế độ tập trung ----------

  const [panelOpen, setPanelOpen] = useState(false)
  const [volumeOpen, setVolumeOpen] = useState(false)
  const settingsBtnRef = useRef<HTMLButtonElement>(null)
  // Cú tương tác gần nhất là phím (true) hay chuột / chạm (false): quyết định có dời focus khi
  // mở / đóng bảng cài đặt không
  const lastKeyRef = useRef(false)
  useEffect(() => {
    const onKey = () => (lastKeyRef.current = true)
    const onPointer = () => (lastKeyRef.current = false)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onPointer, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onPointer, true)
    }
  }, [])
  // Focus theo bảng cài đặt (WCAG 2.4.3). Mở: vào tab đang chọn, để bàn phím / trình đọc màn hình
  // biết bảng đã mở. Đóng: trả về nút Cài đặt nếu focus đang ở trong bảng (hoặc đã rơi về body).
  // Chỉ làm khi dùng bàn phím, hoặc trên màn chạm / màn hẹp (dock chứa nút Cài đặt bị ẩn lúc bảng
  // mở, focus sẽ rơi mất). Desktop dùng chuột thì để nguyên: Space vẫn phát / dừng như cũ
  const panelWasOpen = useRef(false)
  useEffect(() => {
    const panel = document.getElementById('chill-panel')
    const coarse = window.matchMedia('(pointer: coarse), (max-width: 800px)').matches
    if (panelOpen) {
      panelWasOpen.current = true
      if (!lastKeyRef.current && !coarse) return
      const raf = requestAnimationFrame(() => panel?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({preventScroll: true}))
      return () => cancelAnimationFrame(raf)
    }
    if (!panelWasOpen.current) return
    panelWasOpen.current = false
    const active = document.activeElement
    if (active && active !== document.body && !panel?.contains(active)) return
    if (!lastKeyRef.current && !coarse) return
    // Chờ 1 khung hình: trên màn hẹp dock (chứa nút) vừa hiện lại. Vào Ngắm cảnh thì nút đã ẩn,
    // focus() không làm gì
    const raf = requestAnimationFrame(() => settingsBtnRef.current?.focus({preventScroll: true}))
    return () => cancelAnimationFrame(raf)
  }, [panelOpen])
  // Điện thoại (dưới 640px): sheet che gần hết màn → phần còn lại của quán thành inert (không Tab,
  // trình đọc màn hình không đọc được), như chạm đã bị nút nền chặn. Trừ nút nền (data-panel-close)
  // để chạm ra ngoài vẫn đóng được. Phần tử đã inert sẵn thì để nguyên, chỉ gỡ cái mình gắn
  useEffect(() => {
    const panel = document.getElementById('chill-panel')
    const root = panel?.closest('.chill-root')
    if (!panelOpen || !panel || !root) return
    const mq = window.matchMedia('(max-width: 639.98px)')
    let marked: Element[] = []
    const release = () => {
      marked.forEach((el) => el.removeAttribute('inert'))
      marked = []
    }
    const apply = () => {
      release()
      if (!mq.matches) return
      for (let node: Element = panel; node !== root && node.parentElement; node = node.parentElement) {
        for (const sib of node.parentElement.children) {
          if (sib === node || sib.hasAttribute('inert') || sib.hasAttribute('data-panel-close')) continue
          sib.setAttribute('inert', '')
          marked.push(sib)
        }
      }
    }
    apply()
    mq.addEventListener('change', apply)
    return () => {
      mq.removeEventListener('change', apply)
      release()
    }
  }, [panelOpen])

  // Chạm ra ngoài thì đóng thanh volume nổi (chỉ có trên điện thoại)
  useEffect(() => {
    if (!volumeOpen) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('#chill-volume, [aria-controls="chill-volume"]')) setVolumeOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [volumeOpen])

  // Người chưa mở cài đặt lần nào: nút Settings có vòng cam lan + gợi ý ngắn.
  // Mặc định coi như đã thấy để server render không nháy hiệu ứng
  const [settingsSeen, setSettingsSeen] = useState(true)
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
      setSettingsSeen(localStorage.getItem(SETTINGS_SEEN_KEY) === '1')
    } catch {
      // Chặn storage → không làm phiền bằng gợi ý
    }
  }, [])
  useEffect(() => {
    if (!panelOpen || settingsSeen) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mở cài đặt lần đầu thì tắt hẳn gợi ý
    setSettingsSeen(true)
    try {
      localStorage.setItem(SETTINGS_SEEN_KEY, '1')
    } catch {
      // bỏ qua
    }
  }, [panelOpen, settingsSeen])
  // Hiện sau khi bấm Play một lúc, nhường thông báo "Có gì mới" hiện trước
  // Quán gọn: nút Có gì mới nằm trong Thực đơn (chấm trên nút Thực đơn), không có toast
  const updatesToast = updatesSeen.toast && !compact
  const otherOverlay = wishOpen || todayOpen || chatOpen || boardOpen || updatesOpen || updatesToast || diaryOpen || shelfOpen
  // Mèo còn câu chào để dành mà đang tới lượt → thông báo đợi mèo nói xong, không chồng lên nhau.
  // (Mèo đi chơi về thì chào ngay khi tới lượt, trước cả mốc BREAK_NOTICE_LATE_MS)
  const catLinePending = breakTalk && catGreet !== null
  const breakNoticeReady = catSay === null && (breakSpoke || (breakLate && !catLinePending))
  // Tự gọn khi pha: dòng báo ngay trên tấm đồng hồ. Lúc pha: chỉ dòng báo lần đầu quán tự gọn.
  // Lúc nghỉ (bảng Tập trung đã đóng): 1 thông báo mỗi lần nghỉ, tin nhắn bàn trước, banner MỚI sau
  // Mời Bin 1 ly (DonateNudge.tsx) đứng cuối: chỉ khi lần nghỉ này không có gì khác để báo
  const breakNotice: 'messages' | 'banner' | 'donate' | null =
    tidyActive && focusPhase === 'break' && !focusOpen && !zen && !breakNoticeDone && !otherOverlay && breakNoticeReady
      ? chatHeld > 0
        ? 'messages'
        : bannerOn && bannerLive && bannerUpdate
          ? 'banner'
          : donateDue
            ? 'donate'
            : null
      : null
  useEffect(() => {
    if (breakNotice) trackEvent({name: 'Chill Focus Tidy', props: {action: 'deliver', kind: breakNotice}})
    if (breakNotice !== 'donate') return
    // Tính là đã hỏi ngay khi hiện, kể cả khách không bấm gì (hết giờ nghỉ thì tự đi)
    changeNudge((s) => ({...s, shown: Date.now()}))
    trackEvent({name: 'Chill Donate Nudge', props: {action: 'show'}})
  }, [breakNotice, changeNudge])
  const plateNotice =
    tidyTold && focusPhase === 'phin' && !zen ? (
      <TidyToldNotice onKeep={() => setTidyOff(true, 'notice')} onClose={() => setTidyTold(false)} />
    ) : breakNotice === 'messages' ? (
      <TidyChatNotice
        count={chatHeld}
        onOpen={() => {
          setBreakNoticeDone(true)
          setPanelOpen(false)
          setWishOpen(false)
          setChatOpen(true)
        }}
        onClose={() => {
          setBreakNoticeDone(true)
          setChatHeld(0)
        }}
      />
    ) : breakNotice === 'donate' ? (
      <DonateBreakNotice
        onOpen={() => {
          setBreakNoticeDone(true)
          trackEvent({name: 'Chill Donate Nudge', props: {action: 'open'}})
          setPanelOpen(false)
          setChatOpen(false)
          setWishOpen(true)
          askDonate('break')
        }}
        onClose={() => {
          setBreakNoticeDone(true)
          changeNudge((s) => ({...s, later: (s.later ?? 0) + 1}))
          trackEvent({name: 'Chill Donate Nudge', props: {action: 'later'}})
        }}
      />
    ) : breakNotice === 'banner' && bannerUpdate ? (
      <UpdateBanner
        update={bannerUpdate}
        onTry={() => {
          setBreakNoticeDone(true)
          tryBanner()
        }}
        onMore={() => {
          setBreakNoticeDone(true)
          closeBanner('more')
          openUpdates('banner')
        }}
        onClose={() => {
          setBreakNoticeDone(true)
          closeBanner('close')
        }}
      />
    ) : null

  // Dải mời tiễn mèo lúc nghe nhạc: cùng chỗ với banner MỚI và đứng trước banner
  // (banner nằm yên tới khi khách bấm, nhường nó thì lời mời không bao giờ hiện). Nhường mọi bảng / khung nổi.
  // Tab khác vừa tiễn mèo thì canOffer tự tắt
  const tripStripFree = entered && !zen && !panelOpen && !focusOpen && focusLabel === null && !otherOverlay && !volumeOpen && !sleepOpen && !sleepNudge && !miniOpen && !groupView && !postcard && !(resumeOffer && !started)
  const tripStripPlace = listenSent && trip.trip ? trip.trip.place : listenOffer && tripNow && canOffer(trip, 0, 0, new Date(tripNow)) ? listenOffer : null
  const tripStripShown = tripActive && tripStripFree && tripStripPlace !== null
  // Banner "MỚI" phía trên thanh nhạc đang hiện → trên điện thoại mẩu giấy góc trái nhích lên cho khỏi bị che
  const bannerShown = !tripStripShown && bannerOn && bannerLive && !!bannerUpdate && !zen && !panelOpen && !otherOverlay && !(resumeOffer && !started) && !(bannerUpdate.action === `station:${station}` && !showMine)
  const tripWhen = backLabel(trip.trip?.leftAt ?? tripNow, lang)

  // Bảng nhật ký phủ gần hết màn hình → mở bảng / khung khác thì nhật ký tự đóng
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (panelOpen || wishOpen || chatOpen || boardOpen || updatesOpen || tetOpen) setDiaryOpen(false)
  }, [panelOpen, wishOpen, chatOpen, boardOpen, updatesOpen, tetOpen])
  // Bấm phát (kể cả phím Space) hoặc mở bảng nào đó bằng phím tắt → coi như đã vào quán
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (started || panelOpen || wishOpen || chatOpen || boardOpen || updatesOpen || tetOpen) setEntered(true)
  }, [started, panelOpen, wishOpen, chatOpen, boardOpen, updatesOpen, tetOpen])
  const enter = (music: boolean) => {
    if (entered) return
    setEntered(true)
    if (!music) return trackEvent({name: 'Chill Look Around'})
    startFrom.current = 'welcome'
    if (!started) playAt(index)
  }
  // Lời mời làm quen với quán (xem guide.ts): mỗi lúc 1 món, làm rồi thì thôi mời
  const [guide, setGuide] = useState<{step: GuideStep; forced: boolean} | null>(null)
  const [guideShown, setGuideShown] = useState<GuideStep[]>([])
  const guideLeft = useRef(0)
  // Lời mời vừa hiện thì giữ giao diện lại 1 lúc (khách ngồi yên thì giao diện tự ẩn sau 3,5s,
  // lời mời sẽ không ai thấy)
  const [guideHold, setGuideHold] = useState(false)
  // Mèo đang nói lời mời → nhãn ở món chờ mèo nói xong mới hiện
  const [guideMuted, setGuideMuted] = useState(false)
  const guideMuteTimer = useRef(0)
  useEffect(() => () => window.clearTimeout(guideMuteTimer.current), [])
  // Mèo nói lời mời của món `step` (trả về false nếu mèo không nói được → nhãn hiện như cũ)
  const voiceGuideRef = useRef<(step: GuideStep) => boolean>(() => false)
  const [diaryAvailable, setDiaryAvailable] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  // Thiệp của Mướp (GreetingCard.tsx). Xét lúc mở trang và mỗi lần khách quay lại tab; có thiệp cần
  // hiện (cardDue) thì chờ khách vào quán rồi tới lúc rảnh (cardOk) mới mở, để không che màn chào, không
  // chen vào phin, bàn nhóm hay bảng đang mở
  const [cardDue, setCardDue] = useState<CardId | null>(null)
  const [cardOpen, setCardOpen] = useState<CardId | null>(null)
  const cardPreview = useRef(false)
  const cardNow = () => readSeasonPreview(window.location.search).at ?? Date.now()
  useEffect(() => {
    if (!loaded) return
    const search = new URLSearchParams(window.location.search)
    const param = search.get('card')
    const forced = CARDS.find((c) => c.id === param)?.id
    if (forced) {
      cardPreview.current = true
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tham số URL chỉ đọc được trên trình duyệt
      setCardDue(forced)
      return
    }
    if (param === '0' || (!greetCardOn && param !== '1')) return
    const check = () => {
      if (!document.hidden) setCardDue(dueCard(cardNow()))
    }
    // Link mời vào bàn nhóm: khách đang chọn nhân vật, để lần quay lại tab sau
    if (!search.has('table')) check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [loaded, greetCardOn])
  const cardOk = entered && !focusLabel && !focusOpen && !panelOpen && !otherOverlay && !tetOpen && !menuOpen && !drinkOpen && !volumeOpen && !miniOpen && !zen && !postcard && !tripOffer && !groupView && !tableMembers
  useEffect(() => {
    if (!cardDue || cardOpen || !cardOk) return
    let live = true
    // Chờ một nhịp: màn chào mờ hẳn, khách kịp thấy quán, và đồng hồ phin (nếu có) khôi phục xong
    const id = setTimeout(() => {
      void loadCardArt(cardDue).then(() => {
        if (!live) return
        // Chờ lâu (vd hết một phin) thì có thể đã qua ngày, hoặc khách vừa đóng thiệp ở tab khác
        if (!cardPreview.current && dueCard(cardNow()) !== cardDue) return setCardDue(null)
        setCardOpen(cardDue)
        setCardDue(null)
      })
    }, CARD_WAIT_MS)
    return () => {
      live = false
      clearTimeout(id)
    }
  }, [cardDue, cardOpen, cardOk])
  const closeCard = () => {
    if (cardOpen && !cardPreview.current) rememberClosed(cardOpen, cardNow())
    setCardOpen(null)
    // Khách đổi tab lúc thiệp đang mở thì cardDue lại có → xoá, không thì đóng xong thiệp bật lại ngay
    setCardDue(null)
  }
  // Nút nhạc trên thiệp. Giáng sinh: mở trạm Noel. Năm mới: nghe tiếp bài đang chờ, trừ khi đó còn là
  // bài Noel. Đang nghe sẵn đúng thứ khách muốn thì chỉ đóng thiệp, không phát lại từ đầu
  const playCard = () => {
    const id = cardOpen
    closeCard()
    const onNoel = stationOf(track) === 'noel'
    if (started && playing && onNoel === (id === 'noel')) return
    const first = (st: StationId) => tracks.findIndex((tr) => stationOf(tr) === st)
    const to = id === 'noel' ? (onNoel ? index : first('noel')) : onNoel ? first('acoustic') : index
    const i = to < 0 ? index : to
    setMineTab(false)
    setStation(stationOf(tracks[i]))
    if (!started) startFrom.current = 'card'
    playAt(i)
  }

  // Quán gọn: Thực đơn chia 3 tab
  const [menuTab, setMenuTab] = useState<MenuTab>('explore')
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
    setGuideTried(loadTried())
  }, [])
  const onFocusOpen = useCallback(
    (open: boolean) => {
      setFocusOpen(open)
      if (open) {
        markTried('phin')
        // Khách tự tìm tới đồng hồ phin → hết phút đầu yên tĩnh
        markWarm()
      } else setGift(null)
    },
    [markTried, markWarm],
  )
  const guideDone: Record<GuideStep, boolean> = {
    phin: regular.phins > 0 || guideTried.includes('phin'),
    drink: drink !== null,
    cat: catPetted,
    diary: guideTried.includes('diary'),
    settings: settingsSeen,
    shelf: shelf.owned.length > 0 || guideTried.includes('shelf'),
    mini: guideTried.includes('mini'),
  }
  // Phòng không có ly, đang xem bàn nhóm, Studio tắt nhật ký → bỏ qua món đó
  const guideCan: Record<GuideStep, boolean> = {
    phin: true,
    drink: hasGlass && !groupView,
    cat: !groupView,
    diary: diaryAvailable && lay.diary,
    settings: true,
    shelf: shelfOn && !groupView,
    mini: canMini,
  }
  const guideNext = guideShown.length < (lay.hints ? GUIDE_PER_VISIT : 1) ? (GUIDE_ORDER.find((s) => guideCan[s] && !guideDone[s] && !guideShown.includes(s)) ?? null) : null
  const activeGuide = guide && guideCan[guide.step] && (guide.forced || !guideDone[guide.step]) ? guide.step : null
  // Cửa sổ nổi đang mở → khách không nhìn tab quán, gợi ý chờ tới khi đưa quán về
  const guideBusy = panelOpen || volumeOpen || otherOverlay || focusOpen || drinkOpen || menuOpen || miniOpen
  // Mèo trò chuyện: mèo đang nói / câu chào còn chờ → lời mời đợi, rồi cách câu trước ≥ 20 s
  const guideWaitCat = catTalkFlag && (catSay !== null || catGreet !== null || ytOpen)
  useEffect(() => {
    // Đang chạy 1 phin → khách đang tập trung, không mời thêm gì. Phút đầu yên tĩnh → chưa mời
    if (!entered || quietStart || zen || activeGuide || !guideNext || focusLabel || miniOpen || guideWaitCat) return
    const base = guideShown.length ? GUIDE_GAP_MS : GUIDE_FIRST_MS
    const id = window.setTimeout(
      () => {
        guideLeft.current = GUIDE_SHOW_MS
        setGuideShown((shown) => [...shown, guideNext])
        setGuide({step: guideNext, forced: false})
        // Mèo nói lời mời trước, nhãn ở món hiện sau khi mèo nói xong (không 2 dòng chữ cùng lúc)
        if (!voiceGuideRef.current(guideNext)) setGuideHold(true)
        trackEvent({name: 'Chill Guide', props: {action: 'hint', step: guideNext}})
      },
      catTalkRef.current ? Math.max(base, guideWait(catVoice.current, Date.now())) : base,
    )
    return () => window.clearTimeout(id)
  }, [entered, quietStart, zen, activeGuide, guideNext, guideShown.length, focusLabel, miniOpen, guideWaitCat])
  useEffect(() => {
    if (!guideHold) return
    const id = window.setTimeout(() => setGuideHold(false), GUIDE_HOLD_MS)
    return () => window.clearTimeout(id)
  }, [guideHold, guide])
  // Chỉ chỗ từ thực đơn: khách mở bảng nào đó là coi như đã thấy
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (guide?.forced && guideBusy) setGuide(null)
  }, [guide, guideBusy])
  // Màn dọc chỉ thấy một phần quán; món đang mời có thể nằm ngoài khung → lia cảnh tới
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const hit = activeGuide === 'drink' ? scene.drinkHitBox : activeGuide === 'cat' ? scene.catHitBox : activeGuide === 'shelf' ? scene.shelfFirstSlotBox : null
    if (hit) panTo(hit)
  }, [activeGuide, panTo])
  // Vào quán (hoặc đổi phòng) thì lia sang mèo rồi đứng đó, để khách thấy mèo mà không phải tự kéo tìm.
  // Khách đã kéo, hoặc lời mời đã lia tới món khác → thôi. Mèo đi chơi xa, bàn nhóm, phòng có khung riêng
  // (focusX, Phòng Tết) → đứng yên
  const catHome = catTrip !== 'away'
  useEffect(() => {
    if (!entered || groupView || !catHome || themeById(theme).focusX !== undefined) return
    const start = panRef.current
    const id = window.setTimeout(() => {
      const hit = sceneRef.current?.catHitBox
      if (hit && Math.abs(panRef.current - start) < 0.02) panTo(hit)
    }, CAT_PAN_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [entered, groupView, catHome, theme, panTo])
  const pointAt = (step: GuideStep) => {
    setMenuOpen(false)
    setGuideMuted(false)
    guideLeft.current = GUIDE_POINT_MS
    setGuide({step, forced: true})
    setGuideHold(true)
    trackEvent({name: 'Chill Guide', props: {action: 'menu', step}})
  }
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: PointerEvent) => !(e.target as Element).closest('[data-chill-menu]') && setMenuOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])
  const [tableAvailable, setTableAvailable] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const hintTip = activeGuide === 'settings' && !guideMuted
  const settingsGlow = guideShown.includes('settings') && !settingsSeen

  // ---------- Mèo trò chuyện (cat-voice.ts, công tắc catTalkOpen) ----------

  useEffect(() => {
    const on = catTalkWanted(catTalkOn)
    catTalkRef.current = on
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc URL sau khi hydrate
    setCatTalkFlag(on)
    setCatMuted(loadCatQuiet())
    sceneRef.current?.setCatTalk(on)
  }, [catTalkOn])

  // Lần cuối khách còn ở quán → câu "Lại ghé nữa hả?" khi quay lại trong ngày sau ≥ 2 giờ
  useEffect(() => {
    if (!catTalkFlag) return
    const mark = () => saveLastSeen()
    const onVis = () => document.visibilityState === 'hidden' && mark()
    window.addEventListener('pagehide', mark)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('pagehide', mark)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [catTalkFlag])

  // Tắt hẳn: Ngắm cảnh, đang chạy phin / nghỉ giữa phin, cửa sổ nổi, bàn nhóm, mèo đi vắng.
  // Nhường chỗ (chờ): bảng đang mở, lời mời mở trình duyệt, gợi ý cần câu / kéo cảnh, bong bóng
  // của khách khác, nhắc đi ngủ, thông báo cập nhật, đang cầm cần câu
  // Tự gọn khi pha: lúc nghỉ mèo được nói 1 câu để dành (breakTalk)
  const catQuiet = catTalkFlag && entered && !zen && (focusLabel === null || breakTalk) && !miniOpen && !groupView && catTrip !== 'away'
  const catBusy = guideBusy || inAppOn || toyHint || panHint || !!latestBubble || sleepNudge || updatesToast || toyOut
  const catYield = catBusy || ytOpen

  // Mèo diễn kèm câu nói. Cảnh tạm dừng (giảm chuyển động / nút dừng cảnh): 1 tư thế tĩnh nhìn
  // khách + biểu cảm đứng yên trong lúc nói, xong thì nằm lại
  const catStillTimer = useRef(0)
  useEffect(() => () => window.clearTimeout(catStillTimer.current), [])
  const catAct = useCallback((act: (scene: ChillScene) => unknown, ms: number, emote?: Emote) => {
    const scene = sceneRef.current
    if (!scene) return
    if (!scenePausedRef.current) {
      act(scene)
      return
    }
    scene.catStill(true, emote)
    scene.frame(performance.now())
    window.clearTimeout(catStillTimer.current)
    catStillTimer.current = window.setTimeout(() => {
      scene.catStill(false)
      scene.frame(performance.now())
    }, ms)
  }, [])

  // Câu chào: chờ quán yên rồi nói (CAT_GREET_DELAY_MS sau khi yên), chờ quá 60 s thì thôi.
  // Mèo đi chơi về thì câu "có bưu thiếp cho bạn" thay cho câu chào
  // Tự gọn khi pha: đang pha thì giữ câu chào (không tính giờ chờ), tới giờ nghỉ mới nói. Hết giữ
  // thì tính lại 60 s chờ từ lúc đó (cùng một effect để không bị nhánh "quá hạn" bỏ mất)
  const greetHold = tidyHold && !catQuiet
  const greetHeld = useRef(false)
  useEffect(() => {
    if (!catGreet) return
    if (greetHold) {
      greetHeld.current = true
      return
    }
    if (greetHeld.current) {
      greetHeld.current = false
      setCatGreet({...catGreet, at: Date.now()})
      return
    }
    const left = catGreet.at + GREET_WAIT_MS - Date.now()
    if (catTrip === 'back' || left <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- bỏ câu chào đã quá hạn
      setCatGreet(null)
      return
    }
    const ready = catQuiet && !catYield && !catSay && canSpeak(catVoice.current, 'greet', Date.now(), false)
    const id = window.setTimeout(
      () => {
        setCatGreet(null)
        if (!ready) return
        const text = t.catTalk.greet[catGreet.id](catGreet.streak)
        // Khách tắt lời mèo: vẫn chào bằng dáng (vẫy chân), không bong bóng
        if (catMuted) catVoice.current = logSpoken(catVoice.current, 'greet', Date.now())
        else {
          sayCat(text, {kind: 'greet'})
          trackEvent({name: 'Chill Cat Talk', props: {kind: 'greet', id: catGreet.id}})
          if (breakTalk) trackEvent({name: 'Chill Focus Tidy', props: {action: 'deliver', kind: 'greet'}})
        }
        takeBreakTurn()
        catAct((scene) => scene.greetCat(greetStyle(catGreet.id)), speakMs(text))
      },
      ready ? CAT_GREET_DELAY_MS : left,
    )
    return () => window.clearTimeout(id)
  }, [catGreet, greetHold, catQuiet, catYield, catSay, catTrip, t, sayCat, catAct, catMuted, breakTalk, takeBreakTurn])

  // Lời mời làm quen do mèo nói: mèo quay đầu về món (ly, sổ, kệ), nhãn ở món hiện sau khi nói xong
  useEffect(() => {
    voiceGuideRef.current = (step) => {
      if (!catQuiet || catMuted || toyOut || !canSpeak(catVoice.current, 'guide', Date.now(), catSay !== null, GUIDE_PER_VISIT)) return false
      const scene = sceneRef.current
      const text = t.catTalk.guide[step]
      const ms = speakMs(text)
      setGuideMuted(true)
      sayCat(text, {kind: 'guide'})
      const box = !scene ? null : step === 'drink' ? scene.drinkHitBox : step === 'diary' ? scene.notebookHitBox : step === 'shelf' ? scene.shelfFirstSlotBox : null
      catAct((sc) => sc.catLookAt(box), ms)
      window.clearTimeout(guideMuteTimer.current)
      guideMuteTimer.current = window.setTimeout(() => {
        setGuideMuted(false)
        setGuideHold(true)
      }, ms)
      trackEvent({name: 'Chill Cat Talk', props: {kind: 'guide', id: step}})
      return true
    }
  })

  // Câu lúc chơi (vuốt quá tay, cần câu): không đọc lên trình đọc màn hình, các câu cách nhau ≥ 60 s.
  // "Bắt được", "đủ rồi nha", "bụng là bẫy" chỉ 1 lần mỗi lần ghé; "hụt" sau 3 lần hụt liền
  const catPlayed = useRef<Set<string>>(new Set())
  const catMisses = useRef(0)
  useEffect(() => {
    catEventRef.current = (e) => {
      if (!catTalkRef.current || catMuted) return
      if (e === 'catch') catMisses.current = 0
      if (e === 'miss') catMisses.current += 1
      const line = e === 'sulk' ? 'sulk' : e === 'belly' ? 'belly' : e === 'catch' ? 'caught' : e === 'tired' ? 'tired' : e === 'miss' && catMisses.current >= 3 ? 'missed' : null
      if (!line || ((line === 'sulk' || line === 'caught' || line === 'belly') && catPlayed.current.has(line))) return
      if (zen || groupView || !canSpeak(catVoice.current, 'play', Date.now(), catSay !== null)) return
      catPlayed.current.add(line)
      if (line === 'missed') catMisses.current = 0
      sayCat(t.catTalk[line], {kind: 'play', quiet: true})
      trackEvent({name: 'Chill Cat Talk', props: {kind: 'play', id: line}})
    }
  })

  // Hỏi thăm theo trời / giờ (cat-voice.ts pickChat): 1 lần mỗi lần ghé, sau khi đã ngồi ≥ 3 phút
  // và lời mời làm quen của lần ghé này đã hết. Giờ không có câu nào thì thôi
  const catEnteredAt = useRef(0)
  useEffect(() => {
    if (entered && !catEnteredAt.current) catEnteredAt.current = Date.now()
  }, [entered])
  useEffect(() => {
    // Lượt nói của giờ nghỉ: câu chào để dành được ưu tiên
    if (!catQuiet || catMuted || catYield || catSay || activeGuide || guideNext || toyOut || (breakTalk && catGreet)) return
    const chat = pickChat(new Date(), weather === 'rain')
    if (!chat || catVoice.current.chat > 0) return
    const wait = Math.max(CAT_GREET_DELAY_MS, catEnteredAt.current + CHAT_AFTER_MS - Date.now(), catVoice.current.lastEnd + GUIDE_GAP_MS - Date.now())
    const id = window.setTimeout(() => {
      if (!canSpeak(catVoice.current, 'chat', Date.now(), false)) return
      const text = t.catTalk.chat[chat]
      sayCat(text, {kind: 'chat'})
      catAct((scene) => scene.catLookAt(null), speakMs(text))
      trackEvent({name: 'Chill Cat Talk', props: {kind: 'chat', id: chat}})
      if (breakTalk) trackEvent({name: 'Chill Focus Tidy', props: {action: 'deliver', kind: 'weather'}})
      takeBreakTurn()
    }, wait)
    return () => window.clearTimeout(id)
  }, [catQuiet, catMuted, catYield, catSay, activeGuide, guideNext, toyOut, weather, t, sayCat, catAct, breakTalk, catGreet, takeBreakTurn])

  // Khách quay lại tab sau ≥ 20 phút: mèo hé mắt + 1 tim, không chữ. Tối đa 1 lần / 30 phút
  const catAway = useRef<{hiddenAt: number; heartAt: number}>({hiddenAt: 0, heartAt: 0})
  const catBusyRef = useRef(false)
  useEffect(() => {
    catBusyRef.current = focusLabel !== null || zen || groupView || catTrip !== 'home'
  })
  useEffect(() => {
    if (!catTalkFlag) return
    const onVis = () => {
      const a = catAway.current
      const now = Date.now()
      if (document.visibilityState === 'hidden') {
        a.hiddenAt = now
        return
      }
      if (!a.hiddenAt || now - a.hiddenAt < 20 * 60_000 || now - a.heartAt < 30 * 60_000 || catBusyRef.current) return
      a.heartAt = now
      // Đợi tab vẽ lại xong mới diễn (trình duyệt dừng khung hình lúc tab ẩn)
      window.setTimeout(() => {
        sceneRef.current?.noticeCat()
        sceneRef.current?.catEmote('♥')
      }, 600)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [catTalkFlag])

  const toggleCatMuted = () => {
    const next = !catMuted
    setCatMuted(next)
    saveCatQuiet(next)
    trackEvent({name: 'Chill Cat Talk', props: {kind: 'setting', id: next ? 'off' : 'on'}})
  }

  // Zen là tính năng mới: công tắc có chấm cam + vòng sáng tới khi bật thử lần đầu.
  // Người đã quen quán (đã mở cài đặt) thì thêm 1 bong bóng gợi ý — nhường thông báo
  // "Có gì mới" và gợi ý Settings hiện trước, không chồng lên nhau
  const [zenSeen, setZenSeen] = useState(true)
  const [zenHint, setZenHint] = useState(false)
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
      setZenSeen(localStorage.getItem(ZEN_SEEN_KEY) === '1')
    } catch {
      // Chặn storage → không làm phiền
    }
  }, [])
  useEffect(() => {
    if (!entered || zenSeen || !settingsSeen || hintTip || panelOpen || otherOverlay) return
    try {
      if (localStorage.getItem(ZEN_HINT_KEY) === '1') return
    } catch {
      return
    }
    const t = window.setTimeout(() => {
      setZenHint(true)
      try {
        localStorage.setItem(ZEN_HINT_KEY, '1')
      } catch {
        // bỏ qua
      }
    }, ZEN_HINT_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [entered, zenSeen, settingsSeen, hintTip, panelOpen, otherOverlay])
  useEffect(() => {
    if (!zenHint) return
    const t = window.setTimeout(() => setZenHint(false), ZEN_HINT_MS)
    return () => window.clearTimeout(t)
  }, [zenHint])
  const showHintTip = hintTip && !panelOpen && !volumeOpen && !otherOverlay

  // Vách kính chỉ thấy ở bàn nhóm → giới thiệu đúng lúc: bong bóng 1 lần khi vừa lia máy
  // vào bàn nhóm ("Thử ngay"), chấm cam ở tab Atmosphere tới lần đổi tường đầu tiên
  const [wallSeen, setWallSeen] = useState(true)
  const [wallHint, setWallHint] = useState(false)
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
      setWallSeen(localStorage.getItem(WALL_SEEN_KEY) === '1')
    } catch {
      // Chặn storage → không làm phiền
    }
  }, [])
  const chooseWall = useCallback(
    (value: GroupWall) => {
      setWallHint(false)
      if (!wallSeen) {
        setWallSeen(true)
        try {
          localStorage.setItem(WALL_SEEN_KEY, '1')
        } catch {
          // bỏ qua
        }
      }
      if (value === groupWall) return
      setGroupWall(value)
      trackEvent({name: 'Chill Table', props: {action: value === 'glass' ? 'wall-glass' : 'wall-brick'}})
    },
    [wallSeen, groupWall],
  )
  useEffect(() => {
    if (!groupView || wallSeen || groupWall !== 'brick' || panelOpen || otherOverlay || zen) return
    try {
      if (localStorage.getItem(WALL_HINT_KEY) === '1') return
    } catch {
      return
    }
    // Chờ lia máy xong mới hiện
    const t = window.setTimeout(() => {
      setWallHint(true)
      try {
        localStorage.setItem(WALL_HINT_KEY, '1')
      } catch {
        // bỏ qua
      }
    }, WALL_HINT_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [groupView, wallSeen, groupWall, panelOpen, otherOverlay, zen])
  useEffect(() => {
    if (!wallHint) return
    const t = window.setTimeout(() => setWallHint(false), WALL_HINT_MS)
    return () => window.clearTimeout(t)
  }, [wallHint])
  const wallFresh = !wallSeen && tableMembers !== null && theme === 'cafe'
  const [idle, setIdle] = useState(false)
  const [zenTip, setZenTip] = useState(false)
  // Thanh nhạc gọn trong Ngắm cảnh: mở danh sách bài (giữ thanh hiện trong lúc chọn)
  const [zenList, setZenList] = useState(false)

  // Chấm bạc hà trên tab trạm có bài "Mới" mà khách chưa mở danh sách trạm đó. Mỗi trạm 1 mã
  // theo lứa bài mới (số bài + bài cuối) → thêm bài nữa thì chấm hiện lại
  const newKeys = useMemo(() => {
    const keys = new Map<StationId, string>()
    for (const st of STATIONS) {
      const fresh = tracks.filter((tr) => tr.isNew && stationOf(tr) === st.id)
      if (fresh.length) keys.set(st.id, `${st.id}:${fresh.length}:${fresh[fresh.length - 1].id}`)
    }
    return keys
  }, [tracks])
  const [newSeen, setNewSeen] = useState<string[] | null>(null)
  useEffect(() => {
    let seen: string[] = []
    try {
      const raw = JSON.parse(localStorage.getItem(NEW_SEEN_KEY) ?? '[]') as unknown
      if (Array.isArray(raw)) seen = raw.filter((k): k is string => typeof k === 'string')
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc localStorage sau khi hydrate
    setNewSeen(seen)
  }, [])
  // Đang thấy danh sách trạm nào thì coi như đã xem lứa bài mới của trạm đó
  const listOpen = (panelOpen && panelTab === 'music') || zenList
  // Đóng danh sách thì xoá chữ tìm, để lần sau mở ra vẫn là trạm đang nghe
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dọn ô tìm khi danh sách đóng
    if (!listOpen) setSearch('')
  }, [listOpen])
  useEffect(() => {
    const key = newKeys.get(station)
    if (!listOpen || !key || !newSeen || newSeen.includes(key)) return
    const next = [...newSeen.filter((k) => !k.startsWith(`${station}:`)), key]
    try {
      localStorage.setItem(NEW_SEEN_KEY, JSON.stringify(next))
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ghi nhận vừa xem danh sách
    setNewSeen(next)
  }, [listOpen, station, newKeys, newSeen])
  // Mở danh sách / về trạm có bài đang phát: cuộn tới bài đó nếu nó đang khuất (đang xem thì để yên).
  // Không theo mỗi lần đổi bài, để khách đang lướt danh sách không bị kéo đi
  useEffect(() => {
    if (!listOpen || searching) return
    for (const box of document.querySelectorAll<HTMLElement>('[data-list-scroll]')) {
      const row = box.querySelector<HTMLElement>('[data-current]')
      if (!row) continue
      const r = row.getBoundingClientRect()
      const b = box.getBoundingClientRect()
      if (r.top < b.top || r.bottom > b.bottom) row.scrollIntoView({block: 'center'})
    }
  }, [listOpen, station, showMine, searching])
  // Mỗi lần gõ, kết quả khớp nhất nằm trên cùng → cuộn về đầu
  useEffect(() => {
    if (!searching) return
    for (const box of document.querySelectorAll<HTMLElement>('[data-list-scroll]')) box.scrollTop = 0
  }, [search, searching])
  const hasUnseenNew = (id: StationId) => {
    const key = newKeys.get(id)
    return Boolean(key && newSeen && !newSeen.includes(key))
  }
  // Trạm mới mở (mọi bài còn "Mới"): tab ghi chữ "Mới" suốt tuần đầu, kể cả khi đã mở xem
  const zenBarRef = useRef<HTMLDivElement>(null)
  // Danh sách đang mở: chạm / bấm ra ngoài thanh nhạc là đóng (khỏi phải bấm lại nút)
  useEffect(() => {
    if (!zenList) return
    const onDown = (e: PointerEvent) => {
      if (zenBarRef.current && !zenBarRef.current.contains(e.target as Node)) setZenList(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [zenList])
  const toggleZen = useCallback(() => {
    const next = !zen
    setZenHint(false)
    if (!zenSeen) {
      setZenSeen(true)
      try {
        localStorage.setItem(ZEN_SEEN_KEY, '1')
      } catch {
        // bỏ qua
      }
    }
    if (next) {
      // Vào Zen: đóng hết bảng đang mở, nhắc cách hiện lại công tắc
      setPanelOpen(false)
      setVolumeOpen(false)
      setChatOpen(false)
      setWishOpen(false)
      setBoardOpen(false)
      setUpdatesOpen(false)
      setZenTip(true)
    }
    setZen(next)
    setZenList(false)
    trackEvent({name: 'Chill Zen', props: {on: next ? 'on' : 'off'}})
  }, [zen, zenSeen])
  useEffect(() => {
    if (!zenTip) return
    const t = window.setTimeout(() => setZenTip(false), 3500)
    return () => window.clearTimeout(t)
  }, [zenTip])
  const [hovering, setHovering] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)
  const idleTimer = useRef<number | undefined>(undefined)
  // Đang trong cú chạm đánh thức giao diện (WAKE_TAP_MS)
  const [waking, setWaking] = useState(false)

  // Nút Back của điện thoại đóng bảng đang mở (back-close.ts). Bảng phin, bàn nhóm, thiệp tự lo trong file của nó
  useBackClose(panelOpen, () => setPanelOpen(false))
  useBackClose(menuOpen, () => setMenuOpen(false))
  useBackClose(volumeOpen, () => setVolumeOpen(false))
  useBackClose(sleepOpen, () => setSleepOpen(false))
  useBackClose(drinkOpen, () => setDrinkOpen(false))
  useBackClose(wishOpen, () => setWishOpen(false))
  useBackClose(todayOpen, () => setTodayOpen(false))
  useBackClose(chatOpen, () => setChatOpen(false))
  useBackClose(boardOpen, () => setBoardOpen(false))
  useBackClose(updatesOpen, () => setUpdatesOpen(false))
  useBackClose(diaryOpen, () => setDiaryOpen(false))
  useBackClose(shelfOpen, () => setShelfOpen(false))
  useBackClose(zenList, () => setZenList(false))
  useBackClose(postcard !== null, closePostcard)

  // Không đụng chuột/phím một lúc → giấu dock, thanh trên và con trỏ (như YouTube). Màn dọc thì chỉ mờ đi
  useEffect(() => {
    let asleep = false
    let wakeTimer: number | undefined
    const wake = (e?: Event) => {
      // Chạm đầu tiên lúc nút đang ẩn chỉ để gọi nút lên: không thì ngón tay trúng nút không nhìn thấy
      if (asleep && e?.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') setWaking(true)
      asleep = false
      setIdle(false)
      window.clearTimeout(idleTimer.current)
      idleTimer.current = window.setTimeout(() => {
        asleep = true
        setIdle(true)
      }, window.matchMedia(LOWLAND_QUERY).matches ? IDLE_LOW_MS : IDLE_MS)
    }
    // click tới ngay sau pointerup, nên chờ thêm một nhịp rồi mới cho các nút nhận chạm
    const awake = () => {
      window.clearTimeout(wakeTimer)
      wakeTimer = window.setTimeout(() => setWaking(false), WAKE_TAP_MS)
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    events.forEach((e) => window.addEventListener(e, wake, {passive: true}))
    window.addEventListener('pointerup', awake)
    window.addEventListener('pointercancel', awake)
    wake()
    return () => {
      events.forEach((e) => window.removeEventListener(e, wake))
      window.removeEventListener('pointerup', awake)
      window.removeEventListener('pointercancel', awake)
      window.clearTimeout(idleTimer.current)
      window.clearTimeout(wakeTimer)
    }
  }, [])

  useEffect(() => {
    // iOS Safari không cho fullscreen phần tử thường → ẩn nút luôn
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setCanFullscreen(Boolean(document.fullscreenEnabled))
    const sync = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  // Phím tắt: Space phát/dừng · N/P chuyển bài · F fullscreen · S cài đặt · C chat · W wishlist · Esc đóng
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement
      // Phím gửi thẳng vào document (không qua phần tử nào) thì không có closest
      if (typeof el.closest !== 'function') return
      // Đang gõ chữ thì bỏ qua mọi phím tắt. Riêng thanh trượt (âm nền, âm lượng) vẫn nhận Esc để
      // đóng bảng — thanh trượt không dùng Esc vào việc gì
      const slider = el instanceof HTMLInputElement && el.type === 'range'
      if (el.closest('input, select, textarea, [contenteditable="true"]') && !(slider && e.key === 'Escape')) return
      switch (e.key) {
        case ' ':
          // Space trên nút đang focus đã tự bấm nút đó rồi
          if (el.closest('button, a')) return
          e.preventDefault()
          togglePlay()
          break
        case 'n':
        case 'N':
          next()
          break
        case 'p':
        case 'P':
          prev()
          break
        case 'f':
        case 'F':
          if (document.fullscreenEnabled) toggleFullscreen()
          break
        case 's':
        case 'S':
          setWishOpen(false)
          setChatOpen(false)
          setBoardOpen(false)
          setUpdatesOpen(false)
          setPanelOpen((o) => !o)
          break
        case 'c':
        case 'C':
          setPanelOpen(false)
          setWishOpen(false)
          setBoardOpen(false)
          setUpdatesOpen(false)
          setChatOpen((o) => !o)
          break
        case 'w':
        case 'W':
          setChatOpen(false)
          setPanelOpen(false)
          setBoardOpen(false)
          setUpdatesOpen(false)
          setWishOpen((o) => !o)
          break
        case 'h':
        case 'H':
          toggleZen()
          break
        case 'Escape':
          // Đang mở danh sách nhạc thì Esc chỉ đóng danh sách, chưa thoát Ngắm cảnh
          if (zenList) {
            setZenList(false)
            break
          }
          setZen(false)
          setGroupView(false)
          setVolumeOpen(false)
          setChatOpen(false)
          setPanelOpen(false)
          setBoardOpen(false)
          setUpdatesOpen(false)
          setShelfOpen(false)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePlay, next, prev, toggleFullscreen, toggleZen, zenList])

  // Đang phát nhạc hoặc đang pha phin thì giữ màn hình không tự tắt (trình duyệt tự nhả khi tab ẩn)
  const keepAwake = playing || Boolean(brewInfo?.running && !brewInfo.paused)
  useEffect(() => {
    if (!keepAwake || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const acquire = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (cancelled) void l.release()
          else lock = l
        })
        .catch(() => {})
    }
    acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [keepAwake])

  // Tên bài lên tiêu đề tab — làm việc ở tab khác vẫn biết đang nghe gì
  const baseTitle = useRef('')
  useEffect(() => {
    if (!baseTitle.current) baseTitle.current = document.title
    // Đồng hồ phin đang chạy → thời gian còn lại đứng đầu tiêu đề tab
    const music = started ? `${playing ? '▶' : '❚❚'} ${track.title} · Chill` : baseTitle.current
    document.title = focusLabel ? `${focusLabel} · ${music}` : music
  }, [started, playing, track.title, focusLabel])
  useEffect(() => () => void (document.title = baseTitle.current || document.title), [])

  // <html lang> theo ngôn ngữ đang chọn (layout gốc là "en")
  useEffect(() => {
    document.documentElement.lang = lang
    return () => {
      document.documentElement.lang = 'en'
    }
  }, [lang])

  const timeLabel = t.room.times[time]
  const weatherLabel = t.room.weathers[weather]
  const ambienceLabel = t.room.ambience[AMBIENCE_FOR[ambWeather].kind]
  const mixShown = effectiveMix ?? sceneMix(ambience, AMBIENCE_FOR[ambWeather].kind)
  const mixPreset = presetOf(effectiveMix)
  const progress = duration ? Math.min(1, position / duration) : 0
  const stationLabel = queueLabel ?? stationNameOf(playingStation, lang)
  const hideUi = idle && started && !panelOpen && !volumeOpen && !sleepOpen && !sleepNudge && !showHintTip && !wishOpen && !todayOpen && !chatOpen && !boardOpen && !updatesOpen && !diaryOpen && !shelfOpen && !updatesToast && !focusOpen && !drinkOpen && !menuOpen && !(guideHold && activeGuide) && !hovering
  // hideUi = khách để yên (nhãn, lấp lánh trong cảnh lui đi). Thanh trên và thanh nhạc chỉ giấu hẳn khi nằm đè lên cảnh
  const barsHidden = hideUi && !upright
  // Chỉ tính là đã mời khi khách thật sự thấy: dải đang hiện và khách đang ở tab này
  const listenSeen = useRef(false)
  const tripStripSeen = tripStripShown && !listenSent && !barsHidden ? tripStripPlace : null
  useEffect(() => {
    if (!tripStripSeen || listenSeen.current) return
    const seen = () => {
      if (document.hidden || listenSeen.current) return
      listenSeen.current = true
      trackEvent({name: 'Chill Trip', props: {action: 'offer', place: tripStripSeen, from: 'listen'}})
    }
    seen()
    document.addEventListener('visibilitychange', seen)
    return () => document.removeEventListener('visibilitychange', seen)
  }, [tripStripSeen])
  // Nút ☕ (DonateNudge.tsx) cạnh nút quay lại ở góc trái trên: khách đã mời trong 30 ngày thì
  // ẩn, trừ ngày đầu (nút thành "Cảm ơn bạn"). Màn chào cũng có (bấm là vào quán + mở bước mời)
  const donateShown = donateFlag && (myCup || !gaveHide)
  const openDonate = () => {
    setPanelOpen(false)
    setBoardOpen(false)
    setUpdatesOpen(false)
    setChatOpen(false)
    setMenuOpen(false)
    setWishOpen(true)
    askDonate(!entered ? 'welcome' : focusPhase !== null ? 'button-brewing' : 'button')
  }
  // Lời mời chỉ hiện (và chỉ tính giờ) khi khách thấy được nó: không bảng nào đang mở, giao
  // diện không tự ẩn. Gợi ý Settings tự giữ giao diện lại nên không phụ thuộc hideUi
  // Mướp đang mời xem kênh YouTube thì gợi ý đợi
  const guideVisible = entered && !zen && !guideBusy && !ytOpen && (activeGuide === 'settings' || !hideUi)
  const guideOn = (step: GuideStep) => activeGuide === step && guideVisible && !guideMuted
  useEffect(() => {
    if (!guide || !guideVisible) return
    const t0 = performance.now()
    const id = window.setTimeout(() => setGuide(null), Math.max(0, guideLeft.current))
    return () => {
      window.clearTimeout(id)
      guideLeft.current -= performance.now() - t0
    }
  }, [guide, guideVisible])
  // ---------- Mướp mời xem kênh YouTube (yt-invite.ts, công tắc ytInviteOpen) ----------

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const param = q.get('yt')
    const on = param ? param === '1' : ytInviteOn
    /* eslint-disable react-hooks/set-state-in-effect -- đọc URL sau khi hydrate */
    setYtFlag(on)
    setYtPreview(param === '1')
    /* eslint-enable react-hooks/set-state-in-effect */
    // Khách vừa từ YouTube sang thì biết kênh rồi, lần ghé này không mời
    if (sourceOf({ref: q.get('ref') ?? q.get('utm_source') ?? '', referrer: document.referrer}) === 'youtube') ytMarked.current = true
  }, [ytInviteOn])
  // Chỗ để bong bóng đứng: quán yên, mèo ở nhà và nằm trong khung, không chạy phin
  const ytRoom = ytFlag && catQuiet && !catMuted && focusLabel === null && catTrip === 'home' && !catBusy && !tetOpen && !sleepOpen && !postcard && !tripOffer && !cardOpen && !cardDue && !catSay && !!catBox
  // Gợi ý làm quen chỉ đếm giờ khi giao diện đang hiện. Khách ngồi nghe yên (điện thoại) thì gợi ý
  // bị ẩn mà vẫn giữ chỗ mãi → gợi ý đang ẩn không chặn lời mời
  const ytGuideClear = activeGuide ? hideUi && activeGuide !== 'settings' : ytPreview || !guideNext
  // Lúc bắt đầu mời còn phải nhường: gợi ý làm quen, câu chào đang chờ, dải tiễn mèo; và nhạc đang kêu
  const ytCalm = ytRoom && !ytOpen && (ytPreview || (ytReady && playing)) && ytGuideClear && !catGreet && !tripStripShown
  const ytAsked = useRef(false)
  useEffect(() => {
    if (!ytCalm || ytAsked.current) return
    let id = 0
    // Tab chạy nền (khách mở nhạc rồi làm việc khác): để dành tới lúc khách mở lại tab
    const arm = () => {
      window.clearTimeout(id)
      if (document.hidden) return
      id = window.setTimeout(
        () => {
          const today = dayOf(new Date())
          const state = loadYt()
          ytAsked.current = true
          if (!ytPreview) {
            if (!canInvite(state, today)) return
            saveYt(invited(state, today))
          }
          setYtOpen(true)
          setCatAnnounce(`${t.room.cat}: ${t.youtube.invite.join(' ')}`)
          catAct((scene) => scene.greetCat('wave'), speakMs(t.youtube.invite.join(' ')))
          trackEvent({name: 'Chill YouTube', props: {action: 'invite', from: 'cat'}})
        },
        ytPreview ? CAT_GREET_DELAY_MS : Math.max(CAT_GREET_DELAY_MS, guideWait(catVoice.current, Date.now())),
      )
    }
    arm()
    document.addEventListener('visibilitychange', arm)
    return () => {
      window.clearTimeout(id)
      document.removeEventListener('visibilitychange', arm)
    }
  }, [ytCalm, ytPreview, t, catAct])
  const closeYt = useCallback(() => {
    setYtOpen(false)
    setCatAnnounce('')
    catVoice.current = {...catVoice.current, lastEnd: Date.now()}
  }, [])
  // Khách mở bảng, vào phin, kéo cảnh khỏi mèo… → thôi mời lần này
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đóng theo trạng thái quán
    if (ytOpen && !ytRoom) closeYt()
  }, [ytOpen, ytRoom, closeYt])
  // Sang kênh: nhạc quán dừng để khỏi chồng tiếng
  const openYt = (from: 'cat' | 'menu') => {
    if (playing) togglePlay()
    if (!ytPreview) saveYt(answered(loadYt()))
    ytAsked.current = true
    trackEvent({name: 'Chill YouTube', props: {action: 'open', from}})
    if (from === 'cat') closeYt()
    else setMenuOpen(false)
  }
  const laterYt = () => {
    if (!ytPreview) saveYt(answered(loadYt()))
    trackEvent({name: 'Chill YouTube', props: {action: 'later', from: 'cat'}})
    closeYt()
    sayCat(t.youtube.laterReply)
  }

  // Điện thoại: nhóm "Khác" trong thực đơn — thay cho các nút đã rút khỏi màn hình
  const menuMore: {id: string; icon: string; label: string; dot?: boolean; run: () => void}[] = [
    ...(tetFlag ? [{id: 'tet', icon: '🧧', label: t.room.tetCardFull, run: () => openTet('menu')}] : []),
    {
      id: 'share',
      icon: '↗',
      label: shareCopied ? t.room.menuCopied : t.share.share,
      run: () =>
        void shareChill(t.share.title).then((copied) => {
          if (!copied) return setMenuOpen(false)
          setShareCopied(true)
          window.setTimeout(() => setShareCopied(false), 1500)
        }),
    },
    ...(updates.length > 0
      ? [
          {
            id: 'updates',
            icon: '✦',
            label: t.updates.button,
            dot: updatesSeen.dot,
            run: () => {
              setMenuOpen(false)
              openUpdates('button')
            },
          },
        ]
      : []),
    {
      id: 'wish',
      icon: '✎',
      label: t.wish.label,
      run: () => {
        setMenuOpen(false)
        setPanelOpen(false)
        setBoardOpen(false)
        setUpdatesOpen(false)
        setChatOpen(false)
        setWishOpen(true)
      },
    },
    // Quán gọn: nút Góp ý không còn ở góc màn hình → lối mời cà phê đi thẳng từ đây
    ...(compact && hasDonate()
      ? [
          {
            id: 'donate',
            icon: '☕',
            label: t.wish.buyCoffee,
            run: () => {
              setMenuOpen(false)
              setPanelOpen(false)
              setBoardOpen(false)
              setUpdatesOpen(false)
              setChatOpen(false)
              setWishOpen(true)
              askDonate('menu')
            },
          },
        ]
      : []),
    ...(tableAvailable && !tableMembers
      ? [
          {
            id: 'table',
            icon: '☷',
            label: t.table.inviteLabel,
            run: () => {
              setMenuOpen(false)
              setTableSignal((n) => n + 1)
            },
          },
        ]
      : []),
    ...(canFullscreen
      ? [
          {
            id: 'fullscreen',
            icon: '⛶',
            // Bỏ phần gợi ý phím tắt "(F)" — điện thoại không có bàn phím
            label: (fullscreen ? t.room.exitFullscreen : t.room.fullscreen).replace(/\s*\(.*\)$/, ''),
            run: () => {
              setMenuOpen(false)
              toggleFullscreen()
            },
          },
        ]
      : []),
  ]
  // Quán gọn: dòng công tắc trong Thực đơn, chỉ những nhóm Studio đang mở
  // Bật / tắt 1 nhóm trong Thực đơn. Đang tự gọn khi pha: nhóm đang bị cất mà khách bật thì hiện
  // ngay cho phin này (tidyKeep), và ghi là khách muốn bày nhóm đó
  const toggleGroup = (g: LayoutGroup) => {
    const show = !lay[g]
    if (tidyNow) setTidyKeep((k) => (show ? [...k.filter((x) => x !== g), g] : k.filter((x) => x !== g)))
    changeLayout((st) => setGroup(st, g, show), 'user')
  }
  const layoutRows: LayoutGroup[] = [...(shelfStudio ? (['shelf'] as const) : []), ...(diaryAvailable ? (['diary'] as const) : []), ...(tableAvailable ? (['table'] as const) : []), 'hints']
  // Thực đơn của quán: ở đây có gì — bấm 1 dòng thì quán chỉ chỗ (xem guide.ts). Điện thoại: nút
  // nằm cuối hàng trên và mang luôn chấm "có gì mới" (nút Có gì mới đã chui vào thực đơn)
  const menuButton = (
    <button
      data-chill-menu
      type="button"
      onClick={() => {
        if (!menuOpen) {
          setPanelOpen(false)
          setVolumeOpen(false)
          trackEvent({name: 'Chill Guide', props: {action: 'menu', step: 'open'}})
        }
        setMenuOpen((o) => !o)
      }}
      aria-expanded={menuOpen}
      aria-controls="chill-menu"
      className={`relative flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 backdrop-blur transition focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 ${
        compact
          ? `text-xs font-medium text-white/90 hover:bg-black/65 ${menuOpen ? 'bg-black/70' : 'bg-black/45'}`
          : `border font-mono text-[10px] uppercase tracking-[0.18em] text-[#f6dcbd] hover:border-[#e8b27d]/80 hover:text-white sm:text-[11px] ${menuOpen ? 'border-[#e8b27d]/80 bg-[#2a1f18]/90' : 'border-[#e8b27d]/45 bg-[#2a1f18]/75'}`
      }`}
    >
      <MenuCardIcon />
      {t.room.menu}
      {updatesSeen.dot && <span aria-hidden className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-black/40 bg-[#f08a5d] ${compact ? '' : 'sm:hidden'}`} />}
    </button>
  )
  // Tab "Của tôi" đứng đầu dãy trạm, chỉ hiện khi đã thả tim ít nhất 1 bài còn trong kho
  const mineTabButton =
    favIds.length > 0 ? (
      <button
        type="button"
        role="radio"
        aria-checked={showMine}
        tabIndex={showMine ? 0 : -1}
        onClick={() => setMineTab(true)}
        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition touch:min-h-11 ${
          showMine ? 'border-rose-300/50 bg-rose-300/10 text-rose-100' : 'border-white/10 text-[#a79e94] hover:border-white/25 hover:text-[#ede6dd]'
        }`}
      >
        {pixelFlag ? (
          <PixelHeart filled scale={2} />
        ) : (
          <span className="text-rose-300">
            <HeartIcon filled size={12} />
          </span>
        )}
        {t.room.favTab}
        <span className="font-mono text-[11px] tabular-nums opacity-70">{favIds.length}</span>
        {playingFrom === 'mine' && <EqualizerIcon small />}
      </button>
    ) : null
  const toggleRepeat = () => {
    const on = !repeatOne
    setRepeatOne(on)
    trackEvent({name: 'Chill Fav', props: {action: on ? 'repeat-on' : 'repeat-off'}})
  }
  // Dãy trạm nhạc (tab Music và danh sách Ngắm cảnh): một hàng cuộn ngang (ScrollRow). Chip của
  // nơi nhạc đang phát có 3 vạch sóng nhỏ, để đang xem trạm khác vẫn biết nhạc phát ở đâu
  const stationChips = (
    <ScrollRow role="radiogroup" aria-label={t.room.stationAria} selectedKey={showMine ? 'mine' : station} revealStart={mineReveal} className="flex-1">
      {mineTabButton}
      {STATIONS.map((st) => {
        const count = tracks.filter((t) => stationOf(t) === st.id).length
        const on = !showMine && st.id === station
        if (count === 0) return null
        return (
          <button
            key={st.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => pickStation(st.id)}
            className={`flex items-center rounded-full border px-3 py-1.5 text-[13px] transition touch:min-h-11 ${
              st.id === 'noel' ? noelTabClass(on) : on ? 'border-[#e8b27d]/60 bg-[#e8b27d]/15 text-[#f3cfa8]' : 'border-white/10 text-[#a79e94] hover:border-white/25 hover:text-[#ede6dd]'
            }`}
          >
            {st.id === 'noel' && (
              <>
                <NoelTabLights />
                <EventStar />
              </>
            )}
            {stationName(st, lang, 'short')}
            {freshStations.has(st.id) ? (
              <NewStationBadge />
            ) : (
              hasUnseenNew(st.id) && (
                <>
                  <span aria-hidden className="ml-1.5 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-[#9fdcbc]" />
                  <span className="sr-only">, {t.room.newInStation}</span>
                </>
              )
            )}
            {playingFrom === st.id && <EqualizerIcon small />}
          </button>
        )
      })}
    </ScrollRow>
  )
  // Dãy trạm tự xuống dòng (stationGridOpen): thấy hết mọi trạm, không cuộn ngang. Của tôi, Noel và
  // các trạm là cùng một loại chip (cùng radiogroup, phím mũi tên theo radio-keys.ts đi Của tôi →
  // Noel → các trạm). Chip rộng theo chữ rồi giãn cho đầy hàng, nên số trạm lẻ / chẵn, VI / EN đều
  // không để ô thủng. Đang chọn luôn tô đặc: trạm hổ phách (chữ tối 8,85:1), Của tôi hồng, Noel đang
  // chọn cũng hổ phách (giữ dây đèn), để chỉ có một kiểu "đang chọn". Trạm mới mở / có bài mới: nhãn
  // chữ "Mới" ở góc chip, không chiếm chỗ chữ. `extra` (nút Lặp / Trộn của bảng Cài đặt) đứng một mình
  // trên dòng tiêu đề; không có `extra` (danh sách Ngắm cảnh) thì bỏ dòng tiêu đề cho gọn
  const stationGrid = (extra: React.ReactNode) => {
    const chip = 'relative flex h-9 min-w-0 flex-auto items-center justify-center gap-1.5 rounded-full px-3 text-[13px] transition touch:h-11'
    return (
      <div className="min-w-0 flex-1">
        {extra && (
          <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
            <span aria-hidden className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#a79e94]">
              {t.room.stationAria}
            </span>
            <span className="flex items-center gap-1">{extra}</span>
          </div>
        )}
        <div role="radiogroup" aria-label={t.room.stationAria} className={`flex flex-wrap gap-1.5 ${extra ? '' : 'pt-1.5'}`}>
          {favIds.length > 0 && (
            <button
              type="button"
              role="radio"
              aria-checked={showMine}
              tabIndex={showMine ? 0 : -1}
              onClick={() => setMineTab(true)}
              className={`${chip} ${
                showMine ? 'bg-[#fda4af] font-semibold text-[#3a1018]' : 'border border-rose-300/30 bg-rose-300/[0.08] text-[#f6d6dc] hover:border-rose-300/50 hover:bg-rose-300/[0.14]'
              }`}
            >
              {pixelFlag ? (
                <PixelHeart filled mono={showMine} scale={2} />
              ) : (
                <span className={showMine ? '' : 'text-rose-300'}>
                  <HeartIcon filled size={12} />
                </span>
              )}
              {t.room.favTab}
              <span className="font-mono text-[11px] tabular-nums opacity-70">{favIds.length}</span>
              {playingFrom === 'mine' && (
                <span className="-ml-1.5 flex shrink-0">
                  <EqualizerIcon small dark={showMine} />
                </span>
              )}
            </button>
          )}
          {STATIONS.map((st) => {
            if (!tracks.some((tr) => stationOf(tr) === st.id)) return null
            const on = !showMine && st.id === station
            const noel = st.id === 'noel'
            const fresh = freshStations.has(st.id)
            return (
              <button
                key={st.id}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                onClick={() => pickStation(st.id)}
                className={`${chip} ${
                  on
                    ? 'bg-[#e8b27d] font-semibold text-[#2a1a10]'
                    : noel
                      ? `border ${noelTabClass(false)}`
                      : 'bg-white/[0.07] text-[#c9c0b6] hover:bg-white/[0.12] hover:text-[#ede6dd]'
                }`}
              >
                {noel && (
                  <>
                    <NoelTabLights />
                    <EventStar mono={on} />
                  </>
                )}
                <span className="truncate">{stationName(st, lang, 'short')}</span>
                {(fresh || hasUnseenNew(st.id)) && (
                  <>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -right-1 -top-1.5 rounded-full bg-[#9fdcbc] px-1.5 text-[9.5px] font-bold uppercase leading-[14px] tracking-[0.04em] text-[#123524]"
                    >
                      {t.room.newTrack}
                    </span>
                    <span className="sr-only">, {fresh ? t.room.newStation : t.room.newInStation}</span>
                  </>
                )}
                {/* Sóng nhỏ tự có lề trái 6px (dùng trong hàng chip cuộn); chip này đã có gap nên bù lại */}
                {playingFrom === st.id && (
                  <span className="-ml-1.5 flex shrink-0">
                    <EqualizerIcon small dark={on} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }
  const repeatButton = favFlag ? (
    <ToggleIconButton on={repeatOne} label={t.room.repeatOne} onClick={toggleRepeat}>
      <RepeatOneIcon />
    </ToggleIconButton>
  ) : null
  // Vùng cuộn có lề trong nên `pad` kéo ô tìm lên đúng bằng lề đó (-top), nếu không chữ lọt phía trên.
  // Ô tìm bài, dính ở đầu vùng cuộn: mở bảng là danh sách cuộn tới bài đang phát, ô tìm vẫn phải thấy.
  // Chữ 16px để iPhone không tự phóng to trang khi chạm vào ô
  const searchField = (id: string, pad: string) => (
    <div className={`sticky z-10 bg-[#16131a] ${pad}`}>
      <div className="relative">
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#a79e94]">
          <path d="M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM10.5 10.5l3 3" />
        </svg>
        <input
          id={id}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={60}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            // Bộ gõ tiếng Việt đang ghép chữ thì để yên
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter') e.currentTarget.blur()
            else if (e.key === 'Escape') {
              if (search) setSearch('')
              else e.currentTarget.blur()
            }
          }}
          placeholder={t.room.searchHint}
          aria-label={t.room.searchAria}
          className="h-11 w-full rounded-lg border border-white/15 bg-white/[0.06] pl-9 pr-11 text-base text-[#ede6dd] placeholder:text-sm placeholder:text-[#a79e94] focus-visible:outline-2 focus-visible:outline-[#e8b27d]"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              document.getElementById(id)?.focus()
            }}
            aria-label={t.room.searchClear}
            title={t.room.searchClear}
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-lg text-[#a79e94] transition hover:text-[#ede6dd] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#e8b27d]"
          >
            <CloseIcon />
          </button>
        )}
      </div>
    </div>
  )
  // Dòng trên danh sách: số bài, và tag "Mới" khi trạm có bài mới (bấm để chỉ xem bài mới)
  const listHead = (
    <div className={`flex items-center justify-between gap-3 ${newCount > 0 && !searching ? 'min-h-11' : 'min-h-8'}`}>
      <p aria-live="polite" className="text-xs text-[#a79e94]">
        {searching ? (foundRows.length ? t.room.searchFound(foundRows.length) : t.room.searchNone) : showMine ? t.room.songCount(favRows.length) : showNew ? t.room.newSongs(newCount) : `${t.room.songCount(stationList.length)} · A–Z`}
      </p>
      {newCount > 0 && !searching && (
        <button
          type="button"
          aria-pressed={showNew}
          onClick={() => setNewOnly((on) => !on)}
          className="group -mr-1 flex min-h-11 shrink-0 items-center px-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#e8b27d]"
        >
          <span
            className={`flex items-center gap-1.5 rounded-full border px-2.5 text-xs leading-6 transition ${
              showNew ? 'border-[#9fdcbc] bg-[#9fdcbc] font-semibold text-[#123524]' : 'border-[#9fdcbc]/40 bg-[#9fdcbc]/10 text-[#9fdcbc] group-hover:bg-[#9fdcbc]/20'
            }`}
          >
            {t.room.newTrack}
            <span className="font-mono text-[11px] tabular-nums">{newCount}</span>
          </span>
        </button>
      )}
    </div>
  )
  // Một hàng trong danh sách bài. Bài đang phát (đã bấm phát, kể cả đang tạm dừng): nền cam nhạt,
  // vạch cam mép trái, tên cam; đang kêu thì sóng nhạc thay số thứ tự, tạm dừng thì số màu cam.
  // Rê chuột / focus bàn phím: số thành ▶ (bài đang kêu thì ⏸). Màn chạm không có hover — cả hàng
  // vẫn là nút chạm-là-phát, nên không cần icon riêng
  const trackRow = ({tr, i}: {tr: Track; i: number}, pos: number, zenRow = false) => {
    const active = i === index
    // Danh sách A–Z: cột đầu là chữ cái ở bài đầu mỗi nhóm. "Của tôi" và kết quả tìm vẫn đánh số
    const letter = letterOf(tr)
    const lead = searching || showMine ? String(pos + 1).padStart(2, '0') : pos === 0 || letterOf(shownList[pos - 1].tr) !== letter ? letter : ''
    const lettered = !searching && !showMine
    const newQuiet = showNew || (!searching && freshStations.has(stationOf(tr)))
    const vocalQuiet = !searching && !showMine && VOCAL_STATIONS.has(stationOf(tr))
    const where = searching ? stationNameOf(stationOf(tr), lang, 'short') : null
    const current = active && started
    const sounding = current && playing
    return (
      <li key={tr.id} data-current={current ? '' : undefined} className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => (active && started ? togglePlay() : pickRow(i))}
          aria-current={active ? 'true' : undefined}
          className={`group grid min-w-0 flex-1 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 text-left transition ${zenRow ? 'min-h-11 py-2' : 'py-2.5'} ${
            current ? 'bg-[#e8b27d]/10 shadow-[inset_2px_0_0_#e8b27d] hover:bg-[#e8b27d]/[0.14]' : active ? 'bg-white/[0.06] hover:bg-white/[0.08]' : 'hover:bg-white/[0.05]'
          }`}
        >
          <span className="relative flex h-5 items-center justify-center font-mono text-xs tabular-nums">
            <span className={`flex items-center group-hover:invisible group-focus-visible:invisible ${current || lettered ? 'text-[#e8b27d]' : 'text-[#a79e94]'}`}>
              {sounding ? <EqualizerIcon /> : lead}
            </span>
            <span aria-hidden className="invisible absolute inset-0 flex items-center justify-center text-[#ede6dd] group-hover:visible group-focus-visible:visible">
              {sounding ? <PauseIcon small /> : <PlayIcon small />}
            </span>
          </span>
          {zenRow ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={`block truncate text-sm ${current ? 'font-medium text-[#e8b27d]' : active ? 'font-medium text-[#f3cfa8]' : 'text-[#ede6dd]'}`}>{tr.title}</span>
              <NewBadge track={tr} quiet={newQuiet} />
              <VocalBadge track={tr} quiet={vocalQuiet} />
              <HotBadge stat={plays?.get(tr.id)} />
              {where && <span className="shrink-0 text-xs text-[#a79e94]">{where}</span>}
            </span>
          ) : (
            <span className="min-w-0">
              <span className={`block truncate text-sm font-medium ${current ? 'text-[#e8b27d]' : active ? 'text-[#f3cfa8]' : ''}`}>{tr.title}</span>
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-[#a79e94]">
                <NewBadge track={tr} quiet={newQuiet} />
                <VocalBadge track={tr} quiet={vocalQuiet} />
                <HotBadge stat={plays?.get(tr.id)} />
                {where && <span className="shrink-0 text-[#d8c3ac]">{where}</span>}
                <span className="truncate">{tr.mood}</span>
              </span>
            </span>
          )}
          <span className="flex flex-col items-end">
            <span className="font-mono text-xs tabular-nums text-[#a79e94]">{tr.duration ? formatTime(tr.duration) : '–:––'}</span>
            <PlayMeter stat={plays?.get(tr.id)} />
          </span>
        </button>
        {favFlag && <FavButton pixel={pixelFlag} on={isFav(tr.id)} title={tr.title} onToggle={() => toggleFavId(tr.id, 'list')} />}
        {!zenRow && brewFlag && !favFlag && <AddTrackButton inList={brewMusicApi.prefs.lists[brewMusicApi.prefs.active].ids.includes(tr.id)} title={tr.title} onToggle={() => brewMusicApi.toggleInList(tr.id)} />}
      </li>
    )
  }
  const fade = `transition-opacity duration-700 ${barsHidden || !entered ? 'pointer-events-none opacity-0' : `${waking && !upright ? 'pointer-events-none' : ''} ${hideUi ? 'opacity-85' : 'opacity-100'}`}`
  // Đang pha phin: thanh trên lui xuống, rê chuột là rõ lại
  const topFade = brewing && !barsHidden && !(waking && !upright) && entered && !hovering && !focusOpen && !menuOpen ? 'opacity-60 transition-opacity duration-700 focus-within:opacity-100' : fade
  // Hàng nhạc trong tấm đồng hồ: như thanh nhạc, gọn hơn
  const brewMusic = (
    <div className="flex items-center gap-2 sm:gap-3">
      <span className="hidden sm:contents xl:hidden">
        <RoundButton label={t.room.prev} onClick={prev}>
          <PrevIcon />
        </RoundButton>
      </span>
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? t.focus.musicPause : t.focus.musicPlay}
        title={`${playing ? t.focus.musicPause : t.focus.musicPlay} (Space)`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e8b27d]/50 text-[#f3cfa8] transition hover:bg-[#e8b27d]/10 focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 touch:w-11"
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <RoundButton label={t.room.next} onClick={next}>
        <NextIcon />
      </RoundButton>
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[10px] uppercase tracking-[0.2em] text-[#a79e94]">
          {stationLabel} · {playingPos + 1}/{playingList.length}
        </p>
        <p className="truncate text-sm font-semibold">{track.title}</p>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label={t.room.volume}
        className="hidden w-24 accent-[#e8b27d] md:block lg:hidden touch:h-11"
      />
      {queue?.key.startsWith('suggest:') && queueOn && (
        <RoundButton label={t.brew.rerollShort} onClick={rerollPlaying}>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden>
            <path d="M1.5 4.5h3l6 7h4M1.5 11.5h3l1.8-2.1M8.7 6.6l1.8-2.1h4M12.5 2.5l2 2-2 2M12.5 9.5l2 2-2 2" />
          </svg>
        </RoundButton>
      )}
      {/* Bật Bài của tôi: tim là nút lưu duy nhất ngoài bảng chọn nhạc của phin — nút "+" (thêm vào
          danh sách của phin) chỉ còn trong bảng chọn, để khách không gặp hai nút lưu cạnh nhau */}
      {favFlag && <FavButton pixel={pixelFlag} round on={isFav(track.id)} title={track.title} onToggle={() => toggleFavId(track.id, 'bar')} />}
      {queue?.key.startsWith('list:') && queueOn ? (
        <RoundButton label={t.brew.openList} onClick={() => brewMusicApi.setPickerOpen(true)}>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden>
            <path d="M2 4h9M2 8h9M2 12h6M13 8v5" />
          </svg>
        </RoundButton>
      ) : (
        !favFlag && <AddTrackButton inList={brewMusicApi.prefs.lists[brewMusicApi.prefs.active].ids.includes(track.id)} title={track.title} onToggle={() => brewMusicApi.toggleInList(track.id)} />
      )}
      <RoundButton
        label={t.room.settings}
        onClick={() => {
          setWishOpen(false)
          setChatOpen(false)
          setPanelOpen((o) => !o)
        }}
      >
        <SlidersIcon />
      </RoundButton>
    </div>
  )
  // Tập trung một chạm: hàng nhạc riêng dưới hàng phin — nút dừng nhạc của riêng nó, bấm tên bài để đổi nhạc
  const brewMusicLite = (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-[#a79e94]">{t.brew.music}</span>
      <RoundButton label={playing ? t.focus.musicPause : t.focus.musicPlay} onClick={togglePlay}>
        {playing ? <PauseIcon small /> : <PlayIcon small />}
      </RoundButton>
      <RoundButton label={t.room.next} onClick={next}>
        <NextIcon />
      </RoundButton>
      <button
        type="button"
        onClick={() => {
          if (queue?.key.startsWith('list:') && queueOn) return brewMusicApi.setPickerOpen(true)
          setWishOpen(false)
          setChatOpen(false)
          setPanelTab('music')
          setPanelOpen(true)
        }}
        aria-label={t.focus.changeMusic(track.title, `${stationLabel} ${playingPos + 1}/${playingList.length}`)}
        title={t.room.trackList}
        className="min-w-0 flex-1 rounded-lg px-1 text-left transition hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:min-h-11"
      >
        <span className="block truncate text-sm font-semibold text-[#ede6dd]">{track.title}</span>
        <span className="block truncate font-mono text-[10px] uppercase tracking-[0.2em] text-[#a79e94]">
          {stationLabel} · {playingPos + 1}/{playingList.length}
        </span>
      </button>
      {favFlag && <FavButton pixel={pixelFlag} round on={isFav(track.id)} title={track.title} onToggle={() => toggleFavId(track.id, 'bar')} />}
    </div>
  )
  const hoverProps = {onPointerEnter: () => setHovering(true), onPointerLeave: () => setHovering(false)}

  return (
    <div className={`chill-root relative h-dvh w-full select-none overflow-clip bg-[#16131a] text-[#ede6dd] ${hideUi || (zen && idle && !zenList) ? 'cursor-none' : ''}`}>
      <h1 className="sr-only">Chill for work — slow morning, strong coffee</h1>

      {/* Ngang: cảnh phủ kín màn hình. Dọc (điện thoại): khung cảnh nằm giữa thanh trên và
          thanh nhạc; màn chào thấy trọn cảnh, vào quán thì cảnh phóng to cao bằng khung
          (mở đầu ở chỗ người ngồi), kéo ngang để nhìn sang mèo / cửa sổ — xem `fit` */}
      <div
        ref={wrapRef}
        onPointerDown={onPanDown}
        onPointerMove={onPanMove}
        onPointerUp={onPanUp}
        onPointerCancel={onPanUp}
        className={`absolute inset-0 overflow-hidden portrait:bottom-[11rem] portrait:top-[6.5rem] max-sm:portrait:top-[5.25rem] portrait:[touch-action:none] ${toyOut ? 'cursor-none' : canPan && entered ? 'portrait:cursor-grab portrait:active:cursor-grabbing' : ''}`}
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full object-cover portrait:bottom-auto portrait:top-1/2 portrait:aspect-video portrait:h-auto portrait:-translate-y-1/2 portrait:transition-transform portrait:duration-700 portrait:ease-out"
        role="img"
        aria-label={
          groupView && table
            ? t.room.canvasTable(table.seated.map((f) => `${f.name} ${t.room.status[f.status] ?? ''}`).join(', '), table.rest.length)
            : theme === 'tet'
              ? t.room.canvasTet(shownSeat === 'girl')
              : t.room.canvasCounter(dest.name, timeLabel.toLowerCase(), weatherLabel.toLowerCase(), shownSeat === 'girl')
        }
      />
      </div>

      {/* Cửa sổ nổi đang mở: tab gốc nhắc chỗ quán đang phát + nút đưa về */}
      {miniOpen && (
        <>
          {miniWin && (
            <MiniPlayer
              win={miniWin}
              source={canvasRef}
              draw={drawRef}
              tracks={tracks}
              plays={plays}
              index={index}
              station={`${stationLabel} · ${dest.name}`}
              brew={brewFlag ? brewInfo : null}
              controls={brewControls}
              queue={queueOn && queue ? {label: queue.label, indices: queueIdx} : null}
              playing={playing}
              onTogglePlay={togglePlay}
              onPrev={prev}
              onNext={next}
              onPick={pickMini}
              onClose={closeMini}
            />
          )}
          <MiniVideoSync video={miniVideoRef} open={miniVideoOn} title={track.title} station={`${stationLabel} · ${dest.name}`} timer={!brewFlag || !brewInfo || !(brewInfo.running || brewInfo.finished) ? null : brewInfo.finished ? {clock: '', progress: 1, rest: true, paused: false, label: t.focus.doneTitle(brewInfo.finished.minutes)} : {clock: brewInfo.clock, progress: brewInfo.progress, rest: brewInfo.rest, paused: brewInfo.paused}} playing={playing} onToggle={togglePlay} />
          <div role="status" className="absolute left-1/2 top-16 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/60 py-1.5 pl-4 pr-1.5 text-sm text-[#f3ece4] backdrop-blur">
            {t.room.miniHere}
            <button type="button" onClick={closeAnyMini} className="rounded-full bg-[#e8b27d] px-3 py-1 text-xs font-medium text-[#1a1410] transition hover:bg-[#f0c494]">
              {t.room.miniBack}
            </button>
          </div>
        </>
      )}

      {/* Zen: công tắc nổi một mình ở góc, chỉ hiện khi vừa nhích chuột / chạm */}
      {zen && (
        <div
          className={`absolute right-3 top-3 z-40 flex flex-col items-end gap-2 transition-opacity duration-500 sm:right-5 sm:top-5 ${
            idle && !zenTip && !zenList ? 'pointer-events-none opacity-0' : waking ? 'pointer-events-none opacity-100' : 'opacity-100'
          }`}
        >
          <ZenToggle on onToggle={toggleZen} floating />
          {zenTip && (
            <p role="status" className="rounded-md bg-black/55 px-2.5 py-1.5 text-[11px] text-[#f6dcbd] backdrop-blur">
              {t.zen.tip}
            </p>
          )}
        </div>
      )}

      {/* Ngắm cảnh: thanh nhạc gọn giữa đáy — lùi / phát / sang bài, tên bài, mở danh sách.
          Luôn hiện để đổi nhạc được ngay; để yên thì mờ còn 65% (vẫn đọc được tên bài),
          rê chuột / chạm là rõ lại. Bấm ra ngoài là đóng danh sách.
          Màn thấp nằm ngang: sát đáy hơn và né mèo như thanh nhạc (zenDodge) */}
      {zen && (
        <div
          ref={zenBarRef}
          style={zenDodge}
          className={`absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 w-[min(420px,calc(100vw-24px))] -translate-x-1/2 transition-opacity duration-700 lowland:bottom-[max(0.5rem,env(safe-area-inset-bottom))] ${
            idle && !zenTip && !zenList ? 'opacity-65 hover:opacity-100 focus-within:opacity-100' : 'opacity-100'
          }`}
        >
          {zenList && (
            <div data-list-scroll className="scroll-pt-16 mb-2 max-h-[min(55dvh,420px)] overflow-y-auto rounded-2xl border border-white/10 bg-[#16131a]/95 p-3 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] backdrop-blur-md">
              {searchField('chill-zen-search', '-top-3 -mx-3 -mt-3 px-3 pb-2 pt-3')}
              {!searching && (gridFlag ? stationGrid(null) : stationChips)}
              {listHead}
              <ol className="divide-y divide-white/[0.06]">{shownList.map((row, pos) => trackRow(row, pos, true))}</ol>
            </div>
          )}
          <div className="flex h-14 items-center gap-1 rounded-2xl border border-white/10 bg-[#16131a]/80 px-2 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <button type="button" onClick={prev} aria-label={t.room.prev} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#ede6dd] transition hover:bg-white/10">
              <PrevIcon />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={`${playing ? t.room.pause : t.room.play} (Space)`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8b27d] text-[#2a1a10] transition hover:bg-[#f0c08f]"
            >
              {playing ? <PauseIcon small /> : <PlayIcon small />}
            </button>
            <button type="button" onClick={next} aria-label={t.room.next} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#ede6dd] transition hover:bg-white/10">
              <NextIcon />
            </button>
            <span className="min-w-0 flex-1 px-1.5">
              <span className="block truncate font-mono text-[10px] uppercase tracking-[0.16em] text-[#a79e94]">{stationLabel}</span>
              <span className="block truncate text-sm text-[#ede6dd]">{track.title}</span>
            </span>
            {favFlag && <FavButton pixel={pixelFlag} round on={isFav(track.id)} title={track.title} onToggle={() => toggleFavId(track.id, 'bar')} />}
            <button
              type="button"
              onClick={() => setZenList((o) => !o)}
              aria-label={t.room.trackList}
              aria-expanded={zenList}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition ${zenList ? 'bg-[#e8b27d]/20 text-[#f3cfa8]' : 'text-[#ede6dd] hover:bg-white/10'}`}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path d="M3 4.5h9M3 9h9M3 13.5h5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M14 8.5v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="12.6" cy="14.6" r="1.6" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Mọi nút / bảng nằm trong lớp này — Zen thì giấu cả lớp, cảnh + nhạc vẫn chạy */}
      {brewFlag && brewMusicApi.pickerOpen && (
        <MusicPicker
          api={brewMusicApi}
          tracks={tracks}
          playingId={started ? track.id : null}
          onPreview={
            brewing
              ? undefined
              : (id) => {
                  const i = tracks.findIndex((tr) => tr.id === id)
                  if (i >= 0) pickTrack(i)
                }
          }
        />
      )}
      {/* Tấm đồng hồ của Bàn pha phin (Focus.tsx đặt vào đây). Nằm ngoài lớp giao diện vì khác
          với thanh nhạc, nó không ẩn hẳn khi khách không động chuột và vẫn hiện lúc Ngắm cảnh */}
      {brewFlag && (
        <div
          ref={setBrewSlot}
          {...hoverProps}
          // Màn thấp nằm ngang: né mèo như thanh nhạc (đang mở Cài đặt thì thôi, bảng đã chiếm 436px)
          style={plateDodge && !(panelOpen && !zen) ? plateDodge : undefined}
          className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-3 sm:px-5 lowland:px-3 ${
            zen
              ? 'bottom-[calc(max(1rem,env(safe-area-inset-bottom))+84px)] lowland:bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+68px)]'
              : 'bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-5 lowland:pb-[max(0.5rem,env(safe-area-inset-bottom))]'
          } ${panelOpen && !zen ? 'sm:pr-[436px]' : wishOpen || chatOpen ? 'lg:pr-[450px]' : ''}`}
        />
      )}
      <div className={zen ? 'hidden' : 'contents'} inert={!entered}>

      {/* Màn dọc: gợi ý kéo ngang cảnh, ngay mép trên khung cảnh */}
      <p
        aria-hidden
        className={`pointer-events-none absolute left-1/2 top-[7.25rem] z-10 hidden -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#e8b27d]/40 bg-black/65 px-3 py-1.5 text-xs text-[#f3cfa8] backdrop-blur transition-opacity duration-500 portrait:flex ${
          panHint && !otherOverlay && !panelOpen ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span aria-hidden>↔</span>
        {t.room.panHint}
      </p>

      {/* Mèo đang nằm ngoài khung (màn dọc đã phóng to / đang xem bàn nhóm) → lời của mèo
          hiện thành 1 dòng phía trên cảnh thay cho bong bóng cạnh mèo */}
      {/* Lời mèo cho trình đọc màn hình: 1 vùng đọc riêng (bong bóng nhìn thấy thì aria-hidden) */}
      <p aria-live="polite" className="sr-only">
        {catAnnounce}
      </p>
      {/* Mèo trò chuyện: chạm vào dòng này (màn dọc, mèo ngoài khung) thì cảnh lia tới mèo. Chỉ cho
          chuột / cảm ứng — bàn phím, trình đọc màn hình đã có vùng đọc riêng ở trên */}
      {catSay && (!catBox || groupView) && (
        <p
          aria-hidden
          onClick={
            catTalkFlag && !groupView
              ? () => {
                  const hit = sceneRef.current?.catHitBox
                  if (hit) panTo(hit)
                }
              : undefined
          }
          className={`${catTalkFlag && !groupView && catSay.show ? 'pointer-events-auto min-h-11 cursor-pointer py-2.5' : 'pointer-events-none py-2'} absolute left-1/2 top-[10rem] z-10 w-max max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-2xl border-2 border-[#2a1a10] bg-[#fbf1d2] px-3 text-center text-sm font-semibold leading-snug text-[#2a1a10] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.7)] transition duration-500 sm:top-24 ${
            catSay.show ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="font-normal text-[#7a5a3a]">{t.room.cat}:</span> {catSay.text} 🐾
        </p>
      )}

      {/* Bàn nhóm: bảng tên trên đầu từng người + nhãn "+n" + nút quay về quầy.
          Hiện sau khi lia máy xong (~1,2 giây) để không trôi theo cảnh. */}
      {groupView && table && (
        <div className="pointer-events-none absolute inset-0 motion-safe:animate-[chill-fade-in_0.4s_ease-out_1.1s_both]">
          {table.seated.map((f) => {
            const box = seatBoxes[f.display]
            if (!box) return null
            const bubble = f.who ? bubbles[f.who] : undefined
            if (bubble) {
              // Bong bóng lời thoại pixel (cùng kiểu icon chat): nền kem, viền nâu, đuôi chỉ
              // xuống đầu; bấm là mở phòng chat đọc đủ
              return (
                <button
                  key={`b-${f.display}-${bubble.ts}`}
                  type="button"
                  onClick={() => {
                    setPanelOpen(false)
                    setWishOpen(false)
                    setChatOpen(true)
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full pb-2 text-left motion-safe:animate-[chill-pop_0.25s_ease-out]"
                  style={{left: box.left + box.width / 2, top: box.top}}
                  aria-label={`${f.name}: ${bubble.text}`}
                >
                  <span
                    className="relative block rounded-[4px] border-2 border-[#2a1d15] bg-[#fbf6ec] px-2.5 py-1.5 text-[12px] leading-snug text-[#2a1d15] shadow-[3px_3px_0_rgba(42,29,21,0.35)]"
                    style={{width: 'max-content', maxWidth: Math.max(150, Math.min(240, box.width * 2))}}
                  >
                    <span className="block text-[10px] font-medium text-[#8e623f]">{f.name}</span>
                    <span className="line-clamp-2">{clip(bubble.text)}</span>
                    <span aria-hidden className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#2a1d15] bg-[#fbf6ec]" />
                  </span>
                </button>
              )
            }
            if (f.who && typingWho.includes(f.who)) {
              // Đang gõ → bong bóng nhỏ "• • •", 3 chấm nhấp nháy lần lượt
              return (
                <span
                  key={`t-${f.display}`}
                  aria-label={t.room.typing(f.name)}
                  className="absolute -translate-x-1/2 -translate-y-full pb-2 motion-safe:animate-[chill-pop_0.25s_ease-out]"
                  style={{left: box.left + box.width / 2, top: box.top}}
                >
                  <span className="relative flex items-center gap-1 rounded-[4px] border-2 border-[#2a1d15] bg-[#fbf6ec] px-2.5 py-1.5 shadow-[3px_3px_0_rgba(42,29,21,0.35)]">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        aria-hidden
                        className="h-1.5 w-1.5 bg-[#9a6a45] motion-safe:animate-pulse"
                        style={{animationDelay: `${i * 200}ms`}}
                      />
                    ))}
                    <span aria-hidden className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#2a1d15] bg-[#fbf6ec]" />
                  </span>
                </span>
              )
            }
            // Ghế hẹp (điện thoại dọc) → chỉ tên, cắt gọn trong bề ngang ghế
            const roomy = box.width >= 120
            return (
              <span
                key={f.display}
                className="absolute flex -translate-x-1/2 -translate-y-full items-center gap-1 whitespace-nowrap rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] text-[#f6dcbd] backdrop-blur"
                style={{left: box.left + box.width / 2, top: box.top, maxWidth: roomy ? undefined : box.width - 4}}
                title={`${f.name} · ${t.room.status[f.status] ?? ''}`}
              >
                <span className="truncate">{f.name}</span>
                {roomy && <span className="text-[#a79e94]">· {t.room.status[f.status] ?? ''}</span>}
              </span>
            )
          })}
          {table.rest.length > 0 && moreBox && (
            <span
              className="pointer-events-auto absolute flex items-center justify-center whitespace-nowrap rounded-full border border-[#f6d58a] bg-[#3a2618]/90 px-2.5 py-0.5 text-xs text-[#f6d58a]"
              style={{left: moreBox.left, top: moreBox.top}}
              title={table.rest.map((f) => f.name).join(', ')}
            >
              +{table.rest.length}
            </span>
          )}
        </div>
      )}
      {/* Ở quầy: bong bóng của chính mình trên đầu người ngồi (tin mình vừa gửi) */}
      {!groupView && headBox && myBubble?.shownAt && (
        <span
          key={myBubble.sentAt}
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full pb-2 motion-safe:animate-[chill-pop_0.25s_ease-out]"
          style={{left: headBox.left + headBox.width / 2, top: headBox.top}}
        >
          <span className="relative block max-w-[min(240px,70vw)] rounded-[4px] border-2 border-[#2a1d15] bg-[#fbf6ec] px-2.5 py-1.5 text-[12px] leading-snug text-[#2a1d15] shadow-[3px_3px_0_rgba(42,29,21,0.35)]" style={{width: 'max-content'}}>
            <span className="block text-[10px] font-medium text-[#8e623f]">{t.common.you}</span>
            <span className="line-clamp-2">{clip(myBubble.text)}</span>
            <span aria-hidden className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#2a1d15] bg-[#fbf6ec]" />
          </span>
        </span>
      )}

      {/* Ở quầy: bạn cùng bàn vừa nhắn → 1 dòng xem trước dưới dây đèn (bóng của họ đang
          nháy); bấm là mở bàn nhóm để thấy bong bóng trên đầu họ */}
      {!groupView && theme === 'cafe' && latestBubble && (
        <button
          key={latestBubble.sent}
          type="button"
          onClick={() => setGroupView(true)}
          className="absolute left-1/2 top-[64px] z-10 max-w-[min(360px,calc(100vw-24px))] -translate-x-1/2 truncate rounded-[4px] border-2 border-[#2a1d15] bg-[#fbf6ec] px-2.5 py-1 text-[12px] text-[#2a1d15] shadow-[3px_3px_0_rgba(42,29,21,0.35)] motion-safe:animate-[chill-pop_0.25s_ease-out] sm:top-[76px]"
          title={t.room.seeTable}
        >
          <span className="font-medium text-[#8e623f]">{latestBubble.name}:</span> {clip(latestBubble.text, 48)}
        </button>
      )}

      {groupView && (
        <div className={`absolute left-3 top-28 z-10 sm:left-5 sm:top-20 ${fade}`}>
          <button
            type="button"
            onClick={() => setGroupView(false)}
            className="flex h-9 items-center gap-1.5 rounded-md border border-[#e8b27d]/45 bg-[#2a1f18]/80 px-3 text-xs font-medium text-[#f6dcbd] backdrop-blur transition hover:border-[#e8b27d]/80 hover:text-white"
          >
            <ArrowIcon dir="left" />
            {t.room.backToWindow}
          </button>
          {/* Gợi ý 1 lần: vách kính (cùng kiểu bong bóng "Ngắm cảnh") */}
          <div
            role="status"
            className={`absolute left-0 top-full mt-2 w-[min(290px,calc(100vw-24px))] transition duration-300 ${
              wallHint ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1 opacity-0'
            }`}
          >
            {wallHint && (
              <div className="flex items-start gap-2 rounded-xl border border-[#e8b27d]/30 bg-[#1b1a21]/95 p-3 text-left shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md">
                <span aria-hidden className="mt-0.5 text-sm leading-none">
                  🪟
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#e8b27d]">{t.room.wallTipTitle}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-[#ede6dd]">{t.room.wallTipBody}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <button
                      type="button"
                      onClick={() => chooseWall('glass')}
                      className="rounded-md bg-[#e8b27d] px-2.5 py-1 text-xs font-medium text-[#2a1d15] transition hover:bg-[#f0c08f]"
                    >
                      {t.common.tryIt}
                    </button>
                    <span className="text-[11px] text-[#a79e94]">{t.room.wallTipWhere}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setWallHint(false)}
                  aria-label={t.common.hideTip}
                  className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#a79e94] transition hover:bg-white/10 hover:text-[#ede6dd]"
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                    <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mèo trên bậu cửa: bấm (hoặc Tab + Enter) để vuốt ve — mèo ngẩng lên, kêu, tim bay lên */}
      {catBox && !groupView && !toyOut && (
        <button
          type="button"
          aria-label={catTrip === 'away' && trip.trip ? t.trip.noteAria(placeOf(trip.trip.place)) : t.room.petCat}
          onClick={onCatClick}
          onPointerEnter={() => {
            catHover.current = true
            sceneRef.current?.noticeCat()
          }}
          onPointerDown={(e) => {
            catStroke.current = {x: e.clientX, done: false, at: 0}
            startPurrHold(e)
          }}
          onPointerMove={onCatMove}
          onPointerUp={stopPurrHold}
          onPointerLeave={() => {
            catHover.current = false
            stopPurrHold()
          }}
          // Chỉ giữ bong bóng khi focus bằng bàn phím (bấm chuột cũng để focus lại trên nút)
          onFocus={(e) => (catHover.current = e.currentTarget.matches(':focus-visible'))}
          onBlur={() => (catHover.current = false)}
          onPointerCancel={stopPurrHold}
          // Nhấn giữ trên điện thoại không bật menu ngữ cảnh / khung chọn chữ
          onContextMenu={(e) => e.preventDefault()}
          // Đang pha / nghỉ: màn thấp nằm ngang có tấm đồng hồ ngay cạnh mèo → bong bóng nổi lên trên tấm
          className={`group absolute cursor-pointer touch-none rounded-2xl outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80 ${brewing && catSay ? 'z-30' : ''}`}
          style={catBox}
        >
          {catSay && <CatBubble text={catSay.text} show={catSay.show} anchor={catBox.left + catBox.width * 0.62} />}
          {/* Nhãn mời vuốt chỉ dành cho người chưa chạm vào mèo lần nào — sau đó ẩn hẳn, vì nó
              nằm đúng chỗ tim / nốt nhạc / tia lấp lánh bay lên */}
          <span
            aria-hidden
            className={`pointer-events-none absolute bottom-full left-[68%] mb-1 flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] backdrop-blur transition-opacity duration-500 motion-safe:animate-[chill-bob_2.4s_ease-in-out_infinite] sm:text-[11px] ${
              catSay || ytOpen ? 'opacity-0' : guideOn('cat') ? 'opacity-100' : catPetted ? 'opacity-0' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
            style={{transform: 'translate(-50%, 0)'}}
          >
            <PawIcon />
            {t.room.petMe}
            <span className="absolute left-1/2 top-full -ml-1 border-x-4 border-t-4 border-x-transparent border-t-black/60" />
          </span>
        </button>
      )}

      {/* Mướp mời xem kênh YouTube: đứng riêng ngoài nút mèo vì có nút bấm bên trong */}
      {ytOpen && ytRoom && catBox && (
        <div className="pointer-events-none absolute z-20" style={catBox}>
          <YoutubeBubble
            anchor={catBox.left + catBox.width * 0.62}
            onOpen={() => openYt('cat')}
            onLater={laterYt}
            onTimeout={() => {
              trackEvent({name: 'Chill YouTube', props: {action: 'timeout', from: 'cat'}})
              closeYt()
            }}
          />
        </div>
      )}

      {/* Đang cầm cần câu: nút mèo ẩn đi, lời mèo vẫn hiện ngay trên đầu mèo */}
      {catBox && !groupView && toyOut && catSay && (
        <div className="pointer-events-none absolute" style={catBox}>
          <CatBubble text={catSay.text} show={catSay.show} anchor={catBox.left + catBox.width * 0.62} />
        </div>
      )}

      {/* Cần câu lông vũ dựng cạnh mèo: bấm để cầm lên trêu mèo, bấm lại (hoặc Esc) để cất */}
      {toyBox && toyAvailable && (
        <button
          type="button"
          aria-label={toyOut ? t.room.toyPut : toyRest ? t.room.toyRest : t.room.toyPick}
          aria-pressed={toyOut}
          disabled={toyRest}
          onClick={toggleToy}
          className="group absolute cursor-pointer rounded-xl outline-none disabled:cursor-default focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80"
          style={toyBox}
        >
          {entered && !hideUi && !toySeen && !toyOut && !toyRest && lay.hints && !tidyNow && <BookSparkles />}
          <span
            aria-hidden
            className={`pointer-events-none absolute bottom-full left-1/2 mb-1 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] backdrop-blur transition-opacity duration-500 sm:text-[11px] ${
              toyOut ? (toyTip ? 'opacity-100' : 'opacity-0') : toyHint ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
            style={{transform: 'translate(-50%, 0)'}}
          >
            {toyOut ? t.room.toyHint : toyRest ? t.room.toyRest : t.room.toyPick}
          </span>
        </button>
      )}

      {/* Mèo đi chơi về: bưu thiếp dựng cạnh ba lô, bấm để nhận và lật xem */}
      {tripBox && catTrip === 'back' && !groupView && trip.trip && (
        <button
          type="button"
          aria-label={t.trip.postcardTap(placeOf(trip.trip.place))}
          onClick={openTripCard}
          className="group absolute z-10 cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80"
          style={tripBox}
        >
          {!hideUi && !tidyNow && <BookSparkles />}
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-full left-1/2 mb-1 whitespace-nowrap rounded-md border border-[#86b7d6]/50 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#cfe4f2] opacity-0 backdrop-blur transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-[11px]"
            style={{transform: 'translate(-50%, 0)'}}
          >
            {t.trip.postcardTap(placeOf(trip.trip.place))}
          </span>
        </button>
      )}

      {/* Phin + ly trên quầy: bấm để chọn món mình thích — nước trong ly đổi theo, ly trong sổ
          nhật ký cũng đổi theo. Người chưa chọn lần nào thấy nhãn mời như nhãn "vuốt mèo" */}
      {drinkBox && !groupView && (
        <div ref={drinkRef} className="absolute" style={drinkBox}>
          <button
            type="button"
            aria-label={drink ? `${t.diary.drinkAria}: ${t.diary.drinks[drink]}` : t.diary.drinkAria}
            aria-expanded={drinkOpen}
            onClick={() => setDrinkOpen((o) => !o)}
            className="group absolute inset-0 cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80"
          >
            <span
              aria-hidden
              className={`pointer-events-none absolute bottom-full left-1/2 mb-1 flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] backdrop-blur transition-opacity duration-500 motion-safe:animate-[chill-bob_2.4s_ease-in-out_infinite] ${
                drinkOpen ? 'opacity-0' : guideOn('drink') ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
              }`}
              style={{transform: 'translate(-50%, 0)'}}
            >
              <span aria-hidden>☕</span>
              {t.room.drinkHint}
              <span className="absolute left-1/2 top-full -ml-1 border-x-4 border-t-4 border-x-transparent border-t-black/60" />
            </span>
          </button>
          {drinkOpen && (
            <div
              ref={drinkMenuRef}
              role="dialog"
              aria-label={t.diary.drinkTitle}
              style={{marginLeft: drinkShift}}
              className="absolute bottom-full left-1/2 z-20 mb-2 w-max -translate-x-1/2 rounded-2xl border-2 border-[#2a1a10] bg-[#fbf1d2] px-2.5 pb-2 pt-1.5 text-[#2a1a10] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.7)] motion-safe:animate-[chill-pop_0.25s_ease-out]"
            >
              <p className="text-center text-sm font-semibold leading-snug">{t.diary.drinkTitle}</p>
              <div role="radiogroup" aria-label={t.diary.drinkTitle} className="mt-1 flex gap-1">
                {DRINKS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={drink === d}
                    onClick={() => pickDrink(d)}
                    className={`flex w-[68px] flex-col items-center rounded-xl border-2 px-1 pb-1 pt-1.5 transition focus-visible:outline-2 focus-visible:outline-[#9a6a45] ${
                      drink === d ? 'border-[#9a6a45] bg-[#e8b27d]/45' : 'border-transparent hover:bg-[#e8b27d]/30'
                    }`}
                  >
                    <PixelGlass drink={d} />
                    <span className="mt-1 text-xs font-semibold leading-tight">{t.diary.drinks[d]}</span>
                  </button>
                ))}
              </div>
              <span
                aria-hidden
                className="absolute left-1/2 top-full border-x-[6px] border-t-[6px] border-x-transparent border-t-[#2a1a10]"
                style={{marginLeft: -6 - drinkShift}}
              />
            </div>
          )}
        </div>
      )}

      {/* Cuốn sổ trên quầy = "Việc hôm nay" (TodayBook). Chưa mở lần nào, hoặc vừa xong 1 phin:
          sao lấp lánh; lần đầu thêm nhãn gợi ý hiện sẵn. Góp ý chỉ còn nút pill góc phải dưới */}
      {bookBox && !groupView && (
        <button
          type="button"
          data-today-book
          aria-label={t.todo.bookOpen}
          onClick={() => {
            setPanelOpen(false)
            setChatOpen(false)
            setWishOpen(false)
            openTodayBook()
          }}
          className="group absolute min-h-11 min-w-11 cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80"
          style={bookBox}
        >
          {entered && !hideUi && !tidyNow && ((!bookSeen && lay.hints) || bookNudge) && <BookSparkles />}
          <span
            aria-hidden
            className={`pointer-events-none absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-[11px] ${
              bookTip && entered && !hideUi ? 'opacity-100' : 'opacity-0'
            }`}
          >
            📝 {bookTip ? t.todo.bookTip : t.todo.bookLabel}
          </span>
        </button>
      )}
      <TodayBook
        open={todayOpen}
        onClose={closeTodayBook}
        onBrew={() => {
          closeTodayBook()
          setFocusSignal((n) => n + 1)
        }}
      />

      {/* Món trên kệ sưu tầm: mở sổ sưu tầm ngay món đó. Lời mời "kệ" chỉ vào món đầu */}
      {shelfOn &&
        !groupView &&
        shelfBoxes.map(({id, box}, i) => (
          <button
            key={id}
            type="button"
            aria-label={`${t.shelf.title}: ${t.shelf.items[id]?.name ?? ''}`}
            onClick={() => openShelf(id)}
            className="group absolute cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80 touch:min-h-11 touch:min-w-11"
            style={box}
          >
            <span
              aria-hidden
              className={`absolute bottom-full left-1/2 mb-1 flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] backdrop-blur transition-opacity duration-500 sm:text-[11px] ${
                i === 0 && guideOn('shelf') ? 'opacity-100 motion-safe:animate-[chill-bob_2.4s_ease-in-out_infinite]' : 'pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
              }`}
              style={{transform: 'translate(-50%, 0)'}}
            >
              {i === 0 && guideOn('shelf') ? t.shelf.open : t.shelf.items[id]?.name}
            </span>
          </button>
        ))}
      {/* Kệ chưa bày món nào (khách mới, hoặc đã cất hết): ô đầu của kệ là lối vào kệ. Ô này
          không có hình gì, nên lúc đang mời thì bấm vào nhãn cũng mở kệ */}
      {shelfOn && !groupView && !shelfBoxes.length && shelfStartBox && (
        <button
          type="button"
          aria-label={t.shelf.open}
          onClick={() => openShelf()}
          className="group absolute min-h-11 min-w-11 cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80"
          style={shelfStartBox}
        >
          <span
            aria-hidden
            className={`absolute bottom-full left-1/2 mb-1 flex w-max max-w-[14rem] items-center gap-1.5 rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 text-left font-mono text-[10px] uppercase leading-snug tracking-[0.18em] text-[#f3cfa8] backdrop-blur transition-opacity duration-500 sm:max-w-none sm:whitespace-nowrap sm:text-[11px] ${
              guideOn('shelf') ? 'opacity-100 motion-safe:animate-[chill-bob_2.4s_ease-in-out_infinite]' : 'pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
            style={{transform: 'translate(-50%, 0)'}}
          >
            <span aria-hidden>✨</span>
            {shelf.owned.length ? t.shelf.open : t.shelf.empty}
            <span className="absolute left-1/2 top-full -ml-1 border-x-4 border-t-4 border-x-transparent border-t-black/60" />
          </span>
        </button>
      )}

      {/* Cây mai ở Phòng Tết: xin quẻ đầu năm (mở thẳng cửa Xin quẻ của ngăn Tết) */}
      {maiBox && tetFlag && !groupView && (
        <button
          type="button"
          aria-label={t.room.maiQue}
          onClick={() => openTet('mai', 'que')}
          className="group absolute cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80"
          style={maiBox}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-[11px]"
          >
            🧧 {t.room.maiQueShort}
          </span>
        </button>
      )}

      {/* Lọ tip trên bàn: mở bảng cảm ơn (tên người đã mời Bin cà phê) */}
      {jarBox && !groupView && (
        <button
          type="button"
          aria-label={t.room.tipJar(board?.cups ?? 0)}
          aria-expanded={boardOpen}
          aria-controls="chill-board"
          onClick={openBoard}
          className="group absolute cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#e8b27d]/80 touch:min-h-11 touch:min-w-11"
          style={jarBox}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#e8b27d]/40 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3cfa8] opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-[11px]"
          >
            🫙 {t.room.board}{board?.cups ? ` · ${board.cups}` : ''}
          </span>
        </button>
      )}

      {/* Đêm giao thừa: mời khách đang ở phòng khác về quê xem pháo hoa (sau màn chào) */}
      {tetOverlayOk && tetNow?.invite && seasonOn && tetSeason?.layers.tetRoom && theme !== 'tet' && !tetInviteClosed && (
        <div
          role="region"
          aria-label={t.room.tetInvite.title}
          className="absolute left-1/2 top-16 z-40 flex w-[min(360px,calc(100vw-24px))] -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#e8b27d]/30 bg-[#1b1a21]/90 p-3 text-sm text-[#f3ece4] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md motion-safe:animate-[chill-pop_0.25s_ease-out] sm:top-20"
        >
          <span aria-hidden className="text-2xl leading-none">🎆</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-[#f3cfa8]">{t.room.tetInvite.title}</span>
            <span className="block text-xs leading-snug text-[#d9cfc4]">{t.room.tetInvite.body}</span>
          </span>
          <span className="flex shrink-0 flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTheme('tet')
                setTetInviteClosed(true)
                trackEvent({name: 'Chill Season', props: {season: seasonId ?? '', action: 'invite-go'}})
              }}
              className="rounded-full bg-[#e8b27d] px-3 py-1.5 text-xs font-semibold text-[#1a1410] transition hover:bg-[#f0c494] touch:min-h-9"
            >
              {t.room.tetInvite.go}
            </button>
            <button type="button" onClick={() => setTetInviteClosed(true)} className="rounded-full px-3 py-1 text-xs text-[#a79e94] transition hover:text-[#ede6dd] touch:min-h-9">
              {t.room.tetInvite.later}
            </button>
          </span>
        </div>
      )}

      {/* Giao thừa qua 00:00: chúc mừng năm mới (90 giây, không chặn bấm). Nằm giữa cảnh, không nền:
          khoảng trời phía trên là chỗ pháo hoa nở */}
      {tetOverlayOk && tetGreeting && !newYearClosed && (
        <div role="status" className="pointer-events-none absolute inset-x-0 top-[42%] z-30 flex justify-center px-4 text-center motion-safe:animate-[chill-pop_0.6s_ease-out] sm:top-[30%]">
          <div className="[text-shadow:0_2px_0_#5a0f0c,0_0_18px_rgba(0,0,0,0.85)]">
            <p className="font-serif text-3xl font-semibold text-[#ffd86b] sm:text-5xl lowland:text-2xl">{t.room.newYear.title}</p>
            <p className="mt-1 text-sm font-medium text-[#fff1dc] sm:text-lg lowland:text-xs">{t.room.newYear.body}</p>
          </div>
        </div>
      )}

      {/* Thanh trên: về trang chủ + điểm đến, giờ + nút cảnh */}
      <div
        {...hoverProps}
        className={`absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-black/55 to-transparent p-3 pb-10 sm:p-5 sm:pb-14 ${topFade}`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href="/"
            title={donateFlag ? t.welcome.home : compact ? 'Bin Nguyen' : undefined}
            className={`flex h-9 items-center gap-1.5 rounded-md bg-black/45 text-xs text-white/90 backdrop-blur transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 ${compact || donateFlag ? 'w-9 justify-center touch:w-11' : 'px-2.5'}`}
          >
            <ArrowIcon dir="left" />
            {/* Quán gọn / có nút ☕: chỉ còn mũi tên, tên vẫn đọc được cho trình đọc màn hình */}
            <span className={compact || donateFlag ? 'sr-only' : 'max-sm:sr-only'}>Bin Nguyen</span>
          </Link>
          {donateShown && <DonateButton thanks={myCup} onClick={openDonate} />}
          <LiveBadge lives={lives} onJoin={() => { if (playing) togglePlay() }} />
          {/* Mùa Tết: lối vào thiệp Tết luôn thấy, kể cả điện thoại (chỉ còn 🧧) */}
          {tetFlag && (
            <button
              type="button"
              onClick={() => openTet('topbar')}
              data-tet-entry
              aria-haspopup="dialog"
              aria-expanded={tetOpen}
              title={t.room.tetCardFull}
              className="flex h-9 items-center gap-1.5 rounded-md border border-[#e8b27d]/60 bg-[#7c161d]/80 px-2.5 text-xs font-semibold text-[#fff1d6] backdrop-blur transition hover:bg-[#9a1d25] focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11"
            >
              <span aria-hidden>🧧</span>
              <span className="max-sm:sr-only">{t.room.tetCard}</span>
            </button>
          )}
          {/* Điện thoại: tên điểm đến nằm hàng riêng dưới hàng nút (chỗ bên trái hẹp); từ sm
              trở lên nằm cùng hàng. Cụm này chỉ là nhãn thông tin, không có nút bấm */}
          {/* Điện thoại: hàng này chỉ là 1 dòng chú thích trơn (điểm đến · giờ · số người), không
              đóng khung — mọi thứ bấm được nằm ở hàng trên */}
          <div className={`absolute left-4 top-[3.4rem] flex items-center gap-2 sm:contents ${INFO_ROW}`}>
            {/* Quán gọn: khách tự chọn điểm đến / trời / giờ nên không nhắc lại trên màn hình
                (đổi ở Cài đặt › Cảnh, nút cuối thanh nhạc) */}
            {compact ? null : (
              [dest.name, weatherLabel, timeLabel].map((label, i) => (
                <span
                  key={label}
                  className={`${i > 0 ? 'hidden sm:flex' : 'flex'} pointer-events-none h-9 items-center whitespace-nowrap rounded-md bg-black/45 px-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/90 backdrop-blur sm:text-[11px]`}
                >
                  {label}
                </span>
              ))
            )}
            <span className="pointer-events-none flex font-mono text-[10px] tabular-nums sm:hidden">{clock}</span>
            {/* Có người khác đang ngồi quán → nêu số; chỉ có mình thì thôi (quán vắng nhìn buồn) */}
            {online >= MIN_ONLINE_SHOWN && (
              <span
                className="pointer-events-none flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-black/45 px-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/90 backdrop-blur sm:text-[11px]"
              >
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="sr-only">{t.room.onlineTitle(online - 1)}</span>
                <span aria-hidden className="tabular-nums">{t.room.online(online)}</span>
              </span>
            )}
            {!compact && <span className="hidden sm:contents">{menuButton}</span>}
          </div>
          {menuOpen && (
            <div
              data-chill-menu
              id="chill-menu"
              role="dialog"
              aria-label={t.room.menuTitle}
              className={`absolute top-[5.25rem] z-40 max-h-[calc(100dvh-6.5rem)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border-2 border-[#2a1a10] bg-[#fbf1d2] p-3 text-[#2a1a10] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.85)] motion-safe:animate-[chill-pop_0.25s_ease-out] sm:top-[4.25rem] ${
                compact ? 'right-3 sm:right-5' : 'left-3 sm:left-5'
              }`}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8e623f]">{t.room.menu}</p>
              {compact ? (
                // Quán gọn: 3 tab thay cho một bảng dài — Có gì · Màn hình · Khác
                <div role="tablist" aria-label={t.room.menu} className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border-2 border-[#2a1a10] p-0.5">
                  {MENU_TABS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={menuTab === id}
                      onClick={() => setMenuTab(id)}
                      className={`relative rounded-md py-1.5 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-[#9a6a45] touch:min-h-11 ${
                        menuTab === id ? 'bg-[#2a1a10] text-[#fbf1d2]' : 'hover:bg-[#e8b27d]/30'
                      }`}
                    >
                      {t.room.menuTabs[id]}
                      {id === 'more' && updatesSeen.dot && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#d85a30]" />}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-0.5 text-base font-semibold leading-snug">{t.room.menuTitle}</p>
              )}
              {(!compact || menuTab === 'explore') && (
              <>
              <ul className="mt-2 divide-y divide-dashed divide-[#2a1a10]/25">
                {GUIDE_ORDER.filter((s) => guideCan[s]).map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => pointAt(s)}
                      className="flex w-full items-start gap-2.5 rounded-lg px-1.5 py-2 text-left transition hover:bg-[#e8b27d]/30 focus-visible:outline-2 focus-visible:outline-[#9a6a45]"
                    >
                      <span
                        aria-hidden
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-2 border-[#2a1a10] text-[11px] font-bold leading-none ${guideDone[s] ? 'bg-[#e8b27d]' : ''}`}
                      >
                        {guideDone[s] ? '✓' : ''}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug">
                          {t.room.menuItems[s].title}
                          {guideDone[s] && <span className="sr-only"> ({t.room.menuDone})</span>}
                        </span>
                        <span className="block text-xs leading-snug text-[#2a1a10]/70">{t.room.menuItems[s].desc}</span>
                      </span>
                      <span aria-hidden className="mt-0.5 text-sm text-[#8e623f]">
                        →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {focusLite && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setRegularsSignal((n) => n + 1)
                  }}
                  className="mt-1 flex w-full items-start gap-2.5 rounded-lg border-t border-dashed border-[#2a1a10]/25 px-1.5 pb-2 pt-2.5 text-left transition hover:bg-[#e8b27d]/30 focus-visible:outline-2 focus-visible:outline-[#9a6a45]"
                >
                  <span aria-hidden className="mt-0.5 w-4 shrink-0 text-center text-[12px]">
                    🐾
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-snug">{t.room.menuRegulars.title}</span>
                    <span className="block text-xs leading-snug text-[#2a1a10]/70">{t.room.menuRegulars.desc}</span>
                  </span>
                  <span aria-hidden className="mt-0.5 text-sm text-[#8e623f]">
                    →
                  </span>
                </button>
              )}
              <p className="mt-2 text-[11px] leading-snug text-[#2a1a10]/75">{t.room.menuNote}</p>
              </>
              )}
              {/* Quán gọn: khách tự chọn thứ gì nằm trên màn hình (layout.ts) */}
              {compact && menuTab === 'screen' && (
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold leading-snug">{t.room.layoutTitle}</p>
                    <div role="group" aria-label={t.room.layoutPresets} className="flex gap-1">
                      {(
                        [
                          ['min', t.room.layoutMin, layoutRows.every((g) => g === 'shelf' || !lay[g])],
                          ['all', t.room.layoutAll, layoutRows.every((g) => lay[g])],
                        ] as const
                      ).map(([id, label, pressed]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={pressed}
                          onClick={() => {
                            // Đang tự gọn khi pha: Bày hết = bày lại ngay cho phin này
                            if (tidyNow) setTidyKeep(id === 'all' ? [...LAYOUT_GROUPS] : [])
                            changeLayout((st) => setAll(id === 'all' ? LAYOUT_ALL : {...LAYOUT_MIN, shelf: st.on.shelf}), 'preset')
                          }}
                          className={`rounded-md border-2 px-2 py-0.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#9a6a45] touch:min-h-11 touch:px-3 ${
                            pressed ? 'border-[#2a1a10] bg-[#2a1a10] text-[#fbf1d2]' : 'border-[#2a1a10]/40 hover:bg-[#e8b27d]/30'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <ul className="mt-1 divide-y divide-dashed divide-[#2a1a10]/25">
                    {layoutRows.map((g) => (
                      <li key={g}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={lay[g]}
                          onClick={() => toggleGroup(g)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-2 text-left transition hover:bg-[#e8b27d]/30 focus-visible:outline-2 focus-visible:outline-[#9a6a45]"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold leading-snug">{t.room.layoutItems[g].title}</span>
                            <span className="block text-xs leading-snug text-[#2a1a10]/70">{t.room.layoutItems[g].desc}</span>
                          </span>
                          <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full border-2 border-[#2a1a10] transition ${lay[g] ? 'bg-[#e8b27d]' : 'bg-[#2a1a10]/10'}`}>
                            <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-[#2a1a10] transition-[left] ${lay[g] ? 'left-[18px]' : 'left-0.5'}`} />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {tidyFlag && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!tidyPrefs.off}
                      onClick={() => setTidyOff(!tidyPrefs.off, 'menu')}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-dashed border-[#2a1a10]/25 px-1.5 pb-2 pt-2.5 text-left transition hover:bg-[#e8b27d]/30 focus-visible:outline-2 focus-visible:outline-[#9a6a45]"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug">{t.focusTidy.title}</span>
                        <span className="block text-xs leading-snug text-[#2a1a10]/70">{t.focusTidy.desc}</span>
                      </span>
                      <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full border-2 border-[#2a1a10] transition ${!tidyPrefs.off ? 'bg-[#e8b27d]' : 'bg-[#2a1a10]/10'}`}>
                        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-[#2a1a10] transition-[left] ${!tidyPrefs.off ? 'left-[18px]' : 'left-0.5'}`} />
                      </span>
                    </button>
                  )}
                </div>
              )}
              {/* Cài quán thành ứng dụng — ẩn khi đang trong ứng dụng hoặc trình duyệt không cài được */}
              {installMode && (!compact || menuTab === 'more') && (
                <div className="mt-2.5 rounded-xl border-2 border-[#2a1a10] bg-[#e8b27d]/35 p-2.5">
                  <button
                    type="button"
                    aria-expanded={installMode === 'prompt' ? undefined : installHelp}
                    onClick={() => {
                      if (installMode === 'prompt') return void install()
                      if (!installHelp) trackEvent({name: 'Chill Install', props: {action: 'help'}})
                      setInstallHelp((v) => !v)
                    }}
                    className="flex w-full items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#9a6a45]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/chill/app/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg border-2 border-[#2a1a10] [image-rendering:pixelated]" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug">{t.install.title}</span>
                      <span className="block text-xs leading-snug text-[#2a1a10]/70">{t.install.desc}</span>
                    </span>
                    <span aria-hidden className="text-sm text-[#8e623f]">
                      {installMode === 'prompt' ? '↓' : installHelp ? '▴' : '▾'}
                    </span>
                  </button>
                  {installHelp && installMode !== 'prompt' && (
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-snug text-[#2a1a10]/85">
                      {t.install.steps[installMode].map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
              {/* Điện thoại: những thứ ít dùng không còn nút riêng trên màn hình → nằm ở đây */}
              {(!compact || menuTab === 'more') && (
              <div className={compact ? 'mt-2' : 'mt-2.5 border-t-2 border-[#2a1a10]/70 pt-2 sm:hidden'}>
                {!compact && <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8e623f]">{t.room.menuMore}</p>}
                <div className="mt-1 grid grid-cols-2 gap-1">
                  {menuMore.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.run}
                      className="relative flex items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left text-[13px] font-semibold leading-snug transition hover:bg-[#e8b27d]/30 focus-visible:outline-2 focus-visible:outline-[#9a6a45] touch:min-h-11"
                    >
                      <span aria-hidden className="w-4 shrink-0 text-center text-[12px]">
                        {item.icon}
                      </span>
                      <span className="min-w-0 truncate">{item.label}</span>
                      {item.dot && <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-[#d85a30]" />}
                    </button>
                  ))}
                </div>
              </div>
              )}
              {ytFlag && (!compact || menuTab === 'more') && <YoutubeCard onOpen={() => openYt('menu')} />}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!compact && (
            <div className="hidden sm:block">
              <ShareButton />
            </div>
          )}
          {updates.length > 0 && !compact && (
            <WhatsNewButton
              dot={updatesSeen.dot}
              toast={updatesSeen.toast}
              latest={updatesSeen.headline}
              open={updatesOpen}
              onOpen={openUpdates}
              onCloseToast={updatesSeen.closeToast}
              onHoldToast={updatesSeen.holdToast}
            />
          )}
          {/* Điện thoại: thanh trên đã chật → công tắc nằm trong Settings › Atmosphere */}
          <ZenToggle on={false} onToggle={toggleZen} fresh={!zenSeen && lay.hints} hint={zenHint && lay.hints} onCloseHint={() => setZenHint(false)} iconOnly={compact} className="hidden sm:block" />
          {/* Đồng hồ phin đứng cùng nhóm nút viền cam (Chia sẻ · Có gì mới · Ngắm cảnh); giờ ở
              điểm đến + toàn màn hình là nhóm nền tối ở cuối. Điện thoại: đang đếm thì giờ còn
              lại thế chỗ giờ điểm đến cho thanh trên khỏi tràn.
              Nút dừng cảnh đã chuyển vào Cài đặt › Không khí */}
          <Focus regular={regular} onPrime={primeAudio} onDone={onFocusDone} onBreakDone={onBreakDone} onTick={setFocusLabel} onOpenChange={onFocusOpen} hint={guideOn('phin') ? t.room.guidePhin : null} openSignal={focusSignal} startSignal={focusStart} gift={gift} phinMood={phinMoodFlag && diaryAvailable ? (minutes, at) => <PhinMood key={at} minutes={minutes} at={at} /> : undefined} tripSlot={tripOffer ? <TripOffer place={placeOf(tripOffer)} when={tripWhen} sent={catTrip !== 'home'} onSend={() => sendCat(tripOffer, 'phin')} onLater={() => declineCat(tripOffer, 'phin')} /> : null} shelfCount={shelfOn ? shelf.owned.length : null} onOpenShelf={() => openShelf(gift ?? undefined)} onStart={onQuestStart} brew={brewFlag} brewSlot={entered ? brewSlot : null} brewMusic={focusLite ? brewMusicLite : brewMusic} lite={focusLite} brewNotice={plateNotice} regularsSignal={regularsSignal} musicSettings={focusLite ? <MusicChooser part="settings" api={brewMusicApi} currentTitle={track.title} currentStation={stationLabel} canMini={miniFlag && canMini} onPrepareMini={prepareMini} /> : null} zen={zen} dimmed={hideUi} onBrew={onBrew} musicSetup={<MusicChooser part={focusLite ? 'music' : 'all'} api={brewMusicApi} currentTitle={track.title} currentStation={stationLabel} canMini={miniFlag && canMini} onPrepareMini={prepareMini} />} onBrewBegin={(manual, minutes) => {
            onBrewBegin(manual, minutes)
            // Trình duyệt chỉ cho mở cửa sổ nổi ngay trong cú bấm của khách
            if (manual && brewMusicApi.prefs.miniOnStart && miniFlag && canMini && !miniOpen) openMini('brew')
          }} onMinutes={brewMusicApi.setMinutes} onBrewInfo={setBrewInfo} onControls={onBrewControls} quest={quest ? <QuestCard state={quest} mine={questMine} myVote={questVote} voteError={questVoteErr} onVote={onQuestVote} /> : null} contrib={questJust ? (
            <div className="mt-3 rounded-xl border border-[#e8b27d]/30 bg-[#e8b27d]/[0.07] px-3 py-2.5">
              <p className="text-sm text-[#f3ece4]">{t.quest.added}</p>
              <NameField label={t.name.onBoard} className="mt-1" />
            </div>
          ) : null} />
          {/* Quán gọn: Thực đơn đứng ngay cạnh Tập trung, cả máy tính lẫn điện thoại */}
          <span className={compact ? 'contents' : 'sm:hidden'}>{menuButton}</span>
          <span className="pointer-events-none hidden h-9 items-center rounded-md bg-black/45 px-2.5 font-mono text-[11px] tabular-nums text-white/90 backdrop-blur sm:flex">
            {clock}
          </span>
          {canMini && (
            <div className="relative hidden sm:block" onPointerEnter={prepareMini} onPointerDown={prepareMini} onFocus={prepareMini}>
              {/* Chưa thử lần nào → nút có chữ + nhãn "Mới" cho khỏi chìm giữa các nút icon */}
              {guideTried.includes('mini') || miniOpen || !lay.hints ? (
                <StageButton label={t.room.miniOpen} onClick={() => (miniOpen ? closeAnyMini() : openMini('button'))}>
                  <MiniPlayerIcon />
                </StageButton>
              ) : (
                <button
                  type="button"
                  onClick={() => openMini('button')}
                  aria-label={t.room.miniOpen}
                  title={t.room.miniOpen}
                  className="flex h-9 items-center gap-1.5 rounded-md border border-[#e8b27d]/40 bg-black/45 pl-2.5 pr-2 text-xs text-[#f3cfa8] backdrop-blur transition hover:border-[#e8b27d]/70 hover:bg-black/65"
                >
                  <MiniPlayerIcon />
                  {t.room.miniLabel}
                  <span className="rounded bg-[#e8b27d] px-1 py-px font-mono text-[9px] font-semibold uppercase tracking-wider text-[#1a1410]">{t.room.miniNew}</span>
                </button>
              )}
              {guideOn('mini') && <span aria-hidden className="chill-ring pointer-events-none absolute inset-0 rounded-md border-2 border-[#e8b27d]" />}
              {/* Lời mời làm quen (guide.ts) ngay dưới nút, cùng kiểu bong bóng Ngắm cảnh */}
              {guideOn('mini') && (
                <button
                  type="button"
                  role="status"
                  onClick={() => openMini('guide')}
                  className="absolute right-0 top-full z-40 mt-2 flex w-[min(260px,calc(100vw-24px))] items-start gap-2 rounded-xl border border-[#e8b27d]/30 bg-[#1b1a21]/95 p-3 text-left shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md motion-safe:animate-[chill-pop_0.25s_ease-out]"
                >
                  <span aria-hidden className="mt-0.5 text-sm leading-none">
                    🪟
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#e8b27d]">{t.room.miniHintLabel}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-[#ede6dd]">{t.room.miniHint}</span>
                    <span className="mt-1 block text-xs text-[#f3cfa8]">{t.room.miniTry}</span>
                  </span>
                </button>
              )}
            </div>
          )}
          {canFullscreen && (
            <span className="hidden sm:contents">
              <StageButton label={fullscreen ? t.room.exitFullscreen : t.room.fullscreen} onClick={toggleFullscreen}>
                {fullscreen ? <ExitFullscreenIcon /> : <FullscreenIcon />}
              </StageButton>
            </span>
          )}
        </div>
      </div>

      {/* Nền tối sau bảng cảm ơn / nhật ký / kệ / Mướp chúc Tết — bấm ra ngoài để đóng */}
      <button
        type="button"
        aria-label={updatesOpen ? t.room.closeUpdates : shelfOpen ? t.shelf.close : tetOpen ? (lang === 'en' ? 'Close' : 'Đóng') : t.room.closeBoard}
        tabIndex={-1}
        onClick={() => {
          setBoardOpen(false)
          setUpdatesOpen(false)
          setShelfOpen(false)
          setTetOpen(false)
        }}
        className={`absolute inset-0 z-30 cursor-default bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
          boardOpen || updatesOpen || shelfOpen || tetOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Bấm ra ngoài để đóng bảng cài đặt */}
      {panelOpen && (
        <button type="button" data-panel-close aria-label={t.room.closeSettings} tabIndex={-1} onClick={() => setPanelOpen(false)} className="absolute inset-0 z-10 cursor-default" />
      )}

      {/* Dock nhạc nổi phía dưới. Đang mở Cài đặt trên màn hẹp hơn 800px (tablet dọc, cửa sổ hẹp) thì bảng
          chỉ chừa ~300px, các nút nhạc rớt thành 3 hàng → ẩn dock như trên điện thoại (ở đó bảng đã che nó).
          Màn thấp nằm ngang (lowland): thanh 1 hàng sát đáy, né mèo (dockDodge); mở Cài đặt thì cũng ẩn,
          vì bảng 420px + lề né mèo không còn chỗ cho thanh */}
      <div
        style={dockDodge && !panelOpen ? dockDodge : undefined}
        className={`absolute inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[padding] duration-300 sm:px-5 sm:pb-5 lowland:px-3 lowland:pb-[max(0.5rem,env(safe-area-inset-bottom))] ${
          panelOpen ? 'sm:pr-[436px] max-[800px]:hidden lowland:hidden' : wishOpen || chatOpen ? 'lg:pr-[450px]' : ''
        } ${fade} ${brewing ? 'hidden' : ''}`}
      >
        <div
          {...hoverProps}
          // @container: các nút co theo bề ngang thật của thanh nhạc (bị bảng Cài đặt chiếm chỗ trên tablet
          // ngang), không theo bề ngang màn hình — để tên bài không bao giờ bị ép còn 1–2 chữ
          className="@container relative w-full max-w-2xl rounded-2xl border border-white/10 bg-[#16131a]/80 p-3 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-md sm:px-4 lowland:px-2 lowland:py-1.5"
        >
          {bannerShown && bannerUpdate && (
            <UpdateBanner
              update={bannerUpdate}
              // Mèo đang nói ngay cạnh mèo (không phải dòng trên cảnh ở màn dọc) → banner nhường chỗ
              dimmed={(catSay !== null || ytOpen) && !!catBox && !groupView}
              onTry={tryBanner}
              onMore={() => {
                closeBanner('more')
                openUpdates('banner')
              }}
              onClose={() => closeBanner('close')}
            />
          )}
          {tripStripShown && tripStripPlace && (
            <TripStrip
              place={placeOf(tripStripPlace)}
              when={tripWhen}
              sent={listenSent}
              dimmed={(catSay !== null || ytOpen) && !!catBox}
              catRight={catBox ? catBox.left + catBox.width : 0}
              onSend={() => sendCat(tripStripPlace, 'listen')}
              onLater={() => declineCat(tripStripPlace, 'listen')}
            />
          )}
          {resumeOffer && !started && (
            <button
              type="button"
              onClick={() => {
                startFrom.current = 'resume'
                playAt(index)
              }}
              className="absolute bottom-full left-1/2 mb-3 flex min-h-12 -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#e8b27d] py-2 pl-4 pr-6 text-sm font-semibold text-[#2a1a10] shadow-[0_16px_40px_-12px_rgba(232,178,125,0.7)] transition hover:bg-[#f0c294] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8b27d]"
            >
              <PlayIcon small />
              {t.room.resume}
            </button>
          )}
          {/* Thanh hẹp (< 448px, điện thoại dọc): tên trạm + tên bài lên 1 hàng riêng phía trên các nút,
              để tên bài đọc được trọn thay vì "Mornin…". Màn thấp nằm ngang: luôn 1 hàng (tên bài chịu cắt)
              để thanh thấp nhất có thể */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 @md:flex-nowrap sm:gap-x-3 lowland:flex-nowrap lowland:gap-x-1.5">
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              {/* Thanh nhạc hẹp (điện thoại, tablet / điện thoại ngang đang mở Cài đặt): nút bài trước nhường chỗ
                  khi có nút trăng hoặc nút tim (Bài của tôi), để các nút vẫn nằm trên 1 hàng */}
              <span className={(sleepFlag && sleepOnPhone) || favFlag ? 'hidden @md:contents' : 'contents'}>
                <RoundButton label={t.room.prev} onClick={prev}>
                  <PrevIcon />
                </RoundButton>
              </span>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? t.room.pause : t.room.play}
                title={`${playing ? t.room.pause : t.room.play} (Space)`}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e8b27d] text-[#2a1a10] transition hover:bg-[#f0c294] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b27d]"
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <RoundButton label={t.room.next} onClick={next}>
                <NextIcon />
              </RoundButton>
            </div>
            <div className="order-first flex min-w-0 basis-full items-center gap-2 px-1 @md:order-none @md:flex-1 @md:basis-auto @md:px-0 lowland:order-none lowland:flex-1 lowland:basis-auto lowland:px-0.5">
              {/* Đĩa than: nhạc đang kêu thì quay. Màn thấp nằm ngang không đủ chỗ */}
              {pixelFlag && <VinylDisc spinning={playing} className="lowland:hidden" />}
              <div className="min-w-0">
                <p className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-[#a79e94]">
                  {stationLabel} · {playingPos + 1}/{playingList.length}
                </p>
                <p className="truncate font-semibold">{track.title}</p>
              </div>
            </div>
            <span aria-hidden className="flex-1 @md:hidden lowland:hidden" />
            {/* Nhạc kiểu pixel: cột sóng nhập vào thanh tua, tim dời ra sau âm lượng để đứng liền
                một nhóm với trăng và cài đặt */}
            {!pixelFlag && favFlag && <FavButton pixel={pixelFlag} round on={isFav(track.id)} title={track.title} onToggle={() => toggleFavId(track.id, 'bar')} />}
            {!pixelFlag && <Visualizer audioRef={audioRef} playing={playing} />}
            {!pixelFlag && (
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label={t.room.volume}
                className="hidden w-24 accent-[#e8b27d] @xl:block touch:-my-3.5 touch:h-11"
              />
            )}
            {/* Thanh nhạc hẹp (điện thoại, tablet đang mở Cài đặt) không đủ chỗ cho thanh volume — nút loa
                mở thanh trượt nổi phía trên */}
            {/* Nhạc kiểu pixel: máy tính cũng dùng nút loa cho gọn thanh nhạc, cả nhóm nút đứng liền nhau */}
            <div className={`relative ${pixelFlag ? '' : '@xl:hidden'}`}>
              <button
                type="button"
                onClick={() => setVolumeOpen((o) => !o)}
                aria-label={t.room.volume}
                aria-expanded={volumeOpen}
                aria-controls="chill-volume"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition touch:h-11 touch:w-11 ${
                  volumeOpen ? 'border-[#e8b27d]/60 bg-[#e8b27d]/15 text-[#f3cfa8]' : 'border-white/10 text-[#ede6dd] hover:bg-white/[0.06]'
                }`}
              >
                <VolumeIcon muted={volume === 0} />
              </button>
              {volumeOpen && (
                <div
                  id="chill-volume"
                  className="absolute bottom-full right-0 mb-3 flex w-56 items-center gap-3 rounded-xl border border-white/10 bg-[#16131a]/95 px-4 py-3 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md"
                >
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label={t.room.volume}
                    className="w-full accent-[#e8b27d] touch:h-11"
                  />
                  <span className="w-8 shrink-0 text-right font-mono text-[11px] tabular-nums text-[#a79e94]">{Math.round(volume * 100)}</span>
                </div>
              )}
            </div>
            {pixelFlag && favFlag && <FavButton pixel round on={isFav(track.id)} title={track.title} onToggle={() => toggleFavId(track.id, 'bar')} />}
            {sleepFlag && (
              <div className={`relative shrink-0 ${sleepOnPhone ? '' : 'hidden sm:block lowland:@max-[400px]:hidden'}`}>
                <button
                  type="button"
                  onClick={() => {
                    setVolumeOpen(false)
                    if (sleepOpen) setSleepOpen(false)
                    else openSleep()
                  }}
                  aria-label={sleepEnd === null ? t.room.sleep : t.room.sleepLeft(sleepLeft)}
                  title={sleepEnd === null ? t.room.sleep : t.room.sleepLeft(sleepLeft)}
                  aria-expanded={sleepOpen}
                  aria-controls="chill-sleep"
                  aria-describedby={sleepNudge ? 'chill-sleep-nudge' : undefined}
                  className={`relative flex h-10 min-w-10 items-center justify-center gap-1 rounded-full border px-2.5 transition touch:h-11 touch:min-w-11 ${
                    sleepNudge || (!sleepSeen && lay.hints)
                      ? 'chill-moon-glow border-[#f6d58a]/70 bg-[#f6d58a]/15 text-[#fbe3a6]'
                      : sleepOpen || sleepEnd !== null
                        ? 'border-[#f6d58a]/50 bg-[#f6d58a]/10 text-[#fbe3a6] shadow-[0_0_14px_-2px_rgba(246,213,138,0.45)]'
                        : 'border-white/10 text-[#ede6dd] hover:bg-white/[0.06]'
                  }`}
                >
                  {/* Chưa mở bảng hẹn giờ lần nào / đang mời lúc trời tối → quầng trăng thở + sao pixel */}
                  {(sleepNudge || (!sleepSeen && lay.hints)) && (
                    <>
                      <i aria-hidden className="chill-star pointer-events-none absolute -right-1 -top-1" />
                      <i aria-hidden className="chill-star pointer-events-none absolute -left-1.5 top-1 [animation-delay:0.7s]" />
                      <i aria-hidden className="chill-star pointer-events-none absolute -bottom-1 right-1 [animation-delay:1.3s]" />
                    </>
                  )}
                  <span className={sleepNudge ? 'chill-moon-wiggle inline-flex' : 'inline-flex'}>
                    <MoonIcon />
                  </span>
                  {sleepEnd !== null && <span className="font-mono text-[11px] tabular-nums">{sleepLeft}′</span>}
                </button>
                {sleepNudge && !sleepOpen && (
                  <div
                    id="chill-sleep-nudge"
                    role="status"
                    onPointerEnter={() => setSleepNudgeHover(true)}
                    onPointerLeave={() => setSleepNudgeHover(false)}
                    className="absolute bottom-full right-0 mb-3 w-64 rounded-xl border border-[#f6d58a]/30 bg-[#1d1830]/95 p-3.5 shadow-[0_16px_44px_-14px_rgba(0,0,0,0.9),0_0_30px_-12px_rgba(246,213,138,0.5)] backdrop-blur-md motion-safe:animate-[chill-pop_0.35s_ease-out] after:absolute after:right-4 after:top-full after:border-[7px] after:border-transparent after:border-t-[#1d1830] after:content-['']"
                  >
                    <p className="text-sm font-semibold text-[#fbe3a6]">🌙 {t.room.nudgeTitle}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#cfc6bb]">{t.room.nudgeBody}</p>
                    <div className="mt-3 flex items-center gap-1.5">
                      {SLEEP_NUDGE_PICKS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={(e) => startSleep(m, performance.timeOrigin + e.timeStamp)}
                          className="rounded-full bg-[#f6d58a] px-3 py-1.5 text-[13px] font-semibold text-[#2a1a10] transition hover:bg-[#fbe3a6]"
                        >
                          {t.room.sleepMin(m)}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setSleepNudge(false)}
                        className="ml-auto px-2 py-1.5 text-[13px] text-[#a79e94] transition hover:text-[#ede6dd]"
                      >
                        {t.room.nudgeLater}
                      </button>
                    </div>
                  </div>
                )}
                {sleepOpen && (
                  <div
                    id="chill-sleep"
                    className="absolute bottom-full right-0 mb-3 w-64 rounded-xl border border-white/10 bg-[#16131a]/95 p-3.5 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md"
                  >
                    <p className="text-sm font-semibold text-[#fbe3a6]">🌙 {t.room.sleep}</p>
                    {sleepEnd === null ? (
                      <p className="mt-1 text-xs leading-relaxed text-[#a79e94]">{t.room.sleepDesc}</p>
                    ) : (
                      <p className="mt-1 text-xs text-[#cfc6bb]">{t.room.sleepEndsAt(sleepEndLabel, sleepLeft)}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {SLEEP_MINUTES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={(e) => startSleep(m, performance.timeOrigin + e.timeStamp)}
                          className="rounded-full border border-white/10 px-3 py-1.5 text-[13px] text-[#ede6dd] transition hover:border-[#e8b27d]/60 hover:text-[#f3cfa8]"
                        >
                          {t.room.sleepMin(m)}
                        </button>
                      ))}
                      {sleepEnd !== null && (
                        <button
                          type="button"
                          onClick={cancelSleep}
                          className="rounded-full border border-white/10 px-3 py-1.5 text-[13px] text-[#a79e94] transition hover:border-white/25 hover:text-[#ede6dd]"
                        >
                          {t.room.sleepOff}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Người chưa mở cài đặt lần nào thấy vòng cam + gợi ý */}
            <div className="relative shrink-0">
              <button
                ref={settingsBtnRef}
                type="button"
                onClick={() => {
                  setVolumeOpen(false)
                  setWishOpen(false)
                  setChatOpen(false)
                  setPanelOpen((o) => !o)
                }}
                aria-label={t.room.settings}
                aria-expanded={panelOpen}
                aria-controls="chill-panel"
                aria-describedby={showHintTip ? 'chill-settings-hint' : undefined}
                title={`${t.room.settings} (S)`}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition touch:h-11 touch:w-11 ${
                  panelOpen || settingsGlow
                    ? 'border-[#e8b27d]/60 bg-[#e8b27d]/15 text-[#f3cfa8]'
                    : 'border-white/10 text-[#ede6dd] hover:bg-white/[0.06]'
                }`}
              >
                {settingsGlow && <span aria-hidden className="chill-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#e8b27d]" />}
                <SlidersIcon />
              </button>
              {showHintTip && (
                <button
                  id="chill-settings-hint"
                  type="button"
                  onClick={() => {
                    setVolumeOpen(false)
                    setPanelOpen(true)
                  }}
                  className="absolute bottom-full right-0 mb-3 whitespace-nowrap rounded-lg bg-[#e8b27d] px-3 py-2 text-xs font-semibold text-[#2a1a10] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] motion-safe:animate-[chill-pop_0.35s_ease-out] after:absolute after:right-4 after:top-full after:border-[6px] after:border-transparent after:border-t-[#e8b27d] after:content-['']"
                >
                  {t.room.settingsTip}
                </button>
              )}
            </div>
          </div>
          {/* Màn thấp nằm ngang: hàng tua thu thành vạch tiến độ 3px trên mép thanh. Vùng chạm để tua cao 16px:
              12px nhô lên trên mép thanh + 4px bên trong — không hơn, vì banner / nút Nghe tiếp / bảng âm lượng
              nằm cách mép thanh 12px (mb-3) và hàng nút bắt đầu cách mép 6px */}
          <div className="mt-2 flex items-center gap-2 font-mono text-[10px] tabular-nums text-[#a79e94] lowland:absolute lowland:inset-x-4 lowland:-top-3 lowland:mt-0">
            <span className="w-8 lowland:hidden">{formatTime(position)}</span>
            <div
              role="slider"
              tabIndex={started ? 0 : -1}
              aria-label={t.room.seek}
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(position)}
              aria-valuetext={`${formatTime(position)} / ${formatTime(duration)}`}
              onClick={seek}
              onKeyDown={seekKey}
              className={`relative flex-1 cursor-pointer rounded-full touch:-my-4 touch:h-11 lowland:my-0 lowland:h-4 ${pixelFlag ? 'h-4' : 'h-3'}`}
            >
              {/* Nhạc kiểu pixel: hàng cột sóng thay vạch tua (màn thấp nằm ngang vẫn giữ vạch 3px) */}
              {pixelFlag && <WaveSeek audioRef={audioRef} playing={playing} started={started} progress={progress} trackId={track.id} className="absolute inset-x-0 top-1/2 -translate-y-1/2 lowland:hidden" />}
              <div className={`absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10 lowland:top-auto lowland:bottom-0 lowland:h-[3px] lowland:translate-y-0 ${pixelFlag ? 'hidden lowland:block' : ''}`} />
              <div className={`absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#e8b27d] lowland:top-auto lowland:bottom-0 lowland:h-[3px] lowland:translate-y-0 ${pixelFlag ? 'hidden lowland:block' : ''}`} style={{width: `${progress * 100}%`}} />
            </div>
            <span className="w-8 text-right lowland:hidden">{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Hàng nút góc phải dưới, theo thứ tự Nhật ký · Wishlist · Mời bạn · Chat. Mỗi component tự
          đặt nút của mình vào đúng ô (portal) nên thứ tự luôn cố định; ô trống (chat bị
          Studio tắt, phòng không phải café) thì hàng tự dồn lại.
          Điện thoại / màn dọc: hàng ngang nút tròn gọn ngay trên thanh nhạc.
          Màn ngang ≥1024px: cột dọc sát mép phải, đáy ngang đáy thanh nhạc (khoảng trống
          bên phải thanh nhạc đủ rộng cho cột) — không đè thanh nhạc, ít che người ngồi.
          Màn thấp nằm ngang (lowland): thanh nhạc chỉ cao 58px nên hàng nút hạ xuống theo */}
      <div className={`absolute right-3 z-30 flex items-center gap-2.5 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+104px)] sm:right-5 sm:bottom-[124px] lg:bottom-5 lg:flex-col lg:items-end lowland:right-3 lowland:bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+66px)] ${brewing ? 'max-xl:hidden' : ''}`}>
        <div ref={setDiarySlot} className={lay.diary ? 'contents' : 'hidden'} />
        {/* Điện thoại: Góp ý + Mời bạn nằm trong Thực đơn; đang ngồi bàn nhóm thì nút bàn vẫn ở đây.
            Quán gọn: máy tính cũng vậy, Mời bạn + trò chuyện chỉ hiện khi khách bật Bàn nhóm */}
        <div ref={setWishSlot} className={compact ? 'hidden' : 'hidden sm:contents'} />
        <div ref={setInviteSlot} className={tidyNow && !lay.table ? 'hidden' : tableMembers ? 'contents' : lay.table ? 'hidden sm:contents' : 'hidden'} />
        <div ref={setChatSlot} className={tidyNow && !lay.table ? 'hidden' : lay.table || tableMembers ? 'contents' : 'hidden'} />
      </div>

      {/* Bàn nhóm (thử nghiệm) — Studio tắt thì không hiện gì */}
      <GroupTable
        visible={theme === 'cafe'}
        slot={inviteSlot}
        dimmed={hideUi}
        hidden={!entered || panelOpen || volumeOpen || showHintTip}
        onTable={onTable}
        onView={() => setGroupView(true)}
        openSignal={tableSignal}
        onAvailable={setTableAvailable}
        seat={shownSeat}
      />

      <Wishlist
        slot={wishSlot}
        open={wishOpen}
        onOpenChange={(o) => {
          if (o) {
            setPanelOpen(false)
            setBoardOpen(false)
            setUpdatesOpen(false)
            setChatOpen(false)
          }
          setWishOpen(o)
        }}
        dimmed={hideUi}
        // Quán gọn: nút Góp ý nằm trong Thực đơn → không có nút, không có lời mời cạnh nút
        hidden={!entered || panelOpen || volumeOpen || showHintTip || compact}
        ready={entered}
        context={`${dest.name} · ${timeLabel} · ${weatherLabel} · ${track.title}`}
        onThanks={thankCat}
        donateRequest={donateRequest}
      />

      {/* Bảng nhật ký (thử nghiệm) — Studio tắt thì không hiện gì */}
      <Diary
        slot={diarySlot}
        open={diaryOpen}
        onOpenChange={(o) => {
          if (o) {
            setPanelOpen(false)
            setWishOpen(false)
            setChatOpen(false)
            setBoardOpen(false)
            setUpdatesOpen(false)
          }
          if (o) markTried('diary')
          setDiaryOpen(o)
        }}
        dimmed={hideUi}
        hidden={!entered || panelOpen || volumeOpen || showHintTip}
        slipHidden={groupView || !lay.diary}
        // Điện thoại: tấm đồng hồ (lúc pha + nghỉ) cao ~236px, hơn thanh nhạc → mẩu nâng lên cho khỏi đè
        slipLift={bannerShown || tripStripShown || brewing}
        slipYield={plateNotice !== null}
        // Mùa Noel đang chạy (khách không tắt theme mùa) → mẩu góc thành thiệp Noel
        noel={seasonOn && season?.pack === 'noel'}
        // Đang pha phin (giờ nghỉ có nhãn ☕ thì vẫn hiện mẩu cho khách đọc)
        brewing={focusLabel !== null && !focusLabel.startsWith('☕')}
        hint={guideOn('diary') ? t.room.guideDiary : null}
        onAvailable={setDiaryAvailable}
      />

      <ChillChat
        open={chatOpen}
        onOpenChange={(o) => {
          if (o) {
            setPanelOpen(false)
            setWishOpen(false)
          }
          setChatOpen(o)
        }}
        hidden={!entered || panelOpen || volumeOpen || showHintTip}
        dimmed={hideUi}
        onAvailable={setChatAvailable}
        slot={chatSlot}
        onMessages={onChatMessages}
        fastPoll={Boolean(tableMembers?.some((m) => !m.you))}
        shareTyping={Boolean(tableMembers?.some((m) => !m.you))}
        onSentText={onSentText}
        listening={playing}
        onOnline={setOnline}
      />

      {/* Bưu thiếp mèo mang về (Mèo đi chơi xa) */}
      <PostcardDialog card={postcard?.card ?? null} fresh={postcard?.fresh ?? false} placeName={placeOf} img={tripImg} onVisit={visitTripPlace} onClose={closePostcard} />
      {shelfOn && (
        <Shelf
          open={shelfOpen}
          onClose={() => setShelfOpen(false)}
          season={seasonOn && season?.layers.shelf ? season.pack : null}
          phins={regular.phins}
          onBrew={() => {
            setShelfOpen(false)
            setFocusSignal((n) => n + 1)
          }}
          state={shelf}
          selected={shelfPick}
          onSelect={(id) => {
            setShelfPick(id)
            setShelf((s) => markSeen(s, id))
          }}
          onToggle={(id) => setShelf((s) => toggleShown(s, id))}
          slots={themeById(theme).shelf.length}
          placeName={(id) => allDestinations.find((d) => d.id === id)?.name ?? ''}
          extra={tripActive ? <PostcardAlbum places={destinations.map((d) => d.id)} cards={trip.cards} placeName={placeOf} img={tripImg} onOpen={(card) => setPostcard({card, fresh: false})} /> : null}
        />
      )}

      <SupporterBoard
        open={boardOpen}
        onClose={() => setBoardOpen(false)}
        board={board}
        myCup={myCup}
        onDonate={() => {
          setBoardOpen(false)
          setWishOpen(true)
          askDonate('board')
        }}
      />

      {/* Hết mùa lúc khách đang soạn dở: giữ ngăn tới khi khách tự đóng */}
      {(tetFlag || tetOpen) && (
        <TetSheet
          lang={lang}
          onLang={setLang}
          open={tetOpen}
          onClose={() => setTetOpen(false)}
          from={tetFrom}
          door={tetDoor}
          onListen={
            playing
              ? undefined
              : () => {
                  setTetOpen(false)
                  togglePlay()
                }
          }
        />
      )}

      <Changelog
        open={updatesOpen}
        onClose={() => setUpdatesOpen(false)}
        updates={updates}
        unseen={updatesSeen.unseen}
        onAction={runAction}
        canAction={(action) => action !== 'mini' || canMini}
      />

      {/* Bảng cài đặt: sheet trượt lên trên điện thoại, drawer bên phải trên desktop.
          Chia 3 tab (Music · Scene · Atmosphere) để mỗi tab vừa 1 màn hình, không phải cuộn dài */}
      <aside
        id="chill-panel"
        aria-label={t.room.panel}
        inert={!panelOpen}
        className={`absolute inset-x-0 bottom-0 z-30 flex h-[75dvh] flex-col rounded-t-2xl border-t border-white/10 bg-[#16131a]/95 backdrop-blur-md transition-transform duration-300 ease-out sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:h-auto sm:w-[420px] sm:rounded-none sm:border-l sm:border-t-0 ${
          panelOpen ? 'translate-x-0 translate-y-0' : 'translate-y-full sm:translate-x-full sm:translate-y-0'
        }`}
      >
        <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-4 max-[359px]:gap-2">
          <p className="whitespace-nowrap font-mono text-xs uppercase tracking-[0.25em] text-[#e8b27d] max-[359px]:tracking-[0.12em]">Chill for work</p>
          <LangSwitch className="ml-auto" />
          <RoundButton label={`${t.room.closeSettings} (Esc)`} onClick={() => setPanelOpen(false)}>
            <CloseIcon />
          </RoundButton>
        </div>

        {/* Tab chính kiểu gạch chân — khác hẳn chip chọn trạm nhạc bên trong tab Music */}
        <div
          role="tablist"
          aria-label={t.room.settings}
          className="grid grid-cols-3 border-b border-white/[0.08] px-1 sm:px-3"
          onKeyDown={(e) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
            e.preventDefault()
            const i = PANEL_TABS.findIndex((t) => t.id === panelTab)
            const to = e.key === 'Home' ? 0 : e.key === 'End' ? PANEL_TABS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + PANEL_TABS.length) % PANEL_TABS.length
            const nextTab = PANEL_TABS[to]
            setPanelTab(nextTab.id)
            document.getElementById(`chill-tab-${nextTab.id}`)?.focus()
          }}
        >
          {PANEL_TABS.map((tab) => {
            const on = tab.id === panelTab
            return (
              <button
                key={tab.id}
                id={`chill-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                // Chỉ tab đang chọn có panel trong trang (2 tab kia không render) → không trỏ id không có
                aria-controls={on ? `chill-tabpanel-${tab.id}` : undefined}
                tabIndex={on ? 0 : -1}
                onClick={() => setPanelTab(tab.id)}
                className={`relative flex min-w-0 items-center justify-center gap-1.5 px-1 py-3 text-sm transition max-[359px]:text-[13px] sm:gap-2 sm:px-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#e8b27d] ${
                  on ? 'font-semibold text-[#f3cfa8]' : 'text-[#a79e94] hover:text-[#ede6dd]'
                }`}
              >
                {tab.icon}
                <span className="truncate">{t.room.tabs[tab.id]}</span>
                {tab.id === 'atmosphere' && wallFresh && <NewDot />}
                <span
                  aria-hidden
                  className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full transition ${on ? 'bg-[#e8b27d]' : 'bg-transparent'}`}
                />
              </button>
            )
          })}
        </div>

        <div
          id={`chill-tabpanel-${panelTab}`}
          role="tabpanel"
          aria-labelledby={`chill-tab-${panelTab}`}
          data-list-scroll={panelTab === 'music' ? '' : undefined}
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 ${panelTab === 'music' ? 'scroll-pt-20' : ''}`}
        >
          {panelTab === 'music' && (
            <>
              {searchField('chill-search', '-top-5 -mx-5 -mt-5 px-5 pb-3 pt-4')}
              {/* Trạm nhạc theo mood (mỗi trạm phát liền mạch như 1 bản mix) và nút Lặp 1 bài chung một
                  hàng, để màn hình thấy được nhiều bài hơn. Volume nằm trên thanh phát nhạc.
                  Đang tìm thì ẩn: kết quả lấy từ mọi trạm, và điện thoại cần chỗ khi bàn phím mở */}
              {!searching &&
                (gridFlag ? (
                  stationGrid(repeatButton)
                ) : (
                  <div className="flex items-center gap-2">
                    {stationChips}
                    {repeatButton && <div className="flex shrink-0 items-center gap-1 border-l border-white/10 pl-2">{repeatButton}</div>}
                  </div>
                ))}
              {listHead}
              <ol className="divide-y divide-white/[0.06] border-t border-white/[0.06]">{shownList.map((row, pos) => trackRow(row, pos))}</ol>
            </>
          )}

          {panelTab === 'scene' && (
            <div className="space-y-8">
              {/* Căn phòng người xem ngồi — phố, giờ, thời tiết bên ngoài giữ nguyên */}
              <section>
                <SectionTitle index="01" title={t.room.roomTitle} />
                <div className={`mt-3 grid gap-2 ${rooms.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`} role="radiogroup" aria-label={t.room.roomTitle}>
                  {rooms.map((th) => {
                    const active = th.id === theme
                    // Đang ngồi là Chị: phòng chưa có bản nữ ghi rõ "chỉ có anh" (vào đó cảnh là anh)
                    const heOnly = shownSeat === 'girl' && !th.girl
                    // Ảnh thẻ theo người khách chọn: chọn Chị thì cả 3 thẻ đều thấy Chị ngồi, để hình dung
                    // trước khi vào phòng. Hai ảnh chồng nhau, đổi bằng mờ dần (không chớp trắng lúc tải)
                    const girlThumb = seatPickOn && th.girl ? ((sketchShown && th.girlSketch?.thumb) || th.girl.thumb) : null
                    const showGirl = !!girlThumb && seat === 'girl'
                    return (
                      <button
                        key={th.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => setTheme(th.id)}
                        className={`group overflow-hidden rounded-xl border text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b27d] ${
                          active ? 'border-[#e8b27d]/70 ring-1 ring-[#e8b27d]/40' : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span className={`relative block transition duration-300 ${active ? '' : 'opacity-70 group-hover:opacity-100'}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nội thất nhỏ, đã có sẵn */}
                          <img src={th.thumb} alt="" loading="lazy" className="aspect-video w-full object-cover [image-rendering:pixelated]" />
                          {girlThumb && (
                            // eslint-disable-next-line @next/next/no-img-element -- ảnh nội thất nhỏ, đã có sẵn
                            <img
                              src={girlThumb}
                              alt=""
                              loading="lazy"
                              className={`absolute inset-0 h-full w-full object-cover [image-rendering:pixelated] transition-opacity duration-300 ${showGirl ? 'opacity-100' : 'opacity-0'}`}
                            />
                          )}
                          {/* Nhãn nằm đè lên ảnh: hiện / ẩn không đổi chiều cao thẻ, nên hàng thẻ và
                              nút chọn người ngồi bên dưới không nhảy khi đổi Anh ↔ Chị */}
                          {th.id === 'tet' && tetSeason && (
                            <span className="absolute left-1 top-1 rounded bg-[#c8352e] px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-[#fff4e0]">
                              🧧 {t.room.tetTag}
                            </span>
                          )}
                          {heOnly && (
                            <span className="absolute bottom-1 left-1 max-w-[calc(100%-0.5rem)] truncate rounded bg-[#14110f]/80 px-1.5 py-0.5 text-[10px] leading-tight text-[#ede6dd]">
                              {t.room.heOnly}
                            </span>
                          )}
                        </span>
                        <span className="block truncate px-2 py-1.5 text-xs font-semibold text-[#ede6dd]">{t.room.themes[th.id]}</span>
                      </button>
                    )
                  })}
                </div>
                {seatPickOn && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-sm text-[#a79e94]">{t.room.seatTitle}</span>
                    <SeatToggle seat={seat} onSeat={setSeat} onWarm={warmSeat} loading={seatLoading} label={t.room.seatTitle} names={t.room.seats} />
                    {seat === 'girl' && !girlHere && <p className="w-full text-xs text-[#a79e94]">{t.room.seatNoGirl}</p>}
                  </div>
                )}
              </section>

              <section>
                {theme === 'tet' ? (
                  <>
                    <SectionTitle index="02" title={t.room.destination} />
                    <p className="mt-3 text-xs leading-snug text-[#a79e94]">{t.room.tetNoDest}</p>
                  </>
                ) : (
                  <>
                    <SectionTitle index="02" title={t.room.destination} />
                    {/* Chọn điểm đến bằng thẻ có ảnh phố (đúng giờ đang chọn) thay cho <select> gốc */}
                    <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.room.destination}>
                      {destinations.map((d, i) => {
                        const active = i === destIndex
                        return (
                          <button
                            key={d.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => {
                              if (!active) trackEvent({name: 'Chill Place', props: {place: d.id, how: 'pick'}})
                              goTo(i)
                            }}
                            className={`group relative overflow-hidden rounded-xl border text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b27d] ${
                              active ? 'border-[#e8b27d]/70 ring-1 ring-[#e8b27d]/40' : 'border-white/10 hover:border-white/25'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh phố đã tải sẵn cho canvas, dùng lại cho nhanh */}
                            <img
                              src={d.streets[time]}
                              alt=""
                              loading="lazy"
                              className={`aspect-video w-full object-cover [image-rendering:pixelated] transition duration-300 ${active ? '' : 'opacity-70 group-hover:opacity-100'}`}
                            />
                            {d.badge === 'noel' && (
                              <span className="absolute left-1.5 top-1.5 flex items-center gap-0.5 rounded bg-[#be2c28] px-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-[#fff4dc]">
                                <svg aria-hidden viewBox="0 0 10 10" className="h-2 w-2 fill-current">
                                  <path d="M5 0l1.4 3.3L10 3.6 7.3 6l.8 3.6L5 7.7 1.9 9.6 2.7 6 0 3.6l3.6-.3z" />
                                </svg>
                                {t.room.noelTag}
                              </span>
                            )}
                            {active && (
                              <span aria-hidden className="absolute right-1.5 top-1.5 rounded bg-[#e8b27d] px-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-[#2a1a10]">
                                {t.room.now}
                              </span>
                            )}
                            <span className="block truncate px-2 py-1.5 text-xs font-semibold text-[#ede6dd]">{d.name}</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <span id="chill-travel" className="whitespace-nowrap text-sm text-[#a79e94]">
                        {t.room.autoTravel}
                      </span>
                      <div role="radiogroup" aria-labelledby="chill-travel" className="flex rounded-full border border-white/10 bg-black/20 p-0.5">
                        {TRAVEL_OPTIONS.map((o) => (
                          <button
                            key={o.value}
                            type="button"
                            role="radio"
                            aria-checked={travel === o.value}
                            tabIndex={travel === o.value ? 0 : -1}
                            onClick={() => {
                              // Tắt chuyển ga khi đang ở cảnh này = muốn dừng lại ở đây
                              if (!o.value && travel) trackEvent({name: 'Chill Place', props: {place: dest.id, how: 'stop'}})
                              setTravel(o.value)
                              travelRef.current = 0
                              setTravelElapsed(0)
                            }}
                            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs transition focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:min-h-11 touch:min-w-11 ${
                              travel === o.value ? 'bg-[#e8b27d] font-semibold text-[#2a1a10]' : 'text-[#c9c0b6] hover:text-[#ede6dd]'
                            }`}
                          >
                            {o.value ? t.room.travelMin(o.value) : t.room.travelOff}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#e8b27d] transition-[width] duration-1000 ease-linear"
                        style={{
                          width: travel ? `${Math.min(100, (travelElapsed / (travel * 60)) * 100)}%` : '0%',
                        }}
                      />
                    </div>
                    <p className="mt-2 font-mono text-[11px] tabular-nums text-[#a79e94]">
                      {String(destIndex + 1).padStart(2, '0')} / {String(destinations.length).padStart(2, '0')} · {t.room.nextStop(nextDest.name)}
                    </p>
                  </>
                )}
              </section>
            </div>
          )}

          {panelTab === 'atmosphere' && (
            <div className="space-y-4">
              <SwitchRow title={t.zen.name} desc={zen ? t.zen.descOn : t.zen.desc} on={zen} onToggle={toggleZen} />
              {/* Phòng Tết luôn là đêm quang: giờ / thời tiết không đổi gì nên ẩn đi */}
              {theme === 'tet' ? (
                <p className="text-xs leading-snug text-[#a79e94]">{t.room.tetFixed}</p>
              ) : (
                <>
                  <Field id="chill-f-time" label={t.room.time}>
                    <div>
                    <Segmented<TimeOfDay | 'auto'>
                      labelledBy="chill-f-time"
                      options={[...(clockFlag ? [{value: 'auto' as const, label: t.room.timeAuto, icon: null}] : []), ...TIMES.map((o) => ({...o, label: t.room.times[o.value]}))]}
                      value={timeFollows ? 'auto' : time}
                      onChange={(v) => {
                        setTimeAuto(v === 'auto')
                        if (v !== 'auto') setTimePick(v)
                      }}
                    />
                    {timeFollows && <p className="mt-1.5 text-xs leading-snug text-[#a79e94]">{t.room.timeAutoNow(t.room.times[time])}</p>}
                    </div>
                  </Field>
                  <Field id="chill-f-weather" label={t.room.weather}>
                    <Segmented labelledBy="chill-f-weather" options={WEATHERS.map((o) => ({...o, label: t.room.weathersShort[o.value]}))} value={weather} onChange={setWeather} />
                  </Field>
                </>
              )}
              {theme === 'cafe' && (
                <Field
                  id="chill-f-wall"
                  label={
                    <>
                      {t.room.tableWall}
                      {wallFresh && <NewDot />}
                    </>
                  }
                >
                  <div>
                    <Segmented labelledBy="chill-f-wall" options={WALLS.map((o) => ({...o, label: t.room.walls[o.value]}))} value={groupWall} onChange={chooseWall} />
                    {/* Chỉ thấy ở bàn nhóm → nói rõ tác dụng, dẫn tới chỗ xem được */}
                    {!groupView && (
                      <p className="mt-1.5 text-xs text-[#a79e94]">
                        {tableMembers ? t.room.wallSeeNow : t.room.wallBehind}
                        <button
                          type="button"
                          onClick={() => {
                            if (tableMembers) {
                              setGroupView(true)
                              // Điện thoại: bảng cài đặt che gần hết cảnh → đóng lại để xem
                              if (!window.matchMedia('(min-width: 1024px)').matches) setPanelOpen(false)
                            } else {
                              setPanelOpen(false)
                              setTableSignal((n) => n + 1)
                            }
                          }}
                          className="text-[#e8b27d] underline-offset-2 transition hover:text-[#f3cfa8] hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5"
                        >
                          {tableMembers ? t.room.goToTable : t.room.inviteFriends}
                        </button>
                      </p>
                    )}
                  </div>
                </Field>
              )}
              <SwitchRow title={t.room.pauseScene} desc={t.room.pauseSceneDesc} on={scenePaused} onToggle={() => setScenePaused((p) => !p)} />
              {catTalkFlag && <SwitchRow title={t.catTalk.setting} desc={t.catTalk.settingDesc} on={!catMuted} onToggle={toggleCatMuted} />}
              {season && (
                <Field id="chill-f-season" label={season.pack === 'tet' ? t.room.seasonLabelTet : t.room.seasonLabel}>
                  <div>
                  <Segmented labelledBy="chill-f-season" options={(['on', 'quiet', 'off'] as const).map((value) => ({value, label: t.room.seasonOptions[value], icon: null}))} value={seasonPref} onChange={chooseSeasonPref} />
                  <p className="mt-1.5 text-xs text-[#a79e94]">{t.room.seasonDesc}</p>
                  </div>
                </Field>
              )}
              {/* Bộ trộn âm nền (mix.ts): bản trộn có sẵn + mỗi tiếng 1 thanh */}
              {/* Cả khối rộng hết bảng (không chia cột nhãn như Field) cho thanh trượt đủ dài */}
              <div>
                <p className="mb-2 text-sm text-[#a79e94]">{t.room.ambienceLabel}</p>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.mix.presetsAria}>
                  {(['scene', 'busy', 'rainyNight', 'quiet'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={mixPreset === id}
                      onClick={() => choosePreset(id)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:min-h-11 ${
                        mixPreset === id ? 'border-[#e8b27d]/70 bg-[#e8b27d]/15 text-[#f3cfa8]' : 'border-white/10 text-[#c9c0b6] hover:bg-white/[0.06] hover:text-[#ede6dd]'
                      }`}
                    >
                      {t.mix.presets[id]}
                    </button>
                  ))}
                  {mixPreset === 'custom' && (
                    <span className="rounded-full border border-[#e8b27d]/70 bg-[#e8b27d]/15 px-3 py-1.5 text-xs text-[#f3cfa8]">{t.mix.custom}</span>
                  )}
                </div>
                <div className="mt-3 space-y-2.5">
                  {MIX_CHANNELS.map((c) => (
                    <label key={c} className="flex items-center gap-3">
                      <span aria-hidden className="w-5 shrink-0 text-center text-sm">
                        {MIX_ICONS[c]}
                      </span>
                      <span className="w-20 shrink-0 text-xs text-[#c9c0b6]">{t.mix.channels[c]}</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={mixShown[c]}
                        onChange={(e) => changeChannel(c, Number(e.target.value))}
                        aria-label={t.mix.channelAria(t.mix.channels[c])}
                        aria-valuetext={`${Math.round(mixShown[c] * 100)}%`}
                        className="w-full accent-[#e8b27d] touch:-my-3.5 touch:h-11"
                      />
                      <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-[#a79e94]">{Math.round(mixShown[c] * 100)}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <p className="text-xs leading-snug text-[#a79e94]">{mix ? t.mix.customHint : t.mix.sceneHint(ambienceLabel)}</p>
                  <button
                    type="button"
                    onClick={() => choosePreset('mute')}
                    className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-xs text-[#c9c0b6] transition hover:bg-white/[0.06] hover:text-[#ede6dd] focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:min-h-11 touch:px-3.5"
                  >
                    {t.mix.muteAll}
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Cuối nội dung tab (cuộn theo, không ghim đáy): phím tắt (máy có bàn phím) + credit. Ghim đáy thì
              trên điện thoại xoay ngang / iPhone SE khối này chiếm 1/4–1/3 bảng, che mất lựa chọn */}
          <div className="-mx-5 -mb-5 mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] font-mono text-[11px] text-[#a79e94]">
            {[
              ['Space', t.room.keys.play],
              ['N / P', t.room.keys.nextPrev],
              ['F', t.room.keys.fullscreen],
              ['S', t.room.keys.settings],
            ].map(([key, label]) => (
              <span key={key} className="hidden sm:inline [@media(pointer:coarse)]:hidden">
                <kbd className="rounded border border-white/15 px-1.5 py-0.5 text-[#ede6dd]">{key}</kbd> {label}
              </span>
            ))}
            <span className="uppercase tracking-[0.08em] text-white/60 sm:basis-full">{t.room.credit}</span>
            <span className="text-white/60 sm:basis-full">
              {t.room.emojiCredit}{' '}
              <a
                href="https://googlefonts.github.io/noto-emoji-animation/"
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 transition hover:text-[#ede6dd] hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5"
              >
                Noto Emoji
              </a>{' '}
              (CC BY 4.0)
            </span>
            <span className="text-white/60 sm:basis-full">
              <Link href="/chill/terms" className="underline-offset-2 transition hover:text-[#ede6dd] hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5">
                {t.room.terms}
              </Link>
              {' · '}
              <Link href="/chill/privacy" className="underline-offset-2 transition hover:text-[#ede6dd] hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5">
                {t.room.privacy}
              </Link>
            </span>
          </div>
        </div>
      </aside>
      </div>

      {cardOpen && <GreetingCard key={cardOpen} id={cardOpen} onClose={closeCard} onPlay={playCard} />}

      {/* Màn chào: cảnh + 1 lời mời + 1 nút lớn. Bấm bất kỳ đâu là vào quán và nhạc chạy
          (trình duyệt chỉ cho phát tiếng sau 1 cú bấm). Mọi nút khác chờ sau bước này.
          Màn dọc: chữ nằm trên cảnh, nút nằm dưới cảnh — không che người ngồi */}
      {!welcomeGone && obFlag && (
        <Welcome
          entered={entered}
          onGone={() => setWelcomeGone(true)}
          returning={returning}
          visitDay={visitDayOf(regular)}
          level={t.regular.levels[levelOf(visitDayOf(regular))]}
          canPickSeat={seatPickOn && hasGirl(theme)}
          seat={seat}
          onSeat={setSeat}
          onWarmSeat={warmSeat}
          seatLoading={seatLoading}
          station={stationLabel}
          track={track.title}
          customMinutes={brewFlag}
          pixelMusic={pixelFlag}
          loaded={loaded}
          onGoal={(goal) => {
            enter(goal !== 'look')
            if (goal === 'focus') setFocusStart((n) => n + 1)
          }}
          onTet={tetFlag ? (door) => openTet('welcome', door) : undefined}
          top={
            <div className="flex items-center gap-2">
              <WelcomeBack donate={donateFlag} />
              {donateShown && <DonateButton thanks={myCup} onClick={openDonate} />}
            </div>
          }
          lang={<LangSwitch />}
          legal={
            <>
              <Link href="/chill/terms" className="underline-offset-2 transition hover:text-white hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5">
                {t.room.terms}
              </Link>
              {' · '}
              <Link href="/chill/privacy" className="underline-offset-2 transition hover:text-white hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5">
                {t.room.privacy}
              </Link>
            </>
          }
        />
      )}
      {!welcomeGone && !obFlag && (
        <div
          inert={entered}
          onClick={() => enter(true)}
          onTransitionEnd={(e) => entered && e.target === e.currentTarget && setWelcomeGone(true)}
          className={`absolute inset-0 z-50 flex cursor-pointer flex-col items-center justify-end gap-6 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-6 pb-[max(2.5rem,9dvh)] text-center transition-opacity duration-500 portrait:justify-between portrait:bg-[linear-gradient(to_bottom,rgba(0,0,0,0.85),rgba(0,0,0,0.55)_36%,transparent_48%,transparent_60%,rgba(0,0,0,0.75))] portrait:pb-[max(1.5rem,6dvh)] portrait:pt-[11dvh] ${
            entered ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <div className="absolute inset-x-0 top-0 flex cursor-default items-center justify-between gap-3 p-3 sm:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <WelcomeBack donate={donateFlag} />
              {donateShown && <DonateButton thanks={myCup} onClick={openDonate} />}
            </div>
            <LangSwitch />
          </div>
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#e8b27d]">Chill for work</p>
            <h2 className="mt-3 text-balance text-2xl font-semibold leading-tight tracking-tight text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.7)] sm:text-4xl">
              {returning ? t.welcome.titleBack : t.welcome.title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-pretty text-sm leading-relaxed text-[#ede6dd] [text-shadow:0_1px_10px_rgba(0,0,0,0.8)] sm:text-base">{t.welcome.sub}</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            {returning && visitDayOf(regular) >= 2 && (
              <p className="mb-1 flex items-center gap-1.5 rounded-full border border-[#e8b27d]/40 bg-black/50 px-3 py-1 text-xs text-[#f3cfa8] backdrop-blur">
                <PawIcon />
                {t.welcome.visit(visitDayOf(regular), t.regular.levels[levelOf(visitDayOf(regular))])}
              </p>
            )}
            {seatPickOn && (
              // Chọn người ngồi — không tính là "vào quán" (cả màn chào bắt click). Hiện ở mọi phòng;
              // phòng chưa có bản nữ thì cảnh tạm là anh, có 1 dòng giải thích, không đổi phòng
              <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="mb-1 flex flex-col items-center gap-1.5">
                <p className="text-xs text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">{t.welcome.seat}</p>
                <SeatToggle seat={seat} onSeat={setSeat} onWarm={warmSeat} loading={seatLoading} label={t.welcome.seat} names={t.room.seats} variant="touch" />
                {seat === 'girl' && !girlHere && (
                  <p className="max-w-xs text-center text-xs text-white/75 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">{t.room.seatNoGirl}</p>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                enter(true)
              }}
              // Trang chưa tải xong script thì bấm chưa có tác dụng → nút mờ + con trỏ chờ
              aria-busy={!loaded}
              className={`flex min-h-14 items-center gap-3 rounded-full bg-[#e8b27d] py-2 pl-5 pr-7 text-base font-semibold text-[#2a1a10] shadow-[0_16px_40px_-12px_rgba(232,178,125,0.7)] transition hover:bg-[#f0c294] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8b27d] motion-safe:hover:scale-[1.03] ${
                loaded ? '' : 'cursor-progress opacity-60'
              }`}
            >
              <PlayIcon />
              {t.welcome.enter}
            </button>
            <p className="mt-1 max-w-[80vw] truncate font-mono text-[10px] uppercase tracking-[0.2em] text-white/70">
              ♪ {stationLabel} · {track.title}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                enter(false)
              }}
              className="flex min-h-11 items-center px-3 text-xs text-white/75 underline underline-offset-4 transition hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b27d]"
            >
              {t.welcome.look}
            </button>
            {/* Tên ngồi quán (tạo sẵn ngẫu nhiên), bấm "đổi tên" để sửa — không tính là "vào quán" */}
            <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="[text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
              <NameField label={t.name.welcome} className="justify-center text-white/75" />
            </div>
            {/* Bấm link không được tính là "vào quán" (cả màn chào bắt click) */}
            <p className="mt-1 text-[10px] text-white/45" onClick={(e) => e.stopPropagation()}>
              <Link href="/chill/terms" className="underline-offset-2 transition hover:text-white hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5">
                {t.room.terms}
              </Link>
              {' · '}
              <Link href="/chill/privacy" className="underline-offset-2 transition hover:text-white hover:underline touch:-my-3.5 touch:inline-block touch:py-3.5">
                {t.room.privacy}
              </Link>
            </p>
          </div>
        </div>
      )}
      <InAppHint onShow={setInAppOn} />
    </div>
  )
}

// Công tắc ngôn ngữ EN / VI (màn chào + đầu bảng cài đặt)
function LangSwitch({className = ''}: {className?: string}) {
  const lang = useLang()
  const t = useT()
  const choose = (next: Lang) => {
    if (next === lang) return
    setLang(next)
    trackEvent({name: 'Chill Lang', props: {lang: next}})
  }
  return (
    <div role="radiogroup" aria-label={t.common.language} className={`flex shrink-0 rounded-md border border-white/15 bg-black/45 p-0.5 backdrop-blur ${className}`}>
      {(['en', 'vi'] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={lang === l}
          tabIndex={lang === l ? 0 : -1}
          aria-label={l === 'en' ? 'English' : 'Tiếng Việt'}
          onClick={() => choose(l)}
          className={`h-8 min-w-9 rounded px-2 font-mono text-[11px] uppercase tracking-[0.12em] transition focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 touch:min-w-11 ${
            lang === l ? 'bg-[#e8b27d] font-semibold text-[#2a1a10]' : 'text-white/80 hover:text-white'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  )
}

// ---------- Thành phần phụ ----------

function Visualizer({audioRef, playing}: {audioRef: React.RefObject<ChillAudio | null>; playing: boolean}) {
  const barsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bars = barsRef.current ? Array.from(barsRef.current.children as HTMLCollectionOf<HTMLElement>) : []
    if (!playing) {
      bars.forEach((b) => (b.style.transform = 'scaleY(0.15)'))
      return
    }
    // Giảm chuyển động: sóng đứng yên ở mức vừa, không nhảy theo nhạc
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bars.forEach((b, i) => (b.style.transform = `scaleY(${(0.3 + 0.25 * Math.abs(Math.sin(i))).toFixed(2)})`))
      return
    }
    const data = new Uint8Array(32)
    let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      audioRef.current?.levels(data)
      bars.forEach((b, i) => {
        // Nhạc lo-fi đã cắt treble nên năng lượng dồn ở vài dải đầu
        const v = Math.min(1, (data[Math.min(data.length - 1, 1 + i)] / 255) * 1.4)
        b.style.transform = `scaleY(${Math.max(0.15, v * v).toFixed(2)})`
      })
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [audioRef, playing])

  return (
    <div ref={barsRef} className="hidden h-8 items-center gap-[3px] @xl:flex" aria-hidden>
      {Array.from({length: 12}).map((_, i) => (
        <span key={i} className="h-full w-[3px] origin-center rounded-full bg-white/30 transition-transform duration-75" />
      ))}
    </div>
  )
}

// Chọn người ngồi nam / nữ: 2 nút có mặt nhân vật, cắt từ ảnh nội thất phòng Cửa sổ quán
// (vùng đầu người ngồi, px 1280: x 980–1140, y 270–430)
// Bong bóng lời mèo cạnh mèo (aria-hidden: trình đọc màn hình đọc vùng riêng, xem catAnnounce).
// Giảm chuyển động: chỉ mờ dần, không nảy / phóng. Mèo sát mép màn (điện thoại dọc sau khi lia cảnh) → đẩy bong bóng
// vào trong cho trọn trong màn, cách mép ≥ 8 px. `anchor` = mép trái bong bóng khi neo mặc định
// (px màn hình), đổi khi cảnh lia
function CatBubble({text, show, anchor}: {text: string; show: boolean; anchor: number}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const left = Math.max(8, Math.min(anchor, window.innerWidth - 8 - el.offsetWidth))
    setShift(Math.round(left - anchor))
  }, [text, anchor])
  return (
    <span
      ref={ref}
      aria-hidden
      style={shift ? {marginLeft: shift} : undefined}
      className={`pointer-events-none absolute bottom-full left-[62%] z-10 mb-2 w-max max-w-[min(240px,calc(100vw-16px))] origin-bottom-left rounded-2xl border-2 ${shift < -24 ? '' : 'rounded-bl-sm'} border-[#2a1a10] bg-[#fbf1d2] px-3 py-2 text-left text-sm font-semibold leading-snug text-[#2a1a10] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.7)] transition duration-500 motion-reduce:transition-opacity ${
        show ? 'scale-100 opacity-100' : 'translate-y-1 scale-95 opacity-0 motion-reduce:translate-y-0 motion-reduce:scale-100'
      } motion-safe:animate-[chill-pop_0.35s_ease-out]`}
    >
      {text} 🐾
    </span>
  )
}

// Mèo trò chuyện: ?cattalk=1 / ?cattalk=0 ghi đè công tắc Studio
function catTalkWanted(on: boolean) {
  const param = new URLSearchParams(window.location.search).get('cattalk')
  return param ? param !== '0' : on
}

// Phin đang chạy dở từ lần trước (Focus.tsx lưu ở chill:focus)
function focusRunningAtMount() {
  try {
    const saved = JSON.parse(localStorage.getItem('chill:focus') ?? 'null') as {endsAt?: number; pausedLeft?: number} | null
    return Boolean(saved && (Number(saved.pausedLeft) > 0 || Number(saved.endsAt) > Date.now()))
  } catch {
    return false
  }
}

function SectionTitle({index, title}: {index: string; title: string}) {
  return (
    <h2 className="flex items-baseline gap-3 font-mono text-xs uppercase tracking-[0.25em]">
      <span className="text-[#a79e94]">{index}</span>
      <span>{title}</span>
    </h2>
  )
}

// `id`: gắn cho nhãn, để nhóm nút bên cạnh (Segmented labelledBy) đọc được tên nhóm
function Field({id, label, children}: {id?: string; label: React.ReactNode; children: React.ReactNode}) {
  return (
    <div className="grid items-center gap-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
      <span id={id} className="flex items-center gap-1.5 text-sm text-[#a79e94]">{label}</span>
      {children}
    </div>
  )
}

// Nhóm chọn một (Thời gian, Thời tiết, Tường bàn, Trang trí Noel): radiogroup như mọi nhóm
// chọn-một khác trong quán — 1 lần Tab, mũi tên đổi lựa chọn (radio-keys.ts). Ô đang chọn có viền
// cam (4:1 trên nền bảng) ngoài nền cam nhạt, không chỉ dựa vào màu nền 1.3:1
function Segmented<T extends string>({
  options,
  value,
  onChange,
  labelledBy,
}: {
  options: {value: T; label: string; icon: React.ReactNode}[]
  value: T
  onChange: (v: T) => void
  labelledBy?: string
}) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className={`grid gap-1 rounded-xl border border-white/10 p-1 ${options.length === 2 ? 'grid-cols-2' : options.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={`flex min-w-0 items-center justify-center gap-1 rounded-lg border px-1 py-[7px] text-[13px] transition touch:min-h-11 ${
            value === o.value ? 'border-[#e8b27d]/60 bg-[#e8b27d]/15 text-[#f3cfa8]' : 'border-transparent text-[#a79e94] hover:bg-white/[0.04] hover:text-[#ede6dd]'
          }`}
        >
          {/* 4 ô thì hẹp: bỏ icon cho chữ không bị cắt */}
          {options.length < 4 && o.icon}
          <span className="truncate whitespace-nowrap">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

function RoundButton({label, onClick, children}: {label: string; onClick: () => void; children: React.ReactNode}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[#ede6dd] transition hover:bg-white/[0.06] touch:h-11 touch:w-11"
    >
      {children}
    </button>
  )
}

// Rãnh gạt dùng chung: tắt = rãnh nâu tối viền mảnh + núm be; bật = rãnh hổ phách (cùng
// tông nút Play) + núm tối. Màu rãnh và vị trí núm đổi CÙNG lúc — không có khoảnh khắc
// rãnh đã sáng mà núm còn nằm bên trái. sm: 36×20 núm 14 · lg: 44×26 núm 20
function SwitchTrack({on, size = 'sm'}: {on: boolean; size?: 'sm' | 'lg'}) {
  const lg = size === 'lg'
  return (
    <span
      aria-hidden
      className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-200 ${lg ? 'h-[26px] w-11' : 'h-5 w-9'} ${
        on ? 'border-[#e8b27d] bg-[#e8b27d]' : 'border-white/20 bg-[#3a2a1e]'
      }`}
    >
      <span
        className={`absolute left-[2px] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-[transform,background-color] duration-200 ${lg ? 'h-5 w-5' : 'h-3.5 w-3.5'} ${
          on ? `bg-[#2a1a10] ${lg ? 'translate-x-[18px]' : 'translate-x-4'}` : 'translate-x-0 bg-[#e8dccb]'
        }`}
      />
    </span>
  )
}

// Công tắc "Ngắm cảnh" (chế độ Zen) trên thanh trên: cả khung là một công tắc
// (role="switch"), bấm chữ hay rãnh đều gạt được. `fresh` = chưa bật lần nào → chấm cam +
// vòng sáng; `hint` = bong bóng giới thiệu 1 lần; `floating` = bản nổi trong Zen (điện
// thoại cao 44px cho dễ chạm)
function ZenToggle({
  on,
  onToggle,
  fresh = false,
  hint = false,
  onCloseHint,
  floating = false,
  iconOnly = false,
  className = '',
}: {
  on: boolean
  onToggle: () => void
  fresh?: boolean
  hint?: boolean
  onCloseHint?: () => void
  floating?: boolean
  // Quán gọn: chỉ còn icon con mắt cỡ nút vuông như Toàn màn hình, tên hiện khi rê chuột
  iconOnly?: boolean
  className?: string
}) {
  const t = useT()
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={t.zen.aria}
        title={on ? t.zen.titleOn : `${t.zen.desc} (H)`}
        onClick={onToggle}
        className={
          iconOnly
            ? 'relative flex h-9 w-9 items-center justify-center rounded-md bg-black/45 text-white/90 backdrop-blur transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 touch:w-11'
            : `relative flex items-center gap-2.5 rounded-md border border-[#e8b27d]/45 bg-[#2a1f18]/80 pl-3 pr-2 text-xs font-medium text-[#f6dcbd] shadow-[0_4px_14px_-6px_rgba(0,0,0,0.8)] backdrop-blur transition hover:border-[#e8b27d]/80 hover:bg-[#3a2a1e]/85 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b27d] ${
                floating ? 'h-11 sm:h-9' : 'h-9'
              }`
        }
      >
        {fresh && <span aria-hidden className="chill-ring pointer-events-none absolute inset-0 rounded-md border-2 border-[#e8b27d]" />}
        {iconOnly ? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="8" cy="8" r="2" fill="currentColor" />
          </svg>
        ) : (
          <>
            <span>{t.zen.name}</span>
            <SwitchTrack on={on} />
          </>
        )}
        {fresh && (
          <span aria-hidden className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#f08a5d] opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-black/40 bg-[#f08a5d]" />
          </span>
        )}
      </button>

      {/* Bong bóng giới thiệu ngay dưới công tắc, cùng kiểu thông báo "Có gì mới" */}
      <div
        role="status"
        className={`absolute right-0 top-full z-40 mt-2 w-[min(280px,calc(100vw-24px))] transition duration-300 ${
          hint ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1 opacity-0'
        }`}
      >
        {hint && (
          <div className="flex items-start gap-2 rounded-xl border border-[#e8b27d]/30 bg-[#1b1a21]/95 p-3 text-left shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md">
            <span aria-hidden className="mt-0.5 text-sm leading-none">
              🍃
            </span>
            <button type="button" onClick={onToggle} className="min-w-0 flex-1 text-left">
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#e8b27d]">{t.zen.newLabel}</span>
              <span className="mt-0.5 block text-sm leading-snug text-[#ede6dd]">{t.zen.desc}</span>
              <span className="mt-1 block text-xs text-[#f3cfa8] underline-offset-2 hover:underline">{t.zen.tryIt}</span>
            </button>
            <button
              type="button"
              onClick={onCloseHint}
              aria-label={t.common.hideTip}
              className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#a79e94] transition hover:bg-white/10 hover:text-[#ede6dd]"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// Dòng công tắc trong bảng cài đặt ("Ngắm cảnh" — chủ yếu cho điện thoại vì thanh trên đã
// chật — và "Dừng cảnh"): cả dòng cao 56px là một công tắc, rãnh 44×26
function SwitchRow({title, desc, on, onToggle}: {title: string; desc: string; on: boolean; onToggle: () => void}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex min-h-14 w-full items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-left transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[#e8b27d]"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-[#ede6dd]">{title}</span>
        <span className="block text-xs text-[#a79e94]">{desc}</span>
      </span>
      <SwitchTrack on={on} size="lg" />
    </button>
  )
}

// Cửa sổ nổi bản Document PiP (Chrome / Edge) — ?mini=video ép dùng bản video để thử
const docPiP = () => canMiniPlayer() && new URLSearchParams(window.location.search).get('mini') !== 'video'

// Báo bài / trạm / phát-dừng cho cửa sổ nổi dạng video (MiniVideo.ts tự vẽ chữ lên khung)
function MiniVideoSync({video, open, title, station, playing, onToggle, timer = null}: {video: React.RefObject<MiniVideo | null>; open: boolean; title: string; station: string; playing: boolean; onToggle: () => void; timer?: MiniVideoTimer | null}) {
  const timerKey = timer ? JSON.stringify(timer) : ''
  useEffect(() => {
    const mv = video.current
    if (!mv) return
    mv.update({title, station, playing, timer: timerKey ? (JSON.parse(timerKey) as MiniVideoTimer) : null}, onToggle)
  }, [video, open, title, station, playing, onToggle, timerKey])
  return null
}

function StageButton({label, onClick, children}: {label: string; onClick: () => void; children: React.ReactNode}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 items-center justify-center rounded-md bg-black/45 text-white/90 backdrop-blur transition hover:bg-black/65 touch:h-11 touch:w-11"
    >
      {children}
    </button>
  )
}

// ---------- Icon (SVG inline, 16px) ----------

const iconProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

function PlayIcon({small}: {small?: boolean}) {
  const s = small ? 14 : 20
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />
    </svg>
  )
}

function PauseIcon({small}: {small?: boolean}) {
  const s = small ? 14 : 20
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  )
}

function PrevIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M19 5v14l-10-7 10-7Z" />
      <rect x="5" y="5" width="2.5" height="14" rx="1" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M5 5v14l10-7L5 5Z" />
      <rect x="16.5" y="5" width="2.5" height="14" rx="1" />
    </svg>
  )
}

// Nút về trang chủ ở màn chào. Có nút ☕ đứng cạnh thì chỉ còn mũi tên (tên trong aria-label)
// để góc trái gọn, hai nút cùng cỡ
function WelcomeBack({donate}: {donate: boolean}) {
  const t = useT()
  return (
    <Link
      href="/"
      aria-label={t.welcome.home}
      title={donate ? t.welcome.home : undefined}
      className={`flex h-9 items-center gap-1.5 rounded-md bg-black/45 text-xs text-white/90 backdrop-blur transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 ${donate ? 'w-9 justify-center touch:w-11' : 'px-2.5'}`}
    >
      <ArrowIcon dir="left" />
      {!donate && 'Bin Nguyen'}
    </Link>
  )
}

function ArrowIcon({dir}: {dir: 'left' | 'right'}) {
  return (
    <svg {...iconProps}>
      <path d={dir === 'left' ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'} />
    </svg>
  )
}

// Nút tim của Bài của tôi: trong dòng bài (size md, 40px) và cạnh tên bài đang phát
function FavButton({on, title, onToggle, round = false, pixel = false}: {on: boolean; title: string; onToggle: () => void; round?: boolean; pixel?: boolean}) {
  const t = useT()
  const label = on ? t.room.favRemove(title) : t.room.favAdd(title)
  // Tim pixel bung sáng ngay sau cú thả (không bung lại khi đổi sang bài đã thả tim từ trước)
  const [burst, setBurst] = useState(false)
  useEffect(() => {
    if (!burst) return
    const timer = window.setTimeout(() => setBurst(false), 400)
    return () => window.clearTimeout(timer)
  }, [burst])
  return (
    <button
      type="button"
      onClick={() => {
        setBurst(!on)
        onToggle()
      }}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`flex h-10 w-10 shrink-0 items-center justify-center transition focus-visible:outline-2 focus-visible:outline-[#e8b27d] touch:h-11 touch:w-11 ${round ? 'rounded-full' : 'rounded-lg'} ${
        on ? 'text-rose-300 hover:bg-white/[0.06]' : 'text-[#a79e94] hover:bg-white/[0.06] hover:text-rose-200'
      }`}
    >
      {pixel ? <PixelHeart filled={on} burst={burst} /> : <HeartIcon filled={on} />}
    </button>
  )
}

function HeartIcon({filled, size = 16}: {filled: boolean; size?: number}) {
  return (
    <svg {...iconProps} width={size} height={size} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20.5s-7.5-4.6-9.4-9.3C1.3 7.9 3.4 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.4 0 5.5 3.4 4.2 6.7-1.9 4.7-9.4 9.3-9.4 9.3Z" />
    </svg>
  )
}

function RepeatOneIcon() {
  return (
    <svg {...iconProps}>
      <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3M11 10.5l1.5-1v5" />
    </svg>
  )
}

function FullscreenIcon() {
  return (
    <svg {...iconProps} width={14} height={14}>
      <path d="M8 3H3v5M21 8V3h-5M16 21h5v-5M3 16v5h5" />
    </svg>
  )
}

function MiniPlayerIcon() {
  return (
    <svg {...iconProps} width={14} height={14}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <rect x="12" y="12" width="7" height="5" rx="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function ExitFullscreenIcon() {
  return (
    <svg {...iconProps} width={14} height={14}>
      <path d="M3 8h5V3M16 3v5h5M21 16h-5v5M8 21v-5H3" />
    </svg>
  )
}

function SlidersIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg {...iconProps}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function SunriseIcon() {
  return (
    <svg {...iconProps}>
      <path d="M17 18a5 5 0 0 0-10 0M12 2v7M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M8 6l4-4 4 4" />
    </svg>
  )
}

function SunsetIcon() {
  return (
    <svg {...iconProps}>
      <path d="M17 18a5 5 0 0 0-10 0M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M16 5l-4 4-4-4" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg {...iconProps}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  )
}

function RainIcon() {
  return (
    <svg {...iconProps}>
      <path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3M16 14v6M8 14v6M12 16v6" />
    </svg>
  )
}

// Tab trạm Noel: viền đỏ, nền ửng đỏ sang xanh thông, dây đèn nhỏ dọc mép trên (NoelTabLights)
const noelTabClass = (on: boolean) =>
  `relative bg-gradient-to-r from-[#c8352e]/25 to-[#2f8a58]/25 ${on ? 'border-[#ffd98a]/70 text-[#fff1d6]' : 'border-[#d9534a]/50 text-[#f0dcc8] hover:border-[#ffd98a]/50 hover:text-[#fff1d6]'}`

const NOEL_BULBS = ['#ff5a4c', '#ffc94d', '#6ee39a', '#7ab8ff', '#ff5a4c']

function NoelTabLights() {
  return (
    <span aria-hidden className="pointer-events-none absolute -top-[3px] left-3 right-3 flex justify-between">
      {NOEL_BULBS.map((c, i) => (
        <span key={i} className="h-1 w-1 rounded-full motion-safe:animate-pulse" style={{background: c, boxShadow: `0 0 4px ${c}`, animationDelay: `${i * 0.37}s`}} />
      ))}
    </span>
  )
}

// Sao nhiều màu của sự kiện theo mùa. mono: tô bằng màu chữ (chip Noel đang chọn nền hổ phách đặc,
// sao vàng / xanh sẽ chìm)
function EventStar({mono = false}: {mono?: boolean}) {
  const id = useId()
  return (
    <svg aria-hidden viewBox="0 0 10 10" className="mr-1.5 inline-block h-3 w-3 -translate-y-px">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5a4c" />
          <stop offset="0.4" stopColor="#ffc94d" />
          <stop offset="0.7" stopColor="#6ee39a" />
          <stop offset="1" stopColor="#7ab8ff" />
        </linearGradient>
      </defs>
      <path fill={mono ? 'currentColor' : `url(#${id})`} d="M5 0l1.4 3.3L10 3.6 7.3 6l.8 3.6L5 7.7 1.9 9.6 2.7 6 0 3.6l3.6-.3z" />
    </svg>
  )
}

// Chấm cam "tính năng mới" nhỏ, nằm cạnh chữ
function NewDot() {
  const t = useT()
  return (
    <span role="img" aria-label={t.common.isNew} className="relative inline-flex h-2 w-2 shrink-0">
      <span className="absolute inline-flex h-full w-full rounded-full bg-[#f08a5d] opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#f08a5d]" />
    </span>
  )
}

function BrickIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19" />
    </svg>
  )
}

function GlassIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3 4h18v16H3zM12 4v16M3 9h18M6 17l3-3M14.5 17l4-4" />
    </svg>
  )
}

function MistIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 14h16M4 18h12M6 10h14M8 6h10" />
    </svg>
  )
}

function VolumeIcon({muted}: {muted: boolean}) {
  return (
    <svg {...iconProps}>
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      {muted ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
    </svg>
  )
}

function MusicIcon() {
  return (
    <svg {...iconProps}>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  )
}

function CloudIcon() {
  return (
    <svg {...iconProps}>
      <path d="M17.5 19H7a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 11 4 4 0 0 1 17.5 19Z" />
    </svg>
  )
}

// Nút bật / tắt chỉ có icon (Lặp 1 bài, Trộn bài): 32px trên máy tính, 44px trên màn chạm. Đang bật:
// nền cam và chấm nhỏ dưới icon (không chỉ dựa vào màu)
function ToggleIconButton({on, label, onClick, children}: {on: boolean; label: string; onClick: () => void; children: React.ReactNode}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition touch:h-11 touch:w-11 ${
        on ? 'bg-[#e8b27d]/15 text-[#f3cfa8]' : 'text-[#a79e94] hover:bg-white/[0.06] hover:text-[#ede6dd]'
      }`}
    >
      {children}
      {on && <span aria-hidden className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#e8b27d] touch:bottom-1.5" />}
    </button>
  )
}

function PawIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <ellipse cx="8" cy="11" rx="3.6" ry="3" />
      <circle cx="3.4" cy="6.6" r="1.6" />
      <circle cx="6.2" cy="3.8" r="1.6" />
      <circle cx="9.8" cy="3.8" r="1.6" />
      <circle cx="12.6" cy="6.6" r="1.6" />
    </svg>
  )
}

function MenuCardIcon() {
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="none" aria-hidden shapeRendering="crispEdges">
      <rect x="1" y="1" width="10" height="12" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 4.5h5M3.5 7h5M3.5 9.5h3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
