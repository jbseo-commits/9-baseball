#!/usr/bin/env python3
"""Build the shield trooper's release poses from native 160px raster art and keyed poses."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/melee/enemy-roster/production/ASH-E02'
OUTPUT = ROOT / 'assets/melee/ash-shield-burst'

# Bronze hardware and firing colors sampled from the source atlas.
INK = (33, 26, 35)
SHADOW = (63, 48, 54)
WOOD = (107, 77, 64)
BRONZE = (146, 110, 89)
BRIGHT = (204, 160, 118)
DARK_FIRE = (152, 82, 61)
HOT = (228, 155, 94)
CORE = (255, 212, 154)
PORTS = ((49, 109), (74, 110), (97, 109))


def interpolate(value, keys):
    for (left, start), (right, end) in zip(keys, keys[1:]):
        if value <= right:
            return start + (end - start) * (value - left) / (right - left)
    return keys[-1][1]


def chamber(sprite, port, fires):
    """Draw the shutter and the projecting channel at the native pixel size."""
    x, y = PORTS[port]
    pen = ImageDraw.Draw(sprite)

    def vertices(points):
        return [(x + dx, y + dy) for dx, dy in points]

    reach = (13, 11, 9)[port] if fires else 5
    pen.polygon(vertices([(-2, -7), (3, -6), (7, -2), (6, 4), (2, 7), (-4, 6), (-8, 2), (-8, -3)]), fill=INK)
    pen.polygon(vertices([(-4, -5), (0, -5), (4, -2), (4, 3), (1, 5), (-4, 4), (-6, 1), (-6, -2)]), fill=BRONZE)
    pen.polygon(vertices([(-4, -3), (0, -4), (3, -1), (2, 3), (-2, 4), (-5, 1)]), fill=INK)
    pen.polygon(vertices([(-reach, -3), (-3, -4), (1, -1), (0, 3), (-reach, 3), (-reach - 2, 1), (-reach - 2, -1)]), fill=INK)
    pen.polygon(vertices([(-reach, -2), (-4, -3), (0, -1), (-1, 2), (-reach, 2), (-reach - 1, 0)]), fill=WOOD)
    pen.line(vertices([(-reach, -2), (-5, -2), (-3, -1)]), fill=BRIGHT)
    pen.line(vertices([(-reach, 2), (-5, 2), (-3, 1)]), fill=SHADOW)
    pen.rectangle((x - reach - 1, y - 1, x - reach + 1, y + 1), fill=DARK_FIRE if fires else SHADOW)
    if fires:
        pen.line(vertices([(-reach - 2, 0), (-reach + 3, 0)]), fill=HOT)
        pen.point((x - reach - 2, y), fill=CORE)
    return x - reach - 2, y


def pose(sprite, key, contact):
    socket = chamber(sprite, key['port'], key.get('fires', False)) if 'port' in key else None
    head, shield, hips = (key[part] for part in ('head', 'shield', 'hips'))
    bands = [(0, head), (45, head), (72, shield), (112, shield), (130, hips), (143, (0, 0))]
    dys = [(y, dy) for y, (_, dy) in bands]
    dxs = [(y, dx) for y, (dx, _) in bands]
    spread = key['spread']

    def x_at(x, y):
        # Push the two boots apart, keeping the shared ground line fixed.
        width = 1 + spread / 40 * max(0, (y - 116) / 27)
        return 80 + (x - 80) * width + interpolate(y, dxs)

    def move(point):
        x, y = point
        return [round(x_at(x, y)), round(y + interpolate(y, dys))]

    # Inverse map one nearest-neighbor sample per pixel to keep hard alpha and the palette.
    warped_y = [(y + dy, y) for y, dy in dys]
    frame = Image.new('RGBA', (160, 160))
    original = sprite.load()
    pixels = frame.load()
    for y in range(160):
        sy = interpolate(y, warped_y) if y <= 143 else y
        width = (x_at(120, sy) - x_at(80, sy)) / 40
        origin = x_at(0, sy)
        for x in range(160):
            sx = round((x - origin) / width)
            if 0 <= sx < 160:
                pixels[x, y] = original[sx, round(sy)]
    metadata = {'bbox': list(frame.getbbox()), 'foot': [80, 144], 'contact': move(contact)}
    if key.get('fires'):
        metadata['release'] = move(socket)
    return frame, metadata


def build():
    manifest = json.loads((SOURCE / 'manifest.json').read_text())
    atlas = Image.open(SOURCE / 'atlas.webp').convert('RGBA')
    atlas_hash = hashlib.sha256((SOURCE / 'atlas.webp').read_bytes()).hexdigest()
    keys = json.loads((OUTPUT / 'poses.json').read_text())
    source_frames = {frame['index']: frame for clip in manifest['animations'].values() for frame in clip}
    packed = Image.new('RGBA', (960, 800))
    packed.paste(atlas)
    index = 18
    for clip, poses in keys.items():
        manifest['animations'][clip] = []
        for key in poses:
            source = source_frames[key['source']]
            x, y, w, h = source['rect']
            cel, meta = pose(atlas.crop((x, y, x + w, y + h)), key, source['contact'])
            rect = [(index % 6) * 160, (index // 6) * 160, 160, 160]
            packed.paste(cel, tuple(rect[:2]))
            manifest['animations'][clip].append(dict(meta, rect=rect, index=index, ms=key['ms']))
            index += 1
    path = OUTPUT / 'atlas.webp'
    packed.save(path, lossless=True, method=6)
    manifest.update(atlas=path.name, atlasSize=list(packed.size),
                    atlasSha256=hashlib.sha256(path.read_bytes()).hexdigest())
    manifest.pop('gif', None)
    manifest['source'] = {'atlas': str((SOURCE / 'atlas.webp').relative_to(ROOT)), 'atlasSha256': atlas_hash,
                          'poses': 'poses.json', 'generator': 'scripts/melee-ash-shield-burst.py', 'externalArtFiles': []}
    manifest['patterns'][0]['choreography'] = 'shieldBurst'
    (OUTPUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    build()
