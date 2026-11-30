#!/usr/bin/env python3
# Trả lại đuôi khăn Noel của chị (Café window, Night desk) mà chill-hands-art.py đã xoá.
#
# Đuôi khăn thõng xuống trước màn laptop, nằm trong vùng dọn bàn tay cũ của chill-hands-art.py.
# Đoạn dọn coi điểm sáng (sọc kem) và điểm khác màu bàn phím (đỏ) là "tay cũ": trong lòng màn thì
# làm trong suốt (ảnh phòng đã khoét → thành khối tối), dưới màn thì tô màu bàn phím (sọc thứ hai
# có vạch đen, tua kem thành xám). Bị ở mọi khung, cả ×2 lẫn ×1; khăn anh không chạm vùng đó.
#
# Với từng khung của sheet Noel:
#   1. vùng khăn = chỗ sheet Noel khác sheet thường ở commit `pre` (trước khi vẽ lại tay, khăn còn
#      nguyên); điểm khăn nào giờ trong suốt hoặc lệch màu > 48 so với `pre` → lấy lại màu `pre`.
#      Bàn tay vẽ lại không chạm vùng khăn ở khung nào (đã đo), nên không phải chừa;
#   2. quanh khăn (6 px ×2, 3 px ×1), ngoài khăn: sheet Noel = sheet thường + khăn, chỗ nào lệch sheet
#      thường hiện tại > 48 (màu bàn phím tô lên áo len, khe giữa các tua) → chép sheet thường.
# Sau đó chạy lại scripts/chill-seat-clean.py cho 4 sheet này. Chạy lại chill-hands-art.py thì phải
# chạy lại script này rồi chill-seat-clean.py.
#
#   python3 scripts/chill-scarf-restore.py && python3 scripts/chill-seat-clean.py --only interior-girl-loop \
#     && python3 scripts/chill-seat-clean.py --only room-desk-girl-loop
#
# (chill-seat-clean.py --only <người> làm cả bản thường; chạy lại trên sheet đã sạch gần như không đổi.)
# Cần numpy, Pillow.

import io
import os
import subprocess

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENES = os.path.join(ROOT, 'public', 'chill', 'scenes')

# sheet, commit có khăn nguyên vẹn (trước chill-hands-art.py), ô ×2
SEATS = (
    ('interior-girl-loop', '36db025', (422, 440)),
    ('room-desk-girl-loop', '3e3da89', (422, 414)),
)
SIZES = (('@2x', 1, 10, 81), ('', 2, 12, 121))


def git_image(rev, name):
    data = subprocess.run(['git', 'show', f'{rev}:public/chill/scenes/{name}'], cwd=ROOT, capture_output=True, check=True).stdout
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGBA'))


def restore(sheet, pre, w, h):
    for suf, s, cols, frames in SIZES:
        cw, ch = w // s, h // s
        noel_pre = git_image(pre, f'{sheet}-noel{suf}.webp')
        base_pre = git_image(pre, f'{sheet}{suf}.webp')
        path = os.path.join(SCENES, f'{sheet}-noel{suf}.webp')
        cur = np.asarray(Image.open(path).convert('RGBA')).copy()
        base = np.asarray(Image.open(os.path.join(SCENES, f'{sheet}{suf}.webp')).convert('RGBA'))
        fixed = ring_fixed = 0
        for i in range(frames):
            box = (slice((i // cols) * ch, (i // cols + 1) * ch), slice((i % cols) * cw, (i % cols + 1) * cw))
            n, b = noel_pre[box].astype(int), base_pre[box].astype(int)
            scarf = (n[..., 3] > 0) & ((np.abs(n[..., :3] - b[..., :3]).max(-1) > 30) | (b[..., 3] == 0))
            c = cur[box]
            hole = scarf & ((c[..., 3] == 0) | (np.abs(c.astype(int)[..., :3] - n[..., :3]).max(-1) > 48))
            c[hole] = noel_pre[box][hole]
            ring = np.asarray(Image.fromarray(scarf.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(13 if s == 1 else 7))) > 0
            bad = ring & ~scarf & (np.abs(c.astype(int) - base[box].astype(int)).max(-1) > 48)
            c[bad] = base[box][bad]
            fixed += hole.sum()
            ring_fixed += bad.sum()
        Image.fromarray(cur).save(path, 'WEBP', lossless=True, method=6)
        print(f'{sheet}-noel{suf}.webp: khăn {fixed} px, quanh khăn {ring_fixed} px')


if __name__ == '__main__':
    for seat in SEATS:
        restore(seat[0], seat[1], *seat[2])
