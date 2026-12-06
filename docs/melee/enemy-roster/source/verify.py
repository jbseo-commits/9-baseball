"""Fail fast on incomplete designs, broken animation contracts or bloated batch media."""
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = {'idle', 'tell', 'release', 'recover', 'hurt', 'defeat'}
BOSS = {'transition', 'phase2Idle', 'tell2', 'release2', 'recover2'}
BATCH = {'BELL-B01', 'KITE-E01', 'REEL-E01', 'KILN-N01', 'SCRIPT-N01', 'GLASS-N01'}
TIERS = {'boss': 10, 'elite': 30, 'normal': 40}


def check(predicate, detail):
    if not predicate:
        raise ValueError(detail)


def read(path):
    return json.loads(path.read_text())


def roster():
    entries = read(ROOT / 'roster.json')['enemies']
    ids = [e['id'] for e in entries]
    check(len(ids) == len(set(ids)) == 80, 'Expected 80 unique IDs')
    check(Counter(e['tier'] for e in entries) == TIERS, 'Expected 10 / 30 / 40')
    check(len(set(e['family'] for e in entries)) == 10, 'Expected 10 families')
    check(len(set(e['silhouette'] for e in entries)) == 80, 'Repeated silhouettes')
    check(len(set(e['attackPattern'] for e in entries)) == 80, 'Repeated attacks')
    check(Counter(e['tier'] for e in entries if e['batch'] == 1) ==
          {'boss': 1, 'elite': 2, 'normal': 3}, 'Batch allocation')
    check({e['id'] for e in entries if e['batch'] == 1} == BATCH, 'Incorrect batch IDs')
    check({e['id'] for e in entries if e['batch'] == 1 and e['status']['spriteProduced']} == BATCH,
          'Representative batch produced state mismatch')
    check(not any(e['status']['playableApplied'] for e in entries), 'This branch contains no gameplay registrations')
    for e in entries:
        name = e['id']
        check(re.fullmatch(r'[A-Z]+-[BEN]\d{2}', name) and name.split('-')[0] == e['family'], name)
        check(name.split('-')[1][0].lower() == e['tier'][0], f'{name}: wrong tier prefix')
        check(all(e[key] for key in ('zone','name','size','silhouette','medium','tell','counterplay','signaturePose','source')),
              f'{name}: incomplete entry')
        check(e['targetZones'] and set(e['targetZones']) <= set(range(9)), f'{name}: target')
        check(set(e['threatByDistance']) == {'far','mid','close'} and all(e['threatByDistance'].values()),
              f'{name}: distance keys')
        if e['tier'] == 'normal':
            check(len(e['targetZones']) == 1, f'{name}: expected one lesson')
    for family in {e['family'] for e in entries}:
        check(Counter(e['tier'] for e in entries if e['family'] == family) ==
              {'boss': 1, 'elite': 3, 'normal': 4}, f'{family}: tier distribution')
    return {e['id']: e for e in entries if e['batch'] == 1}


def pack(entry, report):
    name = entry['id']
    directory = ROOT / 'batch-01' / name
    manifest = read(directory / 'manifest.json')
    check(manifest['id'] == name and manifest['facing'] == 'left', name)
    check((directory / manifest['source']['path']).is_file(), f'{name}: original art source missing')
    for filename in ('actors.py', 'draw.py'):
        source = (ROOT / 'source' / filename).read_bytes()
        check(hashlib.sha256(source).hexdigest() == manifest['source']['sha256'][filename],
              f'{name}: drawing source differs from manifest')
    check(manifest['cell'] == [160, 160] and manifest['pivot'] == [80, 144], f'{name}: stage contract')
    states = set(manifest['animations'])
    check(states == REQUIRED | (BOSS if entry['tier'] == 'boss' else set()), f'{name}: missing states')
    check({s for s,v in manifest['loop'].items() if v} ==
          {'idle'} | ({'phase2Idle'} if entry['tier'] == 'boss' else set()), f'{name}: loop contract')
    check(states <= set(report['states']), f'{name}: animations absent from recorded browser playback')
    with Image.open(directory / manifest['atlas']) as atlas:
        check(atlas.mode == 'RGBA' and list(atlas.size) == manifest['atlasSize'], f'{name}: atlas mode or dimensions')
        colors = {rgba for _, rgba in atlas.getcolors(atlas.width * atlas.height) if rgba[3]}
        check(len(colors) == manifest['opaquePaletteSize'] <= 48, f'{name}: palette exceeds 48 colors')
        leftovers = atlas.getchannel('A').copy()
        rects, indices = set(), set()
        rows = manifest['animations']
        for action, frames in rows.items():
            unique = set()
            for frame in frames:
                x, y, width, height = frame['rect']
                index = frame['index']
                check(index not in indices and (x, y) not in rects, f'{name}: repeated atlas cell')
                indices.add(index)
                rects.add((x, y))
                check(x % 160 == y % 160 == 0 and width == height == 160 and 0 <= x <= atlas.width - width
                      and 0 <= y <= atlas.height - height, f'{name}: invalid frame rectangle')
                check(frame['ms'] >= 60 and frame['ms'] % 10 == 0, f'{name}: invalid frame timing')
                check(frame['foot'] == manifest['pivot'], f'{name}: variable foot anchor')
                sockets = [frame['contact']]
                if 'release' in frame:
                    sockets.append(frame['release'])
                for point in sockets:
                    check(all(0 <= n < 160 for n in point), f'{name}: socket outside cell')
                cell = atlas.crop((x, y, x+width, y+height))
                alpha = cell.getchannel('A')
                box = alpha.getbbox()
                check(box and list(box) == frame['bbox'] and box[0] >= 6 and box[1] >= 6
                      and box[2] <= 154 and box[3] <= 146, f'{name}: frame outside safe area {index} {box}')
                histogram = alpha.histogram()
                check(histogram[0] and histogram[255] and not sum(histogram[1:255]),
                      f'{name}: non-binary alpha')
                unique.add(hashlib.sha256(cell.tobytes()).digest())
                leftovers.paste(0, (x, y, x+width, y+height))
            check(len(unique) >= 2, f'{name}: static action {action}')
        check(leftovers.getbbox() is None, f'{name}: stray pixels outside packed frames')
        check(indices == set(range(len(indices))), f'{name}: missing frame index')
    check(set(z for p in manifest['patterns'] for z in p['zones']) == set(entry['targetZones']),
          f'{name}: design contact zones differ from demo')
    for pattern in manifest['patterns']:
        check(pattern['tell'] in states and pattern['recovery'] in states and
              sum('release' in frame for frame in rows[pattern['release']]) == 1, f'{name}: release marker')
    check(set(report['screens']) ==
          {'mobile-far-tell','mobile-close-tell','mobile-guard','mobile-hit','small-landscape','portrait','desktop'},
          f'{name}: browser screen coverage')
    with Image.open(directory / manifest['gif']) as gif:
        check(gif.size == (844, 390) and gif.n_frames >= len(indices) and gif.info['loop'] == 0,
              f'{name}: incomplete mobile GIF')
    atlas_bytes = (directory / manifest['atlas']).stat().st_size
    gif_bytes = (directory / manifest['gif']).stat().st_size
    check(atlas_bytes < 120 * 1024 and gif_bytes < 2400 * 1024, f'{name}: oversized atlas/GIF')
    return len(indices), atlas_bytes, gif_bytes


def main():
    report = read(ROOT / 'batch-01' / 'browser-checks.json')
    check({p.name for p in (ROOT / 'batch-01').iterdir() if p.is_dir()} == BATCH, 'Unexpected production files')
    result = {name: pack(entry, report[name]) for name, entry in roster().items()}
    figures = [dict(id=name, atlasFrames=n, atlasBytes=a, gifBytes=g) for name, (n,a,g) in result.items()]
    check(sum(f['gifBytes'] for f in figures) < 12 * 1024 * 1024, 'Batch GIF budget exceeded')
    print(json.dumps({'count': TIERS, 'technicalPacks': figures}, indent=2))


if __name__ == '__main__':
    main()
