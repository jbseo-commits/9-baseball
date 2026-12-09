"""Package registered hero keys and manual Pixelcore layer masks for review."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

from PIL import Image, ImageChops, ImageDraw, ImageFilter
from painted_keys import load_painted, painted_provenance, save_painted_stack

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
CELL = 160
SCALE = 2
PIVOT = [80, 144]
BASE = "assets/melee/v1/hero.json"
WARD_META = "assets/melee/wards/hero-wards.json"
WARD_IMAGE = "assets/melee/wards/hero-wards.png"
INES_BASE = "assets/melee/fighters-v1/ines.json"
INES_WARDS = "assets/melee/fighters-wards-v1/ines.json"
INES_EXCHANGE_META = "assets/melee/ines-exchange/ines.json"
INES_EXCHANGE_ATLAS = "assets/melee/ines-exchange/ines.webp"
MOVE_ATLASES = {
    "doctrine": "assets/melee/doctrines",
    "mastery": "assets/melee/masteries",
}
COLUMNS = 7
SCARF_RAMP = {(90, 36, 47), (120, 44, 59), (140, 53, 70)}


def read_json(path):
    return json.loads(path.read_text())


def stack_filenames(stack):
    weapon = stack["weapon"]
    files = {stack["body"], weapon["file"], *(loose["file"] for loose in stack["loose"])}
    offhand = weapon.get("offhand", {})
    if "file" in offhand:
        files.add(offhand["file"])
    return files


def visible_weapon(image, info):
    spans = info.get("occluded_spans", ())
    if not spans:
        return image
    visible = image.copy()
    for y, start, stop in spans:
        visible.paste((0, 0, 0, 0), (start, y, stop, y + 1))
    return visible


def review_fingerprint(manifest, read):
    """Tie a visual review to the exact cels, layers and timing it covered."""
    keys = ("cell", "pivot", "stances", "rows", "layers") if "stances" in manifest else (
        "cell", "pivot", "facing", "target_zones", "source_patterns", "rows", "layers", "projectiles")
    contract = {key: manifest[key] for key in keys}
    digest = sha256(json.dumps(contract, sort_keys=True).encode())
    files = {"atlas.png"}
    for stack in manifest["layers"].values():
        files.update(stack_filenames(stack))
        if "projectile" in stack["weapon"]:
            files.add(stack["weapon"]["projectile"]["file"])
    files.update(item["file"] for item in manifest.get("projectiles", {}).values())
    for name in sorted(files):
        digest.update(name.encode())
        digest.update(sha256(read(name)).digest())
    return digest.hexdigest()


def review_header(text, completed):
    first, rest = text.split("\n", 1)
    return f"완료 {completed} /" + first.split("/", 1)[1] + "\n" + rest


def clean(image):
    transparent = Image.new("RGBA", image.size)
    transparent.paste(image, mask=image.getchannel("A"))
    return transparent


def save_double(image, path):
    width, height = image.size
    image.resize((width * SCALE, height * SCALE), Image.Resampling.NEAREST).save(
        path, optimize=True
    )


def sample_covered(alpha, point):
    x, y = point
    points = [(i, j) for j in range(max(0, y - 5), min(CELL, y + 6))
              for i in range(max(0, x - 5), min(CELL, x + 6))
              if alpha.getpixel((i, j))]
    if not points:
        raise ValueError(f"Socket {point} has no layer pixels within 5 dots")
    return list(min(points, key=lambda p: (p[0] - x)**2 + (p[1] - y)**2))


def close_weapon_occlusion(body, blade_alpha):
    # Only restore occlusion inside the body's silhouette. The two exposed
    # sides of a gap give the local color of the armor or cloth.
    result = body.copy()
    points = body.load()
    blade = blade_alpha.load()
    for y in range(CELL):
        for x in range(1, CELL - 1):
            if not blade[x, y]:
                continue
            left = x - 1
            while left > 0 and blade[left, y]:
                left -= 1
            right = x + 1
            while right < CELL - 1 and blade[right, y]:
                right += 1
            if points[left, y][3] and points[right, y][3]:
                result.putpixel((x, y), points[left if x - left <= right - x else right, y])
    return result


def split_pose(frame, split, masks, prefix, output):
    remaining = frame.getchannel("A")
    # At the ponytail's edge the scarf and hair touch. Keep red cloth and its
    # dark rim together so turning the ponytail cannot pull red pixels away.
    scarf_pigment = Image.new("L", frame.size)
    scarf_pigment.putdata([255 if pixel[3] and pixel[:3] in SCARF_RAMP else 0
                          for pixel in frame.getdata()])
    scarf_rim = scarf_pigment.filter(ImageFilter.MaxFilter(3))
    scarf_edge = masks["scarf"].filter(ImageFilter.MaxFilter(7))
    red_in_hair = ImageChops.multiply(ImageChops.multiply(masks["hair"], scarf_rim),
                                     scarf_edge)
    masks = {
        **masks,
        "hair": ImageChops.subtract(masks["hair"], red_in_hair),
        "scarf": ImageChops.lighter(masks["scarf"], red_in_hair),
    }
    images = {}
    metas = {}
    for name, part in split.items():
        coverage = ImageChops.multiply(masks[name], remaining)
        remaining = ImageChops.subtract(remaining, coverage)
        layer = Image.new("RGBA", frame.size)
        layer.paste(frame, mask=coverage)
        suffix = "weapon" if name == "blade" else f"loose_{name}"
        file = f"layers/{prefix}_{suffix}.png"
        save_double(layer, output / file)
        images[name] = layer
        metas[name] = {
            "file": file,
            "tip": sample_covered(coverage, part["tip"]),
        }
        if name == "blade":
            # The handle is occluded by the hand. The grip socket stays at the
            # hand center, so it need not be an opaque pixel in the weapon.
            metas[name]["grip"] = part["grip"]
            if "offhand" in part:
                hand = part["offhand"]
                metas[name]["offhand"] = {
                    "grip": hand["grip"], "tip": sample_covered(coverage, hand["tip"]),
                }
        else:
            metas[name].update(name=name, layer="back",
                               anchor=sample_covered(coverage, part["anchor"]))

    body = Image.new("RGBA", frame.size)
    body.paste(frame, mask=remaining)
    body = close_weapon_occlusion(body, images["blade"].getchannel("A"))
    body_file = f"layers/{prefix}_body.png"
    save_double(body, output / body_file)

    composite = Image.new("RGBA", frame.size)
    for part in (images["hair"], images["scarf"], body, images["blade"]):
        composite.alpha_composite(part)
    if composite.tobytes() != frame.tobytes():
        raise ValueError(f"Layer stack changed the original cel: {prefix}")
    return {"body": body_file, "loose": [metas["hair"], metas["scarf"]],
            "weapon": metas["blade"], "weapon_order": "front"}, [body, *images.values()]


def clip_preview(output, sequence):
    display = []
    durations = []
    for cel, ms in sequence:
        tile = Image.new("RGBA", cel.size, (31, 41, 50, 255))
        tile.alpha_composite(cel)
        display.append(tile.convert("RGB"))
        durations.append(ms)
    display[0].save(output, save_all=True, append_images=display[1:],
                    duration=durations, loop=0, optimize=False)


def art_sources(actor, tier):
    if actor == "ines":
        atlas = INES_EXCHANGE_ATLAS
        files = [INES_BASE, INES_WARDS, INES_EXCHANGE_META]
        recipe = read_json(ROOT / INES_BASE)["rows"]
        recipe["wards"] = read_json(ROOT / INES_WARDS)["row"]
        recipe["exchange"] = read_json(ROOT / INES_EXCHANGE_META)["row"]
    else:
        atlas = WARD_IMAGE
        files = [BASE, WARD_META]
        recipe = read_json(ROOT / BASE)["rows"]
        recipe["wards"] = read_json(ROOT / WARD_META)["row"]
    base_art = Image.open(ROOT / atlas).convert("RGBA")
    source_rows = recipe
    sources = dict.fromkeys(source_rows, base_art)
    revisions = {}
    if actor == "hero" and tier >= 2:
        for kind, directory in MOVE_ATLASES.items():
            art = f"{directory}/hero.webp"
            metadata = f"{directory}/manifest.json"
            moves = read_json(ROOT / metadata)["hero"]["moves"]
            source = Image.open(ROOT / art).convert("RGBA")
            for name, move in moves.items():
                row = f"{kind}_{name}"
                source_rows[row] = {"frames": [item["at"] for item in move["frames"]]}
                sources[row] = source
            revisions[art] = {"sha256": sha256((ROOT / art).read_bytes()).hexdigest(),
                              "manifest": metadata}
    return source_rows, sources, {
        "atlas": atlas,
        "sha256": sha256((ROOT / atlas).read_bytes()).hexdigest(),
        "frame_manifests": files,
        "move_atlases": revisions,
    }


def build(work, skill, tier, actor):
    output = work / "motion-v2" / actor
    (output / "layers").mkdir(parents=True, exist_ok=True)
    recipe_path = HERE / f"{actor}.json"
    recipe = read_json(recipe_path)
    source_rows, sources, provenance = art_sources(actor, tier)
    painted = {}
    if actor == "ines" or tier >= 2:
        painted = load_painted(actor, skill, sources["idle"], source_rows)
        provenance["painted_keys"] = painted_provenance(actor, ROOT)
    coverage = subprocess.check_output([
        "node", str(HERE / "masks.mjs"), str(skill), str(recipe_path)
    ])
    part_count = sum(len(split) for split in recipe["splits"].values())
    if len(coverage) != part_count * CELL * CELL:
        raise ValueError("Pixelcore returned the wrong number of mask bytes")
    masks = {}
    cursor = 0
    for pose, split in recipe["splits"].items():
        masks[pose] = {}
        for part in split:
            end = cursor + CELL * CELL
            masks[pose][part] = Image.frombytes("L", (CELL, CELL), coverage[cursor:end])
            cursor = end
    manifest = {
        "actor": actor, "cell": CELL, "pivot": PIVOT, "atlas_scale": SCALE,
        "coordinate_space": "logical pixels", "facing": "right",
        "timing_basis": "key_pose_review",
        "concept": recipe["concept"], "status": f"stage-{tier}-review",
        "source": provenance,
        "stances": {}, "rows": {}, "layers": {},
    }
    registered = {}
    cels = []

    def register(pose):
        if pose not in registered:
            if pose in painted:
                image = painted[pose]["images"]["composed"]
            else:
                name, index = pose.split(":")
                x, y = source_rows[name]["frames"][int(index)]
                image = clean(sources[name].crop((x, y, x + CELL, y + CELL)))
            atlas_x = len(cels) % COLUMNS * CELL
            atlas_y = len(cels) // COLUMNS * CELL
            cels.append(image)
            registered[pose] = ([atlas_x, atlas_y], image)
        return registered[pose]

    stances = recipe["stances"]
    poses = list(stances.values())
    manifest["rows"]["stances"] = {
        "frames": [register(pose)[0] for pose in poses],
        "ms": [160] * len(poses), "loop": False, "source_poses": poses,
    }
    for i, stance in enumerate(stances):
        manifest["stances"][stance] = {"row": "stances", "frame": i}

    sequence = []
    previews = {}
    layer_panels = []
    for name, spec in recipe["rows"].items():
        row_tier = spec.get("tier", 1)
        if row_tier > tier:
            continue
        keys = [stances.get(key, key) for key in spec["poses"]]
        frames, images = zip(*(register(key) for key in keys))
        row = {
            "frames": frames, "ms": spec["ms"], "loop": spec.get("loop", False),
            "start_stance": spec["start"], "end_stance": spec["end"], "tier": row_tier,
            "source_poses": keys,
        }
        if spec.get("terminal"):
            row["terminal"] = True
        if "lead_frame" in spec:
            row["lead_frame"] = spec["lead_frame"]
            row["lead_ms"] = sum(row["ms"][:row["lead_frame"]])
        geometry = {str(i): painted[key]["rig"] for i, key in enumerate(keys) if key in painted}
        if geometry:
            row["key_geometry"] = geometry
        frame_index = spec.get("contact")
        if frame_index is not None:
            row["contact"] = frame_index
            row["contact_ms"] = sum(row["ms"][:frame_index])
        if name == "idle":
            frame_index = 0
        if frame_index is not None:
            pose = keys[frame_index]
            prefix = f"{name}_{frame_index}"
            if pose in painted:
                rows, preview = save_painted_stack(painted[pose], prefix, output,
                                                    save_double, sample_covered)
            else:
                rows, preview = split_pose(images[frame_index], recipe["splits"][pose],
                                           masks[pose], prefix, output)
            manifest["layers"][f"{name}:{frame_index}"] = rows
            layer_panels.append((name, images[frame_index], preview))
        playback = list(zip(images, spec["ms"]))
        sequence.extend(playback)
        previews[name] = playback
        manifest["rows"][name] = row

    atlas = Image.new("RGBA", (COLUMNS * CELL, ((len(cels) + COLUMNS - 1) // COLUMNS) * CELL))
    for i, cel in enumerate(cels):
        atlas.paste(cel, (i % COLUMNS * CELL, i // COLUMNS * CELL))
    save_double(atlas, output / "atlas.png")
    review_path = HERE / f"{actor}-art-review.json"
    if review_path.is_file():
        review = read_json(review_path)
        if review["fingerprint"] == review_fingerprint(
            manifest, lambda path: (output / path).read_bytes()
        ):
            manifest["art_review"] = review
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    readmes = {1: "HERO-REVIEW.ko.md", 2: "HERO-TIER2.ko.md", 3: "HERO-TIER3.ko.md"}
    if actor == "ines":
        readmes = {1: "INES-REVIEW.ko.md", 2: "INES-TIER2.ko.md", 3: "INES-TIER3.ko.md"}
    readme = HERE / readmes[tier]
    (output / "README.md").write_text(review_header(readme.read_text(), int("art_review" in manifest)))
    clip_preview(work / f"{actor}-stage{tier}.gif", sequence)
    shutil.copyfile(work / f"{actor}-stage{tier}.gif", output / "playback.gif")
    if tier == 3:
        chain = previews["chain_1"] + previews["chain_2"][1:] + previews["chain_3"][1:]
        clip_preview(work / f"{actor}-chain.gif", chain)
        clip_preview(work / f"{actor}-rotation.gif", previews["turn_cut"] + previews["spin_slash"])
    panel = Image.new("RGB", (5 * CELL, 125 * len(layer_panels)), (31, 41, 50))
    draw = ImageDraw.Draw(panel)
    for row, (name, original, layers) in enumerate(layer_panels):
        for column, (label, image) in enumerate(zip(
                (name, "body", "hair", "scarf", "weapon"), (original, *layers))):
            tile = image.crop((0, 30, CELL, 150))
            panel.paste(tile, (column * CELL, 125 * row), tile)
            draw.text((column * CELL + 4, 125 * row + 3), label, fill="white")
    panel.save(work / f"{actor}-layer-review.png")
    print(f"{len(cels)} keys, {len(manifest['rows']) - 1} actions, "
          f"{len(manifest['layers'])} layer sets")
    return output


def package(output, work, tier):
    manifest = read_json(output / "manifest.json")
    files = {"atlas.png", "manifest.json", "README.md", "playback.gif"}
    for stack in manifest["layers"].values():
        files.update(stack_filenames(stack))
    with ZipFile(work / f"{output.name}-stage{tier}.zip", "w",
                 compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(files):
            path = output / name
            archive.write(path, path.relative_to(work))
        if archive.testzip() is not None:
            raise ValueError("ZIP CRC check failed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--pixelcore", type=Path, default=ROOT / ".agents/skills/pixelcore")
    parser.add_argument("--tier", type=int, choices=(1, 2, 3), default=1)
    parser.add_argument("--actor", choices=("hero", "ines"), default="hero")
    args = parser.parse_args()
    output = build(args.output, args.pixelcore, args.tier, args.actor)
    package(output, args.output, args.tier)
