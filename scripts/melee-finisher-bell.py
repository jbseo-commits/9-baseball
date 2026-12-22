"""일섬 상징 컷의 종. 타이틀 원화(bell-gate-wide)의 종만 떼어 검은 화면에 다시 칠한다. 새로 그린 그림은 없다.

실행: python3 scripts/melee-finisher-bell.py  (Pillow, numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/melee/premiere/source/bell-gate-wide.png'
OUT = ROOT / 'assets/melee/finisher-bell-v1/bell.webp'
W, H = 400, 225
LEFT, TOP = 1367 - W // 2, 172 - H // 2

# 원화 위에서 직접 짚은 종의 외곽선 (4배 확대 좌표)
BELL = [(690, 196), (720, 184), (850, 184), (872, 188), (912, 198), (962, 232), (997, 292), (1020, 390), (1058, 495), (1112, 565),
        (1143, 625), (1140, 668), (1112, 696), (1040, 730), (950, 757), (852, 774), (850, 800), (828, 820), (800, 822),
        (772, 814), (760, 792), (756, 778), (690, 774), (600, 752), (515, 717), (463, 676), (459, 632), (480, 598),
        (522, 545), (560, 445), (584, 345), (604, 288), (632, 240), (664, 205)]
# 매단 쇠고리 (바깥 타원, 안쪽 구멍)
CROWN = [((706, 96, 792, 214), (732, 124, 766, 176)), ((776, 96, 862, 214), (802, 124, 836, 176))]
ROPE = [(783, 815), (799, 815), (799, 904), (783, 904)]
RAMP = [(0, (4, 3, 6)), (.16, (24, 11, 16)), (.34, (74, 33, 26)), (.55, (150, 82, 38)), (.76, (232, 164, 78)), (1, (255, 240, 200))]


def main():
    art = Image.open(SOURCE).convert('RGB').crop((LEFT, TOP, LEFT + W, TOP + H))
    mask = Image.new('L', (W * 4, H * 4))
    draw = ImageDraw.Draw(mask)
    for outer, hole in CROWN:
        draw.ellipse(outer, fill=255)
    for outer, hole in CROWN:
        draw.ellipse(hole, fill=0)
    draw.polygon(BELL, fill=255)
    draw.polygon(ROPE, fill=255)
    solid = np.asarray(mask.resize((W, H), Image.BOX), float) / 255 > .5

    rgb = np.asarray(art, float) / 255
    # 붉은 채널에 무게를 둬 청동은 살리고 파란 빗줄기는 가라앉힌다
    value = rgb @ np.array([.72, .3, -.02])
    lo, hi = np.percentile(value[solid], [4, 99.4])
    value = np.clip((value - lo) / (hi - lo), 0, 1) ** .86
    # 왼쪽 위에서 오는 한 줄기 빛. 아래와 오른쪽은 어둠에 잠긴다
    yy, xx = np.mgrid[0:H, 0:W]
    light = np.clip(1.24 - ((xx - 172) / 205) ** 2 * .75 - np.clip((yy - 128) / 120, 0, 1) * .42, .3, 1.24)
    value = np.clip(value * light, 0, 1)
    # 외곽선 한 픽셀을 밝혀 검은 화면에서도 실루엣이 먼저 읽히게 한다
    inner = np.asarray(Image.fromarray((solid * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)), float) > 0
    rim = solid & ~inner
    # 빛을 받는 쪽은 밝고 반대쪽은 끊긴다. 매단 쇠고리에는 테두리를 두르지 않는다
    side = np.clip(1.05 - np.clip(xx - 150, 0, None) / 190, .3, 1) * np.where((xx * 7 + yy * 3) % 11 < 2, .55, 1)
    rim &= yy > 50
    value[rim] = np.maximum(value[rim], (.5 * side)[rim])
    value *= np.clip((yy - 18) / 34, 0, 1)
    steps = 15
    value = np.round(value * steps) / steps

    stops = np.array([s for s, _ in RAMP])
    out = np.stack([np.interp(value, stops, [c[i] for _, c in RAMP]) for i in range(3)], -1)
    out[~solid] = 0
    rgba = np.dstack([out, solid * 255.0]).round().astype('uint8')
    OUT.parent.mkdir(exist_ok=True)
    Image.fromarray(rgba, 'RGBA').save(OUT, lossless=True, quality=100, method=6)


if __name__ == '__main__':
    main()
