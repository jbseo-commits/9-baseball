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
MOVES = {'hero': {'-lunge': [(7, 32), (48, 60), (79, 106)], '-plunge': [],  # 예전 일섬. 자리만 남긴다
                   '-raise': [(1, 34), (56, 98)],
                  '-thrust': [(12, 30), (56, 68), (102, 114)], '-drive': [(44, 96), (128, 144)],
                  '-retreat': [(44, 104), (116, 144)], '-cleave': [(40, 134)],
                  '-brand': [(56, 68), (71, 74), (117, 124), (128, 135)], '-ink': [(46, 57), (65, 72), (106, 120)],
                  '-oath': [(47, 47), (58, 59), (73, 77), (80, 80), (129, 129), (132, 133), (136, 141)],
                  '-moon': [(54, 60), (62, 64), (74, 98), (101, 105), (107, 124)], '-spear': [(80, 80), (86, 86), (88, 88), (90, 90), (92, 92), (125, 129)],
                  '-shield': [(20, 26), (41, 53), (59, 59), (65, 68), (83, 89), (92, 98), (104, 104), (119, 122), (128, 134), (139, 147), (170, 170), (206, 230), (242, 242), (247, 248)],
                  '-lance': [(1, 103)], '-eclipse': [(1, 118)], '-lunar': [(41, 120)], '-crimson': [(56, 117)],
                  '-bramble': [(36, 171)], '-gate': [(90, 108), (142, 168)], '-skim': [(65, 95)], '-beacon': [(42, 122)],
                  '-soar': [(137, 177)], '-charge': [(11, 103)]},
         'liv': {'-dash': [(44, 56), (69, 130)], '-vine': [(34, 48), (51, 52), (59, 89), (126, 136)],
                 '-chain': [(28, 34), (41, 50), (53, 53), (73, 76), (79, 80), (98, 98), (101, 104), (118, 126)], '-crash': [(14, 42), (50, 58), (77, 86), (88, 118)],
                 '-dance': [(18, 20), (25, 31), (33, 34), (36, 36), (41, 60), (94, 94), (96, 99), (101, 128)], '-storm': [(60, 66), (68, 99), (102, 107), (112, 116), (130, 130), (135, 135)],
                 '-shield': [(18, 60), (75, 84), (90, 129), (138, 141), (147, 153), (174, 198)],
                 '-anchor': [(10, 118)], '-petal': [(1, 109)], '-wreath': [(44, 126)], '-whirl': [(16, 117)],
                 '-coil': [(45, 147)], '-bloom': [(81, 150), (159, 188)], '-duck': [(13, 51)], '-sunbeam': [(42, 118)],
                 '-soar': [(129, 173)], '-gale': [(51, 87)]}}
# 배경과 빛이 함께 그려진 카드 동작 영상. 칼과 낫이 지나간 자취는 원본 그대로 남긴다
SCENES = ('brand', 'ink', 'oath', 'vine', 'chain', 'crash', 'moon', 'spear', 'dance', 'storm', 'shield', 'lance', 'eclipse', 'anchor', 'petal', 'lunar', 'crimson', 'wreath', 'whirl',
          'bramble', 'gate', 'coil', 'bloom', 'skim', 'duck', 'beacon', 'sunbeam',
          'soar', 'charge', 'gale')
FAR = {'thrust': 12}  # 다른 영상보다 왼쪽에 서 있는 만큼 칸을 옮긴다


def lift(film, n, a):
    """배경색이 영상마다 다른 네 영상에서 몸을 뗀다. 배경과 바닥은 푸르고 어둡다."""
    hi, cool = a.max(2), a[..., 2] - a[..., 0]
    near = np.abs(a - np.median(a[:12, :12].reshape(-1, 3), axis=0)).max(2) < 12
    back = near | ((hi < (62 if film == 'drive' else 46)) & (cool > (7 if film == 'drive' else 4)))
    lab, n_ = nd.label(back)
    size = np.bincount(lab.ravel(), minlength=n_ + 1)
    edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    drop = size > 26
    drop[edge] = True
    drop[0] = False
    m = ~drop[lab]
    red = (a[..., 0] - a[..., 1] > 45) & (a[..., 0] - a[..., 2] > 30)
    x = np.arange(CELL)[None]
    if film == 'thrust':  # 칼끝에 뭉친 빛과 고리는 게임 이펙트로 그린다
        steel = (a.min(2) > 105) & ~(a[..., 0] - a[..., 1] > 60)
        gold = (hi > 95) & (a[..., 0] - a[..., 2] > 30) & (a[..., 0] - a[..., 1] < 58) & (x < 108)
        blade = nd.binary_dilation(steel | gold, np.ones((3, 3)))
        m &= (x <= (84 if n < 70 else 96)) | (blade & ~(red & ~gold & (a[..., 0] - a[..., 1] > 62)))
        if 40 < n < 70:
            m[:, 104:] = False
            # 빛 둘레의 검붉은 그늘: 밝은 그림에서 두 칸 넘게 떨어진 어두운 도트
            y = np.arange(CELL)[:, None]
            m &= ~((x > 62) & (y < 118) & ~nd.binary_dilation((hi > 52) & ~red, np.ones((5, 5))))
    if film == 'drive':
        m[168:] = False
    if film == 'dash':  # 속도선과 발끝의 불꽃은 게임 이펙트로 그린다
        flat = m & ~nd.binary_opening(m, np.ones((3, 1)))
        m &= ~(nd.binary_dilation(nd.binary_opening(flat, np.ones((1, 6))), np.ones((1, 3))) & (x < 70))
        y = np.arange(CELL)[:, None]
        spark = (a[..., 0] > 190) & (a[..., 1] > 110) & (a[..., 2] < 130) & (y > 146)
        m &= ~nd.binary_dilation(spark, np.ones((3, 3)))
    lab, n_ = nd.label(m, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), minlength=n_ + 1)
    size[0] = 0
    return lab == size.argmax()


def scene(folder, film, n, a):
    """달, 땅, 연기, 흩날리는 조각이 있는 영상에서 몸과 무기, 무기의 자취만 뗀다."""
    hi, lo, cool = a.max(2), a.min(2), a[..., 2] - a[..., 0]
    y, x = np.arange(CELL)[:, None], np.arange(CELL)[None]
    sky = np.median(a[:12, :12].reshape(-1, 3), axis=0)
    back = (np.abs(a - sky).max(2) < 13) | ((hi < 52) & (cool > 5))
    if film == 'ink':  # 달무리와 바닥 그림자. 먹빛 자취는 푸른 기가 없다
        back = (back | ((hi < 105) & (cool > 14))) & (hi > 13)
    lift_y = 0
    if film == 'ink' or film == 'oath' and n < 100:
        plate = kit['shrink'](folder / ('140.png' if film == 'ink' else '032.png'))
        disc = nd.binary_closing((plate.min(2) > 95) & (y < 100) & ((x > 95) if film == 'ink' else (x > 0)), np.ones((9, 9)))
        lab, k = nd.label(disc)
        disc = nd.binary_dilation(nd.binary_fill_holes(lab == np.bincount(lab.ravel())[1:].argmax() + 1), iterations=2)
        best = (0, 0)
        if film == 'oath':  # 카메라가 움직인 만큼 달을 옮겨 맞춘다
            near = lambda d: np.abs(np.roll(plate, d, (0, 1)) - a).max(2)[np.roll(disc, d, (0, 1))]
            best = max(((i, j) for i in range(-14, 8) for j in range(-14, 15)), key=lambda d: (near(d) < 16).mean())
        moon = np.roll(disc, best, (0, 1))
        same = np.roll(plate.min(2) > 95, best, (0, 1)) & (np.abs(np.roll(plate, best, (0, 1)) - a).max(2) < 30)
        pale = (lo > 105) & (np.abs(a[..., 0] - a[..., 2]) < 42)
        if film == 'oath':
            pale &= ~((lo > 205) & (nd.uniform_filter((lo > 205).astype(float), (9, 1)) > .5))
        back |= moon & (same | (((y < 80) | (x < (90 if n < 50 else 84)) | (x > (108 if n < 50 else 101))) & pale & nd.binary_opening(same | pale, np.ones((4, 4)))))
    if film == 'oath':
        row = np.median(np.concatenate([a[:, :14], a[:, -14:]], 1), 1)[:, None]  # 땅은 한 줄이 거의 같은 색이다
        rim = 100 + int(np.abs(np.diff(row[100:, 0, 0])).argmax())
        lift_y = 159 - rim
        back |= (y > rim) & (np.abs(a - row).max(2) < 14) | (y > rim + 1) & (hi < 44) | (hi < 80) & (cool > 8) & (y < 110)
        back |= nd.binary_opening((hi < 72) & (y > rim - 4), np.ones((1, 13)))
        ink = nd.binary_opening((hi < 20), np.ones((3, 3)))
        violet = (a[..., 2] - a[..., 1] > 22) & (hi < 125) & (a[..., 2] > a[..., 0])
        back |= nd.binary_dilation(ink | violet, np.ones((3, 3))) & (hi < 60) | violet
    if film == 'moon':
        cream = (lo > 80) & (a[..., 0] - a[..., 2] > 8) & (a[..., 0] - a[..., 2] < 75) & (np.abs(a[..., 0] - a[..., 1]) < 26)
        wide = nd.binary_opening(cream, np.ones((5, 5)))
        moon = nd.binary_dilation(wide, np.ones((3, 3)), iterations=2) & (cream | (lo > 95) & (a[..., 0] - a[..., 2] > -4))
        back |= moon & ~((y > 118) | (y > 100) & (x < 88))
        rust = np.abs(a[..., 0] - a[..., 1])
        if n > 99:  # 뒤로 흐르는 푸른 속도선. 칼의 빛은 밝은 곳만 남긴다
            beam = (lo > np.where(x < 118, 95, 120)) & (x > 78) & (np.abs(y - 100) < np.where(x < 118, 5, 34))
            back |= ((cool > 3) | (hi < 34)) & ~beam & ((x > 90) | (x < 30) | (cool > 12))
            lift_y = 6
            back |= (y < 67) | (y > 162) | (y > 128) & (x < 28) | (y > 136) & (x < 90) & (hi > 52) & (np.abs(cool) < 26)
        else:  # 달무리와 보랏빛 안개
            my, mx = np.nonzero(wide)
            cy, cx = (my.min() + my.max()) / 2, (mx.min() + mx.max()) / 2
            far = np.hypot(y - cy, x - cx) - (my.max() - my.min()) / 2
            back |= (far > -4) & (far < 13) & (hi < 125) & (rust < 11)
            back |= (cool > 13) & (hi < 90) & (y > 60) & (y < 152) & (x < 40) | (y > 118) & (cool > 17) & (hi > 30) & (hi < 120)
            back |= (y > 146) & (hi < 14)
    if film == 'moon' and 65 < n < 100 or film == 'gate' and n > 130:  # 새 카드의 장면: 남은 달무리와 달 조각, 연기
        disc = (lo > 80) & (a[..., 0] - a[..., 2] > 8) & (a[..., 0] - a[..., 2] < 75) & (np.abs(a[..., 0] - a[..., 1]) < 26) & (y < 112)
        my, mx = np.nonzero(nd.binary_opening(disc, np.ones((7, 7))))
        r = 52 if film == 'moon' else 62
        cy, cx = my.min() + r, (mx.max() - r if film == 'moon' else mx.min() + r)
        far = np.hypot(y - cy, x - cx) - r
        back |= (far > -7) & (far < 17) & (hi < 135) & (cool < 8) & ((x > 100) | (y < 40) if film == 'moon' else (x < 66) | (y < 62))
        if film == 'moon':  # 머리 옆에 남는 달무리: 회색이고, 머리카락은 붉은 기가 돈다
            back |= (x < 80) & (y < 64) & (hi > 40) & (hi < 160) & (np.abs(a[..., 0] - a[..., 1]) < 8) & (cool < 16)
        if film == 'gate':
            back |= disc & (lo > 96) & (cool < -8) & (x < 100) | (x < 46) & (cool < 4)
    if film == 'spear':
        flat = a[..., 0] - a[..., 1]
        back |= (flat > 8) & (a[..., 1] < 34) & (hi < (150 if n < 100 else 105)) & (cool > -90)
        if n < 100:
            back |= (y > 145) | (y > 126) & (x < 52) & (flat < 62) | (y > 118) & (hi < 85) & (cool > (4 if n < 100 else 99))
            lift_y = 11
        else:
            back |= (hi < 84) & (cool > -2) | (y > 154)
            lift_y = 8
    if film == 'dance':
        lift_y = 4
    if film == 'dance' and n > 80:
        back |= (hi < 60) & (cool > -2)
    if film == 'storm':
        back |= (y > 158) & (hi < 60) | (y > 148) & (n < 59)
        yellow = a[..., 0] - a[..., 2]
        back |= (a[..., 2] < 27) & (yellow > 16) & (hi < 150)  # 빛 둘레의 누런 그늘
        if 100 < n < 109:
            back |= (yellow > 96) & (hi < 205) | (x < 12 + (y * 11 // 3) % 17) & (y > 84)
    if film == 'shield':  # 화살을 쳐 내는 영상: 날아오는 화살과 먼지는 게임이 그린다
        tan = (a[..., 0] - a[..., 2] > 14) & (a[..., 0] - a[..., 2] < 62) & (hi > 50) & (hi < 190) & (np.abs(a[..., 0] - a[..., 1]) < 45)
        if folder.name.startswith('hero'):
            back |= (y > 128) & (np.abs(cool) < 26) & (hi > 44) & (hi < 150) & ((x < 34) | (x > 122))
            back |= tan & (x > 128)
            back |= (n == 248) & (x > 160) & (y > 78)
            back |= (y > 122) & (x < 38) & (np.abs(cool) < 44) & (hi > 55) & (hi < 165) & (a[..., 0] - a[..., 1] < 40)
        else:
            back |= (hi < 62) & (cool > 9) | (y > 157) & (hi < 60)
            back |= (a[..., 0] - a[..., 1] > 34) & (a[..., 1] < 120) & (hi < 215) & (x > 118) & (a[..., 2] > 26)
    if film == 'eclipse':  # 달은 떼어 낸다. 머리카락 사이의 달, 달무리, 왼쪽 끝에 남는 조각
        pale = (lo > 62) & (np.abs(a[..., 0] - a[..., 2]) < 40) & (np.abs(a[..., 0] - a[..., 1]) < 24)
        core = nd.binary_opening(pale & (lo > 84) & (y < 108) & (x < 116), np.ones((5, 5)))
        blade = (np.abs(y - (85 if n < 84 else 94)) < 5) & (x > 82)
        back |= nd.binary_dilation(core, np.ones((3, 3)), iterations=3) & pale & ~blade
        back |= (x < 122) & (y < 50) | (x > (92 if n < 84 else 82)) & (x < 122) & (y < (76 if n < 84 else 66)) & (n < 125) | (x < 19) & (y < 84)
        rust = np.abs(a[..., 0] - a[..., 1])
        back |= (n > 7) & (hi > 26) & (hi < 100) & (np.abs(cool) < 26) & (rust < 9) & ((x < 30) & (y < 112) | (x > 78) & (x < 118) & (y > 66) & (y < 84) & (n > 84) | (n < 84) & (y > 96) & (y < 112) & (x < 62))
        if n > 84:  # 멀리 번지는 보랏빛 그늘과 먼지
            back |= (hi < 96) & (cool > 8) & (x > 104) | (y > 128) & (x < 46) & (np.abs(cool) < 24) & (hi > 40) & (rust < 8)
            back |= (y < 72) & (x > 100) & (x < 128) & (hi < 105) & (rust < 14) | pale & (lo > 90) & (x < 74) & (y > 68) & (y < 114)
    tan = (a[..., 0] - a[..., 2] > 14) & (a[..., 0] - a[..., 2] < 66) & (hi > 50) & (hi < 200) & (np.abs(a[..., 0] - a[..., 1]) < 48)
    smoke = (np.abs(cool) < 26) & (hi > 40) & (hi < 175) & (np.abs(a[..., 0] - a[..., 1]) < 20)
    if film in ('bramble', 'skim'):  # 날아오는 화살과 먼지는 게임이 그린다
        back |= (hi < 54) & (cool > 2)
        back |= (y > 118) & smoke & ((x < 40) | (x > 124)) | tan & (x > 132) | (x > 122) & (y < 76) & (n > 37) & ((n < 45) | (n > 144) & (n < 150)) | (x > 124) & (y > 96) & (y < 124) & (n > 144) & (n < 154)
        lift_y = 4
    if film == 'gate':  # 노란 달
        moon = (a[..., 0] - a[..., 2] > 12) & (a[..., 0] - a[..., 2] < 62) & (np.abs(a[..., 0] - a[..., 1]) < 17) & (lo > 58)
        core = nd.binary_opening(moon, np.ones((5, 5)))
        lab, k = nd.label(core)
        if k:
            core = np.isin(lab, np.nonzero(np.bincount(lab.ravel())[1:] > 120)[0] + 1)
        back |= nd.binary_dilation(core, np.ones((3, 3)), iterations=3) & moon
        back |= (hi < 54) & (cool > 2) | tan & (x > 132) | (y > 126) & smoke & ((x < 40) | (x > 124))
        back |= (a[..., 0] - a[..., 1] > 40) & (x > 128)
        back |= ((x > 70) | (x > 46) & (y < 62)) & (hi > 26) & (hi < 84) & (np.abs(cool) < 28) & (np.abs(a[..., 0] - a[..., 1]) < 11)  # 달무리
        lift_y = 4
    if film in ('coil', 'bloom', 'duck', 'sunbeam', 'beacon'):
        back |= (hi < 70) & (cool > 8) | (hi < 46) & (cool > 1)
    if film == 'coil':
        back |= (tan | smoke) & ((x > 112) & (y < 82) & (n > 46) & (n < 68) | (x > 104) & (y < 130) & (n > 74) & (n < 106)) | (x > 118) & (y < 146) & (n > 74) & (n < 97)
        back |= (y > 154) & (hi < 92) & (cool > -20) | (y > 134) & smoke & ((x < 44) | (x > 124)) | smoke & (x > 134) & (hi > 90)
        lift_y = 2
    if film == 'bloom':
        back |= (tan | smoke) & (x > 134)
        if n > 156:  # 꽃잎 사이의 어두운 번짐
            back |= (hi < 112) & (y < 74) | (hi < 96) & ((x > 136) | (x < 40)) & (y < 156)
    if film == 'duck':
        back |= (a[..., 0] - a[..., 2] > 50) & (np.abs(a[..., 0] - a[..., 1]) < 46) & (hi < 118) & (a[..., 2] < 40)
    if film in ('soar', 'charge', 'gale'):
        who = folder.name[:4]
        dust = smoke & (hi > 84)
        back |= ((hi < 46) & (cool > 6) if who == 'hero' else (hi < 54) & (cool > 1)) | (y > 112) & dust & ((x < 58) | (x > 116)) | (y > 150) & dust
        back |= tan & (x > 126) & (hi < 170) | (y > 164) & (hi < 90) & (a[..., 0] - a[..., 1] < 50)
        flat = a[..., 0] - a[..., 1]
        if who == 'hero' and (film == 'soar' and n > 149 or film == 'charge' and n > 41):  # 빛 둘레의 검붉은 그늘
            back |= (a[..., 1] < 44) & (hi < 142) & (flat > 6) & ((x > (108 if n > 84 and film == 'charge' else 112 if film == 'charge' else 100)) | (y < 44))
            back |= (y > 150) & (a[..., 1] < 40) & (hi < 165) & (film == 'soar')
        if who != 'hero' and film == 'soar' and n > 139:
            back |= (hi < 112) & ((x > 108) | (y < 52)) & (np.abs(flat) < 60) | (x < 46) & (y > 118) & (hi < 175)
        if film == 'gale' and n > 52:
            back |= tan & (x > 100) & (y < 96) & (np.abs(flat) < 22) & (n > 58) & (n < 73) | (hi < 80) & ((x > 112) | (x < 40) | (y < 34))
        if film == 'soar' and n > 135:
            back |= (n < 150) & (y > 146) & (flat > 50) & (who == 'hero') | (n < 139) & (y > 158) & (hi < 110)  # 갈라진 바닥
            back |= (y > 136) & (n > 138) & (n < 149) & (who == 'hero')
        if film == 'soar' and who != 'hero' and 127 < n < 136:
            back |= (y > 138) | (x > 128) & (y > 120)
        if film == 'charge' and n < 36:  # 속도선은 게임이 그린다. 붉은 분신은 남긴다
            thin = ~nd.binary_opening(~back, np.ones((4, 1)))
            back |= thin & nd.binary_dilation(nd.binary_opening(thin & ~back, np.ones((1, 7))), np.ones((1, 3))) & ((x < 70) | (x > 118) | (y < 48))
            back |= (y < 44)
    if film == 'lunar':
        pale = (lo > 58) & (lo < 226) & (np.abs(a[..., 0] - a[..., 2]) < 48) & (np.abs(a[..., 0] - a[..., 1]) < 26)
        core = nd.binary_opening(pale & (lo > 84), np.ones((5, 5)))
        lab, k = nd.label(nd.binary_closing(core, np.ones((5, 5))))
        if k:
            big = np.bincount(lab.ravel())[1:]
            core &= np.isin(lab, np.nonzero(big > 90)[0] + 1)
        back |= nd.binary_dilation(core, np.ones((3, 3)), iterations=3) & pale & (lo < 214)
        back |= (y < 40) & (lo < 214) & (n < 95)
    if film == 'crimson':
        back |= (hi < 62) & (cool > 4) | (a[..., 0] - a[..., 1] > 8) & (a[..., 1] < 30) & (hi < 96) & ((x < 40) | (x > 126) | (y > 152))
        back |= (y > (112 if n > 92 else 140)) & (np.abs(cool) < 40) & (hi > 44) & (hi < 150) & (a[..., 0] - a[..., 1] < 34) & ((x < 50) | (x > 128) | (y > 154))
    if film in ('wreath', 'whirl'):
        back |= (hi < 58) & (cool > 2)
        back |= (hi < 88) & ((x < 52) | (x > 116)) & (cool > -62) & (n > (70 if film == 'wreath' else 40)) & (n < (108 if film == 'wreath' else 95))  # 고리 안쪽의 그늘
        if film == 'wreath' and n > 70:
            back |= (y > 112) & (hi > 50) & (hi < 128) & (cool < -14) & (np.abs(x - 83) > 13) & (n < 108)
    if film in ('anchor', 'petal', 'lance'):
        back |= (hi < 58) & (cool > 2)
    if film == 'lance':
        back |= (a[..., 0] - a[..., 1] > 8) & (a[..., 1] < 34) & (hi < 118) & ((x > 92) | (n > 53) & (np.abs(y - 88) < 22) & (x < 40))
        lift_y = 2
    if film == 'petal':
        back |= (lo > 120) & (np.abs(a[..., 0] - a[..., 2]) < 46) & (y > 146) | (n in (79, 82, 85)) & (x < 42) & (y > 138)
        lift_y = 3
    if film == 'anchor':
        lift_y = 3 if n < 84 else 6 if n < 87 else 12
    if film == 'chain':  # 발밑의 먼지
        back |= (y > 140) & (cool > -4) & (hi < 120) | (hi < 84) & (cool > -4)
    if film == 'crash':
        back |= (hi < 74) & (cool > 14)
        back |= (y > 140) & (cool > 0)
        if n > 95:  # 말뚝을 박을 때의 먼지와 빛기둥 둘레의 그늘
            back |= (y > 108) & ((x < 48) | (x > 120)) & (hi > 60) & (a[..., 0] - a[..., 2] < 92) & (a[..., 2] > 48) | (n > 97) & (hi < 96) & (y < 62) & (cool > -40)
    lab, k = nd.label(back)
    size = np.bincount(lab.ravel(), minlength=k + 1)
    edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    drop = size > 20
    drop[edge] = True
    drop[0] = False
    m = ~drop[lab]
    if film == 'oath':
        m &= ~(nd.binary_dilation(hi < 20, np.ones((2, 2))) & (nd.uniform_filter((hi < 24).astype(float), 5) > .7))
    sparks = film == 'shield' and folder.name.startswith('hero')
    if film in ('vine', 'chain', 'crash', 'brand', 'dance', 'storm', 'shield', 'anchor', 'petal', 'wreath', 'whirl', 'coil', 'bloom', 'sunbeam', 'gale') or film == 'soar' and folder.name.startswith('liv'):  # 빛 둘레의 어두운 번짐: 바깥에서부터 벗겨 낸다
        light = (a[..., 0] > 190) & (a[..., 0] - a[..., 2] > 60) if film == 'brand' else (a[..., 0] > 225) & (a[..., 1] > 170) & (a[..., 0] - a[..., 2] > 95)
        if film in ('dance', 'storm'):
            light |= (a[..., 0] > 185) & (a[..., 1] > 105) & (a[..., 0] - a[..., 2] > 102)
        dim = (hi < 125) & (hi > 30) & nd.binary_dilation(light, np.ones((3, 3)), iterations=12 if film == 'brand' else 11 if film == 'dance' else 7)  # 자루와 몸은 검은 외곽선이 막아 준다
        if sparks:  # 불꽃 둘레의 검은 번짐
            gold = (a[..., 0] > 205) & (a[..., 1] > 165) & (a[..., 0] - a[..., 2] > 40)
            clear = (x > 92) | (y < 60)  # 몸이 있는 쪽은 건드리지 않는다
            dim = clear & (hi < 80) & (a[..., 0] - a[..., 1] < 22) & nd.binary_dilation(gold & clear, np.ones((3, 3)), iterations=9)
            if n < 58 or 68 < n < 92 or 101 < n < 160 or n > 217 and n < 236:
                dim = np.zeros_like(dim)
        if film == 'brand':
            m &= (y < 163) | (hi > 90)
            dim = (hi < 125) & (a[..., 1] < 34) & (a[..., 0] - a[..., 1] > 8) if 69 < n < 78 else np.zeros_like(dim)
        m &= ~nd.binary_dilation(~m, iterations=14 if film == 'brand' else 10 if film == 'dance' or sparks else 5, mask=~m | dim, border_value=1)
    if film == 'dance' and n > 90 or film == 'storm' and (n > 100 or 67 < n < 71) or film == 'soar' and (139 if folder.name[:4] != 'hero' else 149) < n < 165 or film == 'charge' and 41 < n < 54 or film == 'gale' and n > 52 or film == 'crimson' and n > 73 or film == 'wreath' and n > 70 or film == 'whirl' and n > 40:  # 빛 둘레의 고른 그늘. 몸은 외곽선과 무늬가 있어 고르지 않다
        rough = np.sqrt(np.maximum(0, nd.uniform_filter(hi ** 2, 3) - nd.uniform_filter(hi, 3) ** 2))
        m &= ~nd.binary_dilation(~m, iterations=16, mask=~m | (hi < 92) & (rough < 8.5), border_value=1)
        m = nd.binary_opening(m, np.ones((2, 2))) | m & (hi > 105)
    lab, k = nd.label(m, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), minlength=k + 1)
    size[0] = 0
    if film in ('eclipse', 'anchor', 'petal', 'lance', 'lunar', 'crimson', 'wreath', 'whirl', 'bramble', 'gate', 'coil', 'bloom', 'beacon', 'sunbeam', 'soar', 'charge', 'gale'):  # 빛에 끊긴 무기도 함께 남긴다
        return np.isin(lab, np.nonzero(size >= 48)[0]), lift_y
    return lab == size.argmax(), lift_y


def roof(up):
    y = np.arange(CELL)[:, None, None]
    return ((y >= up) & (y < CELL + up)).astype('uint8')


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
    film = who.split('-')[-1]
    if film in ('thrust', 'drive', 'retreat', 'cleave', 'dash'):
        m = lift(film, n, a)
        glow = m & (a[..., 0] > 185) & (a[..., 0] - a[..., 1] > 62) if film == 'cleave' else np.zeros_like(m)
        keep = a[glow].copy()
        if who.startswith('hero'):
            a[m] = kit['grade'](a[m], kit['HERO'])
        a[glow] = keep  # 칼이 지나간 붉은 자취는 제 색을 지킨다
        shift = FAR.get(film, 0) if film != 'retreat' else int(round(80 - np.median(np.nonzero(m & ~((a[..., 0] - a[..., 1] > 26) & (a[..., 1] < 46)) if 59 < n < 105 else m)[1])))  # 물러나는 거리는 게임이 옮긴다. 분신은 빼고 잰다
        out = np.dstack([a.clip(0, 255), m * 255.]).round().astype('uint8') * m[..., None]
        out = np.roll(out, shift, 1)
        if shift > 0:
            out[:, :shift] = 0
        elif shift < 0:
            out[:, shift:] = 0
        return out
    if film in SCENES:
        m, up = scene(Path(folder) / who, film, n, a)
        side = np.arange(CELL)[None] > 113
        glow = m & (side if film == 'ink' and 66 < n < 74 else ((a[..., 0] > 150) & (a[..., 0] - a[..., 1] > 62)) if film in ('brand', 'spear', 'lance', 'crimson', 'bramble', 'beacon', 'skim', 'charge') or film == 'soar' and who.startswith('hero') or film == 'shield' and who.startswith('hero') else np.ones_like(m) & (a[..., 2] > a[..., 0] + 6) if film in ('moon', 'eclipse', 'lunar', 'gate') else (a[..., 0] > 205) & (a[..., 0] - a[..., 2] > 70) if who.startswith('liv') else np.zeros_like(m))
        keep = a[glow].copy()
        if who.startswith('hero'):
            a[m] = kit['grade'](a[m], kit['HERO'])
        a[glow] = keep
        if film in ('skim', 'duck') and m.any():  # 물러나는 거리는 게임이 옮긴다
            slide = int(round(80 - np.median(np.nonzero(m)[1])))
            a, m = np.roll(a, slide, 1), np.roll(m, slide, 1)
            m[:, :slide] = False if slide > 0 else m[:, :slide]
            if slide < 0:
                m[:, slide:] = False
        if film in ('beacon', 'sunbeam'):  # 빛기둥의 끝은 도트로 흩어 사라진다
            grid = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
            body = np.zeros_like(m)
            body[:, 74:98] = True
            yy = np.arange(CELL)[:, None]
            m &= body & (a.min(2) < 0) | (np.clip((yy - 4) / 46, 0, 1) > np.tile(grid, (45, 45)))
        return np.roll(np.dstack([a.clip(0, 255), m * 255.]).round().astype('uint8') * m[..., None], up, 0) * roof(up)
    if film in ('lunge', 'plunge', 'raise'):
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
        asked = {drawn[v] for v in wanted.get(who, ())}  # 앞 장과 같아 하나로 모인 그림도 함께 고른다
        use = [i for i, v in enumerate(keep) if v in stored or (cells[v].any() and (v >= FILM * len(SUFFIX) or not flag[i] & 1) and (who not in wanted or i in asked))]
        slot = {i: k for k, i in enumerate(use)}
        film = [slot.get(i, -1) for i in drawn]  # 영상 한 장 한 장이 어느 그림인가. 막기 불꽃이 그려진 장은 -1
        keep, trunk, flag, table = [keep[i] for i in use], [trunk[i] for i in use], [flag[i] for i in use], table[np.ix_(use, use)]
        # 대기와 이어지는 그림은 얼룩을 재운 것으로 쓴다. 이미 있는 시트의 그림은 막고 베는 순간에만 그대로 나온다
        fresh = [i for i, v in enumerate(keep) if v not in stored or who not in wanted or v in wanted[who]]
        boxes = {}
        for i in fresh:
            ys, xs = np.nonzero(cells[keep[i]][..., 3])
            boxes[i] = (int(xs.min()), int(ys.min()), int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1)
        width = next(w for w in (2048, 3072, 4096) if pack(boxes, w)[1] <= (2600 if w == 2048 else 3072 if w == 3072 else 4096))
        at, height = pack(boxes, width)
        sheet = np.zeros((height, width, 4), 'uint8')
        for i in fresh:
            (x, y), (l, t, w, h) = at[i], boxes[i]
            sheet[y:y + h, x:x + w] = cells[keep[i]][t:t + h, l:l + w]
        # 색은 전투 시트가 쓰는 색으로만 칠한다
        ink = set()
        for s in SUFFIX:
            a = np.asarray(Image.open(OUT / f'{who}{s}.webp').convert('RGBA'))
            ink |= {tuple(map(int, c)) for c in np.unique(a[a[..., 3] > 0][:, :3], axis=0)}
        if '-cleave' in MOVES[who]:  # 일도양단의 붉은 자취에 쓰는 색
            k = len(SUFFIX) + list(MOVES[who]).index('-cleave')
            glow = cells[k * FILM + 80:k * FILM + 90].reshape(-1, 4).astype(int)
            glow = glow[(glow[:, 3] > 0) & (glow[:, 0] > 185) & (glow[:, 0] - glow[:, 1] > 62)][:, :3].astype('uint8')
            pal = Image.fromarray(glow[None]).quantize(8, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).getpalette()[:24]
            ink |= {tuple(pal[i:i + 3]) for i in range(0, 24, 3)}
        # 달빛의 보라와 리브의 금빛: 자취에만 쓰는 색
        for s, pick in (('-moon', lambda c: c[:, 2] > c[:, 0] + 14), ('-storm', lambda c: (c[:, 0] > 150) & (c[:, 0] - c[:, 2] > 90)), ('-dance', lambda c: (c[:, 0] > 150) & (c[:, 0] - c[:, 2] > 90))):
            if s in MOVES[who]:
                k = len(SUFFIX) + list(MOVES[who]).index(s)
                glow = cells[k * FILM:(k + 1) * FILM].reshape(-1, 4).astype(int)
                glow = glow[glow[:, 3] > 0]
                glow = glow[pick(glow)][:, :3].astype('uint8')
                pal = Image.fromarray(glow[None]).quantize(6, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).getpalette()[:18]
                ink |= {tuple(pal[i:i + 3]) for i in range(0, 18, 3)}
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
