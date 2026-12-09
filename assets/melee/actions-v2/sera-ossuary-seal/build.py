"""Author Sera's two in-between poses on the original resolution grid."""
import argparse
import hashlib
from pathlib import Path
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

def release(load_body, plant_body, load_shield):
    result = Image.new('RGBA', (CELL, CELL))
    result.alpha_composite(load_body.crop((0, 111, CELL, CELL)), (0, 111))
    result.alpha_composite(plant_body.crop((0, 59, CELL, 125)), (-4, 49))
    # The rearward-moving pelvis uncovers the front thigh and the bend of
    # the tabard. Restore the seam on the pixel grid below the rigid sword.
    pelvis(result, [
        (INK, [(73,110),(81,109),(84,111),(84,121),(85,129),(82,132),
               (78,129),(73,133),(70,132),(70,127),(72,119)]),
        ('#52466d', [(74,111),(81,110),(82,113),(82,122),(83,128),(81,129),
                    (78,127),(73,130),(72,130),(73,123)]),
        ('#493e64', [(76,112),(81,111),(81,120),(82,127),(78,125),(75,127),(75,119)]),
        ('#8f6470', [(73,124),(74,123),(74,128),(77,126),(78,127),(73,131),(72,131)]),
        ('#e5baa8', [(74,129),(78,126),(82,129),(82,130),(78,128),(73,132),(72,131)]),
        ('#351b2a', [(84,105),(89,103),(95,106),(99,113),(96,120),(90,123),(85,118),(84,112)]),
        ('#55323c', [(86,106),(90,105),(94,108),(97,112),(95,116),(90,118),(86,115)]),
        ('#89545a', [(92,109),(95,110),(96,113),(94,116),(91,115)]),
        ('#c49283', [(93,110),(95,111),(94,112),(92,111)]),
        (INK, [(89,87),(94,81),(99,78),(103,80),(104,85),(100,89),(95,91),(90,91)]),
        ('#593742', [(91,87),(95,82),(99,80),(102,81),(102,84),(98,87),(93,90)]),
        ('#9f6761', [(97,82),(100,80),(101,82),(99,84),(97,85)]),
    ])
    result.alpha_composite(load_shield, (0, -5))
    return result

def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != APPROVED_SHA256:
        raise ValueError('Use the approved Sera mastery atlas')
    original = Image.open(source).convert('RGBA')
    if original.size != (4 * CELL, 2 * CELL):
        raise ValueError('Expected a 4 by 2 mastery atlas')
    cels = [original.crop((x,0,x+CELL,CELL)) for x in range(0,4*CELL,CELL)]
    ready, load, plant, reset = [normalized(c.copy()) for c in cels]
    load_body, load_shield = separate_shield(load, LOAD_SHIELD)
    plant_body, plant_shield = separate_shield(plant, PLANTED_SHIELD)
    joins = [anchor(load_body, plant_body, plant_shield), release(load_body, plant_body, load_shield)]

    atlas = Image.new('RGBA', (4 * CELL, 3 * CELL))
    atlas.paste(original, (0, 0))
    for i, cel in enumerate(joins):
        atlas.paste(cel, (i * CELL, 2 * CELL))
    atlas.save(output / 'sera-seal.webp', lossless=True, exact=True, method=6)

    review = Image.new('RGB', (6 * CELL, CELL), KEY)
    for i, cel in enumerate([ready, load, joins[0], plant, joins[1], reset]):
        review.paste(cel, (i * CELL, 0), cel)
    review.save(output / 'ossuary-seal.png', optimize=True)

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    generate(args.source, args.output)
