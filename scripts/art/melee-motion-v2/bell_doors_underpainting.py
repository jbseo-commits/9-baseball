"""Restore the two door mounts and the coat under the outer fold."""
from PIL import Image, ImageChops, ImageDraw


def restore_door_arms(body, masks, rig):
    metal = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(metal)
    x, y = rig["body"]
    draw.polygon([(x-19,y-16),(x-10,y-29),(x+7,y-30),(x+19,y-21),(x+19,y+8),
                  (x+11,y+17),(x-9,y+18),(x-19,y+8)], fill="#231c25")
    draw.polygon([(x-16,y-15),(x-8,y-27),(x+6,y-27),(x+17,y-19),(x+16,y+7),
                  (x+10,y+14),(x-7,y+15),(x-16,y+7)], fill="#47383b")
    draw.line([(x-14,y-12),(x-5,y-24),(x+13,y-18)], fill="#756160", width=3)
    draw.line([(x-11,y+9),(x+5,y+4),(x+13,y+8)], fill="#554038", width=5)
    draw.line([(x-10,y+7),(x+5,y+2),(x+11,y+6)], fill="#645152", width=2)
    for direction, socket in ((-1,"left"),(1,"right")):
        u,v=rig[socket]
        draw.line([(x+direction*8,y-8),(u+direction*4,v+4),(u,v)], fill="#231c25", width=13, joint="curve")
        draw.line([(x+direction*8,y-9),(u+direction*4,v+3),(u,v)], fill="#564447", width=8, joint="curve")
        draw.ellipse((u-4,v-4,u+4,v+4), fill="#554038")
        draw.line([(u-2,v-2),(u+2,v-2)], fill="#936a49", width=2)
    mask = ImageChops.lighter(masks["weapon"], masks["leaf"])
    body.paste(metal, mask=ImageChops.multiply(mask, metal.getchannel("A")))
    return body


def restore_door_coat(body, cape, rig):
    fabric = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(fabric)
    x,y = rig["cape"]
    draw.polygon([(x-10,y-15),(x-4,y-18),(x+3,y-13),(x+6,y-4),(x+8,y+13),(x+6,y+21),
                  (x+1,y+23),(x-6,y+18),(x-9,y+9)], fill="#231c25")
    draw.polygon([(x-8,y-13),(x-3,y-16),(x+2,y-12),(x+4,y-3),(x+6,y+12),(x+3,y+20),
                  (x-4,y+16),(x-7,y+7)], fill="#47383b")
    draw.line([(x-5,y-9),(x,y),(x+2,y+14)], fill="#756160", width=2)
    full = body.copy()
    full.paste(fabric, mask=ImageChops.multiply(cape, fabric.getchannel("A")))
    return full
