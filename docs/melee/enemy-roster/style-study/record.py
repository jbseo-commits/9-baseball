"""Save native-size evidence from the wax seal style review capture."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

from pack import ROOT, sha


def open_rgb(path):
    with Image.open(path) as image:
        return image.convert('RGB')


def main(capture):
    proof = json.loads((capture/'browser.json').read_text())
    timeline = proof.pop('timeline')
    proof['manifestSha256'] = sha(ROOT/'manifest.json')
    shots = [open_rgb(capture/frame['file']) for frame in timeline]
    durations = [frame['duration'] for frame in timeline]
    samples = Image.new('RGB', (844*3, 390*2))
    for i, kind in enumerate(('idle','tell','flight','parry','hurt','defeat')):
        samples.paste(open_rgb(capture/f'pilot-{kind}.png'), (i%3*844, i//3*390))
    palette = samples.quantize(colors=256)
    gif_frames = [shot.quantize(palette=palette, dither=Image.Dither.NONE) for shot in shots]
    gif_frames[0].save(ROOT/'playback.gif', save_all=True, append_images=gif_frames[1:], duration=durations,
                       loop=0, disposal=1, optimize=True)
    scene = Image.new('RGB', (844, 780))
    for row, variant in enumerate(('before', 'pilot')):
        scene.paste(open_rgb(capture/f'{variant}-flight.png'), (0, row*390))
    scene.save(ROOT/'mobile-comparison.png', optimize=True)

    stages = ('idle', 'tell', 'release', 'recover', 'hurt', 'defeat')
    states = json.loads((ROOT/'manifest.json').read_text())['animations']
    sheet = Image.new('RGB', (160*len(stages), 180*2), '#534942')
    draw = ImageDraw.Draw(sheet)
    with Image.open(ROOT/'atlas.png') as atlas:
        for row in (0, 1):
            for i, state in enumerate(stages):
                x,y,w,h = states[state][row]['rect']
                frame = atlas.crop((x,y,x+w,y+h))
                position = (i*160, row*180)
                sheet.paste(frame, position, frame)
                draw.text((position[0]+10, position[1]+156), state, fill='#f2e4cd')
    sheet.save(ROOT/'keyposes.png', optimize=True)
    proof['browserSamples'] = len(timeline)
    with Image.open(ROOT/'playback.gif') as image:
        proof['gifFrames'] = image.n_frames
    proof['gifStates'] = sorted({frame['state'] for frame in timeline})
    proof['outputSha256'] = {name:sha(ROOT/name) for name in ('playback.gif','mobile-comparison.png','keyposes.png')}
    (ROOT/'browser-checks.json').write_text(json.dumps(proof, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
