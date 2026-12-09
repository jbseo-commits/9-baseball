"""Draw Sera's shield drive and brake on the approved 160-pixel grid."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '0ac62f4f9e6f9f3c94d99d19ce0d5ac75a171118323fdadeeb5b7b01b5302b49'

SHIELD = [
    (121,65),(126,66),(131,74),(133,83),(134,93),(134,114),
    (131,130),(129,137),(122,138),(118,130),(115,123),(114,115),
    (112,107),(111,101),(110,95),(110,89),(112,83),(114,78),(118,71),
]
BLADE = [
    (62,94),(65,96),(64,99),(73,100),(82,104),(89,108),(89,110),
    (85,111),(78,109),(69,106),(61,103),(59,106),(56,105),(57,101),
    (59,97),
]


def inked(cel):
    old = (15, 8, 16, 255)
    new = (26, 18, 24, 255)
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == old:
                pixels[x, y] = new
    return cel


def split(cel, outline):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    alpha = cel.getchannel('A')
    body, part = cel.copy(), cel.copy()
    body.putalpha(ImageChops.subtract(alpha, mask))
    part.putalpha(ImageChops.multiply(alpha, mask))
    return body, part


def paint(image, layers):
    draw = ImageDraw.Draw(image)
    for tone, polygon in layers:
        draw.polygon(polygon, fill=tone)


def place_rigid(image, part, pin, new_pin, angle):
    # Transform the approved outline and its detail together around the grip.
    c, s = cos(radians(angle)), sin(radians(angle))
    x, y = new_pin
    pose = part.transform(image.size, Image.Transform.AFFINE, (
        c, s, pin[0] - c*x - s*y,
        -s, c, pin[1] + s*x - c*y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(pose)


def feet_and_tabard(body, lift, rear, front):
    _, legs = split(body, [(25,128),(46,117),(59,109),(76,104),
                          (94,102),(107,102),(118,113),(134,137),
                          (135,144),(25,144)])
    result = Image.new('RGBA', legs.size)
    before, after = legs.load(), result.load()
    for y in range(102 - lift, 144):
        weight = (143-y) / (41+lift)
        row = min(142, y + round(lift*weight))
        for x in range(CELL):
            if not before[x, row][3]:
                continue
            # Keep the pelvis seam in place while shifting the boots underneath.
            back_weight = min(1, max(0, (78-x) / 47))
            front_weight = min(1, max(0, (x-86) / 28))
            offset = round((rear*back_weight - front*front_weight) * (1-weight))
            after[x+offset, y] = before[x, row]
    return result


def waist_and_heel(image, lift):
    # The old blade and shield covered these parts of the armor.
    paint(image, [
        (INK, [(64,100-lift),(74,94-lift),(85,93-lift),(96,97-lift),
               (100,103-lift),(96,111-lift),(84,116-lift),(73,112-lift),(62,110-lift)]),
        ('#351b2a', [(65,101-lift),(76,96-lift),(85,95-lift),(94,98-lift),
                         (97,103-lift),(94,109-lift),(84,113-lift),(74,110-lift),(65,108-lift)]),
        ('#593742', [(69,102-lift),(77,98-lift),(85,97-lift),(92,100-lift),
                         (93,104-lift),(86,107-lift),(78,106-lift),(72,108-lift)]),
        ('#89545a', [(72,103-lift),(79,102-lift),(88,102-lift),(91,104-lift),
                         (84,106-lift),(77,105-lift),(72,106-lift)]),
        ('#c49283', [(85,102-lift),(89,102-lift),(89,104-lift),(86,105-lift)]),
        (INK, [(108,126),(113,128),(115,133),(119,135),(125,136),
               (126,140),(123,142),(113,142),(108,140),(107,135),(105,130)]),
        ('#442834', [(108,128),(111,129),(113,134),(118,137),(123,137),
                         (124,140),(114,141),(110,139),(109,135),(107,131)]),
        ('#7b4e58', [(110,132),(112,133),(113,136),(117,138),(122,138),
                         (123,140),(116,139),(112,138),(110,136)]),
        ('#b0766a', [(111,132),(113,134),(114,136),(112,136)]),
    ])


def armor(body, image, offset):
    # The shoulder plate and the approved face stay together. Exclude the
    # original gauntlet so the new right elbow can follow the sword.
    _, torso = split(body, [(65,79),(82,77),(89,60),(108,61),(116,69),
                            (116,80),(111,87),(110,93),(107,98),
                            (98,105),(88,107),(76,104),(76,99),
                            (77,94),(73,90),(67,88)])
    image.alpha_composite(torso, offset)


def sword(image, blade, hand, turn):
    x, y = hand
    def at(points):
        return [(x + dx,y + dy) for dx,dy in points]

    paint(image, [
        (INK, at([(-7,-5),(-5,-6),(2,-2),(5,0),(1,3),(-4,0),(-7,-2)])),
        ('#55323c', at([(-6,-4),(-4,-4),(2,-1),(3,1),(1,2),(-3,-1),(-6,-2)])),
        ('#b0766a', at([(-6,-4),(-3,-3),(-4,-2),(-6,-2)])),
    ])
    place_rigid(image, blade, (57,97), hand, turn)
    paint(image, [
        (INK, at([(-4,-3),(1,-4),(4,-2),(5,1),(2,5),(-2,4),(-4,1)])),
        ('#9f6761', at([(-3,-2),(1,-3),(3,-1),(4,1),(2,4),(-2,3),(-3,0)])),
        ('#d99c87', at([(-2,-2),(1,-2),(3,0),(2,2),(0,3),(-2,1)])),
        ('#f9c2a8', at([(-2,-2),(1,-2),(2,0),(0,1),(-2,0)])),
    ])


def plant(body, plate, blade):
    image = feet_and_tabard(body, lift=3, rear=3, front=7)
    waist_and_heel(image, 0)
    armor(body, image, (-4,-2))
    paint(image, [
        # Left forearm braces behind the shield, ahead of the chest.
        (INK, [(99,84),(105,83),(110,85),(114,90),(115,96),(113,101),
               (109,103),(104,100),(100,95),(97,90)]),
        ('#442834', [(99,86),(105,85),(110,87),(113,91),(113,96),(111,100),
                         (108,101),(105,98),(102,94),(99,90)]),
        ('#7b4e58', [(103,87),(108,87),(112,91),(110,94),(106,93),(103,91)]),
        ('#b0766a', [(107,88),(110,89),(111,92),(108,92),(106,90)]),
        # Right shoulder and sword elbow rotate under the driving torso.
        (INK, [(74,78),(82,79),(84,85),(80,89),(73,91),(68,91),(64,95),
               (63,99),(57,102),(53,98),(54,93),(58,87),(63,83),(70,80)]),
        ('#442834', [(73,80),(81,80),(82,85),(78,88),(72,90),(67,89),(62,94),
                         (61,98),(57,100),(55,98),(56,94),(59,88),(64,85),(70,82)]),
        ('#6c414b', [(72,81),(77,81),(80,83),(78,86),(73,87),(70,87),(68,84)]),
        ('#b0766a', [(73,81),(77,82),(78,83),(76,85),(72,85),(71,84)]),
        ('#7b4e58', [(62,88),(66,87),(68,89),(65,91),(62,92),(60,95),(58,94),(59,91)]),
        ('#c49283', [(61,89),(63,88),(65,88),(65,90),(62,90),(60,92)]),
    ])
    draw = ImageDraw.Draw(image)
    draw.line([(68,84),(71,82),(73,81),(76,82)], fill='#c49283')
    draw.line([(67,86),(69,87),(73,87)], fill='#8e5f5e')
    place_rigid(image, plate, (121,101), (115,99), -5)
    sword(image, blade, (59,96), -4)
    return image


def brake(body, plate, blade):
    image = feet_and_tabard(body, lift=7, rear=15, front=8)
    waist_and_heel(image, 6)
    armor(body, image, (-8,-10))
    paint(image, [
        # The left shoulder stays loaded while the back foot catches up.
        (INK, [(93,76),(100,76),(105,80),(108,84),(112,87),(114,92),
               (111,98),(106,99),(102,96),(98,92),(95,88),(91,82)]),
        ('#442834', [(94,78),(100,78),(104,81),(107,86),(111,89),
                         (112,92),(109,97),(106,97),(102,94),(99,91),(97,87),(93,82)]),
        ('#7b4e58', [(96,79),(100,79),(104,82),(104,85),(101,86),(97,84)]),
        ('#b0766a', [(98,80),(101,80),(103,82),(101,84),(98,83)]),
        # Right elbow folds back as the sword comes down and across the hip.
        (INK, [(70,69),(78,70),(81,75),(78,81),(72,84),(66,85),(63,88),
               (65,92),(65,97),(61,101),(56,99),(53,95),(52,90),(54,84),
               (59,78),(65,73)]),
        ('#442834', [(70,71),(77,71),(79,75),(76,80),(71,82),(65,83),(61,88),
                         (62,93),(63,96),(60,99),(57,98),(55,94),(54,90),(56,85),(60,79),(66,74)]),
        ('#6c414b', [(70,73),(75,73),(77,76),(74,79),(69,81),(65,80),(65,77)]),
        ('#b0766a', [(71,73),(75,74),(75,77),(72,78),(68,78),(68,76)]),
        ('#7b4e58', [(60,81),(64,80),(65,83),(62,85),(59,87),(58,91),(56,91),(56,88)]),
        ('#c49283', [(59,83),(62,81),(64,82),(62,84),(58,87),(57,86)]),
    ])
    draw = ImageDraw.Draw(image)
    draw.line([(66,77),(69,74),(71,73),(74,74)], fill='#c49283')
    draw.line([(65,79),(68,81),(72,80)], fill='#8e5f5e')
    place_rigid(image, plate, (121,101), (113,96), 8)
    sword(image, blade, (61,93), -16)
    return image


def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Sera mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready, load, contact, reset = [
        inked(original.crop((x,CELL,x+CELL,2*CELL))) for x in range(0,4*CELL,CELL)
    ]
    body, plate = split(contact, SHIELD)
    body, blade = split(body, BLADE)
    extra = [plant(body, plate, blade), brake(body, plate, blade)]
    atlas = Image.new('RGBA', (4*CELL,3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(extra):
        atlas.paste(cel, (i*CELL,2*CELL))
    atlas.save(output/'sera-open-gate.webp', lossless=True, exact=True, method=6, quality=100)

    sheet = Image.new('RGB', (6*CELL,CELL), KEY)
    for i, cel in enumerate([ready,load,extra[0],contact,extra[1],reset]):
        sheet.paste(cel, (i*CELL,0), cel)
    sheet.save(output/'open-gate-pursuit.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
