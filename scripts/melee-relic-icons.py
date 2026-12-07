"""Draw the original expedition relics on a native 32px grid. Run with Pillow."""
import json
from pathlib import Path

from PIL import Image, ImageDraw

INK = "#17131f"
STEEL = ("#43475b", "#697889", "#a9b8bf", "#e1ece9")
GOLD = ("#784531", "#ae7640", "#cf9c57", "#f8d99a")
CLOTH = ("#804f4b", "#a28473", "#d2bba2", "#f3e2c2")
BLOOD = ("#562b3a", "#934653", "#d46a5d", "#ffc18e")
TEAL = ("#294458", "#477477", "#69b2a6", "#cbdfc3")


def pixel_art(identifier):
    cell = Image.new("RGBA", (32, 32))
    draw = ImageDraw.Draw(cell)

    def face(points, fill):
        draw.polygon(points, fill=fill, outline=INK)

    def line(points, fill, width=1):
        draw.line(points, fill=fill, width=width)

    if identifier == "bandage":
        face([(4, 10), (10, 6), (20, 8), (26, 12), (27, 22), (22, 27), (10, 26), (4, 21)], CLOTH[1])
        face([(4, 10), (9, 6), (20, 8), (22, 12), (20, 18), (11, 19), (5, 16)], CLOTH[2])
        line([(7, 11), (10, 8), (18, 10), (19, 12)], CLOTH[3])
        line([(8, 13), (12, 11), (17, 12), (16, 15), (11, 16), (8, 14)], CLOTH[0])
        face([(20, 17), (25, 16), (25, 21), (23, 24), (15, 24), (10, 26), (4, 24), (7, 21), (15, 22)], CLOTH[2])
        line([(6, 24), (11, 24), (17, 22), (23, 22)], CLOTH[3])
    elif identifier == "padding":
        face([(4, 11), (10, 6), (13, 8), (19, 8), (22, 6), (28, 11), (25, 17), (23, 16), (24, 25), (21, 27), (10, 27), (8, 24), (9, 16), (7, 17)], GOLD[0])
        face([(10, 10), (15, 13), (18, 13), (22, 10), (21, 20), (22, 24), (10, 24), (11, 18)], GOLD[1])
        line([(11, 12), (15, 14), (18, 14), (21, 12)], GOLD[3])
        line([(13, 17), (13, 23)], CLOTH[0])
        line([(19, 17), (19, 23)], CLOTH[0])
        for y in (17, 20, 23):
            draw.point([(12, y), (20, y)], fill=CLOTH[2])
        line([(11, 25), (21, 25)], GOLD[2])
    elif identifier == "whetstone":
        face([(4, 20), (19, 8), (27, 9), (29, 14), (26, 18), (10, 27), (5, 26)], STEEL[0])
        face([(5, 20), (20, 9), (26, 10), (27, 13), (10, 24), (6, 24)], STEEL[1])
        line([(7, 20), (20, 11), (25, 11)], STEEL[2])
        line([(8, 22), (13, 19), (19, 15)], STEEL[0])
        line([(18, 5), (24, 5)], GOLD[2])
        line([(21, 2), (21, 8)], GOLD[3])
        draw.point([(14, 7), (28, 6), (12, 10)], fill=GOLD[3])
    elif identifier == "knot":
        cord = [(9, 26), (14, 19), (21, 15), (25, 9), (23, 5), (18, 5), (11, 12), (8, 17), (10, 22), (15, 23), (22, 19), (24, 20), (22, 25), (26, 27)]
        line(cord, INK, 6)
        line(cord, GOLD[0], 4)
        line(cord, GOLD[2], 2)
        line([(19, 7), (15, 10), (10, 17), (11, 19)], GOLD[3])
        line([(12, 21), (17, 19), (20, 19)], GOLD[3])
        line([(11, 22), (9, 25), (6, 26)], GOLD[1], 2)
    elif identifier == "flask":
        face([(12, 4), (20, 4), (20, 9), (19, 13), (24, 17), (26, 23), (23, 27), (9, 27), (6, 23), (8, 17), (13, 13), (12, 10)], TEAL[0])
        face([(8, 22), (10, 18), (13, 20), (19, 20), (23, 18), (24, 23), (22, 25), (10, 25)], TEAL[1])
        line([(9, 22), (14, 24), (22, 22)], TEAL[2])
        line([(14, 9), (14, 14), (10, 18), (9, 21)], TEAL[2])
        line([(15, 10), (15, 13)], TEAL[3])
        face([(12, 4), (19, 4), (20, 7), (12, 7)], GOLD[2])
        draw.point([(17, 22), (20, 16), (13, 21)], fill=TEAL[3])
    elif identifier == "second-wind":
        face([(4, 28), (9, 20), (9, 16), (14, 10), (15, 12), (17, 7), (27, 3), (25, 11), (21, 15), (23, 15), (17, 23), (12, 24)], STEEL[2])
        face([(8, 23), (17, 15), (23, 8), (23, 13), (19, 17), (20, 18), (16, 22), (11, 23)], TEAL[2])
        line([(5, 27), (13, 19), (23, 8), (26, 5)], STEEL[3])
        line([(4, 14), (7, 14), (8, 13)], TEAL[3])
        line([(20, 25), (24, 25), (26, 23)], TEAL[2])
    elif identifier == "fractured-bell":
        face([(13, 4), (18, 4), (20, 8), (22, 10), (24, 20), (28, 23), (26, 26), (6, 26), (4, 23), (8, 20), (10, 10), (13, 8)], GOLD[1])
        face([(9, 21), (12, 10), (16, 7), (20, 11), (22, 21)], GOLD[2])
        line([(10, 19), (13, 11), (16, 9)], GOLD[3])
        line([(5, 23), (14, 22), (24, 23), (27, 23)], GOLD[3])
        line([(21, 11), (17, 15), (20, 17), (15, 22), (16, 25)], INK, 2)
        draw.point([(18, 16), (17, 19), (15, 23)], fill=BLOOD[2])
        face([(14, 26), (18, 26), (17, 29), (15, 29)], GOLD[2])
    elif identifier == "ashplate":
        face([(6, 8), (12, 7), (16, 3), (20, 7), (26, 8), (26, 19), (23, 24), (16, 29), (9, 24), (6, 19)], STEEL[0])
        face([(8, 10), (13, 9), (16, 6), (19, 9), (24, 10), (23, 20), (16, 26), (9, 20)], STEEL[1])
        face([(16, 8), (20, 11), (22, 11), (21, 19), (16, 24), (12, 19), (10, 12), (14, 11)], BLOOD[0])
        face([(16, 10), (19, 17), (16, 22), (13, 18)], BLOOD[2])
        line([(16, 13), (15, 17), (16, 20)], BLOOD[3])
        line([(9, 12), (9, 18), (13, 22)], STEEL[2])
        draw.point([(23, 12), (19, 23), (15, 8)], fill=GOLD[3])
    elif identifier == "thorn-knot":
        face([(5, 20), (3, 12), (10, 16), (10, 6), (15, 13), (19, 4), (21, 13), (28, 8), (25, 17), (28, 20), (23, 25), (9, 25)], BLOOD[0])
        face([(6, 18), (11, 18), (12, 11), (15, 15), (18, 10), (20, 15), (25, 13), (22, 18), (26, 20), (22, 23), (10, 23)], BLOOD[1])
        line([(7, 20), (13, 21), (18, 18), (23, 20), (19, 22), (12, 22)], GOLD[2])
        line([(11, 16), (13, 18), (16, 19), (20, 17), (22, 16)], BLOOD[2])
        draw.point([(19, 7), (11, 9), (26, 11), (18, 18), (13, 21)], fill=GOLD[3])
    return cell


IDS = ["bandage", "padding", "whetstone", "knot", "flask", "second-wind", "fractured-bell", "ashplate", "thorn-knot"]


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "assets/melee/relics"
    target.mkdir(parents=True, exist_ok=True)
    atlas = Image.new("RGBA", (96, 96))
    entries = {}
    for i, identifier in enumerate(IDS):
        row, col = divmod(i, 3)
        entries[identifier] = [col, row]
        atlas.paste(pixel_art(identifier), (32 * col, 32 * row))
    atlas.save(target / "icons.png", optimize=True)
    (target / "icons.json").write_text(json.dumps(entries, indent=2) + "\n")
