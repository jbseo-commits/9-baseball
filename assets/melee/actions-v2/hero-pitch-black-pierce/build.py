"""Author the two Pitch-black Pierce transitions on the 160-pixel grid."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = 'e82b823578c4c2c01d2ec140006b03851af869daa71f6443251f6e3f08140675'


def normalize_ink(cel):
    old = (20, 14, 18, 255)
    new = (26, 18, 24, 255)
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == old:
                pixels[x, y] = new
    return cel


def mask_part(cel, polygon):
    mask = Image.new('L', cel.size)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    part = Image.new('RGBA', cel.size)
    part.paste(cel, mask=mask)
    return part


def draw_layers(image, layers):
    pen = ImageDraw.Draw(image)
    for tone, polygon in layers:
        pen.polygon(polygon, fill=tone)


def supporting_stance(contact, rear_step, hem_shift):
    # The planted leading boot stays fixed. Move the rear foot and taper the
    # displacement back to the hip so the silhouette follows the weight shift.
    body = mask_part(contact, [(10,97),(53,94),(84,98),(91,101),(95,105),
                               (111,111),(119,144),(19,144),(12,120)])
    result = Image.new('RGBA', body.size)
    before = body.load()
    after = result.load()
    for y in range(94, 144):
        shift = hem_shift if y < 119 else rear_step
        for x in range(CELL):
            if before[x, y][3]:
                offset = round(shift * max(0, min(1, (78 - x) / 48)))
                after[x + offset, y] = before[x, y]
    return result


def head_and_mail(contact, scarf_shift):
    # Keep the exact face plate, hair, trailing scarf and pauldron. The removed
    # sleeve begins below the face at x94; both forearms are drawn separately.
    upper = mask_part(contact, [(23,72),(62,62),(107,61),(108,88),
                                (103,91),(96,91),(94,94),(94,99),
                                (91,103),(89,108),(77,109),(63,107),
                                (41,105),(22,103)])
    result = Image.new('RGBA', upper.size)
    before = upper.load()
    after = result.load()
    for y in range(61, 110):
        for x in range(CELL):
            if before[x, y][3]:
                offset = round(scarf_shift * max(0, min(1, (76 - x) / 50)))
                after[x + offset, y] = before[x, y]
    return result


def sword(image, contact, grip, angle):
    # The same rigid blade and guard rotate around the hand at native res.
    forward = contact.crop((114, 89, 159, 102))
    radians_from_contact = radians(angle)
    c, s = cos(radians_from_contact), sin(radians_from_contact)
    x, y = grip

    def at(run, side):
        return (round(x + c * run - s * side), round(y + s * run + c * side))

    draw = ImageDraw.Draw(image)
    draw.polygon([at(-8,-1),at(5,-1),at(5,2),at(-8,2),at(-9,1)], fill=INK)
    draw.line([at(-7,0),at(5,0)], fill='#53404a')
    draw.point(at(-7,0), fill='#c09e80')
    blade = forward.transform(image.size, Image.Transform.AFFINE, (
        c, s, -1 - c*x - s*y,
        -s, c, 5 + s*x - c*y,
    ), resample=Image.Resampling.NEAREST)
    image.alpha_composite(blade)

    def glove(tone, points):
        ImageDraw.Draw(image).polygon([(x + dx,y + dy) for dx,dy in points], fill=tone)

    glove(INK, [(-5,-2),(-2,-4),(1,-4),(4,-2),(4,2),(2,4),(-3,3),(-5,1)])
    glove('#a18165', [(-4,-2),(-2,-3),(1,-3),(3,-1),(3,2),(1,3),(-3,2)])
    glove('#e0a37f', [(-2,-2),(0,-3),(2,-2),(2,0),(1,2),(-2,1)])
    glove('#f2d2bb', [(-2,-2),(0,-3),(2,-2),(1,-1)])


def commit(contact):
    # Set the front foot before the right elbow opens along the blade line.
    image = supporting_stance(contact, rear_step=9, hem_shift=5)
    image.alpha_composite(head_and_mail(contact, 5), (-3, 2))
    draw_layers(image, [
        (INK, [(77,96),(83,99),(83,103),(78,107),(73,109),(69,109),
               (67,106),(68,103),(73,102)]),
        ('#53404a', [(77,98),(81,100),(81,103),(76,106),(72,108),(69,107),(69,105),(74,103)]),
        ('#866d68', [(75,102),(77,100),(79,101),(77,104),(73,106),(71,106)]),
        ('#a18165', [(69,105),(72,105),(73,106),(71,108),(69,107)]),
        (INK, [(85,91),(91,91),(94,94),(100,92),(106,91),(110,93),
               (110,98),(107,100),(101,99),(95,101),(89,102),(85,100),(83,96)]),
        ('#432a31', [(85,93),(91,92),(94,96),(100,94),(106,93),(108,95),
                     (107,98),(101,98),(95,99),(89,101),(86,99),(85,96)]),
        ('#5a484b', [(86,94),(90,94),(92,97),(91,99),(88,100),(86,98)]),
        ('#866d68', [(95,96),(100,95),(104,94),(104,96),(101,97),(94,99)]),
        ('#d5b29d', [(96,96),(100,95),(103,95),(100,96),(97,97)]),
        ('#b68c60', [(101,97),(103,96),(104,97),(103,98),(101,98)]),
    ])
    sword(image, contact, (107, 94), -2)
    # Drop two isolated mask-edge pixels at the hair and scarf tips.
    image.putpixel((70, 68), (0, 0, 0, 0))
    image.putpixel((63, 87), (0, 0, 0, 0))
    return image


def retract(contact):
    # Fold the right elbow against the ribs while the blade clears the point.
    image = supporting_stance(contact, rear_step=13, hem_shift=9)
    image.alpha_composite(head_and_mail(contact, 15), (-6, -3))
    draw_layers(image, [
        (INK, [(75,93),(81,95),(83,100),(82,105),(79,110),(75,113),(71,111),
               (71,107),(75,103),(74,99)]),
        ('#432a31', [(76,95),(80,96),(82,100),(80,105),(78,109),(75,111),
                     (73,110),(73,107),(77,103),(76,100)]),
        ('#866d68', [(77,101),(80,99),(81,101),(79,105),(76,108),(75,107)]),
        ('#a18165', [(75,108),(77,108),(77,110),(75,111),(73,110)]),
        (INK, [(83,89),(89,89),(93,92),(94,95),(97,94),(102,90),(106,90),
               (108,94),(105,98),(101,99),(97,102),(91,103),(87,101),(84,97)]),
        ('#432a31', [(85,91),(89,90),(92,93),(92,97),(96,97),(101,93),(105,92),
                     (106,94),(104,96),(100,98),(96,101),(91,102),(87,99),(85,96)]),
        ('#625058', [(86,91),(90,92),(92,96),(90,99),(88,98),(86,95)]),
        ('#866d68', [(94,99),(97,97),(100,94),(103,94),(102,96),(98,98),(96,100)]),
        ('#d5b29d', [(96,97),(99,95),(102,94),(101,96),(97,98)]),
        ('#b68c60', [(100,96),(102,94),(104,95),(103,97),(101,97)]),
    ])
    sword(image, contact, (104, 93), -23)
    return image


def generate(source, out):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved swordswoman mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the original two-row atlas')
    ready, load, contact, settled = [
        normalize_ink(original.crop((x, CELL, x + CELL, 2 * CELL))) for x in range(0, 4 * CELL, CELL)
    ]
    extra = [commit(contact), retract(contact)]
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    for index, cel in enumerate(extra):
        atlas.paste(cel, (index * CELL, 2 * CELL))
    atlas.save(out / 'hero-pierce.webp', lossless=True, exact=True, method=6, quality=100)

    strip = Image.new('RGB', (6 * CELL, CELL), KEY)
    for index, cel in enumerate([ready, load, extra[0], contact, extra[1], settled]):
        strip.paste(cel, (index * CELL, 0), cel)
    strip.save(out / 'pitch-black-pierce.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
