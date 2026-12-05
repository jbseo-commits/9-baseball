"""Pack the six original 1× pixel animations and write their playback contracts."""
import hashlib
import json
import math
from pathlib import Path

from PIL import Image

from actors import bell, glass, kiln, kite, reel, script
from draw import Cell

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'batch-01'
CELL = 160
PIVOT = [80, 144]


def keys(*poses):
    return [(ms, (shift, drop, aim, reach, bend)) for ms, shift, drop, aim, reach, bend in poses]


BELL_IDLE = keys((190, 0, 0, 0, .12, 0), (140, 0, 1, 1, .15, 0), (190, -1, 0, -1, .12, 0))
KIT_IDLE = keys((170, 0, 0, 0, .33, .08), (160, 2, -4, 4, .38, .15), (160, 1, -2, 1, .31, .12))
REEL_IDLE = keys((190, 0, 0, 0, .13, 0), (140, 0, 1, 1, .1, 0), (190, 1, 0, -1, .13, 0))
KILN_IDLE = keys((170, 0, 0, 0, .15, 0), (140, 0, -2, -1, .14, 0), (190, -1, 0, 0, .12, 0))
SCRIPT_IDLE = keys((200, 0, 0, 0, .13, .08), (140, 1, 1, -1, .16, .05), (180, 1, 0, 0, .14, .08))
GLASS_IDLE = keys((200, 0, 0, 2, .10, 0), (140, 1, 2, 1, .12, .04), (200, 0, 1, 2, .10, 0))

# Each key describes the silhouette and the local mechanism in order:
# horizontal weight shift, vertical weight shift, aim, mechanism extension, and collapse.
ACTORS = {
    'BELL-B01': (
        bell, [
            ('idle', 1, BELL_IDLE),
            ('tell', 1, keys((110, 1, 0, 0, .3, 0), (150, 3, -2, 4, .19, 0),
                (160, 3, -2, 6, .07, 0), (170, 4, -2, 7, .01, 0))),
            ('release', 1, keys((100, -3, 1, -6, .99, 0), (120, -2, 2, -10, .74, 0))),
            ('recover', 1, keys((150, -3, 3, -4, .37, 0), (130, 1, 3, 1, .26, 0),
                (150, 1, 0, 2, .17, 0))),
            ('transition', 1, keys((120, 1, 1, 1, .12, 0), (120, 3, 3, 1, .12, .11),
                (100, 4, 7, -1, .15, .19))),
            ('transition', 2, keys((120, 4, 7, -1, .20, .19), (150, 2, 9, -2, .55, .23))),
            ('phase2Idle', 2, keys((160, 1, 10, -1, .42, .23), (150, 1, 9, -1, .46, .23))),
            ('tell2', 2, keys((120, 0, 10, -3, .54, .25), (140, -3, 11, -5, .73, .29),
                (140, -5, 13, -5, .9, .31), (190, -5, 14, -6, 1, .33))),
            ('release2', 2, keys((100, -7, 15, -8, 1, .39), (120, -6, 15, -5, .89, .40))),
            ('recover2', 2, keys((180, -4, 16, -2, .73, .41), (180, -3, 14, -1, .65, .36),
                (160, 0, 10, -1, .49, .27), (120, 1, 9, -1, .45, .23))),
            ('hurt', 2, keys((100, 7, 13, 1, .98, .40), (140, 3, 16, 3, .63, .46),
                (160, 2, 13, 2, .50, .38))),
            ('defeat', 2, keys((120, 3, 14, 3, .43, .47), (140, 0, 17, 4, .33, .65),
                (140, -4, 16, 3, .18, .82), (140, -7, 13, 1, .19, 1),
                (170, -8, 13, 1, .17, 1))),
        ], [('bell', [4], 340), ('ring', [6, 8], 100)]
    ),
    'KITE-E01': (
        kite, [
            ('idle', None, KIT_IDLE),
            ('tell', None, keys((100, 2, -4, 2, .30, .10), (120, 4, -7, 17, .72, .13),
                (150, 4, -8, 17, .95, .18), (140, 3, -7, 15, .95, .18))),
            ('release', None, keys((100, -2, -7, -17, .83, .1), (110, -2, -5, -13, .75, .12))),
            ('recover', None, keys((120, 1, 0, -2, .47, .23), (130, 3, 3, 0, .20, .26),
                (120, 2, 1, 2, .25, .23), (120, 1, 0, 1, .36, .14))),
            ('hurt', None, keys((100, 5, 3, 18, .64, .5), (130, 3, 13, 11, .32, .46),
                (140, -1, 10, -4, .22, .34))),
            ('defeat', None, keys((100, -3, 15, -8, .19, .45), (130, 1, 23, -11, .2, .65),
                (140, 4, 31, -8, .18, .82), (170, 2, 37, -3, .15, 1),
                (180, 2, 37, -2, .14, 1))),
        ], [('kite', [2], 400)]
    ),
    'REEL-E01': (
        reel, [
            ('idle', None, REEL_IDLE),
            ('tell', None, keys((110, 0, 2, -7, .22, 0), (130, -4, 0, -16, .49, 0),
                (160, -5, 0, -18, .83, .04), (130, -6, 1, -18, .97, .08))),
            ('release', None, keys((100, -6, 1, -18, .99, .08), (130, -5, 2, -13, .91, .12))),
            ('recover', None, keys((160, -2, 4, -1, .72, .12), (150, 5, 5, 10, .46, .18),
                (140, 4, 2, 6, .26, .10), (150, 1, 1, 1, .13, .04))),
            ('hurt', None, keys((100, 9, 4, 10, .6, .12), (130, 4, 11, 6, .43, .26),
                (140, 1, 9, 3, .15, .35))),
            ('defeat', None, keys((120, 1, 15, 7, .16, .43), (130, -3, 25, 8, .11, .68),
                (150, -7, 35, 6, .22, .83), (160, -16, 40, 5, .31, 1),
                (180, -17, 40, 5, .30, 1))),
        ], [('reel', [3, 5], 290)]
    ),
    'KILN-N01': (
        kiln, [
            ('idle', None, KILN_IDLE),
            ('tell', None, keys((110, 2, -2, 2, .08, .15), (130, 4, 2, 8, .08, .38),
                (170, 4, 5, 12, .05, .58), (150, 4, 5, 12, .13, .67))),
            ('release', None, keys((100, -5, -4, -1, .9, .12), (130, -3, -2, 1, .79, .14))),
            ('recover', None, keys((120, -3, 2, 2, .45, .23), (150, 1, 3, -1, .25, .22),
                (180, 0, 0, -2, .17, .06))),
            ('hurt', None, keys((100, 6, -2, -9, .23, .10), (120, 3, 2, 1, .2, .26),
                (140, 1, 4, 6, .14, .30))),
            ('defeat', None, keys((120, 0, 7, 4, .26, .44), (120, 0, 12, 9, .30, .62),
                (140, -2, 16, 12, .22, .89), (140, -2, 18, 14, .17, 1),
                (190, -2, 18, 13, .16, 1))),
        ], [('bead', [8], 360)]
    ),
    'SCRIPT-N01': (
        script, [
            ('idle', None, SCRIPT_IDLE),
            ('tell', None, keys((100, -2, 0, -4, .21, .05), (140, 1, -3, -23, .34, .06),
                (140, 0, -4, -34, .60, .07), (170, -2, -4, -34, .67, .10))),
            ('release', None, keys((100, -6, 10, 27, .94, .35), (120, -6, 11, 27, .99, .39))),
            ('recover', None, keys((150, -4, 9, 19, .87, .36), (150, -3, 6, 9, .58, .25),
                (160, -1, 3, 4, .32, .14))),
            ('hurt', None, keys((100, 6, 1, -14, .22, .12), (100, 6, 7, -7, .55, .34),
                (170, 3, 12, 6, .43, .46))),
            ('defeat', None, keys((100, 2, 15, 9, .49, .50), (130, -4, 22, 17, .66, .65),
                (130, -11, 29, 18, .64, .82), (160, -18, 36, 18, .55, .93),
                (170, -18, 37, 18, .55, 1))),
        ], [('stamp', [6], 80)]
    ),
    'GLASS-N01': (
        glass, [
            ('idle', None, GLASS_IDLE),
            ('tell', None, keys((120, 3, 0, -2, .23, .05), (130, 2, -4, -10, .43, .07),
                (140, 1, -6, -13, .72, .1), (170, 1, -6, -15, .91, .12))),
            ('release', None, keys((100, -5, -5, -15, 1, .11), (110, -3, -3, -13, .91, .23))),
            ('recover', None, keys((130, 2, 2, -2, .6, .29), (130, 3, 3, 3, .31, .2),
                (150, 0, 1, 2, .15, .06))),
            ('hurt', None, keys((90, 10, 1, -5, .53, .24), (130, 6, 10, 1, .46, .35),
                (160, 3, 10, 3, .40, .47))),
            ('defeat', None, keys((100, 1, 15, 3, .49, .57), (120, -4, 22, 7, .46, .72),
                (150, -12, 30, 9, .38, .89), (160, -15, 36, 10, .31, 1),
                (170, -15, 36, 11, .31, 1))),
        ], [('glass', [1], 270)]
    ),
}


def clamp_palette(atlas):
    colors = [(count, rgba) for count, rgba in atlas.getcolors(atlas.width * atlas.height) if rgba[3]]
    if len(colors) <= 48:
        return atlas, len(colors)
    retained = [rgba for _, rgba in sorted(colors, reverse=True)[:48]]
    distance = lambda a, b: sum(weight * (x-y)**2 for x, y, weight in zip(a[:3], b[:3], (2, 4, 3)))
    lookup = {color: min(retained, key=lambda keep: distance(color, keep)) for _, color in colors
              if color not in retained}
    reduced = Image.new('RGBA', atlas.size)
    pixels = atlas.get_flattened_data() if hasattr(atlas, 'get_flattened_data') else atlas.getdata()
    reduced.putdata([lookup.get(color, color) for color in pixels])
    return reduced, 48


def pack(enemy_id, author, clips, patterns):
    count = sum(len(poses) for _, _, poses in clips)
    columns = 6
    atlas = Image.new('RGBA', (CELL * columns, CELL * math.ceil(count / columns)))
    rendered = {}
    frame_index = 0
    for state, phase, poses in clips:
        frames = rendered.setdefault(state, [])
        for ms, pose in poses:
            cell = Cell()
            if enemy_id == 'REEL-E01':
                points = author(cell, pose, free=state == 'release' or (state == 'recover' and len(frames) < 2))
            else:
                points = author(cell, pose, phase) if phase else author(cell, pose)
            x = frame_index % columns * CELL
            y = frame_index // columns * CELL
            atlas.paste(cell.image, (x, y))
            frame = {'index': frame_index, 'rect': [x, y, CELL, CELL], 'ms': ms, 'foot': PIVOT,
                     'contact': points['contact'], 'bbox': cell.image.getbbox()}
            if state.startswith('release') and not frames:
                frame['release'] = points['release']
            if enemy_id == 'REEL-E01':
                frame['tether'] = points['tether']
            frames.append(frame)
            frame_index += 1

    pattern_contract = []
    for i, (travel, zones, flight) in enumerate(patterns):
        suffix = '2' if i else ''
        motion = dict(travel=travel, zones=zones, flightMs=flight,
                      tell='tell' + suffix, release='release' + suffix, recovery='recover' + suffix)
        if travel == 'reel':
            motion.update(secondContactMs=430, reattachMs=540)
        pattern_contract.append(motion)
    atlas, palette_size = clamp_palette(atlas)
    hashes = {name: hashlib.sha256((ROOT/'source'/name).read_bytes()).hexdigest()
              for name in ('actors.py', 'draw.py')}
    checkpoint = 'review-candidate'
    contract = {'id': enemy_id, 'status': checkpoint, 'atlas': 'atlas.png', 'gif': 'playback.gif',
                'cell': [CELL, CELL], 'atlasSize': atlas.size, 'pivot': PIVOT, 'facing': 'left',
                'opaquePaletteSize': palette_size,
                'footMeaning': 'ground shadow (airborne at idle)' if enemy_id == 'KITE-E01' else 'fixed ground contact',
                'source': {'type': 'original', 'path': '../../source/actors.py', 'sha256': hashes, 'externalArtFiles': []},
                'loop': {state: state in ('idle', 'phase2Idle') for state in rendered},
                'animations': rendered, 'patterns': pattern_contract}
    directory = OUT / enemy_id
    directory.mkdir(parents=True, exist_ok=True)
    atlas.save(directory / 'atlas.png', optimize=True)
    (directory / 'manifest.json').write_text(json.dumps(contract, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    for enemy_id, spec in ACTORS.items():
        pack(enemy_id, *spec)
