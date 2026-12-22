"""작가가 준 동작 영상(720x720, 24fps, 단색 배경)을 게임 도트 시트로 바꾼다.

  pip install pillow numpy scipy
  python3 scripts/melee-reel-ingest.py hero=<프레임 폴더> liv=<프레임 폴더>
  (프레임: ffmpeg -i 영상.mp4 폴더/%03d.png)

영상 속 몸은 게임 도트의 정확히 4배다. 4x4 칸의 가운데 중앙값으로 줄이고, 배경·바닥 그림자를 지우고,
바랜 색을 게임 색으로 되돌린다. 자세나 선은 새로 그리지 않는다.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/melee/reel'
CELL, COLS = 180, 8
BG = np.array([23, 23, 33.])
# 영상 색 -> 지금 전투 그림(repertoire/hero.png)의 색. 영상 속 의상은 예전 회보라 천옷이라 검은 옷·금갈색 갑옷 쪽으로 옮긴다
HERO = [((14, 8, 13), (10, 7, 17)), ((29, 17, 24), (16, 11, 24)), ((45, 28, 35), (27, 18, 33)), ((59, 42, 49), (39, 27, 44)),
        ((73, 57, 64), (60, 40, 54)), ((83, 30, 42), (114, 18, 43)), ((125, 43, 61), (190, 30, 62)), ((150, 48, 64), (225, 50, 78)),
        ((96, 76, 76), (104, 64, 50)), ((110, 104, 112), (133, 88, 62)), ((126, 100, 91), (150, 92, 54)),
        ((158, 129, 114), (190, 132, 84)), ((166, 124, 66), (214, 151, 80)), ((191, 157, 138), (204, 156, 126)),
        ((243, 193, 165), (248, 197, 153)), ((231, 206, 190), (240, 214, 194)), ((201, 181, 175), (206, 180, 166)),
        ((150, 148, 162), (164, 146, 142)), ((180, 178, 196), (190, 186, 214)), ((224, 213, 222), (246, 242, 248))]
# 받아치기는 90ms, 무거운 받아치기는 150ms에 닿고 그 순간 화면이 멈춘다. 접촉 그림이 한 박자(12~15ms) 먼저 와 있어야 한다.
# 포즈 이름 -> [영상 프레임 번호, 밀리초]. 첫 접촉 그림이 게임의 접촉 시각에 오도록 맞췄다.
REELS = {
    'hero': {'pivot': [83, 162], 'clips': {
        'finisher-wind': [(155, 47), (157, 47), (159, 47), (161, 47), (183, 47), (195, 47), (201, 47), (203, 47), (205, 60)],
        'finisher-cut': [(207, 60), (208, 42), (209, 42), (210, 42), (211, 60), (213, 80), (215, 90)],
        'finisher-after': [(217, 120), (225, 90), (229, 80), (231, 80), (233, 80), (235, 90)],
        'counter-fall': [(261, 36), (263, 42), (69, 60), (71, 60), (73, 70), (75, 80), (279, 80)],
        'counter-rise': [(235, 36), (237, 42), (253, 60), (255, 50), (259, 50), (261, 50), (263, 60), (279, 80)],
        'quickCut-wind': [(279, 190), (233, 110), (235, 120)],
        'quickCut-cut': [(237, 70), (239, 70), (261, 60), (263, 70), (265, 70), (279, 120)],
        'heroLunge-wind': [(145, 130), (147, 80), (149, 70), (151, 70), (153, 70)],
        'heroLunge-cut': [(77, 80), (79, 65), (81, 65), (83, 65), (75, 80), (279, 110)],
        'edgeBurst-wind': [(233, 110), (235, 90), (237, 100), (239, 120)],
        'edgeBurst-cut': [(245, 60), (247, 85), (253, 75), (255, 80), (259, 60), (263, 110)],
        'counter': [(265, 36), (266, 42), (268, 42), (269, 60), (270, 42), (271, 60), (273, 80), (277, 80)],
        'heavy-counter': [(103, 45), (105, 45), (106, 45), (107, 42), (108, 42), (109, 42), (110, 42), (111, 42), (112, 42), (113, 42), (115, 42), (117, 60)],
        'cleave-wind': [(84, 70), (85, 60), (87, 110), (89, 120)],
        'cleave-cut': [(91, 60), (93, 55), (95, 60), (97, 60), (99, 60), (101, 90), (103, 90)],
    }},
    'liv': {'pivot': [83, 162], 'clips': {
        'finisher-wind': [(151, 47), (153, 47), (155, 47), (157, 47), (177, 47), (181, 47), (185, 47), (189, 47), (190, 60)],
        'finisher-cut': [(191, 60), (192, 50), (193, 50), (195, 60), (197, 70), (199, 90)],
        'finisher-after': [(203, 130), (225, 90), (231, 80), (233, 90), (249, 80), (251, 80)],
        'counter-fall': [(121, 36), (119, 42), (105, 60), (103, 60), (101, 60), (251, 80)],
        'counter-rise': [(107, 36), (103, 42), (119, 60), (121, 50), (125, 50), (249, 60), (251, 80)],
        'quickCut-wind': [(251, 150), (245, 90), (247, 90), (249, 90)],
        'quickCut-cut': [(99, 80), (101, 80), (103, 80), (105, 80), (251, 120)],
        'livSweep-wind': [(103, 140), (105, 90), (107, 90), (109, 100)],
        'livSweep-cut': [(195, 70), (197, 70), (199, 70), (231, 70), (233, 70), (251, 110)],
        'edgeBurst-wind': [(97, 130), (101, 80), (131, 70), (133, 70), (135, 70)],
        'edgeBurst-cut': [(137, 60), (139, 50), (141, 50), (143, 50), (145, 50), (147, 50), (149, 60), (251, 90)],
        'counter': [(71, 36), (73, 42), (75, 60), (83, 50), (89, 60), (91, 60), (93, 60)],
        'heavy-counter': [(107, 45), (115, 45), (116, 45), (117, 50), (118, 42), (119, 42), (121, 42), (123, 42), (125, 42), (127, 42), (129, 60)],
        'cleave-wind': [(103, 90), (105, 80), (107, 95), (115, 95)],
        'cleave-cut': [(117, 60), (119, 60), (121, 55), (123, 55), (125, 55), (127, 50), (129, 60), (133, 70)],
    }},
}


def shrink(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    assert a.shape == (720, 720, 3), path
    block = a.reshape(CELL, 4, CELL, 4, 3).transpose(0, 2, 1, 3, 4)[:, :, 1:3, 1:3]
    return np.median(block.reshape(CELL, CELL, 4, 3), axis=2)


def body(a, navy=1.5):
    """배경과 바닥 그림자는 푸르고, 몸의 어두운 천은 붉다."""
    hi, lo, cool = a.max(2), a.min(2), a[..., 2] - a[..., 0]
    bg = ((np.abs(a - BG).max(2) < 11) & (cool > 4)) | ((hi < 30) & (hi - lo < 16) & (cool > navy))
    lab, n = nd.label(bg)
    drop = np.zeros(n + 1, bool)
    for i in range(1, n + 1):
        m = lab == i
        edge = m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any()
        drop[i] = edge or (m.sum() > 26 and np.abs(a[m].mean(0) - BG).max() < 5)
    fg = ~drop[lab]
    lab, n = nd.label(fg, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), minlength=n + 1)
    size[0] = 0
    for i in range(1, n + 1):
        m = lab == i
        c = a[m].mean(0)
        cut = i != size.argmax() and (m[:, 0].any() or m[:, -1].any())  # 영상 끝에서 잘린 궤적 조각
        if cut or m.sum() < 3 or (c.max() < 75 and c[2] - c[0] > 7):  # 잡티와 남색 먼지
            fg[m] = False
    return fg


def grade(a, pairs):
    src, dst = (np.array([p[k] for p in pairs], float) for k in (0, 1))
    d = ((a[:, None] - src[None]) ** 2).sum(2) + 6
    w = d ** -2
    return a + (w[..., None] * (dst - src)[None]).sum(1) / w.sum(1)[:, None]


def main(args):
    meta = json.loads((OUT / 'reel.json').read_text()) if (OUT / 'reel.json').exists() else {}
    for arg in args:
        who, folder = arg.split('=', 1)
        spec = REELS[who]
        used, at, cells = [], {}, []
        for n in sorted({n for clip in spec['clips'].values() for n, _ in clip}):
            a = shrink(Path(folder) / f'{n:03d}.png')
            m = body(a, 4 if who == 'liv' else 1.5)  # 리브의 검은 장화는 배경에 더 가깝다
            if who == 'hero':
                a[m] = grade(a[m], HERO)
            cell = np.dstack([a.clip(0, 255), m * 255.]).round().astype('uint8') * m[..., None]
            # 영상은 같은 그림을 두 프레임씩 쓰는 곳이 많다. 같은 그림은 한 칸만 둔다
            if cells and np.abs(cell.astype(int) - cells[-1]).mean() < 1.2:
                at[n] = len(cells) - 1
                continue
            at[n] = len(cells)
            cells.append(cell)
            used.append(n)
        # 한 시트에 64색만 쓴다: 영상 압축 얼룩이 도트마다 다른 색으로 남지 않는다
        ink = np.concatenate([c[c[..., 3] > 0][:, :3] for c in cells])
        pal = Image.fromarray(ink[None]).quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        if who == 'liv':
            # 무대가 리브의 정해진 색만 골라 덧칠한다(fighter-palette.js). 대기 그림의 색에 맞춰 두면 함께 칠해진다.
            # 이끼색으로 바뀌는 셋은 뺀다: 이 옷에는 이끼색 천이 없다
            idle = np.asarray(Image.open(ROOT / 'assets/melee/liv-motion/liv-combat.png').convert('RGBA').crop((0, 0, 160, 160)))
            swatch = {tuple(map(int, c)) for c in idle[idle[..., 3] > 0][:, :3]} - {(0x98, 0x78, 0x6d), (0xaf, 0x85, 0x72), (0x99, 0x6c, 0x6d)}
            pal = Image.new('P', (1, 1))
            flat = [v for c in sorted(swatch) for v in c]
            pal.putpalette(flat + flat[-3:] * (256 - len(swatch)))
        sheet = Image.new('RGBA', (COLS * CELL, -(-len(used) // COLS) * CELL))
        for i, c in enumerate(cells):
            rgb = Image.fromarray(c[..., :3]).quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB')
            im = Image.fromarray(np.dstack([np.asarray(rgb) * (c[..., 3:] > 0), c[..., 3]]).astype('uint8'), 'RGBA')
            sheet.paste(im, (i % COLS * CELL, i // COLS * CELL))
        sheet.save(OUT / f'{who}.webp', lossless=True, quality=100, method=6)
        meta[who] = {'cell': CELL, 'cols': COLS, 'pivot': spec['pivot'], 'source': used,
                     'clips': {k: {'frames': [at[n] for n, _ in v], 'ms': [ms for _, ms in v]} for k, v in spec['clips'].items()}}
        print(who, len(used), sheet.size, (OUT / f'{who}.webp').stat().st_size // 1024, 'KiB')
    (OUT / 'reel.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')


main(sys.argv[1:])
