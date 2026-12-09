"""Restore the paired shell couplings and the hind legs under dropping shell plates."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_twin_shell(visible, path):
    plate = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(plate)
    fiber(draw, path, 11, "#554038", "#936a49")
    x,y = path[-1]
    draw.line((x-2,y-2,x+1,y), fill="#d9c5a6", width=1)
    plate.alpha_composite(visible)
    return plate


def restore_twin_tassel(visible, path):
    weed = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(weed), path, 5, "#57574a", "#7d7c68")
    weed.alpha_composite(visible)
    return weed


def restore_twin_keeper(visible, rig, grips):
    body = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(body)
    fiber(draw, rig["hull"], 17, "#57574a", "#7d7c68")
    for hinge, (x,y) in zip(rig["arms"], grips, strict=True):
        fiber(draw, [*hinge, (x,y)], 11, "#554038", "#936a49")
        draw.ellipse((x-4,y-4,x+4,y+4), fill="#231c25")
        draw.line((x-2,y-2,x+2,y-2), fill="#c2ae96", width=2)
    for limb in rig.get("limbs", ()):
        fiber(draw, limb, 8, "#47383b", "#936a49")
    body.alpha_composite(visible)
    return body
