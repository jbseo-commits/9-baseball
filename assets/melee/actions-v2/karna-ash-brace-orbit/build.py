"""Draw Karna's sweeping brace transitions at native resolution."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '4c2af1d21f777ddd79bb08829fb90c848e0598d06f5282b7caf7f81fa489d49f'


def inked(cel):
    old = (29, 16, 24, 255)
    new = (26, 18, 24, 255)
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == old:
                pixels[x, y] = new
    return cel


def mask_part(cel, outline):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    result = Image.new('RGBA', cel.size)
    result.paste(cel, mask=mask)
    return result


def paint(image, layers):
    draw = ImageDraw.Draw(image)
    for tone, polygon in layers:
        draw.polygon(polygon, fill=tone)


def planted_stance(contact, lift):
    # Raise the hips and knees without moving the established boot soles.
    legs = mask_part(contact, [(31,124),(40,108),(53,105),(63,107),
                               (68,105),(82,105),(87,106),(94,108),
                               (106,112),(115,144),(26,144)])
    result = Image.new('RGBA', legs.size)
    for y in range(105 - lift, 144):
        height = (143 - y) / (38 + lift)
        row = y + round(lift * height)
        result.paste(legs.crop((0,row,CELL,row+1)), (0,y))
    return result


def armored_torso(image, contact, x, y):
    upper = mask_part(contact, [(50,84),(56,80),(61,77),(68,65),
                                (92,62),(98,75),(97,87),(92,90),
                                (93,94),(86,97),(64,97),(63,92),
                                (54,91),(52,88)])
    # Bridge the chest to the lifted belt before placing the original helmet
    # and shoulder plate. The bare arms are drawn separately in each pose.
    def at(points):
        return [(x + px, y + py) for px, py in points]

    paint(image, [
        (INK, at([(64,89),(83,89),(88,91),(91,96),(90,104),(86,112),
                  (73,113),(60,111),(57,105),(58,99),(61,92)])),
        ('#361c24', at([(65,91),(83,91),(88,93),(89,97),(88,104),(85,110),
                         (73,111),(61,109),(59,105),(60,100),(62,93)])),
        ('#4d2e37', at([(66,93),(80,93),(86,96),(86,102),(83,107),(75,109),
                         (66,108),(63,105),(63,99)])),
        ('#6c3d3a', at([(66,94),(75,95),(81,94),(84,97),(83,100),(78,102),
                         (67,101),(64,99)])),
        ('#89493a', at([(64,104),(70,103),(78,104),(85,103),(84,106),
                         (78,108),(70,107),(64,108)])),
        ('#b87662', at([(69,104),(77,104),(78,107),(76,108),(70,107)])),
        ('#361c24', at([(71,105),(76,105),(76,107),(72,107)])),
    ])
    image.alpha_composite(upper, (x,y))


def weapon(image, contact, butt, degrees):
    # The original horizontal axe head is a rigid cutout. Only rotate it
    # about its eye, preserving the shared, fixed-length wooden haft.
    blade = mask_part(contact, [(116,85),(137,85),(137,114),(111,114),
                                (112,109),(116,105),(118,102),(117,96),
                                (118,91),(115,89)]).crop((111,85,137,115))
    angle = radians(degrees)
    ux, uy = cos(angle), sin(angle)

    def point(along, side=0):
        return (round(butt[0] + ux * along - uy * side),
                round(butt[1] + uy * along + ux * side))

    def slat(first, last, front, back, color):
        return color, [point(first,front), point(last,front), point(last,back), point(first,back)]

    paint(image, [
        slat(-1,91,-2.5,2.8,INK),
        slat(0,90,-1.5,1.9,'#89493a'),
        slat(2,88,-1.35,-.2,'#b87662'),
        slat(3,87,-1.15,-.75,'#d08969'),
        slat(6,9,-2.05,2.15,'#361c24'),
        slat(6,9,-1.3,-.2,'#ab5f4b'),
        slat(83,87,-2.05,2.15,'#361c24'),
        slat(83,87,-1.3,-.2,'#ab5f4b'),
    ])
    x, y = point(90)
    piece = blade.transform(image.size, Image.Transform.AFFINE, (
        ux, uy, 12 - ux*x - uy*y,
        -uy, ux, 15 + uy*x - ux*y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(piece)
    return point


def grip(image, center):
    x, y = center

    def at(points):
        return [(x + px, y + py) for px, py in points]

    paint(image, [
        (INK, at([(-5,-2),(-3,-5),(2,-5),(4,-3),(5,1),(4,3),
                  (2,5),(-3,4),(-5,2)])),
        ('#894b40', at([(-4,-2),(-2,-4),(2,-4),(3,-2),(4,1),
                         (3,3),(1,4),(-3,3)])),
        ('#dc8762', at([(-3,-2),(-1,-4),(2,-3),(3,-1),(2,2),
                         (1,3),(-3,2)])),
        ('#f7a982', at([(-2,-2),(0,-3),(2,-2),(1,0),(-2,0)])),
    ])


def lead_the_head(contact):
    # Push down through both knees and carry the axe out of its raised diagonal.
    image = planted_stance(contact, 4)
    armored_torso(image, contact, 3, -6)
    paint(image, [
        (INK, [(88,78),(93,78),(98,82),(99,87),(103,88),(106,90),(106,94),
               (103,97),(98,97),(94,94),(90,92),(87,88),(86,82)]),
        ('#894b40', [(88,80),(93,80),(96,83),(97,88),(101,90),(104,91),(104,94),
                     (102,95),(98,95),(94,92),(91,91),(89,88),(88,83)]),
        ('#cd785e', [(90,81),(93,81),(95,84),(96,87),(94,89),(91,88),(89,85)]),
        ('#ee9874', [(91,81),(93,82),(94,85),(92,86),(90,84)]),
        ('#6c3d3a', [(95,90),(98,89),(102,91),(103,93),(101,94),(98,94),(96,92)]),
        ('#b87662', [(96,90),(99,90),(101,91),(100,92),(97,92)]),
        (INK, [(59,76),(65,76),(68,80),(66,85),(62,89),(56,91),(56,95),(60,98),
               (62,102),(59,106),(54,107),(49,103),(45,98),(44,93),(47,87),(51,84),(53,79)]),
        ('#894b40', [(60,78),(65,78),(66,81),(64,85),(60,88),(54,90),(54,95),(57,98),
                     (60,102),(58,104),(54,105),(50,102),(47,97),(46,93),(49,88),(53,85),(55,80)]),
        ('#dc8762', [(56,81),(60,79),(64,79),(64,82),(61,85),(57,87),(52,89),(49,92),(49,90),(53,85)]),
        ('#f7a982', [(56,81),(60,80),(63,80),(62,82),(58,84),(54,86),(53,85)]),
        ('#6c3d3a', [(49,94),(53,94),(54,97),(57,101),(55,104),(52,102),(49,98)]),
        ('#b87662', [(49,94),(52,94),(53,96),(51,98),(49,97)]),
    ])
    point = weapon(image, contact, (35,108), -15)
    grip(image, point(23))
    grip(image, point(72))
    return image


def reel_the_haft(contact):
    # The rear elbow rises while the heavy head dips, then both return to level.
    image = planted_stance(contact, 8)
    armored_torso(image, contact, -2, -11)
    paint(image, [
        (INK, [(84,73),(89,74),(93,78),(95,83),(94,88),(96,92),(100,95),
               (101,99),(98,102),(94,103),(90,100),(86,95),(85,90),(86,85),(83,82)]),
        ('#894b40', [(85,75),(89,76),(92,79),(93,83),(92,88),(94,93),(99,96),
                     (99,99),(97,101),(94,101),(91,99),(88,94),(87,90),(88,85),(85,81)]),
        ('#cd785e', [(86,76),(89,77),(91,80),(92,83),(90,87),(88,86),(88,81)]),
        ('#ee9874', [(86,76),(88,77),(90,79),(90,82),(88,83),(88,79)]),
        ('#6c3d3a', [(89,91),(92,91),(94,94),(97,96),(96,99),(93,98),(91,95)]),
        ('#b87662', [(90,91),(92,92),(94,94),(93,96),(91,94)]),
        (INK, [(57,73),(62,74),(64,78),(62,82),(58,85),(54,86),(52,90),
               (52,93),(49,96),(44,95),(40,92),(39,88),(41,83),(44,80),(49,77),(52,74)]),
        ('#894b40', [(56,75),(61,76),(62,79),(60,82),(56,85),(52,85),(50,89),
                     (50,92),(48,94),(44,93),(42,91),(41,88),(43,84),(46,81),(50,79),(53,76)]),
        ('#dc8762', [(51,77),(55,75),(59,76),(60,79),(56,82),(52,82),(47,85),(44,86),(45,83)]),
        ('#f7a982', [(52,77),(55,76),(58,77),(57,79),(53,81),(50,81)]),
        ('#6c3d3a', [(43,86),(47,85),(50,87),(48,90),(46,92),(43,91),(42,89)]),
        ('#b87662', [(43,86),(47,86),(48,87),(47,89),(44,89)]),
    ])
    point = weapon(image, contact, (30,85), 12)
    grip(image, point(18))
    grip(image, point(68))
    # The lifted torso mask leaves one isolated edge pixel under the rear arm.
    image.putpixel((51, 98), (0, 0, 0, 0))
    return image


def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Karna mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, settled = [
        inked(original.crop((x,CELL,x+CELL,2*CELL))) for x in range(0,4*CELL,CELL)
    ]
    extra = [lead_the_head(contact), reel_the_haft(contact)]
    atlas = Image.new('RGBA', (4*CELL,3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(extra):
        atlas.paste(cel, (i*CELL,2*CELL))
    atlas.save(output/'karna-orbit.webp', lossless=True, exact=True, method=6, quality=100)

    sheet = Image.new('RGB', (6*CELL,CELL), KEY)
    for i, cel in enumerate([ready,load,extra[0],contact,extra[1],settled]):
        sheet.paste(cel, (i*CELL,0), cel)
    sheet.save(output/'ash-brace-orbit.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
