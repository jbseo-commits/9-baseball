"""Draw Sera's Iron Gate load and press on the approved 160-pixel grid."""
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


def load_the_shield(body, plate, blade):
    # Set the leading heel and close the left elbow before the shield meets the shot.
    image = feet_and_tabard(body, lift=1, rear=2, front=2)
    waist_and_heel(image, 1)
    armor(body, image, (-3, -4))
    paint(image, [
        (INK, [(99,82),(105,82),(110,86),(114,91),(117,96),(116,101),
               (113,104),(108,104),(104,100),(100,95),(97,89)]),
        ('#442834', [(100,84),(105,84),(109,87),(112,91),(115,97),(114,101),
                     (111,102),(108,102),(105,98),(102,94),(99,89)]),
        ('#7b4e58', [(103,86),(106,85),(109,88),(111,91),(109,93),(106,92),(103,90)]),
        ('#b0766a', [(105,86),(107,86),(109,88),(108,90),(106,89)]),
        (INK, [(74,77),(81,78),(86,82),(84,87),(79,91),(72,93),(66,93),
               (62,96),(61,99),(57,102),(53,100),(51,97),(51,92),(55,87),(61,82),(67,79)]),
        ('#442834', [(74,79),(81,80),(84,83),(82,87),(78,89),(72,91),(66,91),
                     (60,95),(59,99),(56,100),(53,97),(53,93),(57,88),(62,84),(68,81)]),
        ('#6c414b', [(71,80),(77,80),(81,83),(80,86),(75,89),(70,89),(67,86),(68,83)]),
        ('#b0766a', [(72,81),(76,81),(79,83),(77,85),(73,86),(70,85),(70,83)]),
        ('#7b4e58', [(60,87),(65,85),(68,87),(65,90),(61,92),(58,95),(55,95),(56,91)]),
        ('#c49283', [(59,88),(63,86),(65,87),(63,89),(60,90),(57,93)]),
    ])
    draw = ImageDraw.Draw(image)
    draw.line([(68,83),(71,81),(74,80),(78,82)], fill='#c49283')
    draw.line([(67,87),(70,89),(74,89)], fill='#8e5f5e')
    sword(image, blade, (56, 96), 9)
    place_rigid(image, plate, (121, 101), (117, 101), 5)
    return image


def drive_through(body, plate, blade):
    # Follow the shield forward while the rear foot closes the stance.
    image = feet_and_tabard(body, lift=5, rear=15, front=2)
    waist_and_heel(image, 6)
    armor(body, image, (-1, -8))
    paint(image, [
        (INK, [(102,78),(108,78),(113,81),(117,85),(121,87),(124,91),
               (125,95),(122,99),(117,99),(111,96),(107,93),(102,90),(100,84)]),
        ('#442834', [(103,80),(108,80),(112,83),(116,87),(120,89),(122,92),
                     (123,95),(120,97),(116,97),(111,94),(108,91),(104,88),(102,84)]),
        ('#7b4e58', [(105,81),(109,81),(112,83),(115,87),(113,89),(109,88),(106,86)]),
        ('#b0766a', [(107,81),(110,82),(112,84),(110,86),(108,85)]),
        (INK, [(75,73),(82,73),(87,78),(86,83),(83,88),(77,91),(72,92),
               (68,96),(65,98),(60,98),(56,95),(55,91),(57,86),(61,81),(68,77)]),
        ('#442834', [(76,75),(82,75),(85,79),(84,83),(81,87),(76,89),(71,90),
                     (67,94),(64,96),(60,96),(57,94),(57,91),(59,87),(63,82),(69,78)]),
        ('#6c414b', [(73,76),(79,75),(83,78),(82,82),(78,85),(73,86),(69,83),(70,79)]),
        ('#b0766a', [(73,77),(78,76),(81,78),(80,81),(76,83),(72,82),(71,80)]),
        ('#7b4e58', [(63,83),(68,82),(70,84),(67,88),(63,90),(60,94),(58,92),(59,87)]),
        ('#c49283', [(62,84),(66,83),(68,84),(65,87),(61,89),(59,89)]),
    ])
    draw = ImageDraw.Draw(image)
    draw.line([(69,79),(73,77),(76,76),(79,77)], fill='#c49283')
    draw.line([(69,83),(73,86),(77,85)], fill='#8e5f5e')
    sword(image, blade, (62, 92), 17)
    place_rigid(image, plate, (121, 101), (126, 96), 12)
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
    extra = [load_the_shield(body, plate, blade), drive_through(body, plate, blade)]
    atlas = Image.new('RGBA', (4*CELL,3*CELL))
    atlas.paste(original)
    for i, cel in enumerate(extra):
        atlas.paste(cel, (i*CELL,2*CELL))
    atlas.save(output/'sera-iron-gate-drive.webp', lossless=True, exact=True, method=6, quality=100)

    sheet = Image.new('RGB', (6*CELL,CELL), KEY)
    for i, cel in enumerate([ready,load,extra[0],contact,extra[1],reset]):
        sheet.paste(cel, (i*CELL,0), cel)
    sheet.save(output/'iron-gate-breakthrough.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
