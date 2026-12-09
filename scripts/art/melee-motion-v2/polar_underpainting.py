"""Continue the miner's bracer, chest panel, and loops behind the polarizing shield."""
from PIL import Image, ImageChops, ImageDraw


def restore_polar_miner(body, rig):
    image=Image.new("RGBA",body.size)
    draw=ImageDraw.Draw(image)
    ink, hide, plate, stone, brown, bronze="#231c25","#432d2d","#47383b","#645152","#554038","#936a49"
    x,y=rig["hip"]
    draw.polygon([(x-12,y-10),(x-9,y-28),(x+7,y-36),(x+24,y-28),(x+34,y-16),
                  (x+31,y+1),(x+21,y+16),(x+6,y+19),(x-13,y+10)],fill=ink)
    draw.polygon([(x-10,y-10),(x-7,y-25),(x+7,y-33),(x+21,y-25),(x+31,y-16),
                  (x+28,y),(x+20,y+14),(x+6,y+16),(x-11,y+9)],fill=plate)
    draw.polygon([(x-7,y-20),(x+1,y-27),(x+11,y-23),(x+18,y-19),(x+20,y-11),
                  (x+16,y-7),(x+6,y-11),(x-3,y-11)],fill=stone)
    draw.polygon([(x+7,y-1),(x+21,y-7),(x+27,y-5),(x+25,y+3),(x+16,y+11),(x+8,y+12)],fill=hide)
    draw.line([(x-9,y-4),(x+3,y-2),(x+22,y-7)],fill=ink,width=6)
    draw.line([(x-9,y-5),(x+3,y-3),(x+22,y-8)],fill=brown,width=3)
    draw.line([(x-8,y-6),(x+3,y-4),(x+22,y-9)],fill=bronze)
    sx,sy=rig["shoulder"]
    for u,v in (rig["shield"],rig["gate"],rig["loop"]):
        draw.line([(sx,sy),(u,v)],fill=ink,width=9)
        draw.line([(sx,sy),(u,v)],fill=brown,width=6)
        draw.ellipse((u-4,v-3,u+4,v+3),fill=brown)
        draw.line([(u-3,v-1),(u+2,v-2)],fill=bronze,width=2)
    out=body.copy()
    mask=ImageChops.multiply(ImageChops.invert(body.getchannel("A")),image.getchannel("A"))
    out.paste(image,mask=mask)
    return out
