#!/usr/bin/env python3
"""Phòng Tết (về quê miền Tây): ảnh nội thất 1280×720 + atlas tư thế người ngồi (kind 'frames').

Đầu vào (.chill-video/tet-room, không commit): ảnh Nano Banana 2752×1536 của tư thế ngồi yên và
tư thế nâng chén trà, cho từng người (boy / girl). Hai ảnh gần như trùng nhau ngoài người ngồi.

Đầu ra:
  public/chill/scenes/room-tet[-girl].webp       ảnh nội thất 1280×720 (px gốc × 2)
  public/chill/scenes/room-tet[-girl]-pose.webp  atlas 4 ô ngang: base · typing · sip · mask,
                                                 mỗi ô at.w*2 × at.h*2 (px atlas = px gốc × 2)
In ra `at` (px gốc 640×360) và `cells` để dán vào themes.ts.

Vùng người: chỗ hai tư thế khác nhau, chỉ lấy trong góc phải dưới (nơi người ngồi), nở thêm
vài px cho kín viền. Ô base = ảnh nội thất trong vùng đó (khoét rồi vẽ lại không lộ ranh giới);
ô sip = nền của base + điểm ảnh của tư thế uống ở chỗ khác nhau, để bàn / người mẹ phía sau
không nhấp nháy khi chuyển tư thế. Phòng này không gõ phím → ô typing = base.

Màu (bản W4 anh duyệt 14/12): ảnh AI ra tông đỏ thẫm, u tối. Kéo nâu đỏ về vàng mật ong, nâng
vùng tối, giữ đỏ rực của lồng đèn / lì xì, rồi thêm quầng sáng ấm toả từ mâm cỗ. Cả hai tư thế
chỉnh cùng một cách, nên vùng che vẫn khớp từng điểm ảnh. Câu đối viết bằng chữ thật lên hai
liễn đỏ (AI viết sai chữ nên ảnh gốc để trống). Phòng cố định ban đêm: scene không phủ màu theo
giờ lên ảnh này (themes.ts `fixedNight`).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / '.chill-video' / 'tet-room'
OUT = ROOT / 'public' / 'chill' / 'scenes'
W, H = 1280, 720
# Góc phải dưới, px 1280×720: người ngồi nằm trong vùng này, ngoài ra là nhiễu của AI
SEAT_ZONE = (780, 330, 1110, 720)
THRESH = 34
GROW = 7


def to_room(path: Path) -> Image.Image:
    im = Image.open(path).convert('RGB')
    # Cắt về đúng 16:9 (ảnh 2752×1536 rộng hơn 16:9 một chút) rồi thu về 1280×720
    cw = round(im.height * 16 / 9)
    x0 = (im.width - cw) // 2
    return im.crop((x0, 0, x0 + cw, im.height)).resize((W, H), Image.LANCZOS)


def rgb2hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    return h, s, mx


def hsv2rgb(h, s, v):
    c = v * s
    x = c * (1 - np.abs((h / 60) % 2 - 1))
    m = v - c
    z = np.zeros_like(h)
    i = (h // 60).astype(int) % 6
    r = np.choose(i, [c, x, z, z, x, c])
    g = np.choose(i, [x, c, c, x, z, z])
    b = np.choose(i, [z, z, x, c, c, x])
    return np.stack([r + m, g + m, b + m], -1)


def grade(im: Image.Image) -> Image.Image:
    a = np.asarray(im).astype(np.float32) / 255
    h, s, v = rgb2hsv(a)
    # Nâu đỏ / đỏ thẫm (hue -25…25) kéo về hổ phách 32°; đỏ rất rực (lồng đèn, lì xì) kéo ít hơn
    hh = np.where(h > 300, h - 360, h)
    redish = (hh > -25) & (hh < 26)
    vivid = np.clip((s - 0.55) / 0.3, 0, 1) * np.clip((v - 0.55) / 0.3, 0, 1)
    k = 0.55 * (1 - vivid * 0.55)
    hh = np.where(redish, hh + (32 - hh) * k, hh)
    out = hsv2rgb(hh % 360, np.clip(s * 0.9, 0, 1), np.clip(0.05 + 0.95 * v ** 0.8, 0, 1))
    # Quầng vàng ấm toả từ mâm cỗ / ông bà (soft light), mép khung giữ nguyên
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 560) / 520) ** 2 + ((yy - 500) / 330) ** 2)
    m = (np.clip(1 - r, 0, 1) ** 1.6)[..., None] * 0.22
    t = np.array([1.0, 0.78, 0.45])
    soft = np.where(t < 0.5, 2 * out * t + out * out * (1 - 2 * t), 2 * out * (1 - t) + np.sqrt(out) * (2 * t - 1))
    out = np.clip(out * (1 - m) + soft * m + m * 0.08 * t, 0, 1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8))


# Lòng đỏ của hai liễn bên phải (px 1280×720): trái, phải. Liễn phải có tua lồng đèn che mép trên
SCROLLS = [((1157, 207, 1195, 325), ['An', 'Khang']), ((1223, 216, 1264, 335), ['Thịnh', 'Vượng'])]
GOLD = (255, 214, 120)


def couplets(im: Image.Image) -> Image.Image:
    """Chữ vàng viền nâu, hai chữ đứng giữa lòng liễn. Vẽ chữ Arial Bold (đủ dấu tiếng Việt) rồi ép
    ngang cho vừa lòng liễn hẹp, nên chữ vẫn đủ cao để giữ dấu (ị, ượ)."""
    im = im.convert('RGBA')
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 17)
    for (x0, y0, x1, y1), words in SCROLLS:
        step = 23
        cy0 = (y0 + y1) / 2 - step * (len(words) - 1) / 2
        # Cùng một tỉ lệ ép cho cả hai chữ của một liễn (chữ ngắn không béo hơn chữ dài)
        widest = max(ImageDraw.Draw(im).textlength(w, font=font) for w in words) + 6
        squeeze = min(1, (x1 - x0 - 2) / widest)
        for i, w in enumerate(words):
            tw = int(ImageDraw.Draw(im).textlength(w, font=font)) + 6
            layer = Image.new('RGBA', (tw, 30), (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (1, 1)):
                d.text((tw / 2 + dx, 15 + dy), w, font=font, fill=(96, 22, 12, 255), anchor='mm')
            d.text((tw / 2, 15), w, font=font, fill=GOLD + (255,), anchor='mm')
            nw = round(tw * squeeze)
            layer = layer.resize((nw, 30), Image.LANCZOS)
            im.alpha_composite(layer, (round((x0 + x1) / 2 - nw / 2), round(cy0 + step * i - 15)))
    return im.convert('RGB')


def bulbs(im: Image.Image):
    """Tâm các bóng đèn dây (đốm sáng vàng nhỏ) ở dải mái hiên, px 1280×720 — cho string-lights.ts."""
    a = np.asarray(im).astype(np.int32)
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    hot = (lum > 225) & (a[..., 0] > 230) & (a[..., 2] < 235)
    mask = Image.fromarray((hot * 255).astype(np.uint8))
    out = []
    # Dải dây đèn dưới mái (trên cùng) và dây đèn trên bàn thờ: y < 140
    for (x0, y0, x1, y1) in [(0, 30, 1100, 140)]:
        sub = keep_big(mask.crop((x0, y0, x1, y1)), keep=0)
        px = np.asarray(sub) > 0
        seen = np.zeros_like(px)
        hh, ww = px.shape
        for y in range(hh):
            for x in range(ww):
                if px[y, x] and not seen[y, x]:
                    st, pts = [(x, y)], []
                    seen[y, x] = True
                    while st:
                        cx, cy = st.pop()
                        pts.append((cx, cy))
                        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                            if 0 <= nx < ww and 0 <= ny < hh and px[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True
                                st.append((nx, ny))
                    cx = x0 + round(sum(p[0] for p in pts) / len(pts))
                    cy = y0 + round(sum(p[1] for p in pts) / len(pts))
                    # Bỏ ngọn nến, trái cây trên nóc bàn thờ
                    if 2 <= len(pts) <= 60 and not (100 <= cx <= 240 and cy < 85):
                        out.append((cx, cy))
    return sorted(out)


def keep_big(mask: Image.Image, keep=0.08) -> Image.Image:
    """Giữ các mảng liền ≥ `keep` × mảng lớn nhất (bỏ chấm nhiễu AI vẽ lệch ở hoa mai, đĩa trái cây)."""
    w, h = mask.size
    px = mask.load()
    seen = bytearray(w * h)
    blobs = []
    for y in range(h):
        for x in range(w):
            if px[x, y] and not seen[y * w + x]:
                stack, pts = [(x, y)], []
                seen[y * w + x] = 1
                while stack:
                    cx, cy = stack.pop()
                    pts.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and not seen[ny * w + nx]:
                            seen[ny * w + nx] = 1
                            stack.append((nx, ny))
                blobs.append(pts)
    out = Image.new('L', mask.size, 0)
    if not blobs:
        return out
    big = max(len(b) for b in blobs)
    o = out.load()
    for b in blobs:
        if len(b) >= big * keep:
            for x, y in b:
                o[x, y] = 255
    return out


def seat_mask(base: Image.Image, sip: Image.Image) -> Image.Image:
    diff = ImageChops.difference(base, sip).convert('L').point(lambda v: 255 if v > THRESH else 0)
    zone = Image.new('L', (W, H), 0)
    zone.paste(255, SEAT_ZONE)
    diff = ImageChops.multiply(diff, zone)
    # Bỏ chấm nhiễu lẻ, nối các mảnh gần nhau, chỉ giữ mảng lớn, rồi lấp lỗ cho vùng che liền khối
    diff = diff.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(GROW * 2 + 1))
    diff = keep_big(diff.point(lambda v: 255 if v > 0 else 0))
    return diff.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(13)).point(lambda v: 255 if v > 0 else 0)


def build(seat: str, base_file: str, sip_file: str):
    name = 'room-tet' if seat == 'boy' else 'room-tet-girl'
    sip_raw = to_room(SRC / sip_file)
    mask = seat_mask(to_room(SRC / base_file), sip_raw)
    sip = grade(sip_raw)
    # Ảnh phòng nén có mất mát như các phòng khác (~100–250 KB); ô base lấy lại từ chính file đã nén
    # để khoét rồi vẽ lại không lệch màu ở mép vùng che. Atlas giữ lossless.
    couplets(grade(to_room(SRC / base_file))).save(OUT / f'{name}.webp', quality=90, method=6)
    base = Image.open(OUT / f'{name}.webp').convert('RGB')
    box = mask.getbbox()
    if not box:
        sys.exit(f'{seat}: hai tư thế không khác nhau trong vùng ghế')
    # Làm tròn ra px gốc (chẵn ở 1280)
    x0, y0 = box[0] // 2 * 2, box[1] // 2 * 2
    x1, y1 = -(-box[2] // 2) * 2, min(H, -(-box[3] // 2) * 2)
    cw, ch = x1 - x0, y1 - y0
    m = mask.crop((x0, y0, x1, y1))
    cell_base = base.crop((x0, y0, x1, y1)).convert('RGBA')
    cell_base.putalpha(m)
    cell_sip = Image.composite(sip, base, mask).crop((x0, y0, x1, y1)).convert('RGBA')
    cell_sip.putalpha(m)
    cell_mask = Image.new('RGBA', (cw, ch), (255, 255, 255, 0))
    cell_mask.putalpha(m)

    atlas = Image.new('RGBA', (cw * 4, ch), (0, 0, 0, 0))
    for i, cell in enumerate([cell_base, cell_base, cell_sip, cell_mask]):
        atlas.paste(cell, (i * cw, 0))

    atlas.save(OUT / f'{name}-pose.webp', lossless=True, method=6)
    # Ảnh xem nhanh: tư thế uống ghép vào phòng
    preview = base.copy()
    preview.paste(sip.crop((x0, y0, x1, y1)), (x0, y0), m)
    preview.save(SRC / f'{name}-sip-preview.png')

    base.resize((320, 180), Image.LANCZOS).save(OUT / f'{name}-thumb.webp', quality=88, method=6)
    if seat == 'boy':
        print('bulbs', bulbs(base))
    at = {'x': x0 // 2, 'y': y0 // 2, 'w': cw // 2, 'h': ch // 2}
    print(f"{seat}: at {at}  cells base [0, 0] typing [{cw}, 0] sip [{cw * 2}, 0] mask [{cw * 3}, 0]  "
          f"mask px {sum(1 for p in m.getdata() if p)}")


if __name__ == '__main__':
    build('boy', 'boy-night-2-raw.png', 'boy-sip-1-raw.png')
    build('girl', 'girl-night-2-raw.png', 'girl-sip-1-raw.png')
