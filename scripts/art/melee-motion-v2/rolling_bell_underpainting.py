"""Complete the axle housing and front hanger beneath the moving bell assembly."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_roller_body(visible, geometry, grips):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    fiber(pen, geometry["hull"], 14, "#47383b", "#79583e")
    for path, (x,y) in zip(geometry["joints"], grips, strict=True):
        fiber(pen, [*path,(x,y)], 10, "#554038", "#936a49")
        pen.ellipse((x-4,y-4,x+4,y+4), fill="#231c25")
        pen.ellipse((x-3,y-3,x+3,y+3), fill="#694d3a")
        pen.line((x-3,y-1,x+2,y-2), fill="#ba8c5e", width=2)
    for leg in geometry["legs"]:
        fiber(pen, leg, 8, "#554038", "#936a49")
        x,y = leg[1]
        pen.line((x-3,y-3,x+3,y-1), fill="#322329", width=2)
        pen.line((x-2,y-3,x+2,y-2), fill="#ba8c5e", width=1)
    body.alpha_composite(visible)
    return body
