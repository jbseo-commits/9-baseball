"""Restore the wood behind the held seed rest and the coiled root's covered base."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_coil(visible, path):
    root = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(root)
    fiber(draw, path, 12, "#554038", "#936a49")
    fiber(draw, [(x+2,y+1) for x,y in path], 5, "#432d2d", "#79583e")
    root.alpha_composite(visible)
    return root


def restore_seed_rest(visible, path):
    bed = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(bed), path, 7, "#554038", "#936a49")
    bed.alpha_composite(visible)
    return bed


def restore_coil_keeper(visible, spec, front, back):
    body = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(body)
    fiber(draw, spec["trunk"], 15, "#554038", "#936a49")
    fiber(draw, spec["arm"], 13, "#432d2d", "#87716d")
    fiber(draw, spec["shoulder"], 15, "#432d2d", "#79583e")
    for branch in spec["bark"]:
        fiber(draw, branch, 6, "#694d3a", "#a67c52")
    for x,y in (front, back):
        draw.ellipse((x-4,y-4,x+4,y+4), fill="#231c25")
        draw.line((x-2,y-1,x+1,y-2), fill="#ba8c5e", width=2)
    body.alpha_composite(visible)
    return body
