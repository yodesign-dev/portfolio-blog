import type { NextConfig } from "next";

// Content-Security-Policy — whitelist cdn.sanity.io vì ảnh bài viết load từ Sanity CMS,
// và www.google.com + *.gstatic.com cho favicon của Tools/Timeline (Google S2
// favicon service redirect sang tN.gstatic.com).
// media-src cdn.sanity.io: file nhạc của trang /chill upload trong Sanity Studio.
// img.vietqr.io: ảnh QR chuyển khoản Vietcombank ở mục "Buy Bin a coffee" trang /chill.
// Nếu sau này bạn gọi trực tiếp Sanity API từ client (client-side fetch), nhớ thêm
// domain API tương ứng (vd: https://<project-id>.api.sanity.io) vào connect-src.
//
// MỚI: thêm domain cho 2 tích hợp mới —
// - Cloudflare Turnstile (captcha trong form liên hệ): challenges.cloudflare.com
// - Cal.com (nút "Book a 30-min call"): app.cal.com + *.cal.com cho API kiểm tra lịch
// - Google tag (gtag.js, Google Ads) ở trang /chill: www.googletagmanager.com tải script,
//   gửi số đo về google-analytics.com, googleadservices.com, *.doubleclick.net, google.com
// - fonts.googleapis.com / fonts.gstatic.com: 1 trong 2 script trên tự chèn thêm
//   stylesheet Google Fonts riêng, không phải do next/font (next/font tự host font
//   nội bộ nên bình thường không cần dòng này).
//
// 'unsafe-eval': React/Next chỉ cần ở bản dev (dựng lại stack lỗi), production thì không →
// chỉ bật khi dev và ở /studio (Sanity Studio, đã có đăng nhập Sanity riêng).
// 'unsafe-inline' vẫn GIỮ: bỏ được thì phải dùng nonce, mà nonce bắt MỌI trang render động
// mỗi request (Next không chèn nonce vào trang tĩnh) — /chill, /work, /blog… đang là trang tĩnh
// qua CDN. Lớp chống XSS chính vẫn là React tự escape + không có dangerouslySetInnerHTML với
// dữ liệu của khách (chỉ có đoạn gtag cố định trong GoogleTag.tsx).
// object-src 'none': chặn <object>/<embed> (Flash, PDF plugin) — site không dùng.
const isDev = process.env.NODE_ENV === "development";
const csp = (frameAncestors: string, {eval: allowEval = isDev} = {}) => `
  default-src 'self';
  script-src 'self' 'unsafe-inline'${allowEval ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://app.cal.com https://www.googletagmanager.com https://*.googleadservices.com https://*.doubleclick.net;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  img-src 'self' blob: data: https://cdn.sanity.io https://www.google.com https://*.gstatic.com https://img.vietqr.io https://www.googletagmanager.com https://*.google-analytics.com https://*.doubleclick.net https://*.google.com.vn;
  font-src 'self' https://fonts.gstatic.com;
  media-src 'self' https://cdn.sanity.io;
  connect-src 'self' https://*.api.sanity.io https://challenges.cloudflare.com https://*.cal.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.google.com https://*.doubleclick.net https://*.googleadservices.com;
  frame-src https://challenges.cloudflare.com https://app.cal.com https://td.doubleclick.net https://www.googletagmanager.com;
  frame-ancestors ${frameAncestors};
  form-action 'self';
  base-uri 'self';
  object-src 'none';
`.replace(/\n/g, " ").trim();

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      // Chỉ ảnh của đúng project/dataset Sanity của site. Không có pathname thì
      // /_next/image tải giúp attacker ảnh (kể cả SVG) từ BẤT KỲ project Sanity nào.
      // Project ID + dataset vốn công khai (NEXT_PUBLIC_*) nên ghi thẳng ở đây; đổi
      // project thì sửa cả dòng này. Không đặt `search`: urlFor() có gắn ?w=…&auto=format.
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/9os2xcca/production/**",
      },
      // Ảnh cover project Behance (section "More on Behance" ở /work)
      {
        protocol: "https",
        hostname: "mir-s3-cdn-cf.behance.net",
        pathname: "/projects/**",
      },
      // Ảnh bìa bài Medium ở trang Writing (src/lib/medium.ts) — next/image
      // tải qua server nên không cần thêm vào img-src của CSP.
      { protocol: "https", hostname: "cdn-images-1.medium.com" },
      { protocol: "https", hostname: "miro.medium.com" },
    ],
  },
  // Slug cũ của bài viết → slug mới (đổi slug trong Sanity Studio cho khớp).
  // Giữ redirect này để link đã chia sẻ trước đó không bị 404.
  async redirects() {
    return [
      {
        source: "/blog/test-ux-article",
        destination: "/blog/ai-impact-on-translation-industry",
        permanent: true,
      },
      // Timeline đã gộp vào Toolkit thành 1 tab.
      {
        source: "/timeline",
        destination: "/tools/timeline",
        permanent: true,
      },
      // Link ngắn của quán cho kênh YouTube (link "Chillforwork" trên đầu kênh): header hiện
      // "applebin.me/cafe" thay vì "?ref=…", vẫn đếm được khách tới từ đâu (Chill Visit ref=yt-channel).
      // Không permanent: trình duyệt không nhớ đích, sau này đổi ref / trang đích được
      {
        source: "/cafe",
        destination: "/chill?ref=yt-channel",
        permanent: false,
      },
      // Link ngắn đặt trên hình Shorts "Mướp đi làm" (link trong mô tả Shorts không bấm được, nên
      // người xem phải tự gõ). /chill/record?mark=meo vẽ sẵn dòng này ở góc khung quay
      {
        source: "/meo",
        destination: "/chill?ref=yt-shorts",
        permanent: false,
      },
    ];
  },
  // MỚI: security headers cơ bản, áp dụng cho mọi route
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Chặn trình duyệt tự đoán loại file khác với Content-Type khai báo
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Hạn chế thông tin URL nguồn bị lộ khi người dùng click link ra ngoài
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Tắt truy cập camera/mic/vị trí — site này không cần dùng
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Mọi trang trừ /chill/embed: chặn clickjacking — không thể bị nhúng trong
      // iframe của domain khác. CSP giới hạn nguồn script/ảnh/style — chống XSS
      {
        source: "/:path((?!chill/embed$).*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: csp("'self'") },
        ],
      },
      // /chill/embed: khung nhạc thu nhỏ để nhúng vào Notion, blog… nên cho phép mọi
      // site https đặt vào iframe. Trang này không có ô nhập liệu hay chuyển tiền nào
      {
        source: "/chill/embed",
        headers: [{ key: "Content-Security-Policy", value: csp("'self' https:") }],
      },
      // Sanity Studio: giữ 'unsafe-eval' cho chắc (Studio đã sau đăng nhập Sanity). Đứng SAU
      // khối chung ở trên nên ghi đè CSP của khối đó cho /studio
      {
        source: "/studio/:path*",
        headers: [{ key: "Content-Security-Policy", value: csp("'self'", { eval: true }) }],
      },
    ];
  },
};

export default nextConfig;
