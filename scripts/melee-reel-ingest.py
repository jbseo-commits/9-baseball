"""작가가 준 동작 영상(720x720, 24fps, 단색 배경)을 게임 도트 시트로 바꾼다.

  pip install pillow numpy scipy
  python3 scripts/melee-reel-ingest.py hero=<프레임 폴더> liv=<프레임 폴더>
  python3 scripts/melee-reel-ingest.py hero-guard=<막기 영상 폴더> liv-guard=<막기 영상 폴더>
  python3 scripts/melee-reel-ingest.py hero-wide=<큰 막기 영상 폴더> liv-wide=<큰 막기 영상 폴더>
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
        # 화려한 막기: 막기 직전에 도는 세 갈래와 다 막은 뒤의 마무리. 궤적이 영상 끝에서 잘린 프레임은 쓰지 않는다
        'whirl-0': [(89, 65), (91, 65), (93, 65), (95, 65), (97, 65), (99, 60), (263, 55)],
        'whirl-1': [(107, 60), (108, 55), (109, 55), (110, 55), (111, 55), (114, 55), (115, 55), (263, 50)],
        'whirl-2': [(245, 65), (247, 65), (253, 65), (255, 65), (259, 60), (261, 60), (263, 60)],
        'whirl-out-0': [(245, 60), (247, 60), (255, 65), (259, 60), (261, 60), (263, 60), (279, 75)],
        'whirl-out-1': [(95, 60), (97, 65), (99, 65), (259, 60), (261, 60), (263, 60), (279, 70)],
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
        'whirl-0': [(117, 60), (119, 60), (121, 60), (123, 55), (125, 55), (127, 50), (129, 50), (251, 50)],
        'whirl-1': [(131, 60), (133, 60), (135, 60), (137, 60), (139, 60), (141, 50), (145, 50), (251, 40)],
        'whirl-2': [(99, 65), (103, 65), (107, 65), (109, 65), (111, 60), (115, 60), (119, 60)],
        'whirl-out-0': [(135, 60), (137, 60), (139, 60), (141, 60), (145, 60), (147, 60), (251, 80)],
        'whirl-out-1': [(121, 60), (123, 60), (125, 60), (127, 60), (129, 60), (133, 60), (251, 80)],
    }},
    # 막기: 존마다 (자세 잡기, 들어 올리기, 접촉, 튕겨 냄, 버팀). 불꽃이 그려진 프레임은 쓰지 않는다
    'hero-guard': {'pivot': [83, 162], 'clips': {
        'idle': [(3, 160), (8, 160), (11, 160), (15, 160), (19, 160), (24, 160)],
        'open': [(287, 90)],
        '0-turn': [(47, 90)], '0-load': [(146, 90)], '0-contact': [(167, 90)], '0-press': [(182, 90)], '0-exit': [(176, 90)],
        '1-turn': [(41, 90)], '1-load': [(44, 90)], '1-contact': [(47, 90)], '1-press': [(50, 45), (53, 45)], '1-exit': [(50, 90)],
        '2-turn': [(269, 90)], '2-load': [(272, 90)], '2-contact': [(41, 90)], '2-press': [(44, 90)], '2-exit': [(44, 90)],
        '3-turn': [(266, 90)], '3-load': [(269, 90)], '3-contact': [(272, 90)], '3-press': [(275, 90)], '3-exit': [(278, 90)],
        '4-turn': [(269, 90)], '4-load': [(272, 90)], '4-contact': [(275, 90)], '4-press': [(278, 45), (281, 45)], '4-exit': [(287, 90)],
        '5-turn': [(230, 90)], '5-load': [(232, 90)], '5-contact': [(234, 90)], '5-press': [(236, 90)], '5-exit': [(234, 90)],
        '6-turn': [(191, 90)], '6-load': [(194, 90)], '6-contact': [(227, 90)], '6-press': [(224, 90)], '6-exit': [(221, 90)],
        '7-turn': [(227, 90)], '7-load': [(230, 90)], '7-contact': [(232, 90)], '7-press': [(234, 90)], '7-exit': [(232, 90)],
        '8-turn': [(224, 90)], '8-load': [(227, 90)], '8-contact': [(230, 90)], '8-press': [(221, 90)], '8-exit': [(224, 90)],
    }},
    'liv-guard': {'pivot': [83, 162], 'clips': {
        'idle': [(2, 160), (6, 160), (10, 160), (14, 160), (18, 160), (22, 160)],
        'open': [(287, 90)],
        '0-turn': [(107, 90)], '0-load': [(113, 90)], '0-contact': [(116, 90)], '0-press': [(119, 90)], '0-exit': [(122, 90)],
        '1-turn': [(239, 90)], '1-load': [(242, 90)], '1-contact': [(107, 90)], '1-press': [(62, 90)], '1-exit': [(62, 90)],
        '2-turn': [(236, 90)], '2-load': [(239, 90)], '2-contact': [(242, 90)], '2-press': [(245, 90)], '2-exit': [(62, 90)],
        '3-turn': [(113, 90)], '3-load': [(116, 90)], '3-contact': [(122, 90)], '3-press': [(128, 90)], '3-exit': [(143, 90)],
        '4-turn': [(257, 90)], '4-load': [(266, 90)], '4-contact': [(269, 90)], '4-press': [(272, 45), (275, 45)], '4-exit': [(287, 90)],
        '5-turn': [(233, 90)], '5-load': [(236, 90)], '5-contact': [(239, 90)], '5-press': [(266, 90)], '5-exit': [(269, 90)],
        '6-turn': [(179, 90)], '6-load': [(182, 90)], '6-contact': [(185, 90)], '6-press': [(188, 90)], '6-exit': [(206, 90)],
        '7-turn': [(116, 90)], '7-load': [(122, 90)], '7-contact': [(128, 90)], '7-press': [(140, 90)], '7-exit': [(143, 90)],
        '8-turn': [(224, 90)], '8-load': [(233, 90)], '8-contact': [(236, 90)], '8-press': [(233, 90)], '8-exit': [(230, 90)],
    }},
    # 큰 막기(중간·먼 거리): 돌진, 칼을 뒤로 돌려 올리기, 깊게 낮추기. 영상에서는 몸이 옆으로 흐르므로
    # step(접촉 그림을 옮길 칸 픽셀)만큼 당기고, 앞뒤 그림의 몸통도 그 자리에 맞춘다. 불꽃이 그려진 프레임은 쓰지 않는다
    'hero-wide': {'pivot': [83, 162], 'step': [4, -40, -10, -4, -16, 2, 4, 2, -2], 'clips': {
        '0-turn': [(228, 36), (230, 36)], '0-load': [(232, 60)], '0-contact': [(154, 90)], '0-press': [(174, 55), (176, 55)], '0-exit': [(148, 90)],
        '1-turn': [(67, 36), (69, 36)], '1-load': [(70, 60)], '1-contact': [(73, 90)], '1-press': [(76, 50), (79, 50), (130, 50)], '1-exit': [(130, 90)],
        '2-turn': [(235, 36), (238, 36)], '2-load': [(241, 60)], '2-contact': [(178, 90)], '2-press': [(180, 55), (181, 55)], '2-exit': [(166, 90)],
        '3-turn': [(67, 36), (68, 36)], '3-load': [(69, 60)], '3-contact': [(172, 90)], '3-press': [(174, 55), (175, 55)], '3-exit': [(169, 90)],
        '4-turn': [(265, 36), (271, 36)], '4-load': [(274, 60)], '4-contact': [(276, 90)], '4-press': [(278, 55), (280, 55)], '4-exit': [(283, 90)],
        '5-turn': [(241, 36), (244, 36)], '5-load': [(247, 60)], '5-contact': [(220, 90)], '5-press': [(181, 55), (184, 55)], '5-exit': [(224, 90)],
        '6-turn': [(178, 36), (180, 36)], '6-load': [(181, 60)], '6-contact': [(184, 90)], '6-press': [(187, 50), (220, 50), (224, 50)], '6-exit': [(199, 90)],
        '7-turn': [(229, 36), (232, 36)], '7-load': [(235, 60)], '7-contact': [(180, 90)], '7-press': [(181, 55), (184, 55)], '7-exit': [(187, 90)],
        '8-turn': [(244, 36), (247, 36)], '8-load': [(250, 60)], '8-contact': [(264, 90)], '8-press': [(270, 50), (274, 50), (276, 50)], '8-exit': [(274, 90)],
    }},
    'liv-wide': {'pivot': [83, 162], 'step': [-38, 4, -8, -24, -8, 4, -24, 0, 4], 'clips': {
        '0-turn': [(52, 36), (55, 36)], '0-load': [(56, 60)], '0-contact': [(58, 90)], '0-press': [(67, 55), (70, 55)], '0-exit': [(73, 90)],
        '1-turn': [(109, 36), (112, 36)], '1-load': [(115, 60)], '1-contact': [(118, 90)], '1-press': [(121, 55), (124, 55)], '1-exit': [(127, 90)],
        '2-turn': [(265, 36), (268, 36)], '2-load': [(271, 60)], '2-contact': [(274, 90)], '2-press': [(276, 55), (277, 55)], '2-exit': [(280, 90)],
        '3-turn': [(250, 36), (256, 36)], '3-load': [(259, 60)], '3-contact': [(271, 90)], '3-press': [(274, 55), (276, 55)], '3-exit': [(277, 90)],
        '4-turn': [(115, 36), (116, 36)], '4-load': [(118, 60)], '4-contact': [(121, 90)], '4-press': [(124, 55), (127, 55)], '4-exit': [(130, 90)],
        '5-turn': [(247, 36), (253, 36)], '5-load': [(259, 60)], '5-contact': [(262, 90)], '5-press': [(265, 55), (268, 55)], '5-exit': [(271, 90)],
        '6-turn': [(184, 36), (187, 36)], '6-load': [(190, 60)], '6-contact': [(192, 90)], '6-press': [(193, 50), (244, 50), (247, 50)], '6-exit': [(202, 90)],
        '7-turn': [(55, 36), (57, 36)], '7-load': [(58, 60)], '7-contact': [(73, 90)], '7-press': [(109, 50), (115, 50), (118, 50)], '7-exit': [(115, 90)],
        '8-turn': [(256, 36), (259, 36)], '8-load': [(262, 60)], '8-contact': [(265, 90)], '8-press': [(268, 55), (271, 55)], '8-exit': [(274, 90)],
    }},
}


def shrink(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    assert a.shape == (720, 720, 3), path
    block = a.reshape(CELL, 4, CELL, 4, 3).transpose(0, 2, 1, 3, 4)[:, :, 1:3, 1:3]
    return np.median(block.reshape(CELL, CELL, 4, 3), axis=2)


def body(a, navy=1.5, speck=3):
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
        if cut or m.sum() < speck or (c.max() < 75 and c[2] - c[0] > 7):  # 잡티와 남색 먼지
            fg[m] = False
    return fg


def grade(a, pairs):
    src, dst = (np.array([p[k] for p in pairs], float) for k in (0, 1))
    d = ((a[:, None] - src[None]) ** 2).sum(2) + 6
    w = d ** -2
    return a + (w[..., None] * (dst - src)[None]).sum(1) / w.sum(1)[:, None]


def slide(meta, step, cells):
    """막기 한 번(존 하나)의 그림들이 옆으로 튀지 않게 그림마다 옮길 칸 픽셀(dx)을 적는다."""
    trunk = [float(np.median(np.nonzero(c[..., 3])[1])) for c in cells]
    for zone, move in enumerate(step):
        clip = lambda beat: meta['clips'][f'{zone}-{beat}']
        hit = trunk[clip('contact')['frames'][0]] + move
        for beat, near in (('turn', (.35, .6)), ('load', (.85,)), ('contact', (1,)), ('press', (1, .9, .6)), ('exit', (.55,))):
            c = clip(beat)
            c['dx'] = [move if beat == 'contact' else round(80 + (hit - 80) * k - trunk[i]) for i, k in zip(c['frames'], near)]


def center(meta, cells):
    """도는 그림마다 딛는 발을 대기 자리에 맞춘다. 밝은 칼 궤적은 빼고 다리 높이의 몸만 잰다."""
    def foot(i):
        leg = cells[i][135:]
        return float(np.median(np.nonzero((leg[..., 3] > 0) & (leg[..., :3].max(2) < 150))[1]))
    whirls = {k: c for k, c in meta['clips'].items() if k.startswith('whirl')}
    if whirls:
        rest = foot(whirls['whirl-out-0']['frames'][-1])  # 마무리의 끝 그림이 대기 자세다
        for c in whirls.values():
            c['dx'] = [round(rest - foot(i)) for i in c['frames']]


def main(args):
    meta = json.loads((OUT / 'reel.json').read_text()) if (OUT / 'reel.json').exists() else {}
    for arg in args:
        who, folder = arg.split('=', 1)
        spec = REELS[who]
        fighter = who.split('-')[0]
        used, at, cells = [], {}, []
        for n in sorted({n for clip in spec['clips'].values() for n, _ in clip}):
            a = shrink(Path(folder) / f'{n:03d}.png')
            m = body(a, 4 if fighter == 'liv' else 1.5, 14 if 'step' in spec else 3)  # 리브의 검은 장화는 배경에 더 가깝다
            if fighter == 'hero':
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
        if fighter == 'liv':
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
        if 'step' in spec:
            slide(meta[who], spec['step'], cells)
        center(meta[who], cells)
        print(who, len(used), sheet.size, (OUT / f'{who}.webp').stat().st_size // 1024, 'KiB')
    (OUT / 'reel.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')


main(sys.argv[1:])
