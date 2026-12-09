"""Draw the Sera tactic card on its native 64 x 48 pixel grid."""
from pathlib import Path
import sys

from PIL import Image, ImageDraw

COLORS = {
    "ink": "#1a1218", "back": "#241c25", "stone": "#2c2229", "stone_light": "#382b31",
    "dark_steel": "#2d232b", "steel": "#463743", "steel_light": "#675561", "silver": "#958084",
    "edge": "#c6a99a", "edge_hot": "#e8d2b7", "spark": "#fbe9cb",
    "hair_shadow": "#463944", "hair_dark": "#77636a", "hair_mid": "#a38a88", "hair_light": "#c8ada1", "hair_top": "#e2c8b5",
    "skin_shadow": "#7e504e", "skin_dark": "#a06a60", "skin_mid": "#bc8170", "skin_light": "#d89e82", "skin_top": "#edb89c",
    "cloth_deep": "#232843", "cloth_dark": "#30365a", "cloth_mid": "#434a78", "cloth_light": "#60658b",
    "shield_shade": "#332830", "shield_mid": "#483943", "shield_glint": "#5a454d",
}

image = Image.new("RGB", (64, 48), COLORS["back"])
pen = ImageDraw.Draw(image)

def shape(tone, *points):
    pen.polygon(points, fill=COLORS[tone])

def stroke(tone, *points):
    pen.line(points, fill=COLORS[tone])

def dots(tone, *points):
    pen.point(points, fill=COLORS[tone])

# Low-value masonry behind the shoulder. The lower rows stay free of bright accents.
shape("stone", (0, 4), (7, 4), (8, 9), (4, 15), (0, 15))
shape("stone", (0, 16), (4, 17), (7, 22), (5, 29), (0, 30))
stroke("stone_light", (1, 6), (5, 6), (6, 8))
shape("ink", (0, 42), (17, 40), (36, 42), (63, 42), (63, 47), (0, 47))

# Plate, low crouch, and the right arm braced across the body.
shape("ink", (0, 32), (3, 27), (5, 24), (13, 20), (21, 21), (25, 27), (33, 29), (36, 37), (37, 46), (20, 47), (0, 47))
shape("dark_steel", (1, 33), (6, 26), (14, 24), (21, 25), (28, 32), (33, 39), (32, 47), (3, 46))
shape("steel_light", (3, 28), (9, 24), (15, 23), (21, 25), (20, 28), (16, 30), (9, 30), (5, 32), (2, 31))
shape("steel", (5, 28), (12, 25), (16, 25), (19, 26), (17, 28), (11, 28), (8, 30))
stroke("edge", (3, 29), (6, 27), (10, 25), (14, 24), (17, 24))
stroke("silver", (9, 30), (13, 29), (17, 29), (20, 27))
shape("steel", (1, 34), (7, 30), (13, 32), (15, 36), (12, 40), (5, 42), (0, 41))
shape("dark_steel", (0, 39), (3, 37), (7, 35), (11, 35), (12, 38), (7, 40), (0, 42))
stroke("silver", (1, 36), (6, 33), (9, 33), (13, 35))
stroke("steel_light", (1, 39), (5, 37), (8, 37))
shape("cloth_deep", (17, 29), (22, 28), (28, 31), (31, 41), (27, 47), (19, 47), (14, 41))
shape("cloth_mid", (17, 31), (23, 30), (27, 33), (28, 37), (25, 40), (19, 41), (16, 38))
shape("cloth_dark", (19, 35), (24, 33), (27, 35), (26, 45), (19, 46), (18, 41))
stroke("cloth_light", (18, 32), (22, 31), (24, 32))
shape("ink", (9, 42), (11, 38), (15, 35), (20, 36), (22, 39), (18, 43), (15, 45))
shape("steel_light", (11, 41), (14, 37), (18, 36), (20, 38), (17, 40), (15, 43), (12, 43))
stroke("silver", (13, 39), (16, 37), (18, 37))
stroke("dark_steel", (12, 41), (15, 40), (18, 40))
shape("dark_steel", (20, 38), (23, 36), (26, 37), (27, 39), (23, 41), (19, 41))

# The pearl bob and the small, compressed profile behind the shoulder of the shield.
shape("ink", (10, 16), (11, 10), (16, 6), (21, 4), (26, 4), (30, 6), (34, 10), (36, 16), (34, 23), (29, 26), (20, 27), (15, 25), (12, 22))
shape("hair_dark", (11, 16), (13, 10), (18, 6), (22, 5), (27, 5), (31, 7), (34, 11), (34, 16), (29, 18), (23, 21), (20, 25), (16, 25), (13, 22))
shape("hair_mid", (13, 13), (16, 8), (22, 6), (26, 6), (31, 8), (34, 12), (33, 15), (29, 15), (26, 12), (23, 12), (20, 15), (19, 20), (16, 23), (14, 21))
shape("hair_light", (14, 11), (18, 8), (22, 6), (27, 6), (30, 8), (28, 9), (24, 9), (21, 12), (18, 14), (16, 18), (14, 18))
stroke("hair_top", (15, 10), (19, 7), (24, 6), (27, 6))
stroke("hair_light", (16, 20), (19, 16), (20, 13), (23, 11))
stroke("hair_shadow", (13, 19), (15, 23), (17, 24), (20, 22), (21, 20))
shape("skin_shadow", (22, 14), (26, 12), (30, 14), (32, 15), (33, 19), (35, 20), (33, 23), (32, 25), (28, 26), (24, 24), (22, 20))
shape("skin_mid", (23, 14), (27, 13), (30, 14), (32, 16), (32, 19), (34, 20), (32, 21), (32, 23), (29, 25), (26, 24), (24, 22), (23, 19))
shape("skin_light", (25, 15), (28, 14), (31, 15), (31, 17), (30, 18), (31, 20), (31, 22), (29, 23), (26, 23), (25, 21))
stroke("ink", (27, 17), (30, 16), (31, 16))
dots("skin_top", (29, 17), (32, 20), (28, 21))
dots("ink", (30, 17), (31, 23), (30, 23))
stroke("skin_dark", (24, 19), (25, 22), (27, 24))
shape("dark_steel", (22, 24), (26, 26), (30, 26), (33, 24), (33, 28), (29, 31), (24, 30), (21, 28))
stroke("silver", (23, 27), (26, 28), (29, 28), (32, 26))

# The shield is a continuous six-sided object. Its right edge receives the second shot.
shape("ink", (39, 12), (49, 11), (63, 16), (63, 33), (55, 43), (33, 45), (30, 27), (34, 20))
shape("steel_light", (40, 13), (49, 12), (63, 17), (63, 32), (54, 42), (34, 44), (31, 27), (35, 20))
shape("shield_shade", (41, 15), (49, 14), (61, 18), (61, 32), (53, 40), (36, 42), (33, 27), (37, 20))
shape("shield_mid", (41, 16), (48, 15), (57, 18), (58, 26), (54, 33), (45, 38), (38, 37), (35, 26), (38, 20))
shape("shield_glint", (40, 17), (45, 16), (49, 17), (43, 20), (40, 24), (36, 26), (38, 21))
shape("dark_steel", (45, 39), (53, 36), (59, 30), (61, 25), (61, 32), (53, 40), (37, 42), (37, 41))
stroke("edge", (33, 25), (36, 20), (40, 14), (49, 13), (55, 15), (62, 17))
stroke("silver", (32, 28), (33, 35), (35, 43), (40, 42))
stroke("edge_hot", (40, 14), (47, 13), (49, 13), (52, 14))
stroke("edge", (39, 15), (44, 14), (49, 14), (52, 15))
stroke("edge", (50, 14), (55, 16), (60, 17))
dots("silver", (36, 24), (41, 17), (54, 17), (59, 27), (52, 38), (37, 39))
dots("edge_hot", (36, 23), (54, 16), (37, 38))
stroke("steel_light", (46, 29), (50, 26))
stroke("shield_glint", (47, 30), (49, 29), (53, 26))
dots("silver", (48, 28), (50, 27))

# The short sword does not cross the planted shield. Keep the lower edge subdued.
stroke("dark_steel", (20, 41), (24, 39), (31, 38), (32, 39))
stroke("steel_light", (24, 39), (30, 38), (32, 38))
dots("silver", (24, 38), (25, 37), (25, 40))
stroke("dark_steel", (20, 44), (24, 44), (28, 42))

# One small cluster on the rim, away from the face.
stroke("edge_hot", (55, 15), (58, 13), (61, 11))
stroke("spark", (55, 15), (58, 13), (59, 12))
stroke("edge", (55, 15), (55, 11))
stroke("edge_hot", (55, 14), (55, 12))
shape("edge", (54, 15), (55, 12), (56, 14), (59, 14), (56, 16))
dots("spark", (55, 14), (55, 15), (56, 14), (56, 15), (60, 15))
dots("edge", (62, 13), (58, 9))

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("sera-wallFoot.png")
image.save(path, optimize=True)
