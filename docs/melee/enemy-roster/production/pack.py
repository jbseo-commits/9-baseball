"""Register independent, hand-specified poses from generated pixel-art source sheets."""
import argparse
import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageColor
from sprite_gen.frames.extract import connected_components, component_group_image, grid_snap_downscale

ROOT = Path(__file__).resolve().parent
CELL = 160
PIVOT = [80, 144]
REVISION = '42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4'


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def quantize(figure, palette, cache):
    pixels = figure.load()
    left, top, right, bottom = figure.getbbox()
    for y in range(top, bottom):
        for x in range(left, right):
            r, g, b, alpha = pixels[x, y]
            if not alpha:
                continue
            color = (r,g,b)
            if color not in cache:
                cache[color] = min(palette, key=lambda p: 2*(p[0]-r)**2 + 4*(p[1]-g)**2 + 3*(p[2]-b)**2) + (255,)
            pixels[x, y] = cache[color]
    return figure


def read_poses(path, spec, palette, cache):
    with Image.open(path) as original:
        source = original.convert('RGBA')
    source.putalpha(source.getchannel('A').point(lambda alpha: 255 if alpha >= 128 else 0))
    rows, columns = spec['grid']
    count = rows*columns
    parts = sorted([region for region in connected_components(source) if region['area'] >= spec.get('minArea', 8000)],
                   key=lambda part: (part['bbox'][3], part['center_x']))
    if len(parts) != count or len(spec['registration']) != count:
        raise ValueError(f'{path}: expected {count} full poses and registrations, found {len(parts)} and {len(spec["registration"])}')
    parts = [part for row in range(rows) for part in sorted(parts[row*columns:(row+1)*columns], key=lambda part: part['center_x'])]
    for index, (part, (raw_x, x, bottom)) in enumerate(zip(parts, spec['registration'], strict=True), 1):
        pitch = spec['pixelPitch']
        raw = component_group_image(source, [part], padding=4)
        figure = grid_snap_downscale(raw, pitch, detail_bias=False)
        bounds = figure.getbbox()
        x -= round((raw_x - part['bbox'][0] + 4) / pitch)
        y = bottom - bounds[3]
        safe = (x+bounds[0], y+bounds[1], x+bounds[2], y+bounds[3])
        if not (5 <= safe[0] < safe[2] <= 155 and 5 <= safe[1] < safe[3] <= 146):
            raise ValueError(f'{path} frame {index}: unsafe frame boundary {safe}')
        canvas = Image.new('RGBA', (CELL, CELL))
        canvas.paste(quantize(figure, palette, cache), (x,y))
        yield canvas


def write_atlas(atlas, path):
    colors = sorted(color for _, color in atlas.getcolors(atlas.width*atlas.height))
    index = {color: position for position, color in enumerate(colors)}
    pixels = atlas.get_flattened_data()
    png = Image.frombytes('P', atlas.size, bytes(index[pixel] for pixel in pixels))
    png.putpalette([component for color in colors for component in color[:3]])
    png.save(path, transparency=bytes(color[3] for color in colors), optimize=True)
    with Image.open(path) as saved:
        if saved.convert('RGBA').tobytes() != atlas.tobytes():
            raise ValueError(f'{path}: indexed PNG changed a source pixel')


def build(enemy_id, source_dir):
    directory = ROOT/enemy_id
    spec_path = directory/'art.json'
    spec = read(spec_path)
    base_path = ROOT.parent/spec['originalManifest']
    base = read(base_path)
    states = spec['states']
    if base['id'] != enemy_id or set(states) != set(base['animations']):
        raise ValueError(f'{enemy_id}: pose declarations differ from the original state contract')
    palette = list(dict.fromkeys(ImageColor.getrgb('#'+color) for color in spec['palette']))
    if not 1 <= len(palette) <= 48:
        raise ValueError(f'{enemy_id}: choose 1–48 colors')
    cache = {}
    sheets = {}
    upstream = {}
    for name, sheet in spec['sheets'].items():
        original = source_dir/sheet['file']
        actual = digest(original)
        if sheet['sha256'] != actual:
            raise ValueError(f'{enemy_id}: original source changed {name}')
        sheets[name] = list(read_poses(original, sheet, palette, cache))
        upstream[name] = {'path':sheet['file'], 'sha256':actual}
    columns = 6
    count = sum(len(poses) for poses in states.values())
    atlas = Image.new('RGBA', (columns*CELL, math.ceil(count/columns)*CELL))
    packed = {}
    index = 0
    for name, poses in states.items():
        originals = base['animations'][name]
        if sum(p['ms'] for p in poses) != sum(p['ms'] for p in originals):
            raise ValueError(f'{enemy_id} {name}: changed state duration')
        old_releases = [sum(f['ms'] for f in originals[:i]) for i, f in enumerate(originals) if 'release' in f]
        new_releases = [sum(f['ms'] for f in poses[:i]) for i, f in enumerate(poses) if 'release' in f]
        if old_releases != new_releases:
            raise ValueError(f'{enemy_id} {name}: changed release event timing')
        frames = []
        hashes = set()
        for pose in poses:
            sheet, source_index = pose['pose']
            figure = sheets[sheet][source_index-1]
            hashes.add(hashlib.sha256(figure.tobytes()).digest())
            x, y = index % columns * CELL, index // columns * CELL
            atlas.paste(figure, (x,y))
            index += 1
            frame = dict(index=index-1, rect=[x,y,CELL,CELL], ms=pose['ms'], foot=PIVOT, bbox=figure.getbbox())
            if pose['ms'] < 60 or pose['ms'] % 10:
                raise ValueError(f'{enemy_id} {name}: invalid frame time')
            for socket in ('contact','release','tether'):
                if socket in pose:
                    u, v = pose[socket]
                    if not (5 <= u <= 155 and 5 <= v <= 146):
                        raise ValueError(f'{enemy_id} {name}: {socket} outside cell')
                    frame[socket] = [u,v]
            if not figure.getpixel(tuple(frame['contact']))[3]:
                raise ValueError(f'{enemy_id} {name}: contact socket is outside its figure ({frame["contact"]})')
            frames.append(frame)
        if len(hashes) < 2:
            raise ValueError(f'{enemy_id} {name}: requires two independently drawn poses')
        packed[name] = frames
    atlas_path = directory/'atlas.png'
    write_atlas(atlas, atlas_path)
    if atlas_path.stat().st_size > 384*1024:
        raise ValueError(f'{enemy_id}: atlas size budget exceeded')
    manifest = {**base, 'status':'art-review-candidate', 'animations':packed, 'atlasSize':atlas.size,
                'pivot':PIVOT, 'atlasSha256':digest(atlas_path),
                'opaquePaletteSize':len({rgba for _, rgba in atlas.getcolors(atlas.width*atlas.height) if rgba[3]}),
                'source':{'type':'independent-pixel-art-poses', 'generator':'ImageGen', 'sheets':upstream,
                          'registration':'art.json', 'registrationSha256':digest(spec_path),
                          'packerSha256':digest(Path(__file__)), 'spriteGenRevision':REVISION,
                          'baselineManifestSha256':digest(base_path), 'externalArtFiles':[]}}
    min_x = min(frame['bbox'][0] for name in packed if name.startswith('tell') for frame in packed[name])
    manifest['combat'] = {**base.get('combat', {}), 'closeClearance':max(0,round((80-min_x)*1.25-53))}
    (directory/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, separators=(',',':'))+'\n')
    print(enemy_id, count, atlas_path.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources', type=Path, required=True)
    parser.add_argument('ids', nargs='+')
    args = parser.parse_args()
    for enemy_id in args.ids:
        build(enemy_id, args.sources)
