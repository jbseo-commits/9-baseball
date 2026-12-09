"""Register hand-painted cels and their original layers."""
from base64 import b64decode, b64encode
from hashlib import sha256
import json
from pathlib import Path
import subprocess

from PIL import Image


CELL = 160
PAINTERS = {
    "hero": ("paint-hero-rotation.mjs", {
        "idle": ("idle", 0), "cross": ("advance", 4), "reverse": ("retreat", 4),
        "wide": ("heavy_counter", 3),
    }),
    "ines": ("paint-ines-reaction.mjs", {
        "idle": ("idle", 0), "down": ("defeat", 0), "step": ("advance", 1),
        "drive": ("attack", 2), "guard": ("wards", 7),
    }),
    "karna": ("paint-karna-reaction.mjs", {
        "idle": ("idle", 0), "down": ("defeat", 0), "lunge": ("attack", 2),
        "settle": ("attack", 3), "stride": ("advance", 1), "wide": ("wards", 1),
        "brace": ("wards", 7), "cross": ("wards", 3),
    }),
    "liv": ("paint-liv-reaction.mjs", {
        "idle": ("idle", 0), "standing": ("idle", 0), "kneeling": ("defeat", 0),
        "wide": ("wards", 7), "lunge": ("attack", 2), "stride": ("advance", 1),
        "settle": ("attack", 3),
    }),
    "sera": ("paint-sera-reaction.mjs", {
        "idle": ("readyMotion", 0), "down": ("defeatMotion", 1),
        "reach": ("riposteMotion", 3), "wide": ("wards", 7),
    }),
    "BELL-B01": ("paint-bell-b01.mjs", {"sealed": ("idle", 0), "open": ("phase2Idle", 0)}),
    "KITE-B01": ("paint-kite-b01.mjs", {"spread": ("idle", 0), "furled": ("phase2Idle", 0)}),
    "REEL-B01": ("paint-reel-b01.mjs", {"upright": ("idle", 0), "laid": ("phase2Idle", 0)}),
    "KILN-B01": ("paint-kiln-b01.mjs", {"upright": ("idle", 0), "folded": ("phase2Idle", 0)}),
    "SCRIPT-B01": ("paint-script-b01.mjs", {"upright": ("idle", 0), "press": ("phase2Idle", 0)}),
    "GLASS-B01": ("paint-glass-b01.mjs", {"upright": ("idle", 0), "lowered": ("phase2Idle", 0)}),
    "ROOT-B01": ("paint-root-b01.mjs", {"upright": ("idle", 0), "rooted": ("phase2Idle", 0)}),
    "ASH-B01": ("paint-ash-b01.mjs", {"vertical": ("idle", 0), "horizontal": ("phase2Idle", 0)}),
    "TIDE-B01": ("paint-tide-b01.mjs", {"catcher": ("idle", 0), "gate": ("phase2Idle", 0)}),
    "NAIL-B01": ("paint-nail-b01.mjs", {"raised": ("idle", 0), "folded": ("phase2Idle", 0)}),
    "BELL-E01": ("paint-bell-e01.mjs", {"upright": ("idle", 0), "released": ("release", 0)}),
    "BELL-E02": ("paint-bell-e02.mjs", {"closed": ("idle", 0), "open": ("release", 0)}),
    "BELL-E03": ("paint-bell-e03.mjs", {"idle": ("idle", 0), "released": ("release", 0)}),
    "KITE-E01": ("paint-kite-e01.mjs", {"idle": ("idle", 0)}),
    "KITE-E02": ("paint-kite-e02.mjs", {"idle": ("idle", 0), "released": ("release", 0)}),
    "KITE-E03": ("paint-kite-e03.mjs", {"idle": ("idle", 0)}),
    "REEL-E01": ("paint-reel-e01.mjs", {"idle": ("idle", 0), "released": ("release", 0)}),
    "REEL-E02": ("paint-reel-e02.mjs", {"closed": ("idle", 0), "open": ("release", 0)}),
    "REEL-E03": ("paint-reel-e03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KILN-E01": ("paint-kiln-e01.mjs", {"closed": ("idle", 0), "open": ("release", 0)}),
    "KILN-E02": ("paint-kiln-e02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KILN-E03": ("paint-kiln-e03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "SCRIPT-E01": ("paint-script-e01.mjs", {"idle": ("idle", 0)}),
    "SCRIPT-E02": ("paint-script-e02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "SCRIPT-E03": ("paint-script-e03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "GLASS-E01": ("paint-glass-e01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "GLASS-E02": ("paint-glass-e02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "GLASS-E03": ("paint-glass-e03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ROOT-E01": ("paint-root-e01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ROOT-E02": ("paint-root-e02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ROOT-E03": ("paint-root-e03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ASH-E01": ("paint-ash-e01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ASH-E02": ("paint-ash-e02.mjs", {"idle": ("idle", 0)}),
    "ASH-E03": ("paint-ash-e03.mjs", {"idle": ("idle", 0)}),
    "TIDE-E01": ("paint-tide-e01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "TIDE-E02": ("paint-tide-e02.mjs", {"idle": ("idle", 0)}),
    "TIDE-E03": ("paint-tide-e03.mjs", {"idle": ("idle", 0)}),
    "NAIL-E01": ("paint-nail-e01.mjs", {"idle": ("idle", 0)}),
    "NAIL-E02": ("paint-nail-e02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "NAIL-E03": ("paint-nail-e03.mjs", {"idle": ("idle", 0)}),
    "BELL-N01": ("paint-bell-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "BELL-N02": ("paint-bell-n02.mjs", {"idle": ("idle", 0)}),
    "BELL-N03": ("paint-bell-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "BELL-N04": ("paint-bell-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KITE-N01": ("paint-kite-n01.mjs", {"idle": ("idle", 0)}),
    "KITE-N02": ("paint-kite-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KITE-N03": ("paint-kite-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KITE-N04": ("paint-kite-n04.mjs", {"idle": ("idle", 0)}),
    "REEL-N01": ("paint-reel-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0), "recover": ("recover", 0)}),
    "REEL-N02": ("paint-reel-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "REEL-N03": ("paint-reel-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "REEL-N04": ("paint-reel-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KILN-N01": ("paint-kiln-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KILN-N02": ("paint-kiln-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KILN-N03": ("paint-kiln-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "KILN-N04": ("paint-kiln-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "SCRIPT-N01": ("paint-script-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "SCRIPT-N02": ("paint-script-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "SCRIPT-N03": ("paint-script-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0), "recover": ("recover", 0)}),
    "SCRIPT-N04": ("paint-script-n04.mjs", {"idle": ("idle", 0), "recover": ("recover", 0)}),
    "GLASS-N01": ("paint-glass-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "GLASS-N02": ("paint-glass-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "GLASS-N03": ("paint-glass-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0), "recover": ("recover", 0)}),
    "GLASS-N04": ("paint-glass-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ROOT-N01": ("paint-root-n01.mjs", {"idle": ("idle", 0)}),
    "ROOT-N02": ("paint-root-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ROOT-N03": ("paint-root-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ROOT-N04": ("paint-root-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ASH-N01": ("paint-ash-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ASH-N02": ("paint-ash-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ASH-N03": ("paint-ash-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "ASH-N04": ("paint-ash-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "TIDE-N01": ("paint-tide-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "TIDE-N02": ("paint-tide-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "TIDE-N03": ("paint-tide-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "TIDE-N04": ("paint-tide-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "NAIL-N04": ("paint-nail-n04.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "NAIL-N03": ("paint-nail-n03.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "NAIL-N02": ("paint-nail-n02.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
    "NAIL-N01": ("paint-nail-n01.mjs", {"idle": ("idle", 0), "release": ("release", 0)}),
}


def paint_from_keys(actor, skill, lookup):
    name, references = PAINTERS[actor]
    painter = Path(__file__).with_name(name)
    seeds = {name: b64encode(lookup(row, index).tobytes()).decode("ascii")
             for name, (row, index) in references.items()}
    encoded = subprocess.check_output(
        ["node", str(painter), str(skill)], input=json.dumps(seeds).encode()
    )
    return {
        f"painted/{key['name']}:0": {
            "images": {name: Image.frombytes("RGBA", (CELL, CELL), b64decode(pixels))
                       for name, pixels in key["pixels"].items()},
            "rig": key["rig"],
        }
        for key in json.loads(encoded)
    }


def load_painted(actor, skill, source, rows):
    def lookup(row, index):
        x, y = rows[row]["frames"][index]
        return source.crop((x, y, x + CELL, y + CELL))

    return paint_from_keys(actor, skill, lookup)


def painted_provenance(actor, root):
    name, references = PAINTERS[actor]
    painter = Path(__file__).with_name(name)
    return {
        "painter": str(painter.relative_to(root)),
        "sha256": sha256(painter.read_bytes()).hexdigest(),
        "reference_poses": {key: list(source) for key, source in references.items()},
    }


def save_painted_stack(key, prefix, output, save_double, sample_covered):
    images = key["images"]
    rig = key["rig"]
    files = {}
    parts = rig["loose_layers"] if "loose_layers" in rig else {
        name: {**rig[name], "layer": "back"} for name in ("hair", "scarf")}
    items = [("body", "body"), ("weapon", "weapon")] + [(name, f"loose_{name}") for name in parts]
    for name, suffix in items:
        file = f"layers/{prefix}_{suffix}.png"
        save_double(images[name], output / file)
        files[name] = file

    loose = []
    for name, guide in parts.items():
        alpha = images[name].getchannel("A")
        anchor = sample_covered(alpha, guide["anchor"])
        tip = sample_covered(alpha, guide["tip"])
        for measured, intended in ((anchor, guide["anchor"]), (tip, guide["tip"])):
            if max(abs(a-b) for a,b in zip(measured, intended)) > 1:
                raise ValueError(f"Adjust the {name} socket for {prefix}: {intended} versus {measured}")
        loose.append({"name": name, "file": files[name], "layer": guide["layer"],
                      "anchor": anchor, "tip": tip})

    weapon = {
        "file": files["weapon"],
        "grip": rig["grip"], "tip": rig["tip"],
    }
    if "weapon_occluded_spans" in rig:
        weapon["occluded_spans"] = rig["weapon_occluded_spans"]
    if "blade_root" in rig:
        weapon["guard"] = rig["blade_root"]
    if "shaft" in rig:
        weapon.update(support_grip=rig["hands"][1], shaft=rig["shaft"])
    combined = images["weapon"].copy()
    if "offhand" in images:
        offhand = f"layers/{prefix}_weapon_offhand.png"
        save_double(images["offhand"], output / offhand)
        weapon["offhand"] = {**rig["offhand"], "file": offhand}
        combined.alpha_composite(images["offhand"])
    alpha = images["weapon"].getchannel("A")
    for point in ("grip", "tip", "support_grip"):
        if point not in weapon:
            continue
        if not alpha.getpixel(tuple(weapon[point])):
            raise ValueError(f"Painted weapon {point} disconnected for {prefix}")
    stack = {"body": files["body"], "loose": loose, "weapon": weapon,
             "weapon_order": rig.get("weapon_order", "back")}
    return stack, [images[name] for name in ("body", *parts)] + [combined]
