"""두 사람의 예전 그림을 작가의 최신 원화로 바꾼다 (모델 시트: docs/melee/MODEL-SHEET.ko.md).

python3 scripts/melee-model-sheet.py <원화 폴더>   원화 이름은 18106.webp ~ 18130.webp
얼굴, 전신, 말 안 듣는 얼굴, 카드 일곱 장, 옛 일섬 그림, 이야기 속 몸을 원래 파일 이름과 크기로 만든다.
원화를 새로 그리지 않는다. 배경을 비우고, 잘라서 줄이고, 색 수만 맞춘다.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

src = Path(sys.argv[1])
A = Path(__file__).resolve().parent.parent / 'assets/melee'
read = lambda n: Image.open(src / f'{n}.webp').convert('RGB')


def clear(im, near=16, hole=900):
    """테두리와 이어진 한 색 배경, 그리고 머리카락과 팔 사이에 갇힌 넓은 배경을 비운다."""
    a = np.asarray(im)
    edge = np.concatenate([a[0], a[:, 0], a[:, -1]])
    flat = np.abs(a.astype(int) - np.median(edge, 0)).max(2) <= near
    label, n = ndimage.label(flat)
    size = ndimage.sum(flat, label, range(n + 1))
    rim = np.unique(np.concatenate([label[0], label[-1], label[:, 0], label[:, -1]]))
    gone = np.isin(label, [i for i in range(1, n + 1) if i in rim or size[i] >= hole])
    return Image.fromarray(np.dstack([a, np.where(gone, 0, 255).astype(np.uint8)]))


def small(im, size):
    """가장자리가 번지지 않게 줄인다: 색은 보이는 부분만 평균하고 투명도는 반으로 가른다."""
    a = np.asarray(im.convert('RGBA')).astype(float)
    k = a[..., 3:] / 255
    p = [np.asarray(Image.fromarray((a[..., i] * k[..., 0]).astype(np.float32)).resize(size, Image.BOX)) for i in range(3)]
    m = np.asarray(Image.fromarray(k[..., 0].astype(np.float32)).resize(size, Image.BOX))
    rgb = np.dstack(p) / np.maximum(m, 1e-3)[..., None]
    return Image.fromarray(np.dstack([rgb.clip(0, 255), np.where(m >= .5, 255, 0)]).astype(np.uint8))


def alone(im, least=1500):
    """옆 칸에서 넘어온 조각을 버린다."""
    a = np.asarray(im).copy()
    label, n = ndimage.label(a[..., 3] > 0, np.ones((3, 3)))
    size = ndimage.sum(a[..., 3] > 0, label, range(n + 1))
    a[(label > 0) & (size[label] < least)] = 0
    return Image.fromarray(a)


def bust(n, box):
    """표정 원화의 한 칸."""
    return alone(clear(read(n).crop(box)))


# 표정 원화의 칸 (왼쪽 위부터 평온, 미소, 분노 / 놀람, 고통, 부끄러움)
MOODS = ['calm', 'smile', 'anger', 'surprise', 'pain', 'shy']
HERO = {m: (14 + 530 * (i % 3), 130 + 776 * (i // 3), 516 + 530 * (i % 3), 822 + 770 * (i // 3)) for i, m in enumerate(MOODS)}
LIV = {m: (96 + 475 * (i % 3), 150 + 672 * (i // 3), 572 + 475 * (i % 3), 760 + 672 * (i // 3)) for i, m in enumerate(MOODS)}


def portraits():
    out = A / 'portraits'
    for f, n, box, face, icon in (('hero', 18112, HERO['calm'], (22, 0, 502, 480), (190, 60, 500, 370)),
                                  ('liv', 18113, LIV['calm'], (0, 0, 476, 476), (50, 30, 380, 360))):
        im = bust(n, box)
        im.crop(face).resize((480, 480), Image.NEAREST).save(out / f'{f}-face.webp', lossless=True, method=6)
        small(im.crop(icon), (112, 112)).save(out / f'{f}-icon.webp', lossless=True, method=6)
    for f, n in (('hero', 18114), ('liv', 18129)):
        im = clear(read(n))
        x0, y0, x1, y1 = im.getbbox()
        side = max(x1 - x0, y1 - y0)
        full = Image.new('RGBA', (side, side))
        full.paste(im.crop((x0, y0, x1, y1)), ((side - x1 + x0) // 2, side - y1 + y0))
        small(full, (640, 640)).save(out / f'{f}.webp', lossless=True, method=6)


def refusals():
    """말 안 듣는 순간의 큰 얼굴. 무대에서는 400×167로 줄어든다. 두 번째 얼굴(-echo)은 다른 표정이다."""
    W, H = 400, 167
    for f, n, cells, faces, ember in (
            ('hero', 18112, HERO, {'pride': 'anger', 'pride-echo': 'calm', 'scorn': 'smile', 'scorn-echo': 'pain'}, [(120, 18, 34), (214, 60, 48)]),
            ('liv', 18113, LIV, {'fear': 'surprise', 'fear-echo': 'pain', 'pride': 'anger', 'pride-echo': 'calm'}, [(116, 78, 24), (226, 170, 70)])):
        for i, (name, mood) in enumerate(faces.items()):
            im = bust(n, cells[mood])
            k = 1.75 if f == 'hero' else 2.15   # 원화의 도트 하나가 화면에서 네다섯 칸이 된다
            w = round(im.width / k)
            im = small(im, (w, round(im.height / k)))
            plate = Image.new('RGBA', (W, H), (4, 3, 7, 255))
            rng = np.random.default_rng(7 + i)
            px = plate.load()
            for _ in range(70):   # 뒤로 날리는 불티
                x, y, c = int(rng.integers(0, W - 4)), int(rng.integers(0, H - 2)), ember[int(rng.integers(2))]
                for d in range(int(rng.integers(1, 4))):
                    px[x + d, max(0, y - d // 2)] = (*c, 255)
            x0, y0 = (W - w) // 2 + (-22 if f == 'hero' else 0), (-70 if f == 'hero' else -14)
            a = np.asarray(im).copy()
            if f == 'hero':   # 칸 끝에서 잘린 머리카락과 목도리는 어둠 속으로 사라진다
                fade = np.clip(np.arange(w) / 46, 0, 1)[None, :, None]
                a[..., :3] = (a[..., :3] * fade + np.array([4, 3, 7]) * (1 - fade)).astype(np.uint8)
            im = Image.fromarray(a)
            plate.paste(im, (x0, y0), im)
            plate.convert('RGB').save(A / f'ego-refusal/{f}-{name}.webp', lossless=True, method=6)


def cards():
    """인물이 그려진 카드 일곱 장 (128×96). 색 수는 목록에 적힌 수와 같아야 한다."""
    path = A / 'hand-painted/manifest.json'
    book = json.loads(path.read_text())
    for name, n, box, focus in (
            ('hero-heroFocus', 18109, (330, 300, 1130, 900), None), ('hero-heroLunge', 18108, (300, 40, 1420, 880), None),
            ('hero-ironSet', 18106, (560, 420, 1220, 915), None), ('hero-oathEdge', 18116, (280, 90, 1340, 885), None),
            ('liv-livCoil', 18111, (180, 350, 1580, 1400), None), ('liv-hookReap', 18110, (560, 240, 1440, 900), None),
            ('liv-livBleed', 18123, (520, 270, 1480, 990), None)):
        im = read(n).crop(box).resize((128, 96), Image.BOX)
        a = np.maximum(np.asarray(im), 4)
        q = Image.fromarray(a.astype(np.uint8)).quantize(60, Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
        q.save(A / f'hand-painted/{name}.png', optimize=True)
        entry = next(c for c in book['cards'].values() if c['file'] == name + '.png')
        px = np.asarray(q).astype(int)
        entry['palette'] = len({tuple(c) for c in px.reshape(-1, 3)})
        light = (px * [3, 6, 1]).sum(2) / 10
        fx, fy = entry['focus']
        if light[fy, fx] <= 95:   # 눈이 머무는 곳은 밝은 점이어야 한다
            ys, xs = np.nonzero(light[8:68, 24:104] > 110)
            j = np.argmin((xs + 24 - fx) ** 2 + (ys + 8 - fy) ** 2)
            entry['focus'] = [int(xs[j]) + 24, int(ys[j]) + 8]
    path.write_text(json.dumps(book, ensure_ascii=False, indent=2) + '\n')


def film_cards(folder):
    """받은 영상의 한 장면으로 만든 카드 그림. 영상 폴더에는 s18045/001.png 같은 장면이 있다."""
    path = A / 'hand-painted/manifest.json'
    book = json.loads(path.read_text())
    for kind, owner, film, n, box, name in (('heroMoon', 'hero', 18045, 107, (0, 30, 288, 246), '검은 검사 / 달빛 관통'),
                                            ('heroLock', 'hero', 18079, 160, (24, 60, 264, 240), '검은 검사 / 맹세의 자물쇠'),
                                            ('livPetal', 'liv', 18081, 168, (10, 60, 278, 261), '리브 / 꽃비'),
                                            ('heroShade', 'hero', 18032, 82, (30, 66, 288, 260), '검은 검사 / 붉은 그림자'),
                                            ('livStorm', 'liv', 18044, 88, (10, 30, 282, 234), '리브 / 금빛 회오리'),
                                            ('livStake', 'liv', 18053, 102, (14, 66, 282, 267), '리브 / 사슬 말뚝')):
        im = Image.open(Path(folder) / f's{film}/{n:03d}.png').convert('RGB')
        k = im.width / 288
        im = im.crop([round(v * k) for v in box]).resize((128, 96), Image.BOX)
        q = Image.fromarray(np.maximum(np.asarray(im), 4).astype(np.uint8)).quantize(60, Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
        q.save(A / f'hand-painted/{owner}-{kind}.png', optimize=True)
        px = np.asarray(q).astype(int)
        light = (px * [3, 6, 1]).sum(2) / 10
        ys, xs = np.nonzero(light[8:68, 24:104] > 120)
        j = np.argmin((xs + 24 - 64) ** 2 + (ys + 8 - 44) ** 2)
        book['cards'][kind] = {'owner': owner, 'file': f'{owner}-{kind}.png', 'focus': [int(xs[j]) + 24, int(ys[j]) + 8],
                               'caption': name + ' / CARD', 'palette': len({tuple(c) for c in px.reshape(-1, 3)}), 'look': 40}
    path.write_text(json.dumps(book, ensure_ascii=False, indent=2) + '\n')


def finishers():
    """연습에서만 쓰는 옛 일섬 그림 (위: 겨누기, 아래: 베기). 756×252 두 장."""
    for f, top, cut in (('hero', (18109, (0, 330, 1600, 863)), (18108, (0, 60, 1600, 593))),
                        ('liv', (18111, (0, 330, 1600, 863)), (18110, (0, 250, 1600, 783)))):
        plate = Image.new('RGB', (756, 504))
        for i, (n, box) in enumerate((top, cut)):
            plate.paste(read(n).crop(box).resize((756, 252), Image.BOX), (0, 252 * i))
        plate.save(A / f'finisher-cinematic-v1/{f}.webp', quality=86, method=6)


def fit(im, height, foot=None):
    """키를 맞춰 줄인다."""
    im = im.crop(im.getbbox())
    for tall in range(height, height + 6):   # 얇은 끝줄이 사라져도 키가 맞게
        out = small(im, (round(im.width * tall / im.height), tall))
        out = out.crop(out.getbbox())
        if out.height >= height:
            return out
    return out


def bright(im, k=1.16):
    """원화를 작게 줄이면 어두워진다. 영상에서 옮긴 도트의 밝기에 맞춘다."""
    a = np.asarray(im).astype(float)
    a[..., :3] = (a[..., :3] * k).clip(0, 255)
    return Image.fromarray(a.astype(np.uint8))


def travel():
    """이야기와 이동에 쓰는 검은 검사의 여섯 자세. 영상 동작과 원화에서 고른다."""
    path = A / 'travel/body.json'
    text = json.loads(path.read_text())
    old = Image.open(A / 'travel/hero.png').convert('RGBA')
    reel = {f: Image.open(A / f'reel/{f}.webp').convert('RGBA') for f in ('hero-guard', 'hero-wide', 'hero')}
    def cell(f, i):
        im = reel[f].crop((i % 8 * 180, i // 8 * 180, i % 8 * 180 + 180, i // 8 * 180 + 180))
        a = np.asarray(im).copy()   # 잘려 남은 칼빛 조각은 지운다
        label, n = ndimage.label(a[..., 3] > 0, np.ones((3, 3)))
        size = ndimage.sum(a[..., 3] > 0, label, range(n + 1))
        a[(label > 0) & (size[label] < 60)] = 0
        im = Image.fromarray(a)
        return im.crop(im.getbbox())
    poses = [cell('hero-wide', 14), cell('hero-wide', 2), cell('hero-guard', 0), bright(fit(clear(read(18114)), 108)), cell('hero-guard', 13), cell('hero', 51)]
    sheet = Image.new('RGBA', (480, 320))
    for i, im in enumerate(poses):
        floor = 139 if i == 1 else 144
        a, body = np.asarray(im), text['hero'][i]
        # 가운데는 발이 아니라 몸통의 무게중심에 맞춘다
        cx = int(np.average(np.arange(im.width), weights=(a[..., 3] > 0).sum(0)))
        bx = body['points'][4][0]
        x, y = min(max(bx - cx, 1), 159 - im.width), floor - im.height
        one = Image.new('RGBA', (160, 160)); one.paste(im, (x, y), im)
        solid = np.asarray(one)[..., 3] > 0
        ys, xs = np.nonzero(solid)
        ob = body['bbox']; nb = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
        top = min(ob[1], 48) if i in (3, 4) else ob[1]
        used, points = set(), []
        for px, py in body['points']:   # 아홉 부위: 예전 자리를 새 키에 맞추고, 그림이 있는 가장 가까운 점으로
            head = nb[1] if i != 4 else nb[3] - 100
            ty = head + (py - (ob[1] if i != 4 else ob[3] - 100)) * (nb[3] - head) / (ob[3] - (ob[1] if i != 4 else ob[3] - 100))
            order = np.argsort((xs - px) ** 2 + (ys - ty) ** 2)
            j = next(j for j in order if (int(xs[j]), int(ys[j])) not in used)
            used.add((int(xs[j]), int(ys[j]))); points.append([int(xs[j]), int(ys[j])])
        text['hero'][i] = {'points': points, 'bbox': nb}
        sheet.paste(one, (i % 3 * 160, i // 3 * 160), one)
    a = np.asarray(sheet)
    q = Image.fromarray(a[..., :3]).quantize(46, Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    out = np.dstack([np.asarray(q), a[..., 3]]); out[a[..., 3] == 0] = 0
    save(out, A / 'travel/hero.png')
    path.write_text(json.dumps(text, separators=(',', ':')) + '\n')


def hush(im, box, colors, tint=(1, 1, 1)):
    """원화의 도트 하나를 네 칸으로 맞춰 249칸짜리 조각을 만든다."""
    im = small(im.crop(box), (249, 249))
    a = np.asarray(im).astype(float)
    a[..., :3] *= tint
    a = a.astype(np.uint8)
    q = np.asarray(Image.fromarray(a[..., :3]).quantize(colors, Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
    out = np.dstack([q, a[..., 3]])
    out[a[..., 3] == 0] = 0
    return out


def door():
    """문틈의 소리를 듣는 검은 검사 (18127). 문은 게임의 문을 쓰고 인물만 옮긴다. 손끝이 빛에 닿는다."""
    im = np.asarray(clear(read(18127), near=5, hole=2500)).copy()
    y, x = np.mgrid[:1600, :1600]
    rgb = im[..., :3].astype(int)
    skin = (rgb[..., 0] > 120) & (rgb[..., 0] - rgb[..., 2] > 34) & (x < 1066) & (y > 785) & (y < 915)
    im[..., 3] = np.where((x < 996) | skin | ((x < 1034) & (y > 868) & (y < 960)), im[..., 3], 0)
    path = A / 'prologue/listening-door.png'
    sheet = np.asarray(Image.open(path).convert('RGBA')).copy()
    sheet[1:250, 643:892] = hush(Image.fromarray(im), (450, 440, 1072, 1062), 44)
    Image.fromarray(sheet).save(path, optimize=True)


def unarmed():
    """결말에서 칼을 집어넣고 선 검은 검사: 선 원화(18114)에서 칼날만 지운다."""
    path = A / 'prologue/first-touch.png'
    x0, y0, w, h = json.loads((A / 'prologue/first-touch.json').read_text())['sheathed']
    sheet = np.asarray(Image.open(path).convert('RGBA')).copy()
    a = np.asarray(clear(read(18114))).copy()
    y, x = np.mgrid[:1600, :1600]
    dx, dy = 1336 - 1004, 1292 - 905
    t = ((x - 1004) * dx + (y - 905) * dy) / (dx * dx + dy * dy)
    off = np.abs((x - 1004) * dy - (y - 905) * dx) / np.hypot(dx, dy)
    a[(t > .1) & (off < 34)] = 0
    im = bright(fit(alone(Image.fromarray(a)), 106))
    old = np.nonzero(sheet[y0:y0 + h, x0:x0 + w, 3].any(1))[0].max() + 1
    cel = Image.new('RGBA', (w, h))
    cel.paste(im, ((w - im.width) // 2, old - im.height), im)
    sheet[y0:y0 + h, x0:x0 + w] = np.asarray(cel)
    Image.fromarray(sheet).save(path, optimize=True)


def gold():
    """리브의 카드에 남은 초록 칼빛을 전투와 같은 금빛으로. 풀과 덩굴은 그대로 둔다."""
    path = A / 'hand-painted/manifest.json'
    book = json.loads(path.read_text())
    for folder, names in (('hand-painted', ('hookReap-crush', 'hookReap-rip', 'livWhirl', 'leverGuard')), ('first-cards', ('lowReap', 'rootCross'))):
        for name in names:
            file = A / f'{folder}/liv-{name}.png'
            a = np.asarray(Image.open(file).convert('RGB')).astype(int)
            r, g, b = a[..., 0], a[..., 1], a[..., 2]
            glow = (g > 100) & (g - b > 42) & (g > r)
            if name == 'leverGuard':   # 이끼 낀 돌은 그대로
                glow[:, :106] = False
                glow[58:] = False
            label, n = ndimage.label(glow, np.ones((3, 3)))
            size = ndimage.sum(glow, label, range(n + 1))
            glow &= size[label] >= 9   # 풀잎의 밝은 점은 작다
            new = np.dstack([np.minimum(g * 1.04, 255), g * .80 + 8, b * .55 + 10]).astype(int)
            a[glow] = new[glow]
            q = Image.fromarray(a.astype(np.uint8))
            q.save(file, optimize=True)
            for c in book['cards'].values():
                if folder == 'hand-painted' and c['file'] == file.name:
                    c['palette'] = len({tuple(v) for v in np.asarray(q).reshape(-1, 3)})
    path.write_text(json.dumps(book, ensure_ascii=False, indent=2) + '\n')


def boat():
    """마지막 배 앞의 리브. 우는 그림(18130)에서 선 그림(18129)을 빼면 눈물만 남는다."""
    path = A / 'prologue/last-boat.png'
    sheet = np.asarray(Image.open(path).convert('RGBA')).copy()
    x0, y0, k, tint = 460, 165, 2.5, (.97, .87, .87)   # 노을 앞이라 조금 어둡다
    a = np.asarray(clear(read(18129), hole=300)).copy()   # 낫이 빈 배와 해를 가려서, 이 장면에서는 뺀다
    y, x = np.mgrid[:1600, :1600]
    a[(x > 895) & (y < 395)] = 0
    a[(x > 926) & (y < 462)] = 0
    a[(x > 956) & (y < 480)] = 0
    body = alone(Image.fromarray(a), 400)
    sheet[1:250, 645:894] = hush(body, (x0, y0, x0 + 622, y0 + 622), 60, tint)
    sheet[252:500, 645:] = 0
    lamp = np.asarray(Image.open(path).convert('RGBA'))[336:349, 645:678]
    sheet[336:349, 645:678] = lamp
    # 감은 눈: 눈꺼풀이 내려오고 속눈썹만 남는다
    lids = np.zeros((31, 62, 4), np.uint8)
    skin, lash = np.array([238, 176, 146]) * tint, (44, 16, 22)
    for (a, b), top in (((136, 148), 38), ((152, 160), 38)):
        lids[top - 30:top - 26, a - 128:b - 128] = (*skin.astype(int), 255)
        lids[top - 26:top - 22, a - 128:b - 128] = (*lash, 255)
    sheet[260:291, 645:707] = lids
    wet, dry = (np.asarray(read(n)).astype(int) for n in (18130, 18129))
    drop = np.dstack([wet, np.where(np.abs(wet - dry).max(2) > 40, 255, 0)]).astype(np.uint8)
    drop = np.asarray(Image.fromarray(drop).crop((795, 274, 835, 384)))
    tear = np.zeros((44, 16, 4), np.uint8)
    for v in range(44):   # 얇은 줄이라 평균하지 않고, 젖은 점이 하나라도 있으면 남긴다
        for u in range(16):
            box = drop[int(v * k):int((v + 1) * k), int(u * k):int((u + 1) * k)].reshape(-1, 4)
            on = box[box[:, 3] > 0]
            if len(on) >= 2:
                tear[v, u] = (*on[:, :3].mean(0).astype(int), 255)
    for i in range(6):
        cel = tear.copy()
        cel[(6, 14, 22, 30, 37, 44)[i]:] = 0
        sheet[352:396, 645 + 18 * i:661 + 18 * i] = cel
    Image.fromarray(sheet).save(path, optimize=True)
    note = A / 'prologue/last-boat.json'
    book = json.loads(note.read_text())
    book['frames']['tear'] = [645, 352, 16, 44, 6]
    book['at'].update(lids=[128, 30], tear=[134, 44])
    note.write_text(json.dumps(book, indent=2) + '\n')


def save(a, path):
    """검사가 바로 읽을 수 있게 거르기 없는 PNG 한 덩어리로 쓴다."""
    import struct, zlib
    h, w, _ = a.shape
    raw = b''.join(b'\0' + a[y].astype(np.uint8).tobytes() for y in range(h))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


if __name__ == '__main__':
    if len(sys.argv) > 2:   # python3 scripts/melee-model-sheet.py <원화 폴더> <영상 폴더>: 새 카드 그림만
        film_cards(sys.argv[2])
        sys.exit()
    portraits(); refusals(); cards(); finishers(); travel(); door(); boat(); unarmed(); gold()
