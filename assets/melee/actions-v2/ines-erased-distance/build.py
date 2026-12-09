"""Draw the two Erased Distance transitions on the original Ines grid."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '1fe389521c0dd011ab26e6e334d68fe56485a6b9a8d8ec7bcca8e6d2221cb6ee'


def cut(cel, points):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    part = Image.new('RGBA', cel.size)
    part.paste(cel, mask=mask)
    return part


def paint(cel, layers):
    pen = ImageDraw.Draw(cel)
    for tone, outline in layers:
        pen.polygon(outline, fill=tone)


def normalize_ink(cel):
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == (10, 3, 7, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return cel


def torso(contact):
    # Keep the braids, collar, face and belt. The two arms are posed separately.
    return cut(contact, [
        (55,60),(116,60),(117,86),(108,92),(105,98),(100,103),
        (96,111),(92,116),(88,120),(78,119),(69,115),(67,109),
        (77,103),(79,97),(75,91),(68,87),(57,88),
    ])


def footwork(contact, back_shift, front_shift, hip_lift):
    lower = cut(contact, [
        (21,123),(57,114),(65,105),(82,104),(96,105),(108,111),
        (118,122),(139,140),(139,144),(21,144),
    ])
    result = Image.new('RGBA', lower.size)
    src, dst = lower.load(), result.load()
    # Sample the destination grid. Pushing source rows outward would leave
    # empty scanlines where an integer displacement steps up by one pixel.
    for y in range(104 - hip_lift, 144):
        source_y = round((39 * y + 143 * hip_lift) / (39 + hip_lift))
        ground_weight = .25 + .75 * (source_y - 104) / 39
        for x in range(16, 144):
            horizontal = (1 - back_shift * ground_weight / 63
                          if x < 84 else 1 + front_shift * ground_weight / 55)
            source_x = round(84 + (x - 84) / horizontal)
            if 0 <= source_x < CELL:
                dst[x, y] = src[source_x, source_y]
    return result


def dirk(cel, hand, angle):
    x, y = hand
    c, s = cos(radians(angle)), sin(radians(angle))

    def around(coords):
        return [(round(x + c*a - s*b), round(y + s*a + c*b)) for a, b in coords]

    paint(cel, [
        (INK, around([(3,-2),(10,-2),(17,-3),(22,-4),(21,-1),(18,2),(10,3),(3,3)])),
        ('#a3817f', around([(5,0),(11,0),(16,-1),(21,-3),(19,0),(15,2),(6,2)])),
        ('#cbc1c1', around([(5,-1),(11,-1),(17,-2),(21,-3),(18,-1),(15,0),(6,1)])),
        ('#f4f3f0', around([(8,-1),(14,-1),(18,-2),(21,-3),(18,0),(14,0),(8,0)])),
        (INK, around([(-5,-2),(2,-2),(3,-4),(5,-4),(6,3),(4,5),(2,3),(-5,2)])),
        ('#5a3627', around([(-4,-1),(3,-1),(3,1),(-4,1)])),
        ('#b36953', around([(3,-3),(4,-3),(5,2),(4,3)])),
        (INK, [(x-4,y-2),(x-2,y-4),(x+2,y-3),(x+4,y-1),
               (x+4,y+2),(x+1,y+4),(x-3,y+3)]),
        ('#774037', [(x-3,y-2),(x-1,y-3),(x+2,y-2),(x+3,y+1),(x+1,y+3),(x-2,y+2)]),
        ('#b36953', [(x-2,y-2),(x,y-3),(x+2,y-1),(x+1,y+1),(x-2,y+1)]),
        ('#df8c6a', [(x-2,y-2),(x,y-2),(x+1,y-1),(x-1,y)]),
    ])


def enter_low(contact, upper):
    # The rear boot stays in the old lane while the leading knee closes in.
    cel = footwork(contact, back_shift=3, front_shift=-11, hip_lift=-1)
    cel.alpha_composite(upper, (-7, 3))
    paint(cel, [
        (INK, [(94,94),(98,91),(103,92),(106,97),(110,97),(114,94),(118,94),
               (120,98),(117,103),(111,105),(105,104),(100,103),(96,100)]),
        ('#59363a', [(95,94),(99,93),(102,94),(104,98),(110,99),(114,96),(117,96),
                     (118,98),(116,101),(111,103),(106,102),(101,102),(97,99)]),
        ('#774037', [(100,95),(102,96),(105,100),(109,101),(113,98),(115,98),
                     (114,101),(110,102),(105,101),(102,101)]),
        ('#b36953', [(110,99),(113,97),(115,97),(115,99),(111,101),(109,101)]),
        (INK, [(80,87),(84,89),(83,94),(79,97),(73,99),(71,103),(67,108),
               (63,110),(60,108),(61,104),(64,99),(66,95),(72,91),(77,89)]),
        ('#633b3a', [(79,89),(82,90),(81,93),(77,96),(72,98),(69,103),(66,107),
                     (63,108),(62,107),(63,104),(65,100),(68,96),(73,93)]),
        ('#b36953', [(76,91),(79,90),(80,91),(77,94),(73,96),(70,97),(68,97),(71,94)]),
        ('#df8c6a', [(75,92),(78,91),(77,93),(74,94),(72,94)]),
        ('#4c2d26', [(64,103),(67,101),(70,101),(68,105),(64,108),(63,107)]),
        ('#c78d7f', [(65,103),(67,102),(68,103),(66,105),(64,106)]),
    ])
    dirk(cel, (116, 98), -8)
    dirk(cel, (63, 106), 147)
    return cel


def draw_the_blades_in(contact, upper):
    # Keep one blade across the waist and lift the other ahead of the face.
    # The knee stays visibly bent before the approved stand.
    cel = footwork(contact, back_shift=12, front_shift=-10, hip_lift=5)
    cel.alpha_composite(upper, (-2, -7))
    paint(cel, [
        (INK, [(96,86),(101,85),(106,88),(109,90),(112,88),(115,89),
               (117,93),(114,97),(110,98),(105,96),(101,93),(98,92)]),
        ('#59363a', [(98,87),(101,86),(105,88),(109,92),(112,90),(114,90),
                     (115,93),(113,96),(110,96),(106,94),(102,92),(99,91)]),
        ('#774037', [(101,88),(104,89),(107,92),(110,93),(113,91),(113,93),
                     (111,95),(107,94),(104,92)]),
        ('#b36953', [(109,92),(112,91),(114,92),(113,94),(110,94)]),
        (INK, [(82,80),(87,82),(87,86),(83,90),(78,95),(79,97),(83,98),
               (87,97),(91,99),(91,103),(87,106),(82,106),(78,104),(74,102),
               (72,98),(73,93),(77,87)]),
        ('#633b3a', [(82,81),(86,82),(86,85),(82,89),(77,94),(76,98),(79,101),
                     (83,100),(87,99),(89,100),(89,103),(86,104),(81,104),(77,103),
                     (74,100),(74,97),(75,93),(78,88)]),
        ('#b36953', [(82,83),(84,82),(85,84),(82,88),(79,91),(77,92),(78,88)]),
        ('#df8c6a', [(81,84),(84,83),(82,86),(80,88),(79,88)]),
        ('#4c2d26', [(80,100),(85,99),(88,100),(88,103),(84,104),(80,103)]),
        ('#c78d7f', [(81,100),(85,99),(86,101),(83,102),(81,102)]),
    ])
    dirk(cel, (113, 92), -54)
    dirk(cel, (87, 102), -8)
    return cel


def build(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Ines mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, settle = [
        normalize_ink(original.crop((x, CELL, x + CELL, 2 * CELL)))
        for x in range(0, 4 * CELL, CELL)
    ]
    upper = torso(contact)
    joins = enter_low(contact, upper), draw_the_blades_in(contact, upper)
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    for i, cel in enumerate(joins):
        atlas.paste(cel, (i * CELL, 2 * CELL))
    atlas.save(output / 'ines-erased-distance.webp', lossless=True, exact=True, method=6, quality=100)

    strip = Image.new('RGB', (6 * CELL, CELL), KEY)
    for i, cel in enumerate((ready, load, joins[0], contact, joins[1], settle)):
        strip.paste(cel, (i * CELL, 0), cel)
    strip.save(output / 'erased-distance.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    build(args.source, args.output)
