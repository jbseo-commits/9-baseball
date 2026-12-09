"""Draw the low step and guarded recovery on Ines's native pixel grid."""
import argparse
import hashlib
from math import cos, radians, sin
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

CELL = 160
KEY = '#ff00ff'
INK = '#1a1218'
APPROVED_SHA = '1fe389521c0dd011ab26e6e334d68fe56485a6b9a8d8ec7bcca8e6d2221cb6ee'

def normalize_ink(cel):
    pixels=cel.load()
    for y in range(CELL):
        for x in range(CELL):
            if pixels[x,y] == (10,3,7,255):
                pixels[x,y]=(26,18,24,255)
    return cel

def polygon_layer(source, outline):
    mask=Image.new('L',source.size)
    ImageDraw.Draw(mask).polygon(outline,fill=255)
    result=source.copy()
    result.putalpha(ImageChops.multiply(source.getchannel('A'),mask))
    return result

def bands(draw,layers):
    for tone,points in layers:
        draw.polygon(points,fill=tone)

def torso(active):
    # Approved face, braids, feathered collar and torso without either old arm.
    outline=[(53,61),(116,61),(116,84),(108,92),(105,98),(100,103),
             (96,111),(92,116),(88,120),(78,119),(70,115),(69,109),
             (77,103),(79,97),(75,91),(68,87),(58,88)]
    return polygon_layer(active,outline).crop((0,59,CELL,120))

def hold(cel, hand, angle):
    # The two dirks share the same fixed 18 pixel blade and grip geometry.
    # Keep shading and the squared ridge on the one-pixel steel grid.
    draw=ImageDraw.Draw(cel)
    sin_a,cos_a=sin(radians(angle)),cos(radians(angle))
    x0,y0=hand
    def p(points):
        return [(round(x0+x*cos_a-y*sin_a),round(y0+x*sin_a+y*cos_a)) for x,y in points]
    bands(draw,[
        (INK,p([(3,-2),(10,-2),(17,-3),(22,-4),(21,-1),(18,2),(10,3),(3,3)])),
        ('#a3817f',p([(5,0),(11,0),(16,-1),(21,-3),(19,0),(15,2),(6,2)])),
        ('#cbc1c1',p([(5,-1),(11,-1),(17,-2),(21,-3),(18,-1),(15,0),(6,1)])),
        ('#f4f3f0',p([(8,-1),(14,-1),(18,-2),(21,-3),(18,0),(14,0),(8,0)])),
        (INK,p([(-5,-2),(2,-2),(3,-4),(5,-4),(6,3),(4,5),(2,3),(-5,2)])),
        ('#5a3627',p([(-4,-1),(3,-1),(3,1),(-4,1)])),
        ('#b36953',p([(3,-3),(4,-3),(5,2),(4,3)])),
    ])
    bands(draw,[
        (INK,[(x0-4,y0-2),(x0-2,y0-4),(x0+2,y0-3),(x0+4,y0-1),
              (x0+4,y0+2),(x0+1,y0+4),(x0-3,y0+3)]),
        ('#774037',[(x0-3,y0-2),(x0-1,y0-3),(x0+2,y0-2),(x0+3,y0+1),
                    (x0+1,y0+3),(x0-2,y0+2)]),
        ('#b36953',[(x0-2,y0-2),(x0,y0-3),(x0+2,y0-1),(x0+1,y0+1),(x0-2,y0+1)]),
        ('#df8c6a',[(x0-2,y0-2),(x0,y0-2),(x0+1,y0-1),(x0-1,y0)]),
    ])

def transfer(load, active):
    cel=Image.new('RGBA',(CELL,CELL))
    draw=ImageDraw.Draw(cel)
    # Hand-drawn rear and lead legs meet on the approved footprint; the lead
    # knee turns over the foot while the hips are still travelling.
    bands(draw,[
        (INK,[(57,112),(66,111),(74,116),(72,122),(65,129),(56,131),
              (44,137),(37,141),(31,141),(28,137),(34,132),(45,124),(50,117)]),
        ('#341c23',[(57,113),(66,113),(71,116),(69,122),(63,127),(55,129),
                    (44,135),(36,139),(31,139),(32,135),(38,131),(46,125),(51,118)]),
        ('#4f2f37',[(56,114),(63,114),(69,117),(66,121),(62,124),(54,126),
                    (49,130),(45,131),(44,129),(48,124)]),
        ('#774850',[(52,119),(59,116),(63,117),(64,119),(61,122),(56,123),(51,127),(48,128)]),
        ('#6a4649',[(42,129),(46,128),(46,131),(41,134),(38,136),(36,135)]),
        ('#a3817f',[(48,126),(50,126),(51,128),(48,130),(46,129)]),
        (INK,[(65,109),(75,108),(83,113),(90,115),(96,121),(96,125),
              (101,130),(110,135),(111,139),(106,142),(102,141),(97,136),
              (90,133),(85,129),(82,124),(74,123),(67,120),(62,115)]),
        ('#4f2f37',[(66,111),(75,110),(83,115),(89,117),(94,121),(94,126),
                    (99,131),(107,136),(109,139),(106,140),(103,139),(98,134),
                    (92,132),(86,127),(83,123),(73,121),(67,118),(64,115)]),
        ('#774850',[(67,112),(75,111),(80,114),(86,116),(90,120),(87,122),
                    (81,121),(75,120),(69,117)]),
        ('#8b615d',[(85,116),(90,117),(94,121),(92,124),(88,123),(86,121)]),
        ('#b38d89',[(87,117),(90,118),(92,120),(91,122),(88,121)]),
        ('#653a46',[(93,126),(96,128),(101,132),(101,134),(97,133),(94,131)]),
        ('#8b615d',[(98,132),(102,132),(104,134),(102,135),(99,134)]),
    ])
    cel.alpha_composite(load.crop((24,135,43,144)),(24,135))
    cel.alpha_composite(load.crop((95,134,115,144)),(95,134))
    cel.alpha_composite(torso(active),(-16,62))
    draw=ImageDraw.Draw(cel)
    bands(draw,[
        (INK,[(81,89),(87,89),(91,94),(92,97),(98,100),(101,104),
              (99,109),(95,110),(89,108),(86,104),(82,102),(79,97)]),
        ('#4c2d26',[(81,91),(85,90),(89,94),(90,98),(97,101),(99,104),
                    (98,108),(94,108),(89,106),(86,102),(83,101),(81,96)]),
        ('#b36953',[(83,91),(86,92),(89,96),(88,99),(86,100),(83,97),(82,94)]),
        ('#845354',[(89,100),(92,101),(96,103),(95,106),(91,105),(88,103)]),
        ('#d3856a',[(91,101),(93,102),(95,103),(94,104),(91,103)]),
        (INK,[(59,87),(64,88),(66,92),(63,97),(59,100),(62,103),
              (65,105),(65,109),(62,112),(56,111),(52,108),(51,103),(53,97)]),
        ('#4c2d26',[(59,89),(63,89),(64,92),(61,96),(57,100),(56,104),(60,106),
                    (63,106),(63,110),(58,110),(53,107),(53,102),(56,96)]),
        ('#b36953',[(59,89),(62,90),(63,92),(59,96),(56,99),(54,100),(56,95)]),
        ('#df8c6a',[(58,91),(61,90),(61,92),(57,95),(56,95)]),
        ('#845354',[(54,100),(57,100),(56,103),(58,106),(57,108),(54,106),(53,103)]),
    ])
    hold(cel,(59,107),163)
    hold(cel,(98,104),-22)
    return cel

def recover(active, settled):
    cel=Image.new('RGBA',(CELL,CELL))
    cel.alpha_composite(settled.crop((0,109,CELL,CELL)),(0,109))
    cel.alpha_composite(torso(active),(-4,51))
    draw=ImageDraw.Draw(cel)
    bands(draw,[
        (INK,[(73,108),(80,106),(90,106),(99,110),(98,115),(92,116),
              (84,113),(78,114),(72,112)]),
        ('#4c2d26',[(74,108),(81,107),(90,108),(97,110),(96,114),(91,114),
                    (84,111),(78,113),(73,111)]),
        ('#774037',[(77,109),(84,108),(91,109),(94,112),(92,112),(85,110),(78,112)]),
        ('#d29a7e',[(85,108),(89,108),(91,109),(91,111),(88,112),(85,110)]),
        ('#4c2d26',[(87,109),(89,109),(89,111),(87,110)]),
        (INK,[(93,84),(99,85),(101,89),(102,94),(108,97),(113,97),(116,100),
              (115,104),(111,106),(105,104),(100,101),(97,98),(94,94),(92,90)]),
        ('#4c2d26',[(95,86),(98,86),(100,90),(100,95),(105,98),(108,99),
                    (113,99),(114,101),(112,104),(107,103),(102,100),(99,97),(96,93),(94,90)]),
        ('#b36953',[(96,86),(99,88),(99,92),(97,93),(95,90)]),
        ('#845354',[(101,96),(104,96),(107,99),(106,102),(103,100),(101,99)]),
        ('#d3856a',[(102,96),(104,97),(105,99),(103,98)]),
        (INK,[(77,78),(82,78),(85,81),(84,86),(80,92),(76,95),(73,99),
              (71,104),(66,106),(63,103),(63,99),(66,94),(72,89),(75,84)]),
        ('#4c2d26',[(77,80),(81,79),(83,81),(82,86),(78,91),(74,94),(71,98),
                    (70,103),(67,104),(65,102),(65,100),(68,95),(74,89),(76,84)]),
        ('#b36953',[(77,80),(81,80),(82,81),(80,85),(77,89),(73,91),(73,89),(76,85)]),
        ('#df8c6a',[(77,81),(80,81),(79,83),(76,86),(75,86)]),
        ('#845354',[(70,94),(74,93),(74,95),(71,97),(70,101),(67,101),(67,99)]),
        ('#a1776e',[(70,94),(73,94),(72,95),(70,97),(69,96)]),
    ])
    hold(cel,(68,103),157)
    hold(cel,(113,101),-37)
    return cel

def generate(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest()!=APPROVED_SHA:
        raise ValueError('Use the approved Ines mastery atlas')
    original=Image.open(source).convert('RGBA')
    if original.size!=(4*CELL,2*CELL):
        raise ValueError('Expected the original 4 by 2 mastery atlas')
    cels=[normalize_ink(original.crop((x,CELL,x+CELL,2*CELL))) for x in range(0,4*CELL,CELL)]
    ready,load,active,settled=cels
    joins=[transfer(load,active),recover(active,settled)]
    atlas=Image.new('RGBA',(4*CELL,3*CELL))
    atlas.paste(original,(0,0))
    for i,cel in enumerate(joins):
        atlas.paste(cel,(i*CELL,2*CELL))
    atlas.save(output/'ines-veil.webp',lossless=True,exact=True,method=6,quality=100)
    review=Image.new('RGB',(6*CELL,CELL),KEY)
    for i,cel in enumerate([ready,load,joins[0],active,joins[1],settled]):
        review.paste(cel,(i*CELL,0),cel)
    review.save(output/'footprint-veil.png',optimize=True)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('source',type=Path)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    generate(args.source,args.output)
