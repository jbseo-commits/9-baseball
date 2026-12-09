"""Restore the torch's grip and the coat beneath its scarf and mantle."""
from PIL import Image, ImageDraw


def stitch(draw, points, width, mid, highlight):
    points = [tuple(point) for point in points]
    draw.line(points, fill="#211a23", width=width, joint="curve")
    draw.line(points, fill=mid, width=width-2, joint="curve")
    draw.line([(x-1,y-1) for x,y in points], fill=highlight, width=1)


def restore_torch(visible, points):
    torch = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(torch)
    stitch(draw, points, 5, "#584137", "#926e59")
    torch.alpha_composite(visible)
    return torch


def restore_torch_cloth(visible, points, name):
    cloth = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(cloth)
    mid, light = ("#763f43", "#9d5858") if name == "scarf" else ("#3f3036", "#645055")
    stitch(draw, points, 5, mid, light)
    cloth.alpha_composite(visible)
    return cloth


def restore_torch_keeper(visible, rig, grip):
    body = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(body)
    stitch(draw, rig["chest"], 13, "#3f3036", "#645055")
    stitch(draw, rig["back"], 9, "#4b3a3e", "#645055")
    stitch(draw, rig["arm"], 8, "#4b3a3e", "#b89679")
    stitch(draw, rig["strap"], 6, "#584137", "#956d55")
    x,y = grip
    draw.ellipse((x-3,y-3,x+3,y+3), fill="#211a23")
    draw.line((x-1,y-1,x+2,y-2), fill="#b89679", width=2)
    draw.line((x-2,y+1,x+1,y), fill="#926e59", width=2)
    body.alpha_composite(visible)
    return body
