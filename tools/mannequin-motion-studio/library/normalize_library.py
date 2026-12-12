"""Normalize the mannequin motion library: one body scale across every frame and motion.

Each 4-frame strip is 160px cells with the feet pivot at (80, 144). Generated frames drift in scale (the head of one
frame can be 1.3x the next), so a character retargeted onto them would pulse in size. The head (#FFD84D) is the one
part whose size does not change with the pose, so every frame is rescaled about the pivot until its head matches the
library-wide median head size. Nearest-neighbour keeps the binary alpha and hard pixels.

Usage: python3 -I normalize_library.py <source-library-dir> <out-dir>
"""
import colorsys, json, math, os, statistics, sys
from PIL import Image, ImageDraw

CELL, PX, PY = 160, 80, 144
# The first 8 motions came from an earlier batch whose yellow is darker, so parts are told apart by hue, not exact RGB.
# hue in degrees: head yellow, chest blue, pelvis green, front arm/leg red-magenta, back arm/leg orange-brown.
BODY_HUES = {'head': (38, 62), 'chest': (192, 216), 'pelvis': (138, 165), 'red': (328, 372), 'brown': (12, 36)}


def part(rgb):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in rgb))
    if s < 0.5 or v < 0.3:
        return None
    deg = h * 360
    for name, (a, b) in BODY_HUES.items():
        if a <= deg <= b or a <= deg + 360 <= b:
            if name == 'head' and v < 0.75:
                return None
            return name
    return None
MIN_F, MAX_F = 0.6, 1.6
# Motions 1-8 are an earlier batch: an orange head the same hue as the back leg, so the head cannot be measured, and
# chest size is thrown off by speed lines and foreshortening. They already hold a steady size and are left as drawn.
KEEP = set(range(1, 9))
# Frames a retarget should not take as they are: noted in the catalog, pixels left untouched.
FLAGS = {86: [{'frame': 4, 'issue': 'back_view', 'note': 'seen from behind: the front/back limb colours no longer say near/far side'}]}

# Signature move names of existing games -> generic names (poses stay; names must not ship in our game).
RENAME = {
    37: ('037_rising_spiral_uppercut', 'Rising Spiral Uppercut', '상승 회전 어퍼컷'),
    38: ('038_somersault_arc_kick', 'Somersault Arc Kick', '공중제비 서머솔트 킥'),
    39: ('039_leaping_fist_uppercut', 'Leaping Fist Uppercut', '도약 주먹 어퍼컷'),
    41: ('041_flame_rising_slash', 'Flame Rising Slash', '화염 상승 베기'),
    42: ('042_lightning_step_uppercut', 'Lightning Step Uppercut', '전광 스텝 어퍼'),
    43: ('043_rising_blade_thrust', 'Rising Blade Thrust', '검 상승 찌르기 대공'),
    47: ('047_twin_palm_energy_blast', 'Twin-Palm Energy Blast', '양손 기공탄'),
    48: ('048_spinning_slash_wave', 'Spinning Slash Wave', '회전 참격파'),
    49: ('049_ground_wave_strike', 'Ground Wave Strike', '지면 충격파 타격'),
    50: ('050_diagonal_air_blast', 'Diagonal Air Blast', '공중 사선 기공탄'),
    71: ('071_sword_energy_wave', 'Sword Energy Wave', '검기 파동 날리기'),
    82: ('082_rapid_flurry_kicks', 'Rapid Flurry Kicks', '초고속 연타 킥'),
    83: ('083_rapid_palm_barrage', 'Rapid Palm Barrage', '초고속 연속 장타'),
    84: ('084_wild_rush_finisher', 'Wild Rush Finisher', '광폭 난무 피니시'),
    85: ('085_dash_burst_punch', 'Dash Burst Punch', '돌진 폭발 주먹'),
    86: ('086_blackout_multi_hit_rush', 'Blackout Multi-Hit Rush', '암전 다단 난격'),
    87: ('087_spinning_advance_kick', 'Spinning Advance Kick', '회전 돌진 킥'),
    89: ('089_aerial_flurry_kick_combo', 'Aerial Flurry Kick Combo', '공중 연환 킥'),
}


def parts(cell):
    px = cell.load()
    head, body = 0, []
    for y in range(CELL):
        for x in range(CELL):
            c = px[x, y]
            if not c[3]:
                continue
            p = part(c[:3])
            if p:
                body.append((x, y))
                head += p == 'head'
    bb = None
    if body:
        xs, ys = [b[0] for b in body], [b[1] for b in body]
        bb = (max(0, min(xs) - 2), max(0, min(ys) - 2), min(CELL, max(xs) + 3), min(CELL, max(ys) + 3))
    return math.sqrt(head), bb


def scale_cell(cell, f, bb):
    if not bb:
        return cell, f, False
    # the largest factor that keeps the scaled body inside the cell (slash trails and weapons may clip at the edge)
    lim = min(
        PX / max(1e-6, PX - bb[0]) if bb[0] < PX else 9,
        (CELL - PX) / max(1e-6, bb[2] - PX) if bb[2] > PX else 9,
        PY / max(1e-6, PY - bb[1]) if bb[1] < PY else 9,
        (CELL - PY) / max(1e-6, bb[3] - PY) if bb[3] > PY else 9,
    )
    limited = f > lim
    f = min(f, lim)
    w, h = max(1, round(CELL * f)), max(1, round(CELL * f))
    big = cell.resize((w, h), Image.NEAREST)
    out = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    if f <= 1:
        out.alpha_composite(big, (round(PX - PX * f), round(PY - PY * f)))
    else:
        ox, oy = round(PX * f - PX), round(PY * f - PY)
        out.alpha_composite(big.crop((ox, oy, ox + CELL, oy + CELL)))
    return out, f, limited


def main(src, dst):
    cat = json.load(open(os.path.join(src, 'catalog.json'), encoding='utf-8'))
    strips = {m['id']: Image.open(os.path.join(src, m['strip'])).convert('RGBA') for m in cat['motions']}
    cells = {k: [im.crop((i * CELL, 0, i * CELL + CELL, CELL)) for i in range(4)] for k, im in strips.items()}
    info = {k: [parts(c) for c in v] for k, v in cells.items()}
    sizes = {k: [0 if k in KEEP else i[0] for i in v] for k, v in info.items()}
    target = statistics.median(s for v in sizes.values() for s in v if s > 0)
    os.makedirs(os.path.join(dst, 'strips'), exist_ok=True)
    os.makedirs(os.path.join(dst, 'sheets'), exist_ok=True)
    report = {'target_head_px': round(target, 2), 'motions': []}
    for m in cat['motions']:
        k = m['id']
        seen = [s for s in sizes[k] if s > 0]
        med = statistics.median(seen) if seen else 0  # no head in any frame: the motion keeps its own scale
        out, rows = [], []
        for i, (c, (_, bb)) in enumerate(zip(cells[k], info[k])):
            s = sizes[k][i]
            occluded = s < med * 0.6  # head hidden or turned away: use the motion's own scale
            f = 1.0 if not med else max(MIN_F, min(MAX_F, target / (med if occluded else s)))
            o, f2, limited = scale_cell(c, f, bb)
            out.append(o)
            rows.append({'frame': i + 1, 'head_px': round(s, 1), 'factor': round(f2, 3), 'head_occluded': bool(med) and occluded,
                         'fit_limited': limited, 'kept_scale': not med})
        if k in RENAME:
            m['code'], m['name_en'], m['name_ko'] = RENAME[k]
            m['renamed_from_signature_move'] = True
        if k in FLAGS:
            m['review_flags'] = FLAGS[k]
        m['strip'] = f"strips/{m['code']}_1x4.png"
        m['sheet'] = f"sheets/{m['code']}_2x2.png"
        strip = Image.new('RGBA', (CELL * 4, CELL), (0, 0, 0, 0))
        sheet = Image.new('RGBA', (CELL * 2, CELL * 2), (0, 0, 0, 0))
        for i, o in enumerate(out):
            strip.alpha_composite(o, (i * CELL, 0))
            sheet.alpha_composite(o, ((i % 2) * CELL, (i // 2) * CELL))
        strip.save(os.path.join(dst, m['strip']))
        sheet.save(os.path.join(dst, m['sheet']))
        report['motions'].append({'id': k, 'code': m['code'], 'frames': rows})
    cat['version'] = cat.get('version', '2.0') + '-normalized'
    cat['normalization'] = {'method': 'head-size match about pivot, nearest-neighbour', 'target_head_px': round(target, 2),
                            'factor_clamp': [MIN_F, MAX_F], 'kept_as_drawn': sorted(KEEP),
                            'report': 'normalization-report.json'}
    json.dump(cat, open(os.path.join(dst, 'catalog.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    json.dump(report, open(os.path.join(dst, 'normalization-report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # contact sheet: frame 2 of every motion, 10x10
    board = Image.new('RGBA', (10 * CELL, 10 * CELL + 40), (14, 18, 26, 255))
    d = ImageDraw.Draw(board)
    d.text((8, 12), 'MANNEQUIN MOTION LIBRARY 100 - normalized (head-size matched, pivot 80,144)', fill=(120, 200, 255))
    for n, m in enumerate(cat['motions']):
        x, y = (n % 10) * CELL, (n // 10) * CELL + 40
        d.rectangle((x, y, x + CELL - 1, y + CELL - 1), fill=(22, 27, 38, 255), outline=(40, 48, 62))
        board.alpha_composite(Image.open(os.path.join(dst, m['strip'])).crop((CELL, 0, 2 * CELL, CELL)), (x, y))
        d.text((x + 4, y + 3), f"#{m['id']:03d}", fill=(120, 200, 255))
    board.save(os.path.join(dst, 'mannequin_library_100_contact_sheet.png'))
    return cat, report


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
