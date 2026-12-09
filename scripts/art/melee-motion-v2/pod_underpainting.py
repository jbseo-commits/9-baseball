"""Restore the two supporting arms and the closed bark hood under the pod."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_pod_leaf(visible, geometry):
    leaves = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(leaves), geometry["leaf_stitch"], 5, "#555a35", "#7a8250")
    leaves.alpha_composite(visible)
    return leaves


def restore_pod_keeper(visible, geometry):
    body = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(body)
    x, y = geometry["chest"]
    brush.polygon([(x-12,y-24),(x-1,y-37),(x+13,y-40),(x+23,y-31),(x+29,y-14),
                   (x+34,y+7),(x+31,y+21),(x+18,y+33),(x+7,y+32),(x-6,y+25),(x-12,y+12)], fill="#231c25")
    brush.polygon([(x-8,y-23),(x+3,y-35),(x+13,y-37),(x+19,y-29),(x+24,y-15),
                   (x+29,y+6),(x+26,y+18),(x+18,y+27),(x+6,y+28),(x-5,y+19)], fill="#554038")
    fiber(brush, geometry["hood"], 13, "#432d2d", "#936a49")
    fiber(brush, [(x+3,y-29),(x-3,y-19),(x-2,y-6),(x+5,y+9)], 7, "#694d3a", "#a67c52")
    fiber(brush, [(x+16,y-35),(x+20,y-22),(x+18,y-13),(x+21,y+3)], 6, "#79583e", "#936a49")
    fiber(brush, geometry["leaf"], 9, "#432d2d", "#79583e")
    for sprig in geometry.get("crown", ()):
        fiber(brush, sprig, 6, "#554038", "#79583e")
    if "heel" in geometry:
        fiber(brush, geometry["heel"], 10, "#47383b", "#756160")
    for arm in geometry["arms"]:
        fiber(brush, arm, 11, "#432d2d", "#756160")
        u, v = arm[-1]
        brush.ellipse((u-4,v-4,u+4,v+4), fill="#231c25")
        brush.line((u-2,v-1,u+2,v-2), fill="#d9c5a6", width=2)
    body.alpha_composite(visible)
    return body
