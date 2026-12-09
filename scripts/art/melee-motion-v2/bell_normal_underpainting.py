"""Reconstruct the attachment points masked by the bell or its cloth."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_bell_piece(visible, path, width, base, highlight):
    part = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(part), path, width, base, highlight)
    part.alpha_composite(visible)
    return part


def restore_small_bell_keeper(visible, geometry, grip):
    body = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(body)
    fiber(draw, geometry["trunk"], 14, "#47383b", "#79583e")
    fiber(draw, geometry["hinge"], 10, "#554038", "#936a49")
    for leg in geometry.get("legs", ()):
        fiber(draw, leg, 9, "#554038", "#936a49")
    x,y = grip
    draw.ellipse((x-4,y-4,x+4,y+4), fill="#231c25")
    draw.ellipse((x-3,y-3,x+3,y+3), fill="#694d3a")
    draw.line((x-2,y-2,x+2,y-2), fill="#a67c52", width=1)
    body.alpha_composite(visible)
    return body
