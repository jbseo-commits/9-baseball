"""Restore the spike racks, wrist locks, and the supporting leather beneath them."""
from PIL import Image, ImageDraw

from torch_underpainting import stitch


def restore_rack_piece(visible, points, width, support=None):
    piece = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(piece)
    stitch(pen, points, width, "#584137", "#926e59")
    if support:
        stitch(pen, support, 5, "#4b3a3e", "#775954")
    x,y = points[-1]
    pen.point((x-1,y-1), fill="#b89679")
    piece.alpha_composite(visible)
    return piece


def restore_rack_keeper(visible, rig, grips):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    stitch(pen, rig["back"], 13, "#3f3036", "#645055")
    stitch(pen, rig["strap"], 8, "#584137", "#926e59")
    for points, (x,y) in zip(rig["arms"], grips, strict=True):
        stitch(pen, [*points,(x,y)], 10, "#4b3a3e", "#775954")
        pen.ellipse((x-3,y-3,x+3,y+3), fill="#211a23")
        pen.line((x-2,y-1,x+1,y-2), fill="#b89679", width=2)
    body.alpha_composite(visible)
    return body
