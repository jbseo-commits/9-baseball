"""Pack every authored mastery variant into one atlas per fighter.

Each variant folder under actions-v2/ ships a 4x3 sheet: rows 0-1 copy the fighter's base mastery atlas
(assets/melee/masteries/<fighter>.webp) and row 2 holds the variant's two new cels at (0,320) and (160,320).
Shipping one copy per variant duplicated the base cels, and every variant overwrote the same fighter atlas.
This script keeps rows 0-1 once and gives each variant its own pair of slots after them, then rewrites the
variant manifests' frame coordinates into one manifest.json. Every fighter gets a packed atlas, even without
variants. Dedicated contacts occupy new slots after all variant pairs. A frame with a cel override gets its own slot after the contacts.

Run from the repository root: python3 assets/melee/actions-v2/masteries/build.py
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
V2 = ROOT / 'assets/melee/actions-v2'
BASE = ROOT / 'assets/melee/masteries'
OUT = V2 / 'masteries'
CELL = 160
NEW = [(0, 2 * CELL), (CELL, 2 * CELL)]


def variants():
    found = {}
    for manifest in sorted(V2.glob('*/manifest.json')):
        folder = manifest.parent
        if folder == OUT:
            continue
        fighter = folder.name.split('-', 1)[0]
        sheets = [p for p in folder.glob('*.webp')]
        if len(sheets) != 1:
            raise SystemExit(f'{folder.name}: expected one webp sheet, found {len(sheets)}')
        found.setdefault(fighter, []).append((folder.name, json.loads(manifest.read_text()), sheets[0]))
    return found


def main():
    packed = {}
    found = variants()
    fighters = json.loads((BASE / 'manifest.json').read_text())
    for fighter in fighters:
        items = found.pop(fighter, [])
        base = Image.open(BASE / f'{fighter}.webp').convert('RGBA')
        contact_slot = 8 + len(items) * 2
        contact_count = sum('contactCel' in move for _, manifest, _ in items for move in manifest['moves'].values())
        extra_slot = contact_slot + contact_count
        extra_count = sum('cel' in frame for _, manifest, _ in items
                          for move in manifest['moves'].values() for frame in move['frames'])
        rows = (extra_slot + extra_count + 3) // 4
        atlas = Image.new('RGBA', (4 * CELL, rows * CELL), (0, 0, 0, 0))
        atlas.paste(base, (0, 0))
        moves = {}
        for k, (name, manifest, sheet) in enumerate(items):
            source = Image.open(sheet).convert('RGBA')
            if source.crop((0, 0, 4 * CELL, 2 * CELL)).tobytes() != base.tobytes():
                raise SystemExit(f'{name}: rows 0-1 differ from masteries/{fighter}.webp')
            slots = {}
            for j, (x, y) in enumerate(NEW):
                n = 8 + 2 * k + j
                to = ((n % 4) * CELL, (n // 4) * CELL)
                atlas.paste(source.crop((x, y, x + CELL, y + CELL)), to)
                slots[(x, y)] = list(to)
            for kind, move in manifest['moves'].items():
                if kind in moves:
                    raise SystemExit(f'{name}: {kind} already packed')
                frames = [{**f, 'at': slots.get(tuple(f['at']), f['at'])} for f in move['frames']]
                metadata = dict(move)
                contact_path = metadata.pop('contactCel', None)
                if contact_path:
                    cel = Image.open(sheet.parent / contact_path).convert('RGBA')
                    active = frames[move['active']]
                    if cel.size != (CELL, CELL) or not cel.getpixel(tuple(active['contact']))[3]:
                        raise SystemExit(f'{name}: active contact must touch an opaque pixel of a {CELL}px cel')
                    target = ((contact_slot % 4) * CELL, (contact_slot // 4) * CELL)
                    atlas.paste(cel, target)
                    active['at'] = list(target)
                    contact_slot += 1
                for i, frame in enumerate(frames):
                    path = frame.pop('cel', None)
                    if path is None:
                        continue
                    if i == move['active'] and contact_path:
                        raise ValueError(f'{name}: active frame already has a dedicated contact cel')
                    cel = Image.open(sheet.parent / path).convert('RGBA')
                    if cel.size != (CELL, CELL) or not cel.getbbox():
                        raise ValueError(f'{name}: expected a nonempty {CELL}px frame in {path}')
                    target = ((extra_slot % 4) * CELL, (extra_slot // 4) * CELL)
                    atlas.paste(cel, target)
                    frame['at'] = list(target)
                    extra_slot += 1
                moves[kind] = {**metadata, 'frames': frames, 'source': name}
        atlas.save(OUT / f'{fighter}.webp', lossless=True, method=6)
        packed[fighter] = {'rows': rows, 'moves': moves}
    if found:
        raise SystemExit(f'variants for unknown fighters: {sorted(found)}')
    (OUT / 'manifest.json').write_text(json.dumps({'cell': CELL, 'pivot': [80, 144], 'fighters': packed}, indent=2) + '\n')


if __name__ == '__main__':
    main()
