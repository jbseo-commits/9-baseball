"""Paint Sera's Rivet Shield on a native 64 × 48 grid."""

from pathlib import Path
import sys

from PIL import Image, ImageDraw


PALETTE = {
    "ink": "#1a1218",
    "air": "#211d25",
    "stone": "#2c2630",
    "mortar": "#3d353d",
    "hairShade": "#51464e",
    "hair": "#83777c",
    "hairMid": "#b0a29d",
    "hairLight": "#d9cbb9",
    "skinShade": "#805d56",
    "skin": "#b18672",
    "skinMid": "#cc9c82",
    "skinLight": "#e9ba98",
    "plateShade": "#342e39",
    "plate": "#504b55",
    "plateMid": "#736e78",
    "plateLight": "#a49e99",
    "silver": "#c1b8a9",
    "lapisShade": "#26344f",
    "lapis": "#3a5ea8",
    "lapisLight": "#617cb4",
    "field": "#211f2c",
    "fieldLight": "#393747",
    "edge": "#7b7781",
    "edgeMid": "#aaa59f",
    "edgeLight": "#ddcdb3",
    "bone": "#e8e0cc",
    "hilt": "#634d41",
    "bronze": "#936f53",
    "boltShade": "#843b3a",
    "bolt": "#bf6053",
    "hot": "#ed916f",
    "spark": "#ffe5bc",
}

image = Image.new("RGB", (64, 48), PALETTE["air"])
draw = ImageDraw.Draw(image)


def poly(tone, *points):
    draw.polygon(points, fill=PALETTE[tone])


def line(tone, *points):
    draw.line(points, fill=PALETTE[tone])


def pixels(tone, *points):
    draw.point(points, fill=PALETTE[tone])


# Dark stone stays broad and low contrast behind the shield edge.
poly("stone", (0, 0), (11, 0), (11, 12), (8, 15), (8, 30), (4, 36), (0, 37))
line("mortar", (1, 5), (7, 5), (7, 13))
line("stone", (0, 39), (19, 41), (26, 40), (33, 43), (62, 42))
poly("ink", (0, 46), (20, 44), (37, 45), (63, 42), (63, 47), (0, 47))

# The blackened plate and lapis split tabard anchor the compact form.
poly("ink", (4, 47), (8, 36), (12, 26), (17, 22), (27, 19), (36, 21),
     (44, 24), (46, 31), (40, 38), (39, 47))
poly("plateShade", (5, 47), (9, 36), (13, 27), (18, 23), (28, 20), (35, 22),
     (43, 25), (45, 31), (39, 38), (38, 47))
poly("plate", (13, 32), (18, 26), (25, 23), (32, 23), (36, 27),
     (35, 33), (30, 39), (21, 40), (15, 38))
line("plateMid", (14, 32), (19, 27), (24, 25), (30, 24), (34, 26))
line("plateLight", (16, 31), (20, 27), (23, 26))
line("plateMid", (15, 36), (21, 35), (26, 36), (31, 34))
poly("lapisShade", (13, 39), (23, 37), (29, 39), (33, 43), (34, 47), (24, 47),
     (21, 43), (17, 46), (11, 47))
poly("lapis", (14, 40), (22, 38), (26, 39), (29, 42), (31, 47), (27, 47),
     (23, 42), (19, 43), (15, 45))
line("lapisLight", (15, 40), (21, 39), (25, 39))

# Stern profile and the pearly bob. Her head is behind the left-hand shield.
poly("ink", (15, 14), (17, 9), (20, 5), (25, 3), (30, 4), (34, 7),
     (36, 11), (35, 15), (38, 18), (35, 20), (34, 25), (30, 27),
     (25, 25), (19, 26), (16, 22))
poly("skinShade", (18, 14), (20, 10), (25, 7), (30, 7), (34, 10), (35, 12),
     (34, 16), (37, 18), (34, 20), (33, 24), (30, 26), (25, 24),
     (21, 24), (18, 21))
poly("skin", (22, 13), (26, 9), (31, 9), (34, 12), (33, 16), (36, 18),
     (33, 20), (33, 23), (30, 24), (26, 23), (23, 21))
poly("skinMid", (24, 13), (28, 10), (31, 10), (33, 12), (32, 16), (35, 18),
     (32, 19), (28, 20), (25, 18))
line("hairShade", (29, 14), (33, 15))
line("ink", (30, 16), (33, 16))
pixels("skinLight", (29, 17), (34, 18))
line("skinShade", (30, 22), (33, 21))
poly("hairShade", (16, 14), (18, 9), (21, 6), (26, 4), (30, 5), (34, 8),
     (35, 11), (33, 13), (30, 11), (26, 12), (24, 16), (24, 23),
     (20, 25), (17, 22))
poly("hair", (17, 14), (20, 9), (23, 7), (26, 5), (30, 6), (33, 8),
     (34, 11), (31, 10), (28, 9), (24, 12), (22, 16), (22, 21),
     (20, 23), (18, 21))
poly("hairMid", (18, 13), (21, 9), (25, 7), (29, 7), (32, 9),
     (29, 9), (25, 10), (22, 13), (20, 17), (20, 20), (18, 20))
line("hairLight", (19, 14), (21, 10), (25, 7), (28, 6), (30, 7))
line("hairMid", (18, 21), (20, 22), (21, 19))
pixels("hairLight", (19, 18), (23, 9))

# The compact pauldrons and her right forearm under the sword hilt.
poly("ink", (9, 31), (13, 26), (17, 24), (21, 25), (26, 29), (26, 34),
     (21, 38), (17, 38), (11, 36))
poly("plate", (10, 31), (14, 27), (18, 25), (22, 27), (25, 30),
     (25, 34), (21, 37), (17, 37), (12, 35))
poly("plateMid", (11, 31), (14, 28), (18, 26), (21, 27), (23, 30), (18, 31),
     (14, 34), (12, 34))
line("silver", (13, 29), (17, 26), (20, 26))
line("plateLight", (13, 33), (17, 31), (21, 30), (23, 30))
poly("ink", (21, 33), (25, 30), (29, 30), (34, 34), (35, 39), (32, 44),
     (27, 44), (21, 39))
poly("plateMid", (22, 34), (26, 31), (30, 31), (33, 35), (34, 39),
     (31, 43), (28, 43), (23, 39))
line("plateLight", (23, 34), (26, 32), (30, 32), (32, 34))
line("plateShade", (24, 38), (29, 37), (32, 38))
line("bronze", (29, 41), (32, 40))

# Straight short blade remains on her right hand, behind the shield.
poly("ink", (5, 16), (9, 18), (24, 31), (27, 35), (26, 38), (22, 36), (7, 22))
poly("edge", (6, 17), (9, 19), (24, 32), (25, 35), (22, 35), (8, 22))
line("edgeMid", (7, 18), (13, 24), (21, 31), (23, 32))
pixels("bone", (8, 19), (9, 20))
line("hilt", (21, 32), (24, 32), (27, 35))
line("bronze", (22, 32), (25, 34), (26, 35))
poly("ink", (23, 35), (27, 33), (31, 35), (32, 38), (30, 42), (26, 41), (23, 39))
poly("plateMid", (24, 35), (27, 34), (30, 36), (31, 38), (29, 41), (26, 40), (24, 38))
line("plateLight", (24, 36), (27, 35), (29, 36))

# Hexagonal black shield in the foreground, shoulder behind its left side.
poly("ink", (33, 19), (44, 12), (55, 14), (63, 21), (63, 31), (56, 41),
     (47, 46), (37, 42), (33, 33))
poly("edge", (34, 19), (44, 13), (55, 15), (62, 21), (62, 31), (55, 40),
     (47, 45), (38, 41), (34, 33))
poly("edgeMid", (34, 19), (44, 13), (55, 15), (62, 21), (59, 22), (54, 18),
     (45, 16), (37, 21), (37, 32), (40, 39), (38, 41), (34, 33))
poly("ink", (38, 22), (45, 17), (54, 19), (58, 23), (59, 31), (53, 37),
     (47, 42), (41, 39), (38, 32))
poly("field", (39, 23), (45, 18), (54, 20), (57, 23), (58, 30), (52, 36),
     (47, 41), (42, 38), (39, 31))
poly("fieldLight", (40, 24), (45, 19), (53, 21), (55, 24), (52, 29),
     (46, 31), (41, 31))
line("edgeLight", (35, 20), (44, 14), (50, 15), (55, 16))
line("silver", (35, 23), (35, 30), (37, 35), (39, 39))
line("edgeMid", (47, 44), (55, 39), (60, 33), (61, 30))
line("edge", (41, 25), (45, 22), (50, 23))
poly("lapisShade", (44, 30), (47, 26), (51, 27), (53, 31), (51, 35), (47, 37), (44, 34))
poly("lapis", (45, 30), (47, 28), (50, 28), (51, 31), (50, 34), (47, 35), (45, 33))
line("lapisLight", (45, 30), (47, 28), (49, 28))
pixels("bone", (35, 21), (44, 15), (55, 17), (37, 35), (46, 42))
pixels("edgeMid", (42, 24), (45, 23), (51, 24), (53, 35), (51, 37))

# The piercing shot skates across the upper-right rim and leaves short metal sparks.
line("ink", (55, 24), (59, 17), (63, 10))
line("boltShade", (55, 23), (59, 17), (63, 10))
line("bolt", (55, 23), (59, 17), (63, 11))
line("hot", (55, 22), (58, 18), (60, 14))
poly("boltShade", (61, 11), (63, 8), (63, 13), (60, 16))
line("bolt", (62, 10), (62, 13))
pixels("hot", (55, 22), (57, 19))
line("edgeLight", (51, 23), (55, 23), (59, 25))
line("hot", (55, 22), (54, 19), (54, 18))
line("bolt", (57, 23), (60, 23), (62, 22))
pixels("spark", (55, 22), (55, 23), (56, 22), (56, 23))
pixels("hot", (57, 27), (58, 20), (61, 25))
pixels("boltShade", (60, 27), (62, 24))

output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("sera-rivetShield.png")
image.save(output, optimize=True)
