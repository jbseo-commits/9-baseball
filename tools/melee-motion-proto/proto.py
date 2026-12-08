"""Cut-out rig prototype for the melee heroine: compare (A) current frames, (B) code skeleton on cut parts,
(C) painted keys + act timing + smear. Renders at the art's own pixel grid, then scales up nearest."""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = '/home/user/melee-rebirth/assets/melee/v1/'
OUT = '/tmp/claude-0/s/741854721778/scratchpad/rig/'
meta = json.load(open(ROOT + 'hero.json'))
atlas = Image.open(ROOT + 'hero.png').convert('RGBA')

def frame(row, i):
    x, y = meta['rows'][row]['frames'][i]
    return np.array(atlas.crop((x, y, x + 160, y + 160)))

idle = frame('idle', 0)

def poly_mask(*polys):
    m = Image.new('L', (160, 160), 0)
    d = ImageDraw.Draw(m)
    for p in polys:
        d.polygon(p, fill=255)
    return np.array(m) > 0

alpha = idle[..., 3] > 0
blade = poly_mask([(90, 87), (110, 61), (118, 63), (118, 70), (98, 89)]) & alpha
arms = poly_mask(
    [(62, 80), (70, 74), (78, 76), (80, 88), (86, 89), (86, 102), (67, 103), (61, 93)],
    [(86, 73), (97, 73), (101, 80), (101, 98), (86, 100), (86, 88), (89, 84)],
) & alpha & ~blade
upper_zone = np.zeros((160, 160), bool); upper_zone[:104] = True
torso = alpha & upper_zone & ~arms & ~blade
lower = alpha & ~upper_zone

def piece(mask, src=idle):
    out = np.zeros_like(src); out[mask] = src[mask]; return out

# torso: fill the chest hole the arms leave, with nearby torso colours (nearest filled neighbour, repeated)
T = piece(torso)
hole = arms & poly_mask([(70, 77), (95, 77), (95, 104), (70, 104)])
filled = torso.copy()
for _ in range(20):
    if not (hole & ~filled).any():
        break
    new = filled.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        sh = np.roll(np.roll(filled, dy, 0), dx, 1)
        col = np.roll(np.roll(T, dy, 0), dx, 1)
        take = hole & ~new & sh
        T[take] = col[take]; new |= take
    filled = new
PIECES = {'torso': T, 'arms': piece(arms), 'blade': piece(blade), 'lower': piece(lower)}

def rot(img, ang, pivot, dx=0, dy=0, ss=4):
    """Rotate about pivot (cell px) then translate; nearest sampling at ss× for clean pixel edges."""
    if abs(ang) < 1e-6 and dx == 0 and dy == 0:
        return img
    H = 160 * ss
    ys, xs = np.mgrid[0:H, 0:H]
    px, py = pivot
    c, s = math.cos(-ang), math.sin(-ang)
    X = (xs + 0.5) / ss - dx - px; Y = (ys + 0.5) / ss - dy - py
    sx = c * X - s * Y + px; sy = s * X + c * Y + py
    ix = np.floor(sx).astype(int); iy = np.floor(sy).astype(int)
    ok = (ix >= 0) & (ix < 160) & (iy >= 0) & (iy < 160)
    big = np.zeros((H, H, 4), np.uint8)
    big[ok] = img[iy[ok], ix[ok]]
    return big[ss // 2::ss, ss // 2::ss]

def warp(img, M, ss=4):
    Mi = np.linalg.inv(M)
    H = 160 * ss
    ys, xs = np.mgrid[0:H, 0:H]
    X = (xs + 0.5) / ss; Y = (ys + 0.5) / ss
    sx = Mi[0, 0] * X + Mi[0, 1] * Y + Mi[0, 2]; sy = Mi[1, 0] * X + Mi[1, 1] * Y + Mi[1, 2]
    ix = np.floor(sx).astype(int); iy = np.floor(sy).astype(int)
    ok = (ix >= 0) & (ix < 160) & (iy >= 0) & (iy < 160)
    big = np.zeros((H, H, 4), np.uint8)
    big[ok] = img[iy[ok], ix[ok]]
    return big[ss // 2::ss, ss // 2::ss]

def over(dst, src):
    m = src[..., 3] > 0; dst[m] = src[m]; return dst

def apply(p, ang, pivot):
    c, s = math.cos(ang), math.sin(ang)
    x, y = p[0] - pivot[0], p[1] - pivot[1]
    return (pivot[0] + c * x - s * y, pivot[1] + s * x + c * y)

WAIST, CHEST, GRIP = (80, 104), (82, 82), (88, 90)
TIP0 = (115, 64)
D = math.pi / 180

# keys: t, torso, arms, blade (deg, + = clockwise = forward for a right-facing heroine), lunge x, crouch y
KEYS = [
    (0.00, 0, 0, 0, 0, 0, 0, 0),
    (0.28, -7, -8, -58, -4, 2, -3, -4),
    (0.40, -9, -10, -66, -5, 3, -4, -5),   # hold the wind-up: the eye reads the threat
    (0.45, 11, 14, 62, 9, 3, 4, 3),          # snap: two frames
    (0.57, 11, 14, 62, 9, 3, 4, 3),          # hit-stop
    (0.80, 8, 10, 52, 8, 2, 3, 2),
    (1.35, 0, 0, 0, 0, 0, 0, 0),
]
EASE = ['out', 'in', 'snap', 'hold', 'out', 'inout']

def ease(kind, u):
    if kind == 'out': return 1 - (1 - u) ** 3
    if kind == 'in': return u ** 2
    if kind == 'snap': return 1 - (1 - u) ** 4
    if kind == 'hold': return 0
    return u * u * (3 - 2 * u)

def pose_at(t):
    for k in range(len(KEYS) - 1):
        a, b = KEYS[k], KEYS[k + 1]
        if a[0] <= t <= b[0]:
            u = ease(EASE[k], (t - a[0]) / (b[0] - a[0]))
            return [a[i] + (b[i] - a[i]) * u for i in range(1, 8)]
    return list(KEYS[-1][1:])

def rig_frame(t, trail):
    tor, arm, bla, lx, cy, ax, ay = pose_at(t)
    out = np.zeros((160, 160, 4), np.uint8)
    lw = rot(PIECES['lower'], 0, WAIST, lx * 0.6, 0)
    # torso / arms / blade: hierarchical rotations, composed by rotating each piece about its parent chain
    def chain(img, steps):
        M = np.eye(3)
        for ang, pv in steps:
            if ang == 'T':
                M = np.array([[1, 0, pv[0]], [0, 1, pv[1]], [0, 0, 1]]) @ M; continue
            c, s = math.cos(ang), math.sin(ang)
            R = np.array([[c, -s, pv[0] - c * pv[0] + s * pv[1]], [s, c, pv[1] - s * pv[0] - c * pv[1]], [0, 0, 1]])
            M = R @ M
        M = np.array([[1, 0, lx], [0, 1, cy], [0, 0, 1]]) @ M
        return warp(img, M)
    waist = (WAIST[0], WAIST[1])
    torso_steps = [(tor * D, waist)]
    chest = apply(CHEST, tor * D, waist)
    arm_steps = [(arm * D, CHEST), ('T', (ax, ay)), (tor * D, waist)]
    grip = apply(apply(GRIP, arm * D, CHEST), tor * D, waist)
    blade_steps = [(bla * D, GRIP), (arm * D, CHEST), ('T', (ax, ay)), (tor * D, waist)]
    tip = apply(apply(apply(TIP0, bla * D, GRIP), arm * D, CHEST), tor * D, waist)
    tip = (tip[0] + ax, tip[1] + ay)
    tip = (tip[0] + lx, tip[1] + cy)
    over(out, lw)
    over(out, chain(PIECES['torso'], torso_steps))
    over(out, chain(PIECES['blade'], blade_steps))
    over(out, chain(PIECES['arms'], arm_steps))
    trail.append(tip)
    return out, tip

def tip_at(t):
    tor, arm, bla, lx, cy, ax, ay = pose_at(max(0, t))
    p = apply(apply(TIP0, bla * D, GRIP), arm * D, CHEST)
    p = apply((p[0] + ax, p[1] + ay), tor * D, (WAIST[0], WAIST[1]))
    return (p[0] + lx, p[1] + cy)

def smear(img, pts, color=(236, 246, 255)):
    """A pixel smear along the last blade-tip positions, thick and bright at the head, dithered at the tail."""
    if len(pts) < 2:
        return img
    im = Image.fromarray(img); d = ImageDraw.Draw(im)
    n = len(pts)
    for i in range(1, n):
        k = i / (n - 1)
        w = 1 + int(2 * k)
        a = int(90 + 165 * k)
        d.line([pts[i - 1], pts[i]], fill=color + (a,), width=w)
    return np.array(im)

# ---- variants ----
FPS = 50
DUR = 1.6

def variant_a(t):
    """Game today: hero-counter frames 2..5 at 100 ms / 1.2, then idle."""
    step = 0.1 / 1.2
    if t < 0.3: return frame('idle', int(t / 0.2) % 4)
    k = int((t - 0.3) / step)
    if k < 4: return frame('counter', 2 + k)
    return frame('idle', int(t / 0.2) % 4)

# painted keys: row counter 0..5. timing with anticipation hold, snap, freeze, slow recovery.
C_KEYS = [(0.0, 0), (0.12, 1), (0.30, 2), (0.45, 3), (0.57, 3), (0.70, 4), (0.95, 5)]
C_TIPS = {2: (86, 6), 3: (112, 99)}  # tip estimates in cell px (frame 2 raised, frame 3 cut)

def variant_c(t, ghost):
    f = 0
    for kt, fi in C_KEYS:
        if t >= kt: f = fi
    if t >= 1.2: return frame('idle', 0), 0
    lunge = 0
    if t >= 0.45: lunge = 8 * (1 - max(0, (t - 0.57)) / 0.63) if t < 1.2 else 0
    elif t >= 0.30: lunge = -3
    return frame('counter', f), lunge

def render():
    frames = []
    trailB = []
    ghostsC = []
    n = int(DUR * FPS)
    for i in range(n):
        t = i / FPS
        a = variant_a(t)
        b, tip = rig_frame(min(t, 1.35), trailB)
        swing = 0.405 <= t <= 0.50
        pts = [tip_at(t - k * 0.004) for k in range(14, -1, -1)] if swing else []
        b = smear(b, pts)
        if 0.45 <= t < 0.49:  # hero frame: one white flash on the blade line only
            pass
        c, lunge = variant_c(t, ghostsC)
        c = np.roll(c, int(round(lunge)), 1)
        if 0.43 <= t <= 0.53:
            # arc between raised and cut tip: the code supplies the in-between the art skipped
            cx, cy = 80 + lunge, 70
            r = 30
            im = Image.fromarray(c); d = ImageDraw.Draw(im)
            u = min(1, (t - 0.43) / 0.04)
            end = -100 + 160 * u
            fade = 1 - max(0, (t - 0.47) / 0.06)
            for w, col in ((4, (190, 220, 255, int(140 * fade))), (2, (250, 252, 255, int(255 * fade)))):
                d.arc([cx - r, cy - r, cx + r, cy + r], start=-100, end=end, fill=col, width=w)
            c = np.array(im)
        panels = [a, b, c]
        crop = (22, 34, 142, 150)
        row = Image.new('RGBA', (120 * 3 + 8 * 2, 116), (24, 22, 32, 255))
        for j, p in enumerate(panels):
            im = Image.fromarray(p).crop(crop)
            bg = Image.new('RGBA', im.size, (34, 32, 44, 255))
            dr = ImageDraw.Draw(bg)
            dr.rectangle([0, 112, 120, 116], fill=(52, 48, 60, 255))
            dr.ellipse([30, 108, 90, 114], fill=(18, 16, 24, 255))
            bg.alpha_composite(im)
            row.paste(bg, (j * 128, 0))
        frames.append(row.resize((row.width * 3, row.height * 3), Image.NEAREST).convert('RGB'))
    return frames

if __name__ == '__main__':
    fr = render()
    fr[0].save(OUT + 'proto.gif', save_all=True, append_images=fr[1:], duration=1000 // FPS, loop=0, disposal=2)
    # contact strip of B every 3 frames over the swing
    strip = [f for k, f in enumerate(fr) if 10 <= k < 70 and k % 4 == 0]
    W = strip[0].width
    sheet = Image.new('RGB', (W, strip[0].height * len(strip)))
    for k, f in enumerate(strip): sheet.paste(f, (0, k * f.height))
    sheet.save(OUT + 'proto-strip.png')
    print(len(fr), 'frames')
