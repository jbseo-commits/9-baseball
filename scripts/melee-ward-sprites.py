#!/usr/bin/env python3
"""Append the nine authored ward cels without shifting any approved atlas frame."""

import argparse
import json
from hashlib import sha256
from pathlib import Path

from PIL import Image
from sprite_gen.frames.extract import (
    apply_palette,
    component_group_image,
    connected_components,
    grid_snap_downscale,
    remove_chroma_background,
)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/melee/wards"
SOURCE = OUT / "source/nine-guard-raw.png"
ANCHORS = OUT / "source/anchors.json"
BASE = ROOT / "assets/melee/finisher/hero-finisher.png"
HERO = ROOT / "assets/melee/v1/hero.json"
CELL, PIVOT, PITCH = 160, (80, 144), 3.15
FRONT_FOOT = 109


def extract_cells(original, palette, front_feet):
    keyed = remove_chroma_background(
        original, (255, 0, 255), 52, 100, 40,
        unmix_reach=2, spill_require_hue=True, spill_max_fraction=0,
    )
    components = sorted(
        (c for c in connected_components(keyed) if c["area"] >= 2500),
        key=lambda c: c["bbox"][1],
    )
    if len(components) != 9:
        raise ValueError("Expected nine separate poses")
    ordered = [
        component for start in range(0, 9, 3)
        for component in sorted(components[start:start + 3], key=lambda c: c["bbox"][0])
    ]
    cells = []
    for zone, (component, foot) in enumerate(zip(ordered, front_feet, strict=True)):
        figure = component_group_image(keyed, [component], padding=0)
        frame = grid_snap_downscale(figure, PITCH, detail_bias=True)
        apply_palette(frame, palette)
        left, top, right, bottom = frame.getbbox()
        x = FRONT_FOOT - round(foot / PITCH)
        y = PIVOT[1] + 1 - bottom
        if x + left < 3 or x + right > CELL - 3 or y + top < 3:
            raise ValueError(f"Ward {zone} clips at ({x}, {y})")
        cell = Image.new("RGBA", (CELL, CELL))
        cell.paste(frame, (x, y))
        if set(cell.getchannel("A").tobytes()) != {0, 255} or cell.getbbox()[3] != PIVOT[1] + 1:
            raise ValueError(f"Ward {zone} has invalid alpha or floor")
        cells.append(cell)
    return cells


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    anchors = json.loads(ANCHORS.read_text())
    base = Image.open(BASE).convert("RGBA")
    approved = Image.open(BASE.parent.parent / "v1/hero.png").convert("RGBA")
    palette = sorted(p[:3] for _, p in approved.getcolors(approved.width * approved.height) if p[3])
    assert len(palette) == 48
    original = Image.open(SOURCE).convert("RGBA")
    cells = extract_cells(original, palette, [entry["frontFootX"] for entry in anchors])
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
