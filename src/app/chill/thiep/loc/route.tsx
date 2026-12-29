import {ImageResponse} from 'next/og'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {LOC_ICONS, LOC_TILE as ICON_TILE, LOCS, locSource, tierLabel} from '@/components/chill/tet/loc'
import {CHI_EN, locText, saoShortEn} from '@/components/chill/tet/en'
import {CHI, SAO} from '@/components/chill/tet/tuvi'

// Ảnh "Khoe lộc" (P1·5, duyệt 09/12/2026): /chill/thiep/loc?i=<số thứ tự lộc> → PNG dọc 1080×1350 (4:5,
// hợp bảng tin Facebook / Zalo, story thì tự thêm nền). Khung đỏ vàng kim, icon lộc to, câu lộc, Mướp,
// applebin.me/lixi. Không ghi tên người gửi: ảnh đi xa hơn link thiệp nhiều.
// Chỉ nhận số thứ tự có trong LOCS (như /og chỉ nhận tiêu đề có thật): không ai tạo được ảnh
// "applebin.me" với chữ tuỳ ý. Font Be Vietnam Pro (OFL, assets/fonts) để có đủ dấu tiếng Việt.

const W = 1080
const H = 1350

const PAL: Record<string, string> = {
  r: '#d22b32',
  R: '#a01e24',
  y: '#ffd24d',
  Y: '#e9a93a',
  o: '#ff9a3c',
  w: '#fff4dc',
  k: '#5a3220',
  g: '#3f9b4a',
  G: '#2a6e35',
  s: '#bdb4a6',
  O: '#d9711f',
}

const fontDir = join(process.cwd(), 'assets/fonts')
const [bold, extraBold, muop] = await Promise.all([
  readFile(join(fontDir, 'BeVietnamPro-Bold.ttf')),
  readFile(join(fontDir, 'BeVietnamPro-ExtraBold.ttf')),
  readFile(join(process.cwd(), 'public/chill/tet/muop.png')),
])
const MUOP = `data:image/png;base64,${muop.toString('base64')}`

// Icon lộc (lưới 10×10 trong loc.ts) vẽ thành 1 ảnh SVG: ô hơi chờm nhau để mảnh giấy xoay nghiêng
// không lộ đường kẻ giữa các ô. Đặt trên ô nền vàng đất (ICON_TILE) để ô màu kem (w) không chìm vào giấy
function iconSrc(rows: readonly string[]): string {
  const rects = rows.flatMap((row, y) => [...row].map((ch, x) => (ch === '.' ? '' : `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${PAL[ch]}"/>`)))
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" shape-rendering="crispEdges">${rects.join('')}</svg>`)}`
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams
  // Chỉ nhận số: quẻ (i), con giáp (chi 0–11), sao (sao 0–8). Không nhận tên, ngày sinh hay chữ tự do
  const int = (k: string, max: number) => {
    const v = q.get(k) ?? ''
    return /^\d{1,3}$/.test(v) && Number(v) <= max ? Number(v) : null
  }
  const lang = q.get('l') === 'en' ? 'en' : 'vi'
  const tr = (vi: string, en: string) => (lang === 'en' ? en : vi)
  const i = int('i', LOCS.length - 1)
  const loc = i === null ? undefined : LOCS[i]
  if (!loc || i === null) return new Response('Không có quẻ này', {status: 404})
  const chi = int('chi', 11)
  const sao = chi === null ? null : int('sao', 8)
  const tuvi = chi === null ? null : tr(`Tuổi ${CHI[chi]}${sao === null ? '' : ` · Sao ${SAO[sao]}`}`, `Year of the ${CHI_EN[chi]}${sao === null ? '' : ` · ${saoShortEn(sao)}`}`)
  // Bậc lộc (thiệp nhóm đọ lộc): Bình an không ghi; Cát nhãn đỏ; Đại cát nhãn vàng + viền vàng quanh giấy
  const dai = loc.tier === 'dai-cat'
  const source = locSource(loc, lang)
  const text = locText(i, lang)
  // Bản tiếng Anh của câu có nguồn: ghi thêm câu gốc dưới lời dịch
  const goc = lang === 'en' && loc.src ? loc.text : null
  const kieu = loc.src?.kind === 'kieu'
  // Giấy gọn (icon nhỏ, đệm ít) khi chữ dài hoặc có thêm dòng tuổi + dòng nguồn: không đè lên tiêu đề
  // Bản tiếng Anh có thêm câu gốc: icon và khoảng cách nhỏ hơn nữa
  const extra = goc !== null
  const longest = Math.max(...text.split('\n').map((l) => l.length))
  const tight = kieu || goc !== null || text.length > 40 || (tuvi !== null && source !== null)

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: 'radial-gradient(120% 70% at 50% 0%, #c22a30 0%, #9b1a20 45%, #5e0c11 100%)',
          fontFamily: 'Be Vietnam Pro',
          color: '#fff4dc',
          padding: 56,
        }}
      >
        {/* Viền vàng kép như khung thiệp */}
        <div style={{position: 'absolute', top: 28, left: 28, right: 28, bottom: 28, border: '6px solid #f2c14e', borderRadius: 40, display: 'flex'}} />
        <div style={{position: 'absolute', top: 46, left: 46, right: 46, bottom: 46, border: '3px solid rgba(242,193,78,0.45)', borderRadius: 28, display: 'flex'}} />

        <div style={{marginTop: 70, fontSize: 30, fontWeight: 800, letterSpacing: 9, color: '#ffd877'}}>{tr('TẾT ĐINH MÙI · 2027', 'YEAR OF THE GOAT · 2027')}</div>
        <div style={{marginTop: 14, fontSize: 88, fontWeight: 800, lineHeight: 1.05, textShadow: '0 6px 0 #5a0c10'}}>{tr('Thầy Mướp phán', 'Master Mướp says')}</div>
        {tuvi && <div style={{marginTop: 18, fontSize: 38, fontWeight: 700, color: '#f6c9c0'}}>{tuvi}</div>}

        {/* Mảnh giấy lộc: giấy kem, bóng vàng, nghiêng nhẹ */}
        <div
          style={{
            marginTop: tuvi ? 36 : 56,
            width: 860,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            background: '#fff3da',
            borderRadius: 30,
            padding: tight ? `34px ${kieu ? 40 : 64}px 56px` : '40px 64px 70px',
            boxShadow: '0 14px 0 #d9a441',
            border: dai ? '10px solid #e9b949' : 'none',
            transform: 'rotate(-2deg)',
            color: '#7a1218',
          }}
        >
          <div
            style={{
              display: 'flex',
              marginBottom: extra ? 22 : 30,
              padding: '10px 34px',
              borderRadius: 999,
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: lang === 'en' ? 2 : 8,
              whiteSpace: 'nowrap',
              background: dai ? '#f2c14e' : loc.tier === 'cat' ? '#b3262c' : '#efc987',
              color: dai ? '#7a1218' : loc.tier === 'cat' ? '#fff4dc' : '#7a1218',
            }}
          >
            {`${tr('QUẺ SỐ', 'FORTUNE NO.')} ${i + 1}${loc.tier === 'binh-an' ? '' : ` · ${tierLabel(loc.tier, lang).toUpperCase()}`}`}
          </div>
          <div style={{display: 'flex', padding: extra ? 22 : 30, borderRadius: 28, background: ICON_TILE}}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse chỉ hiểu thẻ img */}
            <img src={iconSrc(LOC_ICONS[loc.icon])} width={extra ? 120 : tight ? 150 : 220} height={extra ? 120 : tight ? 150 : 220} alt="" />
          </div>
          {/* Cặp Kiều: mỗi câu một dòng, chữ nhỏ hơn cho vừa giấy. Câu có nguồn ghi nguồn bên dưới */}
          <div style={{marginTop: extra ? 24 : tight ? 32 : 46, display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: kieu ? (extra ? Math.min(36, Math.floor(1380 / longest)) : 38) : extra ? (text.length > 60 ? 38 : 44) : text.length > 60 ? 42 : text.length > 40 ? 50 : lang === 'en' && text.length > 32 ? 54 : 64, fontWeight: 800, lineHeight: 1.25, textAlign: 'center'}}>
            {text.split('\n').map((line) => (
              <div key={line} style={{display: 'flex'}}>
                {line}
              </div>
            ))}
          </div>
          {goc && (
            <div style={{marginTop: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 28, fontWeight: 700, lineHeight: 1.3, textAlign: 'center'}}>
              {goc.split('\n').map((line) => (
                <div key={line} style={{display: 'flex'}}>
                  {line}
                </div>
              ))}
            </div>
          )}
          {source && <div style={{marginTop: 22, fontSize: 30, fontWeight: 700, color: '#a5524a', display: 'flex'}}>{source}</div>}
        </div>

        <div style={{flex: 1, display: 'flex'}} />
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 28, marginBottom: 54}}>
          {/* Mướp: ảnh pixel 57×89 phóng 2 lần (vẫn sắc nét nhờ image-rendering) */}
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse chỉ hiểu thẻ img */}
          <img src={MUOP} width={114} height={178} alt="" style={{imageRendering: 'pixelated'}} />
          <div style={{display: 'flex', flexDirection: 'column', marginBottom: 12}}>
            <div style={{fontSize: 34, fontWeight: 700, color: '#f6c9c0'}}>{tr('Bạn cũng muốn xin quẻ?', 'Want a fortune too?')}</div>
            <div style={{fontSize: 46, fontWeight: 800, color: '#ffd877'}}>applebin.me/lixi</div>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        {name: 'Be Vietnam Pro', data: bold, weight: 700, style: 'normal'},
        {name: 'Be Vietnam Pro', data: extraBold, weight: 800, style: 'normal'},
      ],
      // Danh sách lộc không đổi trong mùa (loc.ts): cache dài ở CDN
      headers: {'Cache-Control': 'public, max-age=86400, s-maxage=604800'},
    },
  )
}
