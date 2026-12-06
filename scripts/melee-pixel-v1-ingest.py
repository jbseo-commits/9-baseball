#!/usr/bin/env python3
"""Ingest the melee pixel roster v1 (GPT art, sprite-gen packed) into the preview's runtime atlases.

usage: python3 scripts/melee-pixel-v1-ingest.py <melee-pixel-runtime-assets.zip> [--out assets/melee/v1]

The packed atlases are an exact 2x nearest upscale of a 160 px logical cell. The stage draws in logical
pixels, so each atlas is reduced back to 1x (checked to be lossless) with the manifest rectangles halved.
Per frame we also record:
  - hero: the nine body-zone sockets, hand-placed on idle frame 0 and carried to every other frame by the
    shift of the body core (upper zones follow the torso, lower zones the hips/legs);
  - archer: head / chest / bow-hand points for arrows, labels and hits.
Nothing is redrawn, moved or invented: frames are the artist's, only measured.
"""
import argparse
import hashlib
import io
import json
import os
import sys
import zipfile

import numpy as np
from PIL import Image

ACTORS = {'heroine': 'hero', 'archer': 'archer'}

# Nine zones on idle frame 0 (logical cell coords): row-major top (L shoulder, head, R shoulder),
# middle (L arm, chest, R arm), low (L leg, abdomen, R leg). Left/right are as seen on screen.
HERO_IDLE_SOCKETS = [
    (70, 78, 6, 5), (85, 61, 7, 8), (97, 77, 6, 5),
    (66, 93, 5, 7), (84, 86, 7, 6), (100, 92, 5, 7),
    (57, 128, 7, 13), (84, 106, 8, 7), (107, 126, 7, 13),
]
SPLIT_Y = 100  # torso / hips boundary on idle frame 0


def exact_half(img):
    small = img.resize((img.width // 2, img.height // 2), Image.NEAREST)
    back = small.resize(img.size, Image.NEAREST)
    if not np.array_equal(np.asarray(back), np.asarray(img)):
        raise SystemExit('atlas is not an exact 2x nearest upscale; refusing to halve')
    return small


def core_mask(cell):
    """Opaque body pixels without the red scarf and the bright blade, eroded to drop thin strands."""
    a = np.asarray(cell).astype(np.int32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = al > 128
    scarf = (r > 70) & (r > g * 1.5) & (r > b * 1.4)
    blade = (r > 165) & (g > 165) & (b > 165) & (np.abs(r - b) < 30)
    m &= ~scarf & ~blade
    e = m.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            e &= np.roll(np.roll(m, dy, 0), dx, 1)
    return e


def centroid(mask, y0, y1):
    ys, xs = np.nonzero(mask[y0:y1])
    if not len(xs):
        return None
    return float(xs.mean()), float(ys.mean() + y0)


def bbox(cell):
    bb = cell.getbbox()
    return list(bb) if bb else [0, 0, 0, 0]


def hero_sockets(cells_by_state):
    ref = core_mask(cells_by_state['idle'][0])
    ref_top, ref_low = centroid(ref, 40, SPLIT_Y), centroid(ref, SPLIT_Y, 150)
    out = {}
    for state, cells in cells_by_state.items():
        frames = []
        for cell in cells:
            m = core_mask(cell)
            top, low = centroid(m, 30, SPLIT_Y + 6), centroid(m, SPLIT_Y - 4, 152)
            dt = (top[0] - ref_top[0], top[1] - ref_top[1]) if top else (0, 0)
            dl = (low[0] - ref_low[0], low[1] - ref_low[1]) if low else dt
            zs = []
            for z, (x, y, rx, ry) in enumerate(HERO_IDLE_SOCKETS):
                d = dl if z >= 6 else dt
                zs.append([round(x + d[0], 1), round(y + d[1], 1), rx, ry])
            frames.append(zs)
        out[state] = frames
    return out


def archer_points(cells_by_state):
    out = {}
    for state, cells in cells_by_state.items():
        frames = []
        for cell in cells:
            a = np.asarray(cell)[..., 3] > 128
            ys, xs = np.nonzero(a)
            if not len(xs):
                frames.append(None)
                continue
            left = int(xs.min())
            # the body column: hips/cloak rows, so a raised bow tip can't pull head or chest off the body
            hips = np.nonzero(a[100:122])[1]
            bx = float(np.median(hips)) if len(hips) else float(xs.mean())
            body = np.zeros_like(a)
            lo, hi = int(bx - 14), int(bx + 16)
            body[:, lo:hi] = a[:, lo:hi]
            bys_, _ = np.nonzero(body)
            top = int(bys_.min()) if len(bys_) else int(ys.min())
            head = centroid(body, top, top + 12)
            chest = centroid(body, top + 20, top + 34)
            # bow hand: the facing-left edge, middle of the bow's height band
            band = a[:, left:left + 7]
            bys, _ = np.nonzero(band)
            bow = (left + 3.0, float(bys.mean())) if len(bys) else (left, top + 30.0)
            frames.append({
                'head': [round(head[0], 1), round(head[1], 1)],
                'chest': [round(chest[0], 1), round(chest[1], 1)] if chest else [round(head[0], 1), round(head[1] + 26, 1)],
                'bow': [round(bow[0], 1), round(bow[1], 1)],
            })
        out[state] = frames
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('zip')
    ap.add_argument('--out', default='assets/melee/v1')
    args = ap.parse_args()
    raw = open(args.zip, 'rb').read()
    sha = hashlib.sha256(raw).hexdigest()
    z = zipfile.ZipFile(io.BytesIO(raw))
    os.makedirs(args.out, exist_ok=True)
    for src, actor in ACTORS.items():
        man = json.loads(z.read(f'{src}/manifest.json'))
        atlas = Image.open(io.BytesIO(z.read(f'{src}/atlas.png'))).convert('RGBA')
        small = exact_half(atlas)
        rows, cells = {}, {}
        for state, rects in man['frame_layout']['rows'].items():
            info = man['animation']['rows'][state]
            frames = [[r['x'] // 2, r['y'] // 2] for r in rects]
            rows[state] = {'frames': frames, 'ms': info['durations_ms'], 'loop': bool(info['loop'])}
            cells[state] = [small.crop((x, y, x + 160, y + 160)) for x, y in frames]
        data = {
            'actor': actor,
            'source': {
                'zip_sha256': sha, 'character': man.get('characterId'), 'status': man.get('status'),
                'pipeline': man.get('pipeline'), 'sprite_gen_commit': man.get('sprite_gen_commit'),
                'note': 'exact 1/2 nearest of the packed atlas; frames unchanged',
            },
            'cell': 160,
            'pivot': [man['pivot']['x'] // 2, man['pivot']['y'] // 2],
            'facing': man.get('facing'),
            'rows': rows,
            'aliases': man.get('aliases') or {},
            'events': {k: v.get('proposed_impact_frame') for k, v in (man.get('events') or {}).items()},
            'bbox': {s: [bbox(c) for c in cs] for s, cs in cells.items()},
        }
        if actor == 'hero':
            data['sockets'] = hero_sockets(cells)
        else:
            data['points'] = archer_points(cells)
        small.save(os.path.join(args.out, f'{actor}.png'), optimize=True)
        with open(os.path.join(args.out, f'{actor}.json'), 'w') as f:
            json.dump(data, f, separators=(',', ':'))
        print(actor, small.size, len(rows), 'states', sum(len(r['frames']) for r in rows.values()), 'frames')
    for name in ('README.md', 'THIRD_PARTY.md', 'provenance.json'):
        try:
            with open(os.path.join(args.out, 'SOURCE-' + name), 'wb') as f:
                f.write(z.read(name))
        except KeyError:
            print('missing', name, file=sys.stderr)


if __name__ == '__main__':
    main()
