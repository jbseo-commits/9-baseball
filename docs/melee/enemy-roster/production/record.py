"""Store native combat playback and a compact proof for a redrawn ranged enemy."""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def rgb(path):
    with Image.open(path) as image:
        return image.convert('RGB')


def make_gif(capture, timeline, output):
    images = [rgb(capture / item['file']) for item in timeline]
    width, height = images[0].size
    palette_samples = Image.new('RGB', (width * 3, height * 3))
    for index in range(9):
        frame = images[index * (len(images) - 1) // 8]
        palette_samples.paste(frame, (index % 3 * width, index // 3 * height))
    palette = palette_samples.quantize(colors=256)
    frames = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in images]
    # GIF times are centiseconds. Round accumulated time so short sample gaps do not slow the whole motion.
    elapsed = 0
    encoded = 0
    durations = []
    for sample in timeline:
        elapsed += sample['duration']
        stop = max(encoded + 10, round(elapsed / 10) * 10)
        durations.append(stop - encoded)
        encoded = stop
    frames[0].save(output, save_all=True, append_images=frames[1:], duration=durations,
                   loop=0, disposal=1, optimize=True)
    with Image.open(output) as gif:
        return gif.n_frames


def make_pose_sheet(directory, manifest):
    rows = manifest['animations']
    columns = max(len(row) for row in rows.values())
    sheet = Image.new('RGB', ((columns + 1) * 160, len(rows) * 160), '#473d36')
    draw = ImageDraw.Draw(sheet)
    with Image.open(directory/'atlas.png') as encoded:
        atlas = encoded.convert('RGBA')
        for index, (name, frames) in enumerate(rows.items()):
            y = index * 160
            draw.text((10, y + 73), name, fill='#f2e8d5')
            draw.line((160, y + 144, sheet.width - 1, y + 144), fill='#75634d')
            for column, frame in enumerate(frames, 1):
                x0, y0, w, h = frame['rect']
                pose = atlas.crop((x0, y0, x0+w, y0+h))
                sheet.paste(pose, (column*160, y), pose)
    sheet.save(directory/'keyposes.png', optimize=True)


def record(enemy_id, capture):
    directory = ROOT/enemy_id
    manifest = read(directory/'manifest.json')
    report = read(capture/'browser.json')
    if report['sha'] != digest(directory/'manifest.json'):
        raise ValueError(f'{enemy_id}: stale browser capture')
    timeline = report.pop('movie')
    states = {item['sample']['state'] for item in timeline}
    if states != set(manifest['animations']):
        raise ValueError(f'{enemy_id}: playback omitted an action')
    frames = make_gif(capture, timeline, directory/'playback.gif')
    make_pose_sheet(directory, manifest)
    evidence = Image.new('RGB', (844, 390*len(manifest['patterns'])))
    for index, pattern in enumerate(manifest['patterns']):
        ground = pattern['travel'] in {'stamp', 'ring', 'ridge', 'cross'}
        key = 'tell' if ground else 'flight'
        evidence.paste(rgb(capture/f'{key}-{index+1}.png'), (0, index*390))
    evidence.save(directory/'mobile.webp', lossless=True)
    report['browserSamples'] = len(timeline)
    report['browserStates'] = sorted(states)
    report['gifFrames'] = frames
    report['media'] = {}
    for name in ('atlas.png', 'keyposes.png', 'mobile.webp', 'playback.gif'):
        filename = directory/name
        report['media'][name] = {'sha256': digest(filename), 'bytes': filename.stat().st_size}
    if frames < len(states) or report['media']['playback.gif']['bytes'] > 1600*1024:
        raise ValueError(f'{enemy_id}: GIF frame or size budget')
    (directory/'browser-checks.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    print(enemy_id, frames, report['media']['playback.gif']['bytes'])


if __name__ == '__main__':
    for enemy in sys.argv[2:]:
        record(enemy, Path(sys.argv[1])/enemy)
