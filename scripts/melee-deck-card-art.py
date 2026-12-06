"""Draw the six original 64×48 deck-pilot illustrations at native resolution."""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "assets/melee/premiere"
SHIELD = [(17, 8), (26, 8), (32, 4), (38, 8), (47, 8), (46, 24),
          (42, 34), (32, 42), (22, 34), (18, 24)]
DAGGER = [(16, 37), (20, 33), (17, 30), (20, 27), (23, 30),
          (39, 11), (53, 6), (48, 19), (29, 35), (32, 38), (28, 41),
          (25, 38), (21, 42)]


def shield(draw, x, y, dark=False):
    def face(points, fill):
        draw.polygon([(a + x, b + y) for a, b in points], fill)

    face(SHIELD, "#111722")
    metal = "#4a6070" if dark else "#799eaf"
    rim = "#7e969e" if dark else "#c2d9de"
    face([(19, 10), (27, 10), (32, 7), (38, 10), (45, 10), (44, 24),
          (40, 33), (32, 39), (24, 33), (20, 24)], metal)
    face([(32, 9), (38, 12), (43, 12), (42, 23), (38, 31), (32, 36),
          (26, 31), (22, 23), (21, 12), (26, 12)], "#263c50")
    face([(32, 10), (32, 35), (26, 30), (23, 22), (22, 13), (27, 13)], "#47667a")
    face([(19, 10), (27, 10), (32, 7), (38, 10), (45, 10),
          (44, 12), (38, 12), (32, 9), (27, 12), (19, 12)], rim)
    face([(25, 20), (30, 20), (30, 15), (34, 15), (34, 20),
          (39, 20), (39, 23), (34, 23), (34, 31), (30, 32),
          (30, 23), (25, 23)], "#a7926d")
    draw.point((31 + x, 17 + y), "#ede0b5")


def dagger(draw, mirror=False, dx=0, dy=0, ghost=False):
    def face(points, fill):
        draw.polygon([((63 - a if mirror else a) + dx, b + dy) for a, b in points], fill)

    face(DAGGER, "#291b3d" if ghost else "#19141f")
    face([(24, 31), (40, 12), (50, 9), (47, 18), (28, 34)], "#59436e" if ghost else "#8e799e")
    face([(25, 31), (40, 12), (50, 9), (44, 14), (28, 32)], "#a580bc" if ghost else "#f0d6f7")
    face([(19, 30), (20, 29), (29, 38), (28, 39)], "#a08763" if ghost else "#e2c190")
    face([(17, 37), (21, 34), (24, 37), (20, 40)], "#513950")


def spark(draw, x, y, cold):
    mid, glint = ("#719ca9", "#e6f5ee") if cold else ("#a777b9", "#f3dbff")
    draw.line((x - 4, y, x + 4, y), mid)
    draw.line((x, y - 5, x, y + 4), mid)
    draw.point((x, y), glint)


def make(name, paint):
    image = Image.new("RGBA", (64, 48))
    paint(ImageDraw.Draw(image))
    image.save(OUT / (name + ".png"), optimize=True)


def shield_line(draw):
    shield(draw, -10, 0, True)
    shield(draw, 7, 0)
    spark(draw, 51, 13, True)


def shield_rush(draw):
    for x, y, length in [(4, 11, 18), (9, 19, 22), (3, 25, 17), (11, 32, 21)]:
        draw.line((x, y, x + length, y - 3), "#52778e", width=2)
        draw.point((x + length, y - 4), "#a9cbd4")
    shield(draw, 7, -1)
    spark(draw, 55, 16, True)


def shield_hold(draw):
    draw.polygon([(7, 39), (11, 35), (53, 35), (57, 39), (56, 45),
                  (7, 45)], "#202d39")
    draw.line((9, 38, 54, 38), "#71888b")
    draw.line((18, 42, 47, 42), "#524a41")
    shield(draw, 0, -1)
    spark(draw, 13, 34, True)
    spark(draw, 51, 34, True)


def thread_guard(draw):
    draw.line([(8, 32), (15, 23), (20, 23), (23, 30), (40, 15)], "#9966ab", width=2)
    draw.line([(8, 31), (15, 22), (20, 22), (23, 29)], "#e5b8ed")
    dagger(draw, dx=2)
    spark(draw, 13, 24, False)


def cross_riposte(draw):
    dagger(draw, mirror=True, dx=-2)
    dagger(draw, dx=2)
    spark(draw, 32, 24, False)


def shadow_step(draw):
    for x, y, length in [(3, 32, 18), (8, 28, 18), (14, 37, 18), (16, 18, 15)]:
        draw.line((x, y, x + length, y - 4), "#674b83", width=2)
        draw.point((x + length, y - 4), "#b98ed4")
    dagger(draw, dx=-9, ghost=True)
    dagger(draw, dx=7, dy=-2)
    spark(draw, 56, 13, False)


for filename, paint_icon in [
    ("sera-shieldLine", shield_line), ("sera-shieldRush", shield_rush), ("sera-shieldHold", shield_hold),
    ("ines-threadGuard", thread_guard), ("ines-crossRiposte", cross_riposte), ("ines-shadowStep", shadow_step),
]:
    make(filename, paint_icon)
