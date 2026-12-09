"""Paint Ines's Corner Stitch at the native 64 × 48 art size."""

from pathlib import Path
import sys

from PIL import Image, ImageDraw


PALETTE = {
    "ink": "#1a1218",
    "night": "#201e26",
    "stone": "#2d2831",
    "mortar": "#3d333c",
    "leatherShade": "#30252b",
    "leather": "#4a353a",
    "leatherMid": "#6b4b4d",
    "leatherLight": "#98716a",
    "plumShade": "#3c283d",
    "plum": "#58334e",
    "plumMid": "#79476c",
    "plumLight": "#a46588",
    "skinShade": "#593638",
    "skin": "#805047",
    "skinMid": "#aa6e55",
    "skinLight": "#ce9470",
    "braid": "#33252d",
    "braidMid": "#503342",
    "braidLight": "#69474b",
    "bronzeShade": "#654536",
    "bronze": "#936543",
    "bronzeLight": "#bf9260",
    "steelShade": "#4b4253",
    "steel": "#726b7a",
    "steelMid": "#a09ca8",
    "steelLight": "#d8cfc5",
    "threadShade": "#693d68",
    "thread": "#8a4a8c",
    "threadLight": "#b981ae",
    "contact": "#f4d7bc",
    "enemy": "#92706b",
}

image = Image.new("RGB", (64, 48), PALETTE["night"])
draw = ImageDraw.Draw(image)


def poly(tone, *points):
    draw.polygon(points, fill=PALETTE[tone])


def line(tone, *points):
    draw.line(points, fill=PALETTE[tone])


def pixels(tone, *points):
    draw.point(points, fill=PALETTE[tone])


# The high-right corner is open to the incoming projectile.
poly("stone", (0, 0), (10, 0), (10, 5), (7, 7), (7, 19), (3, 24), (0, 25))
line("mortar", (0, 9), (4, 9), (4, 14))
poly("stone", (52, 28), (63, 25), (63, 41), (54, 41))
line("mortar", (55, 36), (59, 35), (63, 35))
poly("ink", (0, 44), (22, 42), (37, 43), (63, 41), (63, 47), (0, 47))

# One knee folds below the shoulder and the other foot stays planted behind.
poly("ink", (5, 41), (9, 38), (15, 33), (20, 28), (31, 26), (36, 31),
     (39, 33), (42, 38), (47, 41), (48, 44), (40, 46), (35, 44),
     (30, 39), (27, 38), (22, 42), (16, 44), (10, 45), (4, 45))
poly("leatherShade", (6, 41), (10, 38), (16, 33), (21, 29), (31, 27), (35, 32),
     (38, 34), (41, 39), (46, 42), (47, 44), (40, 45), (36, 43),
     (31, 38), (27, 37), (22, 41), (16, 43), (10, 44), (5, 44))
poly("leather", (7, 42), (13, 38), (17, 34), (22, 31), (27, 31), (27, 34),
     (23, 37), (19, 38), (15, 42), (9, 43))
line("leatherMid", (11, 41), (16, 38), (19, 34), (23, 32))
poly("leather", (29, 32), (33, 32), (37, 35), (39, 39), (43, 42), (44, 43),
     (40, 43), (36, 40), (33, 37), (29, 36))
line("leatherMid", (33, 34), (36, 36), (39, 40), (42, 42))
line("leatherLight", (38, 39), (40, 41))
line("bronzeShade", (7, 43), (12, 42), (14, 41))

# Her plum sash lowers the silhouette across the waist, away from the action.
poly("ink", (9, 34), (15, 29), (19, 29), (23, 26), (28, 26),
     (29, 31), (20, 34), (17, 37), (10, 37), (7, 39), (7, 36))
poly("plumShade", (10, 34), (15, 30), (19, 30), (23, 27), (27, 27),
     (28, 31), (20, 33), (16, 36), (10, 36), (8, 38))
line("plum", (11, 34), (15, 31), (19, 31), (24, 28), (27, 28))
line("plumMid", (14, 32), (17, 31), (21, 30), (23, 28))
pixels("plumLight", (17, 32), (23, 29))

# Lean, rolled shoulder with feathered collar, body twisted into the higher arm.
poly("ink", (16, 31), (19, 25), (22, 22), (28, 19), (35, 19), (39, 16),
     (43, 12), (47, 13), (48, 17), (43, 24), (38, 28), (34, 32),
     (26, 34), (21, 33))
poly("leatherShade", (17, 31), (20, 25), (23, 23), (28, 20), (35, 20), (40, 17),
     (44, 13), (46, 14), (47, 17), (42, 24), (37, 28), (33, 31),
     (26, 33), (21, 32))
poly("leather", (20, 28), (24, 24), (28, 21), (34, 21), (37, 23),
     (35, 28), (31, 30), (26, 31), (21, 31))
line("leatherMid", (21, 27), (24, 25), (28, 24), (33, 23), (35, 24))
line("leatherLight", (23, 26), (26, 24), (29, 23))
poly("plumShade", (26, 22), (27, 18), (31, 16), (34, 18), (38, 18),
     (38, 21), (41, 22), (37, 25), (33, 24), (30, 23))
line("plum", (27, 21), (29, 18), (32, 17), (33, 21), (36, 20), (38, 22))
line("plumMid", (28, 20), (29, 19), (31, 18))
pixels("plumLight", (29, 19), (33, 20), (37, 21))

# Short, tight braids and small bronze clips keep the head recognisable.
poly("ink", (26, 13), (29, 9), (33, 8), (37, 10), (39, 14), (38, 16),
     (40, 18), (38, 19), (37, 22), (33, 23), (29, 21), (26, 18))
poly("skinShade", (27, 13), (30, 10), (33, 9), (36, 11), (38, 14),
     (37, 16), (39, 18), (37, 19), (36, 21), (33, 22), (30, 20), (27, 18))
poly("skin", (30, 14), (33, 11), (36, 12), (37, 14), (36, 16),
     (38, 18), (36, 19), (35, 21), (32, 21), (29, 18))
poly("skinMid", (30, 15), (33, 13), (36, 13), (35, 16), (37, 17),
     (35, 19), (32, 19))
line("ink", (34, 15), (36, 15))
pixels("skinLight", (34, 16), (37, 17))
poly("braid", (27, 13), (30, 10), (33, 9), (36, 10), (37, 12),
     (34, 12), (31, 14), (30, 17), (27, 18))
line("braidMid", (28, 13), (31, 10), (34, 10), (36, 11))
line("braidLight", (28, 15), (31, 12), (33, 11))
line("braidMid", (27, 17), (30, 15), (32, 13))
pixels("bronze", (29, 13), (30, 16))
pixels("bronzeLight", (31, 11), (29, 14))

# The back forearm braces the lower dirk. The right forearm extends straight through the upper guard.
poly("ink", (21, 29), (24, 26), (30, 27), (32, 31), (29, 34), (25, 36),
     (21, 35), (19, 33))
poly("leatherMid", (21, 30), (24, 27), (29, 28), (31, 31), (28, 33),
     (25, 35), (22, 34), (20, 33))
line("leatherLight", (22, 31), (24, 28), (27, 28))
line("bronze", (26, 33), (28, 31))
poly("skinShade", (38, 20), (40, 17), (44, 13), (46, 13), (47, 16), (44, 20), (41, 22))
poly("skin", (40, 19), (43, 15), (45, 14), (46, 16), (43, 19), (41, 20))
line("skinMid", (41, 17), (43, 15), (45, 14))

# Two separate short blades. The lower one balances the pose; the upper one makes the contact.
poly("ink", (7, 28), (14, 27), (19, 29), (23, 31), (27, 33), (27, 35),
     (23, 36), (17, 34), (12, 31))
poly("steelShade", (8, 28), (14, 28), (19, 30), (23, 32), (26, 34), (23, 35),
     (17, 33), (12, 30))
poly("steel", (9, 28), (14, 28), (19, 30), (23, 32), (25, 34), (22, 34),
     (17, 32), (12, 30))
line("steelMid", (9, 28), (14, 29), (18, 30), (23, 33))
line("steelLight", (10, 28), (14, 28), (17, 29))
line("bronze", (22, 32), (24, 35))
poly("ink", (44, 13), (46, 9), (49, 6), (53, 3), (57, 2), (56, 6),
     (52, 11), (48, 15), (46, 17))
poly("steelShade", (45, 13), (47, 10), (50, 7), (54, 4), (56, 3),
     (55, 6), (51, 11), (48, 14), (46, 16))
poly("steel", (46, 13), (48, 10), (51, 7), (54, 5), (55, 4), (54, 7), (50, 11), (47, 14))
line("steelMid", (47, 12), (50, 8), (53, 5), (55, 4))
pixels("steelLight", (52, 6), (54, 4))
line("bronzeLight", (44, 13), (47, 15))
poly("ink", (19, 32), (22, 31), (25, 32), (26, 34), (24, 36), (21, 35))
poly("leatherMid", (20, 32), (22, 32), (24, 33), (25, 34), (23, 35), (21, 34))
line("leatherLight", (21, 32), (23, 33))
poly("ink", (42, 13), (44, 12), (47, 13), (48, 15), (47, 17), (44, 18), (42, 16))
poly("leatherMid", (43, 13), (45, 13), (47, 14), (47, 16), (44, 17), (43, 16))
line("bronzeLight", (44, 13), (46, 14))

# Narrow stitch on the weapon line. The bright contact is at the screen's upper edge.
line("enemy", (53, 7), (58, 10), (63, 12))
line("threadShade", (48, 8), (52, 7), (56, 5), (60, 5))
line("thread", (49, 5), (51, 7), (53, 8), (56, 10))
line("threadLight", (51, 6), (53, 7), (55, 6))
pixels("contact", (53, 7), (54, 7), (53, 8))
pixels("thread", (54, 3), (58, 6), (57, 11))

output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("ines-cornerStitch.png")
image.save(output, optimize=True)
