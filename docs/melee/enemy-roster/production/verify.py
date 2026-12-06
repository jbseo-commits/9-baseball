"""Verify the independent redraws against their roster, art and browser records."""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
# This was the exact packer used for the representative and first two family batches.
RGBA_PACKER_SHA256 = 'c4e24a99bcc330536fcbba414d3a49a6c9a4ca7bc4073abd0498ef3401c404a4'


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check(condition, detail):
    if not condition:
        raise ValueError(detail)


def verify(entry, folder):
    name = entry['id']
    source = folder/'art.json'
    base = ROOT.parent/entry['files']['manifest']
    old = read(base)
    manifest = read(folder/'manifest.json')
    proof = read(folder/'browser-checks.json')
    states = manifest['animations']
    check(manifest['id'] == name and entry['combatRole'] == 'ranged', f'{name}: roster role')
    check(manifest['facing'] == 'left' and manifest['pivot'] == [80,144], f'{name}: stage anchor')
    check(manifest['source']['registrationSha256'] == digest(source), f'{name}: registration mismatch')
    check(manifest['source']['packerSha256'] in {digest(ROOT/'pack.py'), RGBA_PACKER_SHA256}, f'{name}: packer mismatch')
    check(manifest['source']['baselineManifestSha256'] == digest(base), f'{name}: baseline mismatch')
    check(manifest['patterns'] == old['patterns'] and manifest['loop'] == old['loop'], f'{name}: combat contract changed')
    check(set(states) == set(old['animations']) == set(proof['browserStates']), f'{name}: action coverage')
    check(proof['sha'] == digest(folder/'manifest.json'), f'{name}: stale capture')
    check(proof.get('displayShots', {}) == read(ROOT/'projectiles.json').get(name, {}),
          f'{name}: stale projectile artwork capture')
    check(proof['viewport'] == {'width':844, 'height':390}, f'{name}: mobile resolution')
    ground_modes = {'cross', 'ridge', 'ring', 'stamp'}
    expected = set()
    for index, pattern in enumerate(manifest['patterns'], 1):
        shot_count = sum('release' in frame for frame in states[pattern['release']])
        for shot in range(1, shot_count + 1):
            for distance in ('close', 'mid', 'far'):
                for choice in ('guard', 'parry', 'hit'):
                    outcome = 'avoid' if choice != 'hit' and pattern['travel'] in ground_modes else choice
                    expected.add((index, shot, 'outbound', distance, choice, outcome))
                    if shot == 1 and pattern.get('secondContactMs'):
                        expected.add((index, shot, 'return', distance, choice, outcome))
    observed = {(item['attack'], item.get('shot', 1), item.get('leg', 'outbound'),
                 item['distance'], item['choice'], item['outcome'])
                for item in proof['outcomes']}
    check(len(proof['outcomes']) == len(expected) and observed == expected, f'{name}: distance response coverage')
    for item in proof['outcomes']:
        zones = manifest['patterns'][item['attack']-1]['zones']
        if item.get('leg') == 'return':
            check(item.get('targetZone') == zones[1], f'{name}: return target')
        elif 'targetZone' in item:
            check(item['targetZone'] == zones[0], f'{name}: outbound target')
    for filename in ('atlas.png','playback.gif','keyposes.png','mobile.webp'):
        item = folder/filename
        check(item.stat().st_size == proof['media'][filename]['bytes'] and digest(item) == proof['media'][filename]['sha256'],
              f'{name}: stale {filename}')
    check((folder/'atlas.png').stat().st_size <= 384*1024, f'{name}: atlas size budget')
    check((folder/'playback.gif').stat().st_size <= 1600*1024, f'{name}: GIF size budget')
    regions = set()
    indices = set()
    with Image.open(folder/'atlas.png') as encoded:
        check(encoded.mode in {'RGBA','P'} and list(encoded.size) == manifest['atlasSize'], f'{name}: atlas size')
        atlas = encoded.convert('RGBA')
        check(manifest['atlasSha256'] == digest(folder/'atlas.png'), f'{name}: stale atlas')
        colors = {rgba for _, rgba in atlas.getcolors(atlas.width*atlas.height) if rgba[3]}
        check(len(colors) == manifest['opaquePaletteSize'] <= 48, f'{name}: palette size')
        remainder = atlas.getchannel('A').copy()
        for state, frames in states.items():
            check(sum(f['ms'] for f in frames) == sum(f['ms'] for f in old['animations'][state]), f'{name}: state duration')
            individual = set()
            for f in frames:
                x,y,w,h = f['rect']
                coords = (x,y,x+w,y+h)
                check(f['index'] not in indices and coords not in regions and f['foot'] == [80,144], f'{name}: frame reuse or foot')
                check(f['ms'] >= 60 and f['ms'] % 10 == 0 and x%160 == y%160 == 0 and w == h == 160,
                      f'{name}: invalid timing or rectangle')
                indices.add(f['index']); regions.add(coords)
                cell = atlas.crop(coords)
                mask = cell.getchannel('A')
                check(list(mask.getbbox()) == f['bbox'] and not sum(mask.histogram()[1:255]), f'{name}: invalid alpha or bounds')
                l,t,r,b = f['bbox']
                check(5 <= l < r <= 155 and 5 <= t < b <= 146, f'{name}: crossed frame boundary')
                check(mask.getpixel(tuple(f['contact'])) == 255, f'{name}: contact outside frame silhouette')
                for socket in ('release', 'tether'):
                    if socket in f:
                        u,v = f[socket]
                        adjacent = mask.crop((u - 5,v - 5,u + 6,v + 6)).getbbox()
                        check(adjacent is not None, f'{name} {state}: {socket} detached from silhouette')
                remainder.paste(0, coords)
                individual.add(hashlib.sha256(cell.tobytes()).digest())
            check(len(individual) >= 2, f'{name}: static {state}')
        check(remainder.getbbox() is None and indices == set(range(len(indices))), f'{name}: unaccounted frames')
    with Image.open(folder/'playback.gif') as gif:
        check(gif.size == (844,390) and gif.n_frames == proof['gifFrames'] >= len(states) and gif.info['loop'] == 0,
              f'{name}: invalid GIF')
    return {'id':name, 'frames':len(indices), 'states':len(states), 'browserOutcomes':len(proof['outcomes'])}


def representative_strip(ids):
    names = ('idle', 'tell')
    board = Image.new('RGB', (160 * len(ids), 170 * len(names)), '#4c433d')
    draw = ImageDraw.Draw(board)
    for i, name in enumerate(ids):
        manifest = read(ROOT/name/'manifest.json')
        at_x = i * 160
        with Image.open(ROOT/name/'atlas.png') as encoded:
            atlas = encoded.convert('RGBA')
            for j, state in enumerate(names):
                at_y = j * 170
                frame = manifest['animations'][state][-1]
                x,y,w,h = frame['rect']
                cell = atlas.crop((x,y,x+w,y+h))
                draw.line((at_x,at_y+144,at_x+159,at_y+144),fill='#796a55')
                board.paste(cell,(at_x,at_y),cell)
                draw.text((at_x+7,at_y+155),name,fill='#f2e7d0')
    board.save(ROOT/'representative-strip.png', optimize=True)


if __name__ == '__main__':
    entries = {enemy['id']:enemy for enemy in read(ROOT.parent/'roster.json')['enemies']}
    ids = sys.argv[1:] or sorted(p.parent.name for p in ROOT.glob('*/manifest.json'))
    report = [verify(entries[name], ROOT/name) for name in ids]
    if len(ids) == 6 and all(entries[enemy]['batch'] == 1 for enemy in ids):
        representative_strip(ids)
    print(json.dumps(report,ensure_ascii=False))
