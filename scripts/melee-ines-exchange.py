#!/usr/bin/env python3
"""Draw editable Ines exchange poses on the native grid, keeping the original atlas cells intact.

The rig points are hand-placed on the approved middle, low and right wards. The per-cel poses in
poses.json move the hips, shoulders, elbows and both weapon hands independently. Nearest sampling
keeps the original body palette. The two blades are drawn separately at the posed wrists.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, label
from scipy.spatial import Delaunay


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "assets/melee/ines-exchange"
ORIGINAL = ROOT / "assets/melee/fighters-wards-v1/ines.png"
CELL = 160
PIVOT = [80, 144]
GUT, LEFT_ELBOW, LEFT_HAND, RIGHT_ELBOW, RIGHT_HAND = 10, 5, 6, 8, 9
SCREEN = np.array([[0, 0], [159, 0], [159, 159], [0, 159], [0, 80], [159, 80], [80, 159], [80, 0]])
PIXELS = np.stack(np.meshgrid(np.arange(CELL), np.arange(CELL)), axis=-1).reshape(-1, 2)


def without_steel(image, key):
    """Recover the visible edges of the torso while the old blades are lifted off the ward."""
    mask_image = Image.new("1", image.size)
    draw = ImageDraw.Draw(mask_image)
    for points in key["masks"]:
        draw.polygon([tuple(p) for p in points], fill=1)
    mask = np.asarray(mask_image)
    body = np.array(image)
    distance, source = distance_transform_edt(mask, return_indices=True)
    x0, y0, x1, y1 = key["chest"]
    yy, xx = np.indices(mask.shape)
    backed = mask & (distance <= 4) & (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)
    body[mask] = 0
    body[backed] = body[source[0][backed], source[1][backed]]
    return body


def sample(key, triangles, weights, mesh):
    """Look up source pixels in the corresponding triangle, without antialiasing."""
    xy = np.rint(np.sum(mesh[triangles] * weights[..., None], axis=1)).astype(int)
    xy = np.clip(xy, 0, CELL - 1)
    return key["body_pixels"][xy[:, 1], xy[:, 0]]


def dagger(image, hand, angle, rear):
    """A steel + dark rim dirk bending away from the wrist with a firm visible grip."""
    hand = np.asarray(hand)
    direction = np.radians(angle)
    axis = np.array([np.cos(direction), np.sin(direction)])
    # Only the angle changes between frames. Keep the same short steel on each hand.
    length = 25 if rear else 26
    # A handed difference in the edge keeps the two knives legible as different objects.
    normal = np.array([-axis[1], axis[0]]) * (-1 if rear else 1)

    def point(distance, breadth):
        return tuple(np.rint(hand + axis * distance + normal * breadth).astype(int))

    def polygon(points, color):
        draw.polygon([point(*p) for p in points], fill=color)

    draw = ImageDraw.Draw(image)
    rim = "#1b0d10"
    polygon([(1, -1), (6, -3), (length * .66, -3), (length - 4, -2), (length + 1, 1),
             (length - 5, 3), (length * .57, 3), (6, 2)], rim)
    polygon([(5, -1), (length * .66, -2), (length - 3, -1), (length, 1),
             (length - 6, 2), (8, 1)], "#baaeb0" if rear else "#ded8d7")
    draw.line([point(7, 0), point(length * .65, 1), point(length - 2, 1)], fill="#f4f3f0", width=1)
    draw.line([point(4, -3), point(4, 3)], fill=rim, width=2)
    draw.line([point(4, -2), point(4, 2)], fill="#deb189", width=1)
    return [int(x) for x in point(length, 1)]


def render(first, last, frame):
    t = frame["at"]
    a, b = np.asarray(first["body"]), np.asarray(last["body"])
    body = (a * (1 - t) + b * t).astype(float)
    body[[0, 1, 2, 3, 4, 7]] += frame["torso"]
    body[[10, 11, 12, 19]] += frame["hip"]
    body[[13, 14]] += np.asarray(frame["hip"]) * [.52, .56]
    body[[15, 16]] += np.asarray(frame["hip"]) * [.2, .2]
    body[[LEFT_ELBOW, RIGHT_ELBOW]] += frame["elbows"]
    body[[LEFT_HAND, RIGHT_HAND]] += frame["hands"]
    step = np.asarray(frame.get("step", [0, 0]))
    body[[16, 18, 20]] += step * [[.6, .5], [1, 1], [1, 1]]
    mesh = np.vstack([body, SCREEN])
    d = Delaunay(mesh)
    face = d.find_simplex(PIXELS)
    transforms = d.transform[face]
    barycentric = np.einsum("ijk,ik->ij", transforms[:, :2], PIXELS - transforms[:, 2])
    weights = np.column_stack([barycentric, 1 - barycentric.sum(axis=1)])
    triangles = d.simplices[face]
    chosen, alternate = (first, last) if t <= .55 else (last, first)
    pixels = sample(chosen, triangles, weights, np.vstack([chosen["body"], SCREEN]))
    both = sample(alternate, triangles, weights, np.vstack([alternate["body"], SCREEN]))
    # A tiny hole can appear where adjacent paths triangulate the mouth of a cut-out. Restore only
    # enclosed holes. The outside contour keeps its exact per-frame silhouette and a hard pixel edge.
    alpha = pixels[:, 3].reshape(CELL, CELL) > 0
    enclosed = np.zeros_like(alpha)
    enclosed[1:-1, 1:-1] = alpha[:-2, 1:-1] & alpha[2:, 1:-1] & alpha[1:-1, :-2] & alpha[1:-1, 2:]
    fill = (enclosed & ~alpha).reshape(-1)
    pixels[fill] = both[fill]
    body_pixels = pixels.reshape(CELL, CELL, 4)
    islands, _ = label(body_pixels[:, :, 3] > 0, structure=np.ones((3, 3)))
    sizes = np.bincount(islands.ravel())
    sizes[0] = 0
    body_pixels[islands != sizes.argmax()] = 0
    # Round the soles to the same stage floor as the retained native ward cels.
    body_pixels[PIVOT[1] + 1:] = 0
    image = Image.fromarray(body_pixels)
    daggers = []
    for hand_index, angle in zip([LEFT_HAND, RIGHT_HAND], frame["angles"]):
        hand = np.rint(body[hand_index]).astype(int).tolist()
        end = dagger(image, hand, angle, rear=hand_index == LEFT_HAND)
        daggers.append({"grip": hand, "tip": end})
    # Track the visible body in each exchange cel, including the head used by the fight HUD.
    head, shoulder, hip, knee_near, knee_far = body[[1, 2, GUT, 13, 14]]
    sockets = []
    for joint, spread, sx, sy in ((head, 12, 9, 11), ((shoulder + hip) / 2, 20, 10, 12),
                                  ((knee_near + knee_far) / 2, 24, 11, 13)):
        sockets.extend([[round(joint[0] + off), round(joint[1]), sx, sy] for off in (-spread, 0, spread)])
    return image, sockets, daggers


def build(out):
    source = Image.open(ORIGINAL).convert("RGBA")
    data = json.loads((ART / "poses.json").read_text())
    frames, sockets, blades, bbox, clips, contacts = [], [], [], [], {}, {}
    for key in data["keys"].values():
        x, y = key["cel"]
        key["body_pixels"] = without_steel(source.crop((x, y, x + CELL, y + CELL)), key)

    for name, move in data["moves"].items():
        first, last = (data["keys"][move[key]] for key in ("from", "to"))
        indices = []
        for pose in move["frames"]:
            image, points, daggers = render(first, last, pose)
            if "contactHand" in pose:
                blade = daggers[pose["contactHand"]]
                contacts[str(len(frames))] = [round(a + (b - a) * .72) for a, b in zip(blade["grip"], blade["tip"])]
            indices.append(len(frames))
            frames.append(image)
            sockets.append(points)
            bbox.append(list(image.getbbox()))
            blades.append(daggers)
        clips[name] = indices

    # Keep all existing coordinates and place overflow in columns beside the first atlas,
    # so the height stays within a 2048-pixel mobile WebGL texture.
    sheet_height = 1920
    slots = [(x, y) for y in range(source.height, sheet_height, CELL) for x in range(0, source.width, CELL)]
    locations = [list(slots[i]) if i < len(slots) else [
        source.width + ((i - len(slots)) // (sheet_height // CELL)) * CELL,
        ((i - len(slots)) % (sheet_height // CELL)) * CELL,
    ] for i in range(len(frames))]
    width = max(source.width, max(x + CELL for x, _ in locations))
    atlas = Image.new("RGBA", (width, sheet_height))
    atlas.paste(source, (0, 0))
    for location, image in zip(locations, frames):
        atlas.paste(image, tuple(location))
    manifest = {"cell": CELL, "pivot": PIVOT, "row": {"frames": locations, "ms": [70] * len(locations), "loop": False},
                "bbox": bbox, "sockets": sockets, "blades": blades, "clips": clips, "contacts": contacts}
    out.mkdir(parents=True, exist_ok=True)
    atlas.save(out / "ines.webp", lossless=True, method=6, exact=True)
    (out / "ines.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=ART)
    build(parser.parse_args().out)
