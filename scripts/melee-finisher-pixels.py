#!/usr/bin/env python3
"""Draw the finisher's low draw and passing cut on the approved hero grid."""
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/melee/v1"
OUT = ROOT / "assets/melee/finisher"
CELL = 160

# All colors are sampled from the approved hero palette.
INK = "#140e12"
SHADE = "#493a43"
ARMOR = "#85767b"
BRONZE = "#a17c53"
STEEL = "#a099a7"
EDGE = "#e0d6d6"
LIGHT = "#f2e2d6"
SKIN = "#f0bf9b"
SKIN_SHADE = "#c98564"
CLOTH = "#2c2026"


def weapon(draw, spine, guard, palm, *, hand_front=True):
    """Keep a curved edge, dark hilt and brass guard visible through the grip."""
    draw.polygon(spine, fill=STEEL, outline=INK)
    draw.line(spine[1:4], fill=LIGHT)
    draw.line(palm, fill=INK, width=5)
    draw.line(palm, fill=BRONZE, width=2)
    draw.line(guard, fill=INK, width=4)
    draw.line(guard, fill=BRONZE, width=2)
    if hand_front:
        x, y = palm[0]
        draw.polygon([(x-2, y-3), (x+2, y-3), (x+3, y), (x+1, y+3), (x-3, y+2)], fill=SKIN, outline=INK)
        draw.line((x, y+2, x+2, y+1), fill=SKIN_SHADE)


def draw_ready(frame, bent):
    draw = ImageDraw.Draw(frame)
    # Clear the original forward blade and paint back the front knee it covered.
    draw.polygon([(89, 117), (98, 118), (126, 133), (126, 138), (114, 137),
                  (103, 131), (91, 125), (87, 121)], fill=(0, 0, 0, 0))
    draw.polygon([(95, 116), (102, 116), (106, 120), (104, 123), (101, 123),
                  (103, 129), (101, 132), (97, 130), (95, 124), (92, 119)],
                 fill=SHADE, outline=INK)
    draw.line((98, 119, 103, 121, 101, 123), fill=BRONZE)
    draw.line((99, 126, 100, 131), fill=ARMOR)
    tip = (36, 114) if bent else (40, 127)
    lower = (51, 117) if bent else (56, 126)
    grip_y = 115 if bent else 117
    weapon(draw,
           [(73, grip_y-2), (60, grip_y-2), lower, tip, (tip[0]+8, tip[1]+4), (62, grip_y+3), (74, grip_y+2)],
           [(72, grip_y-4), (75, grip_y+4)], [(79, grip_y), (89, grip_y+2)])
    # Back hand stays on the grip, with the closed thumb over the handle.
    draw.polygon([(83, grip_y-4), (87, grip_y-4), (89, grip_y-1), (87, grip_y+2), (84, grip_y+2)],
                 fill=SKIN_SHADE, outline=INK)
    draw.line((84, grip_y-2, 87, grip_y-2), fill=SKIN)
    return frame


def draw_cut(frame):
    draw = ImageDraw.Draw(frame)
    draw.polygon([(110, 97), (117, 98), (146, 116), (146, 122),
                  (138, 122), (110, 104), (109, 101)], fill=(0, 0, 0, 0))
    # Draw the blade continuing past the front hand, at shoulder level.
    weapon(draw,
           [(112, 97), (126, 95), (138, 92), (146, 87), (144, 92), (137, 97), (114, 101)],
           [(110, 94), (114, 101)], [(104, 95), (112, 98)], hand_front=False)
    draw.line((109, 97, 110, 97), fill=BRONZE)
    return frame


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    atlas = Image.open(BASE / "hero.png").convert("RGBA")
    base = json.loads((BASE / "hero.json").read_text())

    def source(name, index):
        x, y = base["rows"][name]["frames"][index]
        return atlas.crop((x, y, x+CELL, y+CELL))

    original_height = atlas.height
    sheet = Image.new("RGBA", (atlas.width, original_height+CELL))
    sheet.paste(atlas, (0, 0))
    frames = [
        ("guard_low", 2, draw_ready(source("guard_low", 2), False)),
        ("guard_low", 2, draw_ready(source("guard_low", 2), True)),
        ("heavy_counter", 3, draw_cut(source("heavy_counter", 3))),
    ]
    points = [[i*CELL, original_height] for i in range(len(frames))]
    data = {
        "row": {"frames": points, "ms": [195, 225, 336], "loop": False},
        "sockets": [base["sockets"][name][index] for name, index, _ in frames],
        "bbox": [im.getbbox() for _, _, im in frames],
        "sourceFrames": [[name, index] for name, index, _ in frames],
        "pivot": base["pivot"],
        "cell": base["cell"],
    }
    for (_, _, im), pos in zip(frames, points):
        sheet.paste(im, tuple(pos))
    assert sheet.crop((0, 0, atlas.width, atlas.height)).tobytes() == atlas.tobytes()
    sheet.save(OUT / "hero-finisher.png", optimize=True)
    (OUT / "finisher.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    main()
