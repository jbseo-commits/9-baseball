"""Check the extracted hero motion-v2 package and its layer reconstruction."""
import argparse
from io import BytesIO
from math import dist
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image
from build import review_fingerprint


NATIVE = 160
SCALE = 2
STANCES = {"mid", "high", "low", "back"}
TIER_ONE = {
    "idle", "advance", "retreat", "guard_high", "guard_mid", "guard_low",
    "parry_high", "parry_mid", "parry_low", "hurt_high", "hurt_mid", "hurt_low",
    "strike", "heavy_strike", "defeat", "victory",
}
TIER_TWO = {
    "guard_riposte", "parry_cut", "step_cut", "turn_cut", "recover_from_hurt",
    "mid_to_high", "high_to_mid", "mid_to_low", "low_to_mid",
    "mid_to_back", "back_to_mid",
}
TIER_THREE = {"chain_1", "chain_2", "chain_3", "spin_slash", "rising_cut", "finisher"}
MAX_ARCHIVE_BYTES = 1_500_000


def check_archive(path):
    if path.stat().st_size > MAX_ARCHIVE_BYTES:
        raise ValueError("The review ZIP exceeded 1.5 MB")
    with ZipFile(path) as archive:
        if archive.testzip() is not None or len(archive.namelist()) != len(set(archive.namelist())):
            raise ValueError("ZIP contents are corrupt or duplicated")
        manifests = [name for name in archive.namelist() if name.endswith("/manifest.json")]
        assert len(manifests) == 1, "Expected one actor in the ZIP"
        prefix = manifests[0].removesuffix("manifest.json")
        assert prefix in {"motion-v2/hero/", "motion-v2/ines/"}, prefix
        return check(lambda name: archive.read(prefix + name))


def connected_body(body):
    opaque = {(i % NATIVE, i // NATIVE)
              for i, value in enumerate(body.getchannel("A").tobytes()) if value}
    if not opaque:
        return False
    visit = [opaque.pop()]
    while visit:
        x, y = visit.pop()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                point = (x + dx, y + dy)
                if point in opaque:
                    opaque.remove(point)
                    visit.append(point)
    return not opaque


def check(read):
    manifest = json.loads(read("manifest.json"))
    header = read("README.md").decode().splitlines()[0]
    assert header.startswith("완료 ") and " / 전체 85, 다음: " in header
    if "art_review" in manifest:
        assert manifest["art_review"]["fingerprint"] == review_fingerprint(manifest, read)
    actor = manifest["actor"]
    assert actor in {"hero", "ines"}
    assert manifest["cell"] == NATIVE
    assert manifest["atlas_scale"] == SCALE
    assert manifest["pivot"] == [80, 144]
    assert manifest["facing"] == "right"
    assert set(manifest["stances"]) == STANCES
    palette = set()

    def image(name):
        with Image.open(BytesIO(read(name))) as png:
            assert png.format == "PNG" and png.mode == "RGBA", name
            larger = png.copy()
        width, height = larger.size
        assert width % (NATIVE * SCALE) == height % (NATIVE * SCALE) == 0, name
        native = larger.resize((width // SCALE, height // SCALE), Image.Resampling.NEAREST)
        assert native.resize(larger.size, Image.Resampling.NEAREST).tobytes() == larger.tobytes(), name
        assert set(native.getchannel("A").tobytes()) <= {0, 255}, name
        palette.update(pixel for pixel in native.getdata() if pixel[3])
        return native

    atlas = image("atlas.png")
    frames = {}

    def frame(origin):
        x, y = origin
        assert 0 <= x <= atlas.width - NATIVE and 0 <= y <= atlas.height - NATIVE, origin
        assert x % NATIVE == y % NATIVE == 0, origin
        if (x, y) not in frames:
            sprite = atlas.crop((x, y, x + NATIVE, y + NATIVE))
            left, top, right, bottom = sprite.getbbox()
            assert left >= 2 and top >= 2 and right <= 158 and bottom <= 158, origin
            frames[x, y] = sprite
        return frames[x, y]

    rows = manifest["rows"]
    expected = {1: TIER_ONE}
    if manifest["status"] in {"stage-2-review", "stage-3-review"}:
        expected[2] = TIER_TWO
    if manifest["status"] == "stage-3-review":
        expected[3] = TIER_THREE
    assert set(rows) == {"stances"} | set.union(*expected.values())
    for stage, actions in expected.items():
        assert {name for name, row in rows.items() if row.get("tier") == stage} == actions
    contact_files = {"idle:0"}
    for name, row in rows.items():
        keys = row["frames"]
        assert len(keys) == len(row["ms"]) == len(row["source_poses"]), name
        assert all(isinstance(ms, int) and ms > 0 for ms in row["ms"]), name
        cels = [frame(key).tobytes() for key in keys]
        if name in {"idle", "stances"}:
            assert len(keys) == (1 if name == "idle" else 4), name
            continue
        assert 3 <= len(keys) <= 6, name
        if row.get("terminal"):
            assert name == "defeat" and not row["loop"] and row["end_stance"] is None, name
        for edge, cel in (("start", cels[0]), ("end", cels[-1])):
            if edge == "end" and row.get("terminal"):
                continue
            stance = manifest["stances"][row[f"{edge}_stance"]]
            canonical = frame(rows[stance["row"]]["frames"][stance["frame"]])
            assert cel == canonical.tobytes(), (name, edge)
        assert all(a != b for a, b in zip(cels, cels[1:])), name
        assert len(set(cels[1:-1])) == len(cels[1:-1]), name
        assert all(cel not in (cels[0], cels[-1]) for cel in cels[1:-1]), name
        paint = row.get("key_geometry", {})
        if name in {"turn_cut", "spin_slash"}:
            orientations = [geometry["orientation"] for geometry in paint.values()]
            assert len(orientations) == len(set(orientations)) == (3 if name == "turn_cut" else 4), name
            for index, rig in paint.items():
                sprite = frame(keys[int(index)])
                if actor == "hero":
                    assert 34 <= dist(rig["grip"], rig["tip"]) <= 49, (name, index)
                    assert all(dist(rig["grip"], hand) <= 13 for hand in rig["hands"]), (name, index)
                else:
                    offhand = rig["offhand"]
                    assert all(19 <= dist(item["grip"], item["tip"]) <= 28
                               for item in (rig, offhand)), (name, index)
                    assert rig["hands"] == [rig["grip"], offhand["grip"]], (name, index)
                for x, y in rig["support_feet"]:
                    assert abs(y - manifest["pivot"][1]) <= 2 and sprite.getpixel((x, y))[3], (name, index)
        if "contact" in row:
            contact = row["contact"]
            assert 0 < contact < len(keys) - 1, name
            assert 80 <= row["ms"][contact] <= 200, name
            assert row["contact_ms"] == sum(row["ms"][:contact]), name
            if "lead_frame" in row:
                lead = row["lead_frame"]
                assert 0 < lead < contact and row["lead_ms"] == sum(row["ms"][:lead]), name
            contact_files.add(f"{name}:{contact}")

    assert set(manifest["layers"]) == contact_files
    if 3 in expected:
        for first, second in (("chain_1", "chain_2"), ("chain_2", "chain_3")):
            assert rows[first]["end_stance"] == rows[second]["start_stance"]
            assert rows[first]["frames"][-1] == rows[second]["frames"][0]
    layer_paths = set()

    def layer(name):
        assert name.startswith("layers/") and "/" not in name.removeprefix("layers/")
        assert name not in layer_paths, name
        layer_paths.add(name)
        sprite = image(name)
        assert sprite.size == (NATIVE, NATIVE) and sprite.getbbox(), name
        return sprite

    def validate_point(point):
        assert len(point) == 2 and all(isinstance(n, int) and 0 <= n < NATIVE for n in point)

    for key, stack in manifest["layers"].items():
        row, index = key.split(":")
        cel = frame(rows[row]["frames"][int(index)])
        composite = Image.new("RGBA", cel.size)
        for item in stack["loose"]:
            assert item["layer"] == "back"
            sprite = layer(item["file"])
            for point in (item["anchor"], item["tip"]):
                validate_point(point)
                assert sprite.getpixel(tuple(point))[3] == 255, (key, item["name"], point)
            composite.alpha_composite(sprite)
        body = layer(stack["body"])
        item = stack["weapon"]
        assert stack["weapon_order"] in {"front", "back"}
        validate_point(item["grip"])
        validate_point(item["tip"])
        weapon = layer(item["file"])
        off_weapon = weapon
        assert weapon.getpixel(tuple(item["tip"]))[3] == 255, key
        if actor == "ines":
            validate_point(item["offhand"]["grip"])
            validate_point(item["offhand"]["tip"])
            if "file" in item["offhand"]:
                off_weapon = layer(item["offhand"]["file"])
            assert off_weapon.getpixel(tuple(item["offhand"]["tip"]))[3] == 255, key
        rig = rows[row].get("key_geometry", {}).get(index)
        if rig:
            assert weapon.getpixel(tuple(item["grip"]))[3] == 255, key
            assert item["grip"] == rig["grip"] and item["tip"] == rig["tip"], key
            assert all(body.getpixel(tuple(hand))[3] == 255 for hand in rig["hands"]), key
            assert cel.getpixel(tuple(item["tip"])) == weapon.getpixel(tuple(item["tip"])), key
            if "offhand" in rig:
                off_tip = tuple(rig["offhand"]["tip"])
                assert cel.getpixel(off_tip) == off_weapon.getpixel(off_tip), key
        assert connected_body(body), key
        blades = (weapon,) if off_weapon is weapon else (weapon, off_weapon)
        order = (body, *blades) if stack["weapon_order"] == "front" else (*blades, body)
        for image_layer in order:
            composite.alpha_composite(image_layer)
        assert composite.tobytes() == cel.tobytes(), key
    assert len(palette) <= 48, len(palette)
    print(f"{len(frames)} registered cels, {len(rows) - 1} actions, {len(layer_paths)} "
          f"layer PNGs, {len(palette)} opaque colors. Format and reconstruction passed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path)
    args = parser.parse_args()
    if args.package.is_dir():
        check(lambda name: (args.package / name).read_bytes())
    else:
        check_archive(args.package)
