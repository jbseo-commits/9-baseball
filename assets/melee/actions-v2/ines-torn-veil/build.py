"""Draw the two preparatory blade poses on Ines's approved native grid."""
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


def uncross(contact, right, left):
    image = stance(contact, lead=4)
    chest(image, contact, (-5,-5))
    paint(image, [
        # The far hand opens the crossed guard; its elbow stays behind the body.
        (INK, [(75,63),(81,63),(85,67),(83,73),(77,77),(72,78),(67,77),
               (65,73),(66,68),(70,65)]),
        ('#4c2d26', [(75,64),(80,65),(83,67),(81,72),(76,75),(71,76),
                         (67,75),(66,72),(68,69),(71,66)]),
        ('#774037', [(75,66),(79,66),(81,68),(78,71),(73,72),(70,71),(71,68)]),
        ('#b36953', [(72,68),(76,66),(78,67),(76,69),(72,71)]),
        ('#845354', [(69,71),(72,71),(74,73),(72,75),(69,74),(67,73)]),
        ('#a1776e', [(70,71),(72,72),(72,73),(69,73)]),
        # The near arm lifts the dirk along the line of the next cut.
        (INK, [(89,64),(96,65),(99,68),(102,63),(105,60),(109,60),(113,63),
               (112,67),(108,70),(104,76),(100,80),(96,81),(91,78),(88,74),(86,69)]),
        ('#4c2d26', [(90,66),(95,66),(98,70),(101,68),(104,64),(107,62),
                         (110,63),(110,66),(107,69),(102,75),(99,78),(96,79),
                         (92,77),(89,73),(88,69)]),
        ('#b36953', [(90,67),(94,67),(97,70),(96,73),(93,74),(90,72),(89,70)]),
        ('#df8c6a', [(91,68),(94,68),(95,70),(93,71),(90,70)]),
        ('#845354', [(98,75),(100,73),(103,70),(105,71),(102,75),(99,77)]),
        ('#a1776e', [(100,73),(103,70),(104,71),(102,73),(99,75)]),
    ])
    hold(image, left, (46,81), (70,68), 82, False)
    hold(image, right, (127,80), (108,63), -23, True)
    return image


def step_in(contact, right, left):
    image = stance(contact, lead=2)
    chest(image, contact, (-2,-2))
    paint(image, [
        # Draw the off-hand blade back as the stance settles on the lead leg.
        (INK, [(73,67),(80,68),(82,71),(79,76),(73,77),(67,78),(63,81),
               (59,84),(54,83),(51,80),(53,76),(58,73),(63,71),(68,68)]),
        ('#4c2d26', [(73,68),(79,69),(80,71),(77,75),(72,75),(66,77),(62,80),
                         (58,82),(54,81),(53,79),(55,76),(60,74),(64,72),(69,70)]),
        ('#b36953', [(70,70),(75,69),(78,71),(76,73),(70,74),(65,76),(65,74)]),
        ('#d3856a', [(70,71),(74,70),(76,71),(74,72),(69,74),(66,74)]),
        ('#845354', [(59,75),(63,74),(65,76),(63,78),(59,80),(57,78)]),
        ('#a1776e', [(60,75),(63,75),(63,76),(60,78),(58,78)]),
        # A distinct bent elbow precedes the fully extended approved hit.
        (INK, [(95,66),(102,67),(107,71),(110,72),(115,72),(119,75),
               (118,79),(113,82),(108,81),(103,82),(99,78),(94,76),(92,72)]),
        ('#4c2d26', [(95,68),(101,68),(106,73),(110,74),(114,73),(117,75),
                         (117,78),(113,80),(108,79),(104,80),(100,77),(95,75),(94,72)]),
        ('#b36953', [(97,69),(101,69),(104,72),(104,74),(100,76),(97,74),(95,72)]),
        ('#df8c6a', [(97,70),(100,70),(102,72),(101,73),(97,73)]),
        ('#845354', [(104,75),(108,75),(110,76),(109,79),(106,79),(103,78)]),
        ('#a1776e', [(105,76),(108,76),(109,77),(106,78),(104,77)]),
    ])
    hold(image, left, (46,81), (56,79), 7, False)
    hold(image, right, (127,80), (115,76), -10, True)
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
    extra = [uncross(contact,right,left), step_in(contact,right,left)]
    atlas = Image.new('RGBA', (4*CELL,3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(extra):
        atlas.paste(cel,(i*CELL,2*CELL))
    atlas.save(output/'ines-torn-veil.webp', lossless=True, exact=True, method=6, quality=100)

    sheet = Image.new('RGB', (6*CELL,CELL), KEY)
    pose_dir = Path(__file__).parent
    active = Image.open(pose_dir / 'contact.png').convert('RGBA')
    return_cut = Image.open(pose_dir / 'follow.png').convert('RGBA')
    for i, cel in enumerate([ready, extra[0], extra[1], active, return_cut, reset]):
        sheet.paste(cel,(i*CELL,0),cel)
    sheet.save(output/'torn-veil.png',optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source,args.output)
