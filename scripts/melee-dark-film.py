"""암전 연출의 원본 영상 시트 (src/melee/stage/blackout.js).

python3 scripts/melee-dark-film.py <영상에서 뽑은 720x720 PNG 폴더> <이름> <첫 장> <끝 장> <찌르는 장> [빛이 시작되는 가로 위치 0..1] [위 왼 오른 아래 가장자리의 폭]
배경을 오려 내지 않는다. 가장자리만 부드럽게 비우고, 적의 앞에서 번질 빛은 배경색을 뺀 작은 시트로 따로 굽는다.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src, name, first, last, hit = Path(sys.argv[1]), sys.argv[2], *map(int, sys.argv[3:6])
body = float(sys.argv[6]) if len(sys.argv) > 6 else .3  # 이보다 왼쪽은 몸이라 빛을 겹치지 않는다
top, left, right, bottom = map(float, sys.argv[7:11]) if len(sys.argv) > 10 else (.05, .07, .05, .045)
out = Path(__file__).resolve().parent.parent / 'assets/melee/reel'
SIZE, COLS, GLARE, GSIZE, GCOLS = 360, 8, 20, 180, 5
load = lambda n, size: np.asarray(Image.open(src / f'{n:03d}.png').convert('RGB').resize((size, size), Image.BOX))
edge = lambda d, w: (lambda k: k * k * (3 - 2 * k))(np.clip(d / w, 0, 1))
ramp = lambda size: (np.arange(size) + .5) / size

x = ramp(SIZE)
alpha = np.outer(edge(x, top) * edge(1 - x, bottom), edge(x, left) * edge(1 - x, right))
count = last - first + 1
sheet = np.zeros((-(-count // COLS) * SIZE, COLS * SIZE, 4), np.uint8)
for i in range(count):
    r, c = divmod(i, COLS)
    cell = sheet[r * SIZE:(r + 1) * SIZE, c * SIZE:(c + 1) * SIZE]
    cell[..., :3], cell[..., 3] = load(first + i, SIZE), np.round(alpha * 255)
Image.fromarray(sheet).save(out / f'{name}-dark.webp', quality=84, alpha_quality=80, method=6)

g = ramp(GSIZE)
soft = np.outer(edge(g, .12) * edge(1 - g, .12), edge(g - body, .25) * edge(1 - g, .22))[..., None]
light = np.zeros((GLARE // GCOLS * GSIZE, GCOLS * GSIZE, 3), np.uint8)
for i in range(GLARE):
    r, c = divmod(i, GCOLS)
    a = load(hit + i, GSIZE).astype(float)
    a *= np.clip((a.max(2, keepdims=True) - 110) / 110, 0, 1)  # 몸과 배경은 빼고 빛만
    light[r * GSIZE:(r + 1) * GSIZE, c * GSIZE:(c + 1) * GSIZE] = np.round(a * soft)
Image.fromarray(light).save(out / f'{name}-glare.webp', quality=82, method=6)
for f in (f'{name}-dark.webp', f'{name}-glare.webp'):
    print(f, (out / f).stat().st_size // 1024, 'KiB')
