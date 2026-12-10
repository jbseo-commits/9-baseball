"""Idle flutter prototype: the painted body stays; the scarf and the loose hair are cut out and waved by code
every frame (a wave travelling from where they are tied to their free ends), plus a slow breath.
Compare with today's 4-frame idle loop."""
import json, math
import numpy as np
from PIL import Image, ImageDraw

ROOT = '/home/user/melee-rebirth/assets/melee/v1/'
OUT = '/tmp/claude-0/s/741854721778/scratchpad/rig/'
meta = json.load(open(ROOT + 'hero.json'))
atlas = Image.open(ROOT + 'hero.png').convert('RGBA')

def frame(row, i):
    x, y = meta['rows'][row]['frames'][i]
    return np.array(atlas.crop((x, y, x + 160, y + 160)))

base = frame('idle', 0)
A = base[..., 3] > 0
r, g, b = (base[..., k].astype(int) for k in range(3))

def poly(*ps):
    m = Image.new('L', (160, 160), 0); d = ImageDraw.Draw(m)
    for p in ps: d.polygon(p, fill=255)
    return np.array(m) > 0

# scarf: the red cloth streaming left of the neck
scarf = A & (r > g + 35) & (r > 80) & (np.arange(160)[None, :] < 76)
# loose hair: dark hair mass left/behind the head, not the face
hair = A & ~scarf & poly([(38, 52), (60, 44), (74, 46), (74, 58), (66, 66), (62, 78), (56, 84), (44, 84), (36, 70)])
body = A & ~scarf & ~hair

def layer(mask):
    o = np.zeros_like(base); o[mask] = base[mask]; return o

L_SCARF, L_HAIR, L_BODY = layer(scarf), layer(hair), layer(body)

def wave(img, anchor, t, amp, wl, period, axis_amp=(0.25, 1.0), power=1.6, reach=40, phase=0.0, ss=4):
    """Displace pixels by a wave that grows from the anchor (0) to the free end (reach px away)."""
    H = 160 * ss
    ys, xs = np.mgrid[0:H, 0:H]
    X = (xs + 0.5) / ss; Y = (ys + 0.5) / ss
    dist = np.clip(np.hypot(X - anchor[0], Y - anchor[1]), 0, None)
    k = np.clip(dist / reach, 0, 1.4) ** power
    w = math.tau * (t / period) - dist / wl * math.tau + phase
    w2 = math.tau * (t / (period * 0.53)) - dist / (wl * 0.6) * math.tau + phase * 2.1
    d = amp * k * (np.sin(w) + 0.35 * np.sin(w2))
    sx = X - axis_amp[0] * d * 0.6
    sy = Y - axis_amp[1] * d
    ix = np.floor(sx).astype(int); iy = np.floor(sy).astype(int)
    ok = (ix >= 0) & (ix < 160) & (iy >= 0) & (iy < 160)
    big = np.zeros((H, H, 4), np.uint8)
    big[ok] = img[iy[ok], ix[ok]]
    return big[ss // 2::ss, ss // 2::ss]

def over(dst, src):
    m = src[..., 3] > 0; dst[m] = src[m]; return dst

def breathe(img, t, phase=0.4):
    """Breath: stretch rows above the feet by up to ~1 px at the crown, nearest-sampled."""
    s = 0.009 * (0.5 + 0.5 * math.sin(math.tau * t / 2.6 + phase))
    ys = np.arange(160)
    src = np.clip(np.round(144 - (144 - ys) / (1 + s)).astype(int), 0, 159)
    return img[src]

def new_idle(t):
    out = np.zeros_like(base)
    over(out, wave(L_HAIR, (72, 58), t, amp=1.6, wl=26, period=2.2, reach=34, axis_amp=(0.35, 1.0)))
    over(out, wave(L_SCARF, (76, 80), t, amp=3.2, wl=22, period=1.25, reach=42, axis_amp=(0.2, 1.0), phase=1.1))
    over(out, L_BODY)
    return breathe(out, t)

def old_idle(t):
    return frame('idle', int(t / 0.2) % 4)

def rain(t, w, h, seed=3):
    rng = np.random.default_rng(seed)
    n = 60
    x0 = rng.uniform(0, w, n); y0 = rng.uniform(0, h, n); v = rng.uniform(170, 260, n)
    pts = []
    for i in range(n):
        y = (y0[i] + v[i] * t) % (h + 10) - 10
        x = (x0[i] - 0.18 * v[i] * t) % w
        pts.append((x, y, v[i]))
    return pts

FPS, DUR = 50, 2.6 * 2
CROP = (22, 34, 132, 150)

def panel(img, t):
    w, h = CROP[2] - CROP[0], CROP[3] - CROP[1]
    bg = Image.new('RGBA', (w, h), (30, 30, 42, 255))
    d = ImageDraw.Draw(bg)
    for x, y, v in rain(t, w, h):
        L = 3 + (v - 170) / 30
        d.line([(x, y), (x - 0.18 * L, y + L)], fill=(120, 140, 170, 110))
    d.rectangle([0, h - 6, w, h], fill=(46, 44, 56, 255))
    d.ellipse([26, h - 10, 86, h - 4], fill=(16, 15, 22, 255))
    bg.alpha_composite(Image.fromarray(img).crop(CROP))
    return bg

def render():
    frames = []
    for i in range(int(DUR * FPS)):
        t = i / FPS
        a, b = panel(old_idle(t), t), panel(new_idle(t), t)
        row = Image.new('RGBA', (a.width * 2 + 8, a.height), (18, 18, 26, 255))
        row.paste(a, (0, 0)); row.paste(b, (a.width + 8, 0))
        big = row.resize((row.width * 4, row.height * 4), Image.NEAREST)
        d = ImageDraw.Draw(big)
        for j, s in enumerate(['NOW (4 frames)', 'NEW (cloth + hair + breath)']):
            x = j * (a.width + 8) * 4 + 10
            d.rectangle([x - 4, 6, x + 7 * len(s) + 6, 22], fill=(0, 0, 0)); d.text((x, 8), s, fill=(255, 230, 160))
        frames.append(big.convert('RGB'))
    return frames

if __name__ == '__main__':
    fr = render()
    fr[0].save(OUT + 'flutter.gif', save_all=True, append_images=fr[1:], duration=1000 // FPS, loop=0)
    strip = Image.new('RGB', (fr[0].width // 2, fr[0].height // 2 * 6))
    for k in range(6):
        strip.paste(fr[k * 9].resize((fr[0].width // 2, fr[0].height // 2)), (0, k * fr[0].height // 2))
    strip.save(OUT + 'flutter-strip.png')
    print(len(fr))
