"""Draw Karna's planted brace transitions at native resolution."""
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


def lower_into_brace(contact):
    image = planted_stance(contact, 6)
    armored_torso(image, contact, -1, -9)
    paint(image, [
        (INK, [(85,78),(90,79),(94,83),(95,88),(99,90),(101,94),
               (98,98),(93,98),(90,94),(86,92),(83,88),(82,83)]),
        ('#894b40', [(85,79),(90,81),(92,84),(93,89),(97,92),
                         (99,94),(97,96),(93,96),(91,92),(87,91),(85,88),(84,83)]),
        ('#cd785e', [(87,81),(90,82),(92,85),(91,88),(88,88),(86,85)]),
        ('#ee9874', [(88,82),(90,83),(90,86),(88,86),(87,84)]),
        ('#6c3d3a', [(92,90),(96,91),(98,94),(96,96),(93,95),(91,93)]),
        ('#b87662', [(92,91),(95,91),(97,93),(95,94),(92,93)]),
        (INK, [(57,76),(63,77),(65,82),(62,87),(56,90),(54,94),(55,98),
               (54,103),(49,105),(45,102),(43,97),(44,91),(48,86),(50,80)]),
        ('#894b40', [(57,77),(62,78),(63,82),(60,86),(54,89),(52,94),
                         (53,99),(52,102),(49,103),(46,101),(45,97),(46,92),(50,87),(52,81)]),
        ('#dc8762', [(54,80),(59,79),(61,81),(58,85),(52,88),(49,92),
                         (47,92),(49,87),(52,85)]),
        ('#f7a982', [(55,80),(59,80),(59,82),(55,84),(52,85),(52,83)]),
        ('#6c3d3a', [(46,92),(51,92),(52,95),(50,99),(46,99)]),
        ('#b87662', [(47,93),(50,92),(51,94),(49,96),(46,95)]),
    ])
    point = weapon(image, contact, (34,103), -9)
    grip(image, point(17))
    grip(image, point(63))
    return image


def release_load(contact):
    image = planted_stance(contact, 7)
    armored_torso(image, contact, -3, -7)
    paint(image, [
        (INK, [(83,80),(89,81),(92,85),(92,91),(95,93),(99,96),
               (100,100),(97,104),(92,104),(88,101),(85,97),(83,93),(80,86)]),
        ('#894b40', [(84,81),(88,83),(90,86),(90,92),(93,94),(97,97),
                         (98,100),(96,102),(92,102),(90,100),(87,96),(85,92),(82,86)]),
        ('#cd785e', [(84,83),(87,84),(89,87),(88,91),(85,91),(83,86)]),
        ('#ee9874', [(85,83),(87,85),(88,87),(87,88),(85,87)]),
        ('#6c3d3a', [(88,94),(92,94),(96,98),(95,101),(92,100),(90,98)]),
        ('#b87662', [(89,94),(92,95),(94,97),(92,99),(90,96)]),
        (INK, [(54,76),(61,78),(64,82),(61,87),(57,91),(54,93),(55,97),
               (53,101),(49,103),(44,101),(42,97),(43,90),(47,84),(48,80)]),
        ('#894b40', [(54,78),(60,79),(62,82),(59,86),(55,90),(52,93),
                         (53,97),(51,100),(48,101),(45,100),(44,96),(45,90),(49,85),(50,81)]),
        ('#dc8762', [(52,80),(57,80),(59,82),(56,86),(52,88),(49,92),
                         (47,91),(49,87),(51,84)]),
        ('#f7a982', [(53,81),(57,81),(57,83),(53,85),(50,86),(51,84)]),
        ('#6c3d3a', [(45,93),(50,91),(52,93),(51,97),(46,99),(44,96)]),
        ('#b87662', [(46,93),(49,92),(51,94),(49,96),(45,97)]),
    ])
    point = weapon(image, contact, (32,95), 4)
    grip(image, point(18))
    grip(image, point(63))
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
    extra = [lower_into_brace(contact), release_load(contact)]
    atlas = Image.new('RGBA', (4*CELL,3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(extra):
        atlas.paste(cel, (i*CELL,2*CELL))
    atlas.save(output/'karna-unbreakable.webp', lossless=True, exact=True, method=6, quality=100)

    sheet = Image.new('RGB', (6*CELL,CELL), KEY)
    for i, cel in enumerate([ready,load,extra[0],contact,extra[1],settled]):
        sheet.paste(cel, (i*CELL,0), cel)
    sheet.save(output/'unbreakable-brace.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
