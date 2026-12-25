// Thông tin nhận diện dùng chung cho Navbar, Footer, metadata — sửa 1 chỗ
// là đổi toàn site.
import type {Metadata} from 'next'

export const SITE_NAME = 'Bin Nguyen'
export const SITE_ROLE = 'Product Designer × AI'
export const SITE_DESCRIPTION =
  'Bin Nguyen is a product designer with 10+ years of end-to-end experience, using AI to move from research to high-fidelity work faster. Case studies, writing and toolkit.'

// Domain chính thức — dùng cho og:url, link chia sẻ, sitemap, canonical.
// Cố tình KHÔNG đọc NEXT_PUBLIC_SITE_URL nữa: biến đó trên Vercel đang để
// domain cũ (binblogs.vercel.app) khiến link chia sẻ trỏ sai domain.
export const SITE_URL = 'https://applebin.me'

// Ảnh OG tạo động (src/app/og/route.tsx) — dùng khi trang/bài không có ảnh riêng.
// /og chỉ vẽ chữ có thật trên site: tiêu đề trang trong OG_PAGE_TITLES hoặc tiêu đề bài
// trong Sanity, loại trong OG_KINDS. Chữ khác → chuyển về ảnh mặc định, để không ai mượn
// được ảnh mang thương hiệu applebin.me với nội dung tuỳ ý. Thêm trang mới dùng ảnh chữ
// (pageMetadata không có `image`) thì thêm tiêu đề vào đây.
export const OG_PAGE_TITLES = [
  'Work',
  'Writing',
  'Toolkit',
  'Timeline · Toolkit',
  'Resume',
  'Chill for work',
  'Chill · Privacy',
  'Chill · Terms & copyright',
]
export const OG_KINDS = ['Case study', 'Writing']

export function ogImageUrl(title?: string, kind?: string) {
  const params = new URLSearchParams()
  if (title) params.set('title', title)
  if (kind) params.set('kind', kind)
  const query = params.toString()
  return `/og${query ? `?${query}` : ''}`
}

// Metadata cho các trang cấp 1 (Work, Writing, Toolkit…). Next.js ghi đè
// NGUYÊN khối openGraph của layout khi trang tự khai báo, nên dựng đủ ở đây.
export function pageMetadata({
  title,
  description,
  path,
  image: imageUrl,
}: {
  title: string
  description: string
  path: string
  // Ảnh OG riêng 1200×630 (vd. ảnh chụp cảnh /chill); không có thì dùng ảnh chữ từ /og
  image?: string
}): Metadata {
  if (!imageUrl && process.env.NODE_ENV === 'development' && !OG_PAGE_TITLES.includes(title)) {
    console.warn(`[og] "${title}" chưa có trong OG_PAGE_TITLES (src/lib/site.ts) → ảnh chia sẻ sẽ là ảnh mặc định`)
  }
  const image = {url: imageUrl ?? ogImageUrl(title), width: 1200, height: 630}
  return {
    title,
    description,
    alternates: {canonical: path},
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`,
      description,
      url: path,
      images: [image],
    },
    twitter: {card: 'summary_large_image', images: [image.url]},
  }
}

export const NAV_LINKS = [
  {href: '/work', label: 'Work'},
  {href: '/blog', label: 'Writing'},
  {href: '/tools', label: 'Toolkit'},
  // Mục Side projects trang chủ: quán lofi /chill (kèm YouTube, extension, Notion) và Finance Tracker
  {href: '/#side-projects', label: 'Side projects'},
  {href: '/resume', label: 'Resume'},
]

// Side projects — dùng ở mục Side projects trang chủ và cột riêng ở Footer
export const NOTION_TEMPLATE_URL = 'https://grand-dust-291.notion.site/Hanoi-Caf-Workspace-3f9a4ffd358081cb9b9cdc607f19c49d'
export const YOUTUBE_URL = 'https://www.youtube.com/@lofipixel.cafevn'
export const CHILL_EXTENSION_URL = 'https://chromewebstore.google.com/detail/gidomdfggefliiidbfijmknejmjafafi'
export const TRUT_GIAN_URL = 'https://www.trut-gian-online.app/'
export const SIDE_PROJECT_LINKS: {label: string; href: string; external?: boolean}[] = [
  {label: 'Lofi Pixel Café', href: '/chill'},
  {label: 'Notion template', href: NOTION_TEMPLATE_URL, external: true},
  {label: 'YouTube', href: YOUTUBE_URL, external: true},
  {label: 'Trút Giận Online', href: TRUT_GIAN_URL, external: true},
]

// Địa chỉ công khai, ImprovMX chuyển tiếp về hộp thư riêng (DNS trên Vercel).
// Các route gửi mail báo cho Bin vẫn dùng Gmail ở `to`: onboarding@resend.dev chỉ gửi được cho chủ tài khoản Resend.
export const CONTACT_EMAIL = 'hello@applebin.me'
export const LINKEDIN_URL = 'https://linkedin.com/in/binhnguyen1985'

// Link mạng xã hội hiện ở Footer — để trống href thì mục đó tự ẩn.
export const SOCIAL_LINKS: {label: string; href: string}[] = [
  {label: 'LinkedIn', href: LINKEDIN_URL},
  {label: 'Dribbble', href: ''},
  {label: 'Behance', href: 'https://www.behance.net/applebin'},
  {label: 'Medium', href: 'https://medium.com/@applebin'},
]
