#!/usr/bin/env python3
"""Mặt nạ "đầu vẽ sẵn" của người ngồi /chill → src/components/chill/seat-masks.ts

Ảnh nội thất (interior*.webp, room-*.webp) có vẽ sẵn người ngồi ở một tư thế (để trang có người
ngay khi sheet chuyển động chưa tải). Sheet vẽ đè lên, nhưng khi người quay đầu sang phía kia thì
phần đầu vẽ sẵn nằm ngoài dáng mới lộ ra sau gáy, trông như tóc / tai nghe thừa (rõ nhất trên nền
sáng như Xóm đạo). Mặt nạ = điểm ảnh nội thất nằm trên nền kính / trời (khung `clips`) mà sheet có
lúc vẽ tới (hợp của mọi khung, nới 2 px). Scene khoét mặt nạ khỏi lớp nội thất khi sheet đã tải,
để chỗ người không đứng thì thấy phố.

Mỗi sheet có mặt nạ riêng (`base` áo thường, `noel` quàng khăn): sheet không vẽ lại phần thân đứng yên
(giữa vai, cổ áo) mà để ảnh nội thất lo, và hai sheet chừa hai phần khác nhau. Gộp chung thì khoét chỗ
khăn che làm thủng vai bản áo thường (lỗi 1/12 → 25/12/2026). Trong khung cổ + vai (`torso`), chỗ nào
nằm giữa thân người mà có khung không vẽ tới thì cũng không khoét (`body_holes`). Đầu thì không áp luật
này: tròng kính, khe tai nghe bị vây quanh sẽ giữ lại đầu vẽ sẵn, đúng cái cần khoét.

    python3 scripts/chill-seat-ghost-mask.py [--preview DIR]
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
P = ROOT / 'public/chill/scenes'
OUT = ROOT / 'src/components/chill/seat-masks.ts'

CAFE = [(873, 232, 1183, 427), (1003, 427, 1183, 496)]
# (ảnh nội thất, tên sheet, at (lưới 640), khung cổ + vai, khung nền kính / trời theo px ảnh 1280)
# Không có Ký hoạ và Ban công: sheet ở đó chỉ giữ phần khác ảnh nội thất (giữa đầu trong suốt ở mọi
# khung), khoét đi là thủng; đo lại thì hai chỗ này hầu như không lộ đầu vẽ sẵn
SEATS = [
    ('interior.webp', 'interior-loop', (429, 116, 211, 220), (873, 437, 1183, 496), CAFE),
    ('interior-girl.webp', 'interior-girl-loop', (429, 116, 211, 220), (1003, 415, 1130, 496), CAFE),
    # Bàn đêm: thanh đen ngang là mép trên laptop, dưới đó là lỗ màn hình (vẽ sau nội thất)
    ('room-desk.webp', 'room-desk-loop', (437, 136, 203, 202), (1040, 430, 1180, 482), [(874, 272, 1180, 425), (1040, 425, 1180, 482)]),
    ('room-desk-girl.webp', 'room-desk-girl-loop', (429, 131, 211, 207), None, [(874, 262, 1180, 425), (1040, 425, 1180, 482)]),
]


CELLS = 81, 121  # số khung của sheet hi (×2) / lo (×1)
# Cằm vẽ sẵn thò xuống dưới viền laptop: màn động của phòng này vẽ dưới ảnh nội thất nên khoét là lộ màn
CHIN = {'room-desk.webp': [(985, 437, 1052, 462)]}
GAP = 3  # khe hẹp cỡ này (px ảnh 1280) vẫn tính là nằm trong thân người


def painted(sheet, aw, ah):
    """Chỗ có vẽ của từng khung, cả bản hi lẫn lo, theo px ảnh 1280."""
    for suffix, scale, count in ('@2x', 2, CELLS[0]), ('', 1, CELLS[1]):
        a = np.asarray(Image.open(P / f'{sheet}{suffix}.webp').convert('RGBA'))[..., 3] > 40
        w, h = aw * scale, ah * scale
        cols = a.shape[1] // w
        for f in range(count):
            r, c = divmod(f, cols)
            cell = a[r * h:(r + 1) * h, c * w:(c + 1) * w]
            yield cell if scale == 2 else cell.repeat(2, 0).repeat(2, 1)


def grow(m, n):
    """Nới vùng ra n px mọi hướng (ô vuông)."""
    for axis in 0, 1:
        src = np.pad(m, [(n, n) if k == axis else (0, 0) for k in (0, 1)])
        size = m.shape[axis]
        m = np.any([src.take(range(k, k + size), axis) for k in range(2 * n + 1)], axis=0)
    return m


def outside(wall):
    """Phần thông ra mép ảnh (4 hướng), đi theo từng hàng / cột cho tới khi không lan thêm."""
    out = np.zeros_like(wall)
    out[[0, -1]] = out[:, [0, -1]] = True
    out &= ~wall
    count = -1
    while count != (count := int(out.sum())):
        for turn in range(4):
            o, w = np.rot90(out, turn), np.rot90(wall, turn)
            at = np.arange(o.shape[1])
            seed = np.maximum.accumulate(np.where(o, at, -1), axis=1)
            stop = np.maximum.accumulate(np.where(w, at, -1), axis=1)
            o |= (seed > stop) & ~w
    return out


def body_holes(solid):
    """Chỗ trống bị thân người vây quanh, kể cả khi còn khe hẹp thông ra ngoài."""
    pad = np.pad(solid, GAP * 2)
    closed = ~grow(~grow(pad, GAP), GAP)
    cut = slice(GAP * 2, -GAP * 2)
    return (~outside(closed) & ~pad)[cut, cut]


def seat_mask(inside, clip, sheet, aw, ah, torso, chin):
    frames = list(painted(sheet, aw, ah))
    union = np.any(frames, axis=0)
    mask = grow(union, 2) & clip & inside
    if torso is None:
        return mask | (union & chin & inside)
    # Bỏ chỗ thủng khỏi mặt nạ có thể khép kín thêm chỗ khác: lặp tới khi hết
    while True:
        holes = np.zeros_like(mask)
        for f in frames:
            holes |= body_holes(f | (inside & ~mask)) & mask
        holes &= torso
        if not holes.any():
            return mask | (union & chin & inside)
        mask &= ~holes


def to_spans(m, x0, y0):
    spans = []
    for y in range(m.shape[0]):
        row = m[y]
        if not row.any():
            continue
        edges = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
        for a, b in zip(edges[::2], edges[1::2]):
            spans += [int(y + y0), int(a + x0), int(b - a)]
    return spans


def area(boxes):
    m = np.zeros((720, 1280), bool)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = True
    return m


def job(seat, kind, preview):
    interior, sheet, (ax, ay, aw, ah), torso, clips = seat
    img = Image.open(P / interior).convert('RGBA')
    assert img.size == (1280, 720), interior
    box = ax * 2, ay * 2, ax * 2 + aw * 2, ay * 2 + ah * 2
    ia = np.asarray(img.crop(box))
    crop = lambda boxes: area(boxes)[box[1]:box[3], box[0]:box[2]]
    name = sheet if kind == 'base' else f'{sheet}-noel'
    m = seat_mask(ia[..., 3] > 0, crop(clips), name, aw, ah, torso and crop([torso]), crop(CHIN.get(interior, [])))
    if preview:
        v = ia.copy()
        v[m] = [255, 0, 0, 255]
        bg = Image.new('RGBA', (aw * 2, ah * 2), (255, 0, 255, 255))
        bg.alpha_composite(Image.fromarray(v))
        bg.convert('RGB').save(preview / f'mask-{interior}-{kind}.png')
    return to_spans(m, box[0], box[1])


def main():
    preview = Path(sys.argv[sys.argv.index('--preview') + 1]) if '--preview' in sys.argv else None
    masks = {}
    with ProcessPoolExecutor() as pool:
        jobs = [(s[0], kind, pool.submit(job, s, kind, preview)) for s in SEATS for kind in ('base', 'noel')]
        for interior, kind, done in jobs:
            spans = done.result()
            masks.setdefault(f'/chill/scenes/{interior}', {})[kind] = spans
            print(f'{interior} {kind}: {len(spans) // 3} đoạn, {sum(spans[2::3])} px')

    body = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in masks.items())
    OUT.write_text(
        '// Sinh bởi scripts/chill-seat-ghost-mask.py, đừng sửa tay.\n'
        '// Phần người vẽ sẵn trong ảnh nội thất nằm trên nền kính / trời: [y, x, dài, …] theo px ảnh\n'
        '// 1280×720. Scene khoét khỏi lớp nội thất khi sheet chuyển động đã tải, để người quay đầu\n'
        '// không lộ đầu vẽ sẵn sau gáy. Khoét theo đúng sheet đang vẽ: `base` áo thường, `noel` quàng khăn.\n'
        f'export const SEAT_MASKS: Record<string, {{base: number[]; noel: number[]}}> = {{\n{body},\n}}\n'
    )


if __name__ == '__main__':
    main()
