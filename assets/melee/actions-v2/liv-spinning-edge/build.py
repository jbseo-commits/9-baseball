"""Draw Liv's Spinning Edge transitions on the approved pixel grid."""
import argparse
import hashlib
from math import atan2, cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '609bab79e7b0621b200c7e673001494ed657278a3b44b00c66f877ef5ce4a41b'


def cut(cel, points):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    selected = Image.new('RGBA', cel.size)
    selected.paste(cel, mask=mask)
    return selected


def paint(cel, layers):
    pen = ImageDraw.Draw(cel)
    for tone, outline in layers:
        pen.polygon(outline, fill=tone)


def normalize(cel):
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == (11, 6, 11, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return cel


def coat(contact, lift, toe_shift):
    leg = cut(contact, [
        (15,121),(44,95),(59,87),(66,91),(71,97),(83,102),
        (103,117),(106,144),(14,144),
    ])
    result = Image.new('RGBA', leg.size)
    # Pull the coat above the bent front leg. Inverse sampling keeps every
    # integer row filled while the boot soles remain on the existing floor.
    for y in range(88 - lift, 144):
        source_y = round((55 * y + 143 * lift) / (55 + lift))
        dx = round(toe_shift * (source_y - 88) / 55)
        result.paste(leg.crop((0, source_y, CELL, source_y+1)), (dx, y))
    return result


def body(contact):
    return cut(contact, [
        (38,91),(53,72),(74,54),(98,55),(100,77),
        (91,81),(86,85),(79,86),(78,91),(70,95),(54,92),
    ])


def hand(cel, x, y, near):
    def around(points):
        return [(x+a, y+b) for a, b in points]

    paint(cel, [
        (INK, around([(-5,-2),(-3,-5),(2,-5),(4,-3),(5,1),(2,4),(-3,4),(-5,1)])),
        ('#a87258', around([(-4,-2),(-2,-4),(2,-4),(3,-2),(4,1),(2,3),(-3,3)])),
        ('#eeb186' if near else '#d29f8d', around([(-3,-2),(-1,-4),(2,-3),(3,0),(1,2),(-2,2)])),
        ('#f7c9a6' if near else '#c29275', around([(-2,-3),(1,-3),(2,-2),(0,0),(-2,-1)])),
    ])


def glaive(cel, ready, butt, degrees):
    angle = radians(degrees)
    ux, uy = cos(angle), sin(angle)

    def along(run, cross=0):
        return (round(butt[0]+ux*run-uy*cross), round(butt[1]+uy*run+ux*cross))

    pen = ImageDraw.Draw(cel)

    def band(first, last, fore, aft, tone):
        pen.polygon([along(first,fore),along(last,fore),along(last,aft),along(first,aft)], fill=tone)

    # The same 96-pixel shaft rotates about the hands as a single object.
    band(-1, 97, -2.3, 2.3, INK)
    band(0, 96, -1.3, 1.3, '#4e3234')
    band(1, 95, -.85, .1, '#7f5758')
    for start, width in [(1, 2), (9, 2), (82, 4), (92, 4)]:
        band(start, start+width, -2, 2, '#332125')
        band(start, start+width, -.85, 0, '#b48b87')
    pen.point(along(2, -.9), fill='#d6ae9c')

    head = ready.crop((109, 53, 128, 68))
    turn = angle - atan2(-52, 72)
    c, s = cos(turn), sin(turn)
    x, y = along(96)
    blade = head.transform(cel.size, Image.Transform.AFFINE, (
        c, s, 2-c*x-s*y,
        -s, c, 8+s*x-c*y,
    ), resample=Image.Resampling.NEAREST)
    cel.alpha_composite(blade)
    hand(cel, *along(36), near=True)
    hand(cel, *along(61), near=False)


def turn_on_front_foot(contact, ready):
    cel = coat(contact, lift=5, toe_shift=6)
    cel.alpha_composite(body(contact), (-2, -5))
    paint(cel, [
        (INK, [(63,79),(70,81),(73,88),(70,94),(64,98),(55,97),(52,93),(55,86)]),
        ('#584040', [(63,80),(69,82),(71,88),(68,93),(64,96),(56,96),(54,93),(57,87)]),
        ('#7f5758', [(63,82),(67,82),(69,85),(67,89),(62,90),(58,93),(57,90),(59,86)]),
        ('#a88d5b', [(57,93),(62,93),(66,91),(68,91),(66,94),(62,95),(57,94)]),
        (INK, [(76,70),(81,69),(86,72),(87,76),(84,80),(80,82),(75,80),
               (70,78),(69,74),(72,71)]),
        ('#422b30', [(76,72),(81,71),(84,73),(85,76),(83,79),(80,80),(75,78),(72,77),(71,74)]),
        ('#85695d', [(75,72),(80,72),(83,73),(81,76),(77,76),(73,77),(72,75)]),
        ('#c79c91', [(74,73),(77,72),(79,73),(77,75),(74,75)]),
        (INK, [(61,74),(67,74),(70,77),(68,81),(63,86),(60,90),(65,93),
               (70,94),(73,97),(72,101),(67,103),(61,100),(56,96),(54,91),
               (56,85),(57,80)]),
        ('#422b30', [(61,76),(67,75),(68,77),(66,81),(62,85),(58,90),(59,93),
                     (64,95),(69,95),(71,97),(70,101),(67,101),(61,98),(57,95),(56,91),(58,85)]),
        ('#664744', [(59,80),(63,77),(66,77),(65,80),(62,83),(59,87),(57,89),(58,84)]),
        ('#98786d', [(59,92),(63,94),(67,95),(68,98),(65,99),(61,97),(58,95)]),
        ('#b48b87', [(61,94),(64,95),(67,96),(66,97),(62,96)]),
    ])
    glaive(cel, ready, (56,132), -73)
    return cel


def draw_back_the_hook(contact, ready):
    cel = coat(contact, lift=9, toe_shift=9)
    cel.alpha_composite(body(contact), (-4, -9))
    paint(cel, [
        (INK, [(63,75),(70,76),(75,82),(72,86),(69,90),(62,92),(54,91),
               (51,87),(54,80),(58,76)]),
        ('#584040', [(62,76),(69,77),(73,82),(71,86),(68,89),(62,91),(55,90),(53,87),(55,81)]),
        ('#7f5758', [(62,78),(66,78),(70,81),(67,84),(62,85),(58,88),(55,86),(57,82)]),
        ('#a88d5b', [(55,88),(60,88),(65,86),(68,86),(65,89),(60,90),(55,89)]),
        (INK, [(74,69),(81,70),(85,74),(88,79),(93,83),(99,88),(101,93),
               (98,98),(94,98),(89,94),(83,90),(78,85),(73,80),(72,75)]),
        ('#422b30', [(75,70),(80,71),(84,75),(87,80),(92,84),(97,89),(99,93),
                     (97,96),(94,96),(89,92),(83,89),(79,84),(74,79),(74,75)]),
        ('#664744', [(75,72),(80,73),(83,76),(86,81),(91,85),(90,88),(86,87),(80,83),(76,78)]),
        ('#98786d', [(86,86),(90,86),(94,89),(97,92),(96,94),(92,92),(88,90)]),
        ('#c79c91', [(92,89),(94,89),(97,92),(96,93),(93,92)]),
        (INK, [(59,72),(64,73),(67,78),(65,83),(61,87),(61,92),(65,96),(70,96),
               (75,99),(76,103),(72,107),(66,106),(61,103),(56,99),(53,93),(53,86),(55,78)]),
        ('#422b30', [(59,74),(64,75),(65,79),(63,83),(59,88),(59,93),(64,98),(70,98),
                     (73,100),(74,103),(71,105),(66,104),(61,101),(58,98),(55,93),(55,87),(57,80)]),
        ('#664744', [(58,78),(61,76),(64,77),(63,81),(60,84),(57,89),(56,88),(57,82)]),
        ('#98786d', [(58,94),(61,97),(65,99),(69,100),(69,102),(66,102),(61,100),(58,97)]),
        ('#c79c91', [(61,98),(65,99),(68,100),(66,101),(63,100)]),
    ])
    glaive(cel, ready, (38,112), -18)
    return cel


def build(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Liv mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, settle = [
        normalize(original.crop((x, 0, x+CELL, CELL)))
        for x in range(0, 4*CELL, CELL)
    ]
    joins = turn_on_front_foot(contact, ready), draw_back_the_hook(contact, ready)
    atlas = Image.new('RGBA', (4*CELL, 3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(joins):
        atlas.paste(cel, (i*CELL, 2*CELL))
    atlas.save(output/'liv-spinning-edge.webp', lossless=True, exact=True, method=6, quality=100)
    strip = Image.new('RGB', (6*CELL, CELL), KEY)
    for i, cel in enumerate((ready, load, joins[0], contact, joins[1], settle)):
        strip.paste(cel, (i*CELL, 0), cel)
    strip.save(output/'spinning-edge.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    build(args.source, args.output)
