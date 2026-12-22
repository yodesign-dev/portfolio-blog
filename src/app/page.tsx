import Link from 'next/link'
import { client } from '@/sanity/lib/client'
import { getCaseStudies, type CaseStudy } from '@/components/CaseStudyCard'
import { SelectedWork, type SelectedWorkItem } from '@/components/SelectedWork'
import { getImageDimensions, urlFor } from '@/sanity/lib/image'
import { Background } from '@/components/Background'
import { SideProjects } from '@/components/SideProjects'
import { JustForFun } from '@/components/JustForFun'
import { HowIWork } from '@/components/HowIWork'
import { Testimonials } from '@/components/Testimonials'
import { BehanceCard } from '@/components/BehanceArchive'
import { getBehanceProjects, showcaseNote, withoutCaseStudies } from '@/lib/behance'
import { getMediumPosts } from '@/lib/medium'
import { groupTranslations, postHref } from '@/lib/post-translations'
import Hero31 from '@/components/originkit/hero-31' // 1. Đổi đường dẫn import sang Hero 31

export const revalidate = 60

// Bài Medium đã thành case study trên site thì không đưa ra trang chủ (vẫn có ở /blog)
const HOME_WRITING_SKIP = ['freemium-for-recruiter', 'onboarding-friction']

// Trang chủ chỉ lấy bài Writing (case study đã có section Work riêng). Lấy 6 để còn đủ 3 mục sau khi
// gộp bài hai ngôn ngữ (groupTranslations).
const POSTS_QUERY = `*[_type == "post" && isCaseStudy != true] | order(publishedAt desc)[0...6] {
  _id,
  title,
  slug,
  publishedAt
}`

type Post = {
  _id: string
  title: string
  slug: { current: string }
  publishedAt: string
}

async function getPosts(): Promise<Post[]> {
  return client.fetch(POSTS_QUERY, {}, { next: { revalidate } })
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

// Ảnh bìa thẻ Selected work: ảnh bìa riêng (mainImage) nếu bài có; bài chưa có thì lấy một
// ảnh chụp giao diện trong bài (chọn tay theo _key, ảnh nhìn ra sản phẩm nhất) đặt trên nền
// xanh. Nhập ảnh bìa trong Studio là ảnh đó được dùng thay.
const COVER_FALLBACK: Record<string, string> = {
  'doctranslate-redesign': '6e23b113a018', // The redesigned interface
  'lala-food-delivery': '1beeb59a0720', // Home screen: delivery address first
}

function toSelectedWorkItem(study: CaseStudy): SelectedWorkItem {
  const ux = study.uxWork ?? []
  const ui = study.uiWork ?? []
  const external = study.externalUrl?.startsWith('https://') ? study.externalUrl : null
  const fallback = study.bodyImages?.find((image) => image._key === COVER_FALLBACK[study.slug.current])
  const source = study.mainImage?.asset ? study.mainImage : fallback?.asset ? fallback : null
  const dims = source ? getImageDimensions(source) : null
  return {
    key: study._id,
    href: external ?? `/work/${study.slug.current}`,
    external: Boolean(external),
    meta: [study.company, study.year].filter(Boolean).join(' · '),
    title: study.title,
    summary: study.excerpt,
    scope: ux.length > 0 && ui.length > 0 ? 'UX + UI' : ux.length > 0 ? 'UX' : ui.length > 0 ? 'UI' : '',
    platform: study.platform,
    // alt rỗng: ảnh bìa chỉ để nhìn, tên link đã là tiêu đề case study
    cover:
      source && dims
        ? {src: urlFor(source).width(800).fit('max').url(), width: dims.width, height: dims.height, alt: '', framed: source === fallback}
        : null,
  }
}

function SectionHeading({ title, href, linkLabel }: { title: string; href: string; linkLabel: string }) {
  return (
    <div className="mb-10 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">{title}</h2>
      <Link
        href={href}
        // touch: vùng bấm cao 44px (20 + 2×12). Margin âm bù lại padding nên chữ không dịch chỗ
        className="shrink-0 text-sm font-semibold text-neutral-500 transition-colors hover:text-neutral-900 touch:-my-3 touch:py-3"
      >
        {linkLabel} →
      </Link>
    </div>
  )
}

function MoreWorkItem({href, title, detail, external = false}: {href: string; title: string; detail: string; external?: boolean}) {
  const body = (
    <>
      <span className="block font-semibold leading-snug text-neutral-900 transition-colors group-hover:text-brand">
        {title} <span aria-hidden="true">{external ? '↗' : '→'}</span>
      </span>
      {detail && <span className="mt-1 block text-sm text-neutral-500">{detail}</span>}
    </>
  )
  const className = 'group block py-4 sm:pt-5'
  return (
    <li className="border-b border-neutral-200 last:border-b-0 sm:border-b-0">
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
          {body}
        </a>
      ) : (
        <Link href={href} className={className}>
          {body}
        </Link>
      )}
    </li>
  )
}

export default async function HomePage() {
  const [studies, posts] = await Promise.all([getCaseStudies(revalidate), getPosts()])
  const featuredStudies = studies.slice(0, 4)
  // Chưa đủ 3 case study → thêm project Behance cho đủ hàng; Sanity chưa có bài
  // viết → lấy tạm bài Medium (giống /work và /blog), để trang chủ không nhảy
  // thẳng từ hero xuống footer.
  const [behance, mediumPosts] = await Promise.all([
    getBehanceProjects(),
    posts.length === 0 ? getMediumPosts() : [],
  ])
  // Có case study: dưới 4 thẻ là hàng nhỏ 3 ô: case study còn lại (thứ 5 trở đi) rồi
  // tới Behance cho đủ 2 ô, chừa ô cuối cho quán /chill. Project Behance đã có
  // case study trên site thì không lặp lại.
  const freshBehance = withoutCaseStudies(behance, studies)
  const moreStudies = studies.slice(4, 6)
  const featuredBehance = freshBehance.slice(0, featuredStudies.length > 0 ? 2 - moreStudies.length : 3)
  // Writing: danh sách gọn 3 bài (ảnh bìa Medium phần lớn là ảnh chụp chữ, xếp
  // thành thẻ trông rối)
  const writing =
    posts.length > 0
      ? groupTranslations(posts).slice(0, 3).map(({post, languages}) => ({
          key: post._id,
          href: postHref(post),
          title: post.title,
          date: post.publishedAt,
          source: null,
          languages: languages.map((language) => language.label).join(', '),
        }))
      : mediumPosts.filter((post) => !HOME_WRITING_SKIP.some((word) => post.link.includes(word))).slice(0, 3).map((post) => ({
          key: post.link,
          href: post.link,
          title: post.title,
          date: post.publishedAt,
          source: 'Medium',
          languages: '',
        }))

  // Case study mới nhất → tên + link của frame "Hi-fi" trên hero (frame vẽ
  // skeleton UI web/mobile bằng code, không dùng ảnh)
  const latest = studies[0]
  const heroStudy = latest
    ? {
        title: latest.company || latest.title,
        href: latest.externalUrl || `/work/${latest.slug.current}`,
      }
    : null

  return (
    <div className="min-h-screen bg-background text-neutral-900 antialiased">
      {/* 2. Đổi thẻ Hero37 cũ thành Hero31 mới */}
      <Hero31 study={heroStudy} />

      <Background />

      {/* Thứ tự: hero → lý lịch → việc đã làm → lời giới thiệu → cách làm → side projects → just for fun → bài viết */}
      {(featuredStudies.length > 0 || featuredBehance.length > 0) && (
        <section id="work" className="mx-auto max-w-6xl scroll-mt-24 px-6 pt-20 sm:px-8">
          <SectionHeading title="Selected work" href="/work" linkLabel="All work" />
          {featuredStudies.length > 0 ? (
            <>
              <SelectedWork items={featuredStudies.map(toSelectedWorkItem)} />
              <ul className="mt-12 grid grid-cols-1 border-t border-neutral-200 sm:grid-cols-3 sm:gap-8">
                {moreStudies.map((study) => (
                  <MoreWorkItem
                    key={study._id}
                    href={study.externalUrl || `/work/${study.slug.current}`}
                    external={Boolean(study.externalUrl)}
                    title={study.company || study.title}
                    detail={[study.projectType, study.year].filter(Boolean).join(' · ')}
                  />
                ))}
                {featuredBehance.map((project) => (
                  <MoreWorkItem
                    key={project.url}
                    href={project.url}
                    external
                    title={project.title}
                    detail={[showcaseNote(project.url)?.tags[1], project.year].filter(Boolean).join(' · ')}
                  />
                ))}
                <MoreWorkItem href="/chill" title="Lofi Pixel Café" detail="Built with AI · Live" />
              </ul>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-3 sm:gap-y-12">
              {featuredBehance.map((project) => (
                <BehanceCard key={project.url} project={project} sizes="(min-width: 1152px) 352px, (min-width: 640px) 33vw, 128px" />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tự ẩn khi Studio chưa có lời giới thiệu nào */}
      <Testimonials />

      <HowIWork />

      <div className="mt-24">
        <SideProjects />
        <JustForFun />
      </div>

      {writing.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-20 sm:px-8">
          <SectionHeading title="Writing" href="/blog" linkLabel="All writing" />
          <ul className="border-t border-neutral-200">
            {writing.map((item) => {
              const content = (
                <>
                  <span className="text-lg font-semibold leading-snug text-neutral-900 transition-colors group-hover:text-brand">
                    {item.title}
                    {item.source && (
                      <>
                        {' '}
                        <span aria-hidden="true" className="text-neutral-300 group-hover:text-brand">↗</span>
                        <span className="sr-only"> (opens {item.source} in a new tab)</span>
                      </>
                    )}
                  </span>
                  <span className="shrink-0 text-sm text-neutral-400 sm:text-right">
                    {item.source && `${item.source} · `}
                    {item.languages && `${item.languages} · `}
                    {formatDate(item.date)}
                  </span>
                </>
              )
              const rowClass =
                'group flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8'
              return (
                <li key={item.key} className="border-b border-neutral-200">
                  {item.source ? (
                    <a href={item.href} target="_blank" rel="noopener noreferrer" className={rowClass}>
                      {content}
                    </a>
                  ) : (
                    <Link href={item.href} className={rowClass}>
                      {content}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
