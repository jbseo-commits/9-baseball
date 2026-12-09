"""Draw two in-between poses of the approved swordswoman on the 160px grid."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path
from PIL import Image, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA256 = 'e82b823578c4c2c01d2ec140006b03851af869daa71f6443251f6e3f08140675'

def ink_normalized(cel):
    pixels = cel.load()
    for y in range(cel.height):
        for x in range(cel.width):
            if pixels[x, y] == (20, 14, 18, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return cel

def cut_upper(active, right_edge):
    upper = active.crop((0, 60, CELL, 126))
    pen = ImageDraw.Draw(upper)
    # Remove the fully extended right sleeve, hand, and saber from the old pose.
    pen.polygon([(108, 43), (121, 37), (159, 37), (159, 65), (right_edge, 65),
                 (right_edge, 54), (103, 49)], fill=(0, 0, 0, 0))
    return upper

def saber(cel, hand, degrees):
    # Draw on the authored pixel grid. All parts share the same rotating axis
    # through the right hand and keep a fixed length from pommel to point.
    draw = ImageDraw.Draw(cel)
    a = radians(degrees)
    ax, ay = cos(a), sin(a)
    x0, y0 = hand

    def project(points):
        return [(round(x0 + x * ax - y * ay), round(y0 + x * ay + y * ax)) for x, y in points]

    for tone, pixels in [
        (INK, [(4,-2),(21,-2),(34,-1),(37,0),(34,2),(22,3),(4,3)]),
        ('#957f7a', [(7,-1),(24,-1),(34,0),(36,0),(32,1),(22,2),(6,2)]),
        ('#bea394', [(7,0),(25,0),(34,0),(28,1),(18,1),(6,1)]),
        ('#f2e2d6', [(6,-1),(20,-1),(32,0),(35,0),(16,0),(6,0)]),
        ('#e0d6d6', [(16,0),(25,0),(28,1),(19,1)]),
        (INK, [(-6,-2),(4,-2),(3,-5),(5,-6),(7,-4),(7,5),(5,6),(3,5),(3,2),(-6,2),(-8,0)]),
        ('#53404a', [(-6,-1),(4,-1),(4,1),(-6,1),(-7,0)]),
        ('#936c4c', [(4,-4),(5,-5),(6,-3),(6,4),(5,5),(4,3)]),
        ('#cca46a', [(5,-4),(6,-3),(5,0),(4,0)]),
    ]:
        draw.polygon(project(pixels), fill=tone)
    draw.point(project([(-6,0)])[0], fill='#c09e80')

def gauntlet(draw, x, y):
    def at(points):
        return [(x + px, y + py) for px, py in points]

    draw.polygon(at([(-5,-3),(-3,-5),(0,-5),(2,-4),(4,-2),(4,2),(2,4),(-2,4),(-4,2)]), fill=INK)
    draw.polygon(at([(-4,-2),(-2,-4),(1,-4),(3,-2),(3,1),(1,3),(-2,2)]), fill='#a18165')
    draw.polygon(at([(-3,-2),(-1,-4),(1,-3),(2,-2),(1,1),(-1,1)]), fill='#e0a37f')
    draw.line(at([(-2,-2),(0,-3),(2,-2)]), fill='#f2d2bb')
    draw.point((x + 1, y), fill='#f0bf9b')

def plant(windup, active):
    cel = Image.new('RGBA', (CELL, CELL))
    cel.alpha_composite(windup.crop((0, 99, CELL, CELL)), (0, 99))
    cel.alpha_composite(cut_upper(active, 101), (-9, 50))
    draw = ImageDraw.Draw(cel)
    # Front of the arm rolls in with the shoulder. Keep the far hand within the
    # body silhouette and let the right wrist carry the rigid weapon.
    for tone, cluster in [
        (INK, [(91,87),(98,87),(101,91),(106,93),(110,93),(113,97),
               (113,101),(109,104),(104,103),(99,100),(93,99),(89,95),(89,91)]),
        ('#432a31', [(91,89),(97,88),(100,92),(106,94),(110,94),(112,98),
                    (110,102),(106,102),(101,99),(94,98),(91,95)]),
        ('#5a484b', [(92,89),(96,89),(99,92),(102,94),(101,97),(97,96),(93,95),(91,93)]),
        ('#a18165', [(95,89),(97,89),(99,92),(98,94),(95,93),(94,92)]),
        ('#866d68', [(101,95),(104,94),(108,96),(106,100),(103,99),(101,98)]),
        ('#d5b29d', [(103,95),(106,96),(107,97),(105,97),(103,96)]),
        ('#7f5f45', [(106,98),(110,97),(110,101),(108,101)]),
    ]:
        draw.polygon(cluster, fill=tone)
    draw.line([(94,97),(96,96),(98,96)], fill='#2c2026')
    draw.line([(99,99),(101,98),(102,99)], fill='#b68c60')
    hand = (112, 99)
    saber(cel, hand, -21)
    gauntlet(ImageDraw.Draw(cel), *hand)
    return cel

def settle(active, recovery):
    cel = Image.new('RGBA', (CELL, CELL))
    tail = recovery.crop((0, 119, 105, CELL))
    cel.alpha_composite(tail, (0, 119))
    cel.alpha_composite(active.crop((31, 126, 61, CELL)), (37, 126))
    # The upper body drops toward the final crouch while the front leg folds.
    cel.alpha_composite(cut_upper(active, 104), (3, 69))
    draw = ImageDraw.Draw(cel)
    for tone, cluster in [
        (INK, [(103,119),(110,119),(115,123),(117,129),(118,135),(122,137),
               (130,138),(132,141),(129,143),(112,143),(108,140),(107,132),(101,130)]),
        ('#2c2026', [(103,120),(109,120),(114,124),(115,130),(117,137),(122,138),
                    (128,139),(129,141),(118,142),(112,141),(110,138),(109,131),(104,129)]),
        ('#53404a', [(104,122),(109,121),(113,124),(113,129),(111,132),(108,129),(104,127)]),
        ('#7f5f45', [(108,123),(112,123),(114,126),(113,129),(110,128),(108,126)]),
        ('#c09e80', [(109,123),(111,123),(113,126),(112,127),(110,126)]),
        ('#5a484b', [(111,131),(113,130),(116,136),(115,138),(112,137)]),
        ('#a18165', [(114,137),(116,136),(120,138),(125,139),(126,140),(118,140)]),
        ('#725a52', [(116,140),(127,140),(128,141),(117,142),(114,141)]),
        (INK, [(102,108),(109,109),(113,114),(117,117),(123,121),(126,126),
               (128,128),(127,132),(122,135),(116,134),(111,131),(108,127),
               (102,123),(98,118),(98,112)]),
        ('#432a31', [(101,111),(107,110),(112,115),(116,119),(122,123),(125,127),
                    (125,131),(121,133),(116,132),(112,129),(109,125),(104,122),(100,118)]),
        ('#625058', [(102,111),(107,111),(110,114),(110,117),(108,119),(105,118),(101,115)]),
        ('#8d6d59', [(105,111),(108,112),(110,115),(108,117),(106,116),(104,114)]),
        ('#866d68', [(110,119),(113,118),(117,121),(120,123),(117,126),(114,125),(111,123)]),
        ('#d5b29d', [(113,119),(116,120),(118,122),(116,122),(113,121)]),
        ('#a18165', [(117,127),(119,124),(123,126),(124,129),(121,131),(119,131)]),
    ]:
        draw.polygon(cluster, fill=tone)
    draw.line([(104,119),(107,118),(109,119)], fill='#2c2026')
    draw.line([(115,127),(117,126),(118,127)], fill='#c09e80')
    hand = (121, 130)
    saber(cel, hand, 15)
    gauntlet(ImageDraw.Draw(cel), *hand)
    return cel

def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA256:
        raise ValueError('Use the approved black swordswoman mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected the 4 by 2 mastery atlas')
    cels = [original.crop((x, 0, x+CELL, CELL)) for x in range(0, 4 * CELL, CELL)]
    ready, windup, active, recovery = [ink_normalized(c.copy()) for c in cels]
    extra = [plant(windup, active), settle(active, recovery)]

    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original, (0, 0))
    for i, cel in enumerate(extra):
        atlas.paste(cel, (i * CELL, 2 * CELL))
    atlas.save(output / 'hero-two-step.webp', lossless=True, exact=True, method=6)

    original_strip = Image.new('RGB', (6 * CELL, CELL), KEY)
    for i, cel in enumerate([ready, windup, extra[0], active, extra[1], recovery]):
        original_strip.paste(cel, (i * CELL, 0), cel)
    original_strip.save(output / 'bloodless-step.png', optimize=True)

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
