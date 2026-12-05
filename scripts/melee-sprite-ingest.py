#!/usr/bin/env python3
"""Melee rebirth preview: turn delivered pixel-art PNGs into a 160x160-cell atlas + JSON.

GPT draws the pixel art (docs/melee/ASSET-CONTRACT.md); this script makes each delivery game-ready:
  1. key out the background when the PNG has no alpha (flood fill from the border),
  2. find the integer block size of upscaled pixel art and restore 1 image pixel = 1 dot,
     or, for painted (non-grid) art, fit the figure to the contract height and pixelize it
     (box downscale + palette quantize, no dithering),
  3. harden alpha (0 or 255), align the feet to the cell pivot (80, 150),
  4. pack the cells into <actor>-atlas.png and <actor>-atlas.json, and print warnings.

Usage
  python3 scripts/melee-sprite-ingest.py <inbox-dir> --actor hero --out assets/melee
  python3 scripts/melee-sprite-ingest.py sheet.png --sheet 4x3 --names a,b,... --actor hero --out assets/melee

Every file in the inbox whose name starts with "<actor>-" becomes a frame named after the file.
"""
import argparse
import json
import math
import os
import sys
from collections import Counter, deque

import numpy as np
from PIL import Image

CELL = 160
PIVOT = (80, 150)
HEIGHT_RANGE = (120, 132)
FIT_HEIGHT = 128
MAX_COLORS = 48
COLS = 8


def warn(report, name, msg):
    report.setdefault(name, []).append(msg)


def key_background(im, tol=24, exact=6):
    """No usable alpha: flood-fill the border colour to transparent, then key enclosed holes of that colour."""
    a = im.getchannel('A')
    if a.getextrema()[0] < 255:
        return im
    w, h = im.size
    px = im.load()
    seeds = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    bg = Counter(seeds).most_common(1)[0][0]
    close = lambda c: max(abs(c[i] - bg[i]) for i in range(3)) <= tol
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        if not close(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    arr = np.array(im)
    hole = (np.abs(arr[..., :3].astype(np.int16) - np.array(bg[:3])).max(axis=2) <= exact)
    arr[hole] = 0
    return Image.fromarray(arr, 'RGBA')


def block_size(im):
    """Largest k (2..16) for which the image is made of uniform k x k blocks at some offset; 1 if none."""
    arr = np.asarray(im, dtype=np.int16)
    box = bbox_alpha(im)
    if box:  # a 384 px window in the figure is plenty to read the grid and keeps this fast
        cx, cy = (box[0] + box[2]) // 2, (box[1] + box[3]) // 2
        arr = arr[max(0, cy - 192):cy + 192, max(0, cx - 192):cx + 192]
    h, w = arr.shape[:2]
    best = 1
    # Upscaled pixel art repeats each dot: most opaque pixels equal their right neighbour. Painted art does not.
    opaque = arr[:, :-1, 3] > 0
    same = (np.abs(arr[:, 1:] - arr[:, :-1]).max(axis=2) <= 12) & opaque
    if opaque.sum() and same.sum() / opaque.sum() < 0.4:
        return 1
    # Where colour changes, x mod k (and y mod k) should all fall on one residue: that residue is the grid offset.
    dx = (np.abs(arr[:, 1:] - arr[:, :-1]).max(axis=2) > 12)
    dy = (np.abs(arr[1:] - arr[:-1]).max(axis=2) > 12)
    xs, ys = np.where(dx)[1] + 1, np.where(dy)[0] + 1
    if len(xs) < 40 or len(ys) < 40:
        return 1
    for k in range(16, 1, -1):
        if w < k * 8 or h < k * 8:
            continue
        hx, hy = np.bincount(xs % k, minlength=k), np.bincount(ys % k, minlength=k)
        if hx.max() / hx.sum() < 0.9 or hy.max() / hy.sum() < 0.9:
            continue
        ox, oy = int(hx.argmax()), int(hy.argmax())
        hh, ww = (h - oy) // k * k, (w - ox) // k * k
        b = arr[oy:oy + hh, ox:ox + ww].reshape(hh // k, k, ww // k, k, 4)
        ref = b[:, :1, :, :1, :]
        opaque = ref[:, 0, :, 0, 3] > 0
        bad = (np.abs(b - ref).max(axis=(1, 3, 4)) > 12) & opaque
        if opaque.sum() >= 40 and bad.sum() / opaque.sum() < 0.04:
            return k
    return best


def bbox_alpha(im):
    return im.getchannel('A').point(lambda v: 255 if v >= 128 else 0).getbbox()


def harden(im):
    a = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    out = im.copy()
    out.putalpha(a)
    return out


def quantize(im, colors=MAX_COLORS):
    a = im.getchannel('A')
    rgb = Image.new('RGB', im.size, (0, 0, 0))
    rgb.paste(im, mask=a)
    q = rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(a)
    return q


def pixelize(im, scale):
    """Painted art → dots: premultiplied box downscale, then hard alpha and a small palette."""
    w, h = im.size
    tw, th = max(1, round(w * scale)), max(1, round(h * scale))
    small = im.convert('RGBa').resize((tw, th), Image.Resampling.BOX).convert('RGBA')
    return quantize(harden(small))


def feet_anchor(im):
    """(x, y) of the feet: the lowest opaque row; x = median opaque column of the bottom 12% (the legs)."""
    a = np.asarray(im.getchannel('A')) >= 128
    rows = np.where(a.any(axis=1))[0]
    if not len(rows):
        return None
    bottom = rows[-1]
    band = a[max(rows[0], bottom - max(4, int((bottom - rows[0]) * 0.12))):bottom + 1]
    xs = np.where(band)[1]
    return (float(np.median(xs)), float(bottom))


def place(im, anchor, name, report):
    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    ax, ay = anchor
    ox, oy = round(PIVOT[0] - ax), round(PIVOT[1] - ay)
    if im.width <= CELL and (ox < 0 or ox + im.width > CELL):
        nx = min(max(ox, 0), CELL - im.width)
        warn(report, name, f'shifted {nx - ox:+d} px to stay inside the cell (pivot x off by that much)')
        ox = nx
    cell.alpha_composite(im, (max(0, ox), max(0, oy)), (max(0, -ox), max(0, -oy)))
    lost = (bbox_alpha(im) or (0, 0, 0, 0))
    l, t, r, b = lost
    if l + ox < 0 or t + oy < 0 or r + ox > CELL or b + oy > CELL:
        warn(report, name, 'figure clipped by the 160x160 cell')
    return cell, (ox, oy)


def load_frames(args):
    frames = []  # (name, RGBA image, source)
    if args.sheet:
        cols, rows = map(int, args.sheet.lower().split('x'))
        names = args.names.split(',')
        sheet = Image.open(args.input).convert('RGBA')
        cw, ch = sheet.width // cols, sheet.height // rows
        for i, n in enumerate(names):
            if not n:
                continue
            c = sheet.crop((i % cols * cw, i // cols * ch, (i % cols + 1) * cw, (i // cols + 1) * ch))
            frames.append((n, c, f'{os.path.basename(args.input)}#{i}'))
        args.cell_center = cw / 2
    else:
        for f in sorted(os.listdir(args.input)):
            if f.lower().endswith('.png') and f.startswith(args.actor + '-'):
                frames.append((f[:-4], Image.open(os.path.join(args.input, f)).convert('RGBA'), f))
    return frames


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input')
    ap.add_argument('--actor', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--sheet')
    ap.add_argument('--names')
    ap.add_argument('--height', type=int, default=FIT_HEIGHT, help='figure height when pixelizing painted art')
    args = ap.parse_args()

    frames = load_frames(args)
    if not frames:
        sys.exit(f'no "{args.actor}-*.png" frames in {args.input}')
    report = {}
    keyed = [(n, key_background(im), src) for n, im, src in frames]

    # One scale for painted art across the whole set keeps relative sizes (crouch stays shorter).
    blocks = {n: block_size(im) for n, im, _ in keyed}
    painted = [n for n in blocks if blocks[n] == 1]
    tallest = max((bbox_alpha(im)[3] - bbox_alpha(im)[1]) for n, im, _ in keyed if n in painted and bbox_alpha(im)) if painted else 0
    paint_scale = args.height / tallest if tallest else 1

    cells, meta = [], {}
    for n, im, src in keyed:
        k = blocks[n]
        if k > 1:
            dots = im.resize((im.width // k, im.height // k), Image.Resampling.NEAREST)
            dots = harden(dots)
            mode = f'pixel x{k}'
        else:
            dots = pixelize(im, paint_scale)
            mode = f'pixelized {paint_scale:.3f}'
        box = bbox_alpha(dots)
        if not box:
            warn(report, n, 'empty frame')
            continue
        cx = getattr(args, 'cell_center', None)
        cell_x = None if cx is None else (cx * (paint_scale if k == 1 else 1 / k)) - box[0]
        dots = dots.crop(box)
        height = dots.height
        if k > 1 and not (HEIGHT_RANGE[0] <= height <= HEIGHT_RANGE[1]):
            warn(report, n, f'figure height {height} outside {HEIGHT_RANGE}')
        px = np.asarray(dots).reshape(-1, 4)
        colors = len(np.unique(px[px[:, 3] > 0], axis=0))
        if colors > MAX_COLORS:
            warn(report, n, f'{colors} colours (limit {MAX_COLORS}); quantized')
            dots = quantize(dots)
        anchor = feet_anchor(dots)
        if cell_x is not None:  # a sheet was authored aligned in its cells: keep that, only fix the feet line
            anchor = (cell_x, anchor[1])
        cell, (ox, oy) = place(dots, anchor, n, report)
        cells.append((n, cell))
        scale = paint_scale if k == 1 else 1 / k
        # source pixel (x, y) of this frame lands at (x, y) * scale + offset in its cell: lets art-side sockets follow
        offset = [ox - box[0], oy - box[1]]
        meta[n] = {'source': src, 'mode': mode, 'scale': round(scale, 5), 'offset': offset,
                   'height': height, 'colors': min(colors, MAX_COLORS), 'bbox': list(bbox_alpha(cell))}

    rows = math.ceil(len(cells) / COLS)
    cols = min(COLS, len(cells))
    atlas = Image.new('RGBA', (cols * CELL, rows * CELL), (0, 0, 0, 0))
    out = {'cell': [CELL, CELL], 'pivot': list(PIVOT), 'frames': {}}
    for i, (n, cell) in enumerate(cells):
        x, y = i % COLS * CELL, i // COLS * CELL
        atlas.alpha_composite(cell, (x, y))
        out['frames'][n] = {'x': x, 'y': y, **meta[n]}
    os.makedirs(args.out, exist_ok=True)
    png = os.path.join(args.out, f'{args.actor}-atlas.png')
    atlas.save(png, optimize=True)
    out['warnings'] = report
    with open(os.path.join(args.out, f'{args.actor}-atlas.json'), 'w', encoding='utf8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f'{png}: {len(cells)} frames, {os.path.getsize(png) // 1024} KiB')
    for n, msgs in report.items():
        for m in msgs:
            print(f'  warn {n}: {m}')


if __name__ == '__main__':
    main()
