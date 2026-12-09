"""Restore the edges and supporting wrists hidden by the two ground implements."""
from PIL import Image, ImageDraw

from torch_underpainting import stitch


def restore_wedge_piece(visible, path, width):
    piece = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(piece)
    stitch(brush, path, width, "#584137", "#926e59")
    piece.alpha_composite(visible)
    return piece


def restore_wedge_keeper(visible, spec, grips):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    stitch(pen, spec["coat"], 17, "#3f3036", "#645055")
    stitch(pen, spec["belt"], 9, "#584137", "#926e59")
    for path, (x,y) in zip(spec["arms"], grips, strict=True):
        stitch(pen, [*path,(x,y)], 13, "#4b3a3e", "#746366")
        pen.ellipse((x-4,y-4,x+4,y+4), fill="#211a23")
        pen.line((x-2,y-2,x+2,y-2), fill="#b89679", width=2)
    for leg in spec.get("legs", ()):
        stitch(pen, leg, 13, "#3f3036", "#775954")
    body.alpha_composite(visible)
    return body
