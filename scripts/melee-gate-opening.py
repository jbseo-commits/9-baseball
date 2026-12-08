"""Render the title-only gate exchange from the game's approved pixel art."""
import json
import math
import random
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps


ROOT = Path(__file__).resolve().parents[1] / 'assets' / 'melee'
OUTPUT = ROOT / 'premiere'
CELL = 160
FPS = 24
FRAMES = 84
LOOSE = 24
CONTACT = 36
STEP = 48
NEAREST = Image.Resampling.NEAREST


def manifest(relative):
    return json.loads((ROOT / relative).read_text())


HERO = manifest('v1/hero.json')
ARCHER = manifest('v1/archer.json')
WARD = manifest('wards/hero-wards.json')


def cel(atlas, row, index):
    x, y = row['frames'][index]
    return atlas.crop((x, y, x + CELL, y + CELL))


def offset(point, foot, pivot, scale):
    return tuple(round(anchor + (value - origin) * scale) for value, anchor, origin in zip(point, foot, pivot))


def actor(image, source, foot, pivot, scale):
    width = round(86 * scale)
    shadow = Image.new('RGBA', (width, 24))
    brush = ImageDraw.Draw(shadow)
    brush.ellipse((4, 4, width - 5, 20), fill=(2, 9, 16, 128))
    brush.ellipse((width // 3, 8, 3 * width // 4, 15), fill=(5, 9, 16, 185))
    image.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(2.0)), (foot[0] - width // 2, foot[1] - 10))
    side = round(CELL * scale)
    image.alpha_composite(source.resize((side, side), NEAREST), offset((0, 0), foot, pivot, scale))


def fogged_gate(source, size, close, tall):
    # Keep the arch and its light aligned with the distant archer across both cuts.
    center = (0.76, 0.46) if tall or close else (0.5, 0.5)
    plate = ImageOps.fit(source, size, method=NEAREST, centering=center).convert('RGBA')
    if close:
        width, height = plate.size
        plate = plate.crop((int(width * 0.21), int(height * 0.21), width, int(height * 0.86))).resize(size, NEAREST)
    veil = Image.new('RGBA', size)
    draw = ImageDraw.Draw(veil)
    width, height = size
    for y in range(height):
        # Warm lights stay in the stone while the foreground loses saturation in the rain.
        alpha = 44 + round(60 * (y / height) ** 2)
        draw.line((0, y, width, y), fill=(5, 12, 24, alpha))
    return Image.alpha_composite(plate, veil)


def rain(image, streaks, index):
    width, height = image.size
    layer = Image.new('RGBA', image.size)
    draw = ImageDraw.Draw(layer)
    for left, top, speed, length, alpha in streaks:
        x = (left - index * 2) % width
        y = (top + index * speed) % height
        draw.line((x, y, x - length // 4, y + length), fill=(129, 182, 199, alpha))
    return Image.alpha_composite(image, layer)


def shaft(draw, tip, previous, length=19):
    x, y = tip
    angle = math.atan2(y - previous[1], x - previous[0])
    tail = (x - length * math.cos(angle), y - length * math.sin(angle))
    draw.line((*tail, x, y), fill=(101, 91, 76, 255), width=2)
    draw.line((x, y, x - 5 * math.cos(angle), y - 5 * math.sin(angle)), fill=(218, 233, 231, 255), width=2)


def contact(draw, origin, age):
    x, y = origin
    # A white contact core, a cool blade-side arc, and a few warm falling steel sparks.
    if age < 3:
        d = 10 - age * 2
        draw.line((x - d, y + d // 2, x + d, y - d // 2), fill=(191, 241, 247, 255), width=2)
        draw.line((x - 3, y, x + 3, y), fill=(255, 251, 231, 255), width=3)
    for i, (vx, vy) in enumerate([(4, -4), (6, -2), (3, 3), (1, -6), (-2, -3), (4, 1), (-3, 2)]):
        d = age + 1
        px = x + vx * d
        py = y + vy * d + d * (d - 1) // 5
        if age < 6 or i % 2:
            color = (255, 232, 176, 255) if age < 4 else (190, 138, 79, 255)
            draw.line((px, py, px - vx // 2, py - vy // 2), fill=color)


def render(size, tall, video, poster):
    back = Image.open(ROOT / 'bg-gate.webp')
    hero_atlas = Image.open(ROOT / 'wards/hero-wards.webp').convert('RGBA')
    bow_atlas = Image.open(ROOT / 'v1/archer.webp').convert('RGBA')
    guards = [cel(hero_atlas, HERO['rows']['guard_mid'], 1), cel(hero_atlas, WARD['row'], 4)]
    idle = cel(hero_atlas, HERO['rows']['idle'], 0)
    follow = [cel(hero_atlas, HERO['rows']['parry_mid'], i) for i in (4, 5)]
    advance = [cel(hero_atlas, HERO['rows']['advance'], i) for i in range(6)]
    ready = cel(hero_atlas, HERO['rows']['stop'], 2)
    bow = [cel(bow_atlas, ARCHER['rows']['attack'], i) for i in range(6)]
    bow_idle = cel(bow_atlas, ARCHER['rows']['idle'], 0)
    wide = fogged_gate(back, size, close=False, tall=tall)
    close = fogged_gate(back, size, close=True, tall=tall)
    width, height = size
    rng = random.Random(31 if tall else 29)
    streaks = [(rng.randrange(width), rng.randrange(height), rng.randrange(6, 12), rng.randrange(4, 11), rng.randrange(18, 57)) for _ in range(22 if tall else 29)]
    hero_foot, bow_foot = ((79, 288), (214, 253)) if tall else ((278, 226), (408, 203))
    hero_scale, bow_scale = (1.06, 0.98) if tall else (1.02, 0.94)
    collision = offset(WARD['blades'][4]['contact'], hero_foot, HERO['pivot'], hero_scale)
    release = offset((33, 72), bow_foot, ARCHER['pivot'], bow_scale)

    def flight(frame):
        fraction = (frame - LOOSE) / (CONTACT - LOOSE)
        return tuple(round(a + (b - a) * fraction) for a, b in zip(release, collision))

    command = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{width}x{height}',
               '-r', str(FPS), '-i', 'pipe:0', '-an', '-vf', 'scale=iw*2:ih*2:flags=neighbor',
               '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '35',
               '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(video)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for index in range(FRAMES):
            if index < LOOSE:
                image = close.copy()
                bow_frame = 0 if index < 6 else 1 if index < 12 else 2
                close_foot = (178, 345) if tall else (355, 294)
                actor(image, bow[bow_frame], close_foot, ARCHER['pivot'], 1.91 if tall else 2.16)
            else:
                image = wide.copy()
                bow_frame = min(5, 3 + (index - LOOSE) // 3)
                retreat = min(max(index - STEP, 0), 8)
                actor(image, bow[bow_frame] if index < CONTACT + 8 else bow_idle,
                      (bow_foot[0] + retreat, bow_foot[1]), ARCHER['pivot'], bow_scale)
                foot = hero_foot
                scale = hero_scale
                if index < CONTACT:
                    pose = idle if index < CONTACT - 4 else guards[0]
                elif index < CONTACT + 4:
                    pose = guards[1]
                elif index < STEP:
                    pose = follow[int(index >= CONTACT + 8)]
                else:
                    step = min(index - STEP, 17)
                    foot = (hero_foot[0] + round(33 * step / 17), hero_foot[1] + round(8 * step / 17))
                    scale += 0.15 * step / 17
                    pose = advance[step // 3] if index < STEP + 18 else ready
                actor(image, pose, foot, HERO['pivot'], scale)
                effect = ImageDraw.Draw(image)
                if LOOSE <= index < CONTACT:
                    shaft(effect, flight(index), flight(index - 1))
                if CONTACT <= index < CONTACT + 11:
                    age = index - CONTACT
                    contact(effect, collision, age)
                    if age < 8:
                        shaft(effect, (collision[0] - 4 * age, collision[1] - 7 * age), collision, 15)
            image = rain(image, streaks, index)
            frame = image.convert('RGB')
            if index == FRAMES - 1:
                frame.save(poster, quality=85, method=6)
            encoder.stdin.write(frame.tobytes())
        encoder.stdin.close()
        if encoder.wait() != 0:
            raise RuntimeError(f'Cannot encode {video.name}')


if __name__ == '__main__':
    for label, size in [('wide', (480, 270)), ('tall', (288, 352))]:
        render(size, label == 'tall', OUTPUT / f'opening-{label}.mp4', OUTPUT / f'opening-{label}.webp')
