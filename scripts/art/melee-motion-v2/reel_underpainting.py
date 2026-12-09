"""Restore the front guide plate and twin launcher bracket below their seats."""
from PIL import Image, ImageChops, ImageDraw


def rail(draw, points, width):
    draw.line(points, fill="#231c25", width=width, joint="curve")
    draw.line(points, fill="#694d3a", width=width - 2, joint="curve")
    draw.line([(x, y - 1) for x, y in points], fill="#936a49", width=2, joint="curve")


def restore_bracket(visible, original, rig):
    hidden = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(hidden)
    mount = tuple(rig["mount"])
    rail(draw, [tuple(rig["upper"]), mount, tuple(rig["lower"])], 7)
    rail(draw, [tuple(point) for point in rig["seat"]], 4)
    hidden = Image.composite(hidden, Image.new("RGBA", visible.size), original.getchannel("A"))
    hidden.alpha_composite(visible)
    return hidden


def restore_face(body, regions, rig):
    face = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(face)
    x, y = rig["mount"]
    u, v = rig["hub"]
    draw.polygon([(x-5,y-11),(x+4,y-14),(u+4,v-9),(u+4,v+9),
                  (x+5,y+12),(x-5,y+9)], fill="#231c25")
    draw.polygon([(x-3,y-10),(x+4,y-12),(u+3,v-7),(u+3,v+7),
                  (x+5,y+10),(x-3,y+7)], fill="#45463a")
    draw.polygon([(x-2,y-8),(x+6,y-10),(u+1,v-5),(u+1,v-1),
                  (x+4,y+2),(x-2,y+1)], fill="#57574a")
    rail(draw, [(x-1,y+7),(x+6,y+5),(u+3,v+3)], 5)
    draw.ellipse((x-3,y-3,x+3,y+3), fill="#231c25")
    draw.ellipse((x-2,y-2,x+2,y+2), fill="#79583e")
    draw.point((x-1,y-1), fill="#ba8c5e")
    if "rim" in rig:
        a, b = rig["rim"]
        draw.polygon([(a-3,b-6),(a+1,b-8),(x+7,y-12),(u-2,v-3),
                      (x+8,y+5),(a+2,b+6),(a-3,b+5)], fill="#231c25")
        draw.polygon([(a-2,b-5),(a+3,b-6),(x+7,y-10),(u-4,v-3),
                      (x+7,y+3),(a+1,b+4),(a-2,b+3)], fill="#373932")
        draw.line([(a+1,b-5),(x+1,y-8),(x+7,y-8)], fill="#57574a", width=2)
    covered = ImageChops.lighter(regions["tether"], regions["weapon"])
    body.paste(face, mask=ImageChops.multiply(covered, face.getchannel("A")))
    return body
