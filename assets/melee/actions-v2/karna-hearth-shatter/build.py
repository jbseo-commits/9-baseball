"""Karna's two drawn in-betweens, assembled on the native sprite grid."""
import argparse
import hashlib
from math import atan2, cos, hypot, sin
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA256 = '4c2af1d21f777ddd79bb08829fb90c848e0598d06f5282b7caf7f81fa489d49f'

def normalize_ink(image):
    pixels = image.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == (29, 16, 24, 255):
                pixels[x, y] = (26, 18, 24, 255)
    return image

def erase(image, contours):
    image = image.copy()
    draw = ImageDraw.Draw(image)
    for outline in contours:
        draw.polygon(outline, fill=(0, 0, 0, 0))
    return image

def band(draw, layers):
    for tone, points in layers:
        draw.polygon(points, fill=tone)

def keep_head(active):
    outline = [(125,116),(140,116),(144,120),(144,144),(116,144),(116,138),
               (122,134),(120,131),(121,127),(126,124),(126,120)]
    mask = Image.new('L', active.size)
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    image = active.copy()
    image.putalpha(ImageChops.multiply(image.getchannel('A'), mask))
    return image.crop((115,116,145,145))

def haft(cel, steel, butt, eye):
    draw = ImageDraw.Draw(cel)
    dx, dy = eye[0] - butt[0], eye[1] - butt[1]
    length = hypot(dx, dy)
    ux, uy = dx / length, dy / length

    def p(t, side):
        return (round(butt[0] + ux*t - uy*side), round(butt[1] + uy*t + ux*side))

    def beam(first, last, fore, aft, tone):
        draw.polygon([p(first,fore),p(last,fore),p(last,aft),p(first,aft)],fill=tone)

    beam(0,length+2,-2.6,2.6,INK)
    beam(1,length,-1.5,1.8,'#89493a')
    beam(2,length-1,-1.3,.05,'#b87662')
    beam(5,length-3,-1.2,-.3,'#d08969')
    for where in [3,length-5]:
        beam(where,where+2,-2,2,'#361c24')
        beam(where,where+2,-1.1,-.4,'#ab5f4b')

    # Transfer the approved head rigidly around its socket, with nearest
    # neighbor samples. No second blade or new edge length is introduced.
    angle = atan2(dy,dx) - atan2(18,79)
    c, s = cos(angle), sin(angle)
    x, y = eye
    turned = steel.transform(cel.size, Image.Transform.AFFINE, (
        c,s,10-c*x-s*y,
        -s,c,14+s*x-c*y,
    ), resample=Image.Resampling.NEAREST)
    cel.alpha_composite(turned)
    return p

def grip(draw, x, y):
    def around(points):
        return [(x+i,y+j) for i,j in points]
    band(draw, [
        (INK, around([(-6,-2),(-3,-6),(1,-6),(4,-3),(5,0),(4,3),(1,5),(-3,4),(-5,1)])),
        ('#894b40', around([(-4,-2),(-2,-5),(2,-4),(4,-1),(3,2),(1,4),(-2,3)])),
        ('#dc8762', around([(-3,-3),(-1,-5),(2,-3),(3,-1),(1,2),(-2,2)])),
        ('#f7a982', around([(-2,-3),(0,-4),(2,-2),(1,0),(-1,0)])),
    ])
    draw.line(around([(-1,1),(1,1),(2,0)]), fill='#ee9874')

def drive(load, active, steel):
    source = erase(active, [
        [(77,99),(91,97),(104,109),(159,110),(159,159),(83,159),(82,124),
         (70,119),(65,114),(73,110)],
        [(38,108),(48,104),(64,107),(72,112),(69,119),(43,119)],
    ])
    cel = Image.new('RGBA', (CELL,CELL))
    cel.alpha_composite(load.crop((0,100,CELL,CELL)),(0,100))
    cel.alpha_composite(source.crop((0,61,CELL,114)),(-3,50))
    draw = ImageDraw.Draw(cel)
    band(draw, [
        (INK, [(79,77),(84,76),(89,80),(94,79),(98,74),(103,72),(106,76),(105,81),(97,90),
               (91,93),(84,90),(79,86)]),
        ('#894b40', [(80,79),(84,78),(88,82),(94,81),(99,75),(103,75),(103,79),
                    (96,88),(92,91),(87,88),(81,84)]),
        ('#cd785e', [(83,79),(86,80),(89,84),(94,84),(98,80),(99,82),(96,87),
                    (91,89),(85,86),(82,83)]),
        ('#ee9874', [(91,84),(94,84),(97,81),(97,83),(94,87),(91,87)]),
        (INK, [(56,73),(64,74),(69,79),(68,85),(71,87),(74,87),(79,83),(83,83),
               (86,86),(83,91),(78,96),(72,98),(67,98),(61,95),(56,89),(53,82)]),
        ('#894b40', [(57,75),(64,75),(67,79),(66,84),(69,89),(74,89),(79,85),
                    (83,85),(84,87),(81,91),(77,94),(71,97),(66,95),(61,93),(57,87),(55,81)]),
        ('#dc8762', [(59,75),(64,76),(66,80),(63,84),(64,90),(68,94),(72,94),
                    (77,91),(79,92),(75,94),(71,95),(66,94),(61,91),(57,86),(57,81)]),
        ('#f7a982', [(58,77),(63,77),(64,79),(62,82),(60,85),(57,83),(57,80)]),
        ('#6c3d3a', [(75,88),(78,86),(81,84),(83,86),(81,90),(77,92)]),
        ('#d08969', [(76,88),(80,85),(82,86),(81,87),(78,90)]),
    ])
    along = haft(cel, steel, (49,100),(125,62))
    draw = ImageDraw.Draw(cel)
    grip(draw, *along(36,0))
    grip(draw, *along(59,0))
    draw.point((44,93),fill=(0,0,0,0))
    return cel

def lever(load, settled, steel):
    source = erase(settled, [
        [(44,103),(60,96),(78,98),(94,102),(159,101),(159,159),(36,159),(38,114)],
        [(78,87),(86,92),(93,99),(91,109),(80,110),(72,101)],
    ])
    cel = Image.new('RGBA', (CELL,CELL))
    # Keep the planted boot positions from the raised stance. The retained
    # low torso still leans over the haft as the legs take the load.
    cel.alpha_composite(load.crop((0,101,CELL,CELL)),(0,101))
    cel.alpha_composite(source.crop((0,52,CELL,118)),(-3,46))
    draw = ImageDraw.Draw(cel)
    band(draw, [
        (INK, [(79,84),(83,85),(87,90),(88,95),(92,103),(90,108),(86,110),(81,107),
               (78,100),(76,93),(75,87)]),
        ('#894b40', [(79,85),(82,87),(85,90),(86,96),(90,103),(89,106),(86,108),
                    (83,106),(80,99),(78,92),(77,87)]),
        ('#dc8762', [(79,86),(81,88),(84,91),(84,97),(88,103),(86,105),(83,104),
                     (81,98),(79,93),(78,88)]),
        ('#f7a982', [(80,87),(82,89),(83,92),(82,94),(80,92),(79,89)]),
        (INK, [(55,77),(63,78),(65,84),(62,90),(62,95),(66,98),(70,98),(73,100),
               (74,105),(70,109),(64,109),(57,105),(53,100),(51,94),(52,85)]),
        ('#894b40', [(56,79),(62,80),(63,84),(60,90),(60,96),(64,100),(68,100),(71,101),
                    (72,105),(69,107),(64,107),(58,104),(55,99),(53,93),(54,85)]),
        ('#dc8762', [(57,79),(61,81),(61,84),(58,89),(58,96),(62,100),(65,103),(64,105),
                    (59,103),(56,99),(55,93),(55,86)]),
        ('#f7a982', [(56,82),(59,80),(60,82),(59,85),(57,88),(55,87)]),
        ('#6a3c3d', [(61,98),(64,99),(70,101),(70,105),(67,106),(63,103)]),
        ('#d0764d', [(62,99),(64,100),(68,101),(68,102),(64,102)]),
    ])
    along = haft(cel,steel,(41,97),(122,119))
    draw = ImageDraw.Draw(cel)
    grip(draw,*along(29,0))
    grip(draw,*along(50,0))
    draw.point((68,59),fill=(0,0,0,0))
    return cel

def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA256:
        raise ValueError('Use the approved Karna mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4*CELL,2*CELL):
        raise ValueError('Expected the original 4 by 2 mastery atlas')
    cels = [normalize_ink(original.crop((x,0,x+CELL,CELL))) for x in range(0,4*CELL,CELL)]
    ready, load, active, settled = cels
    steel = keep_head(active)
    joins = [drive(load,active,steel),lever(load,settled,steel)]

    atlas = Image.new('RGBA',(4*CELL,3*CELL))
    atlas.paste(original,(0,0))
    for i, cel in enumerate(joins):
        atlas.paste(cel,(i*CELL,2*CELL))
    atlas.save(output/'karna-hearth.webp',lossless=True,exact=True,method=6,quality=100)

    review = Image.new('RGB',(6*CELL,CELL),KEY)
    for i,cel in enumerate([ready,load,joins[0],active,settled,joins[1]]):
        review.paste(cel,(i*CELL,0),cel)
    review.save(output/'hearth-shatter.png',optimize=True)

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source',type=Path)
    cli.add_argument('output',type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    generate(args.source,args.output)
