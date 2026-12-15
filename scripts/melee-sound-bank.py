"""Build the melee sound banks, arena beds and battle music from pinned CC0 sources.

Usage: python3 scripts/melee-sound-bank.py SOURCE_DIR assets/melee [sfx amb bgm loops]

SOURCE_DIR holds the packs exactly as the pinned zuujis-cc0 mirrors lay them out (see assets/melee/sfx/NOTICE.txt).
Every clip is cut from a measured transient of its source, so the recipe below is the whole edit: picks are by
loudness rank inside one recording, layers are summed with their offsets, then the clip is peak-normalised.
"""
import hashlib
import json
import math
import os
import re
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

SR = 44100
PAD = 0.06
ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('assets/melee')
USED = set()  # every source file a build read, for the NOTICE hash lists


# ---- sources ---------------------------------------------------------------------------------------------------
@lru_cache(None)
def find(pack, stem):
    lossless = lambda p: (p.suffix.lower() not in ('.wav', '.flac'), str(p))
    files = [p for p in (ROOT / pack).rglob('*') if p.is_file() and p.suffix.lower() in ('.wav', '.flac', '.ogg', '.mp3', '.m4a')]
    hits = sorted((p for p in files if p.stem == stem), key=lossless)
    if not hits:
        hits = sorted((p for p in files if p.name.startswith(stem + '.')), key=lossless)
    if not hits:
        raise FileNotFoundError(f'{pack}/{stem}')
    USED.add(hits[0])
    return hits[0]


def decode(path, start=None, dur=None, ch=1, rate=1.0):
    cmd = ['ffmpeg', '-v', 'error']
    if start is not None:
        cmd += ['-ss', f'{start:.4f}']
    if dur is not None:
        cmd += ['-t', f'{dur:.4f}']
    af = 'aresample=resampler=soxr:osr=%d' % SR
    if rate != 1.0:  # tape-style: pitch and length move together
        af += f',asetrate={round(SR * rate)},aresample=resampler=soxr:osr={SR}'
    cmd += ['-i', str(path), '-af', af, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.check_output(cmd), dtype=np.float32).astype(np.float64)
    return x.reshape(-1, ch) if ch > 1 else x


@lru_cache(None)
def whole(path):
    return decode(path)


@lru_cache(None)
def events(path, thresh=-28.0, tail=-46.0, gap=0.1, longest=2.4):
    """Separate transients in a recording: (start s, end s, peak) sorted loudest first."""
    x = whole(path)
    n = int(SR * .004)
    k = len(x) // n
    e = np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1)) + 1e-12
    db = 20 * np.log10(e / e.max())
    found, i = [], 0
    while i < k:
        if db[i] > thresh:
            s, j, quiet = max(0, i - 1), i, 0
            while j < k and quiet < gap * SR / n and (j - s) * n < longest * SR:
                quiet = quiet + 1 if db[j] < tail else 0
                j += 1
            seg = x[s * n:j * n]
            found.append((s * n / SR, j * n / SR, float(np.abs(seg).max())))
            i = j
        else:
            i += 1
    return sorted(found, key=lambda f: -f[2])


# ---- layers ----------------------------------------------------------------------------------------------------
def L(pack, stem, pick=0, *, rate=1.0, db=0.0, at=0.0, hp=50, lp=None, length=None, fade=None, rev=False, gate=-34):
    """One recorded layer. pick: loudness rank of a transient, (start, dur), ('onset', dur) or ('loudest', dur)."""
    return dict(kind='src', pack=pack, stem=stem, pick=pick, rate=rate, db=db, at=at, hp=hp, lp=lp,
                length=length, fade=fade, rev=rev, gate=gate)


def SUB(f0, f1, dur, db=0.0, at=0.0, attack=0.004):
    """A short sine drop under an impact: weight the dry recordings lack."""
    return dict(kind='sub', f0=f0, f1=f1, dur=dur, db=db, at=at, attack=attack)


def BELL(base, dur, db=0.0, at=0.0):
    """Struck-metal partials for a held ring after a parry clang."""
    return dict(kind='bell', base=base, dur=dur, db=db, at=at)


def MED(name):  # medieval weapon impact and texture recordings
    for pack in ('medieval-sound-effects-weapon-impacts', 'medieval-sound-effects-weapon-textures'):
        try:
            find(pack, name)
            return pack
        except FileNotFoundError:
            pass
    raise FileNotFoundError(name)


def M(name, pick=0, **kw):
    return L(MED(name), name, pick, **kw)


def filt(x, hp, lp):
    if hp is None and lp is None:
        return x
    af = []
    if hp:
        af.append(f'highpass=f={hp}:poles=2')
    if lp:
        af.append(f'lowpass=f={lp}:poles=2')
    out = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-',
                          '-af', ','.join(af), '-f', 'f64le', '-'], input=x.astype(np.float64).tobytes(),
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float64).copy()


def render_layer(ly, length):
    n = int(length * SR)
    if ly['kind'] == 'sub':
        t = np.arange(int(ly['dur'] * SR)) / SR
        f = ly['f0'] * (ly['f1'] / ly['f0']) ** (t / ly['dur'])
        ph = 2 * np.pi * np.cumsum(f) / SR
        env = np.minimum(1, t / ly['attack']) * np.exp(-4.2 * t / ly['dur'])
        y = np.sin(ph) * env
    elif ly['kind'] == 'bell':  # dark ring: no top partial, so a parry still rings without glitter
        t = np.arange(int(ly['dur'] * SR)) / SR
        y = np.zeros_like(t)
        for r, k in ((1, 1), (1.505, .4), (2.76, .38), (5.4, .1)):
            y += k * np.sin(2 * np.pi * ly['base'] * r * t) * np.exp(-t * (2.6 + r * 1.8) / ly['dur'])
        y *= np.minimum(1, t / .003)
    else:
        path = find(ly['pack'], ly['stem'])
        pick = ly['pick']
        if isinstance(pick, tuple) and pick[0] == 'onset':  # from the first audible sample
            x = whole(path)
            s, d = float(np.argmax(np.abs(x) > np.abs(x).max() * .03)) / SR, pick[1]
        elif isinstance(pick, tuple) and pick[0] == 'loudest':  # the strongest window of that length
            x = whole(path)
            w = int(pick[1] * SR)
            c = np.concatenate([[0], np.cumsum(x ** 2)])
            i = int(np.argmax(c[w:] - c[:-w]))
            onset = np.argmax(np.abs(x[i:i + w]) > np.abs(x[i:i + w]).max() * .1)
            s, d = max(0, i + onset - int(.01 * SR)) / SR, pick[1]
        elif isinstance(pick, tuple):
            s, d = pick
        else:
            ev = events(path)
            s, e, _ = ev[min(pick, len(ev) - 1)]
            d = e - s
        # `length` is the layer's length after any change of rate; an event plays whole.
        d = ly['length'] * ly['rate'] if ly['length'] else d
        y = decode(path, max(0, s - .002), d + .003, rate=ly['rate'])
        y = filt(y, ly['hp'], ly['lp'])
        if ly['gate'] is not None:  # downward expander: quiet takes lose their room hiss once normalised
            k = int(.006 * SR)
            env = np.sqrt(np.convolve(y ** 2, np.ones(k) / k, mode='same')) + 1e-12
            rel = 20 * np.log10(env / env.max())
            y *= np.clip(10 ** ((rel - ly['gate']) / 20), 0, 1) ** 1.5
        if ly['rev']:
            y = y[::-1]
        fade = int((ly['fade'] or min(.08, len(y) / SR * .3)) * SR)
        if fade:
            y[-fade:] *= np.linspace(1, 0, fade) ** 2
        y[:16] *= np.linspace(0, 1, 16)
        y = y / (np.abs(y).max() + 1e-12)
    out = np.zeros(n)
    a = int(ly['at'] * SR)
    m = max(0, min(len(y), n - a))
    out[a:a + m] = y[:m] * 10 ** (ly['db'] / 20)
    return out


def clip(seconds, peak, *layers):
    return dict(seconds=seconds, peak=peak, layers=layers)


def mix(c):
    y = sum(render_layer(ly, c['seconds']) for ly in c['layers'])
    y /= np.abs(y).max() + 1e-12
    y = np.tanh(1.6 * y) / np.tanh(1.6)  # soft knee: the summed peaks round off by a few dB
    fade = int(min(.09, c['seconds'] * .2) * SR)
    y[-fade:] *= np.linspace(1, 0, fade) ** 1.5
    return y * (c['peak'] / (np.abs(y).max() + 1e-12))


# ---- recipes ---------------------------------------------------------------------------------------------------
FW = 'fantasy-weapons-and-apparel-sfx-library'
KN = 'kenney'  # Kenney Impact Sounds and RPG Audio, unzipped side by side
QB = 'impact'
TW = 'thwack-sounds'
MW = '100-cc0-metal-and-wood-sfx'
BK = '75-cc0-breaking-falling-hit-sfx'
MI = 'metal-impact-sounds'
DG = '4-metal-dingsrings'
FT = 'footsteps-leather-cloth-armor'


def K(stem, db=0.0, **kw):
    return L(KN, stem, ('onset', kw.pop('length', .6)), db=db, **kw)


def punch(i=0, db=0.0, heavy=True, **kw):
    """The body under the blade: a designed punch, never a wet squelch."""
    return K(f'impactPunch_{"heavy" if heavy else "medium"}_00{i % 5}', db, length=.3, **kw)


def body(seconds, peak, clang, *extra, sub=(95, 42, .26, -3), flesh=-3, i=0):
    return clip(seconds, peak, clang, punch(i, flesh), SUB(*sub), *extra)


def swing(name, i, length, **kw):
    kw.setdefault('hp', 200)
    return M(name, ('loudest', length) if i is None else i, length=length, **kw)


CORE = {
    # The hero is struck: an arrow's thud into leather, the body's weight carried by a short sine drop.
    'hit': [
        clip(.32, .78, punch(i, 0, heavy=False), L(TW, 'thwack-02', (0, .21), db=-6, hp=60), K('clothBelt', -14, length=.2), SUB(110, 46, .22, -3))
        for i in range(3)
    ],
    'hitBig': [
        clip(.58, .92, punch(i, 0, rate=.86), L(TW, 'thwack-02', (0, .21), db=-3, rate=.8), L(MI, 'thud2', (0, .5), db=-8),
             SUB(84, 32, .48, -1), K('dropLeather', -12, length=.3, at=.03))
        for i in (1, 3)
    ],
    # Arrowheads turned by steel: a short blade knock and the shaft's wooden tick.
    'guard': [
        clip(.28, .66, M('Dagger Norse Sword Blade on Blade', i, lp=10000), K(f'impactWood_light_00{i}', -10), SUB(170, 90, .1, -10))
        for i in range(3)
    ],
    'guardHeavy': [
        clip(.42, .82, M(name, 0), K(f'impactMetal_heavy_00{i}', -6), SUB(120, 50, .28, -3))
        for i, name in enumerate(('Axe Norse Sword Blade on Blade', 'Axe Sabre Blade on Blade'))
    ],
    # A parry rings: the clang, then a held metallic tone the ear can count on.
    'parry': [
        clip(.55, .74, M(name, i), BELL(f, .5, -12, .004), L(MI, 'clink2', (0, .25), db=-10))
        for name, i, f in (('Norse Sword Katana Blade on Blade', 0, 1680), ('Norse Sword Katana Blade on Blade', 1, 1720),
                           ('Sabre Norse Sword Hilt on Blade', 0, 1640))
    ],
    'parryPrecise': [
        clip(.95, .84, M('Norse Sword Katana Blade on Blade', 2), L(MI, 'bing1', (0, .7), db=-6), BELL(1760, .9, -9, .004),
             BELL(2640, .8, -15, .05), SUB(200, 90, .1, -9)),
        clip(.95, .84, M('Sabre Katana Hilt on Blade', 0), L(DG, 'ding.4', (0, .64), db=-7), BELL(1800, .9, -9, .004),
             BELL(2700, .8, -15, .05), SUB(196, 88, .1, -9)),
    ],
    'slash': [clip(.3, .52, swing('Katana Swing', i, .3)) for i in range(3)],
    'whoosh': [clip(.3, .46, L('swishes-sound-pack', f'swish-{i}', 0, hp=260)) for i in (1, 4, 7)],
    # The hero's blade lands: steel on armour, the body beneath, a drop in the floor.
    'counter': [
        body(.34, .8, M('Seax Norse Sword Blade on Blade', 1), i=0),
        body(.34, .8, M('Mace Norse Sword Blade', 0), i=2),
        body(.34, .8, M('Sabre Norse Sword Hilt on Blade', 1), i=4),
    ],
    'counterCrit': [
        body(.5, .88, M('Mace Sabre Blade', 0), BELL(1320, .45, -16, .006), sub=(90, 36, .38, -1), i=1),
        body(.5, .88, M('Mace Norse Sword Blade', 1), BELL(1360, .45, -16, .006), sub=(88, 35, .38, -1), i=3),
    ],
    'heavyCounter': [
        body(.62, .93, M('Mace Axe Blade and Haft', 0), K('impactPlate_heavy_000', -7), BELL(1180, .6, -17, .01),
             sub=(80, 30, .52, 0), flesh=-1, i=0),
        body(.62, .93, M('Mace Sabre Blade', 1), K('impactPlate_heavy_002', -7), BELL(1150, .6, -17, .01),
             sub=(78, 29, .52, 0), flesh=-1, i=2),
    ],
    'finisherCharge': [clip(.62, .6, M('Sabre Draw Fast', 0, hp=300, length=.6), SUB(55, 110, .55, -12, attack=.4))],
    'finisher': [
        clip(1.6, .96, M('Mace Sabre Blade', 0, rate=.86), punch(0, -1, rate=.8), L(MI, 'bong1', (0, 1.5), db=-6, rate=.72),
             SUB(70, 26, 1.1, 0), BELL(980, 1.4, -13, .02), K('impactMining_002', -10, length=.5, at=.02)),
    ],
    # Footwork: a cloth rush, then the planted foot where the synth used to thump.
    'dash': [
        clip(.5, .54, K(f'cloth{i + 1}', -2, length=.3), L(FT, f'step_lth{(4, 2)[i]}', (0, .2), at=.34), SUB(120, 60, .1, -9, .36))
        for i in range(2)
    ],
    'backstep': [
        clip(.5, .44, K(f'cloth{i + 3}', -4, length=.25), L(FT, ('step_lth33', 'step_lth1')[i], (0, .22), at=.36), SUB(110, 58, .08, -11, .38))
        for i in range(2)
    ],
    # The archers' bows: quiver, nock, a creaking draw and the release with its arrow in the air.
    'nock': [clip(.3, .45, L(FW, 'arrow-grab-from-quiver-01', 0, hp=200, length=.18), M('Scythian Recurve Nock Arrow', 0, db=-3, hp=300, at=.1, length=.2))],
    'draw': [clip(.42, .5, M('Scythian Recurve Set Arrow', ('loudest', .42), hp=250, length=.42))],
    'charge': [clip(.62, .55, M('English Longbow Draw', ('loudest', .62), hp=200, length=.62), SUB(60, 90, .6, -15, attack=.5))],
    'loose': [
        clip(.45, .68, M('Scythian Recurve Shoot', i, length=.28), M(tail, j, db=-11, at=.06, length=.38))
        for i, tail, j in ((0, 'Scythian Recurve Arrow Passby', 0), (1, 'Scythian Recurve Arrow Passby', 1), (2, 'Scythian Recurve Arrow Pass', 0))
    ],
    'looseHeavy': [
        clip(.6, .82, M('English Longbow Shoot', i, length=.32), M('Scythian Recurve Heavy Arrow Pass', i, db=-7, at=.05, length=.55),
             SUB(90, 50, .2, -9))
        for i in range(2)
    ],
    # Distant thunder rolls under the score every 9-21 s, so it stays low.
    'thunder': [
        clip(2.6, .3, L('rain-long-thunder', 'rain-thunder', i, hp=30, lp=2400, length=2.6, fade=1.2, gate=None)) for i in range(2)
    ],
    # Interface: leather, card stock and steel, never a beep.
    'ui': [clip(.1, .3, L(KN, 'metalClick', ('loudest', .1), length=.1, hp=400, lp=9000))],
    'place': [clip(.24, .42, K('bookPlace1', 0, length=.22, hp=150))],
    'confirm': [clip(.42, .55, K('drawKnife1', 0, length=.4, hp=180), SUB(140, 70, .12, -14, .05))],
    # Victory is war horns, not a fanfare: the win sounds hard-won.
    'victory': [clip(4.8, .62, L('war-horns', 'war_horns', (.4, 4.8), hp=35, length=4.8, fade=1.6, gate=None))],
    'defeat': [clip(3.6, .55, L('game-over-dark-short-music-clips', 'gameoverdark', ('onset', 3.6), hp=40, length=3.6, fade=1.4, gate=None))],
    # The gate prologue's foley.
    'cloth': [clip(.45, .32, K('cloth2', 0, length=.45, hp=150))],
    'rope': [clip(.8, .4, K('creak1', 0, length=.8, hp=120, fade=.3))],
    'wood': [clip(.32, .5, K('impactPlank_medium_000', 0, length=.32), SUB(130, 66, .16, -9))],
    'woodHit': [clip(.4, .7, K('impactWood_heavy_001', 0, length=.4), L(TW, 'thwack-02', (0, .21), db=-6), SUB(150, 70, .14, -7))],
    'doorOpen': [clip(1.0, .42, K('doorOpen_1', 0, length=1.0, fade=.35))],
    'glass': [clip(.3, .24, K('impactGlass_light_001', 0, length=.3, hp=500))],
    'water': [clip(.62, .26, *(L('6-short-water-splashes', 'water_splash-05', (0, .17), at=a, db=d, rate=r, hp=300)
                               for a, d, r in ((0, 0, 1), (.18, -4, 1.12), (.39, -7, .94))))],
    'doorKnock': [clip(1.05, .55, *(K('impactWood_light_002', d, length=.2, at=a, rate=r) for a, d, r in ((0, 0, 1), (.22, -2, .97), (.85, -1, 1.02))))],
    'breath': [clip(1.1, .3, L('breathing-tired', 'breathing tired', ('loudest', 1.1), hp=150, length=1.1, fade=.4, gate=-40))],
}

# Each fighter's weapon voices the swings, landings and defence; anything not listed falls back to CORE.
FIGHTERS = {
    'hero': {  # black longsword: long ringing steel
        'slash': [clip(.32, .54, swing('Katana Swing', i, .32), M('Sabre Draw Fast', 0, db=-14, hp=2000, length=.12)) for i in (0, 1)],
        'parry': [clip(.6, .76, M('Norse Sword Katana Blade on Blade', i), BELL(1600, .55, -11, .004)) for i in (3, 4)],
        'counter': [body(.36, .82, M('Sabre Norse Sword Hilt on Blade', i), sub=(92, 40, .28, -2), i=k) for k, i in enumerate((0, 2))],
        'heavyCounter': [body(.64, .93, M('Mace Norse Sword Blade', i), BELL(1100, .6, -15, .01), sub=(78, 28, .55, 0), flesh=-1, i=i)
                         for i in (0, 1)],
        'finisher': [clip(1.6, .96, M('Norse Sword Katana Blade on Blade', 0, rate=.8), M('Mace Norse Sword Blade', 0, db=-3, rate=.82),
                          punch(0, -1, rate=.78), L(MI, 'bong1', (0, 1.5), db=-6, rate=.68), SUB(66, 24, 1.15, 0), BELL(920, 1.4, -12, .02))],
    },
    'karna': {  # two-handed hooked axe: low, heavy, splintering
        'slash': [clip(.34, .62, swing('Axe Swing', None, .3, hp=90, rate=r, gate=-24)) for r in (1, .94)],
        'parry': [clip(.52, .78, M('Axe Spear Blade on haft', i, rate=.92), BELL(1350, .45, -13, .004)) for i in (0, 1)],
        'guard': [clip(.34, .72, M('Axe Sabre Blade on Blade', i, rate=.9), K(f'impactPlank_medium_00{i}', -9), SUB(140, 64, .14, -7)) for i in (1, 2)],
        'counter': [body(.42, .86, M('Axe Norse Sword Blade on Blade', i, rate=.9), K(f'impactWood_heavy_00{i}', -8), sub=(84, 34, .34, -1), flesh=-2, i=i)
                    for i in (0, 1)],
        'counterCrit': [body(.54, .9, M('Axe Norse Sword Haft on Blade', 0, rate=.88), K('impactWood_heavy_003', -6), sub=(80, 30, .42, 0), flesh=-1)],
        'heavyCounter': [body(.7, .94, M('Mace Axe Blade and Haft', i, rate=.86), L(BK, 'bfh1_wood_breaking_04', (0, .3), db=-7),
                              sub=(70, 26, .6, 0), flesh=0, i=i) for i in (0, 1)],
        'finisher': [clip(1.7, .97, M('Mace Axe Blade and Haft', 0, rate=.76), M('Axe Norse Sword Blade on Blade', 0, db=-4, rate=.8),
                          K('impactWood_heavy_004', -4, rate=.8), punch(1, 0, rate=.72), SUB(60, 22, 1.2, 0), L(MI, 'bong1', (0, 1.5), db=-8, rate=.6))],
    },
    'sera': {  # shield and short sword: the shield's dull boom first, the short blade's snap second
        'slash': [clip(.3, .5, swing('Seax Swing', i, .3)) for i in (0, 3)],
        'guard': [clip(.32, .76, K(f'impactPlank_medium_00{i + 2}', 0), K(f'impactPlate_medium_00{i}', -7), SUB(120, 55, .2, -4))
                  for i in range(2)],
        'guardHeavy': [clip(.46, .88, K('impactPlank_medium_004', 0, rate=.84), K('impactPlate_heavy_001', -4), M('Mace Seax Blade', 2, db=-10),
                            SUB(96, 40, .36, -1))],
        'parry': [clip(.5, .72, M('Seax Norse Sword Blade on Blade', i), K('impactPlank_medium_001', -11), BELL(1500, .42, -13, .004))
                  for i in (2, 3)],
        'counter': [body(.34, .8, M('Seax Axe Blade on Haft', i), sub=(100, 44, .26, -3), i=i + 1) for i in (0, 1)],
        'heavyCounter': [body(.6, .92, K('impactPlank_medium_003', 0, rate=.78), K('impactPlate_heavy_003', -3), M('Mace Seax Blade', 0, db=-6),
                              sub=(76, 28, .5, 0), flesh=-1)],
        'finisher': [clip(1.5, .96, K('impactPlate_heavy_004', 0, rate=.72), M('Seax Norse Sword Blade on Blade', 0, db=-2, rate=.84),
                          K('impactPlank_medium_000', -3, rate=.7), punch(2, -1, rate=.76), SUB(64, 24, 1.1, 0), BELL(1040, 1.2, -14, .03))],
    },
    'ines': {  # twin daggers: quick doubled cuts, bright and short
        'slash': [clip(.3, .48, swing('Dagger Swing', None, .16, hp=260), M('Dagger Swing', ('loudest', .16), hp=260, length=.16, at=.07, db=-2, rate=1.06))],
        'whoosh': [clip(.28, .46, L('swishes-sound-pack', f'swish-{i}', 0, hp=300)) for i in (2, 5, 9)],
        'parry': [clip(.44, .7, M('Seax Dagger Blade on Blade', i, rate=1.06), BELL(2100, .36, -13, .004)) for i in (0, 1)],
        'guard': [clip(.26, .64, M('Dagger Katana Blade on Blade', i, rate=1.08), K(f'impactWood_light_00{i + 3}', -12)) for i in (0, 1)],
        'counter': [clip(.34, .76, M(a, i, rate=1.05), M(b, j, db=-4, at=.055, rate=1.1), punch(i, -5, heavy=False), SUB(110, 50, .2, -5))
                    for a, i, b, j in (('Dagger Katana Blade on Blade', 2, 'Dagger Spear Blade on Blade', 0),
                                       ('Dagger Spear Blade on Blade', 1, 'Dagger Katana Blade on Blade', 3))],
        'counterCrit': [clip(.48, .84, M('Dagger Norse Sword Blade on Blade', 2, rate=1.04), M('Dagger Katana Blade on Blade', 0, db=-3, at=.06),
                             M('Seax Dagger Blade on Blade', 1, db=-5, at=.12), punch(3, -4, heavy=False), SUB(100, 42, .3, -3))],
        'heavyCounter': [clip(.6, .9, M('Dagger Katana Blade on Blade', 0), M('Dagger Spear Blade on Blade', 0, db=-2, at=.05),
                              M('Seax Dagger Blade on Blade', 0, db=-2, at=.1), BELL(1900, .4, -16, .1), punch(4, -2), SUB(90, 34, .44, -1))],
        'finisher': [clip(1.4, .95, *(M('Dagger Katana Blade on Blade', i, at=a, db=d) for i, a, d in ((0, 0, 0), (1, .06, -2), (2, .12, -3), (3, .19, -4))),
                          punch(1, -1, rate=.82), SUB(74, 26, 1.0, 0), BELL(1500, 1.1, -12, .2))],
    },
    'liv': {  # hooked polearm: wooden haft knocks, a long sweep, chain at the hook
        'slash': [clip(.42, .56, swing('Spear Swing', None, .42, rate=r)) for r in (1, .95)],
        'guard': [clip(.3, .72, M('Spear Spear Haft on Haft', i), K(f'impactWood_medium_00{i}', -9), SUB(150, 70, .12, -7)) for i in (0, 1)],
        'guardHeavy': [clip(.44, .86, M('Spear Spear Blade on Haft', 0), M('Spear Spear Haft on Haft', 2, db=-4), K('impactWood_heavy_002', -8),
                            SUB(110, 46, .3, -2))],
        'parry': [clip(.52, .74, M('Spear Sabre Haft on Blade', i), BELL(1450, .45, -12, .004)) for i in (0, 1)],
        'counter': [body(.4, .82, M('Spear Norse Sword Haft on Blade', i), L('chain-winch-sounds', 'winch - Region #1', (.19, .2), db=-15, hp=800),
                         sub=(96, 40, .3, -2), i=i) for i in (0, 1)],
        'heavyCounter': [body(.66, .93, M('Spear Spear Blade on Haft', 1, rate=.88), M('Spear Norse Sword Haft on Blade', 2, db=-4),
                              L('chain-winch-sounds', 'winch - Marker #5', (.09, .4), db=-12, hp=800), sub=(78, 28, .54, 0), flesh=-1)],
        'finisher': [clip(1.6, .96, M('Spear Spear Blade on Haft', 0, rate=.84), M('Spear Norse Sword Haft on Blade', 0, db=-3, rate=.86),
                          L('chain-winch-sounds', 'winch - Marker #7', (.02, .6), db=-10, at=.04, hp=600), punch(0, -1, rate=.76),
                          SUB(66, 24, 1.1, 0), L(MI, 'bong1', (0, 1.3), db=-9, rate=.7))],
    },
}

# Each enemy family's material: one layer when it looses, one when it is struck.
FAMILIES = {
    'BELL': ([K('impactBell_heavy_001', -2, length=.5, hp=300, fade=.3)],
             [K('impactBell_heavy_003', 0, length=.7, fade=.4), L(MI, 'bong1', (0, .7), db=-7, rate=.9, fade=.3)]),
    'KITE': ([K('cloth4', 0, length=.3, hp=250)],
             [K('cloth1', -2, length=.3, hp=200), L(TW, 'thwack-01', (0, .31), db=-6)]),
    'REEL': ([L('chain-winch-sounds', 'winch - Region #1', (.19, .32), hp=500)],
             [L('mechanical-sounds', 'clank1', (0, .6)), L('clock-wind-sounds', 'multiwind2', (0, .4), db=-9)]),
    'KILN': ([L('catching-fire', 'flame_0', (0, .45), hp=80)],
             [L('fire-crackling', 'fire-1', ('loudest', .6), length=.6, hp=200, fade=.3), L('catching-fire', 'flame_0', (0, .45), db=-4, rate=.8)]),
    'SCRIPT': ([K('bookFlip2', 0, length=.3, hp=300)],
               [L('various-paper-sound-effects', 'Paper Ripped - 1', ('loudest', .45), hp=250, length=.45)]),
    'GLASS': ([K('impactGlass_light_003', -2, length=.35, hp=900)],
              [K('impactGlass_heavy_002', 0, length=.6, hp=500), L('ice-breakingshattering', 'LedasLuzta5', (0, .6), db=-8, hp=500)]),
    'ROOT': ([K('creak2', 0, length=.4, hp=150)],
             [K('impactWood_heavy_000', 0, length=.5, rate=.86), K('creak3', -8, length=.4)]),
    'ASH': ([L('catching-fire', 'flame_0', (0, .45), hp=120, db=-2), L(MI, 'clink3', (0, .27), db=-13)],
            [L('fire-crackling', 'fire-1', ('loudest', .6), length=.6, hp=200, fade=.3), L(MI, 'clink1_0', (0, .29), db=-6, rate=.8)]),
    'TIDE': ([L('6-short-water-splashes', 'water_splash-05', (0, .17), hp=250)],
             [L('6-short-water-splashes', 'water_splash-04', (0, .8), hp=150, fade=.3), L('6-short-water-splashes', 'water_splash-02', (0, .4), db=-6)]),
    'NAIL': ([K('impactTin_medium_001', -2, length=.3, hp=600)],
             [K('impactMetal_medium_002', 0, length=.5), L(MI, 'clink2', (0, .25), db=-8)]),
}


def family_clips():
    out = {}
    for fam, (shot, struck) in FAMILIES.items():
        out[f'shot.{fam}'] = [clip(.5, .34, *shot)]
        out[f'struck.{fam}'] = [clip(.7, .42, *struck)]
    return out


# ---- dark voicing ----------------------------------------------------------------------------------------------
# The world is dark fantasy, so every recipe above is voiced down at build time: recordings slower and lower,
# their air cut, the sine drops lower and a little louder, the bells an octave down, and the heaviest blows given
# a low boom of their own recording. A recipe states the sound; these rules state the world's register.
IMPACT = {'hit', 'hitBig', 'guard', 'guardHeavy', 'parry', 'parryPrecise', 'counter', 'counterCrit', 'heavyCounter', 'finisher'}
BOOMED = {'hitBig', 'guardHeavy', 'parryPrecise', 'counterCrit', 'heavyCounter', 'finisher'}
VOICE = [  # cues: (tape rate, low-pass Hz)
    (IMPACT, (.9, 7000)),
    ({'slash', 'whoosh', 'dash', 'backstep', 'finisherCharge'}, (.92, 8000)),
    ({'nock', 'draw', 'charge', 'loose', 'looseHeavy'}, (.88, 5000)),
    ({'ui', 'place', 'confirm'}, (.85, 3500)),
]
BRIGHT_FAMILIES = {'TIDE', 'GLASS', 'SCRIPT'}  # water, glass and paper keep the most air, so they lose the most


def voiced(ly, rate, lp):
    if ly['kind'] == 'src':
        return dict(ly, rate=ly['rate'] * rate, lp=min(ly['lp'] or 20000, lp))
    if ly['kind'] == 'sub':
        return dict(ly, f0=ly['f0'] * .85, f1=ly['f1'] * .85, db=ly['db'] + 1)
    return dict(ly, base=ly['base'] * .5, db=ly['db'] - 3)  # bell


def darken(cue, c):
    if cue.startswith(('shot.', 'struck.')):
        rate, lp = (.85, 3500) if cue.split('.')[1] in BRIGHT_FAMILIES else (.9, 5000)
    else:
        rule = next((r for cues, r in VOICE if cue in cues), None)
        if rule is None:  # prologue foley, thunder, victory and defeat keep their recipe
            return c
        rate, lp = rule
    layers = [voiced(ly, rate, lp) for ly in c['layers']]
    seconds = c['seconds'] / rate  # slower takes need the room
    if cue in BOOMED:  # the first recording again, slowed and low-passed into a boom
        first = next(ly for ly in c['layers'] if ly['kind'] == 'src')
        layers.append(dict(first, rate=first['rate'] * .58, lp=650, hp=35, db=first['db'] - 8, at=first['at'] + .012, fade=None))
        seconds += .18
    return dict(c, seconds=round(seconds, 3), layers=tuple(layers))


def dark(table):
    return {cue: [darken(cue, c) for c in clips] for cue, clips in table.items()}


def bank(name, table):
    sprite = [np.zeros(int(PAD * SR))]
    cursor = PAD
    marks = {}
    for key, clips in table.items():
        marks[key] = []
        for c in clips:
            y = mix(c)
            marks[key].append([round(cursor, 4), round(len(y) / SR, 4)])
            sprite += [y, np.zeros(int(PAD * SR))]
            cursor += len(y) / SR + PAD
    pcm = np.concatenate(sprite).astype(np.float32)
    path = OUT / 'sfx' / f'{name}.mp3'
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '80k', str(path)], input=pcm.tobytes(), check=True)
    return marks


# ---- arena beds and music --------------------------------------------------------------------------------------
def level(y, rms_db, knee=.8):
    """Set loudness by RMS, then round any peak above the knee off below full scale."""
    y = y * (10 ** (rms_db / 20)) / (np.sqrt((y ** 2).mean()) + 1e-12)
    a = np.abs(y)
    over = a > knee
    y[over] = np.sign(y[over]) * (knee + (1 - knee) * np.tanh((a[over] - knee) / (1 - knee)))
    return y * .98


def lufs(y):
    """Integrated loudness (EBU R128) of a stereo float clip, measured by ffmpeg."""
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                          '-af', 'ebur128', '-f', 'null', '-'], input=y.astype(np.float32).tobytes(),
                         capture_output=True, check=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])


def loud(y, target, knee=.9):
    """Set integrated loudness to `target` LUFS, so tracks and beds match by ear rather than by RMS."""
    for _ in range(3):
        y = level(y, 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-12) + target - lufs(y), knee)
    return y


def encode_loud(y, target, path, bitrate, knee=.9):
    """Encode a stereo loop at `target` LUFS as measured after MP3 encoding (the encoder's low-pass costs ~0.6 dB)."""
    aim = target
    for _ in range(3):
        z = loud(y, aim, knee)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                        '-c:a', 'libmp3lame', '-b:a', bitrate, str(path)], input=z.astype(np.float32).tobytes(), check=True)
        got = lufs(decode(path, ch=2))
        if abs(got - target) < .15:
            break
        aim += target - got


def stereo(path, start, dur, rate=1.0):
    return decode(path, start, dur, ch=2, rate=rate)


def loop_seam(x, seconds, fade=1.2):
    """Cut a loop of `seconds` whose last `fade` seconds cross into its own opening."""
    n, f = round(seconds * SR), int(fade * SR)
    assert len(x) >= n + f, (len(x) / SR, seconds)
    y = x[:n].copy()
    w = np.sin(np.linspace(0, np.pi / 2, f))[:, None] ** 2
    y[:f] = x[n:n + f] * (1 - w) + x[:f] * w
    return y


def bed_layer(pack, stem, start, db, rate=1.0, hp=None, lp=None, seconds=24.0):
    path = find(pack, stem)
    total = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)]))
    need = seconds + 1.3
    reps = math.ceil(need / max(.5, total - start))
    x = np.concatenate([stereo(path, start if i == 0 else 0, need * rate, rate) for i in range(reps)])[:int(need * SR) + 1]
    if hp or lp:
        x = np.stack([filt(x[:, c], hp, lp) for c in range(2)], 1)
    x = loop_seam(x, seconds)
    return x * (10 ** (db / 20)) / (np.sqrt((x ** 2).mean()) + 1e-12)


RAIN = 'rain-loopable'
BEDS = {  # levels are RMS dB relative to each other; the runtime sets the bed level
    'gate': [(RAIN, '1', 0, -2), ('wind', 'Wind', 0, -12, 1.0, 80, 5000), ('fireplace-sound-loop', 'fire', 40, -20, 1.0, 120, 6000)],
    'high': [(RAIN, '2', 0, -4), ('wind', 'Wind2', 0, -7, 1.0, 60, 6000), ('wind', 'Wind3', 0, -11, .9, 60, 4000)],
    'kiln': [(RAIN, '3', 0, -9, 1.0, 200, 9000), ('fireplace-sound-loop', 'fire', 120, -3, .9, 40, 7000),
             ('dark-ambiences', 'ambience-3', 0, -14, .7, 30, 900)],
    'grave': [(RAIN, '4', 0, 0), ('dark-ambiences', 'ambience-1', 0, -14, .8, 30, 1200)],
    'ash': [('fireplace-sound-loop', 'fire', 260, -4, .82, 40, 5000), ('dark-ambiences', 'ambience-4', 0, -10, .75, 30, 1500),
            (RAIN, '1', 10, -14, 1.0, 300, 8000)],
    'camp': [('fireplace-sound-loop', 'fire', 200, -1, 1.0, 60, 9000), ('crickets-ambient-noise-loopable', 'crickets_1', 0, -15, 1.0, 1500, None),
             (RAIN, '2', 5, -16, 1.0, 300, 7000)],
}


def beds():
    (OUT / 'amb').mkdir(parents=True, exist_ok=True)
    for arena, layers in BEDS.items():
        # The runtime sets the bed's level under the score.
        encode_loud(sum(bed_layer(*ly) for ly in layers), -19.0, OUT / 'amb' / f'{arena}.mp3', '64k', knee=.8)


TRACKS = {  # name: (pack, stem, loop start sample, loop length samples, seam fade s, LUFS) at 44.1 kHz
    # Loop points were measured by find_loop below (`... SOURCE OUT loops`); each seam lands where the source
    # itself repeats, so the fade only covers the last few milliseconds of difference.
    # The battle tracks sit at -14.7 LUFS so a change of arena never jumps in level; the camp sits lower.
    'arena': ('the-sad-battle', 'the_sad_battle_0', 412672, 2012426, .09, -14.7),
    'deep': ('chasing-despair', 'chasing despair_0', 3722240, 2116800, .09, -14.7),
    'boss': ('the-march-of-devils-dome', 'the_march_of_devils_dome_2', 3104768, 1912094, .09, -14.7),
    'camp': ('a-lonely-and-mournful-tune', 'lonely_mournful_tune_0', 5121024, 2469653, 1.2, -17.5),
}
HOP = 1024


def find_loop(x, lo=32.0, hi=58.0, win=3.0):
    """Rank loops of lo..hi s: the 3 s after the loop's start must sound like the 3 s after its end, then the
    length is moved by up to one hop so the waveforms line up. Returns (score, start sample, length samples)."""
    mono = x.mean(1)
    n = len(mono) // HOP - 1
    fr = np.lib.stride_tricks.sliding_window_view(mono, 2048)[::HOP][:n] * np.hanning(2048)
    bands = np.log(np.add.reduceat(np.abs(np.fft.rfft(fr, axis=1)), np.unique(np.geomspace(2, 560, 25).astype(int)), axis=1)[:, :-1] + 1e-6)
    flux = np.maximum(0, np.diff(bands, axis=0, prepend=bands[:1])).sum(1, keepdims=True)
    f = np.hstack([bands - bands.mean(1, keepdims=True), flux / (flux.std() + 1e-9)])
    f = (f - f.mean(0)) / (f.std(0) + 1e-9)
    f /= np.linalg.norm(f, axis=1, keepdims=True) + 1e-9
    w, ranked = int(win * SR / HOP), []
    for lag in range(int(lo * SR / HOP), int(hi * SR / HOP)):
        if n - lag - w <= 0:
            break
        c = np.concatenate([[0], np.cumsum((f[:n - lag] * f[lag:]).sum(1))])
        sc = ((c[w:] - c[:-w]) / w)[:n - lag - w]
        i = int(np.argmax(sc))
        ranked.append((float(sc[i]), i * HOP, lag * HOP))
    out = []
    for score, start, length in sorted(ranked, reverse=True)[:5]:
        a = mono[start:start + SR // 2]
        corr = [np.dot(a, mono[start + length + t:start + length + t + len(a)]) for t in range(-HOP, HOP + 1)]
        out.append((round(score, 3), start, length + int(np.argmax(corr)) - HOP))
    return out


def music():
    (OUT / 'bgm').mkdir(parents=True, exist_ok=True)
    for name, (pack, stem, start, length, fade, target) in TRACKS.items():
        x = decode(find(pack, stem), ch=2)
        y = loop_seam(x[start:start + length + int(fade * SR) + 1], length / SR, fade)
        encode_loud(y, target, OUT / 'bgm' / f'{name}.mp3', '96k')


if __name__ == '__main__':
    parts = sys.argv[3:] or ['sfx', 'amb', 'bgm']
    if 'sfx' in parts:
        table = {'core': bank('combat', dark({**CORE, **family_clips()}))}
        for fighter, clips in FIGHTERS.items():
            table[fighter] = bank(f'fighter-{fighter}', dark(clips))
        (OUT / 'sfx' / 'combat.json').write_text(json.dumps(table, indent=1) + '\n')
    if 'amb' in parts:
        beds()
    if 'bgm' in parts:
        music()
    if 'loops' in parts:  # measure loop candidates for TRACKS
        for name, (pack, stem, *_) in TRACKS.items():
            print(name, find_loop(decode(find(pack, stem), ch=2)))
    if os.environ.get('MELEE_SOUND_SOURCES'):  # optional: "sha256  path" of every source read
        lines = sorted(f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(ROOT)}' for p in USED)
        Path(os.environ['MELEE_SOUND_SOURCES']).write_text('\n'.join(lines) + '\n')
