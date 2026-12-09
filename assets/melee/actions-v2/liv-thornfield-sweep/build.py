"""Draw Liv's sweep transitions on the source pixel grid and pack the cels."""
import argparse
import hashlib
from math import atan2, cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
CLEAR = (0, 0, 0, 0)
APPROVED_SHA = '609bab79e7b0621b200c7e673001494ed657278a3b44b00c66f877ef5ce4a41b'

def inked(image):
    old = (11, 6, 11, 255)
    new = (26, 18, 24, 255)
    result = Image.new('RGBA', image.size)
    result.putdata([new if pixel == old else pixel for pixel in image.get_flattened_data()])
    return result

def mask_part(image, outline):
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    part = Image.new('RGBA', image.size)
    part.paste(image, mask=mask)
    return part

def layers(draw, details):
    for color, points in details:
        draw.polygon(points, fill=color)

def planted_coat(contact, rise, step):
    # Lift the waist independently of the boots. Sample the approved hem,
    # lamellar folds and leg clusters onto integer rows, keeping soles at 143.
    part = mask_part(contact, [(18,120),(35,100),(55,94),(63,93),
                               (72,97),(78,100),(87,105),(107,117),
                               (109,144),(14,144)])
    result = Image.new('RGBA', part.size)
    for y in range(93 - rise, 144):
        height = (143 - y) / (50 + rise)
        sy = min(143, y + round(rise * height))
        x = round(step * (1 - height))
        result.paste(part.crop((0, sy, CELL, sy + 1)), (x, y))
    return result

def glaive(image, ready, butt, angle):
    # One 96-pixel shaft. Rotate the approved crescent about its metal socket.
    direction = radians(angle)
    ux, uy = cos(direction), sin(direction)

    def at(run, side=0):
        return (round(butt[0] + ux * run - uy * side),
                round(butt[1] + uy * run + ux * side))

    draw = ImageDraw.Draw(image)
    def slat(start, end, top, bottom, color):
        draw.polygon([at(start, top), at(end, top), at(end, bottom), at(start, bottom)], fill=color)

    slat(-1, 97, -2.3, 2.3, INK)
    slat(0, 96, -1.3, 1.3, '#4e3234')
    slat(1, 95, -.85, .1, '#7f5758')
    for start, width in [(1, 2), (9, 2), (82, 4), (92, 4)]:
        slat(start, start + width, -2, 2, '#332125')
        slat(start, start + width, -.85, 0, '#b48b87')
    draw.point(at(2, -.9), fill='#d6ae9c')

    edge = ready.crop((109, 53, 128, 68))
    delta = direction - atan2(-52, 72)
    c, s = cos(delta), sin(delta)
    x, y = at(96)
    blade = edge.transform(image.size, Image.Transform.AFFINE, (
        c, s, 2 - c*x - s*y,
        -s, c, 8 + s*x - c*y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(blade)
    return at

def hand(image, point, near):
    x, y = point
    def shift(points):
        return [(x + dx, y + dy) for dx, dy in points]
    layers(ImageDraw.Draw(image), [
        (INK, shift([(-5,-2),(-3,-5),(2,-5),(4,-3),(5,1),(2,4),(-3,4),(-5,1)])),
        ('#a87258', shift([(-4,-2),(-2,-4),(2,-4),(3,-2),(4,1),(2,3),(-3,3)])),
        ('#eeb186' if near else '#d29f8d', shift([(-3,-2),(-1,-4),(2,-3),(3,0),(1,2),(-2,2)])),
        ('#f7c9a6' if near else '#c29275', shift([(-2,-3),(1,-3),(2,-2),(0,0),(-2,-1)])),
    ])

def lean_in(ready, contact):
    image = planted_coat(contact, 6, 8)
    # Torso wound over the leading knee. Keep the face and long braid intact.
    upper = mask_part(contact, [(38,91),(53,72),(74,54),(98,55),(100,77),
                                (91,81),(86,85),(79,86),(78,91),(70,95),(54,92)])
    image.alpha_composite(upper, (-4, -6))
    draw = ImageDraw.Draw(image)
    layers(draw, [
        (INK, [(61,80),(70,82),(75,89),(72,94),(64,97),(56,95),(54,91),(56,86)]),
        ('#584040', [(61,81),(69,83),(72,89),(71,92),(64,95),(57,94),(56,91),(58,86)]),
        ('#7f5758', [(61,84),(67,85),(69,88),(66,90),(60,89),(57,91),(58,87)]),
        ('#a88d5b', [(58,92),(63,93),(70,91),(70,92),(63,94)]),
        (INK, [(76,74),(81,76),(88,82),(93,85),(101,88),(106,92),(105,97),
               (101,99),(93,96),(85,95),(77,91),(73,84),(73,78)]),
        ('#422b30', [(76,76),(80,77),(87,83),(93,87),(101,90),(104,93),(103,97),
                     (99,97),(92,94),(85,93),(79,90),(75,84),(75,79)]),
        ('#664744', [(77,77),(81,79),(87,85),(94,89),(93,92),(89,92),(82,89),(78,85),(76,81)]),
        ('#8c6769', [(79,81),(83,81),(90,87),(88,89),(85,88),(81,85)]),
        ('#98786d', [(92,90),(96,90),(100,92),(102,94),(101,96),(97,95)]),
        ('#b48b87', [(95,90),(99,91),(100,93),(97,93)]),
    ])
    at = glaive(image, ready, (29, 89), 5)
    hand(image, at(31), False)
    hand(image, at(74), True)
    return image

def lift_out(ready, contact, settled):
    image = planted_coat(contact, 8, 10)
    # Trim the two old shaft pixels at the edge of the lifted coat mask.
    ImageDraw.Draw(image).line([(91, 100), (92, 100)], fill=CLEAR)
    # Leave the knee flexed while the back hand reels the haft under the hip.
    upper = mask_part(settled, [(42,80),(44,58),(57,46),(69,41),(82,46),(86,57),
                                (82,68),(83,74),(78,82),(76,91),(65,95),(58,91),(49,84)])
    image.alpha_composite(upper, (1, 5))
    draw = ImageDraw.Draw(image)
    layers(draw, [
        (INK, [(76,77),(83,77),(88,80),(92,78),(96,77),(100,79),(100,84),
               (95,88),(89,89),(83,88),(78,85),(75,82)]),
        ('#422b30', [(77,78),(82,78),(88,82),(93,79),(97,79),(99,81),(97,85),
                     (92,87),(88,88),(81,86),(77,83)]),
        ('#664744', [(78,79),(82,80),(87,84),(89,85),(84,86),(80,84)]),
        ('#98786d', [(90,82),(95,79),(97,80),(97,83),(92,85),(89,85)]),
        (INK, [(62,73),(69,74),(73,78),(73,83),(69,88),(66,91),(69,96),
               (71,100),(68,105),(62,106),(58,101),(59,96),(56,90),(55,83),(57,77)]),
        ('#422b30', [(62,75),(69,75),(71,78),(71,82),(67,87),(64,91),(67,96),
                      (69,100),(66,104),(63,104),(60,100),(61,95),(58,90),(57,83),(59,78)]),
        ('#664744', [(61,77),(67,76),(70,78),(68,82),(63,86),(63,91),(64,96),(62,97),
                      (59,91),(59,83)]),
        ('#8c6769', [(62,77),(67,77),(68,79),(65,81),(61,82),(59,85),(59,81)]),
        ('#98786d', [(63,95),(66,96),(68,100),(66,102),(63,101),(61,99)]),
        ('#b48b87', [(63,96),(66,97),(67,99),(65,99),(62,98)]),
    ])
    draw.line([(58,87),(61,85),(64,85)], fill='#332125')
    draw.line([(59,88),(62,87)], fill='#98786d')
    at = glaive(image, ready, (33, 122), -33)
    hand(image, at(37), True)
    hand(image, at(76), False)
    return image

def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Liv mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the original 4 by 2 mastery atlas')
    ready, load, contact, settled = [
        inked(original.crop((x, 0, x + CELL, CELL))) for x in range(0, 4 * CELL, CELL)
    ]
    extra = [lean_in(ready, contact), lift_out(ready, contact, settled)]
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    for index, cel in enumerate(extra):
        atlas.paste(cel, (index * CELL, 2 * CELL))
    atlas.save(output / 'liv-thornfield.webp', lossless=True, exact=True, method=6, quality=100)

    proof = Image.new('RGB', (6 * CELL, CELL), KEY)
    for index, cel in enumerate([ready, load, extra[0], contact, extra[1], settled]):
        proof.paste(cel, (index * CELL, 0), cel)
    proof.save(output / 'thornfield-sweep.png', optimize=True)

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
