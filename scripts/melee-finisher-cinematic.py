"""Pack each fighter's two cutscene crops into a single runtime WebP."""

import hashlib
import json
from pathlib import Path

from PIL import Image


def main():
    folder = Path(__file__).resolve().parents[1] / "assets/melee/finisher-cinematic-v1"
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    width, height = manifest["frameWidth"], manifest["frameHeight"]
    frames = manifest["frames"]

    for fighter in manifest["fighters"].values():
        source = folder / fighter["source"]
        if hashlib.sha256(source.read_bytes()).hexdigest() != fighter["sourceSha256"]:
            raise ValueError(f"Original image hash mismatch: {source.name}")
        with Image.open(source) as original:
            if list(original.size) != manifest["sourceDimensions"]:
                raise ValueError(f"Unexpected original image size: {source.name}")
            packed = Image.new("RGB", (width, height * len(frames)))
            for index, frame in enumerate(frames):
                shot = original.crop(frame["crop"]).convert("RGB")
                packed.paste(shot.resize((width, height), Image.Resampling.NEAREST), (0, index * height))
        packed.save(folder / fighter["runtime"], "WEBP", quality=manifest["quality"], method=6)


if __name__ == "__main__":
    main()
