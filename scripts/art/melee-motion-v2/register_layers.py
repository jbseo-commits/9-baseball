"""Split hand-selected original cel regions and register separately drawn projectiles."""
import subprocess
from itertools import groupby

from PIL import Image, ImageChops, ImageDraw

from build import CELL, HERE, ROOT, close_weapon_occlusion, read_json, sample_covered, save_double
from anchor_underpainting import restore_anchor_loader
from ash_underpainting import restore_rack_harness, restore_wick
from bell_doors_underpainting import restore_door_arms, restore_door_coat
from bell_echo_underpainting import restore_echo_clothes, restore_echo_grips
from bell_elite_underpainting import restore_reeve
from bell_underpainting import full_striker, restore_mount
from frame_underpainting import restore_frame_operator
from glass_normal_underpainting import restore_glass_part
from glass_underpainting import restore_dovetail, restore_optics_mount
from glaze_underpainting import restore_glaze_sentry
from hammer_underpainting import restore_smith
from karna_underpainting import restore_hip, restore_holding_arm
from kiln_normal_underpainting import restore_kiln_part
from kiln_underpainting import restore_chamber
from kite_scout_underpainting import restore_scout
from kite_underpainting import restore_harness, restore_launcher, restore_sail_stays
from liv_underpainting import restore_braced_coat, restore_costume, restore_forearm
from nail_underpainting import restore_rail_bridge, restore_rail_frame
from polar_underpainting import restore_polar_miner
from reader_underpainting import restore_folio, restore_reader
from reel_crew_underpainting import restore_crew
from reel_normal_underpainting import restore_reel_part
from reel_underpainting import restore_bracket, restore_face
from root_normal_underpainting import restore_root_part
from root_underpainting import restore_bow_core, restore_root_back, restore_root_hand
from guide_underpainting import restore_guide_body, restore_guide_branch, restore_guide_mantle
from pod_underpainting import restore_pod_keeper, restore_pod_leaf
from coil_underpainting import restore_coil, restore_coil_keeper, restore_seed_rest
from torch_underpainting import restore_torch, restore_torch_cloth, restore_torch_keeper
from censer_underpainting import restore_censer_cloak, restore_censer_keeper, restore_censer_nozzle
from chain_underpainting import restore_chain_keeper, restore_chain_weapon
from salt_catcher_underpainting import restore_salt_jaws, restore_salt_keeper, restore_salt_sail
from twin_shell_underpainting import restore_twin_keeper, restore_twin_shell, restore_twin_tassel
from diver_underpainting import restore_diver_keeper, restore_diver_pack, restore_diver_tool
from spike_rack_underpainting import restore_rack_keeper, restore_rack_piece
from cuff_underpainting import restore_cuff_keeper, restore_cuff_piece
from wedge_underpainting import restore_wedge_keeper, restore_wedge_piece
from bell_normal_underpainting import restore_bell_piece, restore_small_bell_keeper
from rolling_bell_underpainting import restore_roller_body
from kite_normal_underpainting import restore_kite_body, restore_kite_part
from script_normal_underpainting import restore_script_part
from script_underpainting import restore_robe_edge, restore_scribe, restore_tablet_hinge
from sera_underpainting import armor_behind_shield, restore_shield_face, restore_sword_hilt
from snail_underpainting import restore_snail
from stamp_underpainting import restore_stamp_keeper, restore_stem
from survey_underpainting import restore_slate, restore_surveyor
from tide_underpainting import restore_catcher_mount


def extend_mask(mask, contours):
    draw = ImageDraw.Draw(mask)
    for contour in contours:
        points = list(map(tuple, contour))
        if len(points) == 1:
            draw.point(points, fill=255)
        elif len(points) == 2:
            draw.line(points, fill=255)
        else:
            draw.polygon(points, fill=255)


def occluded_spans(complete, visible):
    occluded = ImageChops.subtract(complete.getchannel("A"), visible.getchannel("A"))
    spans = []
    bounds = occluded.getbbox()
    if bounds:
        x0, y0, x1, y1 = bounds
        for y in range(y0, y1):
            for covered, group in groupby(range(x0, x1), lambda x: occluded.getpixel((x, y)) > 0):
                if covered:
                    start, *rest = group
                    spans.append([y, start, rest[-1] + 1 if rest else start + 1])
    return spans


def palette_coverage(image, colors):
    allowed = {tuple(bytes.fromhex(color)) for color in colors}
    mask = Image.new("L", image.size)
    mask.putdata([255 if rgba[3] and rgba[:3] in allowed else 0 for rgba in image.getdata()])
    return mask


def restore_shaft(visible, original, geometry, weapon, material):
    shaft = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(shaft)
    points = [tuple(point) for point in geometry["shaft"]]
    ink, wood, edge, width = material
    paths = [points, *[list(map(tuple, path)) for path in geometry.get("braces", ())]]
    for path in paths:
        draw.line(path, fill=ink, width=width)
        draw.line(path, fill=wood, width=width - 2)
        draw.line([(x, y - 1) for x, y in path], fill=edge, width=1)
    for point in geometry.get("trim", ()):
        shaft.putpixel(tuple(point), (0, 0, 0, 0))
    shaft = Image.composite(shaft, Image.new("RGBA", visible.size), original.getchannel("A"))
    spans = occluded_spans(shaft, visible)
    shaft.alpha_composite(visible)
    weapon.update(shaft=geometry["shaft"], support_grip=geometry["support_grip"], occluded_spans=spans)
    return shaft


def register_layers(actor, output, manifest, atlas):
    recipe = HERE / "layers" / f"{actor}.json"
    if not recipe.exists():
        return {}
    (output / "layers").mkdir()
    masks = subprocess.check_output([
        "node", str(HERE / "masks.mjs"), str(ROOT / ".agents/skills/pixelcore"), str(recipe)
    ])
    cursor = 0
    sets = {}
    refer = manifest["rows"]
    instructions = read_json(recipe)
    axe = actor == "karna"
    script_outline = "#231c25" if actor == "SCRIPT-N01" else "#211a23"
    shaft_recipes = instructions.get("axe_shafts" if axe else "pole_shafts", {})
    costume_recipes = instructions.get("hips" if axe else "coats", {})
    material = ("#1d1018", "#6c3d3a", "#b96d5e", 6) if axe else ("#201015", "#422b30", "#af8572", 5)
    material = instructions.get("shaft_material", material)
    for key, parts in instructions["splits"].items():
        row, frame = key.split(":")
        x, y = refer[row]["frames"][int(frame)]
        original = atlas.crop((x, y, x + CELL, y + CELL))
        remainder = original.getchannel("A")
        fore_alpha = Image.new("L", original.size)
        hip = costume_recipes.get(key)
        shaft = shaft_recipes.get(key)
        shield_rig = instructions.get("shield_rigs", {}).get(key)
        bell_rig = instructions.get("bell_rigs", {}).get(key)
        kite_rig = instructions.get("kite_rigs", {}).get(key)
        kite_scout = instructions.get("kite_scout_rigs", {}).get(key)
        reel_rig = instructions.get("reel_rigs", {}).get(key)
        reel_normal = instructions.get("reel_normal", {}).get(key)
        reel_crew = instructions.get("reel_crew_rigs", {}).get(key)
        anchor = instructions.get("anchor_rigs", {}).get(key)
        kiln_normal = instructions.get("kiln_normal", {}).get(key)
        kiln_rig = instructions.get("kiln_rigs", {}).get(key)
        vessel_rig = instructions.get("vessel_rigs", {}).get(key)
        hammer_rig = instructions.get("hammer_rigs", {}).get(key)
        shell_rig = instructions.get("shell_rigs", {}).get(key)
        script_normal = instructions.get("script_normal", instructions.get("ash_normal", {})).get(key)
        survey_rig = instructions.get("survey_rigs", {}).get(key)
        book_rig = instructions.get("book_rigs", {}).get(key)
        stamp_rig = instructions.get("stamp_rigs", {}).get(key)
        scribe_rig = instructions.get("scribe_rigs", {}).get(key)
        glass_normal = instructions.get("glass_normal", instructions.get("tide_normal", {})).get(key)
        prism_rig = instructions.get("prism_rigs", {}).get(key)
        polar_rig = instructions.get("polar_rigs", {}).get(key)
        frame_rig = instructions.get("frame_rigs", {}).get(key)
        root_normal = instructions.get("root_normal", {}).get(key)
        root_rig = instructions.get("root_rigs", {}).get(key)
        guide_rig = instructions.get("guide_rigs", {}).get(key)
        pod_rig = instructions.get("pod_rigs", {}).get(key)
        coil_rig = instructions.get("coil_rigs", {}).get(key)
        torch_rig = instructions.get("torch_rigs", {}).get(key)
        censer_rig = instructions.get("censer_rigs", {}).get(key)
        tracker_rig = instructions.get("tracker_rigs", {}).get(key)
        salt_rig = instructions.get("salt_rigs", {}).get(key)
        twin_rig = instructions.get("twin_shell_rigs", {}).get(key)
        diver_rig = instructions.get("diver_rigs", {}).get(key)
        spike_rig = instructions.get("spike_rack_rigs", {}).get(key)
        cuff_rig = instructions.get("cuff_rigs", {}).get(key)
        wedge_rig = instructions.get("wedge_rigs", {}).get(key)
        small_bell = instructions.get("small_bell_rigs", {}).get(key)
        roller_rig = instructions.get("roller_rigs", {}).get(key)
        kite_normal = instructions.get("kite_normal", {}).get(key)
        ash_rig = instructions.get("ash_rigs", {}).get(key)
        tide_rig = instructions.get("tide_rigs", {}).get(key)
        rail_rig = instructions.get("rail_rigs", {}).get(key)
        reeve_rig = instructions.get("reeve_rigs", {}).get(key)
        door_rig = instructions.get("door_rigs", {}).get(key)
        echo_rig = instructions.get("echo_rigs", {}).get(key)
        hem_alpha = None
        images = {"front": [], "back": []}
        metadata = {"loose": [], "weapon_order": "front"}
        details = {}
        regions = {}
        for name, descriptor in parts.items():
            raw_paint = "polygons" in descriptor
            end = cursor + CELL * CELL * (4 if raw_paint else 1)
            if raw_paint:
                pixels = Image.frombytes("RGBA", original.size, masks[cursor:end])
                mask = pixels.getchannel("A")
            else:
                mask = Image.frombytes("L", original.size, masks[cursor:end])
                if name == "weapon" and shaft:
                    extend_mask(mask, shaft.get("visible", ()))
                if "palette" in descriptor:
                    mask = ImageChops.multiply(mask, palette_coverage(original, instructions["palettes"][descriptor["palette"]]))
                extend_mask(mask, descriptor.get("unfiltered_contours", ()))
                mask = ImageChops.multiply(remainder, mask)
                remainder = ImageChops.subtract(remainder, mask)
                pixels = Image.new("RGBA", original.size)
                pixels.paste(original, mask=mask)
                side = descriptor.get("layer", "front")
                images[side].append(pixels)
                regions[name] = mask
                if hip and name == "hem":
                    hem_alpha = mask
                elif side == "front":
                    fore_alpha = ImageChops.lighter(fore_alpha, mask)
            cursor = end
            suffix = f"loose_{name}" if "anchor" in descriptor else {
                "shield": "weapon_offhand", "reflector": "weapon_offhand", "wick": "weapon_offhand",
                "catcher": "weapon_offhand",
                "bell": "weapon_offhand",
                "leaf": "weapon_offhand",
                "wheel": "weapon_offhand",
                "vessel": "weapon_offhand",
                "shell": "weapon_offhand",
                "tablet": "weapon_offhand",
                "polar": "weapon_offhand",
                "cradle": "weapon_offhand",
                "lid": "weapon_offhand",
                "hook": "weapon_offhand",
                "wrist": "weapon_offhand",
                "cuff": "weapon_offhand",
                "prop": "weapon_offhand",
                "drive": "weapon_offhand",
                "projectile": "weapon_projectile",
            }.get(name, "weapon")
            file = f"layers/{row}_{frame}_{suffix}.png"
            item = {"file": file, "tip": sample_covered(mask, descriptor["tip"])}
            if "grip" in descriptor:
                item["grip"] = descriptor["grip"]
            else:
                item.update(name=name, layer=side,
                            anchor=sample_covered(mask, descriptor["anchor"]))
                metadata["loose"].append(item)
            geometry = shaft if name == "weapon" else None
            full = restore_shaft(pixels, original, geometry, item, material) if geometry else pixels
            if shield_rig and name == "weapon":
                full = restore_sword_hilt(pixels, original, item["grip"], shield_rig["sword_guard"])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if bell_rig and name == "weapon":
                full = full_striker(pixels, original, bell_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if (kite_rig or kite_scout) and name == "weapon":
                full = restore_launcher(pixels, original, kite_rig or kite_scout)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if reel_rig and name == "weapon":
                full = restore_bracket(pixels, original, reel_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if scribe_rig and name == "weapon":
                full = restore_tablet_hinge(pixels, original, scribe_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if book_rig and name == "weapon":
                full = restore_folio(pixels, original, item["grip"])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if stamp_rig and name == "weapon":
                full = restore_stem(pixels, original, stamp_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if prism_rig and name == "weapon":
                full = restore_dovetail(pixels, original, prism_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if rail_rig and name == "weapon":
                full = restore_rail_bridge(pixels, original, rail_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if root_rig and name == "weapon":
                full = restore_bow_core(pixels, original, root_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if name == "reflector":
                item.update(kind="reflector", layer=side, before_weapon=True)
            if name == "catcher":
                item.update(kind="catcher", layer=side, before_weapon=True)
            if name == "bell":
                item.update(kind="hanging-bell", layer=side, before_weapon=True)
            if name == "leaf":
                item.update(kind="door-leaf", layer=side, before_weapon=True)
            if name == "wheel":
                item.update(kind="reel-wheel", layer=side, before_weapon=True)
            if name == "vessel":
                item.update(kind="shoulder-vessel", layer=side, before_weapon=True)
            if name == "shell":
                item.update(kind="snail-shell", layer=side, before_weapon=True)
            if name == "polar":
                item.update(kind="polar-shield", layer=side, before_weapon=True)
            if name == "tablet":
                full = restore_slate(pixels, original, item["grip"])
                item.update(kind="survey-board", layer=side, before_weapon=True,
                            occluded_spans=occluded_spans(full, pixels))
            if ash_rig and name == "wick":
                full = restore_wick(pixels, original, ash_rig)
                item.update(kind="wick-lance", layer=side, before_weapon=True,
                            occluded_spans=occluded_spans(full,pixels))
            if coil_rig and name == "weapon":
                metadata["weapon_order"] = side
                full = restore_coil(pixels, coil_rig["coil"])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if coil_rig and name == "cradle":
                full = restore_seed_rest(pixels, coil_rig["cradle"])
                item.update(kind="seed-cradle", layer=side, occluded_spans=occluded_spans(full, pixels))
            if guide_rig and name in {"weapon", "mantle"}:
                restore = restore_guide_branch if name == "weapon" else restore_guide_mantle
                full = restore(pixels, guide_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if pod_rig and name == "vines":
                full = restore_pod_leaf(pixels, pod_rig)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if torch_rig and name in {"weapon", "cape", "scarf"}:
                full = (restore_torch(pixels, torch_rig["torch"]) if name == "weapon"
                        else restore_torch_cloth(pixels, torch_rig[name], name))
                item["occluded_spans"] = occluded_spans(full, pixels)
            if censer_rig and name == "weapon" and "projectile" in regions:
                full = restore_censer_nozzle(full, regions["projectile"], details["projectile"]["grip"])
            if name == "projectile" and descriptor.get("composite"):
                item["composite"] = True
            if censer_rig and name == "train":
                full = restore_censer_cloak(pixels, censer_rig["cloak"])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if tracker_rig and name in {"weapon", "chain", "hem", "scarf"}:
                full = (restore_chain_weapon(pixels, tracker_rig[name]) if name in {"weapon", "chain"}
                        else restore_torch_cloth(pixels, tracker_rig[name], name))
                item["occluded_spans"] = occluded_spans(full, pixels)
            if salt_rig and name in {"weapon", "sail"}:
                full = (restore_salt_jaws(pixels, salt_rig["jaw"]) if name == "weapon"
                        else restore_salt_sail(pixels, salt_rig["sail"]))
                item["occluded_spans"] = occluded_spans(full, pixels)
            if twin_rig and name in {"weapon", "lid", "lowTassel", "highTassel"}:
                restore = restore_twin_shell if name in {"weapon", "lid"} else restore_twin_tassel
                full = restore(pixels, twin_rig[name])
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "lid":
                    item.update(kind="twin-shell", layer=side, before_weapon=True)
            if diver_rig and name in {"weapon", "hook", "inside", "outside", "hem"}:
                restore = restore_diver_tool if name in {"weapon", "hook"} else restore_diver_pack
                full = restore(pixels, diver_rig[name])
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "hook":
                    item.update(kind="diver-hook", layer=side)
            if spike_rig and name in {"weapon", "wrist", "cape"}:
                support = spike_rig.get("support") if name == "weapon" else None
                full = restore_rack_piece(pixels, spike_rig[name], 5 if name == "cape" else 6, support)
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "weapon":
                    metadata["weapon_order"] = side
                if name == "wrist":
                    item.update(kind="wrist-lock", layer=side)
            if cuff_rig and name in {"weapon", "cuff", "cord", "scarf"}:
                full = restore_torch_cloth(pixels, cuff_rig[name], name) if name == "scarf" else restore_cuff_piece(
                    pixels, cuff_rig[name], 4 if name == "cord" else 7)
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "cuff":
                    item.update(kind="folding-cuff", layer=side, before_weapon=True)
            if wedge_rig and name in {"weapon", "prop", "apron", "hem"}:
                full = restore_wedge_piece(pixels, wedge_rig[name], 5 if name in {"apron", "hem"} else 7)
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "prop":
                    item.update(kind="ground-prop", layer=side)
            if small_bell and name in {"weapon", "tail", "scarf", "cord"}:
                width, base, light = (7, "#79583e", "#a67c52") if name == "weapon" else (
                    (4, "#79583e", "#ba8c5e") if name == "cord" else (5, "#66363c", "#834644"))
                full = restore_bell_piece(pixels, small_bell[name], width, base, light)
                item["occluded_spans"] = occluded_spans(full, pixels)
            if roller_rig and name in {"weapon", "drive", "ribbon"}:
                material = (5, "#66363c", "#834644") if name == "ribbon" else (7, "#554038", "#936a49")
                full = restore_bell_piece(pixels, roller_rig[name], *material)
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "drive":
                    item.update(kind="drive-wheel", layer=side, before_weapon=True)
            if kite_normal and name in kite_normal:
                material = (6, "#554038", "#936a49") if name == "weapon" else (5, "#686756", "#92937f")
                full = restore_kite_part(pixels, kite_normal[name], material)
                for stitch in kite_normal.get("stitches", {}).get(name, ()):
                    full = restore_kite_part(full, stitch, (4, "#57574a", "#92937f"))
                item["occluded_spans"] = occluded_spans(full, pixels)
            if root_normal and name in root_normal:
                full = restore_root_part(pixels, root_normal[name])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if glass_normal and name in glass_normal:
                if name == "weapon":
                    metadata["weapon_order"] = side
                full = restore_glass_part(pixels, glass_normal[name])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if script_normal and name in script_normal:
                full = restore_script_part(pixels, script_normal[name], script_outline)
                item["occluded_spans"] = occluded_spans(full, pixels)
                if name == "prop":
                    item.update(kind="lantern-staff", layer=side, before_weapon=True)
            if kiln_normal and name in kiln_normal:
                full = restore_kiln_part(pixels, kiln_normal[name])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if reel_normal and name in reel_normal:
                full = restore_reel_part(pixels, reel_normal[name])
                item["occluded_spans"] = occluded_spans(full, pixels)
            if shield_rig and name == "shield":
                front = regions["weapon"].copy()
                extend_mask(front, descriptor.get("exclude_contours", ()))
                front = ImageChops.multiply(front, original.getchannel("A"))
                full = restore_shield_face(pixels, front, shield_rig["shield_center"])
                item.update(kind="shield", layer=side, before_weapon=True,
                            occluded_spans=occluded_spans(full, pixels))
            save_double(full, output / file)
            details[name] = item
        body = Image.new("RGBA", original.size)
        body.paste(original, mask=remainder)
        if hip:
            repair_costume = restore_hip if axe else restore_costume
            body = repair_costume(body, hem_alpha, hip)
            if shaft.get("under_arm"):
                repair_arm = restore_holding_arm if axe else restore_forearm
                body = repair_arm(body, fore_alpha, shaft["under_arm"])
            if shaft.get("braced_coat"):
                body = restore_braced_coat(body, fore_alpha)
        elif shield_rig:
            body = armor_behind_shield(body, regions["shield"], regions["weapon"], regions["hem"],
                                       shield_rig, details["weapon"]["grip"])
        elif bell_rig:
            body = restore_mount(body, regions["banner"], regions["weapon"], bell_rig)
        elif kite_rig:
            body = restore_harness(body, regions["streamers"], regions["weapon"], kite_rig)
        elif reel_rig:
            body = restore_face(body, regions, reel_rig)
        elif kiln_rig:
            body = restore_chamber(body, regions["weapon"], kiln_rig)
        elif scribe_rig:
            body = restore_scribe(body, regions["weapon"], scribe_rig)
        elif prism_rig:
            body = restore_optics_mount(body, regions, prism_rig)
        elif root_rig:
            body = restore_root_hand(body, regions["weapon"], root_rig)
        elif ash_rig:
            body = restore_rack_harness(body, regions, ash_rig)
        elif tide_rig:
            body = restore_catcher_mount(body, regions, tide_rig)
        elif rail_rig:
            body = restore_rail_frame(body, regions["weapon"], rail_rig)
        elif reeve_rig:
            body = restore_reeve(body, regions, reeve_rig)
        elif door_rig:
            body = restore_door_arms(body, regions, door_rig)
        elif echo_rig:
            body = restore_echo_grips(body, regions, echo_rig)
        elif not instructions.get("preserve_empty_opening"):
            body = close_weapon_occlusion(body, fore_alpha)
        composite = Image.new("RGBA", original.size)
        for pixels in [*images["back"], body, *images["front"]]:
            composite.alpha_composite(pixels)
        if composite.tobytes() != original.tobytes():
            raise ValueError(f"Static layer registration changed {actor} {key}")
        if kite_rig and "stays" in kite_rig:
            full = restore_sail_stays(body, kite_rig["stays"], kite_rig["shoulder"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if kite_scout:
            full = restore_scout(body, kite_scout)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if scribe_rig:
            full = restore_robe_edge(body, regions["hem"], scribe_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if root_rig:
            full = restore_root_back(body, regions["tendrils"], root_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if door_rig:
            full = restore_door_coat(body, regions["cape"], door_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if echo_rig:
            full = restore_echo_clothes(body, regions, echo_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if root_normal:
            full = restore_root_part(body, root_normal["body"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if glass_normal:
            full = restore_glass_part(body, glass_normal["body"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if script_normal:
            full = restore_script_part(body, script_normal["body"], script_outline)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if kiln_normal:
            full = restore_kiln_part(body, kiln_normal["body"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if reel_normal:
            full = restore_reel_part(body, reel_normal["body"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if reel_crew:
            full = restore_crew(body, reel_crew)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if anchor:
            full = restore_anchor_loader(body, anchor)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if vessel_rig:
            full = restore_glaze_sentry(body, vessel_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if hammer_rig:
            full = restore_smith(body, hammer_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if shell_rig:
            full = restore_snail(body, shell_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if survey_rig:
            full = restore_surveyor(body, survey_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if book_rig:
            full = restore_reader(body, book_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if stamp_rig:
            full = restore_stamp_keeper(body, stamp_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if frame_rig:
            full = restore_frame_operator(body, frame_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if polar_rig:
            full = restore_polar_miner(body, polar_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if guide_rig:
            full = restore_guide_body(body, guide_rig, details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if pod_rig:
            full = restore_pod_keeper(body, pod_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if coil_rig:
            full = restore_coil_keeper(body, coil_rig, details["cradle"]["grip"], details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if torch_rig:
            full = restore_torch_keeper(body, torch_rig, details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if censer_rig:
            full = restore_censer_keeper(body, censer_rig)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if tracker_rig:
            full = restore_chain_keeper(body, tracker_rig, details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if salt_rig:
            full = restore_salt_keeper(body, salt_rig, details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if twin_rig:
            grips = [details[name]["grip"] for name in ("weapon", "lid")]
            full = restore_twin_keeper(body, twin_rig, grips)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if diver_rig:
            grips = [details[name]["grip"] for name in ("weapon", "hook")]
            full = restore_diver_keeper(body, diver_rig, grips)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if spike_rig:
            grips = [details[name]["grip"] for name in ("weapon", "wrist")]
            full = restore_rack_keeper(body, spike_rig, grips)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if cuff_rig:
            grips = [details[name]["grip"] for name in ("weapon", "cuff")]
            full = restore_cuff_keeper(body, cuff_rig, grips)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if wedge_rig:
            grips = [details[name]["grip"] for name in ("weapon", "prop")]
            full = restore_wedge_keeper(body, wedge_rig, grips)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if small_bell:
            full = restore_small_bell_keeper(body, small_bell, details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if roller_rig:
            grips = [details[name]["grip"] for name in ("weapon", "drive")]
            full = restore_roller_body(body, roller_rig, grips)
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        if kite_normal:
            full = restore_kite_body(body, kite_normal, details["weapon"]["grip"])
            metadata["body_occluded_spans"] = occluded_spans(full, body)
            body = full
        file = f"layers/{row}_{frame}_body.png"
        save_double(body, output / file)
        metadata["body"] = file
        metadata["weapon"] = details["weapon"]
        for name in ("shield", "reflector", "wick", "catcher", "bell", "leaf", "wheel", "vessel", "shell", "tablet",
                     "polar", "cradle", "lid", "hook", "wrist", "cuff", "prop", "drive"):
            if name in details:
                metadata["weapon"]["offhand"] = details[name]
        if "projectile" in details:
            metadata["weapon"]["projectile"] = {**details["projectile"], "spawned": True}
        sets[key] = metadata
    assert cursor == len(masks), actor
    return sets
