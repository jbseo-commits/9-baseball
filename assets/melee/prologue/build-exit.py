"""연 열여섯 자세를 한 배율로 줄여 묶는다. 연은 아이다: 주인공 키의 약 80%로 선다(작가 지적 2026-12-25)."""
from pathlib import Path
import json
import numpy as np
from PIL import Image

SCALE = .30
root = Path(__file__).resolve().parent
source = Image.open(root / 'source/yeon-exit.png').convert('RGBA')
atlas = Image.new('RGBA', (512, 512))
names = ['stand', 'receive', 'brace', 'release', 'rise', 'upright', 'walk-a', 'walk-b',
         'walk-c', 'walk-d', 'stop', 'rest', 'bottle', 'empty-hand', 'unfold', 'map']


def shrink(cell):
    """반쯤 찬 칸을 남기지 않고 줄인다. 색은 원화의 팔레트 안에서만 고른다."""
    a = np.array(cell).astype(float); al = a[..., 3:] / 255
    size = (round(cell.width * SCALE), round(cell.height * SCALE))
    s = np.array(Image.fromarray(np.concatenate([a[..., :3] * al, al * 255], -1).astype('uint8'), 'RGBA').resize(size, Image.Resampling.LANCZOS)).astype(float)
    rgb = s[..., :3] / np.maximum(s[..., 3:], 1) * 255; rgb = ((rgb - 84) * 1.12 + 86).clip(0, 255).astype('uint8')
    q = np.array(Image.fromarray(rgb).quantize(palette=PALETTE, dither=0).convert('RGB')); m = s[..., 3] > 127
    p = np.pad(m, 1); edge = m & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    q[edge] = (27, 22, 24); q[~m] = 0
    return Image.fromarray(np.dstack([q, m * 255]).astype('uint8'), 'RGBA')


PALETTE = source.convert('RGB').quantize(72, method=Image.Quantize.MAXCOVERAGE, kmeans=4)
frames = {}
for i, name in enumerate(names):
    col, row = i % 4, i // 4
    cell = source.crop((round(col * source.width / 4), round(row * source.height / 4),
                        round((col + 1) * source.width / 4), round((row + 1) * source.height / 4)))
    small = shrink(cell); bottom = small.getchannel('A').getbbox()[3]
    atlas.alpha_composite(small, (col * 128 + 64 - small.width // 2, row * 128 + 118 - bottom))
    frames[name] = {'frame': [col * 128, row * 128, 128, 128], 'facing': -1 if i in [1, 2, 3, 4] else 1}
atlas.save(root / 'yeon-exit.webp', lossless=True, method=6)
(root / 'yeon-exit.json').write_text(json.dumps({'cell': 128, 'pivot': [64, 118], 'frames': frames}, indent=2) + '\n')
arch = Image.open(root / 'source/postern.png').convert('RGBA')
arch.resize((120, 150), Image.Resampling.NEAREST).save(root / 'postern.webp', quality=90, method=6)
print('Packed 16 authored poses and postern:', (root / 'yeon-exit.webp').stat().st_size, (root / 'postern.webp').stat().st_size)
