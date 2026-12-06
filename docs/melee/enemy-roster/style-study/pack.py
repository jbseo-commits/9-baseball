"""Normalize independent wax seal key poses into the review stage contract."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageColor
from sprite_gen.frames.extract import connected_components, component_group_image, grid_snap_downscale

ROOT = Path(__file__).resolve().parent
CELL = 160
PIVOT = (80, 144)
PITCH = 4.45
COLORS = '''211a23 2a2028 332730 3f3036 4b3a3e 554448 645055 746366 857578 9a8888 b19f98 c5b4a8 e1d0b7
371e26 48272e 552e33 66363a 763f43 89494b 9d5858 b36765 bf7770
312229 3c2a2b 49352f 584137 6b4d40 7c5a49 926e59 a8846b b89679
2f252d 41353a 5c4947 775954 956d55 b28965 cca076 e5b98b f1cfa3 f9dfb9
241d27 332835 473844 594a52 6a5a5d 8a7670 a88e7c'''.split()
PALETTE = tuple(ImageColor.getrgb('#'+color) for color in COLORS)
KEYS = ((192, 67), (680, 67), (1154, 67), (218, 67), (632, 67), (1240, 80))
TRANSITIONS = ((201, 67), (678, 67), (1159, 67), (218, 67), (631, 67), (1230, 67))
CONTACTS = {
    'idle': ((87, 91), (83, 91)),
    'tell': ((83, 94), (83, 97)),
    'release': ((89, 94), (87, 96)),
    'recover': ((86, 100), (86, 96)),
    'hurt': ((95, 91), (99, 89)),
    'defeat': ((92, 112), (97, 124)),
}
LAUNCH = (45, 89)


def extract_poses(path):
    source = Image.open(path).convert('RGBA')
    mask = source.getchannel('A').point(lambda val: 255 if val >= 128 else 0)
    source.putalpha(mask)
    components = [c for c in connected_components(source) if c['area'] > 8000]
    if len(components) != 6:
        raise ValueError(f'{path}: expected 6 poses, found {len(components)}')
    return sorted(components, key=lambda c: (c['bbox'][1] >= source.height//2, c['center_x'])), source


def map_palette(sprite):
    cache = {}
    pixels = sprite.load()
    for y in range(sprite.height):
        for x in range(sprite.width):
            r,g,b,a = pixels[x,y]
            if a:
                color = (r,g,b)
                if color not in cache:
                    cache[color] = min(PALETTE,key=lambda p: 2*(p[0]-r)**2+4*(p[1]-g)**2+3*(p[2]-b)**2)+(255,)
                pixels[x,y] = cache[color]
    return sprite


def normalize(path, foot_anchors):
    components, source = extract_poses(path)
    for comp, (world_foot, align_x) in zip(components, foot_anchors, strict=True):
        raw = component_group_image(source, [comp], padding=4)
        snapped = grid_snap_downscale(raw, PITCH, detail_bias=False)
        bounds = snapped.getbbox()
        x = align_x - round((world_foot - comp['bbox'][0] + 4)/PITCH)
        y = PIVOT[1] - bounds[3]
        figure = Image.new('RGBA', (CELL, CELL))
        figure.paste(map_palette(snapped), (x, y))
        left, top, right, bottom = figure.getbbox()
        if not (5 <= left < right <= 155 and 5 <= top < bottom == PIVOT[1]):
            raise ValueError(f'{path}: unsafe pose bounds {figure.getbbox()}')
        yield figure


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    key_source = ROOT/'keyposes-source.png'
    transition_source = ROOT/'transitions-source.png'
    keys = normalize(key_source, KEYS)
    transitions = normalize(transition_source, TRANSITIONS)
    base_path = ROOT.parent/'batch-06-SCRIPT'/'SCRIPT-N02'/'manifest.json'
    base = json.loads(base_path.read_text())
    atlas = Image.new('RGBA', (6*CELL, 2*CELL))
    animations = {}
    for row, (state, key, transition) in enumerate(zip(base['animations'], keys, transitions, strict=True)):
        initial, last = (transition, key) if state in {'tell', 'hurt', 'defeat'} else (key, transition)
        original = base['animations'][state]
        total = sum(frame['ms'] for frame in original)
        hold = original[0]['ms'] if state != 'tell' else sum(f['ms'] for f in original[:-1])
        animations[state] = []
        for column, (sprite, ms, contact) in enumerate(zip((initial, last), (hold, total-hold), CONTACTS[state], strict=True)):
            index = row*2+column
            x, y = index%6*CELL, index//6*CELL
            atlas.paste(sprite, (x, y))
            frame = dict(index=index, rect=[x, y, CELL, CELL], ms=ms, foot=PIVOT,
                         contact=contact, bbox=sprite.getbbox())
            if state == 'release' and column == 0:
                frame['release'] = LAUNCH
            animations[state].append(frame)
    atlas_path = ROOT/'atlas.png'
    atlas.save(atlas_path, optimize=True)
    assert atlas_path.stat().st_size < 384*1024
    assert len({atlas.crop((x,y,x+w,y+h)).tobytes() for frames in animations.values()
                for x,y,w,h in (f['rect'] for f in frames)}) == 12
    opaque_colors = sum(color[3] == 255 for _, color in atlas.getcolors(atlas.width*atlas.height))
    assert opaque_colors <= 48
    source = dict(type='original-key-poses', upstreamTool='aldegad/sprite-gen',
                  upstreamRevision='42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4',
                  sha256={p.name:sha(p) for p in (key_source, transition_source, Path(__file__), base_path)},
                  externalArtFiles=[])
    pattern, = base['patterns']
    pattern = {**pattern, 'travel':'straight', 'shot':'wax', 'ink':'#b96659'}
    manifest = {**base, 'status':'style-review-candidate', 'atlasSize':atlas.size, 'patterns':[pattern],
                'animations':animations, 'source':source, 'opaquePaletteSize':opaque_colors,
                'atlasSha256':sha(atlas_path)}
    (ROOT/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
