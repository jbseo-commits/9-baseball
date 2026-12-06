#!/usr/bin/env python3
"""Paint original melee class sprites on the native 160 px grid."""
from dataclasses import dataclass, replace
from hashlib import sha256
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/melee/playable-v1"
CELL = 160
PIVOT = [80, 144]
INK = "#19151e"
BLACK_LEATHER = ("#272329", "#37313b", "#544653", "#796068")
SKIN = ("#6d4849", "#a26b50", "#cf986c", "#ecc59a")
STEEL = ("#3c414d", "#68727d", "#a2b3b8", "#dae2d8")
TRIM = ("#604035", "#9b6b47", "#c29561", "#ead1a0")
HAIR = ("#2b2028", "#40303b", "#625365", "#947789")
COPPER = ("#4a3032", "#79463b", "#b47051", "#dda978")
OXIDE = ("#3b232d", "#62323f", "#904957", "#b66965")
TEAL = ("#18343e", "#265661", "#3d7c7e", "#83b6ab")
SLATE = ("#303747", "#495565", "#747f8e", "#aaaeba")
WOOD = "#35292c"

PALETTES = {
    "slugger": {"armor": COPPER, "cloth": OXIDE, "hair": ("#33232b", "#4d3335", "#714c3f", "#9e6a49")},
    "spray": {"armor": SLATE, "cloth": TEAL, "hair": HAIR},
}


@dataclass(frozen=True)
class Pose:
    head: tuple
    hip: tuple
    rear: tuple
    front: tuple
    mid: tuple
    angle: int
    off: tuple = (59, 93)
    off_angle: int = 192
    cloak: int = 0


SLUG = Pose((83, 53), (80, 106), (53, 143), (111, 143), (91, 94), 33)
SPRAY = Pose((84, 50), (81, 104), (60, 143), (104, 143), (102, 79), -24, (65, 92), 171)


def xy(point):
    return tuple(round(c) for c in point)


def add(point, dx, dy):
    return (point[0] + dx, point[1] + dy)


def at(point, destination, p):
    return (point[0] + (destination[0] - point[0]) * p, point[1] + (destination[1] - point[1]) * p)


def vector(angle):
    return (math.cos(math.radians(angle)), math.sin(math.radians(angle)))


def along(point, direction, amount):
    return add(point, direction[0] * amount, direction[1] * amount)


def axis(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = max(1, math.hypot(dx, dy))
    return dx / length, dy / length


def poly(draw, points, color, outline=None):
    draw.polygon([xy(p) for p in points], fill=color, outline=outline)


def line(draw, points, color, width=1):
    draw.line([xy(p) for p in points], fill=color, width=width)


def cluster(draw, center, shape, color, outline=None):
    poly(draw, [add(center, *p) for p in shape], color, outline)


def capsule(draw, a, b, wa, wb, colors):
    dx, dy = axis(a, b)
    perpendicular = -dy, dx
    side = lambda p, w: along(p, perpendicular, w)
    poly(draw, [side(a, -wa), side(b, -wb), side(b, wb), side(a, wa)], colors[1], INK)
    poly(draw, [side(a, wa - 1), side(b, wb - 1), side(b, 0), side(a, wa * .27)], colors[0])
    poly(draw, [side(a, -wa + 1), side(b, -wb + 1), side(b, -wb * .25), side(a, -wa * .18)], colors[2])
    line(draw, [side(at(a, b, .12), -wa + 2), side(at(a, b, .70), -wb + 2)], colors[3])


def boots(draw, knee, foot, cloth, armor, heavy, rear=False):
    x, y = foot
    upper = add(foot, -2 if rear else 0, -9)
    capsule(draw, knee, upper, 7 if heavy else 5, 5, BLACK_LEATHER)
    capsule(draw, at(knee, upper, .14), at(knee, upper, .75), 6 if heavy else 4, 4, armor)
    cluster(draw, knee, [(-6, -3), (-2, -6), (4, -5), (7, -2), (4, 3), (-3, 4)], armor[1], INK)
    line(draw, [add(knee, -4, -2), add(knee, -2, -4), add(knee, 3, -3)], armor[3])
    toe = 14 if heavy else 12
    cluster(draw, (x, y), [(-6, -9), (3, -10), (6, -6), (toe-2, -5), (toe, -1),
                           (toe-1, 0), (-7, 0), (-8, -2)], BLACK_LEATHER[1], INK)
    cluster(draw, (x, y), [(-5, -8), (2, -9), (4, -4), (-4, -3)], armor[2])
    line(draw, [(x+4, y-4), (x+toe-2, y-4), (x+toe-1, y-2)], armor[2])
    line(draw, [(x-5, y-2), (x+toe-3, y-2)], BLACK_LEATHER[2])


def blade(draw, hand, angle, length, width, heavy):
    d = vector(angle)
    n = (-d[1], d[0])
    along_blade = lambda t, w=0: along(along(hand, d, t), n, w)
    # The long sword has a clear boxed shoulder and wide fuller; the dagger tapers early.
    grip = [along_blade(-11, -2), along_blade(8, -2), along_blade(8, 2), along_blade(-11, 2)]
    poly(draw, grip, WOOD, INK)
    line(draw, [along_blade(-9, -1), along_blade(6, -1)], TRIM[2])
    line(draw, [along_blade(-10, -2), along_blade(-10, 2)], TRIM[1], 2)
    crest = length * (.77 if heavy else .65)
    outer = [along_blade(6, -width), along_blade(crest, -width), along_blade(length, -.5),
             along_blade(length-6, width*.65), along_blade(8, width)]
    poly(draw, outer, STEEL[1], INK)
    poly(draw, [along_blade(8, -width+1), along_blade(crest, -width+1),
                along_blade(length-3, -.5), along_blade(crest, 0), along_blade(9, 0)], STEEL[2])
    line(draw, [along_blade(10, -width+1), along_blade(crest-2, -width+1),
                along_blade(length-3, -1)], STEEL[3])
    line(draw, [along_blade(12, 1), along_blade(crest, 1)], STEEL[0])
    poly(draw, [along_blade(4, -width-3), along_blade(9, -width-1), along_blade(8, width+2),
                along_blade(4, width+3)], TRIM[1], INK)
    line(draw, [along_blade(5, -width-2), along_blade(6, width+2)], TRIM[3])
    return along_blade(length)


def face(draw, part, center):
    ink = PALETTES[part]["hair"]
    if part == "spray":
        cluster(draw, center, [(-10, -7), (-17, -9), (-19, -3), (-16, 4), (-14, 2),
                                (-11, 9), (-7, 5)], ink[1], INK)
        line(draw, [add(center, -15, -7), add(center, -17, -2), add(center, -14, 1)], ink[2])
        line(draw, [add(center, -15, 1), add(center, -13, 3)], TEAL[3], 2)
    cluster(draw, center, [(-9, -9), (-3, -13), (7, -11), (12, -6), (12, -1), (16, 3),
                            (12, 5), (11, 10), (4, 13), (-4, 10), (-10, 3)], SKIN[1], INK)
    cluster(draw, center, [(0, -8), (8, -8), (11, -2), (10, 1), (14, 3), (10, 4),
                            (9, 8), (5, 10), (2, 8), (3, 4)], SKIN[2])
    cluster(draw, center, [(-11, -7), (-7, -11), (-3, -14), (4, -15), (10, -11), (13, -6),
                            (9, -6), (7, -3), (2, -5), (0, 2), (-3, 4), (-4, 10), (-9, 7)],
            ink[1], INK)
    line(draw, [add(center, -8, -7), add(center, -4, -10), add(center, 3, -12),
                add(center, 7, -10)], ink[2], 2)
    line(draw, [add(center, -3, -10), add(center, 2, -11)], ink[3])
    cluster(draw, center, [(-3, 1), (0, 0), (1, 4), (-1, 6), (-4, 4)], SKIN[2], SKIN[0])
    line(draw, [add(center, 7, 0), add(center, 10, 0)], INK)
    draw.point(xy(add(center, 8, 1)), SKIN[3])
    line(draw, [add(center, 9, 6), add(center, 11, 6)], SKIN[0])
    if part == "slugger":
        cluster(draw, center, [(0, 7), (5, 8), (10, 7), (10, 11), (7, 15), (2, 13), (-2, 9)], ink[0], INK)
        line(draw, [add(center,1,9),add(center,5,11),add(center,8,10)], ink[2])
        cluster(draw, center, [(-12,-5),(-11,-11),(-7,-15),(-1,-16),(7,-14),(10,-10),
                                (4,-9),(-3,-10),(-7,-6),(-7,3),(-11,4)], COPPER[1], INK)
        line(draw, [add(center,-11,-10),add(center,-7,-14),add(center,-1,-15),add(center,6,-13)], COPPER[3])
        cluster(draw, center, [(-10,-3),(-5,-3),(-3,3),(-4,9),(-8,8),(-10,4)], COPPER[2], INK)
        line(draw, [add(center,-8,-1),add(center,-6,2),add(center,-6,5)], COPPER[3])
    else:
        line(draw, [add(center,-11,-7),add(center,-2,-10),add(center,6,-8)], TEAL[2], 2)
        line(draw, [add(center,-8,-6),add(center,-2,-8),add(center,3,-7)], TEAL[3])
        draw.point(xy(add(center,-5,7)), TRIM[3])
        cluster(draw, center, [(-4,6),(1,5),(6,6),(11,5),(11,9),(5,13),(-1,11)], TEAL[0], INK)
        line(draw, [add(center,0,7),add(center,5,9),add(center,9,7)], TEAL[2])
    line(draw, [add(center, 5, 4), add(center, 8, 4)], SKIN[3])


def elbow(shoulder, hand, bend):
    reach = math.dist(shoulder, hand)
    mid = at(shoulder, hand, .48)
    d = axis(shoulder, hand)
    return along(mid, (-d[1], d[0]), bend * max(3, 11 - reach / 5))


def arm(draw, shoulder, hand, bend, armor, thick, near=False):
    e = elbow(shoulder, hand, bend)
    w = 7 if thick else 5
    capsule(draw, shoulder, e, w, 5, BLACK_LEATHER)
    capsule(draw, e, hand, w-1, 4, armor)
    cluster(draw, e, [(-4, -4), (3, -4), (5, 0), (1, 4), (-4, 2)], armor[1], INK)
    if near:
        x, y = shoulder
        cluster(draw, (x, y), [(-w-2,-4),(-w,-8),(0,-11),(w,-7),(w+2,0),(w-2,6),(-3,7),(-w-1,3)], armor[1], INK)
        line(draw, [(x-w,y-3),(x-w+2,y-6),(x-1,y-8),(x+w-2,y-5)], armor[3], 2)
        line(draw, [(x-w+1,y+3),(x-2,y+5),(x+w-2,y+2)], armor[0], 2)
        draw.point(xy((x-3,y-3)), TRIM[3])
        draw.point(xy((x+3,y-1)), TRIM[2])
    return e


def glove(draw, point, armor):
    cluster(draw, point, [(-4,-2),(-2,-4),(2,-4),(5,-1),(4,3),(1,5),(-4,2)], BLACK_LEATHER[1], INK)
    cluster(draw, point, [(-2,-2),(2,-3),(4,0),(2,2),(-2,1)], armor[2])
    line(draw, [add(point,-1,-2),add(point,2,-1)], armor[3])
    line(draw, [add(point,-2,2),add(point,1,3)], TRIM[1])


def paint(part, pose):
    img = Image.new("RGBA", (CELL, CELL))
    d = ImageDraw.Draw(img)
    heavy = part == "slugger"
    colors = PALETTES[part]
    armor, cloth = colors["armor"], colors["cloth"]
    h, hip = pose.head, pose.hip
    chest = at(add(h,-2,20), hip, .22)
    shoulder = add(h,-2,20)
    span = 18 if heavy else 13
    cp = pose.cloak
    # Back panels and waist cloth carry the asymmetry at game size.
    hem = min(29 if heavy else 49, 141 - shoulder[1])
    cluster(d, shoulder, [(-10,-2),(-18,5),(-24-cp,15),(-28-cp,hem-4),
                         (-15-cp,hem-8),(-8-cp,hem),
                         (1,20)], cloth[1], INK)
    cluster(d, shoulder, [(-12,4),(-20-cp,14),(-25-cp,hem-8),
                         (-15-cp,hem-11),(-9,10)], cloth[2])
    line(d, [add(shoulder,-13,6),add(shoulder,-18-cp,15),add(shoulder,-21-cp,hem-10)], cloth[3])
    if heavy:
        cluster(d, shoulder, [(-11,-6),(-20,-3),(-24,3),(-24,9),(-19,9),(-16,6),(-14,8),
                                (-9,5),(-7,0)], TRIM[1], INK)
        line(d, [add(shoulder,-21,2),add(shoulder,-17,-3),add(shoulder,-11,-4)], TRIM[3], 2)
        line(d, [add(shoulder,-21,4),add(shoulder,-18,6),add(shoulder,-13,2)], TRIM[0])
    else:
        # Split travelling coat and the conspicuous narrow shoulder ribbon.
        cluster(d, shoulder, [(-9,0),(-19,2),(-28-cp,11),(-38-cp,14),(-33-cp,17),
                               (-22-cp,14),(-15,8),(-7,6)], cloth[2], INK)
        line(d, [add(shoulder,-16,3),add(shoulder,-26-cp,10),add(shoulder,-34-cp,14)], cloth[3])
    rear_knee = add(at(hip,pose.rear,.48), 1 if heavy else 3,-1)
    front_knee = add(at(hip,pose.front,.47), 5 if heavy else 8,-2)
    capsule(d, add(hip,-7,4), rear_knee, 9 if heavy else 7, 7, BLACK_LEATHER)
    boots(d, rear_knee, pose.rear, cloth, armor, heavy, True)
    capsule(d, add(hip,6,3), front_knee, 10 if heavy else 8, 7, BLACK_LEATHER)
    boots(d, front_knee, pose.front, cloth, armor, heavy)
    cluster(d, hip, [(-14,-8),(12,-8),(17,2),(12,13),(5,14),(0,9),
                    (-6,16),(-16,10),(-17,1)], armor[0], INK)
    cluster(d, hip, [(-13,-3),(-6,-4),(-2,5),(-7,12),(-14,8)], armor[2])
    cluster(d, hip, [(5,-4),(13,-3),(14,4),(10,10),(5,10),(1,4)], armor[1])
    if heavy:
        for offset in (-7, 0, 7):
            line(d, [add(hip,offset-2,4),add(hip,offset,9),add(hip,offset+3,8)], armor[3])
            d.point(xy(add(hip,offset+1,4)),TRIM[3])
    else:
        coat = min(25, 142 - hip[1])
        cluster(d, hip, [(-9,-2),(-1,-2),(-4,14),(-8,coat),(-14,coat-2),(-11,13)], cloth[1], INK)
        line(d, [add(hip,-6,1),add(hip,-8,12),add(hip,-11,coat-3)], cloth[3])
        cluster(d, hip, [(6,0),(11,0),(19,16),(15,19),(10,12)], cloth[0], INK)
        line(d, [add(hip,9,4),add(hip,14,13),add(hip,17,16)], cloth[2])
    # Neck and breastplate. The collar and face never change handedness.
    cluster(d, h, [(-6,7),(7,7),(7,22),(-8,22),(-8,13)], SKIN[0], INK)
    poly(d, [add(shoulder,-span+3,-4),add(shoulder,span-2,-5),add(shoulder,span+2,8),
             add(hip,12,1),add(hip,-12,2),add(shoulder,-span-1,9)], armor[1], INK)
    poly(d, [add(shoulder,-span+5,-2),add(shoulder,8,-3),add(shoulder,12,3),
             add(chest,4,7),add(chest,-10,4),add(shoulder,-span+2,5)], armor[2])
    line(d, [add(shoulder,-span+7,-2),add(shoulder,-4,-4),add(shoulder,8,-2)], armor[3], 2)
    poly(d, [add(chest,-13,5),add(chest,10,6),add(hip,9,-4),add(hip,-9,-3)], armor[0])
    line(d, [add(chest,-10,7),add(chest,-2,10),add(chest,7,8)], armor[2], 2)
    if heavy:
        line(d, [add(chest,-11,-3),add(chest,-4,0),add(chest,6,-2)], armor[3], 2)
        line(d, [add(chest,-12,2),add(chest,-5,5),add(chest,5,3)], armor[2])
        line(d, [add(chest,-3,1),add(chest,-3,5)], armor[0])
        # Riveted, overlapping plates keep the torso readable in the gate lighting.
        for v in (4,8,12):
            poly(d,[add(chest,-10,v),add(chest,-4,v+2),add(chest,7,v),
                    add(chest,6,v+3),add(chest,-4,v+5),add(chest,-10,v+2)], armor[1], armor[0])
            line(d,[add(chest,-9,v+1),add(chest,-4,v+3),add(chest,5,v+1)], armor[2])
        line(d,[add(shoulder,-13,1),add(chest,-10,8),add(hip,-10,-4)], armor[3])
        for x in (-8,5):
            d.point(xy(add(chest,x,8)),TRIM[3])
    else:
        poly(d,[add(shoulder,-8,1),add(shoulder,-3,-2),add(hip,11,-4),add(hip,8,0)],cloth[0],INK)
        line(d,[add(shoulder,-6,1),add(chest,2,7),add(hip,9,-3)],cloth[3])
        line(d,[add(chest,-10,2),add(chest,-5,7),add(hip,-8,-4)],armor[2])
        line(d,[add(chest,-8,10),add(chest,-5,13),add(hip,-7,-6)],cloth[2])
        cluster(d,add(chest,1,7),[(-1,-2),(2,-1),(2,2),(0,3),(-1,1)],TRIM[2],INK)
    cluster(d, h, [(-10,11),(-6,12),(7,11),(10,15),(6,20),(-5,19),(-11,16)], cloth[1], INK)
    line(d, [add(h,-8,13),add(h,-4,15),add(h,6,13)], cloth[3])
    line(d, [add(hip,-12,-1),add(hip,12,-1)], WOOD, 4)
    line(d, [add(hip,-11,-2),add(hip,11,-2)], TRIM[1], 1)
    cluster(d, add(hip,0,-2), [(-3,-2),(4,-2),(4,2),(-3,2)], TRIM[2], INK)
    face(d, part, h)

    front = pose.mid
    back = along(front, vector(pose.angle), -7) if heavy else pose.off
    far_shoulder = add(shoulder,-span+3,5)
    near_shoulder = add(shoulder,span-5,3)
    arm(d, far_shoulder, back, 1, armor, heavy)
    if not heavy:
        blade(d, back, pose.off_angle, 26, 2.6, False)
        glove(d, back, armor)
    tip = blade(d, front, pose.angle, 58 if heavy else 39, 5.4 if heavy else 3.2, heavy)
    if heavy:
        glove(d, back, armor)
    arm(d, near_shoulder, front, 1 if heavy else -1, armor, heavy, True)
    glove(d, front, armor)

    sockets = [far_shoulder, h, near_shoulder, elbow(far_shoulder,back,1),
               chest, front, rear_knee, hip, front_knee]
    points = {"feet":list(PIVOT), "grip":list(xy(front)), "tip":list(xy(tip)),
              "offGrip":list(xy(back)), "zones":[list(xy(p)) for p in sockets]}
    return img, points


def move(base, **change):
    return replace(base, **change)


def common(base, heavy):
    return {
        "idle": ([base, move(base, head=add(base.head,0,-1), cloak=-1)], [430,450], True),
        "ready": ([move(base,head=add(base.head,0,3),hip=add(base.hip,0,2),angle=19 if heavy else -30,
                        mid=add(base.mid,-2,-4))], [240], True),
        "guard_high": ([move(base,mid=(91,44),angle=2,off=(72,66),off_angle=-100)], [180], False),
        "guard_mid": ([move(base,mid=(110,94),angle=-83,off=(70,84),off_angle=-105)], [180], False),
        "guard_low": ([move(base,head=add(base.head,4,9),hip=add(base.hip,-2,9),
                            mid=(88,119),angle=-14,off=(63,113),off_angle=175)], [175], False),
        "advance": ([move(base,head=add(base.head,4,2),front=add(base.front,4,-5),hip=add(base.hip,2,1)),
                     move(base,head=add(base.head,8,1),front=add(base.front,9,0),hip=add(base.hip,5,4)),
                     move(base,head=add(base.head,5,2),rear=add(base.rear,7,-4),hip=add(base.hip,4,2)),
                     base], [92,104,99,110], False),
        "stop": ([move(base,head=add(base.head,2,4),hip=add(base.hip,1,5),front=add(base.front,5,0),cloak=2),
                  base], [115,145], False),
        "retreat": ([move(base,head=add(base.head,-3,1),rear=add(base.rear,-5,-5),hip=add(base.hip,-3,1)),
                     move(base,head=add(base.head,-6,1),rear=add(base.rear,-8,0),front=add(base.front,-4,-5),hip=add(base.hip,-4,2)),
                     base], [110,110,140], False),
        "hurt_high": ([move(base,head=add(base.head,-8,-2),hip=add(base.hip,-2,1),mid=add(base.mid,-8,5),cloak=3), base], [130,170], False),
        "hurt_mid": ([move(base,head=add(base.head,-4,7),hip=add(base.hip,-2,4),mid=add(base.mid,-7,8),cloak=4),base], [135,170], False),
        "hurt_low": ([move(base,head=add(base.head,-1,12),hip=add(base.hip,-2,11),mid=add(base.mid,-5,8)), base], [145,165], False),
        "victory": ([base,move(base,head=add(base.head,0,-4),hip=add(base.hip,0,-4),mid=(99,81),angle=-75,off=(64,94),off_angle=143)], [185,650], False),
        "defeat": ([base,move(base,head=(81,84),hip=(76,122),rear=(54,143),front=(100,143),mid=(86,131),angle=-6,off=(65,123),off_angle=155)], [170,750], False),
    }


def slugger():
    b = SLUG
    states = common(b,True)
    charge = move(b, head=(79,55),hip=(73,107),rear=(50,143),front=(109,143),mid=(83,76),angle=-141,cloak=1)
    load = move(b, head=(78,60),hip=(70,113),rear=(50,143),front=(111,139),mid=(80,78),angle=-158,cloak=2)
    plant = move(b, head=(85,57),hip=(79,111),rear=(50,143),front=(117,143),mid=(85,77),angle=-162,cloak=3)
    impact = move(b, head=(94,54),hip=(88,109),rear=(50,143),front=(117,143),mid=(97,81),angle=10,cloak=6)
    follow = move(b, head=(91,60),hip=(88,111),rear=(50,143),front=(117,143),mid=(91,101),angle=25,cloak=3)
    settle = move(b, head=(85,55),hip=(81,109),rear=(54,143),front=(112,143),mid=(90,100),angle=29)
    states["heavy_counter"] = ([charge,load,plant,impact,follow,settle,b], [135,155,106,115,155,145,190],False)
    for height, action in {
        "high":move(impact,mid=(94,65),angle=-42,head=(90,56)),
        "mid":move(impact,mid=(96,84),angle=-8,head=(92,54)),
        "low":move(follow,mid=(90,111),angle=-18,head=(89,61)),
    }.items():
        states[f"parry_{height}"] = ([states[f"guard_{height}"][0][0],action,b],[95,125,150],False)
    return states, {"heavy_counter": {"plant":2,"contact":3}}


def spray():
    b = SPRAY
    states = common(b,False)
    load = move(b,head=(78,52),hip=(78,108),rear=(58,143),front=(107,140),mid=(95,87),angle=193,off=(66,76),off_angle=-92,cloak=1)
    plant = move(b,head=(88,50),hip=(85,107),rear=(58,143),front=(115,143),mid=(105,86),angle=-112,off=(65,94),off_angle=166,cloak=4)
    pitches = {
        "pull": move(plant,head=(91,48),hip=(87,105),mid=(111,66),angle=-44,off=(68,102),off_angle=125,cloak=6),
        "center": move(plant,head=(91,51),hip=(88,108),mid=(112,92),angle=-82,off=(67,72),off_angle=-117,cloak=5),
        "push": move(plant,head=(92,55),hip=(89,110),mid=(112,89),angle=6,off=(62,93),off_angle=187,cloak=7),
    }
    last = {
        "pull":move(b,head=(89,51),hip=(87,107),front=(115,143),mid=(104,73),angle=-64,off=(66,98),off_angle=156,cloak=4),
        "center":move(b,head=(90,57),hip=(88,111),front=(115,143),mid=(108,107),angle=77,off=(71,76),off_angle=-120,cloak=3),
        "push":move(b,head=(91,59),hip=(88,113),front=(116,143),mid=(105,106),angle=27,off=(64,99),off_angle=177,cloak=4),
    }
    for direction, contact in pitches.items():
        states[f"cut_{direction}"] = ([load,plant,contact,last[direction],b],[125,112,102,145,180],False)
    for height, direction in {"high":"pull","mid":"center","low":"push"}.items():
        states[f"parry_{height}"] = ([states[f"guard_{height}"][0][0],pitches[direction],b],[95,110,155],False)
    return states, {f"cut_{direction}":{"plant":1,"contact":2} for direction in pitches}


def export(part, authored):
    rows, beats = authored
    directory = OUT / part
    directory.mkdir(parents=True, exist_ok=True)
    width = max(len(frames) for frames, _, _ in rows.values())
    sheet = Image.new("RGBA", (width*CELL,len(rows)*CELL))
    manifest = {"actor":part,"facing":"right","cell":CELL,"pivot":PIVOT,"status":"melee-art-candidate",
                "atlas":f"{part}.png","rows":{},"events":beats,"source":"scripts/melee-playable-pixels.py"}
    palette = set()
    for yi,(row,(poses,ms,loop)) in enumerate(rows.items()):
        frames, bounds, points = [], [], []
        for i,pose in enumerate(poses):
            img, landmarks = paint(part,pose)
            box = img.getbbox()
            assert box and box[0] > 0 and box[1] > 0 and box[2] < CELL and box[3] <= PIVOT[1]+3, (part,row,i,box)
            assert set(img.getchannel("A").tobytes()) == {0,255}
            palette.update(p for p in img.get_flattened_data() if p[3])
            pos = [i*CELL,yi*CELL]
            sheet.paste(img,tuple(pos))
            frames.append(pos)
            bounds.append(box)
            points.append(landmarks)
            (directory/row).mkdir(exist_ok=True)
            img.save(directory/row/f"{i}.png",optimize=True)
        manifest["rows"][row] = {"frames":frames,"ms":ms,"loop":loop,"bounds":bounds,"points":points}
    assert len(palette) <= 48, (part,len(palette))
    sheet.save(OUT/f"{part}.png",optimize=True)
    manifest["paletteColors"] = len(palette)
    manifest["sha256"] = sha256((OUT/f"{part}.png").read_bytes()).hexdigest()
    (OUT/f"{part}.json").write_text(json.dumps(manifest,separators=(",",":"))+"\n")
    print(part, len(rows), sum(len(v["frames"]) for v in manifest["rows"].values()), "cels", len(palette), "colors")


if __name__ == "__main__":
    export("slugger",slugger())
    export("spray",spray())
