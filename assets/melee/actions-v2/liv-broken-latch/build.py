"""Draw Liv's hook catch and pullback on the approved pixel grid."""
import argparse
import hashlib
from math import atan2, cos, radians, sin
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

CELL = 160
INK = '#1a1218'
KEY = '#ff00ff'
APPROVED_SHA = '609bab79e7b0621b200c7e673001494ed657278a3b44b00c66f877ef5ce4a41b'


def inked(cel):
    old = (11, 6, 11, 255)
    new = (26, 18, 24, 255)
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x, y] == old:
                pixels[x, y] = new
    return cel


def mask_part(image, outline):
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    part = image.copy()
    part.putalpha(ImageChops.multiply(image.getchannel('A'), mask))
    return part


def paint(image, layers):
    draw = ImageDraw.Draw(image)
    for tone, polygon in layers:
        draw.polygon(polygon, fill=tone)


def stance(contact, rear, lead, hip):
    # Keep the approved boots planted. Shift the lead shin toward the hip
    # and taper the displacement from the boot back into the split coat.
    lower = mask_part(contact, [(49,95),(72,92),(80,94),(96,105),(108,123),
                                (120,144),(28,144),(32,130),(43,113)])
    image = Image.new('RGBA', lower.size)
    before, after = lower.load(), image.load()
    for y in range(92 - hip, 144):
        weight = (143-y) / (51+hip)
        row = y+round(hip*weight)
        for x in range(CELL):
            if not before[x,row][3]:
                continue
            back = min(1,max(0,(72-x)/36))
            front = min(1,max(0,(x-80)/24))
            px = x+round((rear*back - lead*front)*(1-weight))
            after[px,y] = before[x,row]
    return image


def torso(image, source, outline, offset):
    # Preserve the approved face and braid, with the leather coat extending
    # down to the hips under the moving front and rear forearms.
    dx, dy = offset

    def at(points):
        return [(dx+x,dy+y) for x,y in points]

    paint(image, [
        (INK, at([(61,75),(75,73),(83,78),(86,85),(84,94),(88,99),
                  (84,104),(72,105),(59,101),(54,96),(56,86)])),
        ('#422b30', at([(62,77),(74,75),(81,79),(84,85),(82,94),(86,99),
                         (82,102),(72,103),(60,99),(56,95),(58,86)])),
        ('#664744', at([(63,79),(73,77),(79,80),(81,85),(79,92),(80,96),
                         (76,100),(65,99),(61,95),(61,87)])),
        ('#7f5758', at([(64,81),(69,80),(76,82),(77,86),(75,91),(70,93),(65,91)])),
        ('#a88d5b', at([(63,95),(69,93),(76,94),(83,95),(84,97),(78,96),(69,95),(63,97)])),
    ])
    image.alpha_composite(mask_part(source, outline), offset)


def haft(image, head, butt, degrees):
    # One rigid 97-pixel shaft. Keep the original crescent outline and
    # rotate its pixels around the socket as the angle changes.
    angle = radians(degrees)
    ux, uy = cos(angle), sin(angle)

    def at(run, side=0):
        return (round(butt[0]+ux*run-uy*side),round(butt[1]+uy*run+ux*side))

    def slat(first,last,top,bottom,ink):
        return ink, [at(first,top),at(last,top),at(last,bottom),at(first,bottom)]

    paint(image, [
        slat(-1,98,-2.3,2.6,INK),
        slat(0,97,-1.4,1.5,'#4e3234'),
        slat(1,96,-.8,.15,'#7f5758'),
        slat(4,7,-2,2,'#332125'),
        slat(4,7,-.85,0,'#b48b87'),
        slat(84,87,-2,2,'#332125'),
        slat(84,87,-.85,0,'#b48b87'),
        slat(92,94,-2,2,'#332125'),
        slat(92,94,-.8,0,'#d6ae9c'),
    ])
    turn = angle-atan2(-43,88)
    c, s = cos(turn), sin(turn)
    x, y = at(97)
    blade = head.transform(image.size, Image.Transform.AFFINE, (
        c,s,120-c*x-s*y,
        -s,c,49+s*x-c*y,
    ),resample=Image.Resampling.NEAREST)
    image.alpha_composite(blade)
    return at


def grip(image, center, near):
    x,y = center

    def at(points):
        return [(x+dx,y+dy) for dx,dy in points]

    paint(image, [
        (INK, at([(-5,-2),(-3,-5),(1,-5),(4,-3),(5,0),(3,4),
                  (0,5),(-4,3),(-5,1)])),
        ('#a87258', at([(-4,-2),(-2,-4),(1,-4),(3,-2),(4,0),
                         (2,3),(0,4),(-3,2)])),
        ('#eeb186' if near else '#d29f8d', at([(-3,-2),(-1,-4),(2,-3),
                                               (3,-1),(1,2),(-2,2)])),
        ('#f7c9a6' if near else '#edba9f', at([(-2,-3),(1,-3),(2,-1),
                                               (0,0),(-2,-1)])),
    ])


def raise_hook(load, contact, head):
    image = stance(contact, rear=1, lead=3, hip=0)
    torso(image, load, [(42,66),(52,55),(61,43),(80,43),(88,53),(86,65),
                        (81,70),(80,77),(82,83),(77,90),(61,90),(56,83),
                        (49,80),(44,76)], (0,1))
    paint(image, [
        # Front arm reaches along the shaft while the forward knee takes weight.
        (INK, [(76,65),(82,66),(86,70),(88,75),(94,79),(99,79),
               (102,83),(101,87),(97,89),(92,88),(87,85),(82,83),(78,78),(75,72)]),
        ('#332125', [(77,67),(81,68),(85,72),(86,77),(93,81),(98,81),
                         (100,83),(99,86),(96,87),(92,86),(88,83),(83,81),(80,78),(77,72)]),
        ('#664744', [(79,68),(82,69),(84,73),(84,77),(89,81),(88,83),
                         (84,81),(81,77),(79,73)]),
        ('#98786d', [(91,82),(94,81),(98,82),(99,84),(97,86),(94,85)]),
        ('#b48b87', [(93,82),(97,82),(98,83),(96,84),(93,84)]),
        # Near elbow hangs under the braid and lifts the haft across the belt.
        (INK, [(57,65),(64,65),(69,69),(71,74),(70,79),(67,82),
               (65,86),(65,91),(68,94),(67,98),(62,101),(57,98),
               (54,94),(55,88),(55,81),(53,76),(54,70)]),
        ('#422b30', [(58,66),(64,67),(68,70),(69,74),(68,77),(65,81),
                         (63,86),(63,92),(66,95),(65,98),(62,99),(58,97),
                         (56,94),(57,88),(57,81),(55,76),(56,70)]),
        ('#664744', [(59,67),(64,68),(67,71),(67,75),(63,78),(60,83),
                         (59,88),(58,92),(57,89),(58,81),(56,76),(57,70)]),
        ('#8c6769', [(58,70),(62,68),(65,70),(65,72),(62,74),(58,74)]),
        ('#98786d', [(58,91),(61,90),(63,92),(65,95),(63,97),(60,96),(57,94)]),
        ('#b48b87', [(59,91),(61,91),(63,93),(61,94),(59,93)]),
    ])
    point = haft(image, head, (31,103), -17)
    grip(image, point(32), True)
    grip(image, point(68), False)
    return image


def pull_back(reset, contact, head):
    image = stance(contact, rear=4, lead=8, hip=2)
    torso(image, reset, [(42,59),(50,48),(61,42),(72,43),(84,48),
                         (86,58),(81,66),(80,73),(77,82),(75,89),
                         (67,92),(58,91),(53,85),(48,81),(42,78)],
          (-4,3))
    paint(image, [
        # Tuck the upper forearm in to disengage the crescent before the step.
        (INK, [(73,68),(79,69),(83,73),(85,77),(90,80),(93,84),
               (91,88),(86,89),(81,86),(77,82),(73,77),(71,73)]),
        ('#332125', [(74,70),(79,71),(81,74),(83,79),(89,82),(91,84),
                         (90,87),(86,87),(82,84),(78,81),(75,77),(73,73)]),
        ('#664744', [(76,72),(79,72),(81,75),(81,78),(85,81),(83,83),
                         (80,81),(77,78),(75,75)]),
        ('#98786d', [(86,81),(89,82),(91,84),(89,86),(86,85),(83,83)]),
        ('#b48b87', [(86,81),(89,82),(89,83),(87,83),(85,82)]),
        # The back hand draws the haft down past the rear hip.
        (INK, [(55,68),(61,68),(65,72),(66,77),(64,82),(62,87),
               (63,93),(67,96),(71,98),(72,103),(68,107),(62,107),
               (57,103),(54,99),(52,93),(51,87),(51,78),(52,73)]),
        ('#422b30', [(55,70),(60,70),(63,73),(64,77),(62,81),(60,87),
                         (61,94),(66,98),(70,100),(70,103),(67,105),(62,105),
                         (58,102),(56,98),(54,92),(53,87),(53,79),(54,74)]),
        ('#664744', [(56,72),(60,72),(62,74),(62,77),(59,82),(57,87),
                         (57,92),(55,91),(55,86),(55,79)]),
        ('#8c6769', [(56,74),(59,72),(61,74),(59,77),(56,78)]),
        ('#98786d', [(60,95),(63,94),(67,98),(69,100),(67,102),(63,101),(59,98)]),
        ('#b48b87', [(61,95),(64,96),(66,98),(64,99),(61,98)]),
    ])
    point = haft(image, head, (49,129), -54)
    grip(image, point(34), True)
    grip(image, point(62), False)
    return image


def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA:
        raise ValueError('Use the approved Liv mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4*CELL,2*CELL):
        raise ValueError('Expected the approved two-row atlas')
    ready,load,contact,reset = [
        inked(original.crop((x,CELL,x+CELL,2*CELL))) for x in range(0,4*CELL,CELL)
    ]
    head = mask_part(contact, [(117,41),(128,39),(136,44),(138,52),
                               (137,55),(132,53),(128,50),(124,52),(118,53),(116,49)])
    extra = [raise_hook(load,contact,head),pull_back(reset,contact,head)]
    atlas = Image.new('RGBA',(4*CELL,3*CELL))
    atlas.paste(original)
    for i,cel in enumerate(extra):
        atlas.paste(cel,(i*CELL,2*CELL))
    atlas.save(output/'liv-broken-latch.webp',lossless=True,exact=True,method=6,quality=100)

    sheet = Image.new('RGB',(6*CELL,CELL),KEY)
    for i,cel in enumerate([ready,load,extra[0],contact,extra[1],reset]):
        sheet.paste(cel,(i*CELL,0),cel)
    sheet.save(output/'broken-latch.png',optimize=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source',type=Path)
    cli.add_argument('output',type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    generate(args.source,args.output)
