#!/usr/bin/env python3
# Bỏ cái đầu thừa của anh ở Bàn đêm (Night desk) lúc quay sang phải cầm / đặt ly.
#
# Lần làm sạch viền xanh d0f3a55 (1/10/2026) dán đầu của khung đầu (tóc trước, kính, má, cằm, mẩu viền
# laptop) vào mọi khung quay đầu, nên sau tai nghe luôn có thêm nửa cái đầu nhìn trái. Bản trước đó
# (75c75e6) có dáng đầu đúng ở từng khung nhưng viền ám xanh và còn dải màn laptop xám. Với từng khung:
#   1. trên viền laptop: chỗ bản đúng trong suốt → trong suốt;
#   2. chỗ còn lại lệch màu > DIFF so với bản đúng → là mẩu đầu cũ đè lên → lấy màu bản đúng, khử xanh;
#   3. dưới viền laptop: chỗ bản đúng là màn xám → trong suốt (màn động vẽ dưới lộ ra).
#   4. chấm lẻ quanh viền (tối đa 3 điểm trong ô 3×3) → trong suốt, chừa nét mảnh có sẵn ở khung đầu (kính).
# Khăn Noel giữ nguyên: chỗ sheet Noel khác sheet thường thì không đụng.
#
# Sau đó dọn màu, dựng lại quầng đèn, tạo lại vùng khoét và tăng ?v= của 5 sheet trong themes.ts:
#   python3 scripts/chill-desk-head.py && python3 scripts/chill-seat-clean.py --only room-desk-loop \
#     && python3 scripts/chill-noel-art.py glow desk && python3 scripts/chill-seat-ghost-mask.py
# Cần numpy, Pillow.

import io
import os
import subprocess

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENES = os.path.join(ROOT, 'public', 'chill', 'scenes')
GOOD, NOW = '75c75e6', 'fd1165f'  # commit có dáng đầu đúng; sheet trước khi sửa
SIZES = (('@2x', 2, 10, 81), ('', 1, 12, 121))
CELL = 203, 202
FPS = {2: 8, 1: 12}
# px ×2 trong ô: hàng đầu / cuối của viền laptop, cạnh phải vùng đầu + cằm
BEZEL, SCREEN, RIGHT = 154, 166, 270
CHIN = (90, 166, 180, 200)
DIFF, DIFF_BEZEL = 60, 24  # viền laptop: má cũ ám màu da nhẹ hơn nên ngưỡng thấp hơn
GLASS = 2.7, 6.7  # giây có ly trước màn: thân ly trắng, đừng lẫn với vạch sáng của màn xám


def load(rev, name):
    data = subprocess.run(['git', 'show', f'{rev}:public/chill/scenes/{name}'], cwd=ROOT, capture_output=True, check=True).stdout
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGBA')).copy()


def fix(now, good, own, first, s, glass):
    """`own`: điểm được phép sửa (không phải khăn); `first`: chỗ có vẽ của khung đầu."""
    k = lambda v: v * s // 2
    h, w = now.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    head = (yy < k(SCREEN)) & (xx < k(RIGHT)) & own
    rgb, ref = now[..., :3].astype(int), good[..., :3].astype(int)
    on, ref_on = now[..., 3] > 128, good[..., 3] > 128
    out = now.copy()
    out[head & (yy < k(BEZEL)) & ~ref_on] = 0
    # Viền ám xanh của bản đúng: kéo kênh lục xuống bằng kênh cao nhất còn lại → viền tối
    fresh = ref.copy()
    fresh[..., 1] = np.minimum(ref[..., 1], np.maximum(ref[..., 0], ref[..., 2]))
    swap = head & on & ref_on & (np.sqrt(((rgb - ref) ** 2).sum(-1)) > np.where(yy < k(BEZEL), DIFF, DIFF_BEZEL))
    out[swap, :3] = fresh[swap]
    x0, y0, x1, y1 = map(k, CHIN)
    lum = ref.mean(-1)
    screen = ref_on & (ref[..., 2] >= ref[..., 0] - 4) & (lum > 105) & (lum < (215 if glass else 256))
    out[own & screen & (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)] = 0
    for _ in range(3):
        a = np.pad(out[..., 3] > 0, 1).astype(int)
        around = sum(a[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        out[(around <= 3) & (yy < k(BEZEL)) & own & ~first] = 0
    return out


def main():
    for suffix, s, cols, frames in SIZES:
        w, h = CELL[0] * s, CELL[1] * s
        good = load(GOOD, f'room-desk-loop{suffix}.webp')
        base = load(NOW, f'room-desk-loop{suffix}.webp')
        noel = load(NOW, f'room-desk-loop-noel{suffix}.webp')
        good_cols = good.shape[1] // w
        n = 0
        first = base[:h, :w, 3] > 0
        for f in range(frames):
            at = lambda c: (slice(f // c * h, (f // c + 1) * h), slice(f % c * w, (f % c + 1) * w))
            box, ref = at(cols), good[at(good_cols)]
            b, x = base[box].copy(), noel[box].copy()
            glass = GLASS[0] < f / FPS[s] < GLASS[1]
            own = np.ones((h, w), bool)
            same = (b[..., 3] == x[..., 3]) & (np.abs(b[..., :3].astype(int) - x[..., :3]).max(-1) < 40)
            base[box] = fix(b, ref, own, first, s, glass)
            noel[box] = fix(x, ref, same, first, s, glass)
            n += int((base[box] != b).any(-1).sum())
        for name, a in ('room-desk-loop', base), ('room-desk-loop-noel', noel):
            Image.fromarray(a).save(os.path.join(SCENES, f'{name}{suffix}.webp'), 'WEBP', lossless=True, method=6)
        print(f'room-desk-loop{suffix}: sửa {n // frames} px mỗi khung')


if __name__ == '__main__':
    main()
