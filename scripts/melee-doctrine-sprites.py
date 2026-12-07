"""Register each new doctrine cel to the existing fighter's palette and floor.

Raw sheets can be read from the ImageGen output directory. The published WebP files
and manifest suffice for playing the game and can be checked without those sheets.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'assets' / 'melee'
OUT = ART / 'doctrines'
CELL = 160
PIVOT = (80, 144)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def approved_palette(fighter):
    path = ART / ('v1/hero.png' if fighter == 'hero' else f'fighters-v1/{fighter}/idle.png')
    cell = Image.open(path).convert('RGBA').crop((0, 0, CELL, CELL))
    palette = sorted({rgb[:3] for _, rgb in cell.getcolors(CELL * CELL) if rgb[3] == 255})
    return np.asarray(palette), path


def extract(row, column, ground, scale, palette):
    width = row.width
    left = column * width // 4
    right = (column + 1) * width // 4
    # A fully extended lance can extend across the nominal grid line. Select the
    # connected sprite at the middle of this cell and retain its full weapon.
    safety = 13
    crop_left = max(0, left - safety)
    source = row.crop((crop_left, 0, min(width, right + safety), row.height)).convert('RGB')
    pixels = np.asarray(source).astype('int16')
    r, g, b = pixels.transpose(2, 0, 1)
    chroma = (g > r + 22) & (g > b + 19)
    labels, _ = ndimage.label(~chroma, structure=np.ones((3, 3)))
    center = (left + right) // 2 - crop_left
    counts = np.bincount(labels[:, center - 70:center + 70].ravel())
    counts[0] = 0
    main = labels == counts.argmax()
    # Preserve thin separated parts adjacent to the outline, and leave background fragments behind.
    mask = main | (~chroma & ndimage.binary_dilation(main, iterations=3))
    yy, xx = np.nonzero(mask)
    x0, x1, y0, y1 = xx.min(), xx.max() + 1, yy.min(), yy.max() + 1
    zipped = np.dstack((pixels, mask * 255)).astype('uint8')
    tile = Image.fromarray(zipped).crop((x0, y0, x1, y1))
    tile = tile.resize((round(tile.width * scale), round(tile.height * scale)), Image.Resampling.NEAREST)
    values = np.asarray(tile).copy()
    visible = values[:, :, 3] > 0
    indices = cKDTree(palette).query(values[visible, :3])[1]
    values[visible, :3] = palette[indices]
    values[~visible] = 0
    root = left + 215 - crop_left
    x = max(2, min(CELL - 2 - tile.width, PIVOT[0] + round((x0 - root) * scale)))
    y = PIVOT[1] + round((y0 - ground) * scale)
    assert x + tile.width < CELL and 0 <= y < CELL - tile.height, (x, y, tile.size)
    result = Image.new('RGBA', (CELL, CELL))
    result.paste(Image.fromarray(values), (x, y))
    return result


def build(source_dir, sources):
    manifest = {}
    for fighter, config in sources.items():
        source_path = source_dir / f"exec-{config['source']}.png"
        source = Image.open(source_path)
        palette, palette_path = approved_palette(fighter)
        atlas = Image.new('RGBA', (4 * CELL, len(config['moves']) * CELL))
        moves = {}
        for row_index, (kind, move) in enumerate(config['moves'].items()):
            source_row = move['row']
            row = source.crop((0, source_row * source.height // 2, source.width, (source_row + 1) * source.height // 2))
            frames = []
            for column in range(4):
                tile = extract(row, column, config['ground'][source_row], config['scale'], palette)
                point = (column * CELL, row_index * CELL)
                atlas.paste(tile, point)
                frame = {'at': point, 'bounds': tile.getbbox()}
                if column == move['active']:
                    positions = np.argwhere(np.asarray(tile)[:, :, 3] > 0)[:, ::-1]
                    index = np.argmin(np.sum((positions - move['contact']) ** 2, axis=1))
                    contact = positions[index]
                    assert np.linalg.norm(contact - move['contact']) <= 8, (kind, contact)
                    frame['contact'] = contact.tolist()
                frames.append(frame)
            moves[kind] = {'active': move['active'], 'frames': frames}
            if 'seconds' in move:
                assert len(move['seconds']) == len(frames)
                for frame, seconds in zip(frames, move['seconds']):
                    frame['seconds'] = seconds
        atlas_path = OUT / f'{fighter}.webp'
        atlas.save(atlas_path, lossless=True, quality=95, method=6)
        manifest[fighter] = {
            'cell': CELL, 'pivot': PIVOT, 'source': source_path.name, 'sourceSha256': digest(source_path),
            'palette': str(palette_path.relative_to(ROOT)), 'paletteSha256': digest(palette_path),
            'atlasSha256': digest(atlas_path), 'moves': moves,
        }
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')


def check():
    data = json.loads((OUT / 'manifest.json').read_text())
    assert set(data) == {'hero', 'karna', 'sera', 'ines', 'liv'}
    for fighter, entry in data.items():
        palette, base = approved_palette(fighter)
        palette = {tuple(rgb) for rgb in palette}
        atlas_path = OUT / f'{fighter}.webp'
        assert digest(base) == entry['paletteSha256'] and digest(atlas_path) == entry['atlasSha256']
        atlas = Image.open(atlas_path).convert('RGBA')
        assert atlas.size == (4 * CELL, len(entry['moves']) * CELL)
        assert entry['cell'] == CELL and entry['pivot'] == list(PIVOT)
        for move in entry['moves'].values():
            assert len(move['frames']) == 4
            signatures = set()
            assert 'contact' in move['frames'][move['active']]
            for frame in move['frames']:
                x, y = frame['at']
                tile = atlas.crop((x, y, x + CELL, y + CELL))
                box = tile.getbbox()
                assert box == tuple(frame['bounds']) and 0 < box[0] < box[2] < CELL and 0 < box[1] < box[3] < CELL
                assert CELL - 22 <= box[3] <= CELL - 7
                assert all(a == 0 or (a == 255 and (r, g, b) in palette) for _, (r, g, b, a) in tile.getcolors(CELL * CELL))
                if 'contact' in frame:
                    assert tile.getpixel(tuple(frame['contact']))[3] == 255
                signatures.add(hashlib.sha256(tile.tobytes()).hexdigest())
            assert len(signatures) == 4
    total = sum(len(info['moves']) for info in data.values())
    print(f"{total} moves, {total * 4} original cels checked")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources', type=Path)
    parser.add_argument('--pack', choices=('doctrines', 'masteries'), default='doctrines')
    args = parser.parse_args()
    OUT = ART / args.pack
    if args.sources:
        build(args.sources, json.loads((OUT / 'source.json').read_text()))
    check()
