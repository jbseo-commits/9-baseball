"""Draw the covered sections of the folding weapon and its braced sleeves."""
from PIL import Image, ImageDraw

from torch_underpainting import stitch


def restore_cuff_piece(visible, path, width):
    piece = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(piece)
    stitch(pen, path, width, "#584137", "#926e59")
    piece.alpha_composite(visible)
    return piece


def restore_cuff_keeper(visible, rig, grips):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    stitch(pen, rig["vest"], 16, "#3f3036", "#645055")
    stitch(pen, rig["collar"], 8, "#4b3a3e", "#775954")
    for path, (x,y) in zip(rig["arms"], grips, strict=True):
        stitch(pen, [*path,(x,y)], 13, "#4b3a3e", "#746366")
        u,v = path[-1]
        pen.line((u-2,v-4,u+4,v-1), fill="#211a23", width=2)
        pen.line((u-3,v-4,u+3,v-2), fill="#926e59", width=1)
        pen.ellipse((x-4,y-4,x+4,y+4), fill="#211a23")
        pen.line((x-2,y-2,x+2,y-2), fill="#b89679", width=2)
    body.alpha_composite(visible)
    return body
