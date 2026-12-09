"""Paint Karna's Coal Pocket directly at the 64 × 48 art size."""

from pathlib import Path
import sys

from PIL import Image, ImageDraw


PALETTE = {
    "ink": "#1a1218",
    "night": "#261e26",
    "arch": "#32272d",
    "brick": "#423132",
    "hairShade": "#5a302c",
    "hair": "#864334",
    "hairMid": "#a85a42",
    "hairLight": "#cc7555",
    "skinShade": "#87584e",
    "skin": "#ae715b",
    "skinMid": "#cc8f6c",
    "skinLight": "#eab48b",
    "plateShade": "#3d3037",
    "plate": "#58454a",
    "plateMid": "#785d5b",
    "plateLight": "#9c7c70",
    "bronzeShade": "#594034",
    "bronze": "#81573e",
    "bronzeMid": "#af7650",
    "bronzeLight": "#d29a66",
    "clothShade": "#502b28",
    "cloth": "#793b2d",
    "clothLight": "#a75c3d",
    "woodShade": "#473128",
    "wood": "#6b4630",
    "woodLight": "#9c6946",
    "bladeShade": "#3d3541",
    "blade": "#655660",
    "bladeMid": "#a08a8b",
    "bladeLight": "#c4aba0",
    "emberShade": "#7e3b30",
    "ember": "#e8702a",
    "hot": "#f2a255",
    "spark": "#ffe2a6",
}

image = Image.new("RGB", (64, 48), PALETTE["night"])
draw = ImageDraw.Draw(image)


def poly(tone, *points):
    draw.polygon(points, fill=PALETTE[tone])


def line(tone, *points):
    draw.line(points, fill=PALETTE[tone])


def pixels(tone, *points):
    draw.point(points, fill=PALETTE[tone])


# Dark masonry confines the glints to the underside of the working hand.
poly("arch", (0, 0), (16, 0), (15, 8), (10, 11), (8, 21), (0, 28))
line("brick", (0, 5), (7, 5), (7, 11), (5, 13))
poly("arch", (56, 11), (63, 9), (63, 34), (58, 37), (56, 29))
line("brick", (58, 17), (62, 16), (62, 25))
poly("ink", (0, 44), (20, 43), (41, 45), (63, 43), (63, 47), (0, 47))

# Broad shoulders over a compressed torso. The orange panel sits beneath the dark gauntlet.
poly("ink", (0, 47), (4, 32), (10, 22), (15, 20), (24, 17), (32, 19),
     (39, 24), (43, 28), (44, 34), (39, 38), (39, 47))
poly("plateShade", (1, 47), (5, 33), (11, 23), (16, 21), (24, 18), (31, 20),
     (38, 25), (42, 29), (43, 34), (38, 38), (38, 47))
poly("plate", (11, 32), (16, 24), (22, 22), (28, 23), (32, 27), (31, 32),
     (28, 37), (19, 40), (12, 39))
line("plateMid", (13, 31), (17, 26), (24, 24), (28, 26), (29, 30))
line("plateLight", (15, 29), (18, 26), (22, 25))
line("plateMid", (13, 35), (17, 35), (21, 33), (27, 34))
pixels("bronzeMid", (17, 34), (21, 31), (25, 29), (27, 33), (20, 37))
poly("clothShade", (4, 38), (10, 35), (18, 37), (22, 43), (24, 47), (1, 47))
poly("cloth", (4, 39), (11, 37), (17, 38), (19, 42), (22, 47), (12, 47),
     (10, 43), (4, 44), (2, 47))
line("clothLight", (5, 39), (11, 38), (16, 38), (18, 40))

# Low head and exposed undercut. The brow follows the embers curling under the palm.
poly("ink", (17, 13), (18, 9), (21, 8), (23, 5), (27, 5), (26, 3), (33, 4),
     (37, 8), (38, 12), (37, 16), (40, 21), (37, 22), (36, 25),
     (31, 27), (27, 25), (22, 24), (19, 21))
poly("skinShade", (19, 14), (19, 10), (23, 9), (26, 6), (31, 5), (35, 7),
     (37, 11), (36, 16), (39, 21), (36, 22), (35, 24), (31, 26),
     (27, 24), (23, 23), (20, 21))
poly("skin", (24, 14), (28, 11), (33, 11), (35, 13), (35, 17), (38, 20),
     (35, 21), (35, 24), (31, 25), (28, 23), (24, 22))
poly("skinMid", (25, 14), (29, 12), (33, 12), (34, 14), (33, 17), (36, 19),
     (33, 21), (30, 21), (27, 19))
line("ink", (30, 16), (33, 16), (34, 17))
pixels("skinLight", (29, 17), (33, 18), (36, 20))
line("skinShade", (31, 23), (34, 23))
poly("hairShade", (18, 14), (19, 10), (23, 8), (24, 6), (28, 6), (28, 4),
     (33, 5), (36, 8), (37, 11), (35, 14), (31, 12), (28, 12),
     (25, 15), (22, 18), (22, 21), (20, 21))
poly("hair", (19, 12), (23, 9), (25, 7), (30, 7), (30, 5), (33, 6),
     (36, 9), (37, 11), (35, 12), (31, 10), (27, 11), (24, 13), (21, 16))
line("hairMid", (21, 12), (25, 8), (29, 8), (32, 7), (35, 9))
line("hairLight", (22, 11), (25, 9), (28, 8))
pixels("hairMid", (22, 16), (21, 18), (21, 20))

# The massive back pauldron and elbow keep her broad profile.
poly("ink", (4, 27), (8, 21), (13, 19), (18, 20), (22, 23), (21, 27),
     (17, 31), (10, 34), (6, 32))
poly("bronzeShade", (5, 27), (9, 22), (13, 20), (18, 21), (21, 23), (20, 27),
     (16, 30), (10, 33), (7, 31))
poly("bronze", (6, 26), (10, 22), (14, 21), (18, 22), (20, 24), (18, 26),
     (14, 27), (9, 30), (7, 29))
line("bronzeMid", (7, 26), (11, 22), (16, 22), (19, 23))
line("bronzeLight", (9, 24), (12, 22), (15, 22))
line("plateShade", (9, 32), (13, 30), (16, 30))
poly("ink", (13, 32), (17, 28), (22, 29), (26, 32), (32, 29), (35, 26),
     (40, 26), (43, 29), (42, 33), (38, 36), (28, 41), (23, 41), (17, 38))
poly("plate", (14, 33), (18, 29), (22, 30), (26, 33), (32, 30), (35, 27),
     (40, 27), (42, 29), (41, 32), (37, 35), (28, 40), (23, 40), (18, 37))
line("plateLight", (16, 33), (19, 30), (22, 31), (25, 34))
line("plateMid", (24, 38), (28, 38), (33, 35), (36, 32))
line("bronzeMid", (29, 34), (33, 32), (35, 30))

# Shaft lies low across the frame; the head and left grip hide parts of the same long handle.
poly("ink", (0, 43), (4, 40), (56, 33), (60, 34), (60, 38), (2, 46), (0, 46))
poly("woodShade", (1, 43), (5, 41), (56, 34), (59, 35), (59, 37), (2, 45), (1, 45))
line("wood", (4, 43), (24, 40), (43, 38), (57, 35))
line("woodLight", (5, 42), (24, 39), (44, 36), (55, 35))
poly("ink", (35, 38), (37, 35), (41, 34), (45, 35), (48, 38), (46, 41),
     (43, 43), (38, 43), (35, 40))
poly("plateMid", (36, 38), (38, 36), (42, 35), (45, 36), (47, 38), (45, 41),
     (42, 42), (38, 42), (36, 40))
line("plateLight", (37, 38), (40, 36), (42, 36), (45, 37))
line("plateShade", (39, 39), (42, 40), (45, 39))

# The single bearded head sits on the right end of the haft.
poly("ink", (47, 33), (49, 27), (53, 23), (59, 20), (63, 20), (62, 25),
     (63, 31), (63, 38), (58, 42), (50, 45), (52, 40), (54, 36), (53, 34))
poly("bladeShade", (48, 33), (50, 28), (54, 24), (59, 21), (62, 21), (61, 25),
     (62, 31), (62, 37), (57, 41), (51, 44), (53, 40), (55, 36), (54, 33))
poly("blade", (50, 32), (52, 27), (56, 24), (61, 22), (60, 26), (61, 31),
     (61, 37), (57, 40), (53, 43), (56, 36), (55, 33))
poly("bladeMid", (53, 28), (56, 25), (60, 23), (60, 25), (57, 28), (54, 29))
line("bladeLight", (51, 28), (55, 24), (59, 22), (61, 21))
line("bladeLight", (61, 32), (62, 36), (58, 40), (54, 42))
line("bladeMid", (56, 35), (56, 32), (59, 30))
line("bronzeLight", (47, 34), (50, 32), (54, 33))

# A raised fist gathers hard clusters. Keep all intense light near this one spot.
poly("ink", (33, 28), (35, 24), (39, 22), (44, 22), (46, 24), (45, 27),
     (47, 29), (46, 32), (42, 34), (38, 33), (34, 32))
poly("plateMid", (34, 28), (36, 25), (40, 23), (44, 23), (45, 24), (44, 27),
     (46, 29), (45, 32), (42, 33), (38, 32), (35, 31))
line("plateLight", (36, 27), (39, 24), (42, 24), (44, 24))
line("plateShade", (37, 29), (41, 28), (44, 29))
line("bronzeLight", (41, 30), (44, 30), (45, 29))
line("emberShade", (44, 28), (47, 29), (50, 29), (52, 27))
line("ember", (44, 29), (47, 28), (51, 28), (54, 26))
line("hot", (45, 29), (48, 28), (50, 28))
pixels("spark", (46, 29), (47, 29), (48, 28))
line("ember", (48, 26), (49, 23), (51, 21))
pixels("hot", (49, 24), (51, 21), (53, 24), (55, 27), (49, 31))
pixels("emberShade", (47, 21), (52, 19), (55, 22), (57, 26), (53, 30))

output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("karna-coalPocket.png")
image.save(output, optimize=True)
