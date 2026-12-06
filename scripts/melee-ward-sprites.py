#!/usr/bin/env python3
"""Append the nine authored ward cels without shifting any approved atlas frame."""

import argparse
import json
from hashlib import sha256
from pathlib import Path

from PIL import Image
from melee_ward_cells import CELL, PIVOT, extract_cells, read_palette

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/melee/wards"
SOURCE = OUT / "source/nine-guard-raw.png"
ANCHORS = OUT / "source/anchors.json"
BASE = ROOT / "assets/melee/finisher/hero-finisher.png"
HERO = ROOT / "assets/melee/v1/hero.json"
PITCH, FRONT_FOOT = 3.15, 109


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    anchors = json.loads(ANCHORS.read_text())
    base = Image.open(BASE).convert("RGBA")
    approved = Image.open(BASE.parent.parent / "v1/hero.png").convert("RGBA")
    palette = read_palette(approved)
    original = Image.open(SOURCE).convert("RGBA")
    cells = extract_cells(original, palette, [entry["frontFootX"] for entry in anchors], PITCH, FRONT_FOOT)
    hero = json.loads(HERO.read_text())
    output = Image.new("RGBA", (base.width, base.height + 2 * CELL))
    output.paste(base)
    frames, boxes, swords, sockets = [], [], [], []
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "frames").mkdir(exist_ok=True)
    for zone, (cell, entry) in enumerate(zip(cells, anchors, strict=True)):
        coords = (zone % 8 * CELL, base.height + zone // 8 * CELL)
        blade = {key: entry[key] for key in ("grip", "tip", "contact")}
        for key, xy in blade.items():
            if cell.getpixel(tuple(xy))[3] != 255:
                raise ValueError(f"Ward {zone} {key} is outside the drawn sprite: {xy}")
        output.paste(cell, coords)
        cell.save(args.out / "frames" / f"{zone}.png", optimize=True)
        frames.append(coords)
        boxes.append(cell.getbbox())
        swords.append(blade)
        row = ("high", "mid", "low")[zone // 3]
        zones = [list(s) for s in hero["sockets"][f"guard_{row}"][2]]
        zones[1][:2] = entry["head"]
        sockets.append(zones)

    output.save(args.out / "hero-wards.png", optimize=True)
    data = {
        "cell": CELL, "pivot": PIVOT, "facing": "right",
        "sourceSha256": sha256(SOURCE.read_bytes()).hexdigest(),
        "baseSha256": sha256(BASE.read_bytes()).hexdigest(),
        "row": {"frames": frames, "ms": [105] * 9, "loop": False},
        "bbox": boxes, "sockets": sockets, "blades": swords,
    }
    (args.out / "hero-wards.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
