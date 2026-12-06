"""Encode browser frames and produce the batch's named and blind review sheets."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BATCH = ROOT / 'batch-01'
VIEWPORT = (844, 390)
FOREGROUND = '#dfcfb5'
BACKGROUND = '#253130'


def encode_gif(directory, target):
    timing = json.loads((directory / 'frames.json').read_text())
    images = []
    for sample in timing:
        with Image.open(directory / sample['file']) as image:
            background = Image.new('RGB', image.size, '#101415')
            background.paste(image, mask=image.getchannel('A'))
            images.append(background)
    assert all(image.size == VIEWPORT for image in images)
    # The camera and base actors carry a stable broad palette. One shared palette lets
    # later GIF frames store only changed rectangles.
    thumbnails = [image.resize((211, 98), Image.Resampling.NEAREST) for image in images[::5]]
    sampler = Image.new('RGB', (211, 98 * len(thumbnails)))
    for i, thumb in enumerate(thumbnails):
        sampler.paste(thumb, (0, i * 98))
    palette = sampler.quantize(colors=255, method=Image.Quantize.MEDIANCUT)
    encoded = [image.quantize(palette=palette, dither=Image.Dither.NONE) for image in images]
    durations = [max(10, round(sample['ms'] / 10) * 10) for sample in timing]
    encoded[0].save(target, save_all=True, append_images=encoded[1:], duration=durations,
                    loop=0, optimize=True, disposal=1)


def lineup(folders, output):
    sheet = Image.new('RGB', (len(folders)*160, 340), BACKGROUND)
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()
    for i, folder in enumerate(folders):
        manifest = json.loads((folder / 'manifest.json').read_text())
        with Image.open(folder/'atlas.png') as atlas:
            for row, action in enumerate(('idle', 'tell')):
                x, y, w, h = manifest['animations'][action][-1]['rect']
                cell = atlas.crop((x,y,x+w,y+h)).convert('RGBA')
                flat = Image.new('RGB', cell.size, FOREGROUND)
                sheet.paste(flat, (i*160, row*164), cell.getchannel('A'))
        draw.text((i*160+9, 327), manifest['id'], fill=FOREGROUND, font=font)
    sheet.save(output, optimize=True)


def montage(folders, browser, output):
    # Six untouched 844x390 browser samples in reading order without titles, HP or help copy.
    grid = Image.new('RGB', (844 * 2, 390 * 3), '#101415')
    for i, folder in enumerate(folders):
        timing = json.loads((browser / folder.name / 'frames.json').read_text())
        tell = [sample for sample in timing if sample['state'] == 'tell']
        with Image.open(browser / folder.name / tell[-1]['file']) as image:
            grid.paste(image, ((i%2)*844, (i//2)*390), image.getchannel('A'))
    grid.save(output, optimize=True)


def contact_sheet(folders, browser, output):
    grid = Image.new('RGB', (844 * 2, 390 * len(folders)), '#101415')
    for i, folder in enumerate(folders):
        for j, response in enumerate(('guard', 'hit')):
            with Image.open(browser / folder.name / ('mobile-' + response + '.png')) as image:
                grid.paste(image, (j * 844, i * 390), image.getchannel('A'))
    grid.save(output, optimize=True)


def main(browser):
    report = json.loads((browser / 'browser.json').read_text())
    order = ['BELL-B01','KITE-E01','REEL-E01','KILN-N01','SCRIPT-N01','GLASS-N01']
    folders = [BATCH / id for id in order]
    for folder in folders:
        destination = folder / 'playback.gif'
        encode_gif(browser / folder.name, destination)
        report[folder.name]['gifBytes'] = destination.stat().st_size
    lineup(folders, BATCH / 'silhouettes.png')
    montage(folders, browser, BATCH / 'mobile-tells.png')
    contact_sheet(folders, browser, BATCH / 'mobile-contact.png')
    (BATCH / 'browser-checks.json').write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
