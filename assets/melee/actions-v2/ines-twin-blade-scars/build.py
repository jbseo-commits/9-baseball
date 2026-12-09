"""Draw the Twin-Blade Scars preparation on Ines's approved native grid."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '1fe389521c0dd011ab26e6e334d68fe56485a6b9a8d8ec7bcca8e6d2221cb6ee'


def inked(cel):
    old = (10, 3, 7, 255)
    new = (26, 18, 24, 255)
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == old:
                pixels[x, y] = new
    return cel


def mask_part(image, outline):
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    part = image.copy()
    part.putalpha(ImageChops.multiply(image.getchannel('A'), mask))
    return part


def paint(image, layers):
    draw = ImageDraw.Draw(image)
    for tone, polygon in layers:
        draw.polygon(polygon, fill=tone)


def stance(contact, lead):
    # Preserve both boot clusters. Draw the leading shin closer under the
    # knee before it meets the approved contact pose.
    legs = contact.crop((0,92,CELL,CELL))
    image = Image.new('RGBA', contact.size)
    before, after = legs.load(), image.load()
    for y in range(92,144):
        weight = max(0, (y-105)/38)
        # The far dirk tip reaches row 92. The boots begin to its right.
        for x in range(35,CELL):
            if before[x,y-92][3]:
                offset = round(lead * weight * min(1,max(0,(x-88)/23)))
                after[x-offset,y] = before[x,y-92]
    return image


def chest(image, contact, offset):
    dx, dy = offset
    def at(points):
        return [(x+dx,y+dy) for x,y in points]

    # Continue the fitted leather down to the approved belt while turning
    # the shoulder. Face, braids and plum collar use approved pixel clusters.
    paint(image, [
        (INK, at([(79,80),(94,80),(97,88),(99,95),(98,101),(92,104),
                  (81,103),(75,100),(73,96),(75,88)])),
        ('#341c23', at([(79,82),(92,81),(95,88),(97,95),(96,99),(91,102),
                         (82,101),(76,98),(75,95),(77,88)])),
        ('#4f2f37', at([(80,83),(89,83),(93,87),(94,93),(92,97),(86,99),
                         (81,98),(77,95),(78,89)])),
        ('#653a46', at([(81,89),(86,88),(92,90),(92,94),(88,95),(82,94),(79,94)])),
        ('#59363a', at([(79,96),(86,95),(94,95),(95,97),(90,99),(83,99),(79,98)])),
    ])
    head = mask_part(contact, [(63,58),(81,55),(86,44),(110,43),
                               (111,67),(105,72),(103,75),(102,79),
                               (98,86),(93,92),(91,96),(77,96),
                               (76,91),(77,84),(76,81),(73,78),
                               (74,72),(67,71),(63,68)])
    image.alpha_composite(head, offset)


def hold(image, blade, pin, hand, turn, forward):
    # Each forearm keeps the same approved blade. The hilt lies under the
    # hand; the sword and guard are rotated together without rescaling.
    x, y = hand
    c, s = cos(radians(turn)), sin(radians(turn))
    part = blade.transform(image.size, Image.Transform.AFFINE, (
        c, s, pin[0]-c*x-s*y,
        -s, c, pin[1]+s*x-c*y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(part)

    def at(points):
        return [(x+dx,y+dy) for dx,dy in points]

    paint(image, [
        (INK, at([(-5,-2),(-2,-4),(1,-4),(4,-2),(4,2),
                  (2,4),(-2,4),(-5,2)])),
        ('#774037', at([(-4,-2),(-2,-3),(1,-3),(3,-1),(3,2),
                         (1,3),(-2,3),(-4,1)])),
        ('#b36953' if forward else '#ad5f3c', at([(-3,-2),(-1,-3),(1,-2),
                                                 (2,0),(1,2),(-2,1)])),
        ('#df8c6a' if forward else '#d58360', at([(-2,-2),(0,-2),(1,-1),(-1,0)])),
    ])


def draw_back(contact, right, left):
    # Keep the weight low and wind the far blade across the back of the hip.
    image = stance(contact, lead=6)
    chest(image, contact, (-8, 1))
    paint(image, [
        (INK, [(70,68),(77,68),(81,71),(78,76),(73,79),(67,79),(63,77),
               (58,77),(54,74),(55,70),(61,68),(65,69)]),
        ('#4c2d26', [(71,69),(76,69),(79,72),(77,75),(72,77),(67,77),
                     (63,75),(59,75),(56,73),(56,71),(61,70),(65,71)]),
        ('#774037', [(70,71),(75,70),(77,72),(75,74),(71,75),(68,74),(67,73)]),
        ('#b36953', [(69,72),(73,71),(75,72),(73,74),(70,74)]),
        ('#845354', [(61,71),(64,72),(66,74),(64,75),(61,74),(59,73)]),
        ('#a1776e', [(61,72),(63,72),(64,74),(61,74)]),
        (INK, [(85,68),(91,67),(95,68),(97,65),(99,61),(103,60),(108,62),
               (110,66),(107,71),(103,71),(101,77),(97,81),(91,81),(87,78),(84,74)]),
        ('#4c2d26', [(86,70),(92,68),(95,70),(98,67),(100,63),(104,62),(107,64),
                     (108,66),(106,69),(102,70),(100,76),(97,79),(92,79),(88,77),(86,73)]),
        ('#b36953', [(87,71),(91,70),(95,71),(96,74),(93,76),(90,76),(87,74)]),
        ('#df8c6a', [(88,71),(91,71),(94,72),(94,74),(92,74),(89,73)]),
        ('#845354', [(98,70),(100,68),(102,69),(100,73),(98,75),(96,75)]),
        ('#a1776e', [(98,71),(100,69),(101,70),(100,72),(98,73)]),
    ])
    hold(image, left, (46,81), (59,73), 31, False)
    hold(image, right, (127,80), (104,64), -50, True)
    return image


def open_the_blades(contact, right, left):
    # Rotate the right wrist up as the left elbow draws the other dirk low.
    image = stance(contact, lead=3)
    chest(image, contact, (-4, 0))
    paint(image, [
        (INK, [(73,70),(79,70),(82,73),(80,77),(75,81),(70,83),(65,83),
               (61,84),(56,88),(52,89),(48,87),(48,84),(51,80),(55,78),(62,77),(67,73)]),
        ('#4c2d26', [(73,72),(79,72),(80,74),(78,77),(74,80),(69,81),(64,81),
                     (60,83),(56,86),(52,87),(50,86),(50,84),(52,82),(56,80),(63,79),(67,75)]),
        ('#774037', [(70,74),(74,72),(78,73),(78,75),(74,77),(70,78),(67,77),(68,75)]),
        ('#b36953', [(70,75),(73,74),(76,74),(76,76),(72,77),(68,77)]),
        ('#845354', [(57,81),(60,80),(62,81),(59,84),(56,85),(54,84)]),
        ('#a1776e', [(57,81),(59,81),(60,82),(58,83),(55,83)]),
        (INK, [(92,68),(99,68),(103,71),(106,73),(109,72),(115,68),(119,69),
               (122,72),(122,76),(117,79),(112,80),(109,84),(104,86),(98,84),(94,81),(91,77)]),
        ('#4c2d26', [(93,70),(98,70),(102,73),(106,75),(110,74),(115,70),(118,71),
                     (120,73),(120,76),(116,78),(111,78),(108,82),(104,84),(99,82),(95,80),(93,76)]),
        ('#b36953', [(95,71),(99,71),(103,74),(105,76),(102,79),(98,79),(95,77)]),
        ('#df8c6a', [(96,72),(98,72),(101,74),(102,76),(99,77),(96,75)]),
        ('#845354', [(107,76),(111,75),(114,73),(115,75),(112,77),(109,80),(106,81)]),
        ('#a1776e', [(108,77),(111,76),(113,75),(114,76),(110,79),(107,80)]),
    ])
    hold(image, left, (46,81), (53,85), -13, False)
    hold(image, right, (127,80), (118,73), -24, True)
    return image


def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Ines mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4*CELL,2*CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, contact, follow, reset = [
        inked(original.crop((x,0,x+CELL,CELL))) for x in range(0,4*CELL,CELL)
    ]
    right = mask_part(contact, [(130,72),(137,71),(145,64),(147,63),
                                (146,72),(141,79),(134,83),(131,86),
                                (128,85),(128,79)])
    left = mask_part(contact, [(39,81),(44,78),(46,79),(47,83),
                               (44,86),(40,86),(36,89),(30,93),
                               (27,93),(28,88),(34,85)])
    extra = [draw_back(contact,right,left), open_the_blades(contact,right,left)]
    atlas = Image.new('RGBA', (4*CELL,3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(extra):
        atlas.paste(cel,(i*CELL,2*CELL))
    atlas.save(output/'ines-twin-blade-scars.webp', lossless=True, exact=True, method=6, quality=100)

    sheet = Image.new('RGB', (6*CELL,CELL), KEY)
    for i, cel in enumerate([ready,extra[0],extra[1],contact,follow,reset]):
        sheet.paste(cel,(i*CELL,0),cel)
    sheet.save(output/'twin-blade-scars.png',optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source,args.output)
