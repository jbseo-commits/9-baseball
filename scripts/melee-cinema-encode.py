"""작가가 준 필살기 영상을 전체판과 3초 편집판으로 만든다 (src/melee/art/cinema.js).

  python3 scripts/melee-cinema-encode.py <폴더>   (폴더 안에 <이름>/%03d.png, 24fps)

소리는 넣지 않는다. 장 번호는 1부터 센다. 편집판은 준비를 줄이고 정점은 제 속도로 둔다.
"""
import subprocess, sys, tempfile
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'assets/melee/cinema'
CUTS = {
    'hero-thorn': [(47, 56), (62, 98), (99, 123)],   # 웅크림 / 칼에 불이 붙고 돌진 / 폭발
    'hero-moon': [(58, 70), (94, 114), (139, 176)],  # 칼을 치켜듦 / 달을 꿰는 찌르기 / 사슬과 자물쇠가 부서짐
    'liv-thorn': [(44, 60), (71, 83), (92, 131)],    # 가시 원무 / 꽃잎이 터짐 / 크게 돌려 내리침
    'liv-chain': [(31, 41), (65, 86), (98, 134)],    # 갈고리를 꽂음 / 회오리 / 사슬을 당겨 폭발
}


def encode(pattern, out):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '24', '-i', str(pattern), '-an', '-map_metadata', '-1',
                    '-c:v', 'libx264', '-profile:v', 'high', '-crf', '26', '-preset', 'veryslow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)], check=True)
    print(out.name, out.stat().st_size // 1024, 'KiB')


def main(folder):
    OUT.mkdir(parents=True, exist_ok=True)
    for name, cuts in CUTS.items():
        src = Path(folder) / name
        encode(src / '%03d.png', OUT / f'{name}.mp4')
        with tempfile.TemporaryDirectory() as tmp:
            frames = [n for a, b in cuts for n in range(a, b + 1)]
            for i, n in enumerate(frames, 1):
                (Path(tmp) / f'{i:03d}.png').symlink_to((src / f'{n:03d}.png').resolve())
            encode(Path(tmp) / '%03d.png', OUT / f'{name}-short.mp4')


main(sys.argv[1])
