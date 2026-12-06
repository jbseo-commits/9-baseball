#!/usr/bin/env python3
"""Append the original nine-zone art to each fighter's review atlas."""

import argparse
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image
from melee_ward_cells import CELL, PIVOT, isolate_nine, read_palette, register_cell

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/melee/fighters-v1"
OUTPUT = ROOT / "assets/melee/fighters-wards-v1"
SOURCE = OUTPUT / "source"


def generate(actor, spec, output):
    base_image = BASE / f"{actor}.png"
    base = Image.open(base_image).convert("RGBA")
    palette = read_palette(base)
    poses = spec["poses"]
    if len(poses) != 9:
        raise ValueError(f"{actor}: expected nine registered poses")

    sheets = {}
    for name in spec["pitches"]:
        source = SOURCE / name
        sheets[name] = isolate_nine(Image.open(source).convert("RGBA"))

    atlas = Image.new("RGBA", (base.width, base.height + 3 * CELL))
    atlas.paste(base)
    frames, boxes, blades = [], [], []
    target = output / actor
    target.mkdir(parents=True, exist_ok=True)
    for zone, entry in enumerate(poses):
        name = entry["sheet"]
        figure = sheets[name][zone]
        cell = register_cell(figure, palette, entry["foot"], spec["pitches"][name], spec["frontFoot"])
        blade = {k: entry[k] for k in ("grip", "tip", "contact", "rear")}
        for mark in ("grip", "tip", "contact"):
            if cell.getpixel(tuple(blade[mark]))[3] != 255:
                raise ValueError(f"{actor} zone {zone}: {mark} {blade[mark]} is transparent")
        coords = (zone % 3 * CELL, base.height + zone // 3 * CELL)
        atlas.paste(cell, coords)
        cell.save(target / f"ward-{zone}.png", optimize=True)
        frames.append(coords)
        boxes.append(cell.getbbox())
        blades.append(blade)

    atlas.save(output / f"{actor}.png", optimize=True)
    data = {
        "actor": actor, "cell": CELL, "pivot": PIVOT, "facing": "right", "scope": "ward-review",
        "baseSha256": sha256(base_image.read_bytes()).hexdigest(),
        "sourceSha256": {name: sha256((SOURCE / name).read_bytes()).hexdigest() for name in sheets},
        "row": {"frames": frames, "ms": [105] * 9, "loop": False},
        "bbox": boxes, "heads": [p["head"] for p in poses], "blades": blades,
        "wardPalette": spec["wardPalette"],
    }
    (output / f"{actor}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"{actor}: 9 registered, palette {len(palette)}, atlas {atlas.width}×{atlas.height}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    parser.add_argument("actors", nargs="*")
    args = parser.parse_args()
    roster = json.loads((SOURCE / "anchors.json").read_text())
    for actor in args.actors or roster:
        generate(actor, roster[actor], args.out)


if __name__ == "__main__":
    main()
