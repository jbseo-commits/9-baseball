"""Author the two Iron Point transitions on the 160-pixel grid."""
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


def plant(contact):
    image = supporting_stance(contact, rear_step=7, hem_shift=6)
    image.alpha_composite(head_and_mail(contact, 10), (-3, -2))
    draw_layers(image, [
        (INK, [(78,96),(84,98),(86,102),(83,105),(78,108),(72,111),(69,110),(68,106),(73,102)]),
        ('#53404a', [(78,97),(83,99),(84,102),(82,104),(77,107),(72,109),(70,108),(70,106),(74,103)]),
        ('#866d68', [(75,101),(79,99),(81,101),(79,104),(75,106),(72,106)]),
        ('#a18165', [(72,105),(75,105),(76,107),(72,109),(70,108)]),
        (INK, [(86,88),(92,89),(95,92),(101,91),(106,90),(109,93),
               (109,97),(106,100),(101,100),(96,100),(90,101),(85,99),(83,94)]),
        ('#432a31', [(86,89),(91,90),(94,94),(100,93),(105,92),(107,95),
                     (106,98),(101,99),(96,98),(90,100),(86,98),(85,94)]),
        ('#5a484b', [(87,90),(91,91),(93,95),(92,98),(88,98),(86,95)]),
        ('#866d68', [(95,95),(100,94),(103,93),(105,95),(102,97),(98,97),(94,98)]),
        ('#d5b29d', [(95,95),(100,94),(102,94),(101,95),(96,96)]),
        ('#b68c60', [(99,96),(100,95),(102,97),(101,98),(100,98)]),
    ])
    sword(image, contact, (106, 94), -8)
    return image


def withdraw(contact):
    image = supporting_stance(contact, rear_step=11, hem_shift=8)
    image.alpha_composite(head_and_mail(contact, 12), (-5, 1))
    draw_layers(image, [
        (INK, [(80,94),(87,97),(89,102),(86,106),(82,110),(77,113),(73,111),(72,107),(76,102)]),
        ('#432a31', [(81,96),(86,98),(88,102),(85,105),(81,109),(77,111),(74,110),(74,107),(77,103)]),
        ('#866d68', [(80,99),(84,99),(85,102),(81,105),(78,107),(77,105)]),
        ('#a18165', [(78,107),(80,108),(78,111),(75,110),(75,108)]),
        (INK, [(85,90),(91,91),(94,95),(95,99),(99,101),(103,101),
               (106,104),(106,108),(102,111),(97,110),(93,106),(89,104),(85,100),(83,95)]),
        ('#432a31', [(85,92),(90,92),(92,95),(93,100),(98,103),(103,103),(104,106),
                     (102,109),(98,109),(94,105),(90,103),(86,99),(85,96)]),
        ('#625058', [(85,94),(89,93),(91,96),(92,100),(90,102),(87,98)]),
        ('#866d68', [(93,101),(96,102),(99,104),(98,107),(95,105),(92,103)]),
        ('#d5b29d', [(94,101),(97,102),(99,104),(97,104),(94,103)]),
        ('#b68c60', [(98,105),(99,104),(102,105),(101,107),(99,107)]),
    ])
    sword(image, contact, (102, 106), 18)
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
    extra = [plant(contact), withdraw(contact)]
    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original)
    for index, cel in enumerate(extra):
        atlas.paste(cel, (index * CELL, 2 * CELL))
    atlas.save(out / 'hero-vigil.webp', lossless=True, exact=True, method=6, quality=100)

    strip = Image.new('RGB', (6 * CELL, CELL), KEY)
    for index, cel in enumerate([ready, load, extra[0], contact, extra[1], settled]):
        strip.paste(cel, (index * CELL, 0), cel)
    strip.save(out / 'vigil-lockdown.png', optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
