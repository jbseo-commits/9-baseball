"""전투 화풍을 한 가지 도트로 맞춘다 (작가 확정 2026-12-26).

python3 scripts/melee-combat-style.py backdrops   지역 배경의 색을 노을 관문처럼 160가지로 정리한다. 구도와 색감은 그대로다
python3 scripts/melee-combat-style.py arcs        검은 검사의 초기 동작(첫 영상)의 큰 흰 초승달만 붉은 칼빛으로 바꾼다. 칼날, 옷자락, 사슬, 달빛은 건드리지 않는다
두 번 돌려도 결과가 달라지지 않는다.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

A = Path(__file__).resolve().parent.parent / 'assets/melee'
COLORS = 160


def calm(a, rounds=1, near=9):
    """잔점만 지운다: 이웃 가운데 색이 비슷한 것끼리만 섞어서 윤곽은 남긴다."""
    a = a.astype(float)
    for _ in range(rounds):
        total, weight = a.copy(), np.ones(a.shape[:2])
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx or dy:
                    b = np.roll(a, (dy, dx), (0, 1))
                    w = np.exp(-(np.abs(b - a).max(2) / near) ** 2) * (.7 if dx and dy else 1)
                    total += b * w[..., None]
                    weight += w
        a = total / weight[..., None]
    return a.round().clip(0, 255).astype(np.uint8)


def backdrops():
    names = ['escarpment', 'foundry', 'salt-road', 'ash-procession', 'campfire-rest', 'cinder', 'ashroad', 'causeway', 'quarry', 'flats', 'ironmile', 'gate']
    for name in names:
        path = A / f'bg-{name}.webp'
        a = np.asarray(Image.open(path).convert('RGB'))
        before = len(np.unique(a.reshape(-1, 3), axis=0))
        if before <= COLORS:
            continue
        q = Image.fromarray(calm(a)).quantize(COLORS, Image.MEDIANCUT, kmeans=3, dither=Image.NONE).convert('RGB')
        b = np.asarray(q)
        Image.fromarray(b).save(path, lossless=True, method=6)
        print(name, before, '→', len(np.unique(b.reshape(-1, 3), axis=0)), path.stat().st_size // 1024, 'KiB')


# 바깥에서 안쪽으로: 나중 영상의 붉은 칼빛에서 잰 색
RAMP = [(112, 14, 38), (176, 24, 48), (222, 40, 58), (246, 92, 78), (255, 190, 150), (255, 240, 220)]


def redden(cell):
    """회색과 흰색이 넓게 이어진 덩어리만 칼빛이다. 칼날은 가늘고 옷자락은 노란 기가 돈다."""
    a = cell.astype(int)
    r, g, b, on = a[..., 0], a[..., 1], a[..., 2], a[..., 3] > 0
    glow = on & (r > 140) & (r - b < 32) & (np.abs(r - g) < 34)
    label, n = ndimage.label(glow, np.ones((3, 3)))
    size = ndimage.sum(glow, label, range(n + 1))
    reach = ndimage.distance_transform_edt(glow)
    keep = [i for i in range(1, n + 1) if size[i] >= 350 and reach[label == i].max() >= 3.2]
    if not keep:
        return cell
    # 칼빛에 붙은 옅은 회색 꼬리까지 함께 바꾼다
    smoke = on & (r > 100) & (r < 215) & (r - b < 50) & (r - g < 36)
    whole = ndimage.binary_propagation(np.isin(label, keep), np.ones((3, 3)), mask=glow | smoke)
    depth = ndimage.distance_transform_edt(whole)
    out = cell.copy()
    level = np.digitize(depth[whole], [1.5, 3.2, 5, 7, 9.5])
    out[whole, :3] = np.array(RAMP)[level]
    return out


def arcs():
    sheet = A / 'reel/hero.webp'
    im = np.asarray(Image.open(sheet).convert('RGBA')).copy()
    n = 0
    for y in range(0, im.shape[0], 180):
        for x in range(0, im.shape[1], 180):
            c = im[y:y + 180, x:x + 180]
            d = redden(c)
            n += (c != d).any()
            im[y:y + 180, x:x + 180] = d
    Image.fromarray(im).save(sheet, lossless=True, method=6)
    path = A / 'reel/hero-flow.webp'
    im = np.asarray(Image.open(path).convert('RGBA')).copy()
    book = json.loads((A / 'reel/hero-flow.json').read_text())
    m = 0
    for a, v in zip(book['art'], book['v']):
        if len(a) != 6 or v >= 288:   # 첫 영상만. 나중 영상의 빛은 이미 제 색이다
            continue
        x, y, _, _, w, h = a
        c = im[y:y + h, x:x + w]
        d = redden(c)
        m += (c != d).any()
        im[y:y + h, x:x + w] = d
    Image.fromarray(im).save(path, lossless=True, method=6)
    print('붉게 바꾼 장면', int(n), int(m))


if __name__ == '__main__':
    for job in sys.argv[1:] or ['backdrops', 'arcs']:
        {'backdrops': backdrops, 'arcs': arcs}[job]()
