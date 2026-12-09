"""Register the 85 existing actor sources and package honest motion-v2 review cuts."""
import argparse
from collections import Counter
from dataclasses import dataclass, replace
from hashlib import sha256
import json
from math import ceil
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

from PIL import Image, ImageDraw

from build import (CELL, PIVOT, ROOT, clean, clip_preview, read_json, review_fingerprint,
                   review_header, sample_covered, save_double)
from ordnance import SOURCE_FILES, write_ordnance
from painted_keys import load_painted, paint_from_keys, painted_provenance, save_painted_stack
from register_layers import register_layers


ROSTER = ROOT / "docs/melee/enemy-roster"
PARTY = ("hero", "ines", "karna", "liv", "sera")
FAMILIES = ("BELL", "KITE", "REEL", "KILN", "SCRIPT", "GLASS", "ROOT", "ASH", "TIDE", "NAIL")
GRADES = ("boss", "elite", "normal")
TIERS = (
    ("idle", "advance", "retreat", "guard_high", "guard_mid", "guard_low",
     "parry_high", "parry_mid", "parry_low", "hurt_high", "hurt_mid", "hurt_low",
     "strike", "heavy_strike", "defeat", "victory"),
    ("guard_riposte", "parry_cut", "step_cut", "turn_cut", "recover_from_hurt",
     "mid_to_high", "high_to_mid", "mid_to_low", "low_to_mid", "mid_to_back", "back_to_mid"),
    ("chain_1", "chain_2", "chain_3", "spin_slash", "rising_cut", "finisher"),
)
ENEMY_ACTIONS = (
    "idle", "tell", "release", "recoil", "reload", "retreat",
    "hurt_high", "hurt_mid", "hurt_low", "stagger", "defeat",
)
PHASE_ACTIONS = ("phase_transition", "phase2_idle", "phase2_tell", "phase2_release")


def required_actions(grade):
    if grade == "party":
        return sum(TIERS, ())
    if grade == "normal":
        return ENEMY_ACTIONS
    base = (*ENEMY_ACTIONS, "break")
    return (*base, *PHASE_ACTIONS) if grade == "boss" else base


@dataclass
class Key:
    name: str
    image: Image.Image
    ms: int
    sockets: dict | None = None


class Registration:
    def __init__(self):
        self.cels = []
        self._origins = {}
        self.rows = {}
        self.sequence = []
        self.painted = {}

    def origin(self, key):
        pixels = key.image.tobytes()
        if pixels not in self._origins:
            i = len(self.cels)
            self._origins[pixels] = [i % 6 * CELL, i // 6 * CELL]
            self.cels.append(key.image)
        return self._origins[pixels]

    def row(self, name, keys, *, loop=False, play=True, contact=None, **metadata):
        if not keys:
            return
        frames = [self.origin(key) for key in keys]
        sockets = {str(i): key.sockets for i, key in enumerate(keys) if key.sockets}
        row = {
            "frames": frames,
            "ms": [key.ms for key in keys],
            "loop": loop,
            "source_poses": [key.name for key in keys],
            **metadata,
        }
        if contact is not None:
            row["contact"] = contact
            row["contact_ms"] = sum(row["ms"][:contact])
        if sockets:
            row["sockets"] = sockets
        self.rows[name] = row
        if play:
            self.sequence.extend((key.image, key.ms) for key in keys)

    def atlas(self):
        width = min(6, len(self.cels)) * CELL
        height = ceil(len(self.cels) / 6) * CELL
        atlas = Image.new("RGBA", (width, height))
        for i, cel in enumerate(self.cels):
            atlas.paste(cel, (i % 6 * CELL, i // 6 * CELL))
        return atlas


def source_record(path):
    return {"path": str(path.relative_to(ROOT)), "sha256": sha256(path.read_bytes()).hexdigest()}


def source_enemy(entry):
    directory = ROSTER / "production" / entry["id"]
    path = directory / "manifest.json"
    atlas_path = directory / "atlas.png"
    if entry["id"] == "ASH-E02":
        directory = ROOT / "assets/melee/ash-shield-burst"
        path = directory / "manifest.json"
        atlas_path = directory / "atlas.webp"
    manifest = read_json(path)
    assert manifest["facing"] == "left" and manifest["pivot"] == PIVOT, entry["id"]
    atlas = Image.open(atlas_path).convert("RGBA")
    clips = {}
    for name, frames in manifest["animations"].items():
        clips[name] = []
        for i, frame in enumerate(frames):
            x, y, width, height = frame["rect"]
            assert width == height == CELL and frame["foot"] == PIVOT, (entry["id"], frame)
            pixels = clean(atlas.crop((x, y, x + CELL, y + CELL)))
            sockets = {field: frame[field] for field in ("contact", "release", "tether") if field in frame}
            clips[name].append(Key(f"{name}:{i}", pixels, frame["ms"], sockets))
    return clips, [source_record(atlas_path), source_record(path)], manifest


def unique_run(keys):
    result = []
    for key in keys:
        if not result or result[-1].image.tobytes() != key.image.tobytes():
            result.append(key)
    return result


def mobile_enemy_reactions(actor, register, clips, recovery, *, source_names=None, launches=None, related_patterns=(), armor_break=True):
    register.painted = paint_from_keys(actor, ROOT / ".agents/skills/pixelcore",
                                       lambda name, index: clips[name][index].image)
    names = source_names or {}
    for phase, recovery_name in enumerate(recovery, 1):
        prefix = "" if phase == 1 else "phase2_"
        art = "" if phase == 1 else "phase2-"
        idle = clips["idle" if phase == 1 else "phase2Idle"]
        recover = clips[recovery_name]

        def authored(name):
            full = f"painted/{art}{names.get(name, name)}:0"
            painted = register.painted[full]
            tether = painted["rig"].get("tether")
            return Key(full, painted["images"]["composed"], 120, {"tether": tether} if tether else None)

        def action(name, poses, durations, contact=None):
            keys = [replace(key, ms=ms) for key, ms in zip(poses, durations, strict=True)]
            geometry = {str(i): register.painted[key.name]["rig"] for i, key in enumerate(keys)
                        if key.name in register.painted}
            if contact is not None:
                hit = geometry[str(contact)]["hit"]
                keys[contact] = replace(keys[contact], sockets={**(keys[contact].sockets or {}), "contact": hit})
            register.row(prefix + name, keys, contact=contact, phase=phase, key_geometry=geometry)

        draw, latch = authored("reload-draw"), authored("reload-latch")
        crown, frame, axle = (authored(key) for key in ("crown-recoil", "frame-recoil", "axle-recoil"))
        stagger = authored("stagger-rock")
        if launches:
            action("recoil", (clips[launches[phase - 1]][-1], authored("recoil"), recover[0]), (125, 150, 165))
        action("reload", (recover[0], draw, latch, idle[0]), (155, 165, 150, 170))
        action("retreat", (idle[0], authored("retreat-cant"), authored("retreat-set"), idle[1]),
               (115, 150, 160, 145))
        action("hurt_high", (idle[0], crown, draw, idle[0]), (100, 125, 145, 155), contact=1)
        action("hurt_mid", (idle[0], frame, latch, idle[0]), (100, 140, 150, 155), contact=1)
        action("hurt_low", (idle[0], axle, authored("retreat-set"), idle[0]), (100, 140, 155, 155), contact=1)
        action("stagger", (frame, stagger, axle, idle[0]), (115, 170, 165, 160), contact=1)
        if armor_break:
            broken, rest = (authored(key) for key in ("latch-break", "broken-rest"))
            action("break", (frame, broken, rest), (120, 170, 320), contact=1)
    for number, (launch, other_recover, variant) in enumerate(related_patterns, 2):
        prefix = f"pattern_{number}_"
        action("recoil", (clips[launch][-1], authored(f"{variant}-recoil"), clips[other_recover][0]), (125, 150, 165))
        action("reload", (clips[other_recover][0], authored(f"{variant}-draw"), authored(f"{variant}-latch"), idle[0]),
               (155, 165, 150, 170))
    return painted_provenance(actor, ROOT)


def enemy_register(entry):
    clips, sources, original = source_enemy(entry)
    register = Registration()

    def attack(idle, tell, release, recover, prefix, phase_number):
        trigger = unique_run(clips[idle][-1:] + clips[tell])
        register.row(f"{prefix}tell", trigger, phase=phase_number)
        # The leaper descends during its last release cel. Recoil finishes the landing.
        post_release = [] if entry["id"] == "ROOT-N01" else clips[recover][:1]
        shot = unique_run(clips[tell][-1:] + clips[release] + post_release)
        contacts = [i for i, key in enumerate(shot)
                    if key.name.startswith(release + ":") and "release" in key.sockets]
        assert contacts and 0 < contacts[0] < len(shot) - 1, (entry["id"], release)
        if len(shot) > 6:
            register.row(f"{prefix}release_sequence", shot, contact=contacts[0],
                         release_keys=contacts, phase=phase_number, reference_only=True)
            start = max(0, contacts[0] - 2)
            stop = start + 6
            register.row(f"{prefix}release", shot[start:stop], contact=contacts[0] - start,
                         release_keys=[i - start for i in contacts if start <= i < stop],
                         phase=phase_number, play=False)
        else:
            register.row(f"{prefix}release", shot, contact=contacts[0], release_keys=contacts,
                         phase=phase_number)
        recovery = unique_run(clips[release][-1:] + clips[recover] + clips[idle][:1])
        register.row(f"{prefix}recovery_reference", recovery, phase=phase_number, reference_only=True)

    boss = entry["tier"] == "boss"
    register.row("idle", clips["idle"][:1], loop=True)
    for i, pattern in enumerate(original["patterns"]):
        phase_number = pattern.get("phase", 2 if boss and i else 1)
        in_phase_two = boss and phase_number >= 2
        first_phase_two = in_phase_two and "phase2_idle" not in register.rows
        idle = "phase2Idle" if in_phase_two else "idle"
        if first_phase_two:
            register.row("phase_transition", clips["transition"])
            register.row("phase2_idle", clips["phase2Idle"][:1], loop=True)
        prefix = "phase2_" if first_phase_two else "" if i == 0 else f"pattern_{i + 1}_"
        attack(idle, pattern["tell"], pattern["release"], pattern["recovery"], prefix, phase_number)
        if i == 0 and entry["id"] == "BELL-B01":
            # Hammer leaves the bell, folds back, then bottoms out at the carriage.
            register.row("recoil", clips["release"] + clips["recover"][:1], phase=1)
    register.row("hurt_reference", clips["hurt"], reference_only=True)
    register.row("defeat", unique_run(clips["hurt"][-1:] + clips["defeat"]), terminal=True)
    provenance = None
    if entry["id"] == "BELL-B01":
        provenance = mobile_enemy_reactions("BELL-B01", register, clips, ("recover", "recover2"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("bell_underpainting.py")))
    if entry["id"] == "KITE-B01":
        names = {"recoil": "recoil-shoulder", "reload-draw": "reload-catch", "reload-latch": "reload-set",
                 "retreat-cant": "retreat-fold", "retreat-set": "retreat-brace", "crown-recoil": "hit-crown",
                 "frame-recoil": "hit-waist", "axle-recoil": "hit-shin", "stagger-rock": "stagger-bank",
                 "latch-break": "break-spar", "broken-rest": "broken-set"}
        provenance = mobile_enemy_reactions("KITE-B01", register, clips, ("recover", "recover3"),
                                           source_names=names, launches=("release", "release3"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("kite_underpainting.py")))
    if entry["id"] == "REEL-B01":
        names = {"recoil": "returned-hook", "reload-draw": "rewind-long", "reload-latch": "rewind-short",
                 "retreat-cant": "back-lift", "retreat-set": "back-plant", "crown-recoil": "reel-head-recoil",
                 "frame-recoil": "carriage-compress", "axle-recoil": "claw-buckle", "stagger-rock": "uneven-wind",
                 "latch-break": "guide-break", "broken-rest": "broken-rest"}
        provenance = mobile_enemy_reactions("REEL-B01", register, clips, ("recover", "recover2"),
                                           source_names=names, launches=("release", "release2"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("reel_underpainting.py")))
    if entry["id"] == "KILN-B01":
        names = {"recoil": "door-kick", "reload-draw": "draw-charge", "reload-latch": "seat-charge",
                 "retreat-cant": "rear-shift", "retreat-set": "rear-set", "crown-recoil": "chimney-flinch",
                 "frame-recoil": "armor-flinch", "axle-recoil": "claw-flinch",
                 "stagger-rock": "stove-wobble", "latch-break": "shivered-hinge", "broken-rest": "shivered-rest"}
        provenance = mobile_enemy_reactions("KILN-B01", register, clips, ("recover2", "recover4"),
                                           source_names=names, launches=("release2", "release4"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("kiln_underpainting.py")))
    if entry["id"] == "SCRIPT-B01":
        provenance = mobile_enemy_reactions("SCRIPT-B01", register, clips, ("recover2", "recover3"),
                                           launches=("release2", "release3"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("script_underpainting.py")))
    if entry["id"] == "GLASS-B01":
        provenance = mobile_enemy_reactions("GLASS-B01", register, clips, ("recover2", "recover4"),
                                           launches=("release2", "release4"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("glass_underpainting.py")))
    if entry["id"] == "ROOT-B01":
        provenance = mobile_enemy_reactions("ROOT-B01", register, clips, ("recover", "recover2"),
                                           launches=("release", "release2"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("root_underpainting.py")))
    if entry["id"] == "ASH-B01":
        provenance = mobile_enemy_reactions("ASH-B01", register, clips, ("recover", "recover2"),
                                           launches=("release", "release2"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("ash_underpainting.py")))
    if entry["id"] == "TIDE-B01":
        provenance = mobile_enemy_reactions("TIDE-B01", register, clips, ("recover2", "recover3"),
                                           launches=("release2", "release3"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("tide_underpainting.py")))
    if entry["id"] == "NAIL-B01":
        provenance = mobile_enemy_reactions("NAIL-B01", register, clips, ("recover2", "recover3"),
                                           launches=("release2", "release3"))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("nail_underpainting.py")))
    if entry["id"] == "BELL-E01":
        provenance = mobile_enemy_reactions("BELL-E01", register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("bell_elite_underpainting.py")))
    if entry["id"] == "BELL-E02":
        provenance = mobile_enemy_reactions("BELL-E02", register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("bell_doors_underpainting.py")))
    if entry["id"] == "BELL-E03":
        provenance = mobile_enemy_reactions("BELL-E03", register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("bell_echo_underpainting.py")))
    if entry["id"] in {"KITE-E01", "KITE-E02", "KITE-E03"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("kite_underpainting.py"),
                                                        Path(__file__).with_name("kite_scout_underpainting.py")))
    if entry["id"] in {"REEL-E01", "REEL-E02", "REEL-E03"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        underpainting = "anchor_underpainting.py" if entry["id"] == "REEL-E02" else "reel_crew_underpainting.py"
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name(underpainting)))
    if entry["id"] == "REEL-E01":
        authored_cycle = clips["tell"] + clips["release"] + clips["recover"]
        register.row("source_cycle", authored_cycle, play=False, reference_only=True)
    kiln_reactions = {"KILN-E01": "glaze_underpainting.py", "KILN-E02": "hammer_underpainting.py",
                      "KILN-E03": "snail_underpainting.py"}
    if entry["id"] in kiln_reactions:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name(kiln_reactions[entry["id"]])))
    script_reactions = {"SCRIPT-E01": "survey_underpainting.py", "SCRIPT-E02": "reader_underpainting.py",
                        "SCRIPT-E03": "stamp_underpainting.py"}
    if entry["id"] in script_reactions:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name(script_reactions[entry["id"]])))

    glass_reactions = {"GLASS-E01": "frame_underpainting.py", "GLASS-E02": "frame_underpainting.py",
                       "GLASS-E03": "polar_underpainting.py"}
    if entry["id"] in glass_reactions:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name(glass_reactions[entry["id"]])))

    root_reactions = {"ROOT-E01": ("guide_underpainting.py",),
                      "ROOT-E02": ("pod_underpainting.py", "guide_underpainting.py"),
                      "ROOT-E03": ("coil_underpainting.py", "guide_underpainting.py")}
    if entry["id"] in root_reactions:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        *(Path(__file__).with_name(file) for file in root_reactions[entry["id"]])))

    ash_reactions = {"ASH-E01": ("torch_underpainting.py",),
                     "ASH-E02": ("censer_underpainting.py", "torch_underpainting.py"),
                     "ASH-E03": ("chain_underpainting.py", "torch_underpainting.py")}
    if entry["id"] in ash_reactions:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        *(Path(__file__).with_name(file) for file in ash_reactions[entry["id"]])))

    if entry["id"] == "TIDE-E01":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           related_patterns=(("release2", "recover2", "low"),))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("salt_catcher_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] == "TIDE-E02":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("twin_shell_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] == "TIDE-E03":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           related_patterns=(("release2", "recover2", "low"),))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("diver_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] == "NAIL-E01":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           related_patterns=(("release2", "recover2", "low"),
                                                             ("release3", "recover3", "quick-high"),
                                                             ("release4", "recover4", "quick-low")))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("spike_rack_underpainting.py"),
                                                        Path(__file__).with_name("torch_underpainting.py")))

    if entry["id"] == "NAIL-E02":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           related_patterns=(("release2", "recover2", "cross"),))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("cuff_underpainting.py"),
                                                        Path(__file__).with_name("torch_underpainting.py")))

    if entry["id"] == "NAIL-E03":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           related_patterns=(("release2", "recover2", "remote"),))
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("wedge_underpainting.py"),
                                                        Path(__file__).with_name("torch_underpainting.py")))

    if entry["id"] in {"BELL-N01", "BELL-N02", "BELL-N03"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("bell-motion.mjs"),
                                                        Path(__file__).with_name("bell_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] == "BELL-N04":
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("bell-motion.mjs"),
                                                        Path(__file__).with_name("rolling_bell_underpainting.py"),
                                                        Path(__file__).with_name("bell_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"KITE-N01", "KITE-N02", "KITE-N03", "KITE-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("kite-normal-motion.mjs"),
                                                        Path(__file__).with_name("kite_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"REEL-N01", "REEL-N02", "REEL-N03", "REEL-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("reel_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"KILN-N01", "KILN-N02", "KILN-N03", "KILN-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("kiln-normal-motion.mjs"),
                                                        Path(__file__).with_name("kiln_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"SCRIPT-N01", "SCRIPT-N02", "SCRIPT-N03", "SCRIPT-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("script-normal-motion.mjs"),
                                                        Path(__file__).with_name("script_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"GLASS-N01", "GLASS-N02", "GLASS-N03", "GLASS-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("script-normal-motion.mjs"),
                                                        Path(__file__).with_name("glass_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"ROOT-N01", "ROOT-N02", "ROOT-N03", "ROOT-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("script-normal-motion.mjs"),
                                                        Path(__file__).with_name("root_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"ASH-N01", "ASH-N02", "ASH-N03", "ASH-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("script-normal-motion.mjs"),
                                                        Path(__file__).with_name("script_normal_underpainting.py")))

    if entry["id"] in {"TIDE-N01", "TIDE-N02", "TIDE-N03", "TIDE-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("script-normal-motion.mjs"),
                                                        Path(__file__).with_name("glass_normal_underpainting.py"),
                                                        Path(__file__).with_name("guide_underpainting.py")))

    if entry["id"] in {"NAIL-N01", "NAIL-N02", "NAIL-N03", "NAIL-N04"}:
        provenance = mobile_enemy_reactions(entry["id"], register, clips, ("recover",), launches=("release",),
                                           armor_break=False)
        sources.extend(source_record(path) for path in (ROOT / provenance["painter"],
                                                        Path(__file__).with_name("motion-pixels.mjs"),
                                                        Path(__file__).with_name("script-normal-motion.mjs"),
                                                        Path(__file__).with_name("script_normal_underpainting.py")))

    used = {key.name for cel_list in clips.values() for key in cel_list}
    placed = {pose for row in register.rows.values() for pose in row["source_poses"]}
    # Retain untouched shots for later pose selection, including extra idle keys.
    if used - placed:
        register.row("source_reference", [key for group in clips.values() for key in group
                                          if key.name not in placed], play=False, reference_only=True)
    registered = {
        name for name, row in register.rows.items()
        if not row.get("reference_only")
        and ((name.endswith("idle") and len(row["frames"]) == 1) or 3 <= len(row["frames"]) <= 6)
    }
    metadata = {
        "concept": "ranged",
        "grade": entry["tier"], "zone": entry["zone"],
        "damage_delivery": entry["damageDelivery"], "target_zones": entry["targetZones"],
        "tell_description": entry["tell"], "silhouette_description": entry["silhouette"],
        "source_patterns": original["patterns"],
    }
    if provenance:
        metadata["painted_keys"] = provenance
    return register, sources, required_actions(entry["tier"]), registered, metadata


def party_sources(actor):
    if actor == "sera":
        directory = ROOT / "assets/melee/sera-motion"
        atlas = directory / "sera.webp"
        source = directory / "sera.json"
        data = read_json(source)
        return Image.open(atlas).convert("RGBA"), data["rows"], [atlas, source]
    directory = ROOT / "assets/melee"
    atlas = directory / f"fighters-wards-v1/{actor}.webp"
    source = directory / f"fighters-v1/{actor}.json"
    wards = directory / f"fighters-wards-v1/{actor}.json"
    rows = read_json(source)["rows"]
    rows["wards"] = read_json(wards)["row"]
    return Image.open(atlas).convert("RGBA"), rows, [atlas, source, wards]


def party_move_keys(actor, clips, collection):
    art = ROOT / "assets/melee" / collection
    atlas, meta = art / f"{actor}.webp", art / "manifest.json"
    image = Image.open(atlas).convert("RGBA")
    for name, move in read_json(meta)[actor]["moves"].items():
        if collection == "masteries":
            name = f"mastery/{name}"
        clips[name] = []
        for i, frame in enumerate(move["frames"]):
            x, y = frame["at"]
            contact = {"contact": frame["contact"]} if "contact" in frame else None
            pixels = clean(image.crop((x, y, x + CELL, y + CELL)))
            clips[name].append(Key(f"{name}:{i}", pixels, 120, contact))
    return [atlas, meta]


def party_actions(register, clips, stances):
    def action(name, order, timing, start, end, contact=None, terminal=False, tier=1):
        selected = []
        for label, ms in zip(order, timing, strict=True):
            if label in stances:
                key = stances[label]
            else:
                row, index = label.split(":")
                key = clips[row][int(index)]
            selected.append(replace(key, ms=ms))
        fields = {"terminal": True} if terminal else {}
        geometry = {str(i): register.painted[key.name]["rig"] for i, key in enumerate(selected)
                    if key.name in register.painted}
        if geometry:
            fields["key_geometry"] = geometry
        if contact is not None and str(contact) in geometry:
            rig = geometry[str(contact)]
            sockets = {"contact": rig["hit"]}
            if "shield_face" in rig:
                sockets["shield_face"] = rig["shield_face"]
            selected[contact] = replace(selected[contact], sockets=sockets)
        register.row(name, selected, start_stance=start, end_stance=end,
                     contact=contact, tier=tier, **fields)
    return action


def register_karna(register, clips, stances):
    action = party_actions(register, clips, stances)

    action("retreat", ("mid", "advance:1", "back"), (105, 145, 135), "mid", "back")
    action("parry_high", ("high", "attack:1", "wards:0", "wards:2", "mid"),
           (100, 100, 110, 105, 155), "high", "mid", contact=2)
    action("parry_mid", ("mid", "wards:3", "wards:5", "haftBrace:1", "back"),
           (105, 105, 105, 115, 150), "mid", "back", contact=2)
    action("parry_low", ("low", "wards:6", "haftBrace:2", "haftBrace:3", "mid"),
           (110, 115, 110, 135, 145), "low", "mid", contact=2)
    action("hurt_high", ("mid", "hurt_mid:0", "wards:4", "back"),
           (95, 120, 110, 145), "mid", "back", contact=1)
    action("hurt_mid", ("mid", "painted/center-recoil:0", "haftBrace:1", "back"),
           (100, 130, 120, 155), "mid", "back", contact=1)
    action("hurt_low", ("low", "painted/knee-recoil:0", "haftBrace:3", "back"),
           (105, 135, 135, 160), "low", "back", contact=1)
    action("heavy_strike", ("mid", "emberHew:0", "emberHew:1", "emberHew:2", "emberHew:3", "low"),
           (115, 130, 165, 155, 170, 160), "mid", "low", contact=3)
    action("defeat", ("mid", "hurt_mid:0", "haftBrace:1", "defeat:0"),
           (110, 145, 165, 520), "mid", None, contact=1, terminal=True)
    action("victory", ("mid", "wards:4", "victory:0", "mid"),
           (110, 155, 515, 165), "mid", "mid")

    action("guard_riposte", ("mid", "haftBrace:1", "painted/brace-thrust:0", "wards:2", "high"),
           (105, 135, 105, 105, 150), "mid", "high", contact=2, tier=2)
    action("parry_cut", ("high", "wards:0", "painted/deflect-chop:0", "emberHew:3", "low"),
           (105, 120, 125, 155, 160), "high", "low", contact=2, tier=2)
    action("step_cut", ("back", "advance:1", "painted/step-hook:0", "wards:5", "mid"),
           (105, 120, 105, 135, 150), "back", "mid", contact=2, tier=2)
    action("turn_cut", ("mid", "wards:3", "painted/turn-back:0", "painted/turn-hit:0", "attack:3", "back"),
           (100, 120, 145, 130, 160, 155), "mid", "back", contact=3, tier=2)
    action("recover_from_hurt", ("back", "painted/recovery-brace:0", "haftBrace:1", "mid"),
           (105, 160, 140, 160), "back", "mid", tier=2)
    for name, order in {
        "mid_to_high": ("mid", "wards:2", "high"),
        "high_to_mid": ("high", "wards:4", "mid"),
        "mid_to_low": ("mid", "haftBrace:1", "low"),
        "low_to_mid": ("low", "haftBrace:0", "mid"),
        "mid_to_back": ("mid", "wards:3", "back"),
        "back_to_mid": ("back", "advance:1", "mid"),
    }.items():
        action(name, order, (95, 130, 125), order[0], order[-1], tier=2)

    action("chain_1", ("mid", "wards:3", "painted/chain-heel:0", "haftBrace:3", "low"),
           (105, 125, 105, 135, 110), "mid", "low", contact=2, tier=3)
    action("chain_2", ("low", "wards:8", "painted/chain-lift:0", "wards:2", "high"),
           (95, 130, 110, 115, 95), "low", "high", contact=2, tier=3)
    action("chain_3", ("high", "attack:1", "painted/chain-press:0", "attack:3", "back"),
           (100, 155, 140, 165, 135), "high", "back", contact=2, tier=3)
    action("spin_slash", ("low", "painted/spin-fold:0", "painted/spin-back:0", "painted/spin-hit:0",
                          "emberHew:3", "mid"),
           (105, 130, 145, 145, 170, 145), "low", "mid", contact=3, tier=3)
    action("rising_cut", ("low", "wards:6", "painted/rising-hit:0", "emberHew:1", "high"),
           (95, 145, 125, 135, 155), "low", "high", contact=2, tier=3)
    action("finisher", ("back", "mastery/emberHew:0", "mastery/emberHew:1", "painted/finisher-hit:0",
                        "mastery/emberHew:3", "low"),
           (115, 160, 185, 175, 185, 190), "back", "low", contact=3, tier=3)


def register_liv(register, clips, stances):
    action = party_actions(register, clips, stances)
    action("retreat", ("mid", "painted/rear-plant:0", "back"), (100, 150, 135), "mid", "back")
    action("parry_high", ("high", "wards:0", "painted/brow-deflection:0", "hookBind:3", "mid"),
           (100, 115, 95, 110, 145), "high", "mid", contact=2)
    action("parry_mid", ("mid", "wards:4", "painted/bind-deflection:0", "wards:5", "back"),
           (95, 115, 100, 115, 140), "mid", "back", contact=2)
    action("parry_low", ("low", "hookBind:1", "painted/shin-deflection:0", "wards:3", "mid"),
           (95, 115, 105, 130, 150), "low", "mid", contact=2)
    action("hurt_high", ("mid", "hurt_mid:0", "wards:4", "back"),
           (95, 120, 120, 145), "mid", "back", contact=1)
    action("hurt_mid", ("mid", "painted/body-recoil:0", "wards:3", "back"),
           (100, 130, 125, 155), "mid", "back", contact=1)
    action("hurt_low", ("low", "painted/knee-brace:0", "hookBind:1", "back"),
           (105, 130, 135, 165), "low", "back", contact=1)
    action("heavy_strike", ("mid", "hookReap:0", "hookReap:1", "hookReap:2", "hookReap:3", "low"),
           (105, 130, 150, 125, 155, 145), "mid", "low", contact=3)
    action("defeat", ("mid", "painted/body-recoil:0", "painted/knee-brace:0", "defeat:0"),
           (110, 145, 155, 465), "mid", None, contact=1, terminal=True)
    action("victory", ("mid", "wards:4", "victory:0", "mid"),
           (110, 140, 490, 150), "mid", "mid")

    action("guard_riposte", ("mid", "wards:4", "painted/reach-thrust:0", "wards:2", "high"),
           (100, 115, 95, 115, 135), "mid", "high", contact=2, tier=2)
    action("parry_cut", ("high", "mastery/hookBind:2", "painted/hook-pull:0", "hookReap:3", "low"),
           (105, 120, 110, 125, 140), "high", "low", contact=2, tier=2)
    action("step_cut", ("back", "advance:1", "painted/stride-hook:0", "hookBind:3", "mid"),
           (105, 105, 95, 110, 135), "back", "mid", contact=2, tier=2)
    action("turn_cut", ("mid", "mastery/hookReap:1", "painted/turn-back:0", "painted/turn-cross:0",
                        "attack:3", "back"),
           (105, 120, 130, 110, 130, 145), "mid", "back", contact=3, tier=2)
    action("recover_from_hurt", ("back", "painted/recovery-plant:0", "hookBind:1", "mid"),
           (105, 150, 125, 145), "back", "mid", tier=2)
    for name, order in {
        "mid_to_high": ("mid", "hookBind:0", "high"),
        "high_to_mid": ("high", "mastery/hookBind:2", "mid"),
        "mid_to_low": ("mid", "hookReap:1", "low"),
        "low_to_mid": ("low", "hookBind:1", "mid"),
        "mid_to_back": ("mid", "painted/rear-plant:0", "back"),
        "back_to_mid": ("back", "advance:1", "mid"),
    }.items():
        action(name, order, (95, 125, 120), order[0], order[-1], tier=2)

    action("chain_1", ("mid", "wards:3", "painted/chain-catch:0", "hookReap:1", "low"),
           (95, 120, 105, 125, 110), "mid", "low", contact=2, tier=3)
    action("chain_2", ("low", "wards:8", "painted/chain-lift:0", "mastery/hookBind:2", "high"),
           (95, 120, 105, 105, 115), "low", "high", contact=2, tier=3)
    action("chain_3", ("high", "hookReap:0", "painted/chain-reap:0", "hookReap:3", "back"),
           (105, 145, 130, 145, 140), "high", "back", contact=2, tier=3)
    action("spin_slash", ("low", "painted/spin-coil:0", "painted/spin-back:0", "painted/spin-sweep:0",
                          "attack:3", "mid"),
           (100, 125, 135, 130, 155, 140), "low", "mid", contact=3, tier=3)
    action("rising_cut", ("low", "hookBind:1", "painted/scoop-rising:0", "wards:2", "high"),
           (100, 135, 110, 120, 140), "low", "high", contact=2, tier=3)
    action("finisher", ("back", "mastery/hookReap:1", "mastery/hookBind:0", "painted/mooring-reap:0",
                        "mastery/hookReap:3", "low"),
           (115, 165, 180, 170, 185, 200), "back", "low", contact=3, tier=3)


def register_sera(register, clips, stances):
    action = party_actions(register, clips, stances)
    action("retreat", ("mid", "painted/back-brace:0", "settleMotion:0", "back"),
           (105, 135, 120, 150), "mid", "back")
    action("parry_high", ("high", "wards:0", "painted/rim-high:0", "wardTravel:0", "mid"),
           (100, 110, 110, 115, 145), "high", "mid", contact=2)
    action("parry_mid", ("mid", "wardTravel:0", "painted/rim-center:0", "riposteMotion:1", "back"),
           (100, 115, 105, 125, 150), "mid", "back", contact=2)
    action("parry_low", ("low", "wards:3", "painted/rim-low:0", "wards:8", "mid"),
           (100, 125, 110, 130, 150), "low", "mid", contact=2)
    action("hurt_high", ("mid", "hurtMotion:0", "wards:3", "back"),
           (95, 125, 115, 150), "mid", "back", contact=1)
    action("hurt_mid", ("mid", "painted/chest-brace:0", "wards:4", "back"),
           (100, 130, 125, 155), "mid", "back", contact=1)
    action("hurt_low", ("low", "painted/knee-brace:0", "wards:6", "back"),
           (105, 140, 135, 160), "low", "back", contact=1)
    action("heavy_strike", ("mid", "heavyMotion:1", "heavyMotion:2", "painted/weight-cut:0", "heavyMotion:6", "low"),
           (115, 150, 160, 145, 165, 150), "mid", "low", contact=3)
    action("defeat", ("mid", "defeatMotion:0", "painted/knee-brace:0", "defeatMotion:1"),
           (110, 140, 170, 485), "mid", None, contact=1, terminal=True)
    action("victory", ("mid", "victoryMotion:0", "victoryMotion:1", "mid"),
           (110, 135, 525, 155), "mid", "mid")

    action("guard_riposte", ("mid", "wards:4", "painted/braced-riposte:0", "riposteMotion:4", "high"),
           (105, 130, 105, 125, 150), "mid", "high", contact=2, tier=2)
    action("parry_cut", ("high", "wards:0", "painted/shield-cut:0", "heavyMotion:6", "low"),
           (100, 130, 115, 135, 150), "high", "low", contact=2, tier=2)
    action("step_cut", ("back", "strideMotion:2", "painted/step-point:0", "strideMotion:3", "mid"),
           (105, 115, 115, 125, 150), "back", "mid", contact=2, tier=2)
    action("turn_cut", ("mid", "wards:6", "painted/pivot-profile:0", "painted/pivot-cut:0", "riposteMotion:6", "back"),
           (105, 135, 140, 125, 155, 150), "mid", "back", contact=3, tier=2)
    action("recover_from_hurt", ("back", "painted/raise-from-brace:0", "settleMotion:1", "mid"),
           (110, 155, 135, 155), "back", "mid", tier=2)
    for name, order in {
        "mid_to_high": ("mid", "wards:2", "high"),
        "high_to_mid": ("high", "wardTravel:0", "mid"),
        "mid_to_low": ("mid", "wardTravel:0", "low"),
        "low_to_mid": ("low", "wards:3", "mid"),
        "mid_to_back": ("mid", "painted/back-brace:0", "back"),
        "back_to_mid": ("back", "settleMotion:0", "mid"),
    }.items():
        action(name, order, (100, 125, 130), order[0], order[-1], tier=2)

    action("chain_1", ("mid", "wardTravel:0", "painted/chain-bump:0", "wards:8", "low"),
           (105, 115, 110, 125, 115), "mid", "low", contact=2, tier=3)
    action("chain_2", ("low", "wards:6", "painted/chain-elevate:0", "wards:2", "high"),
           (100, 130, 105, 130, 115), "low", "high", contact=2, tier=3)
    action("chain_3", ("high", "heavyMotion:0", "painted/chain-drive:0", "heavyMotion:6", "back"),
           (105, 150, 125, 150, 140), "high", "back", contact=2, tier=3)
    action("spin_slash", ("low", "painted/spin-tuck:0", "painted/spin-back:0", "painted/spin-ground-cut:0",
                          "heavyMotion:7", "mid"),
           (105, 140, 165, 140, 170, 150), "low", "mid", contact=3, tier=3)
    action("rising_cut", ("low", "wards:6", "painted/rise-scoop:0", "wards:2", "high"),
           (105, 140, 120, 130, 150), "low", "high", contact=2, tier=3)
    action("finisher", ("back", "heavyMotion:1", "heavyMotion:3", "painted/gate-cleave:0", "heavyMotion:6", "low"),
           (115, 170, 185, 175, 185, 190), "back", "low", contact=3, tier=3)


def party_register(actor):
    atlas, original, files = party_sources(actor)
    clips = {
        name: [
            Key(f"{name}:{i}", clean(atlas.crop((x, y, x + CELL, y + CELL))), data["ms"][i])
            for i, (x, y) in enumerate(data["frames"])
        ]
        for name, data in original.items()
    }
    register = Registration()
    if actor == "sera":
        mid, back = clips["readyMotion"][0], clips["hurtMotion"][1]
        ward_data = read_json(files[1])
        clips["wards"] = [replace(key, sockets={"contact": ward["contact"], "shield_face": face})
                          for key, ward, face in zip(clips["wards"], ward_data["wards"],
                                                     ward_data["shieldFaces"], strict=True)]
        clips["hurtMotion"][0] = replace(clips["hurtMotion"][0], sockets={"contact": [68, 52]})
        clips["defeatMotion"][0] = replace(clips["defeatMotion"][0], sockets={"contact": [69, 54]})
        files.append(Path(__file__).with_name("sera_underpainting.py"))
        stride = [clips["strideMotion"][i] for i in (1, 2, 3)]
        cut = [clips["riposteMotion"][i] for i in (1, 3, 6)]
        contact = 2
    else:
        mid = clips["idle"][0]
        back = clips["hurt_mid"][0]
        stride = clips["advance"][1:2]
        cut = clips["attack"][1:4]
        contact = 2
        if actor in {"karna", "liv"}:
            for collection in ("doctrines", "masteries"):
                files.extend(party_move_keys(actor, clips, collection))
            if actor == "karna":
                files.append(Path(__file__).with_name("karna_underpainting.py"))
            if actor == "liv":
                files.append(Path(__file__).with_name("liv_underpainting.py"))
                ward_data = read_json(files[2])
                clips["wards"] = [replace(key, sockets={"contact": ward["contact"]})
                                  for key, ward in zip(clips["wards"], ward_data["blades"], strict=True)]
                clips["hurt_mid"][0] = replace(clips["hurt_mid"][0], sockets={"contact": [61, 55]})
            mid = replace(mid, ms=110)
            back = replace(clips["guard_mid"][0], ms=145)
    register.painted = load_painted(actor, ROOT / ".agents/skills/pixelcore", atlas, original)
    for key, painted in register.painted.items():
        name, index = key.split(":")
        assert index == "0"
        clips[name] = [Key(key, painted["images"]["composed"], 120)]
    files.append(ROOT / painted_provenance(actor, ROOT)["painter"])
    high, low = clips["wards"][1], clips["wards"][7]
    register.row("stances", [mid, high, low, back], play=False)
    register.row("idle", [mid], loop=True, start_stance="mid", end_stance="mid", tier=1)
    register.row("advance", [mid, *stride, mid], start_stance="mid", end_stance="mid", tier=1)
    for name, first, hit, end in (("high", 0, 2, high), ("mid", 3, 4, mid), ("low", 6, 8, low)):
        register.row(f"guard_{name}", [mid, clips["wards"][first], clips["wards"][hit], end],
                     contact=2, start_stance="mid", end_stance=name, tier=1)
    register.row("strike", [mid, *cut, mid], contact=contact, start_stance="mid", end_stance="mid", tier=1)
    register_party = {"karna": register_karna, "liv": register_liv, "sera": register_sera}
    register_party[actor](register, clips, {"mid": mid, "high": high, "low": low, "back": back})
    registered = set(register.rows) - {"stances"}
    for name, keys in clips.items():
        if name != "idle":
            register.row(f"source_{name}", keys, play=False, reference_only=True)
    metadata = {"concept": {"karna": "heavy", "liv": "reach", "sera": "heavy"}[actor],
                "stances": {key: {"row": "stances", "frame": index}
                            for index, key in enumerate(("mid", "high", "low", "back"))}}
    return register, [source_record(path) for path in files], sum(TIERS, ()), registered, metadata


def painted_stacks(register, output):
    layers = {}
    for name, row in register.rows.items():
        if "contact" not in row:
            continue
        index = row["contact"]
        key = register.painted.get(row["source_poses"][index])
        if key:
            (output / "layers").mkdir(exist_ok=True)
            layers[f"{name}:{index}"], _ = save_painted_stack(
                key, f"{name}_{index}", output, save_double, sample_covered
            )
    return layers


def qc_partition(manifest, atlas):
    colors = atlas.getcolors(atlas.width * atlas.height)
    assert colors and all(rgba[3] in (0, 255) for _, rgba in colors), manifest["actor"]
    assert sum(1 for _, rgba in colors if rgba[3]) <= 48, manifest["actor"]
    all_frames = set()
    for name, row in manifest["rows"].items():
        assert len(row["frames"]) == len(row["ms"]), (manifest["actor"], name)
        assert all(ms > 0 for ms in row["ms"]), (manifest["actor"], name)
        for x, y in row["frames"]:
            assert 0 <= x <= atlas.width - CELL and 0 <= y <= atlas.height - CELL
            assert x % CELL == y % CELL == 0, (manifest["actor"], name)
            all_frames.add((x, y))
            edge = atlas.crop((x, y, x + CELL, y + CELL)).getbbox()
            assert edge and 0 < edge[0] < edge[2] < CELL and 0 < edge[1] < edge[3] < CELL, (
                manifest["actor"], name, edge)
        for data in row.get("sockets", {}).values():
            for point in data.values():
                assert len(point) == 2 and 0 <= min(point) <= max(point) < CELL, (manifest["actor"], name)
        if "contact" in row:
            assert 0 < row["contact"] < len(row["frames"]) - 1, (manifest["actor"], name)
    return len(all_frames)


def describe(actor, next_actor, record, metadata, completed):
    registered = record["registered"]
    absent = record["pending_rows"]
    layer_keys = record["pending_layers"]
    header = f"완료 {completed} / 전체 85, 다음: {next_actor}\n\n"
    lines = [
        f"# {actor} 모션 원화 검수본", "",
        "현행 게임 원화의 실루엣과 발 기준점을 유지했다. 시간과 접촉점은 manifest의 논리 좌표에 기록했다.", "",
        f"- 등록한 동작 {len(registered)}개. " + ", ".join(f"`{name}`" for name in registered),
        f"- 원화 제작 또는 포즈 선택이 필요한 동작 {len(absent)}개. " + ", ".join(f"`{name}`" for name in absent),
        "- 논리 160×160, 피벗 `[80,144]`, PNG 2배 최근접, 이진 알파, 팔레트 48색 이내를 검사했다.",
        "- 이동하는 레이어의 접합부와 실제 전투 화면의 자세는 검수 대기 상태다.",
        "- 재생 시간은 키포즈 검수용이다. 접촉까지의 누적 시간은 `contact_ms`로 기록했다.",
    ]
    if layer_keys:
        layers = ", ".join(f"`{name}`" for name in layer_keys)
        lines.insert(5, f"- 다음 대기·접촉 장에는 분리 레이어와 가림 복원이 필요하다. {layers}")
    else:
        lines.insert(5, "- 등록한 대기·접촉 장에는 몸·가동부·무기 레이어를 수록했다.")
    if metadata.get("concept") == "ranged":
        zones = ", ".join(str(zone) for zone in metadata["target_zones"])
        lines.extend(["", f"원거리 겨냥 부위 {zones}", "", metadata["tell_description"]])
        if record["projectile_layers"]:
            lines.extend(["", f"별도 투사체 원화 {record['projectile_layers']}개. "
                          "발사 위치는 manifest의 원본 방출 소켓을 따르고, 궤적은 전투 엔진이 그린다."])
    if actor == "karna":
        lines.extend(["", "상단 피격은 고개가 뒤로 젖으며, 중단은 허리가 접히고 하단은 무릎이 꺾인다. "
                      "중·하단과 연결기·연속기의 핵심 장을 새로 그렸다. 두 손 쥔 점과 자루 양끝을 기록했다. "
                      "원본 자세에서 손에 가린 자루는 무기 PNG에 복원했다. `occluded_spans`는 정지 합성 때 "
                      "가릴 논리 픽셀의 `[행, 시작 열, 끝 열 미포함]`이다."])
    if actor == "liv":
        lines.extend(["", "갈고리 장병기의 사거리로 받아내는 패링과 낮게 크게 거두는 강공격을 구분했다. "
                      "물러서는 키와 중·하단 피격 키에서 긴 땋은 머리와 앞 허리천을 나눴다."])
    if actor == "sera":
        lines.extend(["", "상·중·하단에서 방패를 돌려 탄을 흘리는 동작을 다르게 골랐다. "
                      "중단은 흉갑 뒤로 접히고 하단은 무릎이 꺾인다. 새 피격 키에서 방패를 검과 분리하고 손 위치를 기록했다."])
    return header + "\n".join(lines) + "\n"


def package_actor(stage, out, actor):
    with ZipFile(out, "w", compression=ZIP_DEFLATED, compresslevel=6) as archive:
        for path in sorted(stage.rglob("*")):
            if path.is_file():
                archive.write(path, Path("motion-v2") / actor / path.relative_to(stage))
        assert archive.testzip() is None, actor
        with archive.open(f"motion-v2/{actor}/atlas.png") as stream:
            image = Image.open(stream).convert("RGBA")
        native = image.resize((image.width // 2, image.height // 2), Image.Resampling.NEAREST)
        assert native.resize(image.size, Image.Resampling.NEAREST).tobytes() == image.tobytes(), actor


def coverage(register, expected, registered, split_keys=()):
    registered = [name for name in expected if name in registered]
    needs_layers = []
    for name, row in register.items():
        contract_row = name in registered or name.startswith("pattern_")
        if row.get("reference_only") or not contract_row:
            continue
        if row.get("release_keys"):
            needs_layers.extend(f"{name}:{index}" for index in row["release_keys"])
        elif "contact" in row or name.endswith("idle"):
            needs_layers.append(f"{name}:{row.get('contact', 0)}")
    return {
        "registered": registered,
        "pending_rows": [name for name in expected if name not in registered],
        "pending_layers": [name for name in needs_layers if name not in split_keys],
        "split_layers": len(split_keys),
        "projectile_layers": 0,
        "visual_passed": False,
        "playable_applied": False,
    }


def reviewed_actor(actor, manifest):
    review = manifest.get("art_review")
    if not review:
        return False
    source = ROOT / "motion-v2" / actor
    return review["fingerprint"] == review_fingerprint(manifest, lambda name: (source / name).read_bytes())


def existing_actor(actor, grade, output, preview_dir, completed):
    source = ROOT / "motion-v2" / actor
    manifest = read_json(source / "manifest.json")
    record = coverage(manifest["rows"], required_actions(grade), manifest["rows"], manifest["layers"])
    record["visual_passed"] = reviewed_actor(actor, manifest)
    record["projectile_layers"] = len({item["file"] for item in manifest.get("projectiles", {}).values()})
    atlas = Image.open(source / "atlas.png").convert("RGBA")
    atlas = atlas.resize((atlas.width // 2, atlas.height // 2), Image.Resampling.NEAREST)
    record["cels"] = qc_partition(manifest, atlas)
    with TemporaryDirectory() as scratch:
        directory = Path(scratch)
        shutil.copytree(source, directory, dirs_exist_ok=True)
        readme = directory / "README.md"
        readme.write_text(review_header(readme.read_text(), completed))

        def keys():
            for name, row in manifest["rows"].items():
                if name == "stances" or row.get("reference_only"):
                    continue
                for (x, y), ms in zip(row["frames"], row["ms"]):
                    yield atlas.crop((x, y, x + CELL, y + CELL)), ms
        clip_preview(directory / "playback.gif", keys())
        package_actor(directory, output, actor)
        shutil.copyfile(directory / "playback.gif", preview_dir / f"{actor}.gif")
    return record, atlas.crop((0, 0, CELL, CELL))


def main(output):
    output.mkdir(parents=True, exist_ok=True)
    actors = output / "actors"
    previews = output / "playback"
    actors.mkdir(exist_ok=True)
    previews.mkdir(exist_ok=True)
    entries = read_json(ROSTER / "roster.json")["enemies"]
    assert len({entry["id"] for entry in entries}) == 80
    assert Counter(entry["tier"] for entry in entries) == {"boss": 10, "elite": 30, "normal": 40}
    assert all(entry["combatRole"] == "ranged" for entry in entries)
    ordered = [entry for grade in GRADES for family in FAMILIES for entry in entries
               if entry["tier"] == grade and entry["family"] == family]
    encounter_ids = {entry["id"]: entry for entry in ordered}
    roster = [*PARTY, *encounter_ids]
    assert len(roster) == 85
    reviewed = set()
    for actor in roster:
        manifest_path = ROOT / "motion-v2" / actor / "manifest.json"
        if manifest_path.is_file() and reviewed_actor(actor, read_json(manifest_path)):
            reviewed.add(actor)
    completed = len(reviewed)
    status = []
    idle_frames = {}
    for index, actor in enumerate(roster):
        output_zip = actors / f"{actor}.zip"
        entry = encounter_ids.get(actor)
        grade = entry["tier"] if entry else "party"
        if actor in {"hero", "ines"} | reviewed:
            record, idle = existing_actor(actor, grade, output_zip, previews, completed)
        else:
            reg, sources, expected, registered, metadata = (enemy_register(entry) if entry
                                                               else party_register(actor))
            manifest = {
                "actor": actor, "cell": CELL, "pivot": PIVOT, "atlas_scale": 2,
                "coordinate_space": "logical pixels",
                "timing_basis": "key_pose_review",
                "facing": "left" if entry else "right",
                "status": "source-key-review", "source": sources,
                "rows": reg.rows, "layers": {}, **metadata,
            }
            atlas = reg.atlas()
            with TemporaryDirectory() as scratch:
                directory = Path(scratch)
                manifest["layers"] = register_layers(actor, directory, manifest, atlas)
                if manifest["layers"]:
                    manifest["layer_source"] = source_record(
                        ROOT / "scripts/art/melee-motion-v2/layers" / f"{actor}.json")
                manifest["layers"].update(painted_stacks(reg, directory))
                record = coverage(reg.rows, expected, registered, manifest["layers"])
                if entry:
                    manifest["projectiles"] = write_ordnance(actor, directory, manifest, atlas)
                    record["projectile_layers"] = len({item["file"] for item in manifest["projectiles"].values()})
                    if manifest["projectiles"]:
                        manifest["projectile_sources"] = [source_record(ROOT / file) for file in SOURCE_FILES]
                record["cels"] = qc_partition(manifest, atlas)
                manifest["progress"] = record
                save_double(atlas, directory / "atlas.png")
                (directory / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
                next_actor = ("karna 원화 검수" if actor == "karna" else
                              "liv 원화 검수" if actor == "liv" else
                              "sera 원화 검수" if actor == "sera" else
                              "BELL-B01 원화 검수" if actor == "BELL-B01" else
                              "KITE-B01 원화 검수" if actor == "KITE-B01" else
                              "REEL-B01 원화 검수" if actor == "REEL-B01" else
                              "KILN-B01 원본 대기·발사 분리 레이어" if actor == "KILN-B01" else
                              "SCRIPT-B01 원화 검수" if actor == "SCRIPT-B01" else
                              "GLASS-B01 원화 검수" if actor == "GLASS-B01" else
                              "ROOT-B01 원화 검수" if actor == "ROOT-B01" else
                              "ASH-B01 원화 검수" if actor == "ASH-B01" else
                              "TIDE-B01 원화 검수" if actor == "TIDE-B01" else
                              "NAIL-B01 원화 검수" if actor == "NAIL-B01" else
                              "BELL-E01 원화 검수" if actor == "BELL-E01" else
                              "BELL-E02 원화 검수" if actor == "BELL-E02" else
                              "BELL-E03 원화 검수" if actor == "BELL-E03" else
                              "KITE-E01 원화 검수" if actor == "KITE-E01" else
                              "KITE-E02 원화 검수" if actor == "KITE-E02" else
                              "KITE-E03 원화 검수" if actor == "KITE-E03" else
                              "REEL-E01 원화 검수" if actor == "REEL-E01" else
                              "REEL-E02 원화 검수" if actor == "REEL-E02" else
                              "REEL-E03 원화 검수" if actor == "REEL-E03" else
                              "KILN-E01 원화 검수" if actor == "KILN-E01" else
                              "KILN-E02 원화 검수" if actor == "KILN-E02" else
                              "KILN-E03 원화 검수" if actor == "KILN-E03" else
                              "SCRIPT-E01 원화 검수" if actor == "SCRIPT-E01" else
                              "SCRIPT-E02 원화 검수" if actor == "SCRIPT-E02" else
                              "SCRIPT-E03 원화 검수" if actor == "SCRIPT-E03" else
                              "GLASS-E01 원화 검수" if actor == "GLASS-E01" else
                              "GLASS-E02 원화 검수" if actor == "GLASS-E02" else
                              "GLASS-E03 원화 검수" if actor == "GLASS-E03" else
                              "ROOT-E01 원화 검수" if actor == "ROOT-E01" else
                              "ROOT-E02 원화 검수" if actor == "ROOT-E02" else
                              "ROOT-E03 원화 검수" if actor == "ROOT-E03" else
                              "ASH-E01 원화 검수" if actor == "ASH-E01" else
                              "ASH-E02 원화 검수" if actor == "ASH-E02" else
                              "ASH-E03 원화 검수" if actor == "ASH-E03" else
                              "TIDE-E01 원화 검수" if actor == "TIDE-E01" else
                              "TIDE-E02 원화 검수" if actor == "TIDE-E02" else
                              "TIDE-E03 원화 검수" if actor == "TIDE-E03" else
                              "NAIL-E01 원화 검수" if actor == "NAIL-E01" else
                              "NAIL-E02 원화 검수" if actor == "NAIL-E02" else
                              "NAIL-E03 원화 검수" if actor == "NAIL-E03" else
                              "BELL-N01 원화 검수" if actor == "BELL-N01" else
                              "BELL-N02 원화 검수" if actor == "BELL-N02" else
                              "BELL-N03 원화 검수" if actor == "BELL-N03" else
                              "BELL-N04 원화 검수" if actor == "BELL-N04" else
                              "KITE-N01 원화 검수" if actor == "KITE-N01" else
                              "KITE-N02 원화 검수" if actor == "KITE-N02" else
                              "KITE-N03 원화 검수" if actor == "KITE-N03" else
                              "KITE-N04 원화 검수" if actor == "KITE-N04" else
                              "REEL-N01 원화 검수" if actor == "REEL-N01" else
                              "REEL-N02 원화 검수" if actor == "REEL-N02" else
                              "REEL-N03 원화 검수" if actor == "REEL-N03" else
                              "REEL-N04 원화 검수" if actor == "REEL-N04" else
                              "KILN-N01 원화 검수" if actor == "KILN-N01" else
                              "KILN-N02 원화 검수" if actor == "KILN-N02" else
                              "KILN-N03 원화 검수" if actor == "KILN-N03" else
                              "KILN-N04 원화 검수" if actor == "KILN-N04" else
                              "SCRIPT-N01 원화 검수" if actor == "SCRIPT-N01" else
                              "SCRIPT-N02 원화 검수" if actor == "SCRIPT-N02" else
                              "SCRIPT-N03 원화 검수" if actor == "SCRIPT-N03" else
                              "SCRIPT-N04 원화 검수" if actor == "SCRIPT-N04" else
                              "GLASS-N01 원화 검수" if actor == "GLASS-N01" else
                              "GLASS-N02 원화 검수" if actor == "GLASS-N02" else
                              "GLASS-N03 원화 검수" if actor == "GLASS-N03" else
                              "GLASS-N04 원화 검수" if actor == "GLASS-N04" else
                              "ROOT-N01 원화 검수" if actor == "ROOT-N01" else
                              "ROOT-N02 원화 검수" if actor == "ROOT-N02" else
                              "ROOT-N03 원화 검수" if actor == "ROOT-N03" else
                              "ROOT-N04 원화 검수" if actor == "ROOT-N04" else
                              "ASH-N01 원화 검수" if actor == "ASH-N01" else
                              "ASH-N02 원화 검수" if actor == "ASH-N02" else
                              "ASH-N03 원화 검수" if actor == "ASH-N03" else
                              "ASH-N04 원화 검수" if actor == "ASH-N04" else
                              "TIDE-N01 원화 검수" if actor == "TIDE-N01" else
                              "TIDE-N02 원화 검수" if actor == "TIDE-N02" else
                              "TIDE-N03 원화 검수" if actor == "TIDE-N03" else
                              "TIDE-N04 원화 검수" if actor == "TIDE-N04" else
                              "NAIL-N01 원화 검수" if actor == "NAIL-N01" else
                              "NAIL-N02 원화 검수" if actor == "NAIL-N02" else
                              "NAIL-N03 원화 검수" if actor == "NAIL-N03" else
                              "NAIL-N04 원화 검수" if actor == "NAIL-N04" else
                              roster[index + 1] if index + 1 < len(roster) else "hero")
                (directory / "README.md").write_text(describe(actor, next_actor, record, metadata, completed))
                clip_preview(previews / f"{actor}.gif", reg.sequence)
                shutil.copyfile(previews / f"{actor}.gif", directory / "playback.gif")
                package_actor(directory, output_zip, actor)
            idle = reg.cels[0]
        idle_frames[actor] = idle
        status.append({"actor": actor, "tier": grade,
                       "design_present": entry["status"]["designed"] if entry else True,
                       "art_ready": not record["pending_rows"] and not record["pending_layers"],
                       "zip": f"actors/{actor}.zip", "gif": f"playback/{actor}.gif", **record})
    (output / "coverage.json").write_text(json.dumps(status, ensure_ascii=False, indent=2) + "\n")
    lines = [
        "# 85종 모션 제작 현황", "",
        f"설계 {sum(row['design_present'] for row in status)} / 85 · "
        f"원화와 필수 레이어 제작 {sum(row['art_ready'] for row in status)} / 85 · "
        f"독립 원화 검수 {completed} / 85 · "
        f"플레이 적용 {sum(row['playable_applied'] for row in status)} / 85", "",
        "| 개체 | 설계 | 동작 등록 / 요구 | 원화 셀 | 필수 원화·분리 | 몸·가동부·무기 세트 | 투사체 | 독립 검수 | 플레이 적용 |",
        "| --- | --- | ---: | ---: | --- | ---: | ---: | --- | --- |",
    ]
    for record in status:
        produced = len(record["registered"])
        expected = produced + len(record["pending_rows"])
        name = record["actor"]
        design = "있음" if record["design_present"] else "대기"
        art = "완료" if record["art_ready"] else "진행 중"
        review = "통과" if record["visual_passed"] else "대기"
        applied = "적용" if record["playable_applied"] else "대기"
        lines.append(f"| [{name}](actors/{name}.zip) | {design} | {produced} / {expected} | "
                     f"{record['cels']} | {art} | {record['split_layers']} | {record['projectile_layers']} | "
                     f"{review} | {applied} |")
    (output / "COVERAGE.ko.md").write_text("\n".join(lines) + "\n")
    grid = [list(PARTY)] + [[entry["id"] for entry in entries if entry["family"] == family] for family in FAMILIES]
    lineup = Image.new("RGB", (8 * CELL, len(grid) * (CELL + 15)), (31, 41, 50))
    draw = ImageDraw.Draw(lineup)
    for y, group in enumerate(grid):
        for x, actor in enumerate(group):
            sprite = idle_frames[actor]
            px, py = x * CELL, y * (CELL + 15)
            lineup.paste(sprite, (px, py), sprite)
            draw.text((px + 8, py + CELL + 1), actor, fill="white")
    lineup.save(output / "roster-lineup.png", optimize=True)
    with ZipFile(output / "motion-v2-all-85-review.zip", "w", compression=ZIP_DEFLATED, compresslevel=6) as bundle:
        for row in status:
            bundle.write(output / row["zip"], row["zip"])
        for file in ("COVERAGE.ko.md", "coverage.json", "roster-lineup.png"):
            bundle.write(output / file, file)
        assert bundle.testzip() is None
    print(f"{len(status)} actor ZIPs, {sum(record['cels'] for record in status)} existing cels")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    main(parser.parse_args().output)
