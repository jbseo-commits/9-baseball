"""Produce the actual landscape-size motion and layer inspection evidence."""
import argparse
from math import cos, sin, radians
from pathlib import Path

from PIL import Image, ImageDraw

from build import ROOT, read_json, visible_weapon


PIVOT = (80, 144)
WORLD = (480, 270)
LANDSCAPE = (844, 390)
ART_SCALE = 1.25


def cel(atlas, frame, scale):
    x, y = frame
    tile = atlas.crop((scale * x, scale * y, scale * (x + 160), scale * (y + 160)))
    return tile.resize((160, 160), Image.Resampling.NEAREST)


def tile_layer(directory, name):
    return Image.open(directory / name).convert("RGBA").resize((160, 160), Image.Resampling.NEAREST)


def rotate_at_anchor(layer, point, degrees):
    x, y = point
    c = cos(radians(degrees))
    s = sin(radians(degrees))
    inverse = (c, s, x - c * x - s * y, -s, c, y + s * x - c * y)
    return layer.transform(layer.size, Image.Transform.AFFINE, inverse, Image.Resampling.NEAREST)


def compose(body, weapons, loose, degrees):
    canvas = Image.new("RGBA", body.size)
    def cloth(side):
        for image, anchor, layer in loose:
            if layer == side:
                canvas.alpha_composite(rotate_at_anchor(image, anchor, degrees) if degrees else image)
    cloth("back")
    for item in weapons["back"]:
        canvas.alpha_composite(item)
    canvas.alpha_composite(body)
    cloth("front")
    for item in weapons["front"]:
        canvas.alpha_composite(item)
    return canvas


def evidence_layers(output, actor, manifest):
    sets = list(manifest["layers"].items())
    row_height = 178
    for start in range(0, len(sets), 8):
        items = sets[start:start + 8]
        board = Image.new("RGB", (640, len(items) * row_height), (31, 41, 50))
        title = ImageDraw.Draw(board)
        for i, (key, spec) in enumerate(items):
            body = tile_layer(actor, spec["body"])
            weapon = visible_weapon(tile_layer(actor, spec["weapon"]["file"]), spec["weapon"])
            order = spec["weapon_order"]
            weapons = {"back": [], "front": []}
            weapons[order].append(weapon)
            offhand = spec["weapon"].get("offhand", {})
            if "file" in offhand:
                side = weapons[offhand.get("layer", order)]
                offhand_image = visible_weapon(tile_layer(actor, offhand["file"]), offhand)
                side.insert(0 if offhand.get("before_weapon") else len(side), offhand_image)
            loose = [(tile_layer(actor, item["file"]), item["anchor"], item["layer"])
                     for item in spec["loose"]]
            plates = [(key, body)]
            static_body = visible_weapon(body, {"occluded_spans": spec.get("body_occluded_spans")})
            projectile = spec["weapon"].get("projectile", {})
            for angle in (0, 6, -6):
                plate = compose(static_body if angle == 0 else body, weapons, loose, angle)
                if angle == 0 and projectile.get("composite"):
                    plate.alpha_composite(tile_layer(actor, projectile["file"]))
                plates.append((f"{angle:+} deg", plate))
            for j, (label, sprite) in enumerate(plates):
                x, y = 160 * j, row_height * i
                board.paste(sprite, (x, y + 14), sprite)
                title.text((x + 4, y + 3), label, fill="white")
        board.save(output / f"{manifest['actor']}-layer-motion-{start // 8 + 1}.png", optimize=True)


def evidence_grips(output, actor, manifest):
    keys = [(name, stack) for name, stack in manifest["layers"].items() if "shaft" in stack["weapon"]]
    if not keys:
        return
    columns, width, height = 6, 160, 110
    board = Image.new("RGB", (columns * width, ((len(keys) + columns - 1) // columns) * height),
                      (31, 41, 50))
    draw = ImageDraw.Draw(board)
    for i, (name, stack) in enumerate(keys):
        spec = stack["weapon"]
        weapon = tile_layer(actor, spec["file"])
        y0 = min(max(weapon.getbbox()[1] - 8, 0), 64)
        crop = weapon.crop((0, y0, width, y0 + 96))
        x, y = i % columns * width, i // columns * height
        board.paste(crop, (x, y + 11), crop)
        for p, color in ((spec["grip"], "#e66462"), (spec["support_grip"], "#ffdb81")):
            u, v = x + p[0], y + 11 + p[1] - y0
            draw.rectangle((u - 1, v - 1, u + 1, v + 1), outline=color)
        draw.text((x + 5, y + 3), name, fill="white")
    board.save(output / f"{manifest['actor']}-weapon-grips.png", optimize=True)


def evidence_offhand_pivots(output, actor, manifest, kind):
    keys = [(key, stack) for key, stack in manifest["layers"].items()
            if stack["weapon"].get("offhand", {}).get("kind") == kind]
    for start in range(0, len(keys), 8):
        page = keys[start:start + 8]
        row_height = 178
        board = Image.new("RGB", (640, len(page) * row_height), (31, 41, 50))
        draw = ImageDraw.Draw(board)
        for i, (key, stack) in enumerate(page):
            weapon = stack["weapon"]
            offhand = weapon["offhand"]
            order = stack["weapon_order"]
            full = tile_layer(actor, offhand["file"])
            body = tile_layer(actor, stack["body"])
            main = visible_weapon(tile_layer(actor, weapon["file"]), weapon)
            loose = [(tile_layer(actor, item["file"]), item["anchor"], item["layer"])
                     for item in stack["loose"]]
            for j, degrees in enumerate((0, -6, 6)):
                weapons = {"front": [], "back": []}
                weapons[order].append(main)
                fragment = (rotate_at_anchor(full, offhand["grip"], degrees) if degrees
                            else visible_weapon(full, offhand))
                hand = weapons[offhand.get("layer", order)]
                hand.insert(0 if offhand.get("before_weapon") else len(hand), fragment)
                shown_body = (body if degrees else
                              visible_weapon(body, {"occluded_spans": stack.get("body_occluded_spans")}))
                sprite = compose(shown_body, weapons, loose, degrees)
                offset = (160 * j, row_height * i + 14)
                board.paste(sprite, offset, sprite)
                draw.text((offset[0] + 4, offset[1]-11), f"{key} {degrees:+} deg", fill="white")
            board.paste(full, (480, row_height * i + 14), full)
            x, y = offhand["grip"]
            center = row_height * i + y + 14
            draw.rectangle((480+x-1, center-1, 480+x+1, center+1), outline="#ffdb81")
        board.save(output / f"{manifest['actor']}-{kind}-pivots-{start // 8 + 1}.png", optimize=True)


def evidence_rotation_keys(output, atlas, manifest):
    canvas = Image.new("RGB", (960, 384), (31, 41, 50))
    draw = ImageDraw.Draw(canvas)
    for y, name in enumerate(("turn_cut", "spin_slash")):
        row = manifest["rows"][name]
        for x, frame in enumerate(row["frames"]):
            sprite = cel(atlas, frame, manifest["atlas_scale"])
            ox, oy = x * 160, y * 192
            canvas.paste(sprite, (ox, oy + 20), sprite)
            label = f"{name} {x + 1}" + (" · contact" if x == row["contact"] else "")
            draw.text((ox + 5, oy + 6), label, fill="white")
    canvas.save(output / f"{manifest['actor']}-rotation-sheet.png", optimize=True)


def place(field, sprite, point, scale):
    size = round(160 * scale)
    resized = sprite.resize((size, size), Image.Resampling.NEAREST)
    x, y = (round(at - pivot * scale) for at, pivot in zip(point, PIVOT))
    field.alpha_composite(resized, (x, y))


def battle_palette(atlas, opponent, stage):
    actors = {rgba[:3] for image in (atlas, opponent)
              for _, rgba in image.getcolors(image.width * image.height) if rgba[3]}
    background = stage.convert("RGB").quantize(colors=256 - len(actors), dither=Image.Dither.NONE)
    swatches = background.getpalette()
    scenery = {tuple(swatches[3*i:3*i+3]) for _, i in background.getcolors()}
    rgb = [channel for color in sorted(actors | scenery) for channel in color]
    palette = Image.new("P", (1, 1))
    palette.putpalette(rgb + [0] * (768 - len(rgb)))
    return palette


def evidence_battle(output, atlas, manifest):
    art = ROOT / "assets/melee"
    title = manifest["actor"]
    background = {"KITE-B01": "bg-escarpment.webp", "KITE-N01": "bg-escarpment.webp", "KITE-N02": "bg-escarpment.webp", "KITE-N03": "bg-escarpment.webp", "KITE-N04": "bg-escarpment.webp", "KITE-E01": "bg-escarpment.webp",
                  "KITE-E02": "bg-escarpment.webp", "KITE-E03": "bg-escarpment.webp",
                  "REEL-B01": "bg-foundry.webp", "REEL-E01": "bg-foundry.webp",
                  "REEL-E02": "bg-foundry.webp", "REEL-E03": "bg-foundry.webp",
                  "REEL-N01": "bg-foundry.webp", "REEL-N02": "bg-foundry.webp", "REEL-N03": "bg-foundry.webp", "REEL-N04": "bg-foundry.webp",
                  "KILN-B01": "bg-ash-kiln.webp", "KILN-N01": "bg-ash-kiln.webp", "KILN-N02": "bg-ash-kiln.webp", "KILN-N03": "bg-ash-kiln.webp", "KILN-N04": "bg-ash-kiln.webp", "KILN-E01": "bg-ash-kiln.webp",
                  "KILN-E02": "bg-ash-kiln.webp", "KILN-E03": "bg-ash-kiln.webp", "SCRIPT-B01": "bg-escarpment.webp",
                  "SCRIPT-E01": "bg-escarpment.webp", "SCRIPT-N01": "bg-escarpment.webp", "SCRIPT-N02": "bg-escarpment.webp", "SCRIPT-N03": "bg-escarpment.webp", "SCRIPT-N04": "bg-escarpment.webp", "SCRIPT-E02": "bg-escarpment.webp",
                  "SCRIPT-E03": "bg-escarpment.webp",
                  "GLASS-B01": "bg-escarpment.webp", "GLASS-N01": "bg-escarpment.webp", "GLASS-N02": "bg-escarpment.webp", "GLASS-N03": "bg-escarpment.webp", "GLASS-N04": "bg-escarpment.webp", "GLASS-E01": "bg-escarpment.webp",
                  "GLASS-E02": "bg-escarpment.webp", "GLASS-E03": "bg-escarpment.webp", "ROOT-B01": "bg-salt-road.webp", "ROOT-N01": "bg-salt-road.webp", "ROOT-N02": "bg-salt-road.webp", "ROOT-N03": "bg-salt-road.webp", "ROOT-N04": "bg-salt-road.webp",
                  "ROOT-E01": "bg-salt-road.webp", "ROOT-E02": "bg-salt-road.webp", "ROOT-E03": "bg-salt-road.webp",
                  "ASH-B01": "bg-ash-kiln.webp", "ASH-N01": "bg-ash-kiln.webp", "ASH-N02": "bg-ash-kiln.webp", "ASH-N03": "bg-ash-kiln.webp", "ASH-N04": "bg-ash-kiln.webp", "ASH-E01": "bg-ash-kiln.webp", "ASH-E02": "bg-ash-kiln.webp", "ASH-E03": "bg-ash-kiln.webp", "TIDE-B01": "bg-salt-tide.webp", "TIDE-N01": "bg-salt-tide.webp", "TIDE-N02": "bg-salt-tide.webp", "TIDE-N03": "bg-salt-tide.webp", "TIDE-N04": "bg-salt-tide.webp", "TIDE-E01": "bg-salt-tide.webp", "TIDE-E02": "bg-salt-tide.webp", "TIDE-E03": "bg-salt-tide.webp",
                  "NAIL-B01": "bg-escarpment.webp",
                  "NAIL-N01": "bg-escarpment.webp", "NAIL-N02": "bg-escarpment.webp", "NAIL-N03": "bg-escarpment.webp", "NAIL-N04": "bg-escarpment.webp",
                   "NAIL-E01": "bg-escarpment.webp", "NAIL-E02": "bg-escarpment.webp", "NAIL-E03": "bg-escarpment.webp"}.get(title, "bg-gate.webp")
    scene = Image.open(art / background).convert("RGBA").resize(WORLD, Image.Resampling.NEAREST)
    stage = scene.copy()
    if manifest["facing"] == "left":
        hero = ROOT / "motion-v2/hero"
        hero_manifest = read_json(hero / "manifest.json")
        opponent = cel(Image.open(hero / "atlas.png").convert("RGBA"),
                       hero_manifest["rows"]["idle"]["frames"][0], hero_manifest["atlas_scale"])
        place(scene, opponent, (140, 236), ART_SCALE)
        fighter_point = (316, 224)
    else:
        archer = read_json(art / "v1/archer.json")
        opponent = cel(Image.open(art / "v1/archer.webp").convert("RGBA"),
                       archer["rows"]["idle"]["frames"][0], 1)
        place(scene, opponent, (316, 224), ART_SCALE * 0.87)
        fighter_point = (140, 236)
    palette = battle_palette(atlas, opponent, stage)

    def render(sprite):
        scene_frame = scene.copy()
        place(scene_frame, sprite, fighter_point, ART_SCALE)
        width, height = LANDSCAPE
        viewport = Image.new("RGB", (width, height), (10, 12, 16))
        inner = round(WORLD[0] * height / WORLD[1])
        viewport.paste(scene_frame.resize((inner, height), Image.Resampling.NEAREST),
                       ((width - inner) // 2, 0))
        return viewport

    actor = manifest["actor"]
    rows = manifest["rows"]
    clips = {f"{actor}-all-battle-scale": (name for name, row in rows.items()
                                          if name != "stances" and not row.get("reference_only"))}
    if {"turn_cut", "spin_slash"} <= rows.keys():
        clips[f"{actor}-rotations-battle-scale"] = ("turn_cut", "spin_slash")
    if {"chain_1", "chain_2", "chain_3"} <= rows.keys():
        clips[f"{actor}-chain-battle-scale"] = ("chain_1", "chain_2", "chain_3")
    if actor == "karna":
        clips["karna-basic-battle-scale"] = ("guard_high", "parry_low", "hurt_high",
                                            "hurt_mid", "hurt_low", "heavy_strike")
        if "finisher" in rows:
            clips["karna-finisher-battle-scale"] = ("guard_riposte", "parry_cut", "step_cut",
                                                    "recover_from_hurt", "rising_cut", "finisher")
    if actor == "liv" and "heavy_strike" in rows:
        clips["liv-basic-battle-scale"] = ("retreat", "parry_high", "parry_mid", "parry_low",
                                          "hurt_high", "hurt_mid", "hurt_low", "heavy_strike")
    if actor == "sera" and "hurt_low" in rows:
        clips["sera-basic-battle-scale"] = ("retreat", "guard_high", "parry_high", "parry_mid", "parry_low",
                                           "hurt_high", "hurt_mid", "hurt_low", "heavy_strike")
        if "finisher" in rows:
            clips["sera-finisher-battle-scale"] = ("guard_riposte", "parry_cut", "step_cut", "rising_cut", "finisher")
    if actor == "BELL-B01" and "reload" in rows:
        clips["BELL-B01-phases-battle-scale"] = ("idle", "tell", "release", "recoil", "reload",
                                                "phase_transition", "phase2_idle", "phase2_tell",
                                                "phase2_release", "phase2_reload")
        clips["BELL-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low",
                                                   "stagger", "break")
        clips["BELL-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["BELL-B01-reactions-battle-scale"])
    if actor == "KITE-B01" and "reload" in rows:
        clips["KITE-B01-phases-battle-scale"] = ("idle", "tell", "release", "pattern_2_tell",
                                                "pattern_2_release", "phase_transition", "phase2_idle",
                                                "phase2_tell", "phase2_release", "phase2_recoil", "phase2_reload")
        clips["KITE-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break")
        clips["KITE-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["KITE-B01-reactions-battle-scale"])
    if actor == "REEL-B01" and "reload" in rows:
        clips["REEL-B01-phases-battle-scale"] = ("idle", "tell", "release", "recoil", "reload",
                                                "phase_transition", "phase2_idle", "phase2_tell",
                                                "phase2_release", "phase2_recoil", "phase2_reload")
        clips["REEL-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low",
                                                   "stagger", "break")
        clips["REEL-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["REEL-B01-reactions-battle-scale"])
    if actor == "KILN-B01" and "reload" in rows:
        clips["KILN-B01-phases-battle-scale"] = ("idle", "tell", "release", "pattern_2_tell",
                                                "pattern_2_release", "phase_transition", "phase2_idle",
                                                "phase2_tell", "phase2_release", "pattern_4_tell",
                                                "pattern_4_release", "phase2_recoil", "phase2_reload")
    if actor == "SCRIPT-B01" and "reload" in rows:
        clips["SCRIPT-B01-phases-battle-scale"] = ("idle", "tell", "release", "pattern_2_tell",
                                                  "pattern_2_release", "recoil", "reload", "phase_transition",
                                                  "phase2_idle", "phase2_tell", "phase2_release", "phase2_recoil",
                                                  "phase2_reload")
        clips["SCRIPT-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break")
        clips["SCRIPT-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["SCRIPT-B01-reactions-battle-scale"])
    if actor == "GLASS-B01" and "reload" in rows:
        clips["GLASS-B01-phases-battle-scale"] = ("idle", "tell", "release", "pattern_2_tell",
                                                  "pattern_2_release", "phase_transition", "phase2_idle",
                                                  "phase2_tell", "phase2_release", "pattern_4_tell",
                                                  "pattern_4_release", "phase2_recoil", "phase2_reload")
        clips["GLASS-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break")
        clips["GLASS-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["GLASS-B01-reactions-battle-scale"])
    if actor == "ROOT-B01" and "reload" in rows:
        clips["ROOT-B01-phases-battle-scale"] = ("idle", "tell", "release", "recoil", "reload", "phase_transition",
                                                 "phase2_idle", "phase2_tell", "phase2_release", "phase2_recoil",
                                                 "phase2_reload")
        clips["ROOT-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break")
        clips["ROOT-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["ROOT-B01-reactions-battle-scale"])
    if actor == "ASH-B01" and "reload" in rows:
        clips["ASH-B01-phases-battle-scale"] = ("idle", "tell", "release", "recoil", "reload", "phase_transition",
                                                "phase2_idle", "phase2_tell", "phase2_release", "phase2_recoil",
                                                "phase2_reload")
        clips["ASH-B01-reactions-battle-scale"] = ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break")
        clips["ASH-B01-phase2-reactions-battle-scale"] = tuple(
            "phase2_" + name for name in clips["ASH-B01-reactions-battle-scale"])
    if actor in {"TIDE-B01", "NAIL-B01"} and "reload" in rows:
        clips[f"{actor}-phases-battle-scale"] = ("idle", "tell", "release", "pattern_2_tell", "pattern_2_release",
                                               "phase_transition", "phase2_idle", "phase2_tell", "phase2_release",
                                               "phase2_recoil", "phase2_reload")
        reactions = ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break")
        clips[f"{actor}-reactions-battle-scale"] = reactions
        clips[f"{actor}-phase2-reactions-battle-scale"] = tuple("phase2_" + name for name in reactions)
    if manifest.get("grade") in {"elite", "normal"} and "reload" in rows:
        clips[f"{actor}-attack-battle-scale"] = ("idle", "tell", "release", "recoil", "reload")
        clips[f"{actor}-reactions-battle-scale"] = tuple(
            name for name in ("retreat", "hurt_high", "hurt_mid", "hurt_low", "stagger", "break", "defeat") if name in rows)
        if "pattern_2_reload" in rows:
            clips[f"{actor}-second-attack-battle-scale"] = (
                "idle", "pattern_2_tell", "pattern_2_release", "pattern_2_recoil", "pattern_2_reload")
        extra = tuple(f"pattern_{index}_{action}" for index in (3, 4)
                      for action in ("tell", "release", "recoil", "reload")
                      if f"pattern_{index}_{action}" in rows)
        if extra:
            clips[f"{actor}-alternate-attacks-battle-scale"] = ("idle", *extra)
    if "source_cycle" in rows:
        clips[f"{actor}-source-cycle-battle-scale"] = ("idle", "source_cycle")
    contacts = []
    for file, names in clips.items():
        frames = []
        durations = []
        for name in names:
            row = manifest["rows"][name]
            for i, (source, ms) in enumerate(zip(row["frames"], row["ms"], strict=True)):
                plate = render(cel(atlas, source, manifest["atlas_scale"]))
                if (file in {f"{actor}-rotations-battle-scale", "karna-basic-battle-scale"}
                        and i == row.get("contact")):
                    contacts.append(plate)
                frames.append(plate.quantize(palette=palette, dither=Image.Dither.NONE))
                durations.append(((ms + 5) // 10) * 10)
        path = output / f"{file}.gif"
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=durations,
                       loop=0, optimize=False)
        with Image.open(path) as encoded:
            length = 0
            for i in range(encoded.n_frames):
                encoded.seek(i)
                length += encoded.info["duration"]
            assert encoded.n_frames <= len(frames) and encoded.size == LANDSCAPE
            assert length == sum(durations), (file, length, sum(durations))
    for i, frame in enumerate(contacts):
        frame.save(output / f"{actor}-contact-battle-{i+1}.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("artifact", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    manifest = read_json(args.artifact / "manifest.json")
    atlas = Image.open(args.artifact / "atlas.png").convert("RGBA")
    if {"turn_cut", "spin_slash"} <= manifest["rows"].keys():
        evidence_rotation_keys(args.output, atlas, manifest)
    evidence_layers(args.output, args.artifact, manifest)
    evidence_grips(args.output, args.artifact, manifest)
    if manifest["actor"] == "sera":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "shield")
    if manifest["actor"] == "GLASS-B01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "reflector")
    if manifest["actor"] == "ASH-B01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "wick-lance")
    if manifest["actor"] == "TIDE-B01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "catcher")
    if manifest["actor"] in {"BELL-E01", "BELL-E03"}:
        evidence_offhand_pivots(args.output, args.artifact, manifest, "hanging-bell")
    if manifest["actor"] == "BELL-E02":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "door-leaf")
    if manifest["actor"] in {"REEL-E01", "REEL-E03"}:
        evidence_offhand_pivots(args.output, args.artifact, manifest, "reel-wheel")
    if manifest["actor"] == "KILN-E01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "shoulder-vessel")
    if manifest["actor"] == "KILN-E03":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "snail-shell")
    if manifest["actor"] == "SCRIPT-E01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "survey-board")
    if manifest["actor"] == "GLASS-E03":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "polar-shield")
    if manifest["actor"] == "ROOT-E03":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "seed-cradle")
    if manifest["actor"] == "TIDE-E02":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "twin-shell")
    if manifest["actor"] == "TIDE-E03":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "diver-hook")
    if manifest["actor"] == "NAIL-E01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "wrist-lock")
    if manifest["actor"] == "NAIL-E02":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "folding-cuff")
    if manifest["actor"] == "NAIL-E03":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "ground-prop")
    if manifest["actor"] == "BELL-N04":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "drive-wheel")
    if manifest["actor"] == "SCRIPT-N01":
        evidence_offhand_pivots(args.output, args.artifact, manifest, "lantern-staff")
    evidence_battle(args.output, atlas, manifest)
