"""Restore cloth, fingers and the small suspension pin behind the echo carrier's bells."""
from PIL import Image, ImageChops, ImageDraw


def restore_echo_grips(body, masks, rig):
    plate = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(plate)
    x,y = rig["grip"]
    a,b = rig["arm"]
    u,v = rig["bell"]
    draw.line([(a,b),(x+3,y+3),(x,y)], fill="#231c25", width=10, joint="curve")
    draw.line([(a-1,b),(x+3,y+2),(x,y)], fill="#47383b", width=6, joint="curve")
    draw.line([(a-2,b-2),(x+2,y),(x,y-1)], fill="#756160", width=2, joint="curve")
    draw.ellipse((x-3,y-3,x+3,y+3), fill="#554038")
    draw.point((x-2,y-2), fill="#ba8c5e")
    draw.line([(u,v-10),(u,v)], fill="#231c25", width=6)
    draw.line([(u-1,v-9),(u-1,v)], fill="#936a49", width=3)
    draw.point((u-2,v-2), fill="#e0b47e")
    mask = ImageChops.lighter(masks["weapon"], masks["bell"])
    body.paste(plate, mask=ImageChops.multiply(mask, plate.getchannel("A")))
    return body


def restore_echo_clothes(body, masks, rig):
    fabric = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(fabric)
    x, y = rig["cape"]
    u, v = rig["ribbon"]
    draw.polygon([(x-8,y-10),(x-4,y-14),(x+3,y-12),(x+6,y-3),(x+9,y+13),(x+5,y+20),
                  (x-2,y+19),(x-6,y+12),(x-9,y+3)], fill="#231c25")
    draw.polygon([(x-7,y-10),(x-3,y-12),(x+2,y-10),(x+5,y-2),(x+7,y+10),(x+3,y+17),
                  (x-2,y+16),(x-5,y+10),(x-7,y+3)], fill="#47383b")
    draw.line([(x-5,y-8),(x-2,y-2),(x+2,y+9)], fill="#645152", width=2)
    draw.polygon([(x-18,y-20),(x-9,y-18),(x+2,y-16),(x+7,y-5),(x+8,y+9),(x+12,y+17),
                  (x+10,y+27),(x+3,y+32),(x-1,y+21),(x-8,y+15),(x-14,y+19),(x-20,y+16),
                  (x-21,y+6),(x-19,y-6)], fill="#231c25")
    draw.polygon([(x-16,y-18),(x-8,y-16),(x+1,y-14),(x+5,y-4),(x+6,y+8),(x+10,y+17),
                  (x+8,y+25),(x+4,y+29),(x+1,y+19),(x-8,y+13),(x-14,y+17),(x-18,y+15),
                  (x-19,y+7),(x-17,y-5)], fill="#47383b")
    draw.line([(x-13,y-13),(x-15,y-3),(x-12,y+8),(x-15,y+14)], fill="#756160", width=3)
    draw.line([(x-8,y-14),(x-5,y-5),(x-5,y+5),(x+1,y+15)], fill="#554038", width=4)
    draw.line([(x+1,y-9),(x+3,y),(x+1,y+6),(x+6,y+15),(x+6,y+25)], fill="#645152", width=2)
    draw.line([(x-7,y+9),(x-5,y+11),(x-8,y+15)], fill="#936a49", width=2)
    draw.line([(u+1,v-7),(u,v+2),(u-4,v+10)], fill="#231c25", width=6)
    draw.line([(u,v-7),(u-1,v+2),(u-5,v+10)], fill="#936a49", width=2)
    result = body.copy()
    fabric_mask = ImageChops.lighter(masks["weapon"], ImageChops.lighter(masks["cape"], masks["ribbon"]))
    result.paste(fabric, mask=ImageChops.multiply(fabric_mask, fabric.getchannel("A")))
    return result
