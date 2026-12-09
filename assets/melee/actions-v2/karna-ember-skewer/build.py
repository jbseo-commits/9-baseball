"""Author the two Ember Skewer joins on the approved Karna pixel grid."""
import argparse
import hashlib
from math import atan2, cos, hypot, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '4c2af1d21f777ddd79bb08829fb90c848e0598d06f5282b7caf7f81fa489d49f'


def part(cel, polygon, offset=(0, 0)):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    clipped = Image.new('RGBA', cel.size)
    clipped.paste(cel, mask=mask)
    result = Image.new('RGBA', cel.size)
    result.alpha_composite(clipped, offset)
    return result


def polygon_layers(image, layers):
    draw = ImageDraw.Draw(image)
    for color, points in layers:
        draw.polygon(points, fill=color)


def normalize_ink(cel):
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == (29, 16, 24, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return cel


def shoulders(contact, offset):
    return part(contact, [
        (38,71),(61,63),(87,65),(98,73),(98,95),(85,98),
        (81,102),(71,103),(65,107),(53,106),(46,104),(39,101),
    ], offset)


def axe_head(contact):
    return part(contact, [
        (125,116),(140,116),(144,120),(144,144),(116,144),(116,138),
        (122,134),(120,131),(121,127),(126,124),(126,120),
    ])


def glove(image, x, y):
    base = [
        (INK, [(-5,-2),(-3,-5),(1,-5),(5,-2),(5,2),(2,5),(-2,4),(-5,1)]),
        ('#894b40', [(-4,-2),(-2,-4),(1,-4),(4,-2),(4,1),(2,4),(-2,3),(-4,1)]),
        ('#dc8762', [(-3,-2),(-2,-4),(1,-3),(3,-2),(3,1),(1,2),(-2,0)]),
        ('#f7a982', [(-3,-2),(-1,-4),(1,-3),(1,-2),(-1,-1)]),
        ('#ee9874', [(0,1),(2,-1),(3,0),(1,2)]),
    ]
    polygon_layers(image, [(ink, [(x + dx, y + dy) for dx, dy in points]) for ink, points in base])


def weapon(image, steel, heel, eye):
    hx, hy = heel
    dx, dy = eye[0] - hx, eye[1] - hy
    length = hypot(dx, dy)
    ux, uy = dx / length, dy / length

    def along(run, cross=0):
        return (round(hx + ux * run - uy * cross), round(hy + uy * run + ux * cross))

    def strip(first, last, top, bottom, color):
        draw.polygon([along(first, top), along(last, top),
                      along(last, bottom), along(first, bottom)], fill=color)

    draw = ImageDraw.Draw(image)
    strip(0, length + 2, -2.5, 2.5, INK)
    strip(1, length, -1.4, 1.4, '#89493a')
    strip(3, length - 1, -1.3, -.1, '#b87662')
    strip(5, length - 4, -1.1, -.4, '#d08969')
    for wrap in (4, length - 7):
        strip(wrap, wrap + 2, -2, 2, '#361c24')
        strip(wrap, wrap + 1, -1.3, -.3, '#ab5f4b')

    # The head keeps its bearded silhouette and follows one continuous shaft.
    angle = atan2(dy, dx) - atan2(18, 79)
    c, s = cos(angle), sin(angle)
    x, y = eye
    edge = steel.transform(image.size, Image.Transform.AFFINE, (
        c, s, 125 - c*x - s*y,
        -s, c, 130 + s*x - c*y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(edge)
    for run in (34, 56):
        glove(image, *along(run))


def hinge(load, contact, steel):
    # Keep both feet from the loaded stance. Open the upper silhouette as
    # the leading hand carries the axe eye forward and the rear elbow bends.
    image = part(load, [(36,107),(63,94),(86,94),(101,103),
                        (117,119),(119,144),(36,144)])
    polygon_layers(image, [
        (INK, [(54,93),(66,83),(77,83),(85,90),(83,103),(72,113),(63,111),(53,105)]),
        ('#6a3c3d', [(55,94),(66,84),(76,85),(83,90),(81,102),(72,111),(63,109),(55,104)]),
        ('#894b40', [(58,96),(66,89),(75,89),(80,93),(77,101),(72,105),(65,104),(58,100)]),
        ('#b87662', [(60,94),(66,90),(71,91),(70,93),(65,95),(61,98)]),
        ('#d0764d', [(63,104),(71,106),(78,102),(78,104),(73,108),(66,107)]),
    ])
    image.alpha_composite(shoulders(contact, (1, -10)))
    polygon_layers(image, [
        (INK, [(73,79),(74,74),(79,70),(79,65),(83,62),(87,65),
               (87,70),(83,74),(80,81),(77,85),(72,83)]),
        ('#894b40', [(74,79),(75,74),(80,71),(81,65),(83,64),(85,65),
                     (85,70),(82,74),(79,80),(76,83),(74,82)]),
        ('#cd785e', [(76,76),(81,71),(82,66),(84,65),(84,69),(81,74),(79,78),(76,80)]),
        (INK, [(59,74),(64,74),(69,77),(70,81),(67,87),(62,91),
               (61,94),(64,92),(66,86),(65,82),(68,79),(73,81),(73,85),
               (71,92),(67,97),(63,101),(58,101),(53,97),(53,91),(55,85),(55,79)]),
        ('#894b40', [(59,75),(64,75),(67,77),(68,81),(65,86),(60,91),
                     (59,95),(62,97),(65,93),(68,86),(67,82),(69,81),(71,82),
                     (71,85),(69,92),(65,97),(62,99),(58,99),(55,96),(55,91),(57,86),(57,79)]),
        ('#dc8762', [(58,77),(62,76),(65,78),(65,82),(62,86),(58,90),(57,94),
                     (59,97),(62,98),(65,95),(67,91),(68,92),(66,96),(61,99),
                     (57,98),(55,94),(56,88),(57,83)]),
        ('#f7a982', [(59,78),(62,77),(64,79),(63,81),(61,82),(58,82)]),
        ('#eebe9e', [(65,94),(67,89),(69,86),(68,90),(67,94),(65,96)]),
        ('#361c24', [(60,99),(65,102),(72,102),(78,98),(78,101),(72,106),(64,106),(59,103)]),
        ('#d0764d', [(62,101),(66,103),(72,103),(76,101),(76,102),(72,104),(66,105),(62,103)]),
    ])
    weapon(image, steel, (44,107), (99,47))
    return image


def lift_after_contact(contact, steel):
    # Retain the low knee and advance the torso over it. The forward wrist
    # raises the steel first while the rear wrist steers the butt of the haft.
    image = part(contact, [(21,115),(45,110),(56,103),(61,101),(68,106),(72,113),
                           (81,115),(84,108),(89,109),(98,121),(99,144),(21,144)])
    image.alpha_composite(shoulders(contact, (5, -3)))
    polygon_layers(image, [
        (INK, [(80,91),(85,91),(90,95),(92,100),(96,105),(101,107),
               (104,111),(102,115),(98,117),(94,115),(90,112),(86,108),(82,102),(78,98)]),
        ('#894b40', [(81,92),(85,92),(89,95),(91,101),(95,106),(100,108),
                     (102,111),(101,114),(98,115),(94,113),(90,110),(87,107),(83,101),(80,97)]),
        ('#dc8762', [(85,94),(88,96),(90,101),(94,106),(97,108),(96,111),
                     (92,108),(89,105),(87,100),(84,98)]),
        ('#f7a982', [(86,96),(88,96),(90,100),(89,101),(87,99)]),
        (INK, [(59,87),(65,86),(70,89),(72,93),(69,99),(66,103),(70,107),
               (76,108),(81,111),(82,115),(78,120),(72,119),(65,116),(60,113),
               (57,109),(56,103),(56,97),(57,93)]),
        ('#894b40', [(60,88),(65,87),(69,89),(70,93),(67,99),(65,103),(69,109),
                     (76,110),(80,112),(80,115),(77,118),(72,117),(65,114),(61,112),
                     (59,108),(58,103),(58,98),(59,93)]),
        ('#dc8762', [(61,89),(65,88),(68,90),(68,92),(65,96),(63,100),(63,104),
                     (66,108),(70,110),(73,112),(73,114),(68,113),(64,110),
                     (61,107),(60,103),(60,98),(61,93)]),
        ('#f7a982', [(61,90),(65,89),(67,91),(65,93),(62,96),(60,95)]),
        ('#eebe9e', [(64,106),(68,110),(70,111),(69,112),(66,111),(63,109)]),
        ('#b87662', [(75,109),(78,111),(79,113),(76,113),(74,112)]),
    ])
    weapon(image, steel, (44,119), (124,109))
    return image


def build(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Karna mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, settle = [
        normalize_ink(original.crop((x, 0, x + CELL, CELL)))
        for x in range(0, 4 * CELL, CELL)
    ]
    steel = axe_head(contact)
    anticipation = hinge(load, contact, steel)
    recovery = lift_after_contact(contact, steel)
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    atlas.paste(anticipation, (0, 2 * CELL))
    atlas.paste(recovery, (CELL, 2 * CELL))
    atlas.save(output / 'karna-ember-skewer.webp', lossless=True, exact=True, method=6, quality=100)
    proof = Image.new('RGB', (6 * CELL, CELL), KEY)
    for i, cel in enumerate((ready, load, anticipation, contact, recovery, settle)):
        proof.paste(cel, (i * CELL, 0), cel)
    proof.save(output / 'ember-skewer.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    build(args.source, args.output)
