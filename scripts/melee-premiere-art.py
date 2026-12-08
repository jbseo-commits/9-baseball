"""Rebuild the title WebP, chooser portraits and personal 64x48 card illustrations."""
from pathlib import Path
import json
import random

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1] / "assets" / "melee"
OUTPUT = ROOT / "premiere"
NEAREST = Image.Resampling.NEAREST
PALETTES = {
    "karna": ("#1b1013", "#60312a", "#aa6045", "#e6a56a"),
    "sera": ("#11171e", "#2b4150", "#5c7286", "#a1becb"),
    "ines": ("#15101d", "#3b2949", "#72538a", "#c19bd2"),
    "liv": ("#141c14", "#354532", "#677949", "#b0bc80"),
}
BASE_CELS = {"stance": "windup", "heavy": "contact", "advance": "step", "finisher": "follow"}
WARD_CELS = {"precise": 1, "wide": 5, "cut": 4, "assist": 8}


def load_data(path):
    return json.loads(path.read_text(encoding="utf-8"))


def cel(atlas, xy):
    x, y = xy
    return atlas.crop((x, y, x + 160, y + 160))


def figure(im, crop, size):
    im = im.crop(crop)
    im.thumbnail(size, NEAREST)
    return im


def card_scene(key, kind, palette):
    background, shade, edge, light = palette
    paper = Image.new("RGBA", (64, 48), background)
    d = ImageDraw.Draw(paper)
    if key == "karna":
        d.polygon([(0, 46), (18, 25), (35, 29), (63, 6), (63, 47)], fill=shade)
        d.line([(0, 43), (18, 28), (36, 35), (63, 17)], fill=edge)
    elif key == "sera":
        d.polygon([(9, 0), (54, 0), (52, 34), (32, 47), (11, 34)], fill=shade)
        d.line([(9, 0), (11, 34), (32, 46), (52, 34), (54, 0)], fill=edge)
        d.line([(1, 12), (62, 12)], fill=shade)
    elif key == "ines":
        d.polygon([(0, 8), (47, 0), (64, 0), (64, 24), (7, 43)], fill=shade)
        d.line([(0, 36), (63, 19)], fill=edge)
        d.line([(18, 1), (58, 45)], fill=edge)
    elif key == "liv":
        d.ellipse((-7, 2, 67, 47), outline=edge, width=1)
        d.arc((-13, 8, 75, 43), 195, 330, fill=edge)
        d.line([(7, 41), (18, 35), (14, 30), (23, 24)], fill=shade, width=2)
    rng = random.Random(f"{key}:{kind}")
    for _ in range(18):
        d.point((rng.randrange(2, 62), rng.randrange(2, 45)), fill=rng.choice((shade, edge, light)))
    return paper


def main():
    with Image.open(OUTPUT / "source" / "gate-cover-raw.png") as cover:
        cover.thumbnail((1440, 900), Image.Resampling.LANCZOS)
        cover.save(OUTPUT / "gate.webp", quality=93, method=6)

    for view, size in (("wide", (1360, 765)), ("tall", (686, 1220))):
        with Image.open(OUTPUT / "source" / f"bell-gate-{view}.png") as cover:
            cover.thumbnail(size, Image.Resampling.LANCZOS)
            cover.save(OUTPUT / f"bell-gate-{view}.webp", quality=82, method=6)

    with Image.open(ROOT / "wards" / "hero-wards.png") as atlas:
        atlas.save(ROOT / "wards" / "hero-wards.webp", lossless=True, method=6, exact=True)
        hero = cel(atlas.convert("RGBA"), load_data(ROOT / "v1" / "hero.json")["rows"]["idle"]["frames"][0])
        hero.crop(hero.getbbox()).save(OUTPUT / "hero-portrait.png", optimize=True)

    archer_data = load_data(ROOT / "v1" / "archer.json")
    with Image.open(ROOT / "v1" / "archer.png") as atlas:
        archer = cel(atlas.convert("RGBA"), archer_data["rows"]["idle"]["frames"][0])
        archer.crop(archer.getbbox()).save(OUTPUT / "archer-portrait.png", optimize=True)

    for key, palette in PALETTES.items():
        base = load_data(ROOT / "fighters-v1" / f"{key}.json")
        wards = load_data(ROOT / "fighters-wards-v1" / f"{key}.json")
        with Image.open(ROOT / "fighters-wards-v1" / f"{key}.png") as atlas:
            atlas = atlas.convert("RGBA")
        atlas.save(ROOT / "fighters-wards-v1" / f"{key}.webp", lossless=True, method=6, exact=True)
        portrait = cel(atlas, base["cels"]["idle"]["atlas"])
        portrait.crop(portrait.getbbox()).save(OUTPUT / f"{key}-portrait.png", optimize=True)
        for kind in (*WARD_CELS, *BASE_CELS):
            if kind in WARD_CELS:
                pose = cel(atlas, wards["row"]["frames"][WARD_CELS[kind]])
            else:
                pose = cel(atlas, base["cels"][BASE_CELS[kind]]["atlas"])
            left, top, right, bottom = pose.getbbox()
            if kind in ("precise", "wide", "cut", "stance"):
                bottom = min(top + 74, bottom)
            body = figure(pose, (left, top, right, bottom), (59, 45))
            scene = card_scene(key, kind, palette)
            scene.alpha_composite(body, ((64 - body.width) // 2, 47 - body.height))
            scene.save(OUTPUT / f"{key}-{kind}.png", optimize=True)


if __name__ == "__main__":
    main()
