#!/usr/bin/env python3
"""Extract the original melee fighter sheets into registered 160 px atlases."""

import argparse
import json
from hashlib import sha256
from pathlib import Path
from statistics import median

from PIL import Image
from sprite_gen.frames.extract import (
    apply_palette,
    build_shared_palette,
    component_group_image,
    connected_components,
    estimate_pixel_grid_runlen,
    grid_snap_downscale,
    remove_chroma_background,
)

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets/melee/fighters-v1"
CELL = 160
PIVOT = (80, 144)
KEY = (255, 0, 255)
LAYOUT = {
    "idle": ([0], [500], True),
    "guard_mid": ([1], [320], False),
    "hurt_mid": ([2, 0], [180, 230], False),
    "attack": ([0, 3, 4, 5, 0], [190, 190, 100, 190, 350], False),
    "advance": ([0, 6, 0], [160, 180, 190], False),
    "victory": ([7], [600], False),
    "defeat": ([8], [600], False),
}
CELS = ("idle", "guard", "hurt", "windup", "contact", "follow", "step", "victory", "down")


def isolate_poses(source):
    keyed = remove_chroma_background(source, KEY, 52, 100, 24, spill_require_hue=True)
    figures = [c for c in connected_components(keyed) if c["area"] >= 2500]
    if len(figures) != 9:
        raise ValueError(f"Expected nine separate authored figures, found {len(figures)}")
    figures.sort(key=lambda c: c["bbox"][1])
    poses = []
    for start in range(0, 9, 3):
        row = sorted(figures[start:start + 3], key=lambda c: c["bbox"][0])
        poses.extend(component_group_image(keyed, [c], padding=0) for c in row)
    return poses


def make_actor(actor, config, sources, output):
    input_path = sources / config.get("source", f"{actor}-raw.png")
    with Image.open(input_path) as image:
        poses = isolate_poses(image.convert("RGBA"))

    # One square pitch per actor keeps anatomy and equipment at the same scale.
    # Fit the authored idle height and leave room for the longest gesture.
    pitch = max(poses[0].height / 100, max(pose.width for pose in poses) / (CELL - 12))
    measured_pitch = round(median(
        p for pose in poses for p in estimate_pixel_grid_runlen(pose, max_pitch=12)
    ), 3)
    native = [grid_snap_downscale(pose, pitch, detail_bias=True) for pose in poses]
    palette = build_shared_palette(native, 48)
    atlas = Image.new("RGBA", (CELL * 3, CELL * 3))
    actor_dir = output / actor
    actor_dir.mkdir(parents=True, exist_ok=True)
    recorded_cels = {}
    for i, (name, frame, source_anchor) in enumerate(zip(CELS, native, config["stanceX"], strict=True)):
        apply_palette(frame, palette)
        bounds = frame.getbbox()
        if not bounds:
            raise ValueError(f"{actor}::{name} has no opaque pixels")
        left, top, right, bottom = bounds
        x = PIVOT[0] - round(source_anchor / pitch)
        y = PIVOT[1] + 1 - bottom
        if x + left < 3 or x + right > CELL - 3 or y + top < 3:
            raise ValueError(f"{actor}::{name} exceeds its safe bounds at ({x}, {y})")
        cell = Image.new("RGBA", (CELL, CELL))
        cell.alpha_composite(frame, (x, y))
        alpha = cell.getchannel("A")
        if alpha.getbbox() != (x + left, y + top, x + right, PIVOT[1] + 1):
            raise ValueError(f"{actor}::{name} clips during composition")
        if set(alpha.tobytes()) != {0, 255}:
            raise ValueError(f"{actor}::{name} contains partial alpha")
        coords = (i % 3 * CELL, i // 3 * CELL)
        atlas.paste(cell, coords)
        cell.save(actor_dir / f"{name}.png", optimize=True)
        recorded_cels[name] = {
            "atlas": list(coords),
            "bbox": list(alpha.getbbox()),
            "sourceStanceX": source_anchor,
        }
    atlas.save(output / f"{actor}.png", optimize=True)

    rows = {
        name: {
            "frames": [recorded_cels[CELS[index]]["atlas"] for index in indices],
            "ms": config["attackMs"] if name == "attack" else timings,
            "loop": loop,
        }
        for name, (indices, timings, loop) in LAYOUT.items()
    }
    data = {
        "actor": actor,
        "name": config["name"],
        "weapon": config["weapon"],
        "status": "art-review",
        "cell": CELL,
        "pivot": PIVOT,
        "facing": "right",
        "source": input_path.name,
        "sourceSha256": sha256(input_path.read_bytes()).hexdigest(),
        "sourcePitch": measured_pitch,
        "targetPitch": round(pitch, 3),
        "palette": [f"#{r:02x}{g:02x}{b:02x}" for r, g, b in palette],
        "rows": rows,
        "events": {"attack": {"contactFrame": 2}},
        "cels": recorded_cels,
    }
    (output / f"{actor}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"{actor}: {len(recorded_cels)} poses, idle height {PIVOT[1] + 1 - recorded_cels['idle']['bbox'][1]} px")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=OUTPUT / "source")
    parser.add_argument("--out", type=Path, default=OUTPUT)
    parser.add_argument("actors", nargs="*")
    args = parser.parse_args()
    actors = json.loads((args.source / "characters.json").read_text())
    for actor in args.actors or actors:
        make_actor(actor, actors[actor], args.source, args.out)


if __name__ == "__main__":
    main()
