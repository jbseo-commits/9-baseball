"""Paint the expedition choice atlas directly on 64 × 48 pixel tiles."""
from pathlib import Path
from random import Random
import json
import math

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/melee/deck-choice'
W, H, COLS = 64, 48, 7
INK = '#14111b'
METAL = ('#282536', '#4b4b61', '#7b8797', '#b1c0c4', '#ece4cb')
LEATHER = ('#342131', '#643847', '#90514e')
PALETTES = {
    'brass': ('#252132', '#6a494b', '#b77d59', '#ecc788', '#fff0cf'),
    'ember': ('#281b25', '#6b3040', '#b3484a', '#f48a63', '#ffe1a1'),
    'ice': ('#182a36', '#315064', '#56899e', '#a4d4d5', '#eaf4de'),
    'veil': ('#241e34', '#4b365e', '#815784', '#bd8fba', '#f4d1e0'),
    'thorn': ('#202b2a', '#41563f', '#78865a', '#b7c183', '#f3dfb4'),
}
# Each pair has distinct staging and an original weapon motif for its actual card effect.
CARDS = {
    'laneProbe': ('point', 'brass', 'sword'), 'advanceWedge': ('rush', 'ember', 'sword'),
    'foldedRow': ('fold', 'ice', 'shaft'), 'pivotStep': ('turn', 'veil', 'knife'),
    'overlapBrace': ('interlock', 'ice', 'shield'), 'sleeveSeal': ('seal', 'brass', 'shield'),
    'crossCut': ('counter', 'ember', 'sword'), 'lastWord': ('counter', 'brass', 'knife'),
    'redFlank': ('point', 'ember', 'sword'), 'redPursuit': ('rush', 'brass', 'sword'),
    'ironMark': ('pin', 'ice', 'sword'), 'ironSting': ('thrust', 'veil', 'sword'),
    'kilnBank': ('seal', 'ember', 'axe'), 'cinderHammer': ('fall', 'brass', 'axe'),
    'ashCatch': ('brace', 'brass', 'axe'), 'haftWeave': ('fold', 'ember', 'axe'),
    'ribbedWall': ('brace', 'ice', 'shield'), 'whiteGate': ('seal', 'ice', 'shield'),
    'marshalGuard': ('point', 'ice', 'shield'), 'marshalRush': ('rush', 'ice', 'shield'),
    'threadBind': ('pin', 'veil', 'knife'), 'threadPivot': ('turn', 'ice', 'knife'),
    'shadowMark': ('echo', 'veil', 'knife'), 'shadowFury': ('counter', 'veil', 'knife'),
    'rootCross': ('brace', 'thorn', 'hook'), 'lowReap': ('fall', 'thorn', 'hook'),
    'latchCenter': ('pin', 'thorn', 'hook'), 'hingeRing': ('fold', 'thorn', 'hook'),
}


def weapon(draw, hand, tip, kind, accent):
    # Local x follows the weapon, local y crosses its face.
    dx, dy = tip[0] - hand[0], tip[1] - hand[1]
    length = math.hypot(dx, dy)
    u, v = dx / length, dy / length

    def shape(points, fill):
        draw.polygon([(round(hand[0] + x*u - y*v), round(hand[1] + x*v + y*u))
                      for x, y in points], fill)

    if kind == 'shield':
        shape([(-14, -10), (-2, -15), (15, -13), (19, -5), (19, 4),
               (10, 12), (-2, 15), (-14, 10), (-17, 0)], INK)
        shape([(-13, -9), (-2, -13), (14, -11), (17, -5), (17, 4),
               (9, 11), (-2, 13), (-13, 8), (-15, 0)], METAL[2])
        shape([(-11, -7), (-2, -10), (12, -8), (15, -2), (14, 5),
               (7, 8), (-2, 11), (-11, 7)], METAL[1])
        shape([(-12, -7), (-1, -11), (13, -10), (16, -6), (10, -7),
               (-3, -8), (-11, -4)], METAL[4])
        shape([(-11, 0), (2, -7), (12, -3), (10, 1), (3, 7), (-3, 7)], METAL[0])
        shape([(-8, -1), (1, -6), (8, -3), (2, 4), (-4, 4)], accent[2])
        shape([(-7, -1), (1, -5), (6, -3), (1, -1), (-4, 2)], accent[4])
        for x, y in [(-10, -6), (9, -8), (13, 4), (-5, 8), (-10, 5)]:
            shape([(x, y), (x+1, y), (x, y+1)], accent[3])
        return

    long = kind in ('axe', 'hook', 'shaft')
    shape([(-9, -2), (length, -2), (length + 1, 1), (-9, 3), (-11, 0)], INK)
    shape([(-8, -1), (length, -1), (length, 1), (-8, 2)], LEATHER[2])
    if long:
        for start in (-6, -2, 3, 13, round(length) - 5):
            shape([(start, -2), (start + 2, -2), (start + 2, 1), (start, 2)], METAL[2])
        if kind == 'shaft':
            shape([(length-5, -3), (length, -3), (length+1, -1), (length, 2), (length-5, 2)], METAL[2])
            shape([(length-4, -2), (length, -2), (length, -1), (length-4, 0)], METAL[4])
            return
        head = ([(15, -3), (23, -13), (30, -15), (35, -12), (35, -7), (30, -1), (20, 2)]
                if kind == 'axe' else
                [(15, 0), (23, -12), (33, -14), (41, -11), (45, -7), (43, -2), (37, -1),
                 (41, -5), (35, -7), (28, -6), (23, 2)])
        shape(head, INK)
        shape([(x - 1 if x > 28 else x + 1, y + 1 if y < -4 else y - 1) for x, y in head], METAL[2])
        shape([(18, -3), (24, -10), (33, -12), (37, -9), (29, -9), (22, -3)], METAL[4])
        shape([(20, -2), (25, -7), (32, -8), (28, -5), (24, -2)], METAL[1])
        return

    edge = -5 if kind == 'sword' else -4
    shape([(3, -3), (length-10, edge-1), (length, edge-4), (length-4, 1),
           (length-12, 4), (3, 4)], INK)
    shape([(4, -2), (length-10, edge), (length-2, edge-3), (length-7, 0),
           (length-12, 3), (4, 3)], METAL[2])
    shape([(4, -1), (length-10, edge), (length-2, edge-3), (length-11, -2), (6, 1)], METAL[4])
    shape([(7, 1), (length-12, -1), (length-16, 1), (7, 2)], METAL[1])
    shape([(1, -5), (4, -4), (4, 6), (2, 8), (0, 5)], '#3e2d37')
    shape([(1, -5), (3, -4), (3, 4), (2, 6)], '#bd915e')
    for start in (-8, -5, -2):
        shape([(start, -2), (start+1, -1), (start+1, 1), (start, 2)], LEATHER[0])


def tile(stage, palette, kind):
    colors = PALETTES[palette]
    image = Image.new('RGB', (W, H), '#14121e')
    d = ImageDraw.Draw(image)
    rng = Random(stage + palette)
    # Stepped wall planes, warm rim lights and damp stones are drawn at output size.
    d.polygon([(0, 7), (19, 6), (26, 0), (52, 0), (63, 14), (63, 47), (0, 47)], '#191724')
    d.polygon([(7, 17), (19, 9), (31, 6), (45, 8), (57, 18), (61, 34), (48, 39),
               (10, 39), (3, 31)], colors[0])
    for y in (7, 15, 23, 32, 43):
        for x in range(-8 + y % 3 * 4, 64, 13):
            d.line((x, y, x + rng.randrange(5, 12), y), '#201d2a')
            d.line((x, y, x - 2, y + 4), '#201c27')
    d.line((3, 38, 24, 36, 58, 38), colors[0])
    for _ in range(45):
        x, y = rng.randrange(2, 62), rng.randrange(3, 46)
        d.point((x, y), rng.choice(('#272332', '#211e2b', colors[0])))

    def arc(box, start, end):
        d.arc(box, start, end, fill=colors[1], width=3)
        d.arc(box, start + 6, end - 5, fill=colors[2], width=1)

    def ray(coords, width=2):
        d.line(coords, colors[1], width=width + 2)
        d.line(coords, colors[2], width=width)

    def spark(x, y, size=4):
        d.polygon([(x-size-1, y), (x-1, y-1), (x, y-size-2), (x+1, y-1),
                   (x+size+1, y), (x+1, y+1), (x, y+size), (x-1, y+1)], colors[2])
        d.line((x-2, y, x+2, y), colors[4])
        d.line((x, y-2, x, y+1), colors[4])

    # The motion paths and props establish what each card does before reading the rules.
    if stage in ('point', 'thrust', 'pin'):
        x, y = (48, 17) if stage != 'pin' else (43, 23)
        d.ellipse((x-9, y-9, x+9, y+9), outline=colors[1])
        d.ellipse((x-5, y-5, x+5, y+5), outline=colors[2])
        ray([(4, 34), (30, 24), (x, y)])
        if stage == 'thrust':
            ray([(10, 39), (37, 25), (56, 16)], 1)
        weapon(d, (13, 34), (x, y + 4), kind, colors)
    elif stage in ('rush', 'fall'):
        x, y = (48, 14) if stage == 'rush' else (45, 36)
        for i in range(4):
            if stage == 'rush':
                ray([(2+i*4, 33-i*6), (19+i*5, 30-i*6), (32+i*3, 22-i*4)], 1)
            else:
                ray([(15+i*5, 2), (22+i*5, 18), (x-i*2, y-4)], 1)
        weapon(d, (19, 35) if stage == 'rush' else (19, 13), (51, 18) if stage == 'rush' else (44, 39), kind, colors)
        if stage == 'fall':
            d.line([(35,39),(27,44),(18,45),(13,47)], colors[3])
            d.line([(48,38),(51,42),(60,42)], colors[2])
    elif stage in ('fold', 'turn', 'echo'):
        x, y = (44, 17) if stage == 'fold' else (44, 28)
        arc((5, 6, 58, 42), 25, 325)
        arc((9, 8, 55, 37), 185, 370)
        if stage == 'echo':
            d.polygon([(9,39),(18,25),(32,17),(36,11),(39,11),(37,20),(24,28),(16,42)], colors[2])
            d.line([(7,41),(18,27),(35,14)], colors[3])
        weapon(d, (16, 31 if stage == 'fold' else 35), (51, 21 if stage == 'fold' else 13), kind, colors)
    elif stage in ('brace', 'seal', 'interlock'):
        x, y = (46, 17) if stage == 'brace' else (46, 28)
        for i in range(3):
            ray([(51+i*3, 9+i*8), (37+i*3, 18+i*7)], 1)
        if stage == 'brace' and kind == 'shield':
            weapon(d, (20, 26), (30, 19), kind, colors)
        if stage == 'interlock':
            weapon(d, (21, 16), (18, 28), kind, colors)
            d.arc((12, 8, 51, 42), 60, 320, colors[3], width=1)
        if kind == 'shield' and stage == 'seal':
            for j in range(3):
                d.line((10+j*2, 32+j*3, 45-j*2, 32+j*3), colors[2], width=2)
        weapon(d, (30, 28) if kind == 'shield' else (12, 34), (42, 19) if kind == 'shield' else (52, 13), kind, colors)
    else:
        x, y = 34, 24
        arc((6, 8, 59, 39), 199, 382)
        weapon(d, (46, 40), (15, 7), kind, colors)
        weapon(d, (16, 37), (51, 10), kind, colors)

    spark(x, y)
    for i in range(15):
        xx, yy = x + rng.randrange(-21, 13), y + rng.randrange(-16, 17)
        if 3 < xx < 61 and 2 < yy < 44:
            d.line((xx, yy, xx - i % 3, yy + i % 2), colors[2 + i % 2])
    d.line((2, 2, 12, 2), '#524050')
    d.line((2, 3, 2, 9), '#524050')
    d.line((51, 45, 61, 45, 61, 39), '#41303b')
    return image


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = math.ceil(len(CARDS) / COLS)
    atlas = Image.new('RGB', (W * COLS, H * rows))
    cells = {}
    for i, (kind, design) in enumerate(CARDS.items()):
        x, y = i % COLS, i // COLS
        atlas.paste(tile(*design), (x * W, y * H))
        cells[kind] = [x, y]
    atlas.save(OUT / 'tiles.webp', lossless=True, method=6)
    data = {'cell': [W, H], 'columns': COLS, 'rows': rows, 'cards': cells}
    (OUT / 'manifest.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
