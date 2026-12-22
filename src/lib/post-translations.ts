// Một bài viết hai ngôn ngữ = 2 document trong Sanity, nối với nhau bằng đường dẫn:
//   blog-with-ai-to-cafe      → bản tiếng Anh
//   blog-with-ai-to-cafe-vi   → bản tiếng Việt (thêm đuôi -vi)
// Danh sách bài gộp cặp này thành một mục (không thì người xem thấy 2 bài trùng nhau).
// Bài mới muốn được gộp chỉ cần đặt slug theo quy ước trên, không phải nhập thêm gì.

const VI_SUFFIX = '-vi'

type Translatable = {slug: {current: string}; publishedAt: string}

export type PostGroup<T> = {
  // Bản đại diện: tiêu đề, mô tả, ngày đăng của mục lấy từ đây
  post: T
  // Chỉ có khi bài đủ cả hai bản
  languages: {code: 'en' | 'vi'; label: string; href: string}[]
}

export const postHref = (post: {slug: {current: string}}) => `/blog/${post.slug.current}`

// matches: bài có khớp bộ lọc đang chọn không. Bản đại diện là bản tiếng Anh (site dùng tiếng Anh),
// trừ khi chỉ bản tiếng Việt khớp (vd. đang lọc tag "Tiếng Việt").
export function groupTranslations<T extends Translatable>(posts: T[], matches: (post: T) => boolean = () => true): PostGroup<T>[] {
  const bySlug = new Map(posts.map((post) => [post.slug.current, post]))
  const groups: PostGroup<T>[] = []

  for (const post of posts) {
    const slug = post.slug.current
    // Bản tiếng Việt có bản gốc đi cùng → đã nằm trong mục của bản gốc
    if (slug.endsWith(VI_SUFFIX) && bySlug.has(slug.slice(0, -VI_SUFFIX.length))) continue

    const vi = bySlug.get(slug + VI_SUFFIX)
    const shown = [post, vi].find((version) => version && matches(version))
    if (!shown) continue

    groups.push({
      post: shown,
      languages: vi
        ? [
            {code: 'en', label: 'English', href: postHref(post)},
            {code: 'vi', label: 'Tiếng Việt', href: postHref(vi)},
          ]
        : [],
    })
  }

  // Xếp theo ngày đang hiện trên mục, để danh sách không lệch thứ tự ngày
  return groups.sort((a, b) => b.post.publishedAt.localeCompare(a.post.publishedAt))
}
