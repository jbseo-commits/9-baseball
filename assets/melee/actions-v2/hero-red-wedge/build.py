"""Draw the two Red Wedge transition cels and assemble the exact-pixel atlas."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = 'e82b823578c4c2c01d2ec140006b03851af869daa71f6443251f6e3f08140675'


def silhouette(image, points, offset=(0, 0)):
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    cut = Image.new('RGBA', image.size)
    cut.paste(image, mask=mask)
    shifted = Image.new('RGBA', image.size)
    shifted.alpha_composite(cut, offset)
    return shifted


def paint(image, shapes):
    pen = ImageDraw.Draw(image)
    for tone, points in shapes:
        pen.polygon(points, fill=tone)


def normalize_ink(image):
    pixels = image.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == (20, 14, 18, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return image


def upper_body(contact, offset):
    # Preserve the face and pauldrons, with a short diagonal scarf overlap
    # across the torso. The gauntlet and the blade are drawn independently.
    return silhouette(contact, [
        (12,70),(39,69),(68,66),(92,63),(115,72),(121,83),
        (120,90),(114,97),(108,98),(103,101),(97,103),(90,105),(82,106),(72,102),
        (58,103),(45,109),(24,114),(13,115),
    ], offset)


def pauldron(contact, offset):
    return silhouette(contact, [
        (91,90),(100,89),(105,92),(106,95),(102,101),(96,102),(90,99),(89,94),
    ], offset)


def saber(image, contact, grip, turn):
    # Sample the approved ridged blade at integer pixels around the wrist.
    # Keep its silhouette continuous from the blade through the guard.
    blade = silhouette(contact, [(116,115),(122,116),(153,140),
                                 (152,145),(144,143),(116,122)])
    x, y = grip
    c, s = cos(radians(turn)), sin(radians(turn))
    rotated_blade = blade.transform(image.size, Image.Transform.AFFINE, (
        c, s, 115 - c*x - s*y,
        -s, c, 117 + s*x - c*y,
    ), resample=Image.Resampling.NEAREST)

    def at(run, side):
        return (round(x + c*run - s*side), round(y + s*run + c*side))

    pen = ImageDraw.Draw(image)
    pen.polygon([at(-8,-3),at(7,1),at(8,5),at(-6,1)], fill=INK)
    pen.line([at(-7,-2),at(7,3)], fill='#725a52', width=2)
    image.alpha_composite(rotated_blade)
    pen.polygon([at(5,-1),at(9,0),at(9,3),at(6,6),at(4,5),at(5,3)], fill=INK)
    pen.line([at(8,0),at(6,5)], fill='#a18165')
    pen.point(at(8,0), fill='#c09e80')
    paint(image, [
        (INK, [(x-5,y-2),(x-2,y-4),(x+1,y-4),(x+4,y-2),(x+4,y+1),
               (x+2,y+4),(x-2,y+3),(x-5,y+1)]),
        ('#7f5f45', [(x-4,y-2),(x-1,y-3),(x+1,y-3),(x+3,y-1),(x+3,y+1),
                      (x+1,y+3),(x-2,y+2),(x-4,y)]),
        ('#d5b29d', [(x-3,y-2),(x-1,y-3),(x+1,y-2),(x+2,y),(x,y+1),(x-3,y)]),
        ('#f2d2bb', [(x-2,y-2),(x-1,y-3),(x+1,y-2),(x,y-1)]),
    ])


def sword_leads(load, contact):
    # The front boot from the load pose keeps its floor contact as the
    # hip turns and the sword hand moves ahead of the trailing shoulder.
    image = silhouette(load, [
        (42,108),(65,105),(70,99),(89,99),(96,106),
        (116,123),(117,144),(39,144),(36,124),
    ])
    paint(image, [
        (INK, [(70,94),(82,91),(92,94),(94,101),(91,108),(83,113),(72,109),(67,105)]),
        ('#432a31', [(71,95),(82,92),(91,95),(92,101),(89,107),(81,111),(73,107),(69,104)]),
        ('#625058', [(75,94),(82,94),(88,95),(89,101),(85,106),(77,106),(72,103)]),
        ('#866d68', [(77,95),(83,95),(87,97),(86,100),(80,101),(76,100)]),
        ('#a68d82', [(77,95),(83,95),(85,97),(81,98),(76,97)]),
        ('#8e6946', [(75,105),(82,106),(86,104),(89,105),(86,107),(80,109),(73,107)]),
        ('#493a43', [(72,103),(76,104),(79,103),(82,103),(79,106),(75,106),(73,105)]),
        ('#d5b29d', [(78,105),(82,106),(86,104),(86,105),(83,107),(80,107)]),
        ('#1d1418', [(80,106),(83,106),(83,108),(80,109),(79,108)]),
        ('#b68c60', [(80,106),(82,106),(82,108),(80,108)]),
    ])
    image.alpha_composite(upper_body(contact, (-9, -5)))
    paint(image, [
        (INK, [(79,86),(87,88),(91,92),(94,97),(99,100),(105,100),
               (108,103),(108,107),(103,110),(97,108),(92,105),(86,100),(80,98),(77,92)]),
        ('#432a31', [(80,87),(86,89),(89,92),(91,97),(97,102),(103,102),
                     (106,104),(106,107),(103,108),(97,106),(93,103),(86,98),(81,97),(79,92)]),
        ('#625058', [(81,88),(86,90),(89,94),(90,97),(86,97),(83,95),(81,92)]),
        ('#866d68', [(90,97),(94,98),(98,101),(101,102),(102,104),(99,105),(95,103),(91,101)]),
        ('#d5b29d', [(91,97),(95,99),(99,101),(100,102),(97,102),(93,100)]),
        ('#a17c53', [(100,103),(103,103),(105,104),(104,106),(101,105)]),
    ])
    image.alpha_composite(pauldron(contact, (-9, -5)))
    saber(image, contact, (104, 105), -45)
    return clean_scarf_tips(image)


def through_cut(contact, landing):
    # Keep the rear foot behind the hips. Bring the lead knee down first,
    # giving the last low pose a continuous landing before the separate dash.
    image = silhouette(contact, [
        (42,105),(64,104),(79,105),(89,111),(91,120),
        (80,130),(62,134),(46,139),(38,144),(21,144),(20,136),
    ], (5, 0))
    image.alpha_composite(silhouette(landing, [
        (58,118),(76,115),(94,116),(98,121),(101,128),(104,134),
        (106,143),(68,143),(56,137),
    ], (1, 1)))
    paint(image, [
        (INK, [(65,112),(80,109),(92,113),(97,116),(98,124),(94,133),
               (85,139),(76,141),(69,138),(69,133),(75,128),(74,122),(65,120)]),
        ('#432a31', [(67,112),(80,110),(91,114),(96,117),(96,123),(93,132),
                     (85,137),(76,139),(71,137),(71,134),(77,129),(77,123),(74,120),(66,119)]),
        ('#493a43', [(79,115),(87,114),(93,117),(94,121),(91,127),(87,129),(82,125),(81,120)]),
        ('#725a52', [(86,115),(92,117),(94,120),(93,123),(90,125),(86,124),(83,120)]),
        ('#a68d82', [(86,116),(90,116),(93,118),(93,120),(90,121),(85,119)]),
        ('#c09e80', [(87,116),(90,116),(91,117),(87,118),(85,117)]),
        ('#625058', [(83,129),(87,131),(86,134),(82,137),(77,138),(74,136),(77,133)]),
        ('#7e655d', [(79,132),(83,131),(84,133),(82,135),(77,136),(76,135)]),
        ('#1d1418', [(95,119),(93,126),(89,132),(82,137),(77,138),(82,135),(87,131),(89,127),(92,123)]),
        ('#8e6946', [(92,125),(95,122),(94,127),(91,130),(90,130)]),
        ('#a18165', [(85,135),(89,132),(92,128),(91,131),(87,135),(84,137),(80,138),(81,137)]),
        ('#d5b29d', [(84,134),(85,134),(83,136),(80,137)]),
    ])
    image.alpha_composite(upper_body(contact, (0, 12)))
    paint(image, [
        (INK, [(87,105),(94,104),(100,106),(103,110),(106,116),(110,122),
               (113,128),(115,133),(114,138),(108,139),(104,135),(102,128),
               (97,124),(92,119),(89,115),(85,111)]),
        ('#432a31', [(88,106),(94,105),(99,107),(101,111),(104,117),(108,123),
                     (111,129),(113,133),(113,137),(109,138),(105,134),(103,128),
                     (98,124),(93,118),(90,114),(87,111)]),
        ('#625058', [(89,106),(94,106),(99,108),(101,112),(101,115),(98,116),
                     (94,113),(91,111)]),
        ('#866d68', [(101,117),(104,118),(108,123),(111,127),(110,130),(107,128),
                     (104,125),(101,122),(100,120)]),
        ('#d5b29d', [(102,118),(105,120),(108,124),(107,126),(104,123),(102,121)]),
        ('#8e6946', [(110,129),(112,128),(115,131),(114,133),(111,132)]),
    ])
    image.alpha_composite(pauldron(contact, (0, 12)))
    saber(image, contact, (111, 134), -33)
    return clean_scarf_tips(image)


def clean_scarf_tips(image):
    # Trim isolated pixels left by the source silhouette cut. The actor and
    # all equipment share a single connected silhouette.
    solid = {(x, y) for x in range(CELL) for y in range(CELL) if image.getpixel((x, y))[3]}
    remaining = solid.copy()
    while remaining:
        cluster = [remaining.pop()]
        for x, y in cluster:
            for a in range(x - 1, x + 2):
                for b in range(y - 1, y + 2):
                    if (a, b) in remaining:
                        remaining.remove((a, b))
                        cluster.append((a, b))
        if len(cluster) < 3:
            for point in cluster:
                image.putpixel(point, (0, 0, 0, 0))
    return image


def build(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved swordswoman mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, landing = [
        normalize_ink(original.crop((x, 0, x + CELL, CELL)))
        for x in range(0, 4 * CELL, CELL)
    ]
    plant, follow = sword_leads(load, contact), through_cut(contact, landing)
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    atlas.paste(plant, (0, 2 * CELL))
    atlas.paste(follow, (CELL, 2 * CELL))
    atlas.save(output / 'hero-red-wedge.webp', lossless=True, exact=True, method=6, quality=100)

    strip = Image.new('RGB', (6 * CELL, CELL), KEY)
    for index, cel in enumerate((ready, load, plant, contact, follow, landing)):
        strip.paste(cel, (index * CELL, 0), cel)
    strip.save(output / 'red-wedge.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    build(args.source, args.output)
