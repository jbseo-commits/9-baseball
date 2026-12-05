#!/usr/bin/env python3
"""Draw the melee hand and intent motifs on their native pixel grids."""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "assets/melee/art-pass"
INK = "#1a1218"
HAIR = "#241b25"
STEEL = "#55566c"
EDGE = "#b5b9c5"
LIGHT = "#fff0d5"
BRONZE = "#aa7455"
GOLD = "#e6ab60"
CLOTH = "#62303d"
RED = "#a84f55"
TEAL = "#82c9c3"
SKIN = "#d39d85"


def plate(d, points, color=STEEL):
    d.polygon(points, fill=color, outline=INK)


def slash(d, hilt, tip, glint=LIGHT):
    x, y = hilt
    a, b = tip
    d.line((x - 4, y + 3, x, y), INK, 5)
    plate(d, [(x - 2, y - 2), (a, b), (a + 2, b + 1), (x + 2, y + 3)], EDGE)
    d.line((x + 1, y, a, b), glint, 1)
    d.line((x - 4, y - 4, x + 4, y + 4), INK, 3)
    d.line((x - 3, y - 3, x + 3, y + 3), GOLD, 1)


def head(d, x, y):
    plate(d, [(x - 5, y - 5), (x + 2, y - 8), (x + 7, y - 4),
              (x + 7, y + 4), (x + 1, y + 7), (x - 4, y + 3)], SKIN)
    plate(d, [(x - 8, y - 5), (x - 2, y - 9), (x + 4, y - 8),
              (x + 8, y - 3), (x + 5, y), (x + 1, y - 2), (x - 2, y + 5),
              (x - 8, y + 7), (x - 13, y + 11), (x - 11, y + 2)], HAIR)
    d.line((x - 8, y - 4, x - 1, y - 6, x + 3, y - 5), STEEL, 1)
    d.point((x + 5, y + 1), INK)
    d.line((x + 4, y + 4, x + 6, y + 3), LIGHT, 1)


def fighter(d, x, y, stance="brace"):
    if stance == "drive":
        limbs = [(-4, 16, -15, 27), (8, 15, 19, 26)]
        scarf = [(-3, 7), (-14, 9), (-27, 4), (-22, 9), (-29, 12), (-12, 14), (2, 10)]
    elif stance == "low":
        limbs = [(-5, 15, -14, 22), (7, 14, 18, 22)]
        scarf = [(-3, 7), (-14, 5), (-23, 9), (-15, 13), (1, 10)]
    else:
        limbs = [(-5, 15, -12, 26), (5, 15, 12, 26)]
        scarf = [(-4, 7), (-12, 8), (-22, 13), (-18, 15), (-13, 12), (1, 11)]
    for ax, ay, bx, by in limbs:
        d.line((x + ax, y + ay, x + bx, y + by), INK, 7)
        d.line((x + ax, y + ay, x + bx, y + by), STEEL, 4)
        d.line((x + bx - 2, y + by, x + bx + 4, y + by), BRONZE, 2)
    plate(d, [(x - 5, y + 5), (x + 8, y + 6), (x + 12, y + 13),
              (x + 6, y + 20), (x - 7, y + 18), (x - 10, y + 13)])
    d.line((x - 5, y + 8, x + 5, y + 9, x + 8, y + 12), EDGE, 2)
    d.line((x - 5, y + 16, x + 6, y + 17), BRONZE, 2)
    plate(d, [(x + a, y + b) for a, b in scarf], RED)
    head(d, x + (3 if stance == "drive" else 0), y)


def arm(d, points):
    d.line(points, INK, 7)
    d.line(points, STEEL, 4)
    d.line((points[-2], points[-1], points[-2] + 2, points[-1]), SKIN, 3)


def spark(d, x, y, color=GOLD):
    d.line((x - 5, y, x + 5, y), color)
    d.line((x, y - 5, x, y + 5), color)
    d.point((x, y), LIGHT)


def arrow(d, tip, end, color):
    x, y = tip
    d.line((*tip, *end), BRONZE, 2)
    plate(d, [(x, y), (x + 6, y - 3), (x + 6, y + 3)], color)


def vignette(d, kind):
    if kind == "precise":
        fighter(d, 21, 17)
        arm(d, (17, 27, 26, 34, 35, 26))
        slash(d, (35, 26), (43, 8))
        arrow(d, (40, 19), (61, 19), GOLD)
        spark(d, 40, 19)
        d.point((36, 12), LIGHT)
    elif kind == "wide":
        fighter(d, 25, 22, "low")
        arm(d, (19, 30, 21, 19, 13, 17))
        arm(d, (31, 30, 35, 18, 32, 16))
        slash(d, (14, 17), (54, 14))
        d.line((5, 14, 28, 10, 54, 10, 59, 13), TEAL, 2)
        for x in (16, 32, 49):
            d.line((x + 4, 5, x, 10), GOLD)
    elif kind == "cut":
        fighter(d, 20, 22, "low")
        arm(d, (15, 34, 26, 35, 33, 31))
        slash(d, (33, 31), (48, 9))
        d.line((27, 11, 37, 15, 51, 24, 59, 34), TEAL, 2)
        d.line((51, 8, 46, 19, 36, 30, 27, 35), LIGHT)
        spark(d, 44, 20, TEAL)
    elif kind == "assist":
        fighter(d, 31, 21, "low")
        arm(d, (31, 31, 40, 37, 43, 34))
        slash(d, (44, 33), (53, 16))
        arrow(d, (50, 23), (62, 23), TEAL)
        d.line((10, 32, 13, 20, 20, 14, 27, 12), TEAL, 2)
        spark(d, 10, 32, TEAL)
        spark(d, 25, 13, TEAL)
    elif kind == "stance":
        plate(d, [(12, 36), (18, 19), (29, 15), (40, 16), (51, 26), (51, 41), (14, 42)])
        head(d, 29, 16)
        plate(d, [(13, 25), (24, 21), (41, 22), (46, 27), (35, 32), (20, 32)], RED)
        d.line((22, 26, 34, 27, 42, 25), GOLD)
        arm(d, (16, 30, 20, 38, 32, 34))
        arm(d, (43, 30, 40, 37, 33, 34))
        slash(d, (34, 34), (34, 5))
    elif kind == "heavy":
        d.line((16, 8, 28, 4, 43, 7, 55, 16, 59, 30, 52, 42), BRONZE, 3)
        d.line((42, 7, 55, 15, 61, 26, 58, 35), GOLD, 2)
        fighter(d, 24, 21, "low")
        arm(d, (19, 29, 32, 33, 41, 28))
        arm(d, (29, 27, 34, 28, 44, 25))
        slash(d, (41, 28), (57, 37))
        spark(d, 55, 37)
    elif kind == "advance":
        d.line((6, 38, 17, 38), BRONZE, 2)
        d.line((11, 43, 30, 43), TEAL, 1)
        fighter(d, 29, 15, "drive")
        arm(d, (32, 25, 38, 28, 46, 25))
        slash(d, (46, 25), (61, 17))
        d.line((18, 6, 24, 6), EDGE)
    elif kind == "finisher":
        fighter(d, 29, 23, "low")
        arm(d, (23, 31, 19, 34, 15, 27))
        d.line((10, 37, 19, 28), BRONZE, 3)
        arm(d, (35, 30, 44, 28, 47, 23))
        slash(d, (45, 23), (62, 10))
        d.line((3, 39, 17, 34, 40, 19, 60, 6), TEAL, 2)
        d.line((9, 39, 39, 21, 60, 9), LIGHT)
        spark(d, 56, 13, TEAL)


def intent(d, kind):
    if kind in ("aim", "retreat", "heavy"):
        offset = 2 if kind == "retreat" else 0
        d.line((15+offset, 2, 10+offset, 4, 7+offset, 9, 7+offset, 15,
                11+offset, 19, 15+offset, 21), INK, 4)
        d.line((15+offset, 2, 10+offset, 4, 7+offset, 9, 7+offset, 15,
                11+offset, 19, 15+offset, 21), GOLD, 2)
        d.line((15+offset, 3, 22+offset, 12, 15+offset, 20), EDGE)
        arrow(d, (1+offset, 12), (22+offset, 12), LIGHT if kind != "heavy" else "#ff8a6a")
        if kind == "retreat":
            d.line((22, 18, 27, 18, 24, 15), TEAL, 2)
        elif kind == "heavy":
            spark(d, 24, 6, "#ff8a6a")
    elif kind == "load":
        plate(d, [(2, 10), (10, 5), (19, 6), (17, 9), (8, 10), (17, 15),
                  (19, 18), (11, 18)], BRONZE)
        plate(d, [(2, 10), (21, 9), (27, 12), (24, 15), (19, 13), (2, 12)], EDGE)
        d.line((18, 3, 24, 3, 24, 7), GOLD, 2)
    elif kind == "cast":
        d.line((24, 4, 22, 20), INK, 5)
        d.line((24, 4, 22, 20), BRONZE, 2)
        plate(d, [(8, 3), (14, 10), (8, 17), (3, 10)], TEAL)
        d.line((8, 5, 5, 10, 8, 13), LIGHT, 1)
        spark(d, 16, 5, GOLD)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for kind in ("precise", "wide", "cut", "assist", "stance", "heavy", "advance", "finisher"):
        image = Image.new("RGBA", (64, 48))
        vignette(ImageDraw.Draw(image), kind)
        image.save(OUT / f"card-{kind}.png")
    for kind in ("aim", "retreat", "heavy", "load", "cast"):
        image = Image.new("RGBA", (28, 24))
        intent(ImageDraw.Draw(image), kind)
        image.save(OUT / f"intent-{kind}.png")


if __name__ == "__main__":
    main()
