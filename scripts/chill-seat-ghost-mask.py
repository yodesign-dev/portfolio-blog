#!/usr/bin/env python3
"""Mặt nạ "đầu vẽ sẵn" của người ngồi /chill → src/components/chill/seat-masks.ts

Ảnh nội thất (interior*.webp, room-*.webp) có vẽ sẵn người ngồi ở một tư thế (để trang có người
ngay khi sheet chuyển động chưa tải). Sheet vẽ đè lên, nhưng khi người quay đầu sang phía kia thì
phần đầu vẽ sẵn nằm ngoài dáng mới lộ ra sau gáy, trông như tóc / tai nghe thừa (rõ nhất trên nền
sáng như Xóm đạo). Mặt nạ = điểm ảnh nội thất nằm trên nền kính / trời (khung `clips`) mà sheet có
lúc vẽ tới (hợp của mọi khung, nới 2 px). Scene khoét mặt nạ khỏi lớp nội thất khi sheet đã tải,
để chỗ người không đứng thì thấy phố.

    python3 scripts/chill-seat-ghost-mask.py [--preview DIR]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
P = ROOT / 'public/chill/scenes'
OUT = ROOT / 'src/components/chill/seat-masks.ts'

CAFE = [(873, 232, 1183, 427), (1003, 427, 1183, 496)]
# (ảnh nội thất, các sheet hi, at (lưới 640), khung nền kính / trời theo px ảnh 1280)
# Không có Ký hoạ và Ban công: sheet ở đó chỉ giữ phần khác ảnh nội thất (giữa đầu trong suốt ở mọi
# khung), khoét đi là thủng; đo lại thì hai chỗ này hầu như không lộ đầu vẽ sẵn
SEATS = [
    ('interior.webp', ['interior-loop@2x.webp', 'interior-loop-noel@2x.webp'], (429, 116, 211, 220), CAFE),
    ('interior-girl.webp', ['interior-girl-loop@2x.webp', 'interior-girl-loop-noel@2x.webp'], (429, 116, 211, 220), CAFE),
    # Bàn đêm: thanh đen ngang là mép trên laptop, dưới đó là lỗ màn hình (vẽ sau nội thất)
    ('room-desk.webp', ['room-desk-loop@2x.webp', 'room-desk-loop-noel@2x.webp'], (437, 136, 203, 202), [(874, 272, 1180, 425), (1040, 425, 1180, 482)]),
    ('room-desk-girl.webp', ['room-desk-girl-loop@2x.webp', 'room-desk-girl-loop-noel@2x.webp'], (429, 131, 211, 207), [(874, 262, 1180, 425), (1040, 425, 1180, 482)]),
]


def main():
    preview = Path(sys.argv[sys.argv.index('--preview') + 1]) if '--preview' in sys.argv else None
    masks = {}
    for interior, sheets, (ax, ay, aw, ah), clips in SEATS:
        img = Image.open(P / interior).convert('RGBA')
        assert img.size == (1280, 720), interior
        ia = np.asarray(img)
        w, h = aw * 2, ah * 2
        union = np.zeros((h, w), bool)
        for s in sheets:
            sh = np.asarray(Image.open(P / s).convert('RGBA'))
            cols = sh.shape[1] // w
            for f in range(81):
                r, c = divmod(f, cols)
                union |= sh[r * h:(r + 1) * h, c * w:(c + 1) * w, 3] > 40
        union = np.asarray(Image.fromarray(union.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
        full = np.zeros(ia.shape[:2], bool)
        full[ay * 2:ay * 2 + h, ax * 2:ax * 2 + w] = union
        clip = np.zeros_like(full)
        for x0, y0, x1, y1 in clips:
            clip[y0:y1, x0:x1] = True
        m = full & clip & (ia[..., 3] > 0)
        spans = []
        for y in range(m.shape[0]):
            row = m[y]
            if not row.any():
                continue
            edges = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
            for a, b in zip(edges[::2], edges[1::2]):
                spans += [int(y), int(a), int(b - a)]
        masks[f'/chill/scenes/{interior}'] = spans
        print(f'{interior}: {len(spans) // 3} hàng, {int(m.sum())} px')
        if preview:
            v = ia.copy()
            v[m] = [255, 0, 0, 255]
            bg = Image.new('RGBA', img.size, (255, 0, 255, 255))
            bg.alpha_composite(Image.fromarray(v))
            bg.crop((ax * 2, ay * 2, ax * 2 + w, ay * 2 + h)).convert('RGB').save(preview / f'mask-{interior}.png')

    body = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in masks.items())
    OUT.write_text(
        '// Sinh bởi scripts/chill-seat-ghost-mask.py, đừng sửa tay.\n'
        '// Phần người vẽ sẵn trong ảnh nội thất nằm trên nền kính / trời: [y, x, dài, …] theo px ảnh\n'
        '// 1280×720. Scene khoét khỏi lớp nội thất khi sheet chuyển động đã tải, để người quay đầu\n'
        '// không lộ đầu vẽ sẵn sau gáy.\n'
        f'export const SEAT_MASKS: Record<string, number[]> = {{\n{body},\n}}\n'
    )


if __name__ == '__main__':
    main()
