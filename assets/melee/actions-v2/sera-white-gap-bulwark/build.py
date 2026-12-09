"""Draw the White-Gap Bulwark transitions from Sera's approved pixel parts."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '0ac62f4f9e6f9f3c94d99d19ce0d5ac75a171118323fdadeeb5b7b01b5302b49'

SHIELD = [(101,80),(119,80),(123,95),(123,130),(117,138),(106,129),
          (97,117),(92,105),(91,97),(92,90),(96,84)]
LOAD_TORSO = [(44,57),(69,54),(94,54),(101,67),(100,80),(94,85),
              (89,98),(87,103),(79,107),(65,105),(59,103),(57,99),
              (54,91),(48,88),(44,79)]
CONTACT_TORSO = [(47,64),(78,64),(101,64),(106,78),(104,89),(96,93),
                 (95,103),(89,110),(77,113),(66,111),(61,108),(58,102),
                 (55,96),(50,90)]
LOAD_FEET = [(37,128),(52,116),(63,111),(80,110),(89,110),
             (98,114),(105,123),(117,142),(117,144),(36,144)]
CONTACT_FEET = [(36,129),(48,121),(61,114),(76,113),(87,114),
                (94,110),(99,112),(104,121),(113,140),(112,144),(36,144)]


def cut(cel, points):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    result = Image.new('RGBA', cel.size)
    result.paste(cel, mask=mask)
    return result


def paint(cel, layers):
    draw = ImageDraw.Draw(cel)
    for tone, polygon in layers:
        draw.polygon(polygon, fill=tone)


def normalize(cel):
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == (15, 8, 16, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return cel


def pivot(cel, source, target, turn):
    """Rotate the rigid equipment with nearest samples about its hand."""
    c, s = cos(radians(turn)), sin(radians(turn))
    x, y = target
    sx, sy = source
    return cel.transform(cel.size, Image.Transform.AFFINE, (
        c, s, sx - c*x - s*y,
        -s, c, sy + s*x - c*y,
    ), resample=Image.Resampling.NEAREST)


def grip(cel, x, y):
    polygons = [
        (INK, [(-5,-2),(-2,-4),(2,-4),(5,-2),(5,1),(2,4),(-3,3),(-5,1)]),
        ('#89545a', [(-4,-1),(-2,-3),(1,-3),(4,-1),(4,1),(2,3),(-2,2),(-4,1)]),
        ('#e1ab99', [(-3,-1),(-2,-3),(1,-3),(3,-1),(2,1),(-2,1)]),
        ('#e5baa8', [(-2,-2),(-1,-3),(1,-3),(2,-1),(-1,0)]),
    ]
    paint(cel, [(tone, [(x+dx, y+dy) for dx, dy in outline]) for tone, outline in polygons])


def breastplate(cel, forward):
    # Close the torso seam between the source pauldron and the newly bent hips.
    shift = 4 if forward else -1
    patches = [
        (INK, [(56,104),(66,101),(80,101),(90,105),(94,113),(88,120),(75,121),(63,118),(54,112)]),
        ('#351b2a', [(57,105),(66,102),(80,102),(89,106),(92,112),(88,118),(75,120),(63,116),(56,111)]),
        ('#593742', [(59,106),(66,104),(80,105),(87,108),(87,112),(80,115),(68,113),(61,112)]),
        ('#8e5f5e', [(61,106),(67,104),(77,106),(82,108),(81,109),(72,108),(65,108)]),
        ('#24111e', [(65,112),(74,114),(84,112),(88,112),(86,114),(76,117),(65,114)]),
        ('#9f6761', [(67,113),(75,115),(84,113),(83,114),(74,116),(67,114)]),
        ('#c49283', [(75,114),(78,113),(80,114),(78,116),(75,115)]),
        ('#442834', [(58,110),(63,110),(65,114),(69,115),(68,118),(64,117),(60,115)]),
        ('#7b4e58', [(59,111),(63,111),(64,114),(62,114),(60,113)]),
        ('#351b2a', [(83,109),(89,108),(91,111),(89,115),(85,117),(82,116),(85,113)]),
        ('#8e5f5e', [(86,109),(89,109),(90,111),(87,112),(84,112)]),
        ('#493e64', [(75,117),(80,116),(82,116),(81,121),(77,123),(73,121)]),
        ('#52466d', [(75,118),(79,117),(81,117),(80,120),(77,122),(74,121)]),
        ('#b78e98', [(74,120),(77,121),(80,119),(79,121),(77,122),(74,121)]),
    ]
    paint(cel, [(tone, [(x+shift,y) for x,y in outline]) for tone, outline in patches])


def shoulder_into_shield(load, steel, shield):
    image = cut(load, LOAD_FEET)
    breastplate(image, True)
    image.alpha_composite(cut(load, LOAD_TORSO), (3, 5))
    paint(image, [
        (INK, [(89,91),(95,87),(104,85),(109,88),(107,93),(100,96),(95,100),(90,98)]),
        ('#593742', [(90,92),(96,88),(104,86),(107,88),(106,92),(100,95),(95,98),(91,97)]),
        ('#9f6761', [(96,90),(103,88),(105,89),(103,92),(98,94),(95,93)]),
        (INK, [(61,83),(68,85),(72,89),(68,93),(63,96),(62,99),(63,104),(62,108),(56,111),
               (52,108),(51,103),(52,97),(54,91)]),
        ('#593742', [(61,84),(68,86),(70,89),(67,92),(62,96),(60,99),(61,104),(60,107),
                     (56,109),(54,107),(53,103),(54,97),(55,92)]),
        ('#8e5f5e', [(61,86),(66,87),(67,89),(63,92),(58,95),(57,99),(58,103),
                     (57,105),(55,104),(55,99),(56,94),(58,91)]),
        ('#c49283', [(59,89),(63,87),(65,89),(62,91),(58,94),(57,94)]),
        ('#9f6761', [(56,100),(57,99),(59,101),(58,104),(55,104),(55,102)]),
    ])
    image.alpha_composite(pivot(steel, (54,106), (59,108), -8))
    grip(image, 59, 108)
    image.alpha_composite(pivot(shield, (102,90), (108,87), -4))
    return image


def draw_sword_up(contact, steel, shield):
    image = cut(contact, CONTACT_FEET)
    breastplate(image, False)
    image.alpha_composite(cut(contact, CONTACT_TORSO), (-4, -7))
    paint(image, [
        (INK, [(83,91),(90,86),(99,85),(103,88),(102,93),(96,97),(91,100),(86,98)]),
        ('#593742', [(85,92),(90,87),(99,86),(101,88),(100,92),(96,95),(91,98),(87,97)]),
        ('#9f6761', [(91,89),(98,87),(100,89),(96,93),(92,94),(90,93)]),
        (INK, [(60,80),(66,82),(70,86),(68,91),(64,95),(60,97),(60,102),
               (62,106),(59,110),(55,109),(51,105),(50,101),(52,96),(54,91),(55,85)]),
        ('#593742', [(60,82),(65,83),(68,86),(66,90),(62,94),(58,96),(58,102),
                     (60,105),(58,108),(55,107),(53,104),(52,101),(54,96),(56,92),(57,86)]),
        ('#8e5f5e', [(58,85),(63,84),(65,86),(64,89),(59,92),(56,97),(55,101),
                     (57,103),(57,105),(54,104),(53,101),(55,96),(57,91)]),
        ('#c49283', [(58,86),(62,84),(64,86),(60,89),(56,94),(56,92)]),
        ('#9f6761', [(55,99),(56,98),(58,101),(58,104),(55,104),(54,102)]),
    ])
    image.alpha_composite(pivot(steel, (54,106), (56,104), -34))
    grip(image, 56, 104)
    image.alpha_composite(pivot(shield, (102,90), (98,94), 8))
    return image


def build(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Sera mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, settle = [
        normalize(original.crop((x, 0, x + CELL, CELL)))
        for x in range(0, 4 * CELL, CELL)
    ]
    shield = cut(load, SHIELD)
    sword = cut(load, [(46,102),(51,102),(54,104),(56,101),(60,102),(63,106),
                       (82,105),(90,109),(90,112),(65,113),(59,116),(58,110),
                       (52,109),(46,109)])
    joins = shoulder_into_shield(load, sword, shield), draw_sword_up(contact, sword, shield)
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    for i, cel in enumerate(joins):
        atlas.paste(cel, (i * CELL, 2 * CELL))
    atlas.save(output / 'sera-white-gap-bulwark.webp', lossless=True, exact=True, method=6, quality=100)

    proof = Image.new('RGB', (6 * CELL, CELL), KEY)
    for i, cel in enumerate((ready, load, joins[0], contact, joins[1], settle)):
        proof.paste(cel, (i * CELL, 0), cel)
    proof.save(output / 'white-gap-bulwark.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    build(args.source, args.output)
