import Image from 'next/image'
import Link from 'next/link'
import {sanityFetch} from '@/sanity/lib/fetch'
import {TeaserWindow} from '@/components/chill/TeaserWindow'
import {CountUp} from '@/components/CountUp'
import {CHILL_EXTENSION_URL, NOTION_TEMPLATE_URL, YOUTUBE_URL} from '@/lib/site'

// Mục "Side projects" trang chủ, gồm 2 project tách bạch:
// 1. Lofi Pixel Café: một tấm nền tối kiểu pixel café bao cả web app lẫn các nơi khác của
//    cùng project (kênh YouTube, Chrome extension, Notion template), để người xem thấy đây
//    là một thứ chứ không phải 4 project rời.
// 2. Finance Tracker: thẻ giấy sáng như phần còn lại của trang. App chỉ vào được khi có tài
//    khoản nên thẻ tự kể mục đích + tính năng, không dẫn link sang tường đăng nhập. Ảnh là
//    ảnh chụp app thật (bản máy tính + điện thoại) nhưng số liệu đã thay bằng số mẫu trước
//    khi chụp: tên người nhận, số tài khoản, số tiền thật không được lên trang công khai.
// Số liệu của quán đọc từ Studio với cùng điều kiện như /chill, nên thêm cảnh hay đăng cập
// nhật là trang chủ tự đổi theo.

// Số bài + số trạm đếm giống hệt quán (src/app/chill/content.ts): trong mùa Noel có thêm trạm Noel
// với mọi bài của nó; hết mùa thì bài Noel có "Sau mùa chuyển sang trạm" nằm ở trạm đó, còn
// carol nghỉ; trước mùa đầu tiên bài Noel chưa hiện. Mùa cũng đọc cùng điều kiện như quán để
// nhãn mùa trên trang chủ khớp.
const CAFE_QUERY = `{
  "places": count(*[_type == "chillDestination" && hidden != true && defined(slug.current)
    && defined(morning.asset) && defined(afternoon.asset) && defined(night.asset)]),
  "tracks": count(*[_type == "chillTrack" && hidden != true && station != "noel" && (defined(audio.asset) || defined(localFile))]),
  "noelTracks": count(*[_type == "chillTrack" && hidden != true && station == "noel" && (defined(audio.asset) || defined(localFile))]),
  "noelMoved": count(*[_type == "chillTrack" && hidden != true && station == "noel" && defined(offSeasonStation) && offSeasonStation != "noel" && (defined(audio.asset) || defined(localFile))]),
  "stations": count(array::unique(*[_type == "chillTrack" && hidden != true && station != "noel" && (defined(audio.asset) || defined(localFile))].station)),
  "updates": count(*[_type == "chillUpdate" && defined(title) && defined(date) && count(items) > 0]),
  "seasonsOpen": *[_id == "chillSettings"][0].seasonsOpen,
  "seasons": *[_type == "chillSeason" && enabled == true && defined(start) && defined(end) && defined(key.current)] | order(start asc) {pack, start, end}
}`

type CafeInfo = {
  places: number
  tracks: number
  noelTracks: number
  noelMoved: number
  stations: number
  updates: number
  seasonsOpen?: boolean | null
  seasons?: {pack?: string; start: string; end: string}[] | null
}

const SEASON_NAME: Record<string, string> = {noel: 'Christmas', tet: 'Tết'}
// Báo trước mùa sắp tới trong vòng 45 ngày (Tết mở 16/1 thì từ đầu tháng 12 đã thấy)
const SEASON_AHEAD_MS = 45 * 86_400_000

// Nhãn mùa cạnh tên quán: "Now: Christmas · Tết from 16 Jan". Hết mùa và không có mùa nào sắp
// tới thì trả về null để ẩn hẳn, không phải sửa code mỗi mùa. Trang chủ revalidate 60 giây nên
// nhãn đổi trễ tối đa khoảng 1 phút.
function seasonLabel(cafe: CafeInfo | null, now: number) {
  if (!cafe?.seasonsOpen || !cafe.seasons?.length) return null
  const named = cafe.seasons.filter((s) => s.pack && SEASON_NAME[s.pack])
  const current = named.find((s) => Date.parse(s.start) <= now && now < Date.parse(s.end))
  const next = named.find((s) => s !== current && Date.parse(s.start) > now && Date.parse(s.start) - now < SEASON_AHEAD_MS)
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'Asia/Ho_Chi_Minh'})
  const parts = [
    current && `Now: ${SEASON_NAME[current.pack!]}`,
    next && `${SEASON_NAME[next.pack!]} from ${day(next.start)}`,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : null
}

// 4 ô "New this month": ảnh chụp quán thật trên applebin.me (12/2026), mỗi ô một dòng.
// Khung chat chụp lúc trống, không có tin của khách.
const CAFE_NEW = [
  {
    key: 'seasons',
    title: 'Seasons',
    body: 'Christmas now, Tết next.',
    src: '/side/chill-seasons.jpg',
    alt: 'Two café windows side by side: a Christmas night in Xóm đạo, and a Tết family table on a Mekong stilt house',
  },
  {
    key: 'brew',
    title: 'Brew desk',
    body: 'Timer, playlist, sleep timer.',
    src: '/side/chill-brew.jpg',
    alt: 'Lofi Pixel Café phin timer panel: a to-do list, 15, 25 or 45 minutes, and a playlist the café picks for you',
  },
  {
    key: 'cat',
    title: 'The café cat',
    body: 'Plays, travels, fills a shelf.',
    src: '/side/chill-cat.jpg',
    alt: 'The orange café cat sitting by the phin, saying "That glass is yours. Pick a drink"',
  },
  {
    key: 'table',
    title: 'Share a table',
    body: 'Up to 8, notes fade.',
    src: '/side/chill-chat.jpg',
    alt: 'Café chat panel beside the window: messages disappear after 24 hours',
  },
]

// Cùng quán ở nơi khác: thu lại thành một dòng link có ảnh nhỏ
const CAFE_ELSEWHERE = [
  {href: YOUTUBE_URL, src: '/side/youtube-hanoi-night.jpg', label: 'YouTube channel'},
  {href: CHILL_EXTENSION_URL, src: '/chill/og.jpg', label: 'Chrome extension'},
  {href: NOTION_TEMPLATE_URL, src: '/side/notion-template.jpg', label: 'Notion template'},
]

// Link chữ cao 44 px cho dễ bấm; chỉ về đúng cỡ chữ khi màn rộng VÀ dùng chuột, vì điện thoại
// xoay ngang cũng rộng hơn sm mà vẫn bấm bằng ngón tay
const cafeLinkClass =
  'inline-flex min-h-11 items-center text-sm font-semibold text-[#e8b27d] transition-colors hover:text-[#f0c294] focus-visible:underline sm:pointer-fine:min-h-0'

// 4 số của Finance, cùng kiểu dải số của quán. Khác quán: số GHI TAY, không đọc từ database
// của app (nối site công khai vào đó là phải để khoá truy cập ở đây, và số giao dịch thật là
// thói quen chi tiêu riêng). Nguồn từng số, sửa khi app đổi:
// - 3–4s mỗi lần scan ảnh: log Vercel của /api/scan, 12 lần trong 12/2026 mất 2,6–6,0s, giữa
//   là 4,4s, chưa tính lúc tải ảnh lên. Nhãn không ghi "AI" (ý Bin)
// - 16 danh mục: lib/ledger/categories.ts (10 chi + 6 thu)
// - 40+ ngân hàng: danh sách dự phòng VN_BANKS_FALLBACK có 40, API VietQR còn nhiều hơn
// - 31 lần cập nhật: commit "added:" / "updated:" trong repo finance, 09/2026 → 17/12/2026
const FINANCE_STATS = [
  {range: '3–4', spoken: '3 to 4', unit: 's', label: 'image scan'},
  {value: 16, label: 'categories'},
  {value: 40, suffix: '+', label: 'banks'},
  {value: 31, label: 'updates'},
]

// 4 ô tính năng ra trong 12/2026. Ảnh 16:9 cắt từ app chạy dữ liệu mẫu trên máy (không phải
// tài khoản thật): tên "lan", "minh", số tiền là số mẫu.
const FINANCE_NEW = [
  {
    key: 'bills',
    title: 'Monthly bills',
    body: 'Tick when paid. Report only.',
    src: '/side/finance-bills-wide.jpg',
    alt: 'Finance Tracker bills checklist for December: two bank bills ticked as paid with their dates, and the group subtotal, sample amounts',
  },
  {
    key: 'split',
    title: 'Shared wallets',
    body: 'Split a bill, settle up.',
    src: '/side/finance-split-wide.jpg',
    alt: 'Finance Tracker "who owes whom" card in a shared family wallet, with sample names and amounts',
  },
  {
    key: 'quick-add',
    title: 'Quick add',
    body: 'Amount, category, saved.',
    src: '/side/finance-quick-add-wide.jpg',
    alt: 'Finance Tracker quick add sheet: an amount with shortcut chips and spending categories to pick from',
  },
  {
    key: 'privacy',
    title: 'Privacy mode',
    body: 'Hide every amount.',
    src: '/side/finance-privacy-wide.jpg',
    alt: 'Finance Tracker balance card with privacy mode on: the balance and this month in and out replaced by dots',
  },
]

// Tính năng có từ trước: một dòng chữ cuối thẻ, giống dòng "Also on" của quán
const FINANCE_ALSO = ['Scan a transfer', 'Spending by category', 'Search and filter', 'Monthly chart', 'Excel export', 'Saved recipients']

// Đọc số liệu + tính nhãn mùa theo giờ lúc dựng trang (ngoài thân component cho đúng luật
// component thuần của React)
// Bài và trạm khách thấy lúc này (xem đầu file)
function musicCount(cafe: CafeInfo | null, now: number) {
  if (!cafe) return {tracks: 0, stations: 0}
  const noel = cafe.seasonsOpen ? (cafe.seasons ?? []).filter((s) => s.pack === 'noel') : []
  const inSeason = noel.some((s) => Date.parse(s.start) <= now && now < Date.parse(s.end))
  const seasonOver = !inSeason && noel.some((s) => Date.parse(s.end) <= now)
  const noelShown = inSeason ? cafe.noelTracks : seasonOver ? cafe.noelMoved : 0
  return {tracks: cafe.tracks + noelShown, stations: cafe.stations + (inSeason && cafe.noelTracks ? 1 : 0)}
}

async function getCafe() {
  const cafe = await sanityFetch<CafeInfo>({query: CAFE_QUERY, revalidate: 300}).catch(() => null)
  const now = Date.now()
  return {cafe, season: seasonLabel(cafe, now), music: musicCount(cafe, now)}
}

export async function SideProjects() {
  const {cafe, season, music} = await getCafe()
  // Sanity lỗi thì số về 0: ẩn hẳn, không hiện "0 tracks"
  const stats = [
    {value: cafe?.places, label: 'places'},
    {value: music.tracks, label: 'tracks'},
    {value: music.stations, label: 'stations'},
    {value: cafe?.updates, label: 'updates'},
  ].filter((stat) => stat.value)

  return (
    <section id="side-projects" aria-labelledby="side-projects-title" className="scroll-mt-24 bg-neutral-50">
      <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8">
        <div className="mb-10 max-w-2xl">
          <h2 id="side-projects-title" className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Side projects
          </h2>
          <p className="mt-2 text-neutral-500">Things I design and build with AI, outside client work.</p>
        </div>

        <article
          aria-labelledby="cafe-title"
          className="border-2 border-neutral-900 bg-[#16131a] p-5 text-white shadow-hard sm:p-8"
        >
          {/* Hai cột từ md (không đợi lg): điện thoại xoay ngang rộng ~800px mà chỉ cao ~375px, để một
              cột thì cửa sổ quán chiếm trọn màn hình, không thấy tên project */}
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-8 lg:gap-10">
            <TeaserWindow />
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-white/60">Web app · Live · Free</p>
              <h3 id="cafe-title" className="mt-1.5 text-[28px] font-extrabold leading-tight tracking-tight text-white">
                Lofi Pixel Café
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/70">
                A phin coffee timer by a café window, built with AI.
              </p>
              {season && (
                <p className="mt-3 inline-block border border-[#e8b27d]/50 bg-[#e8b27d]/10 px-2 py-1 font-mono text-xs text-[#e8b27d]">
                  {season}
                </p>
              )}
              {stats.length > 0 && (
                // 4 số một hàng: dưới lg cột chữ hẹp (điện thoại, tablet, xoay ngang) nên số nhỏ đi một bậc
                <dl className="mt-5 grid grid-cols-4 gap-x-4 lg:gap-x-6">
                  {stats.map((stat) => (
                    <div key={stat.label} className="flex flex-col-reverse">
                      <dt className="text-sm text-white/60">{stat.label}</dt>
                      <dd className="text-3xl font-extrabold leading-[1.1] tracking-[-0.04em] text-white lg:text-4xl">
                        <CountUp value={stat.value as number} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <Link href="/chill" className={`mt-2 sm:mt-5 ${cafeLinkClass}`}>
                Take a seat →
              </Link>
            </div>
          </div>

          {/* 4 ô mới: điện thoại 2×2, từ md một hàng 4 */}
          <section aria-labelledby="cafe-new-title" className="mt-8 border-t border-white/15 pt-6 sm:mt-10">
            <h4 id="cafe-new-title" className="font-mono text-xs uppercase tracking-widest text-[#e8b27d]">
              New this month
            </h4>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4 md:gap-x-5">
              {CAFE_NEW.map((item) => (
                <li key={item.key}>
                  <div className="relative aspect-video overflow-hidden border border-white/15 bg-[#0f0d12]">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(min-width: 1152px) 250px, (min-width: 768px) 22vw, 45vw"
                      className="object-cover"
                    />
                  </div>
                  <h5 className="mt-2.5 text-base font-semibold leading-snug text-white">{item.title}</h5>
                  <p className="mt-0.5 text-sm leading-relaxed text-white/70">{item.body}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* Cùng quán ở nơi khác: một dòng link, ảnh nhỏ chỉ để nhận ra */}
          <div className="mt-8 flex flex-col gap-1 border-t border-white/15 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 sm:gap-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-white/60">Also on</p>
            <ul className="flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-8">
              {CAFE_ELSEWHERE.map((place) => (
                <li key={place.label}>
                  <a href={place.href} target="_blank" rel="noopener noreferrer" className={`gap-3 ${cafeLinkClass}`}>
                    <span className="relative block aspect-video w-12 shrink-0 overflow-hidden border border-white/15">
                      <Image src={place.src} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                    {place.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* Cùng khung với thẻ quán: hàng đầu ảnh + tên + 4 số, hàng ô "New", dòng tính năng cũ.
            Thẻ giấy sáng thay vì nền tối để hai project vẫn tách bạch. */}
        <article
          aria-labelledby="finance-title"
          className="mt-10 border-2 border-neutral-900 bg-white p-5 shadow-hard sm:p-8"
        >
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-8 lg:gap-10">
            {/* Điện thoại: tên + số trước rồi mới tới hình, kẻo gặp một giao diện lạ chưa có tên */}
            <div className="order-2 md:order-1">
              <FinancePreview />
            </div>
            <div className="order-1 md:order-2">
              <div className="flex items-center gap-3">
                <Image src="/side/finance-icon.png" alt="" width={160} height={160} sizes="40px" className="h-auto w-10 shrink-0" />
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">Web app · Personal and family use</p>
                  <h3 id="finance-title" className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-neutral-900">
                    Finance Tracker
                  </h3>
                </div>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-neutral-600">
                My money in one place. Snap a bank screenshot and AI fills the form. My family shares a wallet in it, and
                the monthly bills live there too.
              </p>
              {/* 4 số một hàng như thẻ quán: dưới lg cột chữ hẹp nên số nhỏ đi một bậc */}
              <dl className="mt-5 grid grid-cols-4 gap-x-4 lg:gap-x-6">
                {FINANCE_STATS.map((stat) => (
                  // col-reverse + justify-end = dồn lên mép trên: nhãn dài xuống dòng thì số vẫn thẳng hàng
                  <div key={stat.label} className="flex flex-col-reverse justify-end">
                    <dt className="text-sm text-neutral-500">{stat.label}</dt>
                    <dd className="whitespace-nowrap text-[28px] font-extrabold leading-[1.1] tracking-[-0.04em] text-neutral-900 sm:text-3xl lg:text-4xl">
                      {/* Khoảng số đứng yên: chạy đếm sẽ hiện "3–0", "3–1". Trình đọc màn hình nghe "3 to 4" */}
                      {stat.value !== undefined ? (
                        <CountUp value={stat.value} />
                      ) : (
                        <>
                          <span aria-hidden="true">{stat.range}</span>
                          <span className="sr-only">{stat.spoken}</span>
                        </>
                      )}
                      {stat.suffix}
                      {/* Đơn vị nhỏ hơn số: "3–4s" cỡ to không vừa cột trên điện thoại */}
                      {stat.unit && <span className="ml-0.5 text-lg tracking-normal lg:text-xl">{stat.unit}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              {/* Không có link: app chỉ có màn đăng nhập, dẫn sang đó là ngõ cụt. Ghi "AI" chung,
                  không nêu tên model (theo ý Bin 2026-11-23). */}
              <p className="mt-5 font-mono text-xs uppercase tracking-wider text-neutral-500">
                Next.js · Supabase · AI vision · <span className="whitespace-nowrap text-neutral-900">Sign-in only</span>
              </p>
            </div>
          </div>

          {/* 4 ô mới: điện thoại 2×2, từ md một hàng 4 */}
          <section aria-labelledby="finance-new-title" className="mt-8 border-t-2 border-neutral-900 pt-6 sm:mt-10">
            <h4 id="finance-new-title" className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
              New · Dec 2026
            </h4>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4 md:gap-x-5">
              {FINANCE_NEW.map((item) => (
                <li key={item.key}>
                  <div className="relative aspect-video overflow-hidden border-2 border-neutral-900 bg-[#f4f2ee]">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(min-width: 1152px) 250px, (min-width: 768px) 22vw, 45vw"
                      className="object-cover"
                    />
                  </div>
                  <h5 className="mt-2.5 text-base font-semibold leading-snug text-neutral-900">{item.title}</h5>
                  <p className="mt-0.5 text-sm leading-relaxed text-neutral-600">{item.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-8 flex flex-col gap-2 border-t border-neutral-200 pt-5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-8">
            <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">Also in the app</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-neutral-800 sm:gap-x-8">
              {FINANCE_ALSO.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    </section>
  )
}


// Ảnh chụp Finance Tracker trong khung thiết bị dựng bằng CSS, theo da "giấy" của site: nền
// sân khấu xanh brand (cùng tông ảnh bìa case study), thân máy màu giấy viền mực 2px, bóng cứng.
// - Laptop chỉ có màn hình (không vẽ thân máy), viền mỏng, đúng tỉ lệ 16:10; ảnh chụp cao hơn
//   nên cắt từ trên xuống (object-top).
// - Từ sm: điện thoại đứng góc phải dưới, chỉ chồng lên mép phải màn laptop.
// - Dưới sm: chỉ điện thoại, cỡ to: thu ảnh máy tính về ~300px thì không đọc được chữ nào.
// Số liệu trong ảnh là số mẫu (xem đầu file).
const DEVICE_BODY = 'border-2 border-neutral-900 bg-white shadow-hard'

function FinancePreview() {
  return (
    <figure className="mx-auto w-full max-w-2xl">
      <div className="relative overflow-hidden border-2 border-neutral-900 bg-brand bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] bg-size-[16px_16px] px-[9%] pb-[10%] pt-[9%] sm:px-[6%] sm:pb-[8%] sm:pt-[7%]">
        <div className="relative sm:pb-[6%]">
          {/* Laptop: chỉ màn hình, viền mỏng màu giấy, chấm camera mực */}
          <div className={`relative w-[86%] rounded-[1.6%_1.6%_1.2%_1.2%/2.6%_2.6%_2%_2%] p-[1.2%] pt-[2.4%] max-sm:hidden ${DEVICE_BODY}`}>
            <span aria-hidden="true" className="absolute left-1/2 top-[0.8%] size-1 -translate-x-1/2 rounded-full bg-neutral-900" />
            <div className="relative aspect-[16/10] overflow-hidden border border-neutral-900 bg-[#f4f2ee]">
              <Image
                src="/side/finance-overview-desktop.jpg"
                alt="Finance Tracker on desktop: current balance, money in and money out this month, recent transactions and the scan or manual entry shortcuts"
                fill
                sizes="(min-width: 1152px) 500px, (min-width: 1024px) 42vw, 64vw"
                className="object-cover object-top"
              />
            </div>
          </div>

          {/* Điện thoại: viền mỏng màu giấy, "đảo" camera mực */}
          <div className="mx-auto w-[66%] max-w-60 sm:absolute sm:bottom-0 sm:right-0 sm:mx-0 sm:w-[23%] sm:max-w-none">
            <PhoneFrame
              src="/side/finance-overview-mobile.jpg"
              alt="Finance Tracker on a phone: balance with money in and out this month, recent transactions, and Scan and manual entry buttons"
              sizes="(min-width: 1152px) 150px, (min-width: 1024px) 13vw, (min-width: 640px) 20vw, 240px"
            />
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center font-mono text-xs text-neutral-500">
        Screenshots of the app, with sample data
      </figcaption>
    </figure>
  )
}

// Khung điện thoại dùng chung: viền mỏng màu giấy, viền mực 2px, bóng cứng, "đảo" camera mực.
// Dải trên cùng thay thanh trạng thái để "đảo" không che header của app.
function PhoneFrame({src, alt, sizes}: {src: string; alt: string; sizes: string}) {
  return (
    <div className={`relative rounded-[13%/6.4%] p-[3%] ${DEVICE_BODY}`}>
      <div className="relative overflow-hidden rounded-[10.5%/5%] border border-neutral-900 bg-[#f4f2ee] pt-[10%]">
        <span aria-hidden="true" className="absolute left-1/2 top-[1.8%] h-[2.4%] w-[28%] -translate-x-1/2 rounded-full bg-neutral-900" />
        <Image src={src} alt={alt} width={780} height={1482} sizes={sizes} className="h-auto w-full" />
      </div>
    </div>
  )
}
