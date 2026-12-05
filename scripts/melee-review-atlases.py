#!/usr/bin/env python3
"""Extract the original review actors at one pixel per logical dot."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops

EXPECTED = "726d92c24dcdcef0a87fcbd68296a9f4215be5751e388f0fb52bdf45c588b394"
OUT = Path(__file__).resolve().parents[1] / "assets/melee/art-review"
ACTORS = ("crossbow", "mage")
CELL = 160


def read_image(archive, path):
    with Image.open(BytesIO(archive.read(path))) as img:
        return img.convert("RGBA")


def extract(archive, actor):
    manifest = json.loads(archive.read(f"{actor}/manifest.json"))
    source = read_image(archive, f"{actor}/atlas.png")
    atlas = source.resize((source.width // 2, source.height // 2), Image.Resampling.NEAREST)
    if ImageChops.difference(source, atlas.resize(source.size, Image.Resampling.NEAREST)).getbbox(alpha_only=False):
        raise ValueError(f"{actor}: atlas is not exact 2×")
    if set(atlas.getchannel("A").tobytes()) != {0, 255}:
        raise ValueError(f"{actor}: atlas edges must be binary alpha")
    pivot = [manifest["pivot"][k] // 2 for k in ("x", "y")]
    if pivot != [80, 144] or manifest["facing"] != "left":
        raise ValueError(f"{actor}: unexpected pivot or facing")
    rows = {}
    for name, rects in manifest["frame_layout"]["rows"].items():
        frames = []
        for i, rect in enumerate(rects):
            x, y = rect["x"] // 2, rect["y"] // 2
            frame = atlas.crop((x, y, x + CELL, y + CELL))
            individual = read_image(archive, f"{actor}/frames/{name}/frame-{i}.png")
            if frame.resize(individual.size, Image.Resampling.NEAREST).tobytes() != individual.tobytes():
                raise ValueError(f"{actor} {name} {i}: atlas and individual frame differ")
            frames.append([x, y])
        timings = manifest["animation"]["rows"][name]
        if len(frames) != len(timings["durations_ms"]):
            raise ValueError(f"{actor} {name}: frame and duration counts differ")
        rows[name] = {"frames": frames, "ms": timings["durations_ms"], "loop": timings["loop"]}
    data = {
        "actor": actor,
        "status": manifest["status"],
        "sourceZipSha256": EXPECTED,
        "cell": CELL,
        "pivot": pivot,
        "facing": manifest["facing"],
        "aliases": manifest["aliases"],
        "events": manifest["events"],
        "rows": rows,
    }
    atlas.save(OUT / f"{actor}.png", optimize=True)
    (OUT / f"{actor}.json").write_text(json.dumps(data, indent=2) + "\n")
    print(f"{actor}: {len(rows)} rows, {sum(len(r['frames']) for r in rows.values())} exact frames")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    raw = args.archive.read_bytes()
    if sha256(raw).hexdigest() != EXPECTED:
        raise ValueError("Unexpected handoff ZIP revision")
    OUT.mkdir(parents=True, exist_ok=True)
    with ZipFile(BytesIO(raw)) as archive:
        for actor in ACTORS:
            extract(archive, actor)


if __name__ == "__main__":
    main()
