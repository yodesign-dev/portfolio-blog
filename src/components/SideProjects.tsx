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

// Ba bước quét ảnh, đúng thứ tự trong app: chiều tiền do người dùng chọn TRƯỚC (AI không biết
// ai là chủ tài khoản nên không đoán vào/ra), AI điền form, người dùng kiểm tra rồi mới lưu.
const FINANCE_SCAN_STEPS = ['Pick money in or out', 'Add the transfer screenshot', 'Check the AI-tagged fields, then save']

// Chiều tiền quyết định AI đọc bên nào: tiền vào thì người CHUYỂN + ngân hàng của họ, tiền ra
// thì người NHẬN + ngân hàng của họ (đúng như lời nhắc trong app finance, lib/scan-bill.ts).
const FINANCE_SCAN_SIDES = [
  {key: 'in', arrow: '↓', label: 'Money in', body: 'AI reads who sent the money and from which bank.'},
  {key: 'out', arrow: '↑', label: 'Money out', body: 'AI reads who you paid and which bank they use.'},
]

// Tính năng mới (12/2026), mỗi ô có ảnh cắt từ app chạy dữ liệu mẫu (không phải tài khoản
// thật). Ô Hóa đơn là ô lớn, đứng riêng ở FinanceFeatures.
const FINANCE_NEW_FEATURES = [
  {
    key: 'split',
    title: 'Shared wallets and splits',
    body: 'Invite family by email, split a bill evenly or by amount, and see who owes whom.',
    src: '/side/finance-split.jpg',
    alt: 'Finance Tracker "who owes whom" card in a shared family wallet, with sample names and amounts',
  },
  {
    key: 'quick-add',
    title: 'Quick add',
    body: 'Amount and a category, one tap to save.',
    src: '/side/finance-quick-add.jpg',
    alt: 'Finance Tracker quick add sheet: an amount with shortcut chips and a grid of spending categories',
  },
  {
    key: 'category',
    title: 'Spending by category',
    body: "Where this month's money went, category by category.",
    src: '/side/finance-category.jpg',
    alt: 'Finance Tracker spending by category for the month, with a bar and share for each category, sample data',
  },
  {
    key: 'privacy',
    title: 'Privacy mode',
    body: 'Hide every amount with one tap before you show your screen.',
    src: '/side/finance-privacy.jpg',
    alt: 'Finance Tracker with privacy mode on: the balance and bill amounts replaced by dots',
  },
]

// Tính năng có từ trước — gom thành một dải chữ cuối lưới, không ảnh
const FINANCE_FEATURES = [
  {title: 'Search and filter', body: 'By transaction code, bank, month or a custom date range.'},
  {title: 'Monthly chart', body: 'Money in against money out for the last six months.'},
  {title: 'Excel export', body: 'The filtered list with its totals, ready to share.'},
  {title: 'Saved recipients', body: 'Name, account and bank saved once, then picked from a searchable list.'},
]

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

        <article
          aria-labelledby="finance-title"
          className="mt-10 border-2 border-neutral-900 bg-white p-5 shadow-hard sm:p-8"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
          {/* Điện thoại: tên + mô tả trước rồi mới tới hình, kẻo gặp một giao diện lạ chưa có tên */}
          <div className="order-2 lg:order-1">
            <FinancePreview />
          </div>
          <div className="order-1 lg:order-2">
            <div className="flex items-center gap-3">
              <Image src="/side/finance-icon.png" alt="" width={160} height={160} sizes="40px" className="h-auto w-10 shrink-0" />
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">Web app · Personal and family use</p>
                <h3 id="finance-title" className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-neutral-900">
                  Finance Tracker
                </h3>
              </div>
            </div>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-neutral-600">
              I built this to keep track of my own money: every transfer in and out, in one place. I log a
              transaction in a few seconds on my phone, then see where the month went. My family shares a wallet
              in it now, and the monthly bills live there too.
            </p>
            {/* Không có link: app chỉ có màn đăng nhập, dẫn sang đó là ngõ cụt. Ghi "AI" chung,
                không nêu tên model (theo ý Bin 2026-11-23). */}
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-neutral-200 pt-4 font-mono text-xs uppercase tracking-wider text-neutral-500">
              <div className="flex gap-2">
                <dt>Built with</dt>
                <dd className="text-neutral-900">Next.js · Supabase · AI vision</dd>
              </div>
              <div className="flex gap-2">
                <dt className="sr-only">Access</dt>
                <dd>Sign-in only · No public demo</dd>
              </div>
            </dl>
          </div>
          </div>

          {/* Điểm nhấn: tính năng scan. Màn chọn Tiền vào / Tiền ra là ảnh chụp thật (không có dữ liệu
              cá nhân trên màn này) */}
          <section
            aria-labelledby="finance-scan-title"
            className="mt-10 grid grid-cols-1 items-center gap-8 border-t-2 border-neutral-900 pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10"
          >
            <div className="order-2 lg:order-1">
              <ScanPreview />
            </div>
            <div className="order-1 lg:order-2">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-brand">Highlight · Scan a transfer</p>
              <h4 id="finance-scan-title" className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-neutral-900">
                Snap the bank screenshot. The form fills itself.
              </h4>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-neutral-600">
                Pick whether the money came in or went out, then add the transfer screenshot: choose it, drag it in or
                paste it. In about 10 seconds AI fills the form, and every field it filled carries an AI tag until you
                check it.
              </p>
              <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {FINANCE_SCAN_SIDES.map((side) => (
                  <div key={side.key} className="border-2 border-neutral-900 bg-neutral-50 px-4 py-3">
                    <dt className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                      <span aria-hidden="true" className="flex size-6 items-center justify-center bg-brand text-xs font-bold text-white">
                        {side.arrow}
                      </span>
                      {side.label}
                    </dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-neutral-600">{side.body}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                <span className="font-semibold text-neutral-900">Either way:</span> amount, date, time and the transfer note.
              </p>
              <ol className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
                {FINANCE_SCAN_STEPS.map((step, index) => (
                  <li key={step} className="flex items-baseline gap-2 text-sm text-neutral-800">
                    <span aria-hidden="true" className="font-mono text-xs font-bold text-brand">
                      0{index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-5 border-t border-neutral-200 pt-4 text-sm leading-relaxed text-neutral-500">
                Not a transfer or a balance alert? It says so. Nothing readable? It switches to manual entry and keeps the
                image attached.
              </p>
            </div>
          </section>

          <FinanceFeatures />
        </article>
      </div>
    </section>
  )
}

// Lưới tính năng của Finance: ô Hóa đơn lớn (chữ + điện thoại), 4 ô tính năng mới có ảnh cắt,
// dải chữ cuối cho tính năng cũ. lg: 3 cột (Hóa đơn chiếm 2), md: 2 cột, điện thoại: 1 cột.
function FinanceFeatures() {
  return (
    <section aria-labelledby="finance-features-title" className="mt-10 border-t-2 border-neutral-900 pt-8">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
        <h4 id="finance-features-title" className="text-2xl font-extrabold leading-tight tracking-tight text-neutral-900">
          What&apos;s in the app
        </h4>
        <span className="bg-brand px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-widest text-white">New · Dec 2026</span>
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Hóa đơn: thay đổi lớn nhất nên ô rộng nhất. Nói rõ chỉ để theo dõi, không ghi sổ thu chi. */}
        <li className="grid grid-cols-1 items-center gap-6 border-2 border-neutral-900 bg-white p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)] md:col-span-2">
          <div>
            <NewLabel>Bills</NewLabel>
            <h5 className="mt-2 text-xl font-extrabold leading-snug tracking-tight text-neutral-900">
              A checklist for every month&apos;s bills
            </h5>
            <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">
              Loan payments and household bills, grouped the way you name them, with subtotals and what&apos;s left to
              pay. Enter the card statement when it arrives, tick it once it&apos;s paid. Next month starts with the same
              list.
            </p>
            <p className="mt-4 border-t border-neutral-200 pt-3 text-sm leading-relaxed text-neutral-600">
              <span className="font-semibold text-neutral-900">Report only:</span> ticking &ldquo;Paid&rdquo; never adds a
              transaction, so the ledger stays what you actually logged.
            </p>
          </div>
          <div className="relative overflow-hidden border-2 border-neutral-900 bg-brand bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] bg-size-[16px_16px] px-[14%] py-[9%] sm:px-[10%] sm:py-[8%]">
            <div className="mx-auto w-full max-w-52">
              <PhoneFrame
                src="/side/finance-bills-mobile.jpg"
                alt="Finance Tracker bills for December: totals paid and left, a progress bar, and a checklist grouped into bank and household with subtotals, sample amounts"
                sizes="(min-width: 640px) 170px, 60vw"
              />
            </div>
          </div>
        </li>

        {FINANCE_NEW_FEATURES.map((feature) => (
          <li key={feature.key} className="flex flex-col border-2 border-neutral-900 bg-white p-4">
            {/* Ảnh cắt cao thấp khác nhau: khung 4:3 giữ lưới thẳng hàng, ghim mép trên */}
            <div className="relative aspect-[4/3] overflow-hidden border border-neutral-900 bg-[#f4f2ee]">
              <Image
                src={feature.src}
                alt={feature.alt}
                fill
                sizes="(min-width: 1152px) 330px, (min-width: 768px) 45vw, 90vw"
                className="object-cover object-top"
              />
            </div>
            <NewLabel className="mt-4" />
            <h5 className="mt-1.5 text-lg font-semibold leading-snug text-neutral-900">{feature.title}</h5>
            <p className="mt-1 text-sm leading-relaxed text-neutral-600">{feature.body}</p>
          </li>
        ))}

        <li className="border-2 border-neutral-900 bg-neutral-50 p-5 md:col-span-2 lg:col-span-3">
          <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">Also in the app</p>
          <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            {FINANCE_FEATURES.map((feature) => (
              <li key={feature.title} className="border-t-2 border-neutral-900 pt-2.5">
                <p className="text-sm font-semibold text-neutral-900">{feature.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-600">{feature.body}</p>
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </section>
  )
}

// Nhãn "New" (kèm tên tính năng nếu có) trên các ô tính năng mới
function NewLabel({children, className = ''}: {children?: string; className?: string}) {
  return (
    <p className={`font-mono text-xs font-bold uppercase tracking-widest text-brand ${className}`}>
      New{children && ` · ${children}`}
    </p>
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

// Ảnh màn "Giao dịch mới": chọn Tiền vào / Tiền ra rồi thả ảnh để scan. Cùng sân khấu xanh với
// khối ảnh phía trên để hai khối nhìn là một bộ.
function ScanPreview() {
  return (
    <div className="relative overflow-hidden border-2 border-neutral-900 bg-brand bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] bg-size-[16px_16px] px-[14%] py-[9%]">
      <div className="mx-auto w-full max-w-56">
        <PhoneFrame
          src="/side/finance-scan-mobile.jpg"
          alt="Finance Tracker new transaction screen: choose money in or money out, then drop or pick a transfer screenshot to scan"
          sizes="(min-width: 1024px) 224px, 60vw"
        />
      </div>
    </div>
  )
}
