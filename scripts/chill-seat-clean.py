#!/usr/bin/env python3
# Làm sạch sheet người ngồi /chill (video Kling cắt thành sprite sheet): hết "sôi" và vệt nén.
#
# Kling vẽ lại từng khung, video H.264 rồi sheet webp lossy, nên viền tóc, tai nghe, mép áo đổi
# màu nhẹ ở mọi khung dù người chỉ gõ phím (41–63% diện tích, cử động thật chỉ 4–7%). Trên từng
# sheet (hi ×2 / lo ×1, thường / Noel, đủ 7 người ngồi):
#   1. một bảng màu chung cho cả sheet (median cut + k-means, COLORS màu) và đưa mọi khung về
#      bảng đó (không dither), nên một vùng không đổi màu chỉ vì nén;
#   2. ổn định theo thời gian: điểm ảnh khung mới chỉ lệch < T (khoảng cách RGB giữa hai màu
#      bảng) so với màu đang giữ thì giữ màu cũ. Chạy hai vòng để chỗ nối khung cuối → khung đầu
#      cũng liền. Cử động thật (tay, ly, đầu) lệch xa hơn T nên vẫn đổi;
#   3. alpha giữ nguyên (sheet gốc chỉ có 0 / 255), ô mặt nạ và ô trống giữ nguyên;
#   4. lưu webp lossless: nhẹ hơn bản lossy cũ ~18% vì bớt nhiễu.
#
# Chạy SAU các script sửa sheet khác (chill-hands-art.py, chill-girl-laptop-edge.py,
# chill-noel-art.py seat …): các script đó ghi lại sheet lossy. Chạy lại script này trên sheet đã
# sạch gần như không đổi gì. Đổi sheet thì tăng ?v= của sheet đó trong themes.ts.
#
#   python3 scripts/chill-seat-clean.py [--only <tên sheet>] [--colors <số màu>] [--t <ngưỡng>] [--rev <git rev>]
#
# --rev: đọc sheet từ git thay vì file đang có. Cần numpy, Pillow.

import argparse
import io
import os
import subprocess

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENES = os.path.join(ROOT, 'public', 'chill', 'scenes')

# Tên sheet → ô người ngồi (px gốc, = at.w × at.h trong themes.ts); có bản Noel hay không;
# (số màu, ngưỡng) riêng nếu khác mặc định. Ban công nhiều mảng chuyển sắc: 160 màu / 14 còn
# 13–24% sôi và nặng gấp rưỡi bản lossy cũ, 128 / 18 còn ~5% mà cử động giữ nguyên
SEATS = {
    'interior-loop': ((211, 220), True),
    'interior-girl-loop': ((211, 220), True),
    'interior-girl-sketch-loop': ((211, 220), False),
    'room-balcony-loop': ((269, 239), True, (128, 18)),
    'room-balcony-girl-loop': ((269, 239), True, (128, 18)),
    'room-desk-loop': ((203, 202), True),
    'room-desk-girl-loop': ((211, 207), True),
}
# hậu tố, hệ số ô, số cột, số khung (ô kế tiếp là mặt nạ)
SIZES = (('@2x', 2, 10, 81), ('', 1, 12, 121))


def load(name, rev):
    if not rev:
        return Image.open(os.path.join(SCENES, name)).convert('RGBA')
    data = subprocess.run(['git', 'show', f'{rev}:public/chill/scenes/{name}'], cwd=ROOT, capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(data)).convert('RGBA')


def clean(sheet, cw, ch, cols, frames, colors, t):
    a = np.asarray(sheet).copy()
    box = lambda i: (slice((i // cols) * ch, (i // cols + 1) * ch), slice((i % cols) * cw, (i % cols + 1) * cw))
    rgb = [a[box(i)][..., :3].copy() for i in range(frames)]
    alpha = [a[box(i)][..., 3] > 0 for i in range(frames)]

    # 1. Bảng màu chung từ điểm ảnh có hình của mỗi khung thứ 4
    samp = np.concatenate([rgb[i][alpha[i]] for i in range(0, frames, 4)])
    pal_img = Image.fromarray(samp.reshape(1, -1, 3)).quantize(
        colors=colors, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE)
    # Sheet đã sạch có thể ít màu hơn `colors`: bảng màu trả về ngắn hơn
    pal = np.array(pal_img.getpalette()[:colors * 3], float).reshape(-1, 3)
    dist = np.sqrt(((pal[:, None] - pal[None]) ** 2).sum(-1))
    idx = [np.asarray(Image.fromarray(f).quantize(palette=pal_img, dither=Image.Dither.NONE)).astype(np.int32) for f in rgb]

    # 2. Ổn định: giữ màu đang giữ nếu màu mới gần nó; điểm vừa từ trong suốt hiện ra thì lấy màu mới
    held, held_a = idx[frames - 1].copy(), alpha[frames - 1].copy()
    out = [None] * frames
    for _ in range(2):
        for i in range(frames):
            keep = (dist[idx[i], held] < t) & held_a & alpha[i]
            held = np.where(keep, held, idx[i])
            held_a = alpha[i]
            out[i] = held

    for i in range(frames):
        cell = a[box(i)]
        cell[..., :3] = np.where(alpha[i][..., None], pal[out[i]].astype(np.uint8), cell[..., :3])
    # Màu dưới chỗ trong suốt không ai thấy (cảnh khoét / vẽ theo alpha) mà lossless vẫn phải lưu:
    # sheet nữ còn giữ màu video ở đó (exact=True) làm file nặng gấp 3–4 lần
    a[..., :3][a[..., 3] == 0] = 0
    # Ô mặt nạ chỉ dùng alpha (destination-out). Sheet nữ để màu ảnh trong đó: thêm hơn trăm màu
    # làm sheet vượt 256 màu, webp lossless mất chế độ bảng màu. Tô trắng như sheet nam
    mask = a[box(frames)]
    mask[..., :3][mask[..., 3] > 0] = 255
    return Image.fromarray(a), boil(rgb, alpha), boil([pal[o] for o in out], alpha)


# Tỉ lệ điểm ảnh có hình đổi sáng 1,5–8 mức (trung vị qua các khung): "sôi"
def boil(rgb, alpha):
    lum = np.stack([np.asarray(f, float) @ [0.299, 0.587, 0.114] for f in rgb])
    med = np.median(np.abs(np.diff(lum, axis=0)), axis=0)
    op = np.logical_and.reduce(alpha)
    return float(((med >= 1.5) & (med < 8))[op].mean())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only')
    ap.add_argument('--colors', type=int)
    ap.add_argument('--t', type=float)
    ap.add_argument('--rev')
    args = ap.parse_args()
    for seat, (cell, noel, *tune) in SEATS.items():
        w, h = cell
        colors, t = tune[0] if tune else (160, 14)
        colors, t = args.colors or colors, args.t or t
        for kind in ('', '-noel') if noel else ('',):
            for suffix, s, cols, frames in SIZES:
                name = f'{seat}{kind}{suffix}.webp'
                if args.only and args.only not in (seat, name):
                    continue
                before = os.path.getsize(os.path.join(SCENES, name))
                out, b0, b1 = clean(load(name, args.rev), w * s, h * s, cols, frames, colors, t)
                out.save(os.path.join(SCENES, name), 'WEBP', lossless=True, method=6)
                after = os.path.getsize(os.path.join(SCENES, name))
                print(f'{name}: sôi {b0:.0%} → {b1:.0%}, {before // 1024} → {after // 1024} KB', flush=True)


if __name__ == '__main__':
    main()
