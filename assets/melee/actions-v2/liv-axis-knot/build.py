"""Author Liv's two in-betweens on the 160-pixel grid and pack the approved cels."""
import argparse
from math import cos, hypot, sin, atan2
from pathlib import Path
from PIL import Image, ImageDraw

INK = '#1a1218'
OLD_INK = (11, 6, 11, 255)
INK_PIXEL = (26, 18, 24, 255)
SIZE = 160
KEY = '#ff00ff'

def close_ink(cel):
    pixels = cel.load()
    for y in range(cel.height):
        for x in range(cel.width):
            if pixels[x, y] == OLD_INK:
                pixels[x, y] = INK_PIXEL
    return cel

def panel(draw, layers):
    for tone, outline in layers:
        draw.polygon(outline, fill=tone)

def shaft(image, butt, collar):
    # Profile comes from the approved blade. Only its angle changes.
    draw = ImageDraw.Draw(image)
    dx, dy = collar[0] - butt[0], collar[1] - butt[1]
    run = hypot(dx, dy)
    xdir, ydir = dx / run, dy / run
    def point(along, side):
        return (round(butt[0] + xdir * along - ydir * side),
                round(butt[1] + ydir * along + xdir * side))
    def slat(start, end, low, high, colour):
        draw.polygon([point(start, low), point(end, low), point(end, high), point(start, high)], fill=colour)
    slat(-1, run + 2, -2.4, 2.4, INK)
    slat(0, run, -1.3, 1.4, '#4e3234')
    slat(1, run, -0.8, 0.1, '#7f5758')
    for start, width in [(1, 3), (10, 2), (run - 14, 3), (run - 6, 3)]:
        slat(start, start + width, -2, 2, '#332125')
        slat(start, start + width, -.9, .1, '#b48b87')
    draw.point(point(2, -.9), fill='#d6ae9c')
    return point

def head(image, approved, collar, butt):
    part = approved.crop((84, 22, 107, 46))
    # Inverse of the rigid rotation about the original socket [88,44].
    angle = atan2(collar[1] - butt[1], collar[0] - butt[0])
    ux, uy = cos(angle), sin(angle)
    x, y = collar
    transformed = part.transform((SIZE, SIZE), Image.Transform.AFFINE, (
        -uy, ux, 4 + uy * x - ux * y,
        -ux, -uy, 22 + ux * x + uy * y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(transformed)

def fist(draw, x, y, rising):
    def shifted(points):
        return [(x + i, y + j) for i, j in points]
    panel(draw, [
        (INK, shifted([(-5,-2),(-3,-5),(2,-5),(4,-3),(4,2),(2,4),(-3,4),(-5,1)])),
        ('#a87258', shifted([(-4,-2),(-2,-4),(2,-4),(3,-2),(3,2),(1,3),(-3,2)])),
        ('#eeb186', shifted([(-3,-2),(-1,-4),(2,-3),(2,1),(1,2),(-2,2)])),
        ('#f7c9a6', shifted([(-2,-3),(1,-3),(2,-2),(0,0),(-2,-1)])),
    ])
    if rising:
        draw.line(shifted([(2,-2),(2,0),(1,1)]), fill='#d79675')
    else:
        draw.line(shifted([(-2,0),(0,1),(2,1)]), fill='#c29275')

def body(ready, contact, offset):
    # Keep approved head, braid, jacket and boot clusters. Treat the two arms as
    # separately redrawn pieces so that neither original grip can survive.
    top = ready.crop((0, 0, 84, 94))
    eraser = ImageDraw.Draw(top)
    eraser.polygon([(81,24),(83,24),(83,93),(70,93),(69,89),(64,82),(65,76),(70,78),(74,83),(80,84)], fill=(0,0,0,0))
    cel = Image.new('RGBA', (SIZE, SIZE))
    coat = contact.crop((0, 93, SIZE, SIZE))
    # The previous contact's butt passes below the seam at the left edge.
    ImageDraw.Draw(coat).rectangle((0, 0, 44, 6), fill=(0, 0, 0, 0))
    cel.alpha_composite(coat, (0, 93))
    cel.alpha_composite(top, offset)
    return cel

def commit(ready, contact):
    cel = body(ready, contact, (1, 1))
    draw = ImageDraw.Draw(cel)
    panel(draw, [
        (INK, [(79,64),(85,67),(88,72),(88,79),(95,84),(96,88),(92,92),(85,91),(77,84),(75,76)]),
        ('#332125', [(80,66),(84,68),(86,72),(86,80),(93,85),(93,88),(90,90),(85,88),(79,82),(77,76)]),
        ('#664744', [(81,67),(84,70),(84,79),(88,83),(86,86),(81,82),(79,76)]),
        ('#8c6769', [(82,72),(84,75),(84,79),(89,83),(88,84),(83,81)]),
        ('#94695d', [(90,84),(93,86),(92,88),(89,86)]),
        (INK, [(62,62),(69,63),(74,67),(74,73),(70,77),(67,81),(66,87),(65,94),(61,98),(53,96),(52,91),(54,84),(54,77),(55,69)]),
        ('#422b30', [(62,63),(69,65),(72,68),(71,73),(67,76),(65,82),(64,91),(61,96),(55,95),(54,91),(56,85),(56,77),(57,70)]),
        ('#664744', [(61,66),(67,65),(70,69),(68,72),(63,74),(62,79),(61,85),(57,88),(56,84),(57,75)]),
        ('#7f5758', [(61,66),(65,66),(68,68),(66,70),(61,71),(59,75),(58,73)]),
        ('#996c6d', [(61,67),(65,66),(66,68),(62,69),(59,72),(59,70)]),
        ('#98786d', [(59,68),(62,66),(65,66),(64,67),(61,68),(59,71)]),
        ('#755253', [(56,84),(62,84),(63,87),(61,92),(55,91)]),
        ('#94695d', [(56,91),(61,92),(61,94),(56,94)]),
    ])
    draw.line([(56,80),(61,79),(63,80)], fill='#332125')
    draw.line([(57,81),(60,80),(62,81)], fill='#8c6769')
    draw.line([(57,87),(59,86),(63,86)], fill='#a88d5b')
    draw.line([(87,86),(88,87),(91,86)], fill='#98786d')
    butt, collar = (29, 96), (124, 83)
    point = shaft(cel, butt, collar)
    head(cel, ready, collar, butt)
    draw = ImageDraw.Draw(cel)
    fist(draw, *point(30, 0), False)
    fist(draw, *point(64, 0), False)
    return cel

def recover(ready, contact):
    cel = body(ready, contact, (0, 0))
    draw = ImageDraw.Draw(cel)
    panel(draw, [
        (INK, [(76,64),(82,65),(88,70),(94,69),(100,70),(101,75),(99,80),(91,82),(84,80),(78,77),(75,72)]),
        ('#332125', [(77,65),(81,66),(87,72),(95,71),(99,72),(99,76),(96,79),(90,80),(85,78),(79,76),(77,71)]),
        ('#664744', [(78,66),(80,66),(86,73),(94,73),(94,77),(89,78),(85,76),(80,74)]),
        ('#8c6769', [(86,73),(91,72),(95,73),(94,75),(89,75)]),
        ('#a87258', [(94,72),(98,72),(98,76),(95,78),(93,76)]),
        (INK, [(61,62),(69,63),(72,67),(71,74),(67,79),(66,87),(69,92),(75,95),(81,98),(83,102),(81,107),(76,108),(70,104),(64,103),(58,99),(55,94),(53,88),(54,78),(55,70)]),
        ('#422b30', [(61,63),(68,65),(70,68),(69,73),(65,78),(64,88),(67,94),(73,97),(79,99),(80,104),(76,106),(71,102),(65,101),(60,98),(56,94),(55,87),(56,79),(57,70)]),
        ('#664744', [(60,68),(65,66),(68,68),(66,72),(62,76),(61,84),(62,91),(66,96),(71,98),(70,101),(65,99),(61,96),(58,91),(58,81)]),
        ('#755253', [(57,76),(62,73),(63,74),(61,82),(60,86),(57,85)]),
        ('#8c6769', [(59,70),(63,67),(66,68),(65,70),(61,72),(59,76),(57,76)]),
        ('#996c6d', [(59,71),(63,67),(65,68),(63,70),(60,72)]),
        ('#98786d', [(71,97),(76,99),(76,103),(73,102),(70,100)]),
    ])
    draw.line([(57,83),(60,81),(62,82)], fill='#332125')
    draw.line([(57,84),(60,83)], fill='#8c6769')
    draw.line([(58,90),(61,89),(62,90)], fill='#8c6769')
    draw.line([(62,96),(64,94),(66,94)], fill='#98786d')
    draw.line([(91,73),(95,73)], fill='#a88d5b')
    butt, collar = (59, 135), (108, 54)
    point = shaft(cel, butt, collar)
    head(cel, ready, collar, butt)
    draw = ImageDraw.Draw(cel)
    fist(draw, *point(40, 0), True)
    fist(draw, *point(71, 0), True)
    return cel

def generate(source, output):
    original = Image.open(source).convert('RGBA')
    approved = [original.crop((x, SIZE, x + SIZE, 2 * SIZE)) for x in range(0, 4 * SIZE, SIZE)]
    inked_ready = close_ink(approved[0].copy())
    inked_contact = close_ink(approved[2].copy())
    extra = [commit(inked_ready, inked_contact), recover(inked_ready, inked_contact)]

    # Preserve the two original atlas rows at identical coordinates and RGBA.
    atlas = Image.new('RGBA', (4 * SIZE, 3 * SIZE))
    atlas.paste(original, (0, 0))
    for index, cel in enumerate(extra):
        atlas.paste(cel, (index * SIZE, 2 * SIZE))
    atlas.save(output / 'liv-knot.webp', lossless=True, exact=True, method=6)

    ready, load, contact, settled = approved
    sheet = Image.new('RGB', (6 * SIZE, SIZE), KEY)
    for index, cel in enumerate([ready, load, extra[0], contact, extra[1], settled]):
        art = close_ink(cel.copy())
        sheet.paste(art, (index * SIZE, 0), art)
    sheet.save(output / 'axis-knot.png', optimize=True)

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
