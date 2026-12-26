"""작가가 준 원화를 게임에 옮긴다 (2026-12-26): 선 모습, 뒤돌아보는 모습, 승리, 패배, 덱의 대표 그림, 결말의 노을, 표정 여섯.

python3 scripts/melee-key-art.py <원화 폴더>   원화 이름은 18106.webp ~ 18130.webp
그림은 고치지 않는다. 한 색 배경만 비우고, 도트의 가운데를 뽑아 줄인다. 나온 파일을 fighter-key.js가 읽는다.
"""
import sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'assets/melee/key-art'
out.mkdir(exist_ok=True)
read = lambda n: np.asarray(Image.open(src / f'{n}.webp').convert('RGB'))


def clear(a):
    """테두리에서 이어진 배경과, 팔과 몸 사이에 갇힌 배경을 비운다."""
    h, w, _ = a.shape
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    far = np.abs(a.astype(int) - np.median(edge, 0)).max(2)
    seen, gone = np.zeros((h, w), bool), np.zeros((h, w), bool)
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0, x0] or far[y0, x0] > 9:
                continue
            part, queue, rim = [], deque([(y0, x0)]), False
            seen[y0, x0] = True
            while queue:
                y, x = queue.popleft()
                part.append((y, x))
                rim |= y in (0, h - 1) or x in (0, w - 1)
                for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= v < h and 0 <= u < w and not seen[v, u] and far[v, u] <= 9:
                        seen[v, u] = True
                        queue.append((v, u))
            if rim or len(part) >= 60:
                ys, xs = zip(*part)
                gone[ys, xs] = True
    return np.dstack([a, np.where(gone, 0, 255).astype(np.uint8)])


for n, name in {18114: 'hero-stand', 18129: 'liv-stand', 18106: 'hero-back', 18107: 'liv-back', 18116: 'hero-win', 18117: 'liv-win', 18122: 'hero-lose', 18123: 'liv-lose'}.items():
    cut = Image.fromarray(clear(read(n)[2::5, 2::5]))
    cut.crop(cut.getbbox()).save(out / f'{name}.webp', lossless=True, method=6)
for n, name in {18108: 'red-oath', 18109: 'iron-point', 18110: 'thorn-reap', 18111: 'hinge-hook', 18124: 'hero-dusk', 18125: 'liv-dusk'}.items():
    Image.fromarray(read(n)).resize((800, 800), Image.BOX).save(out / f'{name}.webp', quality=82, method=6)
# 평온, 미소, 분노 / 놀람, 고통, 부끄러움. 얼굴만 크게
for n, name, xs, ys, size in ((18113, 'liv-moods', (125, 603, 1077), (215, 886), 330), (18112, 'hero-moods', (292, 822, 1352), (280, 1055), 230)):
    a, strip = read(n), Image.new('RGB', (6 * 66, 66))
    for i in range(6):
        x, y = xs[i % 3], ys[i // 3]
        strip.paste(Image.fromarray(a[y:y + size, x:x + size]).resize((66, 66), Image.BOX), (i * 66, 0))
    strip.save(out / f'{name}.webp', lossless=True, method=6)
for f in sorted(out.iterdir()):
    print(f.name, Image.open(f).size, f.stat().st_size // 1024, 'KiB')
