"""Reuse the game's authored, unlit projectile cels without the flight effects."""
from base64 import b64decode
import json
import subprocess

from PIL import Image

from build import CELL, HERE, ROOT, read_json, save_double


DISPLAY = ROOT / "docs/melee/enemy-roster/production/projectiles.json"
SOURCE_FILES = (
    "src/melee/stage/projectile-art.js",
    "assets/melee/ordnance/cels.json",
    str(DISPLAY.relative_to(ROOT)),
)
GROUND = {"cross", "ridge", "ring", "stamp"}


def write_ordnance(actor, output, manifest, atlas):
    display = read_json(DISPLAY).get(actor, {})
    patterns = {spec["release"]: {**spec, "displayShot": display.get(spec["release"])}
                for spec in manifest["source_patterns"]}
    pending = {}
    shots = {}
    authored = {
        manifest["rows"][row]["source_poses"][int(index)]: layers["weapon"]["projectile"]
        for key, layers in manifest["layers"].items()
        for row, index in [key.rsplit(":", 1)]
        if "projectile" in layers["weapon"]
    }
    for row_name, row in manifest["rows"].items():
        for i in row.get("release_keys", ()):
            pose = row["source_poses"][i]
            release = pose.split(":")[0]
            pattern = patterns[release]
            display_shot = display.get(release, {})
            has_carrier = display_shot.get("floorCarrier", False)
            has_ink_payload = "projectedWave" in manifest["damage_delivery"] and display_shot.get("kind") == "inkCloud"
            if pattern["travel"] in GROUND and not has_carrier:
                continue
            has_projectile = {"projectile", "tetheredProjectile"} & set(manifest["damage_delivery"])
            if not (has_projectile or has_carrier or has_ink_payload):
                continue
            key = f"{row_name}:{i}"
            projectile = authored.get(pose)
            if projectile:
                pending[key] = projectile
                continue
            point = row["sockets"][str(i)]["release"]
            shots.setdefault(pose, {"point": point, "pattern": pattern})
            pending[key] = pose
    if not shots:
        return pending

    palette = sorted([rgba[:3] for _, rgba in atlas.getcolors(atlas.width * atlas.height) if rgba[3]])
    order = list(shots)
    args = json.dumps({"shots": list(shots.values()), "palette": palette})
    data = subprocess.check_output(
        ["node", str(HERE / "render-ordnance.mjs"), str(ROOT)], input=args.encode()
    )
    (output / "layers").mkdir(exist_ok=True)
    files = {}
    for pose, content in zip(order, json.loads(data), strict=True):
        image = Image.frombytes("RGBA", (CELL, CELL), b64decode(content["rgba"]))
        file = f"layers/{pose.replace(':', '_')}_weapon_projectile.png"
        if (output / file).exists():
            raise ValueError(f"Projectile name conflicts with a hand-painted layer: {actor} {file}")
        alpha = image.getchannel("A")
        assert alpha.getbbox() and set(alpha.tobytes()) == {0, 255}
        assert alpha.getpixel(tuple(content["tip"])) == 255
        save_double(image, output / file)
        files[pose] = {
            "file": file, "kind": content["kind"], "grip": content["grip"],
            "tip": content["tip"], "spawn": shots[pose]["point"],
            "palette": "nearest_actor_colors",
        }
    for key, pose in pending.items():
        if isinstance(pose, str):
            pending[key] = files[pose]
            if key in manifest["layers"]:
                manifest["layers"][key]["weapon"]["projectile"] = files[pose]
    return pending
