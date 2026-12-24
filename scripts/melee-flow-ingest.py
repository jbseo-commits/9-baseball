"""원본 동작 영상 여섯 개의 모든 그림에서 동작 잇기 자료를 만든다 (src/melee/stage/pose-flow.js).

  python3 scripts/melee-flow-ingest.py <영상 프레임 폴더> [쓸 그림 목록.json]
  (폴더 안에 hero, hero-guard, hero-wide, liv, liv-guard, liv-wide, 그리고 MOVES의 hero-lunge, hero-plunge, hero-raise. 각각 ffmpeg -i 영상.mp4 폴더/%03d.png)

도트로 줄이고 색을 맞추는 방법은 melee-reel-ingest.py와 같다. 새로 그리지 않는다.
이미 다른 시트에 있는 그림은 다시 담지 않고, 나머지만 몸 크기로 잘라 한 장에 모은다.
"""
import json, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/melee/reel'
CELL, FILM = 180, 288
kit = {'__file__': str(Path(__file__).with_name('melee-reel-ingest.py')), '__name__': 'kit'}
exec(Path(kit['__file__']).read_text().replace('main(sys.argv[1:])', ''), kit)
DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
SUFFIX = ['', '-guard', '-wide']
# 거리를 좁힐 때 몸을 앞으로 던진 그림 (공격 영상의 번호)
DASH = {'hero': [83, 84, 85, 86, 87], 'liv': [87, 88, 89, 90, 91, 92]}
# 대기: 끝 장이 첫 장과 이어지는 한 바퀴 (영상 순서, 첫 장, 마지막 장). 검은 검사의 막기 영상은 1초에 여섯 장뿐이라 튀어 보인다
IDLE = {'hero': (3, 7, 32), 'liv': (1, 1, 24)}

# 따로 받은 동작 영상. 쓸 장만 적는다: 영상에 그려진 빛과 먼지가 몸을 가리는 장, 다른 영상과 겹치는 대기 동작은 뺀다
MOVES = {'hero': {'-lunge': [(7, 32), (48, 60), (79, 106)], '-plunge': [(8, 62), (107, 122)], '-raise': [(1, 34), (56, 98)]}, 'liv': {}}


def tidy(who, a, m):
    """동작 영상에서 몸만 남긴다: 바닥, 붉은 빛, 떨어져 나온 먼지와 금가루를 지운다."""
    if who.endswith('plunge'):
        m[161:] = False
        m &= ~((a[..., 0] > 150) & (a[..., 1] < 120) & (a[..., 0] - a[..., 1] > 75))
    lab, n = nd.label(m, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), minlength=n + 1)
    size[0] = 0
    small = [i for i in range(1, n + 1) if i != size.argmax() and size[i] < 150]
    return m & ~np.isin(lab, small)


def cel(job):
    folder, who, n = job
    if n is None:
        return np.zeros((CELL, CELL, 4), 'uint8')
    a = kit['shrink'](Path(folder) / who / f'{n:03d}.png')
    m = kit['body'](a, 4 if who.startswith('liv') else 1.5, 3 if who in ('hero', 'liv') else 14)  # 막기 영상의 작은 불티는 지운다
    if who.split('-')[-1] in ('lunge', 'plunge', 'raise'):
        m = tidy(who, a, m)
    if who.startswith('hero'):
        a[m] = kit['grade'](a[m], kit['HERO'])
    return np.dstack([a.clip(0, 255), m * 255.]).round().astype('uint8') * m[..., None]


def settle(cells, limit=10):
    """영상 압축 얼룩을 재운다: 앞 장과 거의 같은 색이면 앞 장의 색을 그대로 둔다. 움직인 곳은 색이 크게 달라 그대로 남는다."""
    out = cells.copy()
    for v in range(1, len(out)):
        if v % FILM == 0:
            continue
        a, b = out[v - 1].astype(int), out[v].astype(int)
        same = (a[..., 3] > 0) & (b[..., 3] > 0) & (np.abs(a - b).max(-1) <= limit)
        out[v][same] = out[v - 1][same]
    return out


def measure(cells):
    mask, rgb = cells[..., 3] > 0, cells[..., :3].astype(int)
    bright = mask & (rgb.min(-1) > 195)
    spark = mask & (rgb[..., 0] > 225) & (rgb[..., 1] > 185) & (rgb[..., 2] < 150)
    trunk, flag, feat = [], [], []
    for m, b, s, c in zip(mask, bright, spark, rgb):
        if not m.any():  # 쓰지 않는 장
            trunk.append(80)
            flag.append(1)
            feat.append(np.full(45 * 45 * 3, 255.))
            continue
        core = m & ~b
        arc = nd.binary_opening(b, np.ones((3, 3)))
        lab, n = nd.label(m, np.ones((3, 3)))
        size = np.bincount(lab.ravel())[1:]
        x = float(np.median(np.nonzero(core)[1]))
        foot = np.nonzero(core.sum(1) > 3)[0].max()
        trunk.append(x)
        flag.append((1 if s.sum() > 70 or size.sum() - size.max() > 25 else 0) | (2 if foot < 150 else 0) | (4 if arc.sum() > 330 else 0))
        # 자세 비교: 칼 궤적을 빼고 몸통을 맞춘 뒤 흐리게 줄여서 색 차이를 잰다
        body = m & ~nd.binary_dilation(arc, iterations=2) if arc.sum() > 150 else m
        a = np.roll(np.where(body[..., None], c, [70, 70, 80]), int(round(80 - x)), 1)
        feat.append(nd.gaussian_filter(a.astype(float), (2.2, 2.2, 0))[::4, ::4].ravel())
    feat = np.array(feat, np.float32)
    return trunk, flag, np.array([np.abs(feat - f).mean(1) for f in feat])


def pack(boxes, width):
    """높이가 큰 것부터 줄을 채운다."""
    at, x, y, row = {}, 0, 0, 0
    for i in sorted(boxes, key=lambda i: -boxes[i][3]):
        w, h = boxes[i][2] + 1, boxes[i][3] + 1
        if x + w > width:
            x, y, row = 0, y + row, 0
        at[i] = (x, y)
        x += w
        row = max(row, h)
    return at, y + row


def main(folder, wanted=None):
    wanted = json.loads(Path(wanted).read_text()) if wanted else {}
    reel = json.loads((OUT / 'reel.json').read_text())
    for who in ('hero', 'liv'):
        with Pool(4) as pool:
            jobs = [(folder, who + s, n) for s in SUFFIX for n in range(1, FILM + 1)]
            for s, spans in MOVES[who].items():
                jobs += [(folder, who + s, n if any(a <= n <= b for a, b in spans) else None) for n in range(1, FILM + 1)]
            cells = settle(np.stack(pool.map(cel, jobs, 16)))
        stored = {}  # 이미 있는 그림: 영상 번호 -> (시트, 칸)
        for k, s in enumerate(SUFFIX):
            for i, n in enumerate(reel[who + s]['source']):
                stored[k * FILM + n - 1] = (k, i)
        # 영상은 한 그림을 두 장씩 겹쳐 쓰는 곳이 많다. 정말 같은 그림만 하나로 모은다: 숨, 머리카락, 천의 작은 움직임은 다른 그림이다
        keep, drawn = [], []
        for v in range(len(cells)):
            moved = v % FILM == 0 or int((np.abs(cells[v].astype(int) - cells[keep[-1]].astype(int)).max(-1) > 24).sum()) >= 120
            if v in stored and not moved and keep[-1] not in stored:
                keep[-1] = v  # 게임이 이미 쓰는 그림으로 대신한다
            elif v in stored or moved:
                keep.append(v)
            drawn.append(len(keep) - 1)
        trunk, flag, table = measure(cells[keep])
        use = [i for i, v in enumerate(keep) if v in stored or (cells[v].any() and (v >= FILM * len(SUFFIX) or not flag[i] & 1) and (v >= FILM * len(SUFFIX) or who not in wanted or v in wanted[who]))]
        slot = {i: k for k, i in enumerate(use)}
        film = [slot.get(i, -1) for i in drawn]  # 영상 한 장 한 장이 어느 그림인가. 막기 불꽃이 그려진 장은 -1
        keep, trunk, flag, table = [keep[i] for i in use], [trunk[i] for i in use], [flag[i] for i in use], table[np.ix_(use, use)]
        # 대기와 이어지는 그림은 얼룩을 재운 것으로 쓴다. 이미 있는 시트의 그림은 막고 베는 순간에만 그대로 나온다
        fresh = [i for i, v in enumerate(keep) if v not in stored or who not in wanted or v in wanted[who]]
        boxes = {}
        for i in fresh:
            ys, xs = np.nonzero(cells[keep[i]][..., 3])
            boxes[i] = (int(xs.min()), int(ys.min()), int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1)
        at, height = pack(boxes, 2048)
        sheet = np.zeros((height, 2048, 4), 'uint8')
        for i in fresh:
            (x, y), (l, t, w, h) = at[i], boxes[i]
            sheet[y:y + h, x:x + w] = cells[keep[i]][t:t + h, l:l + w]
        # 색은 전투 시트가 쓰는 색으로만 칠한다
        ink = set()
        for s in SUFFIX:
            a = np.asarray(Image.open(OUT / f'{who}{s}.webp').convert('RGBA'))
            ink |= {tuple(map(int, c)) for c in np.unique(a[a[..., 3] > 0][:, :3], axis=0)}
        ink = np.array(sorted(ink), float)
        on = sheet[..., 3] > 0
        flat = sheet[on][:, :3].astype(float)
        near = np.concatenate([((part[:, None] - ink[None]) ** 2).sum(2).argmin(1) for part in np.array_split(flat, max(1, len(flat) // 20000))])
        sheet[on, :3] = ink[near].astype('uint8')
        Image.fromarray(sheet, 'RGBA').save(OUT / f'{who}-flow.webp', lossless=True, quality=100, method=4)
        node = {v: i for i, v in enumerate(keep)}
        cellmap = [[node[k * FILM + n - 1] for n in reel[who + s]['source']] for k, s in enumerate(SUFFIX)]
        level = np.sqrt(np.clip(table, 0, 32) / 32) * 63
        data = {
            'v': keep, 'trunk': [round(x) for x in trunk], 'flag': flag,
            'art': [[*at[i], *boxes[i]] if i in at else [*stored[v]] for i, v in enumerate(keep)],
            'cells': dict(zip(('reel', 'guard', 'wide'), cellmap)),
            'film': film, 'dash': [v - 1 for v in DASH[who]], 'idle': [IDLE[who][0] * FILM + n - 1 for n in range(IDLE[who][1], IDLE[who][2] + 1)],
            'distances': ''.join(DIGITS[int(round(level[i, j]))] for i in range(len(keep)) for j in range(i)),
        }
        (OUT / f'{who}-flow.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
        print(who, len(keep), '새 그림', len(fresh), sheet.shape, (OUT / f'{who}-flow.webp').stat().st_size // 1024, 'KiB', (OUT / f'{who}-flow.json').stat().st_size // 1024, 'KiB')


if __name__ == '__main__':
    main(*sys.argv[1:])
