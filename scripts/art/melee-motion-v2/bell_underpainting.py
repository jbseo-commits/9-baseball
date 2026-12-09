"""Paint the wagon struts and striker parts covered in the BELL-B01 source cels."""
from PIL import Image, ImageChops, ImageDraw


def restore_mount(body, banner_alpha, hammer_alpha, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    x, y = rig["mount"]
    draw.polygon([(x-11,y-18),(x+8,y-19),(x+12,y-10),(x+15,y+14),(x+11,y+35),
                  (x-3,y+39),(x-12,y+26),(x-16,y+5)],fill="#231c25")
    draw.polygon([(x-10,y-16),(x+7,y-17),(x+11,y-9),(x+13,y+14),(x+10,y+33),
                  (x-2,y+36),(x-11,y+25),(x-14,y+5)],fill="#432d2d")
    for j in range(0, 24, 7):
        draw.line([(x-11,y+j),(x+12,y+j+2)],fill="#554038",width=4)
        draw.line([(x-10,y+j-1),(x+10,y+j+1)],fill="#79583e",width=1)
    draw.polygon([(x-6,y-16),(x-1,y-16),(x+1,y+8),(x+1,y+22),(x+3,y+33),
                  (x-3,y+34),(x-6,y+18),(x-7,y+2)],fill="#694d3a")
    draw.line([(x-6,y-12),(x-3,y+30)],fill="#ba8c5e",width=2)
    draw.ellipse((x-8,y+5,x-1,y+13),fill="#231c25")
    draw.ellipse((x-7,y+6,x-2,y+11),fill="#936a49")
    draw.point((x-6,y+7),fill="#e0b47e")
    draw.line([(x-12,y+22),(x+13,y+25)],fill="#26202a",width=3)

    sx, sy = rig["grip"]
    draw.polygon([(sx-11,sy-2),(sx-3,sy-7),(sx+7,sy-4),(sx+15,sy-8),
                  (sx+20,sy-1),(sx+14,sy+5),(sx-7,sy+7)],fill="#231c25")
    draw.polygon([(sx-9,sy-1),(sx-3,sy-5),(sx+7,sy-2),(sx+15,sy-6),
                  (sx+17,sy-1),(sx+13,sy+3),(sx-6,sy+5)],fill="#694d3a")
    draw.line([(sx-7,sy),(sx+9,sy-1),(sx+15,sy-4)],fill="#936a49",width=2)
    draw.ellipse((sx-4,sy-4,sx+4,sy+3),fill="#79583e")
    draw.point((sx-2,sy-3),fill="#e0b47e")
    obscured = ImageChops.lighter(banner_alpha, hammer_alpha)
    body.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), obscured))
    return body


def full_striker(visible, original, rig):
    patch = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(patch)
    joints = [tuple(point) for point in (rig["grip"], rig["hinge"], rig["head"])]
    draw.line(joints,fill="#231c25",width=6,joint="curve")
    draw.line(joints,fill="#694d3a",width=4,joint="curve")
    draw.line([(x-1,y-1) for x,y in joints],fill="#ba8c5e",width=2,joint="curve")
    patch = Image.composite(patch, Image.new("RGBA", visible.size), original.getchannel("A"))
    patch.alpha_composite(visible)
    return patch
