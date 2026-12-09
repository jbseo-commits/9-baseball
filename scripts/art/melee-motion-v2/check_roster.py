"""Verify the individual ZIPs, the full roster bundle, and every exported PNG."""
import argparse
from collections import Counter
from io import BytesIO
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

from build import CELL, PIVOT, ROOT, clean, review_fingerprint, visible_weapon
from check import check as check_fighter, connected_body
from roster import PARTY, ROSTER, TIERS, coverage, qc_partition, read_json, required_actions


DOUBLE = 2 * CELL
CONTACT_CHECKED = {
    "SCRIPT-N01", "SCRIPT-N02", "SCRIPT-N03", "SCRIPT-N04",
    "GLASS-N01", "GLASS-N02", "GLASS-N03", "GLASS-N04",
    "ROOT-N01", "ROOT-N02", "ROOT-N03", "ROOT-N04",
    "ASH-N01", "ASH-N02", "ASH-N03", "ASH-N04",
    "TIDE-N01", "TIDE-N02", "TIDE-N03", "TIDE-N04",
    "NAIL-N01", "NAIL-N02", "NAIL-N03", "NAIL-N04",
}


def source_metadata(manifest):
    source = manifest["source"]
    if isinstance(source, list):
        records = list(source)
    else:
        records = [{"path": source["atlas"], "sha256": source["sha256"]}]
        records.extend({"path": path, "sha256": entry["sha256"]}
                       for path, entry in source["move_atlases"].items())
        if "painted_keys" in source:
            painter = source["painted_keys"]
            records.append({"path": painter["painter"], "sha256": painter["sha256"]})
    records.extend(manifest.get("projectile_sources", []))
    if "layer_source" in manifest:
        records.append(manifest["layer_source"])
    for record in records:
        path = ROOT / record["path"]
        assert path.is_file() and sha256(path.read_bytes()).hexdigest() == record["sha256"], path
    if manifest.get("source_patterns"):
        original = read_json(ROOT / source[1]["path"])
        assert original["patterns"] == manifest["source_patterns"]
        return original["animations"]
    return {}


def verify_rows(manifest, record, atlas, original, entry):
    rows = manifest["rows"]
    assert manifest["timing_basis"] == "key_pose_review"
    assert qc_partition(manifest, atlas) == record["cels"], record["actor"]
    if entry:
        assert manifest["grade"] == entry["tier"]
        assert manifest["target_zones"] == entry["targetZones"]
        assert manifest["damage_delivery"] == entry["damageDelivery"]
        pattern_phases = {pattern["release"]: pattern.get("phase", 2 if entry["tier"] == "boss" and i else 1)
                          for i, pattern in enumerate(manifest["source_patterns"])}
        source_atlas = Image.open(ROOT / manifest["source"][0]["path"]).convert("RGBA")
        if "phase_transition" in rows:
            before = list(rows).index("phase_transition")
            assert rows["phase2_tell"]["phase"] >= 2 and rows["phase2_release"]["phase"] >= 2
            for i, row in enumerate(rows.values()):
                if row.get("release_keys"):
                    assert (i < before) == (row["phase"] == 1), entry["id"]
    else:
        assert set(manifest["stances"]) == {"mid", "high", "low", "back"}
    ready = set()
    for name, row in rows.items():
        if row.get("reference_only") or name == "stances":
            continue
        poses = row["frames"]
        if "contact" in row:
            assert row["contact_ms"] == sum(row["ms"][:row["contact"]]), name
        if name.endswith("idle"):
            assert len(poses) == 1 and row["loop"], name
        elif 3 <= len(poses) <= 6:
            assert all(a != b for a, b in zip(poses, poses[1:])) and not row["loop"], name
        else:
            continue
        ready.add(name)
        for index, mark in row.get("key_geometry", {}).items():
            x, y = poses[int(index)]
            if manifest["actor"] in {"REEL-B01", "SCRIPT-B01", "GLASS-B01", "ROOT-B01", "ASH-B01",
                                      "TIDE-B01", "NAIL-B01", "BELL-E01", "BELL-E02", "BELL-E03",
                                      "REEL-E01", "REEL-E02", "REEL-E03", "KILN-E01", "KILN-E02", "KILN-E03",
                                      "SCRIPT-E01", "SCRIPT-E02", "SCRIPT-E03", "GLASS-E01", "GLASS-E02", "GLASS-E03", "ROOT-E01", "ROOT-E02", "ROOT-E03", "ASH-E01", "ASH-E02", "ASH-E03", "TIDE-E01", "TIDE-E02", "TIDE-E03", "NAIL-E01", "NAIL-E02", "NAIL-E03", "BELL-N01", "BELL-N02", "BELL-N03", "BELL-N04", "KITE-N01", "KITE-N02", "KITE-N03", "REEL-N01", "REEL-N02", "REEL-N03", "REEL-N04", "KILN-N01", "KILN-N02", "KILN-N03", "KILN-N04", "SCRIPT-N01", "SCRIPT-N02", "SCRIPT-N03", "SCRIPT-N04", "GLASS-N01", "GLASS-N02", "GLASS-N03", "GLASS-N04", "ROOT-N02", "ROOT-N03", "ROOT-N04", "ASH-N01", "ASH-N02", "ASH-N03", "ASH-N04", "TIDE-N01", "TIDE-N02", "TIDE-N03", "TIDE-N04", "NAIL-N01", "NAIL-N02", "NAIL-N03", "NAIL-N04"}:
                assert atlas.crop((x, y, x+CELL, y+CELL)).getbbox()[3] == PIVOT[1], (name, index)
            if manifest["actor"] == "ROOT-N01":
                assert atlas.crop((x, y, x+CELL, y+CELL)).getbbox()[3] == PIVOT[1], (name, index)
            if manifest["actor"] in {"KITE-E01", "KITE-E02", "KITE-E03", "KITE-N04"}:
                assert atlas.crop((x, y, x+CELL, y+CELL)).getbbox()[3] < PIVOT[1], (name, index)
            for sx, sy in mark.get("support_feet", []):
                assert abs(sy - PIVOT[1]) <= 2 and atlas.getpixel((x + sx, y + sy))[3], (name, index)
            if manifest["actor"] in CONTACT_CHECKED and row.get("contact") == int(index) and "hit" in mark:
                hx, hy = mark["hit"]
                assert row["sockets"][index]["contact"] == [hx, hy] and atlas.getpixel((x+hx, y+hy))[3], (name, index)
            if "tether" in mark:
                sx, sy = mark["tether"]
                assert row["sockets"][index]["tether"] == [sx, sy], (name, index)
                assert atlas.getpixel((x + sx, y + sy))[3], (name, index, sx, sy)
            if mark.get("support_knee"):
                sx, sy = mark["support_knee"]
                assert abs(sy - PIVOT[1]) <= 2 and atlas.getpixel((x + sx, y + sy))[3], (name, index)
        if not entry and name != "idle":
            for edge, pos in (("start", 0), ("end", -1)):
                stance = row[f"{edge}_stance"]
                if edge == "end" and row.get("terminal"):
                    assert name == "defeat" and stance is None
                    continue
                anchor = manifest["stances"][stance]
                assert rows[anchor["row"]]["frames"][anchor["frame"]] == poses[pos], name
        for i in row.get("release_keys", ()):
            old_name, n = row["source_poses"][i].split(":")
            authored = original[old_name][int(n)]
            assert row["phase"] == pattern_phases[old_name], name
            assert row["ms"][i] == authored["ms"], name
            assert row["sockets"][str(i)]["release"] == authored["release"], name
            if "tether" in authored:
                assert row["sockets"][str(i)]["tether"] == authored["tether"], (name, i)
            ax, ay = poses[i]
            sx, sy, width, height = authored["rect"]
            assert atlas.crop((ax, ay, ax+CELL, ay+CELL)).tobytes() == clean(
                source_atlas.crop((sx, sy, sx+width, sy+height))).tobytes(), (record["actor"], name, i)
    if manifest["actor"] == "ROOT-N01":
        release, recoil = rows["release"], rows["recoil"]
        assert release["frames"][-1] == recoil["frames"][0]
        landing = release["frames"][release["contact"]:] + recoil["frames"][1:]
        heights = [atlas.crop((x, y, x+CELL, y+CELL)).getbbox()[3] for x, y in landing]
        assert heights == sorted(heights) and heights[0] < PIVOT[1] == heights[-1], heights
    if manifest["actor"] == "REEL-E01":
        cycle = rows["source_cycle"]
        names = [f"{name}:{index}" for name in ("tell", "release", "recover")
                 for index in range(len(original[name]))]
        assert cycle["source_poses"] == names, manifest["actor"]
        for i, (x, y) in enumerate(cycle["frames"]):
            name, index = names[i].split(":")
            frame = original[name][int(index)]
            sx, sy, width, height = frame["rect"]
            assert cycle["ms"][i] == frame["ms"], (name, index)
            if "tether" in frame:
                assert cycle["sockets"][str(i)]["tether"] == frame["tether"], (name, index)
            assert atlas.crop((x, y, x+CELL, y+CELL)).tobytes() == clean(
                source_atlas.crop((sx, sy, sx+width, sy+height))).tobytes(), (name, index)
    counted = coverage(rows, required_actions(record["tier"]), ready, manifest["layers"])
    for key in ("registered", "pending_rows", "pending_layers", "split_layers"):
        assert counted[key] == record[key], (record["actor"], key)
    if manifest["actor"] in {"karna", "liv", "sera"}:
        for number, tier in enumerate(TIERS, 1):
            assert all(rows[name]["tier"] == number for name in tier if name in ready)
        for left, right in (("chain_1", "chain_2"), ("chain_2", "chain_3")):
            if left in ready and right in ready:
                assert rows[left]["frames"][-1] == rows[right]["frames"][0], (left, right)


def verify_shaft(body, image, weapon, original, key):
    assert connected_body(body) and connected_body(image), key
    for point in (weapon["grip"], weapon["support_grip"], *weapon["shaft"]):
        assert image.getpixel(tuple(point))[3] == 255, (key, point)
    for point in (weapon["grip"], weapon["support_grip"]):
        assert body.getpixel(tuple(point))[3] == 255, (key, point)
    for y, start, stop in weapon.get("occluded_spans", []):
        assert 0 <= y < CELL and 0 <= start < stop <= CELL, key
        assert all(original.getpixel((x, y))[3] and image.getpixel((x, y))[3]
                   for x in range(start, stop)), (key, y, start, stop)


def actor_check(path, record, entry, completed):
    actor = record["actor"]
    root = f"motion-v2/{actor}/"
    with ZipFile(path) as archive:
        entries = archive.namelist()
        assert len(entries) == len(set(entries)) and all(name.startswith(root) for name in entries), actor
        manifest = json.loads(archive.read(root + "manifest.json"))
        assert manifest["actor"] == actor
        assert manifest["cell"] == CELL and manifest["pivot"] == PIVOT and manifest["atlas_scale"] == 2
        assert manifest["facing"] == ("right" if actor in PARTY else "left"), actor
        assert archive.read(root + "README.md").decode().startswith(
            f"완료 {completed} / 전체 85, 다음: "), actor
        if record["visual_passed"]:
            assert "art_review" in manifest and not record["pending_rows"] and not record["pending_layers"]
            assert manifest["art_review"]["fingerprint"] == review_fingerprint(
                manifest, lambda name: archive.read(root + name)), actor
        original = source_metadata(manifest)
        with archive.open(root + "playback.gif") as data, Image.open(BytesIO(data.read())) as gif:
            assert gif.size == (CELL, CELL) and gif.n_frames > 1, actor
        expected = {root + name for name in ("manifest.json", "README.md", "playback.gif", "atlas.png")}
        colors = set()
        layers = {}
        for file in entries:
            if not file.endswith(".png"):
                continue
            with Image.open(BytesIO(archive.read(file))) as source:
                assert source.format == "PNG" and source.mode == "RGBA", file
                image = source.copy()
            w, h = image.size
            assert w % DOUBLE == h % DOUBLE == 0, file
            assert file.endswith("/atlas.png") or image.size == (DOUBLE, DOUBLE), file
            native = image.resize((w // 2, h // 2), Image.Resampling.NEAREST)
            assert native.resize((w, h), Image.Resampling.NEAREST).tobytes() == image.tobytes(), file
            table = native.getcolors(native.width * native.height)
            assert all(opaque[3] in (0, 255) for _, opaque in table), file
            colors.update(opaque for _, opaque in table if opaque[3])
            layers[file.removeprefix(root)] = native
        assert len(colors) <= 48, (actor, len(colors))
        atlas = layers["atlas.png"]
        rows = manifest["rows"]
        verify_rows(manifest, record, atlas, original, entry)
        if actor in {"hero", "ines"}:
            check_fighter(lambda name: archive.read(root + name))
        assert record["split_layers"] == len(manifest["layers"])
        for key, stack in manifest["layers"].items():
            row_name, n = key.rsplit(":", 1)
            x, y = rows[row_name]["frames"][int(n)]
            original = atlas.crop((x, y, x + CELL, y + CELL))
            for item in stack["loose"]:
                native = layers[item["file"]]
                for point in ("anchor", "tip"):
                    assert native.getpixel(tuple(item[point]))[3] == 255, (actor, key, item["name"], point)
                if actor in {"SCRIPT-B01", "ROOT-B01", "ASH-B01", "BELL-E01", "BELL-E02", "BELL-E03",
                             "KITE-E01", "KITE-E02", "KITE-E03", "REEL-E01", "REEL-E02", "REEL-E03",
                             "KILN-E01", "KILN-E02", "KILN-E03", "SCRIPT-E01", "SCRIPT-E02", "SCRIPT-E03",
                             "GLASS-E01", "GLASS-E02", "GLASS-E03", "ROOT-E01", "ROOT-E02", "ROOT-E03", "ASH-E01", "ASH-E02", "ASH-E03", "TIDE-E01", "TIDE-E02", "TIDE-E03", "NAIL-E01", "NAIL-E02", "NAIL-E03", "BELL-N01", "BELL-N02", "BELL-N03", "BELL-N04", "KITE-N01", "KITE-N02", "KITE-N03", "KITE-N04", "REEL-N01", "REEL-N02", "REEL-N03", "REEL-N04", "KILN-N01", "KILN-N02", "KILN-N03", "KILN-N04", "SCRIPT-N01", "SCRIPT-N02", "SCRIPT-N03", "SCRIPT-N04", "GLASS-N01", "GLASS-N02", "GLASS-N03", "GLASS-N04", "ROOT-N01", "ROOT-N02", "ROOT-N03", "ROOT-N04", "ASH-N01", "ASH-N02", "ASH-N03", "ASH-N04", "TIDE-N01", "TIDE-N02", "TIDE-N03", "TIDE-N04", "NAIL-N01", "NAIL-N02", "NAIL-N03", "NAIL-N04"}:
                    assert connected_body(native), (actor, key, item["name"])
            weapon = stack["weapon"]
            weapon_image = layers[weapon["file"]]
            assert weapon_image.getpixel(tuple(weapon["tip"]))[3] == 255, (actor, key)
            if actor in {"BELL-B01", "KITE-B01", "REEL-B01", "KILN-B01", "SCRIPT-B01", "GLASS-B01",
                         "ROOT-B01", "ASH-B01", "TIDE-B01", "NAIL-B01", "BELL-E01", "BELL-E02", "BELL-E03",
                         "KITE-E01", "KITE-E02", "KITE-E03", "REEL-E02", "SCRIPT-E02", "SCRIPT-E03", "ROOT-E01", "ASH-E01", "ASH-E03", "TIDE-E01", "BELL-N01", "BELL-N02", "BELL-N03", "KITE-N01", "KITE-N02", "KITE-N03", "KITE-N04", "REEL-N01", "REEL-N02", "REEL-N03", "REEL-N04", "KILN-N01", "KILN-N02", "KILN-N03", "KILN-N04", "SCRIPT-N01", "SCRIPT-N02", "SCRIPT-N03", "SCRIPT-N04", "GLASS-N01", "GLASS-N02", "GLASS-N03", "GLASS-N04", "ROOT-N01", "ROOT-N02", "ROOT-N03", "ROOT-N04", "ASH-N01", "ASH-N02", "ASH-N03", "ASH-N04", "TIDE-N01", "TIDE-N02", "TIDE-N03", "TIDE-N04", "NAIL-N01", "NAIL-N02", "NAIL-N03", "NAIL-N04"}:
                body = layers[stack["body"]]
                grip = tuple(weapon["grip"])
                assert connected_body(body) and connected_body(weapon_image), (actor, key)
                assert body.getpixel(grip)[3] and weapon_image.getpixel(grip)[3], (actor, key, grip)
                if actor == "REEL-B01":
                    assert original.getbbox()[3] == PIVOT[1], (actor, key)
            if "shaft" in weapon:
                verify_shaft(layers[stack["body"]], weapon_image, weapon, original, key)
            visible = visible_weapon(weapon_image, weapon)
            blades = {"back": [], "front": []}
            blades[stack["weapon_order"]].append(weapon["file"])
            offhand = weapon.get("offhand", {})
            if "file" in offhand:
                side = blades[offhand.get("layer", stack["weapon_order"])]
                side.insert(0 if offhand.get("before_weapon") else len(side), offhand["file"])
                offhand_image = layers[offhand["file"]]
                visible_offhand = visible_weapon(offhand_image, offhand)
                assert offhand_image.getpixel(tuple(offhand["tip"]))[3] == 255, (actor, key)
                if offhand.get("kind") in {"shield", "side-door", "reflector", "wick-lance", "catcher",
                                          "hanging-bell", "door-leaf", "reel-wheel", "shoulder-vessel", "snail-shell",
                                          "survey-board", "polar-shield", "seed-cradle", "twin-shell", "diver-hook", "wrist-lock", "folding-cuff", "ground-prop", "drive-wheel", "lantern-staff"}:
                    assert all(connected_body(image) for image in (
                        layers[stack["body"]], weapon_image, offhand_image)), (actor, key)
                    for part, image in ((weapon, weapon_image), (offhand, offhand_image)):
                        grip = tuple(part["grip"])
                        assert image.getpixel(grip)[3] and layers[stack["body"]].getpixel(grip)[3], (actor, key)
                if offhand.get("kind") == "shield":
                    shield_face = rows[row_name].get("key_geometry", {}).get(n, {}).get("shield_face")
                    if shield_face:
                        assert offhand_image.getpixel(tuple(shield_face))[3], (actor, key, shield_face)
            loose_back = [item["file"] for item in stack["loose"] if item["layer"] == "back"]
            loose_front = [item["file"] for item in stack["loose"] if item["layer"] == "front"]
            stack_order = [*loose_back, *blades["back"], stack["body"], *loose_front, *blades["front"]]
            composite = Image.new("RGBA", (CELL, CELL))
            repaired = {weapon["file"]: visible}
            if "body_occluded_spans" in stack:
                repaired[stack["body"]] = visible_weapon(layers[stack["body"]],
                                                         {"occluded_spans": stack["body_occluded_spans"]})
            if "file" in offhand:
                repaired[offhand["file"]] = visible_offhand
            for item in stack["loose"]:
                if "occluded_spans" in item:
                    repaired[item["file"]] = visible_weapon(layers[item["file"]], item)
            for file in stack_order:
                expected.add(root + file)
                composite.alpha_composite(repaired.get(file, layers[file]))
            projectile = weapon.get("projectile")
            if projectile and projectile.get("composite"):
                composite.alpha_composite(layers[projectile["file"]])
            assert composite.tobytes() == original.tobytes(), (actor, key)
        distinct = set()
        for key, item in manifest.get("projectiles", {}).items():
            row, index = key.rsplit(":", 1)
            assert int(index) in rows[row]["release_keys"], (actor, key)
            assert rows[row]["sockets"][index]["release"] == item.get("spawn", item["grip"]), (actor, key)
            assert layers[item["file"]].getpixel(tuple(item["tip"]))[3] == 255, (actor, key)
            expected.add(root + item["file"])
            distinct.add(item["file"])
        assert len(distinct) == record["projectile_layers"], actor
        assert expected == set(entries), (actor, expected ^ set(entries))
        return len(layers)


def check(directory):
    records = read_json(directory / "coverage.json")
    enemies = {entry["id"]: entry for entry in read_json(ROSTER / "roster.json")["enemies"]}
    expected = set(PARTY).union(enemies)
    assert len(records) == len(expected) == 85 and {row["actor"] for row in records} == expected
    assert Counter(row["tier"] for row in records) == {"party": 5, "boss": 10, "elite": 30, "normal": 40}
    for row in records:
        entry = enemies.get(row["actor"])
        assert row["design_present"] == (entry["status"]["designed"] if entry else True), row["actor"]
        assert row["art_ready"] == (not row["pending_rows"] and not row["pending_layers"]), row["actor"]
        assert not row["visual_passed"] or row["art_ready"], row["actor"]
    completed = sum(row["visual_passed"] for row in records)
    total = sum(actor_check(directory / row["zip"], row, enemies.get(row["actor"]), completed)
                for row in records)
    with ZipFile(directory / "motion-v2-all-85-review.zip") as bundle:
        assert bundle.testzip() is None
        expected = {"COVERAGE.ko.md", "coverage.json", "roster-lineup.png", *(row["zip"] for row in records)}
        assert set(bundle.namelist()) == expected
        for key in expected:
            assert bundle.read(key) == (directory / key).read_bytes(), key
    print(f"{len(records)} actors. {total} PNGs, 85 playback GIFs, source layering, palette and ZIP bundle verified.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    check(parser.parse_args().directory)
