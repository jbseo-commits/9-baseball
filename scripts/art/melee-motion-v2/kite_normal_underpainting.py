"""Reconstruct wing fastenings, head supports, and surface beneath Kite cloth."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_kite_part(visible, path, material):
    part = Image.new("RGBA", visible.size)
    width, base, light = material
    fiber(ImageDraw.Draw(part), path, width, base, light)
    part.alpha_composite(visible)
    return part


def restore_kite_body(visible, spec, grip):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    for seam in spec["supports"]:
        width, *points = seam
        fiber(pen, points, width, "#57574a", "#936a49")
    for x,y in spec.get("cloth_seams", ()):
        pen.line((x-4,y-3,x+2,y-1), fill="#432d2d", width=2)
        pen.line((x-3,y-4,x+2,y-2), fill="#a67c52", width=1)
    x,y = grip
    pen.ellipse((x-3,y-3,x+3,y+3), fill="#231c25")
    pen.ellipse((x-2,y-2,x+2,y+2), fill="#694d3a")
    pen.point((x-1,y-1), fill="#a67c52")
    body.alpha_composite(visible)
    return body
