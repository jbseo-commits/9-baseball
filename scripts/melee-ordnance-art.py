"""Author common enemy projectile sprites on an integer pixel grid.

The index strip uses palette slots so the encounter's existing material hue can
be applied at runtime. No vector rasterizer, resampling, or external image input.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/melee/ordnance'
W, H = 28, 20
INK, LOW, MID, HIGH, TIP, INSET = range(1, 7)


def edge(d, points, lit, shade):
    d.polygon(points, INK)
    d.polygon(lit, MID)
    d.polygon(shade, LOW)


def missile(kind):
    im = Image.new('L', (W, H))
    d = ImageDraw.Draw(im)
    anchor = (24, 10)
    if kind in ('dart', 'spike', 'barb', 'shellSpine', 'arrow'):
        if kind == 'arrow':
            d.polygon([(1, 5), (9, 5), (13, 8), (18, 8), (18, 6), (24, 10), (19, 14),
                       (17, 12), (12, 12), (7, 15), (2, 14), (4, 10)], INK)
            d.line((7, 9, 20, 9), INSET, width=2)
            d.line((8, 10, 18, 10), MID)
            d.polygon([(3, 6), (8, 6), (12, 9), (6, 9)], HIGH)
            d.polygon([(6, 11), (11, 10), (7, 13), (3, 13)], LOW)
            d.polygon([(18, 7), (23, 10), (19, 13), (18, 11)], HIGH)
            d.line((19, 8, 23, 10), TIP)
            d.point((23, 11), INSET)
        else:
            tails = {
                'dart': [(2, 3), (8, 6), (14, 8), (24, 10), (14, 12), (7, 15), (4, 12)],
                'spike': [(3, 6), (9, 5), (12, 7), (17, 7), (25, 10), (16, 13), (5, 14)],
                'barb': [(3, 4), (10, 5), (11, 7), (17, 6), (24, 10), (15, 11), (11, 16), (9, 12), (3, 13)],
                'shellSpine': [(5, 3), (12, 5), (15, 4), (25, 10), (16, 11), (10, 15), (4, 15), (6, 10)],
            }
            d.polygon(tails[kind], INK)
            d.polygon([(5, 6), (10, 7), (16, 8), (23, 10), (14, 11), (8, 13), (6, 11)], MID)
            d.polygon([(7, 10), (15, 9), (22, 10), (14, 11), (8, 13)], LOW)
            d.line([(6, 7), (13, 8), (23, 10)], HIGH)
            d.point((23, 10), TIP)
            d.line((10, 9, 12, 10), INSET)
            if kind == 'spike':
                d.line((5, 7, 5, 12), INSET, width=2)
                d.point((5, 7), TIP)
            if kind == 'shellSpine':
                d.line([(8, 6), (9, 9), (11, 10)], HIGH)
                d.point((10, 12), HIGH)
    elif kind in ('shard', 'saltCrystal', 'seedPod', 'wax', 'clod', 'magnet'):
        shapes = {
            'shard': [(6, 7), (10, 4), (16, 5), (24, 9), (19, 13), (12, 15), (7, 12), (9, 10)],
            'saltCrystal': [(6, 9), (11, 4), (13, 6), (16, 3), (20, 6), (24, 10), (19, 15), (15, 15), (12, 17), (7, 13)],
            'seedPod': [(5, 12), (9, 7), (14, 5), (21, 6), (24, 9), (20, 12), (15, 16), (9, 15)],
            'wax': [(8, 8), (12, 4), (17, 5), (20, 6), (24, 10), (20, 14), (15, 15), (11, 17), (8, 13), (5, 12)],
            'clod': [(8, 6), (11, 4), (19, 5), (24, 9), (20, 15), (13, 16), (7, 14), (5, 11)],
            'magnet': [(6, 6), (15, 4), (23, 7), (24, 10), (20, 15), (14, 17), (7, 13), (5, 9)],
        }
        edge(d, shapes[kind], [(8, 8), (12, 6), (16, 6), (22, 9), (18, 12), (12, 14), (8, 12)],
             [(10, 11), (16, 9), (22, 9), (18, 13), (12, 14)])
        d.line([(9, 9), (13, 7), (17, 7), (21, 9)], HIGH)
        d.polygon([(11, 8), (14, 7), (15, 8), (11, 10)], TIP)
        d.point((19, 11), HIGH)
        if kind == 'saltCrystal':
            d.line([(13, 8), (16, 4), (20, 7), (18, 9), (15, 12)], TIP)
            d.line([(12, 11), (12, 14), (14, 13)], HIGH)
        elif kind == 'seedPod':
            d.line([(9, 12), (13, 10), (17, 9), (20, 8)], INSET)
            d.line([(13, 11), (15, 13), (16, 11)], HIGH)
        elif kind == 'magnet':
            d.line([(9, 8), (15, 6), (20, 8)], INSET, width=2)
            d.line([(11, 12), (15, 14), (20, 11)], HIGH, width=2)
        elif kind == 'clod':
            d.point((11, 12), INSET)
            d.point((16, 11), INSET)
            d.point((18, 13), INSET)
        elif kind == 'wax':
            d.line([(11, 9), (10, 12), (10, 14)], HIGH)
            d.point((9, 12), TIP)
    elif kind in ('hook', 'tetherHook'):
        edge(d, [(3, 8), (8, 6), (11, 8), (15, 8), (18, 5), (23, 5), (25, 7),
                 (22, 8), (19, 11), (20, 14), (24, 15), (25, 12), (27, 11),
                 (26, 16), (23, 18), (17, 17), (14, 14), (14, 12), (8, 13), (3, 12)],
             [(5, 9), (8, 8), (11, 9), (16, 9), (19, 6), (23, 6), (20, 8),
              (17, 11), (18, 14), (22, 16), (25, 14), (24, 16), (22, 17), (17, 16),
              (15, 13), (15, 11), (9, 12), (6, 11)],
             [(8, 11), (15, 10), (16, 14), (20, 16), (24, 16), (21, 17), (16, 15), (14, 12), (8, 12)])
        d.line([(10, 9), (16, 9), (19, 6), (23, 6)], HIGH)
        d.line([(18, 14), (20, 15), (23, 16), (25, 13)], HIGH)
        d.line((25, 13, 26, 11), TIP)
        d.point((7, 10), 0)
        if kind == 'tetherHook':
            d.line((11, 8, 12, 11), INSET, width=2)
            d.point((12, 9), TIP)
        anchor = (25, 10)
    elif kind in ('spark', 'ribbon', 'water', 'ink', 'ashRibbon', 'inkCloud', 'ashPan'):
        waves = {
            'spark': [(4, 3), (11, 5), (17, 4), (23, 8), (24, 10), (21, 13), (17, 14),
                      (10, 13), (5, 16), (10, 10)],
            'ribbon': [(2, 6), (8, 7), (12, 6), (18, 7), (22, 8), (25, 10), (21, 12),
                       (16, 11), (12, 14), (7, 13), (4, 15), (7, 11)],
            'water': [(4, 12), (8, 9), (12, 3), (18, 4), (22, 7), (25, 9), (24, 12),
                      (21, 15), (15, 16), (11, 14), (7, 15)],
            'ink': [(5, 7), (11, 8), (12, 5), (17, 4), (20, 6), (24, 10), (22, 13),
                    (18, 14), (14, 13), (9, 15), (6, 13), (9, 11)],
            'ashRibbon': [(2, 13), (9, 12), (12, 6), (18, 4), (23, 6), (24, 9), (21, 12),
                          (17, 11), (14, 13), (9, 16), (5, 16)],
            'inkCloud': [(4, 9), (8, 5), (12, 7), (15, 4), (20, 5), (23, 7), (24, 12),
                         (20, 15), (15, 14), (10, 16), (6, 14), (8, 11)],
            'ashPan': [(4, 4), (10, 7), (16, 9), (22, 7), (25, 4), (24, 10), (20, 14),
                       (13, 15), (8, 12)],
        }
        d.polygon(waves[kind], INK)
        d.polygon([(8, 9), (13, 7), (17, 6), (21, 7), (23, 10), (20, 12),
                   (15, 12), (10, 13)], MID)
        d.polygon([(10, 11), (15, 8), (19, 8), (22, 10), (21, 11), (17, 11), (12, 13)], LOW)
        d.line([(9, 10), (13, 8), (17, 7), (20, 8), (23, 10)], HIGH)
        d.line((19, 8, 22, 9), TIP)
        d.point((18, 11), INSET)
        d.point((10, 11), TIP)
        if kind in ('ink', 'inkCloud', 'ashRibbon'):
            d.rectangle((3, 12, 4, 13), fill=MID)
            d.point((6, 15), HIGH)
        if kind == 'water':
            d.line([(9, 9), (12, 5), (15, 4), (19, 6), (22, 9), (21, 11)], HIGH, width=2)
            d.line([(11, 13), (16, 14), (19, 13), (22, 11)], TIP)
            d.point((6, 12), TIP)
        elif kind == 'spark':
            d.line([(6, 4), (12, 8), (16, 6), (22, 10)], TIP)
            d.line([(6, 14), (12, 11), (14, 10)], HIGH)
            d.point((5, 9), TIP)
            d.point((16, 15), HIGH)
        elif kind == 'ribbon':
            d.line([(5, 12), (10, 12), (14, 9), (18, 9)], HIGH)
            d.line([(8, 7), (12, 7), (17, 8)], INSET)
        elif kind == 'inkCloud':
            d.ellipse((12, 7, 20, 13), fill=LOW)
            d.point((13, 8), HIGH)
            d.point((20, 10), HIGH)
        if kind == 'ashPan':
            d.line([(6, 6), (11, 8), (16, 10), (22, 8)], HIGH)
            d.line((14, 14, 18, 13), INSET)
    else:
        # Round ordnance is registered at the centre of mass.
        anchor = (14, 10)
        sizes = {'ball': (7, 6), 'ember': (8, 6), 'emberCage': (9, 8), 'ballast': (8, 7),
                 'woodenBall': (8, 7), 'disc': (9, 4), 'scrapPlate': (10, 5), 'brineBubble': (8, 7),
                 'hollowRing': (7, 7), 'spool': (8, 6)}
        w, h = sizes[kind]
        x, y = anchor
        box = (x-w, y-h, x+w, y+h)
        d.ellipse(box, fill=INK)
        d.ellipse((x-w+1, y-h+1, x+w-1, y+h-1), fill=LOW)
        d.ellipse((x-w+1, y-h+1, x+w-2, y+h-3), fill=MID)
        d.arc((x-w+2, y-h+2, x+w-2, y+h-3), 184, 307, fill=HIGH)
        d.line((x-3, y-h+2, x, y-h+2), TIP)
        d.point((x-w+2, y-1), HIGH)
        if kind in ('disc', 'hollowRing', 'spool'):
            dx, dy = w - 4, max(1, h - 3)
            d.ellipse((x-dx, y-dy, x+dx, y+dy), fill=0 if kind != 'disc' else INSET)
            d.point((x+dx, y+dy), HIGH)
        if kind == 'brineBubble':
            d.ellipse((x-4, y-3, x+5, y+3), fill=0)
            d.point((x-4, y-3), HIGH)
            d.point((x+4, y+2), TIP)
        if kind == 'ember':
            d.ellipse((x-3, y-3, x+4, y+2), fill=HIGH)
            d.line((x-2, y-2, x+2, y-2), TIP)
            d.point((x+3, y-1), TIP)
        if kind == 'emberCage':
            d.ellipse((x-5, y-4, x+5, y+4), fill=HIGH)
            d.line([(x-4, y+6), (x-2, y-2), (x, y-6)], INSET, width=2)
            d.line([(x+2, y+5), (x+3, y-1), (x+5, y-4)], INSET, width=2)
            d.point((x+1, y-2), TIP)
            d.point((x+1, y-1), TIP)
        if kind == 'woodenBall':
            d.arc((x-5, y-4, x+5, y+5), 30, 305, fill=INSET)
            d.arc((x-2, y-2, x+3, y+3), 30, 285, fill=HIGH)
        if kind in ('ballast', 'spool', 'scrapPlate'):
            d.line((x-4, y+1, x-2, y+1), INSET)
            d.line((x+2, y+1, x+4, y+1), HIGH)
        if kind == 'ball':
            d.line([(x-2, y-1), (x+1, y-4), (x+3, y-2), (x+1, y)], HIGH)
            d.point((x-2, y-1), TIP)
    bx = im.getbbox()
    if anchor != (14, 10):
        nose = bx[2] - 1
        lit = (y for y in range(bx[1], bx[3]) if im.getpixel((nose, y)))
        anchor = (nose, min(lit, key=lambda y: abs(y - anchor[1])))
    crop = im.crop(bx)
    rows = [''.join(str(crop.getpixel((x, y))) for x in range(crop.width)) for y in range(crop.height)]
    return [anchor[0] - bx[0], anchor[1] - bx[1], rows]


def main():
    names = ('arrow shard dart ember ball hook disc barb spike spark ribbon water ink ballast woodenBall '
             'emberCage ashPan brineBubble saltCrystal shellSpine magnet clod hollowRing spool seedPod '
             'tetherHook inkCloud ashRibbon wax scrapPlate').split()
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'cels.json').write_text(json.dumps({key: missile(key) for key in names}, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
