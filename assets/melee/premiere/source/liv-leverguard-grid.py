"""Paint Liv's Lever Guard on the original 64 × 48 card grid."""

from pathlib import Path
import sys

from PIL import Image, ImageDraw


PALETTE = {
    "ink": "#1a1218",
    "air": "#212226",
    "recess": "#292d29",
    "stone": "#33352f",
    "stoneEdge": "#414237",
    "coatShade": "#34352b",
    "coat": "#535541",
    "coatMid": "#797957",
    "coatLight": "#a5a176",
    "lining": "#777042",
    "liningLight": "#a39a58",
    "ironShade": "#302b32",
    "iron": "#48454a",
    "ironMid": "#70716e",
    "ironLight": "#a2a195",
    "hairShade": "#6b5148",
    "hair": "#9b8065",
    "hairMid": "#cbb28d",
    "hairLight": "#ead3ac",
    "hairGlint": "#f0dcb8",
    "skinShade": "#805e56",
    "skin": "#b28b75",
    "skinMid": "#d1a78b",
    "skinLight": "#e9c19e",
    "haftShade": "#47372c",
    "haft": "#725d3b",
    "haftLight": "#a58b59",
    "binding": "#c5aa68",
    "bladeShade": "#403d40",
    "blade": "#696f6c",
    "bladeLight": "#a5aaa0",
    "bladeGlint": "#d6d6bd",
    "thornShade": "#445d3c",
    "thorn": "#6a9a4a",
    "thornLight": "#adc277",
    "contact": "#f4e2a5",
    "arrow": "#a29b7f",
}

image = Image.new("RGB", (64, 48), PALETTE["air"])
draw = ImageDraw.Draw(image)


def poly(tone, *points):
    draw.polygon(points, fill=PALETTE[tone])


def line(tone, *points):
    draw.line(points, fill=PALETTE[tone])


def pixels(tone, *points):
    draw.point(points, fill=PALETTE[tone])


# Low-detail door and masonry surround the figure without making a second highlight.
poly("recess", (0, 0), (13, 0), (13, 8), (8, 8), (8, 32), (0, 35))
poly("stone", (0, 0), (5, 0), (5, 12), (3, 12), (3, 32), (0, 33))
line("stoneEdge", (2, 3), (4, 3), (4, 9))
poly("recess", (54, 8), (63, 7), (63, 36), (59, 39), (55, 35))
line("stone", (62, 11), (62, 29), (59, 34))
poly("ink", (0, 45), (18, 43), (35, 44), (63, 42), (63, 47), (0, 47))

# The long split coat and bent torso carry the weight into the lower grip.
poly("ink", (7, 30), (13, 21), (20, 17), (28, 18), (33, 23), (37, 24),
     (42, 23), (44, 28), (41, 34), (34, 38), (36, 47), (7, 47), (4, 41))
poly("coatShade", (8, 30), (14, 23), (21, 19), (28, 20), (33, 25),
     (37, 26), (41, 25), (42, 28), (39, 34), (32, 37), (34, 47),
     (8, 47), (5, 42))
poly("coat", (11, 29), (16, 24), (24, 24), (30, 27), (35, 29), (32, 35),
     (28, 38), (32, 47), (26, 47), (22, 42), (15, 43), (11, 47), (7, 45))
poly("coatMid", (9, 34), (15, 28), (21, 26), (27, 28), (24, 31),
     (18, 33), (16, 39), (10, 41), (7, 44))
line("coatLight", (11, 32), (15, 29), (19, 29), (22, 27))
poly("lining", (19, 35), (23, 33), (25, 31), (26, 32), (24, 37),
     (23, 43), (21, 47), (18, 47), (21, 42))
line("liningLight", (25, 33), (23, 37), (22, 42), (20, 46))
poly("ironShade", (15, 36), (22, 34), (30, 35), (31, 37), (25, 39), (16, 39))
line("iron", (16, 36), (20, 35), (27, 35), (30, 36))
line("haftLight", (22, 36), (24, 35), (26, 37), (24, 38), (22, 37))

# The ash-blond braid bends behind the black lamellar shoulder.
poly("ink", (11, 13), (13, 10), (18, 10), (20, 15), (19, 20), (15, 24),
     (15, 27), (11, 31), (11, 35), (6, 37), (5, 35), (8, 30), (8, 26),
     (11, 22), (10, 18))
poly("hairShade", (12, 14), (14, 11), (18, 12), (19, 15), (18, 19),
     (14, 23), (14, 27), (10, 31), (10, 34), (7, 36), (6, 35),
     (9, 30), (9, 26), (12, 22), (11, 18))
poly("hair", (13, 14), (16, 12), (18, 14), (18, 17), (15, 20),
     (14, 23), (11, 27), (13, 27), (10, 31), (8, 33), (9, 29),
     (10, 25), (13, 20))
line("hairMid", (14, 14), (17, 14), (16, 17), (13, 19))
line("hairMid", (13, 21), (15, 20), (14, 23), (11, 25))
line("hairMid", (11, 26), (13, 26), (12, 28), (9, 31))
pixels("hairLight", (14, 14), (13, 21), (10, 27))
line("binding", (8, 32), (10, 33))

# Profile aimed at the arrow. Hair stays light only on the upper-left edges.
poly("ink", (15, 10), (16, 6), (21, 3), (25, 3), (30, 6), (33, 11), (32, 14),
     (35, 17), (32, 18), (31, 22), (27, 24), (26, 26), (21, 23), (22, 20),
     (18, 18), (16, 15))
poly("skinShade", (21, 10), (28, 8), (31, 10), (31, 14), (34, 17), (31, 18),
     (30, 21), (27, 23), (25, 25), (22, 22), (23, 20), (19, 17))
poly("skin", (21, 12), (26, 9), (30, 10), (30, 14), (33, 17), (30, 18),
     (30, 20), (27, 22), (23, 20), (20, 16))
poly("skinMid", (22, 13), (25, 10), (29, 11), (29, 14), (31, 16), (27, 18),
     (25, 18), (22, 16))
line("hairShade", (26, 13), (29, 13), (30, 14))
line("ink", (27, 15), (30, 15))
pixels("skinLight", (25, 15), (28, 16), (31, 16))
line("skinShade", (28, 20), (30, 19))
poly("hairShade", (16, 10), (17, 7), (21, 4), (25, 4), (29, 6), (32, 10),
     (31, 12), (29, 10), (25, 10), (23, 13), (20, 15), (19, 18), (17, 15))
poly("hair", (17, 10), (19, 6), (22, 5), (26, 5), (29, 7), (31, 10), (30, 10),
     (27, 8), (23, 9), (20, 12), (18, 14))
poly("hairMid", (18, 10), (19, 7), (22, 5), (25, 5), (27, 6),
     (25, 7), (22, 7), (21, 9), (19, 10))
line("hairLight", (19, 8), (22, 6), (24, 5), (26, 6))
pixels("hairGlint", (22, 6), (23, 6))

# Bent arms and the overlapping bands of the near shoulder.
poly("ink", (24, 25), (30, 22), (36, 20), (41, 18), (45, 20), (45, 25),
     (38, 27), (33, 30), (28, 31))
poly("iron", (25, 25), (31, 23), (37, 21), (42, 19), (44, 21), (44, 24),
     (38, 26), (32, 29), (29, 30))
line("ironMid", (29, 25), (35, 23), (41, 21), (43, 21))
poly("ink", (12, 25), (16, 20), (22, 20), (27, 24), (26, 29), (23, 32),
     (29, 33), (35, 31), (39, 34), (38, 38), (33, 40), (25, 40),
     (19, 36), (16, 34), (12, 31))
poly("ironShade", (13, 25), (17, 21), (22, 21), (26, 24), (25, 29),
     (21, 32), (25, 34), (29, 34), (35, 32), (38, 34), (37, 38),
     (32, 39), (25, 39), (20, 36), (16, 33), (13, 31))
poly("iron", (14, 25), (17, 22), (22, 22), (25, 24), (25, 27),
     (22, 27), (20, 29), (16, 29), (14, 31))
line("ironLight", (15, 25), (18, 22), (21, 22), (23, 23))
line("ironMid", (15, 28), (18, 26), (22, 25), (24, 26))
line("ironMid", (16, 31), (20, 29), (22, 28))
poly("iron", (21, 33), (24, 35), (29, 35), (34, 33), (37, 35),
     (35, 38), (28, 38), (24, 37))
line("ironLight", (25, 35), (30, 35), (34, 34))
line("ironMid", (24, 36), (28, 37), (32, 37), (35, 36))

# One uninterrupted shaft from the pommel to the hooked neck.
poly("ink", (28, 46), (46, 5), (50, 5), (51, 7), (33, 47), (29, 47))
poly("haftShade", (29, 46), (47, 6), (50, 6), (32, 47), (30, 47))
line("haft", (31, 46), (48, 7))
line("haftLight", (30, 45), (47, 7))
line("binding", (46, 9), (49, 10))
line("haftLight", (29, 44), (33, 45))

# Slim crescent hook with a visible inner cutout.
poly("ink", (44, 8), (45, 5), (48, 3), (53, 3), (57, 5), (60, 8),
     (60, 13), (58, 17), (54, 20), (55, 16), (56, 12), (54, 9),
     (51, 8), (49, 10), (46, 11))
poly("bladeShade", (45, 8), (46, 5), (49, 4), (53, 4), (57, 6), (59, 8),
     (59, 13), (57, 17), (55, 18), (56, 15), (57, 12), (55, 9),
     (52, 7), (49, 9), (46, 10))
poly("blade", (46, 7), (49, 5), (54, 5), (58, 8), (59, 11),
     (58, 14), (57, 15), (57, 12), (55, 9), (52, 7), (49, 8))
line("bladeLight", (46, 6), (49, 4), (53, 4), (55, 5), (58, 7), (59, 9))
line("bladeLight", (59, 11), (58, 14), (56, 17))
pixels("bladeGlint", (47, 5), (48, 5), (49, 4))

# The two gloves sit across the shaft of the same weapon.
poly("ink", (38, 21), (39, 18), (43, 17), (47, 19), (48, 22), (45, 25),
     (42, 25), (39, 24))
poly("ironMid", (39, 21), (40, 19), (43, 18), (46, 20), (47, 22),
     (45, 24), (42, 24), (40, 23))
line("ironLight", (40, 21), (41, 19), (43, 19), (45, 20))
line("ironShade", (43, 20), (45, 21), (46, 23))
poly("ink", (31, 35), (33, 31), (36, 30), (40, 31), (42, 34), (41, 37),
     (38, 39), (34, 38))
poly("ironMid", (32, 35), (34, 32), (36, 31), (39, 32), (41, 34),
     (40, 37), (38, 38), (35, 37))
line("ironLight", (33, 35), (35, 32), (37, 32), (39, 33))
line("ironShade", (36, 33), (38, 34), (39, 36))
pixels("binding", (42, 23), (36, 36))

# A short cross of thorn-green sparks shows where the shaft deflects the central shot.
line("stoneEdge", (45, 29), (55, 27), (63, 28))
line("arrow", (42, 28), (54, 27), (61, 27))
poly("bladeLight", (39, 28), (44, 26), (43, 28), (45, 29), (42, 29))
line("thornShade", (33, 29), (39, 28), (46, 26), (49, 25))
line("thorn", (36, 25), (39, 28), (42, 32), (42, 34))
line("thornLight", (38, 26), (39, 28), (41, 31))
line("thornLight", (36, 29), (39, 28), (44, 27))
pixels("contact", (39, 27), (39, 28), (40, 28))
pixels("thorn", (45, 24), (46, 30), (34, 27), (43, 34))

output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("liv-leverGuard.png")
image.save(output, optimize=True)
