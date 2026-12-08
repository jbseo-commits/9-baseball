"""Pack authored cells at one fixed scale. No pose interpolation or painted pixel changes."""
from pathlib import Path
from PIL import Image
import json

root = Path(__file__).resolve().parent
source = Image.open(root / 'source/yeon-exit.png').convert('RGBA')
atlas = Image.new('RGBA', (512, 512))
names = ['stand', 'receive', 'brace', 'release', 'rise', 'upright', 'walk-a', 'walk-b',
         'walk-c', 'walk-d', 'stop', 'rest', 'bottle', 'empty-hand', 'unfold', 'map']
frames = {}
for i, name in enumerate(names):
    col, row = i % 4, i // 4
    cell = source.crop((round(col * source.width / 4), round(row * source.height / 4),
                        round((col + 1) * source.width / 4), round((row + 1) * source.height / 4)))
    bounds = cell.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
    scaled = cell.resize((round(cell.width * .36), round(cell.height * .36)), Image.Resampling.NEAREST)
    x, y = 64 - round(cell.width * .18), 118 - round(bounds[3] * .36)
    atlas.alpha_composite(scaled, (col * 128 + x, row * 128 + y))
    frames[name] = {'frame': [col * 128, row * 128, 128, 128], 'facing': -1 if i in [1, 2, 3, 4] else 1}
atlas.save(root / 'yeon-exit.webp', quality=90, method=6)
(root / 'yeon-exit.json').write_text(json.dumps({'cell': 128, 'pivot': [64, 118], 'frames': frames}, indent=2) + '\n')
arch = Image.open(root / 'source/postern.png').convert('RGBA')
arch.resize((120, 150), Image.Resampling.NEAREST).save(root / 'postern.webp', quality=90, method=6)
print('Packed 16 authored poses and postern:', (root / 'yeon-exit.webp').stat().st_size, (root / 'postern.webp').stat().st_size)
