"""Author Sera's two in-between poses on the original resolution grid."""
import argparse
import hashlib
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from PIL import Image, ImageChops, ImageDraw

CELL = 160
KEY = '#ff00ff'
INK = '#1a1218'
APPROVED_SHA256 = '0ac62f4f9e6f9f3c94d99d19ce0d5ac75a171118323fdadeeb5b7b01b5302b49'

# These two masks follow the approved edge of the left-hand shield. The
# alternate art uses the full shield surface and the original blade pixels.
LOAD_SHIELD = [(101,80),(119,80),(123,97),(123,131),(116,136),(107,128),
               (97,116),(92,105),(91,97),(92,90),(96,84)]
PLANTED_SHIELD = [(106,78),(123,78),(125,107),(125,145),(114,145),
                  (110,133),(106,121),(102,110),(99,100),(97,92),(100,84)]

def normalized(cel):
    pixels = cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x,y] == (15, 8, 16, 255):
                pixels[x,y] = (26, 18, 24, 255)
    return cel

def separate_shield(cel, contour):
    mask = Image.new('L', (CELL, CELL))
    ImageDraw.Draw(mask).polygon(contour, fill=255)
    alpha = cel.getchannel('A')
    body = cel.copy()
    body.putalpha(ImageChops.subtract(alpha, mask))
    shield = cel.copy()
    shield.putalpha(ImageChops.multiply(alpha, mask))
    return body, shield

def pelvis(cel, patches):
    skin = ImageDraw.Draw(cel)
    for color, contour in patches:
        skin.polygon(contour, fill=color)

def anchor(load_body, plant_body, plant_shield):
    result = Image.new('RGBA', (CELL, CELL))
    result.alpha_composite(load_body.crop((0, 112, CELL, CELL)), (0, 112))
    result.alpha_composite(plant_body.crop((0, 59, CELL, 124)), (-2, 55))
    # A short extension of the near knee plate covers the joint as the pelvis
    # moves forward; the stance still uses both approved planted boots.
    pelvis(result, [
        ('#281327', [(59,116),(66,116),(69,118),(68,122),(62,124),(58,122)]),
        ('#593742', [(59,116),(65,116),(68,118),(66,121),(61,122),(59,120)]),
        ('#8e5f5e', [(60,116),(64,116),(67,118),(65,120),(61,120)]),
        ('#c49283', [(61,116),(64,117),(66,118),(64,118),(61,117)]),
        (INK, [(92,91),(95,86),(100,83),(103,86),(101,91),(96,95),(92,95)]),
        ('#593742', [(94,91),(96,87),(100,85),(101,87),(98,91),(95,93)]),
        ('#b0766a', [(97,87),(100,85),(100,87),(97,89)]),
    ])
    result.alpha_composite(plant_shield, (-2, -4))
    return result

def authored_release():
    # The layered recovery shares the dedicated contact's boots and sword,
    # with a separate recoil pose for the body and shield around the grip.
    with ZipFile(Path(__file__).with_name('release.ora')) as layers:
        return Image.open(BytesIO(layers.read('mergedimage.png'))).convert('RGBA')

def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA256:
        raise ValueError('Use the approved Sera mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected a 4 by 2 mastery atlas')
    cels = [original.crop((x,0,x+CELL,CELL)) for x in range(0,4*CELL,CELL)]
    ready, load, plant, reset = [normalized(c.copy()) for c in cels]
    load_body, _ = separate_shield(load, LOAD_SHIELD)
    plant_body, plant_shield = separate_shield(plant, PLANTED_SHIELD)
    joins = [anchor(load_body, plant_body, plant_shield), authored_release()]

    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original, (0, 0))
    for i, cel in enumerate(joins):
        atlas.paste(cel, (i * CELL, 2 * CELL))
    atlas.save(output / 'sera-seal.webp', lossless=True, exact=True, method=6)

    review = Image.new('RGB', (6 * CELL, CELL), KEY)
    for i, cel in enumerate([ready, load, joins[0], Image.open(Path(__file__).with_name('contact.png')).convert('RGBA'), joins[1], reset]):
        review.paste(cel, (i * CELL, 0), cel)
    review.save(output / 'ossuary-seal.png', optimize=True)

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
