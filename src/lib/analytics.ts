import {track} from '@vercel/analytics'

// Tên event tập trung 1 chỗ để dashboard Vercel không bị lệch tên
// (vd "contact open" vs "Contact Open"). Funnel chính:
//   xem /work/... → Contact Open → Contact Submit / Book Call Click
export type AnalyticsEvent =
  | {name: 'Contact Open'; props: {source: string}}
  | {name: 'Contact Submit'; props?: undefined}
  | {name: 'Book Call Click'; props?: undefined}
  | {name: 'CTA Click'; props: {cta: string}}
  | {name: 'Social Click'; props: {network: string}}
  | {name: 'Share'; props: {platform: string}}
  // Phễu /chill (trang 1 màn hình nên bounce rate của Vercel không nói lên gì):
  //   Chill Visit → Chill Start (lần bấm phát đầu tiên) → Chill Listen (mốc phút đã nghe)
  // `visitor`: new = lần đầu · same-day / within-week / later = khoảng cách từ lần ghé trước
  // · returning = khách cũ từ trước khi có mốc này
  // `ref` = khách tới từ đâu: ?ref= trên link (vd yt, ext), không có thì utm_source, không có nữa thì "none"
  // `ready` = số giây từ lúc mở trang tới lúc quán chạy được (nút bấm có tác dụng), theo khoảng
  // (xem secBucket). Khách đi trước mốc này thì không có event nào cả, kể cả Chill Visit
  | {name: 'Chill Visit'; props: {visitor: 'new' | 'returning' | 'same-day' | 'within-week' | 'later'; ref: string; trip?: 'home' | 'away' | 'back'; ready: string}}
  // from: welcome = nút ở màn chào · resume = nút "Bật nhạc" khách cũ thấy khi vào thẳng quán
  // · player = nút phát / phím Space
  | {name: 'Chill Start'; props: {from: 'welcome' | 'player' | 'resume' | 'banner' | 'card'}}
  // Lần phát đầu tiên có ra tiếng không: ok + sec = số giây từ lúc bấm tới lúc có tiếng ·
  // blocked = trình duyệt chặn tự phát · muted = phát nhưng AudioContext bị treo (không ra tiếng)
  // · error = tải bài lỗi. Không ok thì quán tự dừng để nút phát hiện lại cho khách bấm
  | {name: 'Chill Sound'; props: {result: 'ok' | 'blocked' | 'muted' | 'error'; sec?: string}}
  // Chill Listen đếm theo trạng thái nút phát, không theo tiếng thật — xem Chill Sound
  | {name: 'Chill Listen'; props: {minutes: number}}
  // Khách rời trang khi chưa nghe đủ 1 phút. stage: welcome = chưa vào quán · look = vào ngắm cảnh,
  // chưa bật nhạc · silent = đã bấm phát, chưa có tiếng · listening = có tiếng, chưa đủ 1 phút.
  // sec = số giây ở lại tính từ lúc quán chạy được. Gửi lúc pagehide nên có thể rơi mất vài lượt
  | {name: 'Chill Leave'; props: {stage: 'welcome' | 'look' | 'silent' | 'listening'; sec: string}}
  | {name: 'Chill Look Around'; props?: undefined}
  // Màn chào kiểu onboarding (welcomeObOpen): khách chọn gì để vào quán (1 chạm cho mọi khách)
  // early = bấm lúc trang chưa chạy xong, cú bấm được giữ lại và chạy khi trang sẵn sàng (EarlyTap.tsx)
  | {name: 'Chill Welcome'; props: {goal: 'music' | 'focus' | 'look'; visitor: 'new' | 'returning'; early?: boolean}}
  // Mướp chúc Tết (công tắc Studio tetCardOpen). Đo thành công = số thiệp gửi (send) / số thiệp được mở (unwrap)
  // open: mở phần soạn thiệp, from = welcome (tab màn chào) · topbar (nút 🧧) · menu (Thực đơn › Khác) · link ("Gửi thiệp ngay" từ thiệp nhận được) · lixi (link ngắn /lixi)
  // group / shuffle / theme: các bước soạn · send: bấm Gửi thiệp · copy / share / facebook: cách gửi đi
  // khoe: bấm "Khoe lộc" (ảnh lộc), channel = native (bảng chia sẻ có ảnh) · preview (hiện ảnh để nhấn giữ / tải về), tier = bậc lộc
  // gieo: chỉ gieo quẻ (không xem tuổi) · phan: nhờ thầy Mướp phán (có xem tuổi), tier = binh-an · cat · dai-cat.
  //   Không bao giờ gửi tuổi, giới tính, tên người xem quẻ
  // view: mở link thiệp (thấy phong bao) · unwrap: mở thiệp, channel = tap (nút) · tear (vuốt xé bao) · reply: bấm "Gửi thiệp ngay"
  | {name: 'Chill Tet'; props: {action: 'open' | 'group' | 'shuffle' | 'theme' | 'send' | 'copy' | 'share' | 'facebook' | 'view' | 'unwrap' | 'reply' | 'khoe' | 'gieo' | 'phan' | 'door' | 'cross'; from?: 'welcome' | 'topbar' | 'menu' | 'link' | 'lixi' | 'que' | 'mai'; door?: 'thiep' | 'que' | 'hub'; group?: string; theme?: string; channel?: string; tier?: string}}
  // Thiệp của Mướp (greetCardOpen): hiện · lật đọc thư · bấm nút nhạc · đóng
  | {name: 'Chill Card'; props: {card: 'noel' | 'newyear'; action: 'show' | 'read' | 'play' | 'close'}}
  | {name: 'Chill Lang'; props: {lang: 'en' | 'vi'}}
  // Đồng hồ phin: bắt đầu / làm xong / dừng giữa chừng
  | {name: 'Chill Focus'; props: {action: 'open' | 'start' | 'done' | 'stop' | 'break-start' | 'break-done' | 'break-skip' | 'auto-on' | 'auto-off' | 'pause' | 'resume' | 'compact' | 'music-start' | 'music-reroll' | 'music-save'; break?: 'short' | 'long'; minutes?: number; music?: 'suggest' | 'list' | 'current'; mood?: string; ui?: 'lite' | 'full'; quick?: boolean}}
  | {name: 'Chill Todo'; props: {action: 'add' | 'done' | 'book'}}
  | {name: 'Chill Shelf'; props: {action: 'gift' | 'open'}}
  // Mèo đi chơi xa: mời / tiễn / để mai / nhận bưu thiếp (hours = số giờ từ lúc mèo về tới lúc nhận) / ghé nơi đó
  | {name: 'Chill Trip'; props: {action: 'offer' | 'send' | 'later' | 'collect' | 'visit-place'; place: string; hours?: number; from?: 'phin' | 'listen'}}
  | {name: 'Chill Install'; props: {action: 'open' | 'accepted' | 'dismissed' | 'installed' | 'help'}}
  | {name: 'Chill App Open'; props?: undefined}
  | {name: 'Chill Mix'; props: {preset: 'scene' | 'busy' | 'rainyNight' | 'quiet' | 'mute' | 'custom'}}
  | {name: 'Chill Quest'; props: {action: 'vote'; option: string}}
  // again = máy này từng nghe bài này trước đây (favs.ts); không có khi chặn storage
  | {name: 'Chill Play'; props: {track: string; again?: boolean}}
  // Bài của tôi (favOpen): thả / bỏ tim (from: list = dòng trong danh sách · bar = bài đang phát),
  // play = bắt đầu nghe từ tab Của tôi, repeat = bật / tắt phát lặp 1 bài
  | {name: 'Chill Fav'; props: {action: 'add' | 'remove' | 'play' | 'repeat-on' | 'repeat-off'; from?: 'list' | 'bar'; count?: number}}
  | {name: 'Chill Pet Cat'; props?: undefined}
  | {name: 'Chill Cat Toy'; props?: undefined}
  // Mèo trò chuyện (catTalkOpen): câu mèo thật sự nói ra — chào (id = loại chào), lời mời (id = món), lúc chơi
  | {name: 'Chill Cat Talk'; props: {kind: 'greet' | 'guide' | 'chat' | 'play' | 'setting'; id: string}}
  // Kênh YouTube (ytInviteOpen): Mướp mời · khách mở kênh · Để sau · hết giờ không bấm
  | {name: 'Chill YouTube'; props: {action: 'invite' | 'open' | 'later' | 'timeout'; from: 'cat' | 'menu'}}
  | {name: 'Chill Donate Open'; props?: {from: string}}
  // Lời mời 1 ly lúc nghỉ phin (DonateNudge.tsx): hiện · bấm mời · bấm ✕
  | {name: 'Chill Donate Nudge'; props: {action: 'show' | 'open' | 'later'}}
  | {name: 'Chill Board Open'; props?: undefined}
  | {name: 'Chill Donate Thanks'; props: {method: string}}
  | {name: 'Chill Updates Open'; props: {from: string}}
  | {name: 'Chill Update Try'; props: {action: string}}
  // Banner tin mới trên thanh nhạc: hiện / bấm nút chính / mở Có gì mới / đóng
  | {name: 'Chill Update Banner'; props: {act: 'show' | 'try' | 'more' | 'close'; action: string}}
  | {name: 'Chill Table'; props: {action: 'create' | 'join' | 'copy' | 'leave' | 'view' | 'wall-glass' | 'wall-brick'}}
  | {name: 'Chill Zen'; props: {on: 'on' | 'off'}}
  // Cảnh nào được thích: `place` = slug điểm đến trong Studio.
  // Chill Place: pick = tự bấm chọn cảnh · stop = tắt "tự chuyển ga" khi đang ở cảnh này
  // (chuyển ga tự động không tính). Chill Stay: mốc phút ngồi ở 1 cảnh trong 1 lần mở
  // trang — chỉ tính lúc tab đang hiện, chuyển ga đang tắt và nhìn thấy phố
  | {name: 'Chill Place'; props: {place: string; how: 'pick' | 'stop'}}
  | {name: 'Chill Stay'; props: {place: string; minutes: number}}
  // Bảng nhật ký: mở bảng / treo mẩu lên tường / cất mẩu vào sổ / báo cáo mẩu
  | {name: 'Chill Diary'; props: {action: 'open' | 'pin' | 'keep' | 'report' | 'phin-mood' | 'phin-write'}}
  // Khách chọn món cà phê cho ly trên bàn nhật ký
  | {name: 'Chill Drink'; props: {drink: 'den' | 'sua' | 'bacxiu'}}
  | {name: 'Chill Layout'; props: {group: 'shelf' | 'diary' | 'table' | 'hints'; on: boolean; by: 'user' | 'auto' | 'preset'}}
  // Tự gọn khi pha: hide = phin này quán có cất đồ · off/on = khách tắt / bật · deliver = tin để dành được đưa ra lúc nghỉ
  | {name: 'Chill Focus Tidy'; props: {action: 'hide'} | {action: 'off' | 'on'; by: 'notice' | 'menu'} | {action: 'deliver'; kind: 'greet' | 'weather' | 'trip' | 'messages' | 'banner' | 'donate'}}
  | {name: 'Chill Guide'; props: {action: 'hint' | 'menu'; step: 'open' | 'phin' | 'drink' | 'cat' | 'diary' | 'settings' | 'shelf' | 'mini'}}
  // Khung nhúng /chill/embed: hiện lên / bấm phát lần đầu / bấm sang quán đầy đủ.
  // `host` = site đang nhúng (vd www.notion.so), "direct" = mở thẳng link không qua khung
  | {name: 'Chill Embed'; props: {action: 'view' | 'play' | 'open'; host: string}}
  | {name: 'Chill Mini'; props: {from: 'button' | 'auto' | 'guide' | 'update' | 'brew'}}
  // Hẹn giờ tắt nhạc: số phút chọn
  | {name: 'Chill Sleep Timer'; props: {minutes: number}}
  // Mùa (Noel…): view = lần đầu thấy trong lần mở trang · on / quiet / off = khách chọn · tree = treo thêm món
  | {name: 'Chill Season'; props: {season: string; action: 'view' | 'on' | 'quiet' | 'off' | 'tree' | 'lixi' | 'invite-go'}}
  // Huy hiệu LIVE: view = lần đầu thấy trong lần mở trang · click = bấm sang YouTube
  | {name: 'Chill Live'; props: {id: string; state: 'on' | 'soon'; action: 'view' | 'click'}}
  // Lời mời mở bằng trình duyệt ngoài khi khách vào từ trình duyệt trong app (Facebook, Zalo…)
  | {name: 'Chill InApp'; props: {action: 'view' | 'open' | 'copy' | 'dismiss'; app: string}}

// Gom số giây thành vài khoảng để dashboard Vercel đọc được (giá trị thô thì mỗi số 1 dòng).
// `edges` tăng dần, vd [2, 4, 8] → "<2" · "2-4" · "4-8" · "8+"
export function secBucket(seconds: number, edges: number[]) {
  if (seconds < edges[0]) return `<${edges[0]}`
  for (let i = 1; i < edges.length; i++) if (seconds < edges[i]) return `${edges[i - 1]}-${edges[i]}`
  return `${edges[edges.length - 1]}+`
}

// track() của Vercel bỏ event nếu window.va chưa có, mà window.va chỉ được tạo trong effect của
// <Analytics> (SiteAnalytics, cuối <body>) — chạy SAU effect của trang. Nên event bắn lúc trang vừa gắn
// (Chill Visit) có lúc rơi mất. Chưa có thì giữ lại, có rồi mới gửi: lúc đó inject() đã đăng ký
// beforeSend (notrack, /chill/embed…) nên bộ lọc vẫn áp dụng. Không tự tạo window.va vì event sẽ
// đứng trước beforeSend trong hàng đợi và lọt bộ lọc
type Pending = {name: string; data: Record<string, string | number | boolean>}
const pending: Pending[] = []
let waitTimer = 0
const WAIT_STEP_MS = 100
const WAIT_MAX_STEPS = 100

function send({name, data}: Pending) {
  try {
    track(name, data)
  } catch {
    // Analytics lỗi không được ảnh hưởng tới trải nghiệm người dùng
  }
}

function flushWhenReady(step = 0) {
  if ((window as {va?: unknown}).va) {
    pending.splice(0).forEach(send)
    waitTimer = 0
    return
  }
  // Không có Analytics (chặn quảng cáo…) thì bỏ sau ~10 giây
  if (step >= WAIT_MAX_STEPS) {
    pending.length = 0
    waitTimer = 0
    return
  }
  waitTimer = window.setTimeout(() => flushWhenReady(step + 1), WAIT_STEP_MS)
}

export function trackEvent({name, props}: AnalyticsEvent) {
  if (typeof window === 'undefined') return
  const event: Pending = {name, data: {...props, page: window.location.pathname}}
  if ((window as {va?: unknown}).va && pending.length === 0) return send(event)
  pending.push(event)
  if (!waitTimer) flushWhenReady()
}
