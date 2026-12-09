"""Finish the parts of one extended weapon hidden by the tracker's glove."""
from PIL import Image, ImageDraw

from torch_underpainting import stitch


def restore_chain_weapon(visible, path):
    weapon = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(weapon)
    stitch(brush, path, 4, "#584137", "#b89679")
    for i, (x,y) in enumerate(path):
        brush.point((x, y), fill="#926e59")
        if i % 2 == 0:
            brush.point((x-1,y), fill="#b89679")
    weapon.alpha_composite(visible)
    return weapon


def restore_chain_keeper(visible, spec, grip):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    stitch(pen, spec["chest"], 14, "#3f3036", "#645055")
    stitch(pen, spec["arm"], 11, "#4b3a3e", "#775954")
    stitch(pen, spec["seam"], 8, "#584137", "#926e59")
    for x,y in spec["seam"][1:-1]:
        pen.line((x-2,y-4,x+2,y+2), fill="#332730", width=1)
        pen.point((x-1,y-2), fill="#b89679")
    if "leg" in spec:
        stitch(pen, spec["leg"], 11, "#3f3036", "#645055")
        for x,y in spec["leg"][1:-1]:
            pen.line((x-3,y-4,x+4,y-2), fill="#332730", width=2)
            pen.line((x-2,y-4,x+2,y-3), fill="#926e59", width=1)
            pen.point((x-2,y+1), fill="#775954")
    x,y = grip
    pen.ellipse((x-4,y-4,x+4,y+4), fill="#211a23")
    pen.line((x-2,y-2,x+2,y-2), fill="#b89679", width=2)
    pen.line((x-2,y+1,x+2,y), fill="#926e59", width=2)
    body.alpha_composite(visible)
    return body
